/**
 * PubChem Phase 1: the server-only HTTP client. Every request goes through the test network guard and is answered
 * by `stubExternal`; the live PubChem API is never contacted (the guard throws for any unstubbed external call).
 */
import http from "node:http";
import type { AddressInfo } from "node:net";
import { afterEach, describe, expect, it, vi } from "vitest";
import { externalCalls, jsonResponse, stubExternal } from "../../../scripts/test/network-guard.mjs";
import { createPubChemClient, getPubChemClient, type PubChemClientOptions } from "@/lib/pubchem/client";
import { PUBCHEM_PROPERTY_TAGS } from "@/lib/pubchem/constants";
import { PubChemError } from "@/lib/pubchem/errors";
import { createProcessLocalBudget, createUnavailableBudget, type PubChemRequestBudget } from "@/lib/pubchem/request-budget";
import {
  ASPIRIN_PROPERTIES,
  ASPIRIN_SYNONYMS,
  FAULT_BAD_REQUEST,
  FAULT_NOT_FOUND,
  FAULT_SERVER_BUSY,
  HTML_503_BODY,
  LIVE_ASPIRIN_SYNONYMS_SAMPLE,
  LIVE_JSON_CONTENT_TYPE,
  LIVE_THROTTLE_HEADER,
  LIVE_UNKNOWN_CID_PROPERTIES,
  MANY_SYNONYMS,
  NAME_SEARCH_MANY,
  NAME_SEARCH_MULTIPLE,
  NAME_SEARCH_SINGLE,
  SPARSE_PROPERTIES,
  THROTTLE_BLACK,
  THROTTLE_GREEN,
  THROTTLE_RED,
  TINY_PNG,
} from "../../fixtures/pubchem/responses";

const HOST = "pubchem.ncbi.nlm.nih.gov";
const ORIGIN = `https://${HOST}`;
const FIXED_NOW = new Date("2026-11-27T12:00:00.000Z");

type Handler = (url: URL, init: RequestInit) => Response | Promise<Response>;

/** Answers PubChem requests in order; the last handler repeats. Records each request's init. */
function stubPubChem(...handlers: Handler[]) {
  const inits: RequestInit[] = [];
  let i = 0;
  stubExternal(HOST, (url: URL, init: RequestInit) => {
    inits.push(init);
    const handler = handlers[Math.min(i++, handlers.length - 1)]!;
    return handler(url, init);
  });
  return inits;
}

const json = (body: unknown, status = 200, headers: Record<string, string> = {}): Handler => () => jsonResponse(body, status, headers);
const html503: Handler = () => new Response(HTML_503_BODY, { status: 503, headers: { "content-type": "text/html" } });
const png: Handler = () => new Response(TINY_PNG, { status: 200, headers: { "content-type": "image/png" } });

function makeClient(overrides: Partial<PubChemClientOptions> = {}) {
  let clock = FIXED_NOW.getTime();
  const sleep = vi.fn(async () => undefined);
  const client = createPubChemClient({
    budget: createProcessLocalBudget({ ratePerSecond: 1000, burst: 1000 }),
    now: () => new Date(clock),
    sleep,
    random: () => 0,
    ...overrides,
  });
  return { client, sleep, advance: (ms: number) => (clock += ms) };
}

async function errorOf(promise: Promise<unknown>): Promise<PubChemError> {
  try {
    await promise;
  } catch (err) {
    expect(err).toBeInstanceOf(PubChemError);
    return err as PubChemError;
  }
  throw new Error("expected the call to fail");
}

afterEach(() => {
  // Defence in depth: whatever a test did, nothing but the fixed PubChem origin was ever requested.
  for (const call of externalCalls) expect(call.url.startsWith(`${ORIGIN}/rest/pug/`)).toBe(true);
});

describe("searchCidsByName", () => {
  it("POSTs the name form-encoded to the fixed endpoint and returns the CID with provenance", async () => {
    const inits = stubPubChem(json(NAME_SEARCH_SINGLE, 200, { "X-Throttling-Control": THROTTLE_GREEN }));
    const { client } = makeClient();

    const result = await client.searchCidsByName("  aspirin ");

    expect(externalCalls).toHaveLength(1);
    expect(externalCalls[0]).toMatchObject({
      url: `${ORIGIN}/rest/pug/compound/name/cids/JSON`,
      method: "POST",
      body: "name=aspirin",
    });
    expect(externalCalls[0]!.headers["content-type"]).toBe("application/x-www-form-urlencoded");
    expect(externalCalls[0]!.headers.accept).toBe("application/json");
    expect(inits[0]!.redirect).toBe("manual");
    expect(result).toEqual({
      query: "aspirin",
      cids: [2244],
      totalMatches: 1,
      truncated: false,
      ambiguous: false,
      provenance: {
        source: "PubChem",
        publisher: "National Center for Biotechnology Information (NCBI)",
        operation: "name-to-cids",
        method: "POST",
        endpoint: "/rest/pug/compound/name/cids/JSON",
        requestUrl: `${ORIGIN}/rest/pug/compound/name/cids/JSON`,
        recordUrls: [`${ORIGIN}/compound/2244`],
        retrievedAt: "2026-11-27T12:00:00.000Z",
        throttle: {
          requestCount: { level: "Green", percent: 0 },
          requestTime: { level: "Green", percent: 0 },
          service: { level: "Green", percent: 20 },
        },
      },
    });
  });

  it("encodes special characters in the POST body, never in the URL", async () => {
    stubPubChem(json(NAME_SEARCH_SINGLE));
    const { client } = makeClient();
    const name = "(+)-α-pinene/1 & 2#?";

    await client.searchCidsByName(name);

    const call = externalCalls[0]!;
    expect(call.url).toBe(`${ORIGIN}/rest/pug/compound/name/cids/JSON`);
    expect(call.body).toBe("name=%28%2B%29-%CE%B1-pinene%2F1+%26+2%23%3F");
    expect(new URLSearchParams(call.body!).get("name")).toBe(name);
  });

  it("flags several matches as ambiguous and caps the list at 10", async () => {
    stubPubChem(json(NAME_SEARCH_MULTIPLE), json(NAME_SEARCH_MANY));
    const { client } = makeClient();

    const glucose = await client.searchCidsByName("glucose");
    expect(glucose).toMatchObject({ cids: [5793, 107526, 79025, 64689], totalMatches: 4, ambiguous: true, truncated: false });

    const many = await client.searchCidsByName("many");
    expect(many.cids).toHaveLength(10);
    expect(many).toMatchObject({ totalMatches: 15, truncated: true, ambiguous: true });
    expect(many.provenance.recordUrls).toHaveLength(10);
  });

  it("maps a 404 Fault to NOT_FOUND with the fault code", async () => {
    stubPubChem(json(FAULT_NOT_FOUND, 404));
    const err = await errorOf(makeClient().client.searchCidsByName("no-such-compound-xyz"));
    expect(err.code).toBe("NOT_FOUND");
    expect(err.details).toMatchObject({ httpStatus: 404, faultCode: "PUGREST.NotFound" });
    expect(externalCalls).toHaveLength(1);
  });

  it("refuses invalid names without contacting PubChem", async () => {
    const { client } = makeClient();
    for (const bad of ["", "   ", "a".repeat(201), "x\u0000y", 7]) {
      expect((await errorOf(client.searchCidsByName(bad))).code).toBe("INVALID_INPUT");
    }
    expect(externalCalls).toHaveLength(0);
  });
});

describe("getCompoundProperties", () => {
  it("GETs the documented property tags for the CIDs and keeps MolecularWeight a string", async () => {
    stubPubChem(json(ASPIRIN_PROPERTIES));
    const { client } = makeClient();

    const result = await client.getCompoundProperties([2244]);

    expect(externalCalls[0]).toMatchObject({
      method: "GET",
      url: `${ORIGIN}/rest/pug/compound/cid/2244/property/${PUBCHEM_PROPERTY_TAGS.join(",")}/JSON`,
      body: null,
    });
    expect(externalCalls[0]!.url).not.toMatch(/CanonicalSMILES|IsomericSMILES/);
    const [record] = result.records;
    expect(record!.properties.MolecularWeight).toBe("180.16");
    expect(typeof record!.properties.MolecularWeight).toBe("string");
    expect(record!.properties.SMILES).toBe("CC(=O)OC1=CC=CC=C1C(=O)O");
    expect(result.provenance).toMatchObject({
      operation: "cid-properties",
      method: "GET",
      endpoint: "/rest/pug/compound/cid/{cid}/property/{properties}/JSON",
      recordUrls: [`${ORIGIN}/compound/2244`],
      retrievedAt: "2026-11-27T12:00:00.000Z",
      throttle: null,
    });
    expect(result.requestedProperties).toEqual([...PUBCHEM_PROPERTY_TAGS]);
  });

  it("reports missing optional properties and CIDs PubChem did not return", async () => {
    stubPubChem(json(SPARSE_PROPERTIES));
    const result = await makeClient().client.getCompoundProperties([5793, 2244]);
    expect(externalCalls[0]!.url).toContain("/compound/cid/5793,2244/property/");
    expect(result.records[0]!.missingProperties).toContain("SMILES");
    expect(result.records[0]!.properties).not.toHaveProperty("SMILES");
    expect(result.notReturnedCids).toEqual([2244]);
  });

  it("refuses invalid CIDs without contacting PubChem", async () => {
    const { client } = makeClient();
    for (const bad of [[], ["../2244"], [0], ["2244/../../x"], Array.from({ length: 11 }, (_, i) => i + 1)]) {
      expect((await errorOf(client.getCompoundProperties(bad))).code).toBe("INVALID_INPUT");
    }
    expect(externalCalls).toHaveLength(0);
  });
});

describe("getSynonyms", () => {
  it("normalises and caps synonyms with provenance", async () => {
    stubPubChem(json(ASPIRIN_SYNONYMS), json(MANY_SYNONYMS));
    const { client } = makeClient();

    const aspirin = await client.getSynonyms("2244");
    expect(externalCalls[0]).toMatchObject({ method: "GET", url: `${ORIGIN}/rest/pug/compound/cid/2244/synonyms/JSON` });
    expect(aspirin.synonyms).toEqual(["aspirin", "ACETYLSALICYLIC ACID", "50-78-2", "2-Acetoxybenzoic acid"]);
    expect(aspirin.provenance.operation).toBe("cid-synonyms");

    const many = await client.getSynonyms(2244);
    expect(many.synonyms).toHaveLength(20);
    expect(many).toMatchObject({ totalAvailable: 50, truncated: true });
  });
});

describe("getCompoundPng", () => {
  it("GETs the fixed-size 2D PNG and returns the bytes", async () => {
    stubPubChem(png);
    const result = await makeClient().client.getCompoundPng(2244);
    expect(externalCalls[0]).toMatchObject({ method: "GET", url: `${ORIGIN}/rest/pug/compound/cid/2244/PNG?image_size=large` });
    expect(externalCalls[0]!.headers.accept).toBe("image/png");
    expect(result.contentType).toBe("image/png");
    expect(Array.from(result.bytes)).toEqual(Array.from(TINY_PNG));
    expect(result.provenance).toMatchObject({ operation: "cid-png", recordUrls: [`${ORIGIN}/compound/2244`] });
  });

  it("rejects a 200 that is not a PNG", async () => {
    stubPubChem(() => new Response("<html></html>", { status: 200, headers: { "content-type": "image/png" } }));
    expect((await errorOf(makeClient().client.getCompoundPng(2244))).code).toBe("UPSTREAM_BAD_RESPONSE");
  });

  it("caps the image size", async () => {
    const big = new Uint8Array(600 * 1024);
    big.set(TINY_PNG.subarray(0, 8));
    stubPubChem(() => new Response(big, { status: 200, headers: { "content-type": "image/png" } }));
    expect((await errorOf(makeClient().client.getCompoundPng(2244))).code).toBe("RESPONSE_TOO_LARGE");
  });
});

describe("malformed and unexpected answers", () => {
  it("rejects malformed JSON", async () => {
    stubPubChem(() => new Response('{"IdentifierList": {"CID": [22', { status: 200, headers: { "content-type": "application/json" } }));
    expect((await errorOf(makeClient().client.searchCidsByName("aspirin"))).code).toBe("UPSTREAM_BAD_RESPONSE");
  });

  it("rejects a 200 HTML page where JSON was expected", async () => {
    stubPubChem(() => new Response(HTML_503_BODY, { status: 200, headers: { "content-type": "text/html" } }));
    expect((await errorOf(makeClient().client.getSynonyms(2244))).code).toBe("UPSTREAM_BAD_RESPONSE");
  });

  it("rejects valid JSON of the wrong shape", async () => {
    stubPubChem(json({ PropertyTable: { Properties: [{ CID: 999 }] } }));
    expect((await errorOf(makeClient().client.getCompoundProperties([2244]))).code).toBe("UPSTREAM_BAD_RESPONSE");
  });

  it("maps a 400 Fault to UPSTREAM_BAD_REQUEST and a 500 to UPSTREAM_ERROR, without retrying", async () => {
    stubPubChem(json(FAULT_BAD_REQUEST, 400), json({ Fault: { Code: "PUGREST.ServerError", Message: "x" } }, 500));
    const { client, sleep } = makeClient();
    const bad = await errorOf(client.getSynonyms(2244));
    expect(bad).toMatchObject({ code: "UPSTREAM_BAD_REQUEST", details: { httpStatus: 400, faultCode: "PUGREST.BadRequest" } });
    expect((await errorOf(client.getSynonyms(2244))).code).toBe("UPSTREAM_ERROR");
    expect(externalCalls).toHaveLength(2);
    expect(sleep).not.toHaveBeenCalled();
  });
});

describe("busy, throttled and timed-out PubChem", () => {
  it("retries an HTML 503 once, then reports UPSTREAM_BUSY", async () => {
    stubPubChem(html503);
    const { client, sleep } = makeClient();
    const err = await errorOf(client.searchCidsByName("aspirin"));
    expect(err).toMatchObject({ code: "UPSTREAM_BUSY", details: { httpStatus: 503 } });
    expect(err.details.faultCode).toBeUndefined();
    expect(externalCalls).toHaveLength(2);
    expect(sleep).toHaveBeenCalledTimes(1);
    expect(sleep).toHaveBeenCalledWith(500, undefined);
  });

  it("succeeds when the single retry succeeds", async () => {
    stubPubChem(json(FAULT_SERVER_BUSY, 503, { "Retry-After": "3" }), json(NAME_SEARCH_SINGLE));
    const result = await makeClient().client.searchCidsByName("aspirin");
    expect(result.cids).toEqual([2244]);
    expect(externalCalls).toHaveLength(2);
  });

  it("reports the Fault code and Retry-After of a JSON 503", async () => {
    stubPubChem(json(FAULT_SERVER_BUSY, 503, { "Retry-After": "3" }));
    const err = await errorOf(makeClient().client.searchCidsByName("aspirin"));
    expect(err.details).toMatchObject({ faultCode: "PUGREST.ServerBusy", retryAfterSeconds: 3 });
  });

  it("does not retry when PubChem's throttle status is Red", async () => {
    stubPubChem(json(FAULT_SERVER_BUSY, 503, { "X-Throttling-Control": THROTTLE_RED }));
    const { client, sleep } = makeClient();
    const err = await errorOf(client.searchCidsByName("aspirin"));
    expect(err.code).toBe("UPSTREAM_BUSY");
    expect(err.details.throttle?.requestCount).toEqual({ level: "Red", percent: 80 });
    expect(externalCalls).toHaveLength(1);
    expect(sleep).not.toHaveBeenCalled();
  });

  it("stops sending for 10 s after a Black status, without contacting PubChem", async () => {
    stubPubChem(json(NAME_SEARCH_SINGLE, 200, { "X-Throttling-Control": THROTTLE_BLACK }), json(NAME_SEARCH_SINGLE));
    const { client, advance } = makeClient();
    await client.searchCidsByName("aspirin");

    const err = await errorOf(client.searchCidsByName("aspirin"));
    expect(err).toMatchObject({ code: "UPSTREAM_BUSY", details: { retryAfterSeconds: 10 } });
    expect(externalCalls).toHaveLength(1);

    advance(10_000);
    await expect(client.searchCidsByName("aspirin")).resolves.toMatchObject({ cids: [2244] });
    expect(externalCalls).toHaveLength(2);
  });

  it("retries a 504 once", async () => {
    stubPubChem(json({ Fault: { Code: "PUGREST.Timeout", Message: "timeout" } }, 504));
    const err = await errorOf(makeClient().client.getSynonyms(2244));
    expect(err).toMatchObject({ code: "UPSTREAM_TIMEOUT", details: { faultCode: "PUGREST.Timeout" } });
    expect(externalCalls).toHaveLength(2);
  });

  it("applies the per-request deadline and does not retry it", async () => {
    stubPubChem((_url, init) => new Promise((_resolve, reject) => init.signal!.addEventListener("abort", () => reject(init.signal!.reason))));
    const { client, sleep } = makeClient({ deadlineMs: 30 });
    const err = await errorOf(client.searchCidsByName("aspirin"));
    expect(err.code).toBe("UPSTREAM_TIMEOUT");
    expect(externalCalls).toHaveLength(1);
    expect(sleep).not.toHaveBeenCalled();
  });

  it("uses an 8 second deadline by default", async () => {
    vi.useFakeTimers();
    try {
      stubPubChem((_url, init) => new Promise((_resolve, reject) => init.signal!.addEventListener("abort", () => reject(init.signal!.reason))));
      const { client } = makeClient();
      const pending = errorOf(client.searchCidsByName("aspirin"));
      await vi.advanceTimersByTimeAsync(7_999);
      expect(externalCalls).toHaveLength(1);
      await vi.advanceTimersByTimeAsync(1);
      expect((await pending).code).toBe("UPSTREAM_TIMEOUT");
    } finally {
      vi.useRealTimers();
    }
  });

  it("reports a network failure as UPSTREAM_UNAVAILABLE", async () => {
    stubPubChem(() => Promise.reject(new TypeError("fetch failed")));
    expect((await errorOf(makeClient().client.getSynonyms(2244))).code).toBe("UPSTREAM_UNAVAILABLE");
  });
});

describe("cancellation", () => {
  it("does nothing when the caller's signal is already aborted", async () => {
    const controller = new AbortController();
    controller.abort();
    const err = await errorOf(makeClient().client.searchCidsByName("aspirin", { signal: controller.signal }));
    expect(err.code).toBe("CANCELLED");
    expect(externalCalls).toHaveLength(0);
  });

  it("aborts an in-flight request when the caller cancels", async () => {
    const controller = new AbortController();
    stubPubChem((_url, init) => {
      setTimeout(() => controller.abort(), 5);
      return new Promise((_resolve, reject) => init.signal!.addEventListener("abort", () => reject(init.signal!.reason)));
    });
    const err = await errorOf(makeClient().client.searchCidsByName("aspirin", { signal: controller.signal }));
    expect(err.code).toBe("CANCELLED");
    expect(externalCalls).toHaveLength(1);
  });

  it("stops during the retry delay when the caller cancels", async () => {
    const controller = new AbortController();
    stubPubChem(html503);
    const sleep = vi.fn(async (_ms: number, signal?: AbortSignal) => {
      controller.abort();
      throw signal!.reason;
    });
    const err = await errorOf(makeClient({ sleep }).client.searchCidsByName("aspirin", { signal: controller.signal }));
    expect(err.code).toBe("CANCELLED");
    expect(externalCalls).toHaveLength(1);
  });
});

describe("response size limits", () => {
  it("refuses a declared Content-Length over the cap without reading it", async () => {
    stubPubChem(() => new Response("{}", { status: 200, headers: { "content-type": "application/json", "content-length": String(2 * 1024 * 1024) } }));
    expect((await errorOf(makeClient().client.getSynonyms(2244))).code).toBe("RESPONSE_TOO_LARGE");
  });

  it("stops reading a streamed body once it passes the cap", async () => {
    let chunks = 0;
    stubPubChem(
      () =>
        new Response(
          new ReadableStream<Uint8Array>({
            pull(controller) {
              chunks++;
              controller.enqueue(new Uint8Array(64 * 1024).fill(0x20));
            },
          }),
          { status: 200, headers: { "content-type": "application/json" } },
        ),
    );
    expect((await errorOf(makeClient().client.getSynonyms(2244))).code).toBe("RESPONSE_TOO_LARGE");
    expect(chunks).toBeLessThan(40);
  });
});

describe("redirects", () => {
  it("is never asked to follow one and rejects a 3xx answer without retrying", async () => {
    const inits = stubPubChem(() => new Response(null, { status: 302, headers: { location: "https://evil.example/" } }));
    const { client, sleep } = makeClient();
    const err = await errorOf(client.getCompoundPng(2244));
    expect(err).toMatchObject({ code: "REDIRECT_REJECTED", details: { httpStatus: 302 } });
    expect(inits[0]!.redirect).toBe("manual");
    expect(externalCalls).toHaveLength(1);
    expect(sleep).not.toHaveBeenCalled();
  });
});

/**
 * Real Node `fetch` against a loopback server (the network guard lets 127.0.0.1 through; PubChem is never contacted).
 * The client's own fetch hook only swaps the host, so method, headers, body, `redirect` mode and signal are the real ones.
 */
describe("real fetch semantics (loopback)", () => {
  async function withLoopback(
    handler: (req: http.IncomingMessage, res: http.ServerResponse, body: string) => void,
    run: (client: ReturnType<typeof makeClient>["client"], seen: { method?: string; url?: string; headers?: http.IncomingHttpHeaders; body?: string }) => Promise<void>,
  ) {
    const seen: { method?: string; url?: string; headers?: http.IncomingHttpHeaders; body?: string } = {};
    const server = http.createServer((req, res) => {
      const chunks: Buffer[] = [];
      req.on("data", (c: Buffer) => chunks.push(c));
      req.on("end", () => {
        seen.method = req.method;
        seen.url = req.url;
        seen.headers = req.headers;
        seen.body = Buffer.concat(chunks).toString("utf8");
        handler(req, res, seen.body);
      });
    });
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    const toLoopback: typeof fetch = (input, init) => {
      const url = new URL(input instanceof URL ? input.href : String(input));
      return globalThis.fetch(`${base}${url.pathname}${url.search}`, init);
    };
    try {
      await run(makeClient({ fetch: toLoopback }).client, seen);
    } finally {
      server.closeAllConnections();
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  }

  it("a real 302 is not followed and is classified REDIRECT_REJECTED (not UPSTREAM_UNAVAILABLE)", async () => {
    let requests = 0;
    await withLoopback(
      (_req, res) => {
        requests++;
        res.writeHead(302, { Location: "http://127.0.0.1:1/elsewhere" }).end("moved");
      },
      async (client) => {
        const err = await errorOf(client.getCompoundPng(2244));
        expect(err).toMatchObject({ code: "REDIRECT_REJECTED", details: { httpStatus: 302 } });
      },
    );
    expect(requests).toBe(1);
  });

  it("sends the name search as a form-encoded POST and reads a chunked live-shaped JSON answer", async () => {
    await withLoopback(
      (_req, res) => {
        res.writeHead(200, { "Content-Type": LIVE_JSON_CONTENT_TYPE, "X-Throttling-Control": LIVE_THROTTLE_HEADER });
        res.write(JSON.stringify(NAME_SEARCH_SINGLE).slice(0, 10));
        res.end(JSON.stringify(NAME_SEARCH_SINGLE).slice(10));
      },
      async (client, seen) => {
        const result = await client.searchCidsByName("aspirin");
        expect(result.cids).toEqual([2244]);
        expect(result.provenance.throttle?.service).toEqual({ level: "Green", percent: 20 });
        expect(seen).toMatchObject({ method: "POST", url: "/rest/pug/compound/name/cids/JSON", body: "name=aspirin" });
        expect(seen.headers!["content-type"]).toBe("application/x-www-form-urlencoded");
        expect(seen.headers!.accept).toBe("application/json");
      },
    );
  });
});

describe("answers captured from the live API on 2026-11-27", () => {
  const headers = { "X-Throttling-Control": LIVE_THROTTLE_HEADER };

  it("name search → CID", async () => {
    stubPubChem(json(NAME_SEARCH_SINGLE, 200, headers));
    const result = await makeClient().client.searchCidsByName("aspirin");
    expect(result).toMatchObject({ query: "aspirin", cids: [2244], totalMatches: 1, ambiguous: false });
    expect(result.provenance.throttle?.requestCount).toEqual({ level: "Green", percent: 1 });
  });

  it("properties: all 18 returned, nothing missing or rejected, MolecularWeight a string", async () => {
    stubPubChem(json(ASPIRIN_PROPERTIES, 200, headers));
    const { records, notReturnedCids } = await makeClient().client.getCompoundProperties([2244]);
    expect(notReturnedCids).toEqual([]);
    expect(records[0]!.returnedProperties).toHaveLength(PUBCHEM_PROPERTY_TAGS.length);
    expect(records[0]!.missingProperties).toEqual([]);
    expect(records[0]!.rejectedProperties).toEqual([]);
    expect(records[0]!.properties).toMatchObject({ MolecularWeight: "180.16", Title: "Aspirin", XLogP: 1.2, Complexity: 212, Charge: 0 });
  });

  it("synonyms: first 25 of 737 → 20 kept in PubChem's order, the rest counted", async () => {
    stubPubChem(json(LIVE_ASPIRIN_SYNONYMS_SAMPLE, 200, headers));
    const result = await makeClient().client.getSynonyms(2244);
    expect(result.synonyms).toHaveLength(20);
    expect(result.synonyms.slice(0, 3)).toEqual(["aspirin", "ACETYLSALICYLIC ACID", "50-78-2"]);
    expect(result).toMatchObject({ totalAvailable: 25, truncated: true });
  });

  it("an unknown CID is answered 200 with a CID-only row: reported NOT_FOUND, not as a compound with every property missing", async () => {
    stubPubChem(json(LIVE_UNKNOWN_CID_PROPERTIES, 200, headers));
    const err = await errorOf(makeClient().client.getCompoundProperties([2147483647]));
    expect(err).toMatchObject({ code: "NOT_FOUND", details: { httpStatus: 200 } });
  });

  it("with several CIDs, a CID-only row is listed in notReturnedCids and the found record is kept", async () => {
    stubPubChem(
      json(
        { PropertyTable: { Properties: [ASPIRIN_PROPERTIES.PropertyTable.Properties[0], { CID: 2147483647 }] } },
        200,
        headers,
      ),
    );
    const result = await makeClient().client.getCompoundProperties([2244, 2147483647]);
    expect(result.records.map((r) => r.cid)).toEqual([2244]);
    expect(result.notReturnedCids).toEqual([2147483647]);
    expect(result.provenance.recordUrls).toEqual([`${ORIGIN}/compound/2244`]);
  });
});

describe("request budget", () => {
  it("does not contact PubChem when the shared budget is used up", async () => {
    const exhausted: PubChemRequestBudget = {
      scope: "shared",
      acquire: async () => ({ allowed: false, reason: "BUDGET_EXHAUSTED", retryAfterMs: 1_500 }),
    };
    const err = await errorOf(makeClient({ budget: exhausted }).client.searchCidsByName("aspirin"));
    expect(err).toMatchObject({ code: "RATE_BUDGET_EXHAUSTED", details: { retryAfterSeconds: 2 } });
    expect(externalCalls).toHaveLength(0);
  });

  it("does not contact PubChem when no shared budget exists (production without Upstash)", async () => {
    const { client } = makeClient({ budget: createUnavailableBudget("no shared budget") });
    expect(client.budgetScope).toBe("unavailable");
    expect((await errorOf(client.getCompoundPng(2244))).code).toBe("RATE_BUDGET_UNAVAILABLE");
    expect(externalCalls).toHaveLength(0);
  });

  it("draws once per attempt, including the retry", async () => {
    stubPubChem(html503, json(NAME_SEARCH_SINGLE));
    const acquire = vi.fn(async () => ({ allowed: true as const }));
    await makeClient({ budget: { scope: "shared", acquire } }).client.searchCidsByName("aspirin");
    expect(acquire).toHaveBeenCalledTimes(2);
  });

  it("process-local budget limits a burst to 4 requests per second", async () => {
    stubPubChem(json(NAME_SEARCH_SINGLE));
    const { client } = makeClient({ budget: createProcessLocalBudget({ now: () => 0 }) });
    for (let i = 0; i < 4; i++) await client.searchCidsByName("aspirin");
    expect((await errorOf(client.searchCidsByName("aspirin"))).code).toBe("RATE_BUDGET_EXHAUSTED");
    expect(externalCalls).toHaveLength(4);
  });
});

describe("getPubChemClient", () => {
  it("refuses to run in a browser", () => {
    expect(typeof window).toBe("object");
    expect(() => getPubChemClient()).toThrow(/server-only/);
  });
});
