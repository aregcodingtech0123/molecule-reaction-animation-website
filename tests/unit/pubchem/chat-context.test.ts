// @vitest-environment node
/**
 * PubChem Phase 3: the chat-context helper in isolation (selector parsing, the failure envelope, input immutability).
 * Pure: injected fakes, no network, no billing, no model.
 */
import { describe, expect, it, vi } from "vitest";
import {
  parsePubChemChatSelector,
  pubchemChatFailureResponse,
  resolvePubChemChatContext,
  type PubChemChatDeps,
} from "@/lib/pubchem/chat-context";
import type { GeminiTextContent } from "@/lib/pubchem/gemini-request";
import { ASPIRIN_PROPERTIES } from "../../fixtures/pubchem/responses";

const { CID: _cid, ...ROW } = ASPIRIN_PROPERTIES.PropertyTable.Properties[0]!;
void _cid;

const compound = (extra: Record<string, unknown> = {}) => ({
  cid: 2244,
  properties: ROW,
  missingProperties: [],
  rejectedProperties: [],
  provenance: { properties: { retrievedAt: "2026-11-20T08:00:00.000Z", cached: true } },
  ...extra,
});

function deps(getCompound = vi.fn(async () => compound() as never)): PubChemChatDeps & { getCompound: typeof getCompound; check: ReturnType<typeof vi.fn> } {
  const check = vi.fn(async () => ({ allowed: true as const }));
  return {
    service: () => ({ getCompound }) as never,
    limiter: () => ({ scope: "process-local", check }) as never,
    getCompound,
    check,
  };
}

const conversation = (): GeminiTextContent[] => [
  { role: "user", parts: [{ text: "Hi" }] },
  { role: "model", parts: [{ text: "Hello" }] },
  { role: "user", parts: [{ text: "Question?" }] },
];

describe("parsePubChemChatSelector", () => {
  it("accepts exactly { cid: <positive safe integer> }", () => {
    expect(parsePubChemChatSelector({ cid: 2244 })).toEqual({ ok: true, cid: 2244 });
    expect(parsePubChemChatSelector({ cid: 2_147_483_647 })).toEqual({ ok: true, cid: 2_147_483_647 });
  });

  it.each([[null], [undefined], [[]], ["x"], [5], [{}], [{ cid: 1, a: 1 }], [{ a: 1 }]])("INVALID_CONTEXT for %j", (raw) => {
    expect(parsePubChemChatSelector(raw)).toEqual({ ok: false, error: "INVALID_CONTEXT" });
  });

  it.each([["2244"], [0], [-1], [1.5], [2 ** 31], [Number.MAX_SAFE_INTEGER + 2], [null], [true], [{}], [[2244]]])("INVALID_CID for cid %j", (cid) => {
    expect(parsePubChemChatSelector({ cid })).toEqual({ ok: false, error: "INVALID_CID" });
  });
});

describe("resolvePubChemChatContext", () => {
  it("without a selector returns the request as a copy and touches nothing", async () => {
    const d = deps();
    const contents = conversation();
    const r = await resolvePubChemChatContext({ selector: undefined, userId: "u", systemInstruction: "SYS", contents }, d);
    expect(r).toEqual({ kind: "ordinary", systemInstruction: "SYS", contents });
    if (r.kind !== "ordinary") throw new Error();
    expect(r.contents).not.toBe(contents);
    expect(d.check).not.toHaveBeenCalled();
    expect(d.getCompound).not.toHaveBeenCalled();
  });

  it("with context: consumes one 'lookup' unit for the user, retrieves, and never mutates the conversation", async () => {
    const d = deps();
    const contents = conversation();
    const snapshot = structuredClone(contents);
    const r = await resolvePubChemChatContext({ selector: { cid: 2244 }, userId: "user-7", systemInstruction: "SYS", contents }, d);
    expect(d.check).toHaveBeenCalledExactlyOnceWith("lookup", "user-7");
    expect(d.getCompound).toHaveBeenCalledExactlyOnceWith(2244);
    expect(r.kind).toBe("context");
    if (r.kind !== "context") throw new Error();
    expect(r.contents).toHaveLength(4);
    expect(r.contents.at(-1)).toEqual({ role: "user", parts: [{ text: "Question?" }] });
    expect(r.pubchemContext.cached).toBe(true);
    expect(r.pubchemContext.retrievedAt).toBe("2026-11-20T08:00:00.000Z");
    expect(contents).toEqual(snapshot);
  });

  it("composition that cannot place the context turn (last turn not from the user) is a generic INTERNAL_ERROR", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const bad: GeminiTextContent[] = [{ role: "user", parts: [{ text: "a" }] }, { role: "model", parts: [{ text: "b" }] }];
    const r = await resolvePubChemChatContext({ selector: { cid: 2244 }, userId: "u", systemInstruction: "SYS", contents: bad }, deps());
    expect(r).toEqual({ kind: "failure", failure: { status: 500, error: "INTERNAL_ERROR" } });
  });
});

describe("pubchemChatFailureResponse", () => {
  it("is { error } with no-store and no message, charged or retry header when no hint is known", async () => {
    const res = pubchemChatFailureResponse({ status: 500, error: "INTERNAL_ERROR" });
    expect(res.status).toBe(500);
    expect(await res.json()).toEqual({ error: "INTERNAL_ERROR" });
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(res.headers.get("retry-after")).toBeNull();
  });

  it("adds an integer retryAfter and a matching Retry-After header together, only when a hint exists", async () => {
    const res = pubchemChatFailureResponse({ status: 429, error: "PUBCHEM_RATE_LIMITED", retryAfter: 12 });
    expect(await res.json()).toEqual({ error: "PUBCHEM_RATE_LIMITED", retryAfter: 12 });
    expect(res.headers.get("retry-after")).toBe("12");
  });
});

describe("resolvePubChemChatContext: the record must be the selected compound (T3 amendment)", () => {
  it("a record of another CID is the generic INTERNAL_ERROR: one limiter unit, one retrieval, nothing composed, a fixed log only", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const d = deps(vi.fn(async () => compound({ cid: 9999 }) as never));
    const contents = conversation();
    const snapshot = structuredClone(contents);
    const r = await resolvePubChemChatContext({ selector: { cid: 2244 }, userId: "user-secret-id", systemInstruction: "SYS", contents }, d);
    expect(r).toEqual({ kind: "failure", failure: { status: 500, error: "INTERNAL_ERROR" } });
    expect(d.check).toHaveBeenCalledExactlyOnceWith("lookup", "user-secret-id");
    expect(d.getCompound).toHaveBeenCalledExactlyOnceWith(2244);
    expect(error.mock.calls).toEqual([["[api/chat] PubChem record identity check failed", { reason: "cid_mismatch" }]]);
    expect(JSON.stringify(error.mock.calls)).not.toMatch(/2244|9999|user-secret-id/);
    expect(contents).toEqual(snapshot);
  });

  it.each([[undefined], [null], ["2244"], [2244.5], [Number.NaN], [[2244]]])("a record whose cid is %j is refused too", async (cid) => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const d = deps(vi.fn(async () => compound({ cid }) as never));
    const r = await resolvePubChemChatContext({ selector: { cid: 2244 }, userId: "u", systemInstruction: "SYS", contents: conversation() }, d);
    expect(r).toEqual({ kind: "failure", failure: { status: 500, error: "INTERNAL_ERROR" } });
  });

  it("the refusal is rendered as the established 500 body with Cache-Control: no-store", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const d = deps(vi.fn(async () => compound({ cid: 9999 }) as never));
    const r = await resolvePubChemChatContext({ selector: { cid: 2244 }, userId: "u", systemInstruction: "SYS", contents: conversation() }, d);
    if (r.kind !== "failure") throw new Error("expected a failure");
    const res = pubchemChatFailureResponse(r.failure);
    expect(res.status).toBe(500);
    expect(await res.json()).toEqual({ error: "INTERNAL_ERROR" });
    expect(res.headers.get("cache-control")).toBe("no-store");
  });

  it("a record of the selected CID still yields context (the check changes nothing for a correct record)", async () => {
    const d = deps(vi.fn(async () => compound({ cid: 2244 }) as never));
    const r = await resolvePubChemChatContext({ selector: { cid: 2244 }, userId: "u", systemInstruction: "SYS", contents: conversation() }, d);
    expect(r.kind).toBe("context");
    if (r.kind === "context") expect(r.pubchemContext.cid).toBe(2244);
  });
});
