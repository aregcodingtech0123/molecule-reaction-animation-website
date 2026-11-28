// @vitest-environment node
/**
 * PubChem Phase 2: billing and Gemini isolation. Looking up compounds is free, so nothing in the PubChem routes may reach
 * credits, billing, payments or the AI model — and the chat/billing code must not have been wired to PubChem.
 *
 * Two kinds of evidence: (1) a static one — the complete import graph of the three routes is walked and must contain no
 * billing, AI or chat module; (2) a runtime one — the billing and Gemini modules are replaced by spies and every route is
 * exercised, successfully and not, and none is called.
 */
import fs from "node:fs";
import path from "node:path";
import ts from "typescript";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { externalCalls } from "../../../scripts/test/network-guard.mjs";
import { createProcessLocalCache } from "@/lib/pubchem/cache";
import { createPubChemRouteHandlers } from "@/lib/pubchem/route-handlers";
import { createPubChemService } from "@/lib/pubchem/service";
import { createProcessLocalUserLimiter } from "@/lib/rateLimit/pubchemLimiter";
import { ASPIRIN_PROPERTIES, TINY_PNG } from "../../fixtures/pubchem/responses";
import { installFakePubChem, makeTestClient, onlyPubChemWasContacted } from "../../support/fake-pubchem";
import { signTestSessionToken, TEST_JWT_SECRET } from "../../support/session-jwt";

const billing = vi.hoisted(() => ({
  AI_OPERATION_COSTS: { AI_CHAT_QUERY: 1 },
  consumeCreditsForOperation: vi.fn(),
  deliveryTrackingEnabled: vi.fn(),
  recordDeliveryAttempt: vi.fn(),
  refundOperationCredits: vi.fn(),
  settleOperation: vi.fn(),
}));
const genai = vi.hoisted(() => ({ generateContent: vi.fn() }));

vi.mock("@/lib/billing/server-billing", () => billing);
vi.mock("@google/genai", () => ({ GoogleGenAI: class { models = { generateContent: genai.generateContent }; } }));

const root = path.resolve(__dirname, "../../..");
const SRC = path.join(root, "src");

const ROUTE_FILES = [
  "src/app/api/pubchem/search/route.ts",
  "src/app/api/pubchem/compounds/[cid]/route.ts",
  "src/app/api/pubchem/compounds/[cid]/image/route.ts",
].map((p) => path.join(root, p));

/** Stands in for an `import()` / `require()` whose argument is not a string literal: it cannot be resolved, so a guarded file must not contain one. */
const NON_LITERAL = "<non-literal module specifier>";

/**
 * Every module specifier a TypeScript/TSX source mentions, found with the TypeScript compiler's own parser (already a
 * devDependency; no new package). Comments and string contents are never mistaken for imports.
 * Syntax covered: `import … from "x"` (incl. `import type`), side-effect `import "x"`, `export … from "x"` (incl. `export *`),
 * dynamic `import("x")`, `require("x")`, `import x = require("x")` and the type form `import("x").T`. A dynamic `import()` or
 * `require()` with a non-literal argument yields NON_LITERAL. Not covered (by design, none is used in this code base):
 * `createRequire`, `require.resolve`, and specifiers built by string concatenation.
 */
function moduleSpecifiers(source: string, fileName = "source.ts"): string[] {
  const kind = fileName.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS;
  const sourceFile = ts.createSourceFile(fileName, source, ts.ScriptTarget.Latest, true, kind);
  const found: string[] = [];
  const literal = (node: ts.Node | undefined): string =>
    node && (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) ? node.text : NON_LITERAL;
  const visit = (node: ts.Node): void => {
    if (ts.isImportDeclaration(node)) found.push(literal(node.moduleSpecifier));
    else if (ts.isExportDeclaration(node) && node.moduleSpecifier) found.push(literal(node.moduleSpecifier));
    else if (ts.isImportEqualsDeclaration(node) && ts.isExternalModuleReference(node.moduleReference)) found.push(literal(node.moduleReference.expression));
    else if (ts.isCallExpression(node)) {
      const callee = node.expression;
      if (callee.kind === ts.SyntaxKind.ImportKeyword || (ts.isIdentifier(callee) && callee.text === "require")) found.push(literal(node.arguments[0]));
    } else if (ts.isImportTypeNode(node)) {
      found.push(ts.isLiteralTypeNode(node.argument) ? literal(node.argument.literal) : NON_LITERAL);
    }
    ts.forEachChild(node, visit);
  };
  visit(sourceFile);
  return found;
}

const isLocalSpecifier = (specifier: string) => specifier.startsWith("@/") || specifier.startsWith(".");

/** The absolute file a local (alias or relative) specifier resolves to, or null when it is external or does not resolve. */
function resolveLocal(from: string, specifier: string): string | null {
  const base = specifier.startsWith("@/") ? path.join(SRC, specifier.slice(2)) : specifier.startsWith(".") ? path.resolve(path.dirname(from), specifier) : null;
  if (!base) return null;
  const candidates = [base, ...[".ts", ".tsx", ".mts", ".js", ".mjs", ".json"].map((ext) => `${base}${ext}`), path.join(base, "index.ts"), path.join(base, "index.tsx")];
  for (const candidate of candidates) {
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) return candidate;
  }
  return null;
}

/** The repo-relative, forward-slash form of an absolute path. */
const rel = (abs: string) => path.relative(root, abs).replace(/\\/g, "/");

/**
 * What one source file depends on, with local specifiers RESOLVED to files (so an alias and a relative spelling of the same module
 * are the same entry): `local` are repo-relative paths, `external` are package names, and `unresolved` lists anything that cannot be
 * judged (a local specifier that does not resolve, or a non-literal dynamic specifier). Guarded files must have none of the latter.
 */
function dependenciesOf(file: string, source = fs.readFileSync(file, "utf8")) {
  const local = new Set<string>();
  const external = new Set<string>();
  const unresolved: string[] = [];
  for (const specifier of moduleSpecifiers(source, file)) {
    if (specifier === NON_LITERAL) unresolved.push(specifier);
    else if (isLocalSpecifier(specifier)) {
      const resolved = resolveLocal(file, specifier);
      if (resolved) local.add(rel(resolved));
      else unresolved.push(specifier);
    } else external.add(specifier);
  }
  return { local: [...local].sort(), external: [...external].sort(), unresolved };
}

/** Every local file reachable from `entries`, and every external module they import. `leaves` are included but not followed. */
function importGraph(entries: string[], leaves: string[] = []) {
  const files = new Set<string>();
  const external = new Set<string>();
  const unresolved: string[] = [];
  const stop = new Set(leaves);
  const queue = [...entries];
  while (queue.length) {
    const file = queue.pop()!;
    if (files.has(file)) continue;
    files.add(file);
    if (stop.has(file)) continue;
    const deps = dependenciesOf(file);
    for (const dep of deps.local) queue.push(path.join(root, dep));
    for (const mod of deps.external) external.add(mod);
    unresolved.push(...deps.unresolved.map((u) => `${rel(file)}: ${u}`));
  }
  return { files: [...files].map(rel).sort(), external: [...external].sort(), unresolved };
}

/** Every file under `dir`, recursively. */
function filesUnder(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? filesUnder(path.join(dir, e.name)) : [path.join(dir, e.name)]));
}

/** The modules that make up the PubChem feature on the server and the compound UI, found recursively. */
const PUBCHEM_PROTECTED = /^src\/(lib\/pubchem\/|app\/api\/pubchem\/|rateLimit\/pubchemLimiter|lib\/rateLimit\/pubchemLimiter|components\/compounds\/)/;
const isPubChemModule = (relPath: string) => PUBCHEM_PROTECTED.test(relPath);
/** What a PubChem server module may never depend on, however it is spelled. */
const PUBCHEM_FORBIDDEN_LOCAL = /^src\/(lib\/billing\/|lib\/ai\/|app\/api\/chat\/|app\/api\/billing\/)/;
const PUBCHEM_FORBIDDEN_EXTERNAL = /^@google\/genai$|^@google\/|genai|gemini/i;

describe("static isolation: what the PubChem routes can reach", () => {
  const graph = importGraph(ROUTE_FILES);

  it("walks the real graph (sanity: it includes the route logic, the service, the client and the session check)", () => {
    expect(graph.files).toEqual(
      expect.arrayContaining([
        "src/lib/pubchem/route-handlers.ts",
        "src/lib/pubchem/service.ts",
        "src/lib/pubchem/client.ts",
        "src/lib/auth/verify-jwt.ts",
        "src/lib/rateLimit/pubchemLimiter.ts",
      ]),
    );
    expect(graph.files.length).toBeGreaterThan(12);
  });

  it("contains no billing, credit, payment, AI or chat module", () => {
    const forbidden = graph.files.filter((f) => /^src\/lib\/billing\/|^src\/lib\/ai\/|^src\/app\/api\/(chat|billing)\/|lemon|checkout|credit|gemini/i.test(f));
    expect(forbidden).toEqual([]);
  });

  it("imports no billing, payment or AI package", () => {
    expect(graph.external.filter((m) => /genai|gemini|lemon|stripe|pg$|express/i.test(m))).toEqual([]);
  });

  it("the same holds for the whole src/lib/pubchem folder and the per-user limiter, read as text", () => {
    const files = [...fs.readdirSync(path.join(SRC, "lib/pubchem")).map((f) => path.join(SRC, "lib/pubchem", f)), path.join(SRC, "lib/rateLimit/pubchemLimiter.ts")];
    for (const file of files) {
      const text = fs.readFileSync(file, "utf8");
      expect(text, file).not.toMatch(/from\s*["'][^"']*(billing|@google\/genai|\/ai\/|server-billing)[^"']*["']/);
    }
  });
});

describe("static isolation: how the chat route is wired to PubChem (Phase 3, deliberate and narrow)", () => {
  const files = filesUnder;
  const pubchemSpecifiers = (file: string) =>
    moduleSpecifiers(fs.readFileSync(file, "utf8"), file).filter((s) => /@\/lib\/pubchem|app\/api\/pubchem|rateLimit\/pubchemLimiter|components\/compounds/.test(s));

  // Billing, AI-library and the client hook still know nothing about PubChem. (This replaces the Phase 2 guard that also
  // listed the route itself; the route is now allowed exactly one PubChem import, asserted below.)
  const stillGuarded = [path.join(SRC, "hooks/useAiChat.ts"), ...files(path.join(SRC, "lib/ai")), ...files(path.join(SRC, "lib/billing")), ...files(path.join(SRC, "app/api/billing"))];

  it("billing, the AI library and the chat hook import nothing from PubChem", () => {
    expect(stillGuarded.length).toBeGreaterThan(10);
    for (const file of stillGuarded) expect(pubchemSpecifiers(file), file).toEqual([]);
  });

  it("the chat route imports exactly one PubChem module, the chat-context helper", () => {
    expect(pubchemSpecifiers(path.join(SRC, "app/api/chat/route.ts"))).toEqual(["@/lib/pubchem/chat-context"]);
  });

  it("the system prompt constant is untouched by PubChem (the preamble is appended by composition)", () => {
    expect(fs.readFileSync(path.join(SRC, "lib/ai/lab-assistant-prompt.ts"), "utf8")).not.toMatch(/pubchem/i);
  });

  it("no PubChem module imports billing, the AI library, the chat route or the Gemini SDK", () => {
    const pubchemFiles = files(path.join(SRC, "lib/pubchem"));
    expect(pubchemFiles.length).toBeGreaterThan(10);
    for (const file of pubchemFiles) {
      const specifiers = moduleSpecifiers(fs.readFileSync(file, "utf8"), file);
      expect(specifiers.filter((s) => /billing|app\/api\/chat|@google\/genai|lib\/ai\//.test(s)), file).toEqual([]);
    }
  });
});

describe("static isolation by RESOLVED path (alias, relative, dynamic import and require() all count)", () => {
  const ROUTE = path.join(SRC, "app/api/chat/route.ts");
  const CHAT_CONTEXT = "src/lib/pubchem/chat-context.ts";

  it("the parser finds all four import syntaxes, in alias and relative spellings, and ignores comments and strings", () => {
    const source = [
      `import { a } from "@/lib/pubchem/service";`,
      `import type { T } from "../../../lib/pubchem/types";`,
      `import "@/lib/pubchem/side-effect";`,
      `export { b } from "@/lib/pubchem/client";`,
      `export * from "../x/y";`,
      `const lazy = () => import("@/lib/pubchem/lazy");`,
      "const tpl = () => import(`../tpl`);",
      `const legacy = require("../../lib/pubchem/legacy");`,
      `import eq = require("@/lib/pubchem/eq");`,
      `type Dyn = import("@/lib/pubchem/types").Compound;`,
      `// import { c } from "@/lib/pubchem/in-a-comment";`,
      `const s = 'import("@/lib/pubchem/in-a-string")';`,
    ].join("\n");
    expect(moduleSpecifiers(source)).toEqual([
      "@/lib/pubchem/service",
      "../../../lib/pubchem/types",
      "@/lib/pubchem/side-effect",
      "@/lib/pubchem/client",
      "../x/y",
      "@/lib/pubchem/lazy",
      "../tpl",
      "../../lib/pubchem/legacy",
      "@/lib/pubchem/eq",
      "@/lib/pubchem/types",
    ]);
  });

  it("each syntax is detected on its own (a missed form would be a missed dependency)", () => {
    expect(moduleSpecifiers(`import x from "p1";`)).toEqual(["p1"]);
    expect(moduleSpecifiers(`export { x } from "p2";`)).toEqual(["p2"]);
    expect(moduleSpecifiers(`export * as ns from "p3";`)).toEqual(["p3"]);
    expect(moduleSpecifiers(`void import("p4");`)).toEqual(["p4"]);
    expect(moduleSpecifiers(`const m = require("p5");`)).toEqual(["p5"]);
    expect(moduleSpecifiers(`const x = 1; export { x };`)).toEqual([]);
  });

  it("a dynamic import() or require() with a computed argument is reported, not skipped", () => {
    expect(moduleSpecifiers(`const n = "x"; import(n); require(n + "y");`)).toEqual([NON_LITERAL, NON_LITERAL]);
  });

  it("an alias and a relative spelling of the same module resolve to the same file", () => {
    const viaAlias = dependenciesOf(ROUTE, `import { f } from "@/lib/pubchem/chat-context";`);
    const viaRelative = dependenciesOf(ROUTE, `import { f } from "../../../lib/pubchem/chat-context";`);
    const viaRequire = dependenciesOf(ROUTE, `const f = require("../../../lib/pubchem/chat-context");`);
    const viaDynamic = dependenciesOf(ROUTE, `const f = () => import("@/lib/pubchem/chat-context");`);
    for (const deps of [viaAlias, viaRelative, viaRequire, viaDynamic]) expect(deps.local).toEqual([CHAT_CONTEXT]);
  });

  it("the chat route resolves to exactly ONE PubChem module (the chat-context helper), whatever the syntax", () => {
    const deps = dependenciesOf(ROUTE);
    expect(deps.unresolved).toEqual([]);
    expect(deps.local.filter(isPubChemModule)).toEqual([CHAT_CONTEXT]);
  });

  it("a second PubChem dependency in the route is caught in every syntax and every spelling", () => {
    const real = fs.readFileSync(ROUTE, "utf8");
    const second = (extra: string) => dependenciesOf(ROUTE, `${real}\n${extra}\n`).local.filter(isPubChemModule);
    const expectBoth = (extra: string, added: string) => expect(second(extra), extra).toEqual([CHAT_CONTEXT, added].sort());
    expectBoth(`import { x } from "@/lib/pubchem/service";`, "src/lib/pubchem/service.ts");
    expectBoth(`import { x } from "../../../lib/pubchem/service";`, "src/lib/pubchem/service.ts");
    expectBoth(`export { x } from "@/lib/pubchem/client";`, "src/lib/pubchem/client.ts");
    expectBoth(`const x = () => import("../../../lib/pubchem/cache");`, "src/lib/pubchem/cache.ts");
    expectBoth(`const x = require("@/lib/pubchem/validate");`, "src/lib/pubchem/validate.ts");
    expectBoth(`import { x } from "@/lib/rateLimit/pubchemLimiter";`, "src/lib/rateLimit/pubchemLimiter.ts");
    expect(dependenciesOf(ROUTE, `${real}\nconst x = () => import(computed);\n`).unresolved).toEqual([NON_LITERAL]);
  });

  it("nothing else the route reaches (outside chat-context) depends on PubChem: no second path in through a helper", () => {
    const graph = importGraph([ROUTE], [path.join(root, CHAT_CONTEXT)]);
    expect(graph.unresolved).toEqual([]);
    expect(graph.files.filter(isPubChemModule)).toEqual([CHAT_CONTEXT]);
    expect(graph.files).toContain("src/lib/billing/server-billing.ts"); // sanity: the walk reaches billing, so it would see a PubChem edge from there
  });

  it("billing, the AI library and the hook depend on no PubChem module, by resolved path", () => {
    const guarded = [path.join(SRC, "hooks/useAiChat.ts"), ...filesUnder(path.join(SRC, "lib/ai")), ...filesUnder(path.join(SRC, "lib/billing")), ...filesUnder(path.join(SRC, "app/api/billing"))].filter((f) => /\.tsx?$/.test(f));
    expect(guarded.length).toBeGreaterThan(10);
    for (const file of guarded) {
      const deps = dependenciesOf(file);
      expect(deps.unresolved, rel(file)).toEqual([]);
      expect(deps.local.filter(isPubChemModule), rel(file)).toEqual([]);
    }
  });

  it("every PubChem module, including nested ones, depends on no billing, chat route, AI library or Gemini SDK, by resolved path", () => {
    const owned = [
      ...filesUnder(path.join(SRC, "lib/pubchem")),
      ...filesUnder(path.join(SRC, "app/api/pubchem")),
      ...filesUnder(path.join(SRC, "components/compounds")),
      path.join(SRC, "lib/rateLimit/pubchemLimiter.ts"),
    ].filter((f) => /\.tsx?$/.test(f));
    expect(owned.map(rel)).toContain("src/app/api/pubchem/compounds/[cid]/image/route.ts"); // a nested module is covered
    expect(owned.length).toBeGreaterThan(20);
    for (const file of owned) {
      const deps = dependenciesOf(file);
      expect(deps.unresolved, rel(file)).toEqual([]);
      expect(deps.local.filter((l) => PUBCHEM_FORBIDDEN_LOCAL.test(l)), rel(file)).toEqual([]);
      expect(deps.external.filter((e) => PUBCHEM_FORBIDDEN_EXTERNAL.test(e)), rel(file)).toEqual([]);
    }
  });

  it("the forbidden-dependency rule catches a relative, dynamic or require() reach into billing, chat, AI or the SDK", () => {
    const from = path.join(SRC, "lib/pubchem/service.ts");
    const check = (source: string) => {
      const deps = dependenciesOf(from, source);
      return [...deps.local.filter((l) => PUBCHEM_FORBIDDEN_LOCAL.test(l)), ...deps.external.filter((e) => PUBCHEM_FORBIDDEN_EXTERNAL.test(e))];
    };
    expect(check(`import { x } from "../billing/server-billing";`)).toEqual(["src/lib/billing/server-billing.ts"]);
    expect(check(`import { x } from "../../app/api/chat/route";`)).toEqual(["src/app/api/chat/route.ts"]);
    expect(check(`const x = () => import("../ai/chat-api");`)).toEqual(["src/lib/ai/chat-api.ts"]);
    expect(check(`const x = require("@/lib/ai/gemini-limits");`)).toEqual(["src/lib/ai/gemini-limits.ts"]);
    expect(check(`import { GoogleGenAI } from "@google/genai";`)).toEqual(["@google/genai"]);
    expect(check(`import { x } from "./types";`)).toEqual([]);
  });

  it("the system prompt constant file imports nothing from PubChem and mentions none", () => {
    const file = path.join(SRC, "lib/ai/lab-assistant-prompt.ts");
    expect(dependenciesOf(file).local.filter(isPubChemModule)).toEqual([]);
    expect(fs.readFileSync(file, "utf8")).not.toMatch(/pubchem/i);
  });
});

describe("runtime isolation: billing and Gemini are never called", () => {
  beforeEach(() => {
    vi.stubEnv("JWT_SECRET", TEST_JWT_SECRET);
    for (const fn of [billing.consumeCreditsForOperation, billing.deliveryTrackingEnabled, billing.recordDeliveryAttempt, billing.refundOperationCredits, billing.settleOperation, genai.generateContent]) fn.mockReset();
  });

  it("successful and failing lookups on all three routes call no billing or AI function and no other host", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const fake = installFakePubChem();
    const { CID: _cid, ...row } = ASPIRIN_PROPERTIES.PropertyTable.Properties[0]!;
    void _cid;
    fake.names.set("aspirin", [2244]);
    fake.rows.set(2244, row);
    fake.synonyms.set(2244, ["aspirin"]);
    fake.images.set(2244, TINY_PNG);
    const service = createPubChemService({ client: makeTestClient(), cache: createProcessLocalCache() });
    const handlers = createPubChemRouteHandlers({ service: () => service, limiter: () => createProcessLocalUserLimiter() });
    const headers = { cookie: `session_token=${signTestSessionToken({ sub: "paying-user" })}` };
    const ctx = (cid: string) => ({ params: Promise.resolve({ cid }) });
    const req = (p: string) => new Request(`http://localhost:3000${p}`, { headers });

    const statuses = [
      (await handlers.search(req("/api/pubchem/search?q=aspirin"))).status,
      (await handlers.search(req("/api/pubchem/search?q=nothing-here"))).status,
      (await handlers.compound(req("/x"), ctx("2244"))).status,
      (await handlers.compound(req("/x"), ctx("999000001"))).status,
      (await handlers.compound(req("/x"), ctx("abc"))).status,
      (await handlers.image(req("/x"), ctx("2244"))).status,
      (await handlers.image(req("/x"), ctx("999000001"))).status,
      (await handlers.search(new Request("http://localhost:3000/api/pubchem/search?q=aspirin"))).status,
    ];
    expect(statuses).toEqual([200, 404, 200, 404, 400, 200, 404, 401]);

    for (const [name, fn] of Object.entries(billing)) if (typeof fn === "function") expect(fn, name).not.toHaveBeenCalled();
    expect(genai.generateContent).not.toHaveBeenCalled();
    expect(externalCalls.length).toBeGreaterThan(0);
    expect(onlyPubChemWasContacted()).toBe(true);
  });
});
