// @vitest-environment node
/**
 * PubChem Phase 2: the three API routes' behaviour — authentication (real JWT verification), validation, per-user
 * limits, error mapping and response contracts — through the real route logic, the real service and the real Phase 1
 * client, with the network replaced by the PubChem stand-in.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { externalCalls } from "../../../scripts/test/network-guard.mjs";
import { API_ERROR_CODES, type ApiErrorBody, type CompoundDetailResponse, type SearchResponse } from "@/lib/pubchem/api-types";
import { createProcessLocalCache } from "@/lib/pubchem/cache";
import { createProcessLocalBudget, createUnavailableBudget, type PubChemRequestBudget } from "@/lib/pubchem/request-budget";
import { createPubChemRouteHandlers } from "@/lib/pubchem/route-handlers";
import { createPubChemService } from "@/lib/pubchem/service";
import {
  createProcessLocalUserLimiter,
  createUnavailableUserLimiter,
  PUBCHEM_USER_LIMITS,
  type PubChemUserLimiter,
} from "@/lib/rateLimit/pubchemLimiter";
import { jsonResponse } from "../../../scripts/test/network-guard.mjs";
import { ASPIRIN_PROPERTIES, TINY_PNG } from "../../fixtures/pubchem/responses";
import { html503, installFakePubChem, makeTestClient, onlyPubChemWasContacted, type FakePubChem } from "../../support/fake-pubchem";
import { signTestSessionToken, TEST_JWT_SECRET } from "../../support/session-jwt";

const { CID: _cid, ...ASPIRIN_ROW } = ASPIRIN_PROPERTIES.PropertyTable.Properties[0]!;
void _cid;

interface Rig {
  fake: FakePubChem;
  handlers: ReturnType<typeof createPubChemRouteHandlers>;
  limiter: PubChemUserLimiter;
  limiterCheck: ReturnType<typeof vi.fn>;
}

function rig(options: { limiter?: PubChemUserLimiter; budget?: PubChemRequestBudget } = {}): Rig {
  const fake = installFakePubChem();
  fake.names.set("aspirin", [2244]);
  fake.rows.set(2244, ASPIRIN_ROW);
  fake.synonyms.set(2244, ["aspirin", "ACETYLSALICYLIC ACID", "50-78-2"]);
  fake.images.set(2244, TINY_PNG);
  const service = createPubChemService({ client: makeTestClient(options.budget), cache: createProcessLocalCache() });
  const real = options.limiter ?? createProcessLocalUserLimiter();
  const limiterCheck = vi.fn((bucket: "lookup" | "image", userId: string) => real.check(bucket, userId));
  const limiter: PubChemUserLimiter = { scope: real.scope, check: limiterCheck };
  const handlers = createPubChemRouteHandlers({ service: () => service, limiter: () => limiter });
  return { fake, handlers, limiter, limiterCheck };
}

const url = (path: string) => `http://localhost:3000${path}`;
const cookieFor = (token: string) => ({ cookie: `theme=dark; session_token=${token}; other=1` });
const ctx = (cid: string) => ({ params: Promise.resolve({ cid }) });

type Endpoint = "search" | "compound" | "image";
const ENDPOINTS: { name: Endpoint; path: string; call: (r: Rig, req: Request) => Promise<Response> }[] = [
  { name: "search", path: "/api/pubchem/search?q=aspirin", call: (r, req) => r.handlers.search(req) },
  { name: "compound", path: "/api/pubchem/compounds/2244", call: (r, req) => r.handlers.compound(req, ctx("2244")) },
  { name: "image", path: "/api/pubchem/compounds/2244/image", call: (r, req) => r.handlers.image(req, ctx("2244")) },
];

beforeEach(() => {
  vi.stubEnv("JWT_SECRET", TEST_JWT_SECRET);
});

async function errorBody(res: Response): Promise<ApiErrorBody> {
  const body = (await res.json()) as ApiErrorBody;
  expect(API_ERROR_CODES).toContain(body.error);
  expect(typeof body.message).toBe("string");
  return body;
}

describe("authentication (every route enforces it by itself, with the real verifier)", () => {
  it.each(ENDPOINTS)("$name: no session → 401 UNAUTHORIZED, nothing fetched, no limit consumed", async (e) => {
    const r = rig();
    const res = await e.call(r, new Request(url(e.path)));
    expect(res.status).toBe(401);
    expect(await errorBody(res)).toMatchObject({ error: "UNAUTHORIZED" });
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(externalCalls).toHaveLength(0);
    expect(r.limiterCheck).not.toHaveBeenCalled();
  });

  const BAD_TOKENS: [string, () => string][] = [
    ["garbage", () => "not-a-jwt"],
    ["signed with another secret", () => signTestSessionToken({ secret: "another-secret-0123456789-abcdefghijklm" })],
    ["expired", () => signTestSessionToken({ expiresInSeconds: -30 })],
    ["without the session-generation claim", () => signTestSessionToken({ tv: null })],
    ["for another audience", () => signTestSessionToken({ audience: "someone-else" })],
    ["for another issuer", () => signTestSessionToken({ issuer: "someone-else" })],
    ["with alg none", () => signTestSessionToken({ headerAlg: "none" })],
  ];
  for (const e of ENDPOINTS) {
    it.each(BAD_TOKENS)(`${e.name}: a token ${"%s"} is refused`, async (_label, make) => {
      const r = rig();
      const res = await e.call(r, new Request(url(e.path), { headers: cookieFor(make()) }));
      expect(res.status).toBe(401);
      expect((await errorBody(res)).error).toBe("UNAUTHORIZED");
      expect(externalCalls).toHaveLength(0);
      expect(r.limiterCheck).not.toHaveBeenCalled();
    });
  }

  it.each(ENDPOINTS)("$name: a valid session cookie is accepted", async (e) => {
    const res = await e.call(rig(), new Request(url(e.path), { headers: cookieFor(signTestSessionToken()) }));
    expect(res.status).toBe(200);
  });

  it("a Bearer header is accepted too (the same resolution the BFF uses everywhere)", async () => {
    const res = await rig().handlers.search(new Request(url("/api/pubchem/search?q=aspirin"), { headers: { authorization: `Bearer ${signTestSessionToken()}` } }));
    expect(res.status).toBe(200);
  });

  it("identity comes only from the verified token: client-supplied user ids are ignored", async () => {
    const r = rig();
    const req = new Request(url("/api/pubchem/search?q=aspirin&userId=victim&sub=victim"), {
      headers: { ...cookieFor(signTestSessionToken({ sub: "real-user" })), "x-user-id": "victim", "x-forwarded-user": "victim" },
    });
    expect((await r.handlers.search(req)).status).toBe(200);
    expect(r.limiterCheck).toHaveBeenCalledWith("lookup", "real-user");
  });

  it("without JWT_SECRET configured the routes fail closed with a 503 (and say nothing about why)", async () => {
    vi.stubEnv("JWT_SECRET", "");
    const spy = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const r = rig();
    const res = await r.handlers.search(new Request(url("/api/pubchem/search?q=aspirin"), { headers: cookieFor(signTestSessionToken()) }));
    expect(res.status).toBe(503);
    const body = await errorBody(res);
    expect(body.error).toBe("SERVICE_UNAVAILABLE");
    expect(JSON.stringify(body)).not.toMatch(/JWT|secret/i);
    expect(externalCalls).toHaveLength(0);
    spy.mockRestore();
  });
});

const authed = (path: string) => new Request(url(path), { headers: cookieFor(signTestSessionToken({ sub: "user-1" })) });

describe("GET /api/pubchem/search", () => {
  it("returns the typed contract with provenance", async () => {
    const res = await rig().handlers.search(authed("/api/pubchem/search?q=aspirin"));
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("application/json");
    expect(res.headers.get("cache-control")).toBe("private, max-age=60");
    const body = (await res.json()) as SearchResponse;
    expect(body).toMatchObject({ query: "aspirin", ambiguous: false, results: [{ cid: 2244, title: "Aspirin", molecularWeight: "180.16" }] });
    expect(body.provenance.nameSearch).toMatchObject({ source: "PubChem", publisher: "National Center for Biotechnology Information (NCBI)", cached: false });
    expect(onlyPubChemWasContacted()).toBe(true);
  });

  it("reports several matches as ambiguous, nothing chosen for the user", async () => {
    const r = rig();
    r.fake.names.set("glucose", [5793, 107526]);
    r.fake.rows.set(5793, { Title: "D-Glucose" });
    r.fake.rows.set(107526, { Title: "L-Glucose" });
    const body = (await (await r.handlers.search(authed("/api/pubchem/search?q=glucose"))).json()) as SearchResponse;
    expect(body).toMatchObject({ ambiguous: true, totalMatches: 2 });
    expect(body.results.map((x) => x.cid)).toEqual([5793, 107526]);
  });

  it.each([
    ["missing", "/api/pubchem/search"],
    ["empty", "/api/pubchem/search?q="],
    ["blank", "/api/pubchem/search?q=%20%20"],
    ["too long", `/api/pubchem/search?q=${"a".repeat(201)}`],
    ["control character", "/api/pubchem/search?q=asp%00irin"],
    ["repeated", "/api/pubchem/search?q=aspirin&q=caffeine"],
  ])("q %s → 400 INVALID_QUERY, nothing fetched", async (_label, path) => {
    const r = rig();
    const res = await r.handlers.search(authed(path));
    expect(res.status).toBe(400);
    expect((await errorBody(res)).error).toBe("INVALID_QUERY");
    expect(externalCalls).toHaveLength(0);
  });

  it("accepts a name with URL-significant characters, which only ever travel in the POST body", async () => {
    const r = rig();
    r.fake.names.set("2,4/6-x #1 & y?", [2244]);
    const res = await r.handlers.search(authed(`/api/pubchem/search?q=${encodeURIComponent("2,4/6-x #1 & y?")}`));
    expect(res.status).toBe(200);
    const nameCall = externalCalls.find((c) => c.method === "POST")!;
    expect(nameCall.url).toBe("https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/name/cids/JSON");
  });

  it("no matching name → 404 NO_RESULTS", async () => {
    const res = await rig().handlers.search(authed("/api/pubchem/search?q=nonexistent-compound"));
    expect(res.status).toBe(404);
    expect((await errorBody(res)).error).toBe("NO_RESULTS");
  });
});

describe("GET /api/pubchem/compounds/[cid]", () => {
  it("returns properties, synonyms and provenance; optional properties stay optional", async () => {
    const r = rig();
    r.fake.rows.set(5793, { MolecularFormula: "C6H12O6", MolecularWeight: "180.16" });
    r.fake.synonyms.set(5793, ["glucose"]);
    const res = await r.handlers.compound(authed("/api/pubchem/compounds/5793"), ctx("5793"));
    expect(res.status).toBe(200);
    const body = (await res.json()) as CompoundDetailResponse;
    expect(body.properties).toEqual({ MolecularFormula: "C6H12O6", MolecularWeight: "180.16" });
    expect(body.missingProperties).toContain("InChI");
    expect(body.synonyms).toMatchObject({ status: "ok", items: ["glucose"] });
    expect(body.provenance.properties.source).toBe("PubChem");
  });

  it("the full record exposes every Phase 1 property PubChem returned", async () => {
    const body = (await (await rig().handlers.compound(authed("/api/pubchem/compounds/2244"), ctx("2244"))).json()) as CompoundDetailResponse;
    expect(body.returnedProperties).toHaveLength(18);
    expect(body.properties).toMatchObject({ IUPACName: "2-acetyloxybenzoic acid", SMILES: "CC(=O)OC1=CC=CC=C1C(=O)O", InChIKey: "BSYNRYMUTXBXSQ-UHFFFAOYSA-N" });
  });

  it("preserves provenance across the cache: same retrieval time, cached true", async () => {
    const r = rig();
    const first = (await (await r.handlers.compound(authed("/api/pubchem/compounds/2244"), ctx("2244"))).json()) as CompoundDetailResponse;
    const second = (await (await r.handlers.compound(authed("/api/pubchem/compounds/2244"), ctx("2244"))).json()) as CompoundDetailResponse;
    expect(first.provenance.properties.cached).toBe(false);
    expect(second.provenance.properties).toMatchObject({ cached: true, retrievedAt: first.provenance.properties.retrievedAt });
    expect(r.fake.calls.properties).toBe(1);
  });

  it.each(["abc", "0", "-5", "1e3", "2244.5", "2244%2F..%2Fx", "99999999999"])("CID %j → 400 INVALID_CID, nothing fetched", async (cid) => {
    const r = rig();
    const res = await r.handlers.compound(authed("/api/pubchem/compounds/x"), ctx(decodeURIComponent(cid)));
    expect(res.status).toBe(400);
    expect((await errorBody(res)).error).toBe("INVALID_CID");
    expect(externalCalls).toHaveLength(0);
  });

  it("an unknown CID is a 404 COMPOUND_NOT_FOUND, not a successful empty record", async () => {
    const res = await rig().handlers.compound(authed("/api/pubchem/compounds/999000001"), ctx("999000001"));
    expect(res.status).toBe(404);
    expect((await errorBody(res)).error).toBe("COMPOUND_NOT_FOUND");
  });
});

describe("GET /api/pubchem/compounds/[cid]/image", () => {
  it("serves the PNG with the right headers and a private cache policy", async () => {
    const res = await rig().handlers.image(authed("/api/pubchem/compounds/2244/image"), ctx("2244"));
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("image/png");
    expect(res.headers.get("content-length")).toBe(String(TINY_PNG.length));
    expect(res.headers.get("cache-control")).toBe("private, max-age=86400");
    expect(res.headers.get("x-content-type-options")).toBe("nosniff");
    expect(res.headers.get("x-pubchem-retrieved-at")).toMatch(/^\d{4}-\d{2}-\d{2}T/);
    expect(Array.from(new Uint8Array(await res.arrayBuffer()))).toEqual(Array.from(TINY_PNG));
  });

  it("a missing image is a JSON 404 IMAGE_NOT_FOUND", async () => {
    const res = await rig().handlers.image(authed("/api/pubchem/compounds/999000001/image"), ctx("999000001"));
    expect(res.status).toBe(404);
    expect(res.headers.get("content-type")).toContain("application/json");
    expect((await errorBody(res)).error).toBe("IMAGE_NOT_FOUND");
  });

  it("refuses an invalid CID, and never relays an upstream answer that is not a PNG, or is too large", async () => {
    const r = rig();
    expect((await r.handlers.image(authed("/x"), ctx("abc"))).status).toBe(400);
    r.fake.queue(new Response("<html>nope</html>", { status: 200, headers: { "content-type": "text/html" } }));
    const wrongType = await r.handlers.image(authed("/x"), ctx("2244"));
    expect(wrongType.status).toBe(502);
    expect(wrongType.headers.get("content-type")).toContain("application/json");
    expect(await wrongType.text()).not.toContain("nope");
    const huge = new Uint8Array(600 * 1024);
    huge.set(TINY_PNG.subarray(0, 8));
    r.fake.images.set(2244, huge);
    expect((await r.handlers.image(authed("/x"), ctx("2244"))).status).toBe(502);
  });
});

describe("upstream failures become safe, typed errors", () => {
  const spy = () => vi.spyOn(console, "error").mockImplementation(() => undefined);

  it("a busy PubChem (HTML 503) → 503 UPSTREAM_BUSY with Retry-After, and none of its text", async () => {
    spy();
    const r = rig();
    r.fake.queue(html503(), html503());
    const res = await r.handlers.search(authed("/api/pubchem/search?q=aspirin"));
    expect(res.status).toBe(503);
    expect(res.headers.get("retry-after")).toBe("10");
    const text = await res.text();
    expect(JSON.parse(text)).toMatchObject({ error: "UPSTREAM_BUSY", retryAfter: 10 });
    expect(text).not.toMatch(/Service Unavailable|<html/i);
  });

  it("PubChem timing out → 504 UPSTREAM_TIMEOUT", async () => {
    spy();
    const r = rig();
    r.fake.queue(jsonResponse({ Fault: { Code: "PUGREST.Timeout", Message: "SECRET-UPSTREAM-DETAIL" } }, 504), jsonResponse({ Fault: { Code: "PUGREST.Timeout", Message: "SECRET-UPSTREAM-DETAIL" } }, 504));
    const res = await r.handlers.compound(authed("/api/pubchem/compounds/2244"), ctx("2244"));
    expect(res.status).toBe(504);
    expect((await errorBody(res)).error).toBe("UPSTREAM_TIMEOUT");
  });

  it("an upstream error or malformed answer → 502 UPSTREAM_ERROR without leaking upstream text or URLs", async () => {
    const log = spy();
    const r = rig();
    r.fake.queue(jsonResponse({ Fault: { Code: "PUGREST.ServerError", Message: "SECRET-UPSTREAM-DETAIL" } }, 500));
    const failed = await r.handlers.search(authed("/api/pubchem/search?q=aspirin"));
    expect(failed.status).toBe(502);
    const text = await failed.text();
    expect(JSON.parse(text).error).toBe("UPSTREAM_ERROR");
    expect(text).not.toMatch(/SECRET-UPSTREAM-DETAIL|pubchem\.ncbi|stack|at .*\(/i);
    r.fake.queue(new Response("{broken", { status: 200, headers: { "content-type": "application/json" } }));
    const malformed = await r.handlers.search(authed("/api/pubchem/search?q=aspirin"));
    expect(malformed.status).toBe(502);
    expect(JSON.stringify(log.mock.calls)).not.toContain("SECRET-UPSTREAM-DETAIL");
  });

  it("an unexpected exception inside the service → 500 INTERNAL_ERROR with nothing about it", async () => {
    const log = spy();
    const handlers = createPubChemRouteHandlers({
      service: () => ({
        cacheScope: "disabled",
        search: async () => {
          throw new Error("db password is hunter2");
        },
        getCompound: async () => {
          throw new Error("x");
        },
        getImage: async () => {
          throw new Error("x");
        },
      }),
      limiter: () => createProcessLocalUserLimiter(),
    });
    const res = await handlers.search(authed("/api/pubchem/search?q=aspirin"));
    expect(res.status).toBe(500);
    const text = await res.text();
    expect(JSON.parse(text).error).toBe("INTERNAL_ERROR");
    expect(text).not.toContain("hunter2");
    expect(JSON.stringify(log.mock.calls)).not.toContain("hunter2");
  });
});

describe("per-user rate limiting", () => {
  it("limits one user's lookups with 429 RATE_LIMITED and Retry-After, other users and the image bucket unaffected", async () => {
    const r = rig();
    const asUser = (sub: string, path: string) => new Request(url(path), { headers: cookieFor(signTestSessionToken({ sub })) });
    for (let i = 0; i < PUBCHEM_USER_LIMITS.lookup.max; i++) {
      expect((await r.handlers.search(asUser("heavy", "/api/pubchem/search?q=aspirin"))).status).toBe(200);
    }
    const limited = await r.handlers.search(asUser("heavy", "/api/pubchem/search?q=aspirin"));
    expect(limited.status).toBe(429);
    const body = await errorBody(limited);
    expect(body.error).toBe("RATE_LIMITED");
    expect(body.retryAfter).toBeGreaterThanOrEqual(1);
    expect(limited.headers.get("retry-after")).toBe(String(body.retryAfter));
    // the detail route shares the lookup bucket
    expect((await r.handlers.compound(asUser("heavy", "/x"), ctx("2244"))).status).toBe(429);
    // another user, and this user's image bucket, are not affected
    expect((await r.handlers.search(asUser("light", "/api/pubchem/search?q=aspirin"))).status).toBe(200);
    expect((await r.handlers.image(asUser("heavy", "/x"), ctx("2244"))).status).toBe(200);
  });

  it("limits image requests with a larger allowance", async () => {
    const r = rig();
    for (let i = 0; i < PUBCHEM_USER_LIMITS.image.max; i++) expect((await r.handlers.image(authed("/x"), ctx("2244"))).status).toBe(200);
    expect((await r.handlers.image(authed("/x"), ctx("2244"))).status).toBe(429);
  });

  it("a limited request fetches nothing from PubChem", async () => {
    const r = rig();
    for (let i = 0; i < PUBCHEM_USER_LIMITS.lookup.max; i++) await r.handlers.search(authed("/api/pubchem/search?q=aspirin"));
    const before = externalCalls.length;
    expect((await r.handlers.search(authed("/api/pubchem/search?q=other"))).status).toBe(429);
    expect(externalCalls).toHaveLength(before);
  });

  it("when no shared limiter exists (production without Upstash) every request is refused, fail closed", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const r = rig({ limiter: createUnavailableUserLimiter() });
    for (const e of ENDPOINTS) {
      const res = await e.call(r, authed(e.path));
      expect(res.status).toBe(503);
      expect((await errorBody(res)).error).toBe("SERVICE_UNAVAILABLE");
    }
    expect(externalCalls).toHaveLength(0);
  });
});

describe("shared PubChem request budget", () => {
  it("without a shared budget (production without Upstash) PubChem is never contacted and callers see SERVICE_UNAVAILABLE", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const r = rig({ budget: createUnavailableBudget("no shared budget") });
    for (const e of ENDPOINTS) {
      const res = await e.call(r, authed(e.path));
      expect(res.status, e.name).toBe(503);
      expect((await errorBody(res)).error).toBe("SERVICE_UNAVAILABLE");
    }
    expect(externalCalls).toHaveLength(0);
  });

  it("an exhausted budget → 503 UPSTREAM_BUSY with a Retry-After", async () => {
    const budget = createProcessLocalBudget({ ratePerSecond: 1, burst: 1, now: () => 0 });
    const r = rig({ budget });
    await budget.acquire(); // spend the only token
    const res = await r.handlers.image(authed("/x"), ctx("2244"));
    expect(res.status).toBe(503);
    expect((await errorBody(res)).error).toBe("UPSTREAM_BUSY");
    expect(res.headers.get("retry-after")).toBe("1");
    expect(externalCalls).toHaveLength(0);
  });
});
