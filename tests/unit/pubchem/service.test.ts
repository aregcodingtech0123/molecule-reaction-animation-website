// @vitest-environment node
/**
 * PubChem Phase 2: the service (cache + Phase 1 client) against the stubbed PubChem. The real Phase 1 client, validation
 * and normalisation run; only the network is replaced.
 */
import { describe, expect, it, vi } from "vitest";
import { createProcessLocalCache, type PubChemCache } from "@/lib/pubchem/cache";
import { PubChemError } from "@/lib/pubchem/errors";
import { createProcessLocalBudget } from "@/lib/pubchem/request-budget";
import { createPubChemService, MAX_CACHED_IMAGE_BYTES, PUBCHEM_CACHE_TTL_SECONDS } from "@/lib/pubchem/service";
import { jsonResponse } from "../../../scripts/test/network-guard.mjs";
import { ASPIRIN_PROPERTIES, TINY_PNG } from "../../fixtures/pubchem/responses";
import { html503, installFakePubChem, makeTestClient, onlyPubChemWasContacted } from "../../support/fake-pubchem";

const { CID: _cid, ...ASPIRIN_ROW } = ASPIRIN_PROPERTIES.PropertyTable.Properties[0]!;
void _cid;
const DAY = 86_400_000;

function setup(options: { cache?: PubChemCache } = {}) {
  const fake = installFakePubChem();
  let t = Date.parse("2026-11-27T12:00:00Z");
  const cache = options.cache ?? createProcessLocalCache({ now: () => t });
  const client = makeTestClient(undefined, () => new Date(t));
  const service = createPubChemService({ client, cache });
  fake.names.set("aspirin", [2244]);
  fake.rows.set(2244, ASPIRIN_ROW);
  fake.synonyms.set(2244, ["aspirin", "ACETYLSALICYLIC ACID", "50-78-2"]);
  fake.images.set(2244, TINY_PNG);
  return { fake, service, cache, advance: (ms: number) => (t += ms), clock: () => t };
}

const errorOf = async (p: Promise<unknown>): Promise<PubChemError> => {
  try {
    await p;
  } catch (e) {
    expect(e).toBeInstanceOf(PubChemError);
    return e as PubChemError;
  }
  throw new Error("expected a PubChemError");
};

describe("search", () => {
  it("returns minimal summaries with PubChem's own values and full provenance", async () => {
    const { fake, service } = setup();
    const result = await service.search("  aspirin ");
    expect(result).toMatchObject({
      query: "aspirin",
      totalMatches: 1,
      truncated: false,
      ambiguous: false,
      omittedWithoutData: 0,
      results: [
        {
          cid: 2244,
          recordUrl: "https://pubchem.ncbi.nlm.nih.gov/compound/2244",
          title: "Aspirin",
          iupacName: "2-acetyloxybenzoic acid",
          molecularFormula: "C9H8O4",
          molecularWeight: "180.16",
        },
      ],
    });
    expect(typeof result.results[0]!.molecularWeight).toBe("string");
    expect(result.provenance.nameSearch).toMatchObject({ source: "PubChem", operation: "name-to-cids", cached: false, retrievedAt: "2026-11-27T12:00:00.000Z" });
    expect(result.provenance.properties).toMatchObject({ operation: "cid-properties", recordUrls: ["https://pubchem.ncbi.nlm.nih.gov/compound/2244"] });
    expect(JSON.stringify(result)).not.toMatch(/requestUrl|throttle/);
    expect(fake.calls).toMatchObject({ name: 1, properties: 1 });
    expect(onlyPubChemWasContacted()).toBe(true);
  });

  it("keeps several matching compounds in PubChem's order and flags the search ambiguous", async () => {
    const { fake, service } = setup();
    fake.names.set("glucose", [5793, 107526, 79025]);
    fake.rows.set(5793, { Title: "D-Glucose", MolecularFormula: "C6H12O6", MolecularWeight: "180.16" });
    fake.rows.set(107526, { Title: "L-Glucose", MolecularFormula: "C6H12O6", MolecularWeight: "180.16" });
    fake.rows.set(79025, { Title: "Glucose", MolecularFormula: "C6H12O6", MolecularWeight: "180.16" });
    const result = await service.search("glucose");
    expect(result.results.map((r) => r.cid)).toEqual([5793, 107526, 79025]);
    expect(result).toMatchObject({ ambiguous: true, totalMatches: 3, omittedWithoutData: 0 });
  });

  it("omits CIDs PubChem has no property data for, and says how many", async () => {
    const { fake, service } = setup();
    fake.names.set("mixed", [2244, 999_000_001]);
    const result = await service.search("mixed");
    expect(result.results.map((r) => r.cid)).toEqual([2244]);
    expect(result.omittedWithoutData).toBe(1);
  });

  it("fields PubChem did not return are absent, not empty or invented", async () => {
    const { fake, service } = setup();
    fake.names.set("sparse", [5793]);
    fake.rows.set(5793, { MolecularFormula: "C6H12O6" });
    const [hit] = (await service.search("sparse")).results;
    expect(hit).toEqual({ cid: 5793, recordUrl: "https://pubchem.ncbi.nlm.nih.gov/compound/5793", molecularFormula: "C6H12O6" });
  });

  it("no matching name → NOT_FOUND; names whose CIDs all lack data → NOT_FOUND", async () => {
    const { fake, service } = setup();
    expect((await errorOf(service.search("nonexistent-compound"))).code).toBe("NOT_FOUND");
    fake.names.set("ghost", [999_000_001]);
    expect((await errorOf(service.search("ghost"))).code).toBe("NOT_FOUND");
  });

  it("refuses invalid names before any network call", async () => {
    const { fake, service } = setup();
    for (const bad of ["", "   ", "a".repeat(201), "x\u0000y", 42, undefined]) {
      expect((await errorOf(service.search(bad))).code).toBe("INVALID_INPUT");
    }
    expect(fake.calls).toEqual({ name: 0, properties: 0, synonyms: 0, png: 0 });
  });
});

describe("search caching", () => {
  it("miss then hit: the second call makes no upstream request, keeps the original retrieval time and reports cached", async () => {
    const { fake, service, advance } = setup();
    const first = await service.search("aspirin");
    advance(3_600_000);
    const second = await service.search("aspirin");
    expect(fake.calls).toMatchObject({ name: 1, properties: 1 });
    expect(second.results).toEqual(first.results);
    expect(first.provenance.nameSearch.cached).toBe(false);
    expect(second.provenance.nameSearch).toMatchObject({ cached: true, retrievedAt: "2026-11-27T12:00:00.000Z" });
    expect(second.provenance.properties).toMatchObject({ cached: true, retrievedAt: "2026-11-27T12:00:00.000Z" });
  });

  it("expires after the search TTL (24 h) and fetches again", async () => {
    const { fake, service, advance } = setup();
    expect(PUBCHEM_CACHE_TTL_SECONDS.search).toBe(86_400);
    await service.search("aspirin");
    advance(DAY - 1);
    await service.search("aspirin");
    expect(fake.calls.name).toBe(1);
    advance(2);
    const fresh = await service.search("aspirin");
    expect(fake.calls.name).toBe(2);
    expect(fresh.provenance.nameSearch.cached).toBe(false);
  });

  it("does not cache failures: a malformed answer, a server error and an HTML 503 are all re-asked", async () => {
    const { fake, service } = setup();
    fake.queue(new Response('{"IdentifierList": {"CID": [22', { status: 200, headers: { "content-type": "application/json" } }));
    expect((await errorOf(service.search("aspirin"))).code).toBe("UPSTREAM_BAD_RESPONSE");
    fake.queue(jsonResponse({ Fault: { Code: "PUGREST.ServerError", Message: "x" } }, 500));
    expect((await errorOf(service.search("aspirin"))).code).toBe("UPSTREAM_ERROR");
    fake.queue(html503(), html503());
    expect((await errorOf(service.search("aspirin"))).code).toBe("UPSTREAM_BUSY");
    expect(fake.calls.name).toBe(4); // the 503 was retried once
    const ok = await service.search("aspirin");
    expect(ok.results).toHaveLength(1);
    expect(ok.provenance.nameSearch.cached).toBe(false);
  });

  it("does not cache an answer that failed validation as a success (wrong shape)", async () => {
    const { fake, service } = setup();
    fake.queue(jsonResponse({ unexpected: true }));
    expect((await errorOf(service.search("aspirin"))).code).toBe("UPSTREAM_BAD_RESPONSE");
    await service.search("aspirin");
    expect(fake.calls.name).toBe(2);
  });

  it("builds its cache key from the normalised name only (never raw input) and ignores entries it cannot use", async () => {
    const keys: string[] = [];
    const inner = createProcessLocalCache();
    const spy: PubChemCache = {
      scope: "process-local",
      get: async (k) => {
        keys.push(k);
        return k.includes("search") ? { version: "garbage" } : null;
      },
      set: (k, v, ttl) => inner.set(k, v, ttl),
    };
    const { fake, service } = setup({ cache: spy });
    fake.names.set("../../x?y=1", [2244]);
    await service.search("  ../../x?y=1 ");
    expect(keys[0]).toMatch(/^pubchem:v1:search:[0-9a-f]{64}$/);
    expect(fake.calls.name).toBe(1); // the unusable cached value was a miss
  });

  it("identical concurrent searches share one upstream call", async () => {
    const { fake, service } = setup();
    const [a, b, c] = await Promise.all([service.search("aspirin"), service.search("aspirin"), service.search("aspirin")]);
    expect(fake.calls).toMatchObject({ name: 1, properties: 1 });
    expect(a.results).toEqual(b.results);
    expect(c.results).toHaveLength(1);
  });
});

describe("compound details", () => {
  it("returns every property PubChem returned, synonyms (capped) and provenance for both lookups", async () => {
    const { fake, service } = setup();
    fake.synonyms.set(2244, Array.from({ length: 40 }, (_, i) => `syn-${i}`));
    const detail = await service.getCompound("2244");
    expect(detail.cid).toBe(2244);
    expect(detail.recordUrl).toBe("https://pubchem.ncbi.nlm.nih.gov/compound/2244");
    expect(detail.properties).toMatchObject({
      IUPACName: "2-acetyloxybenzoic acid",
      MolecularFormula: "C9H8O4",
      MolecularWeight: "180.16",
      SMILES: "CC(=O)OC1=CC=CC=C1C(=O)O",
      ConnectivitySMILES: "CC(=O)OC1=CC=CC=C1C(=O)O",
      InChIKey: "BSYNRYMUTXBXSQ-UHFFFAOYSA-N",
    });
    expect(typeof detail.properties.MolecularWeight).toBe("string");
    expect(detail.returnedProperties).toHaveLength(18);
    expect(detail.missingProperties).toEqual([]);
    expect(detail.synonyms).toMatchObject({ status: "ok", totalAvailable: 40, truncated: true });
    expect(detail.synonyms.status === "ok" && detail.synonyms.items).toHaveLength(20);
    expect(detail.provenance.properties).toMatchObject({ operation: "cid-properties", cached: false });
    expect(detail.provenance.synonyms).toMatchObject({ operation: "cid-synonyms", cached: false });
  });

  it("optional properties stay optional: absent ones are listed as missing, never filled in", async () => {
    const { fake, service } = setup();
    fake.rows.set(5793, { MolecularFormula: "C6H12O6", MolecularWeight: "180.16" });
    fake.synonyms.set(5793, ["glucose"]);
    const detail = await service.getCompound(5793);
    expect(Object.keys(detail.properties).sort()).toEqual(["MolecularFormula", "MolecularWeight"]);
    expect(detail.returnedProperties).toEqual(["MolecularFormula", "MolecularWeight"]);
    expect(detail.missingProperties).toHaveLength(16);
    expect(detail.missingProperties).toContain("SMILES");
    expect(detail.properties).not.toHaveProperty("SMILES");
  });

  it("a value of an unexpected type is dropped and reported, never converted", async () => {
    const { fake, service } = setup();
    fake.rows.set(5793, { MolecularFormula: "C6H12O6", MolecularWeight: 180.16, XLogP: "-2.6" });
    fake.synonyms.set(5793, ["glucose"]);
    const detail = await service.getCompound(5793);
    expect(detail.properties).toEqual({ MolecularFormula: "C6H12O6" });
    expect(detail.rejectedProperties).toEqual(["MolecularWeight", "XLogP"]);
  });

  it("an unknown CID (PubChem answers 200 with a CID-only row) is NOT_FOUND, not an empty record, and asks for no synonyms", async () => {
    const { fake, service } = setup();
    const err = await errorOf(service.getCompound(999_000_001));
    expect(err.code).toBe("NOT_FOUND");
    expect(fake.calls).toMatchObject({ properties: 1, synonyms: 0 });
    await errorOf(service.getCompound(999_000_001));
    expect(fake.calls.properties).toBe(2); // not cached
  });

  it("refuses invalid CIDs before any network call", async () => {
    const { fake, service } = setup();
    for (const bad of ["abc", "0", "-1", "1e3", "2244/../x", "1;2", "", 0, 1.5, null]) {
      expect((await errorOf(service.getCompound(bad))).code).toBe("INVALID_INPUT");
    }
    expect(fake.calls).toEqual({ name: 0, properties: 0, synonyms: 0, png: 0 });
  });

  it("caches a complete answer for 7 days with the original provenance", async () => {
    const { fake, service, advance } = setup();
    expect(PUBCHEM_CACHE_TTL_SECONDS.compound).toBe(7 * 86_400);
    const first = await service.getCompound(2244);
    advance(6 * DAY);
    const second = await service.getCompound(2244);
    expect(fake.calls).toMatchObject({ properties: 1, synonyms: 1 });
    expect(second.properties).toEqual(first.properties);
    expect(second.provenance.properties).toMatchObject({ cached: true, retrievedAt: first.provenance.properties.retrievedAt });
    expect(second.provenance.synonyms).toMatchObject({ cached: true, retrievedAt: first.provenance.synonyms!.retrievedAt });
    advance(DAY + 1);
    await service.getCompound(2244);
    expect(fake.calls.properties).toBe(2);
  });

  it("when only the synonym lookup fails, the compound is still returned, flagged, and NOT cached", async () => {
    const { fake, service } = setup();
    fake.synonyms.delete(2244); // PubChem answers 404 for synonyms
    const degraded = await service.getCompound(2244);
    expect(degraded.synonyms).toEqual({ status: "unavailable" });
    expect(degraded.provenance.synonyms).toBeNull();
    expect(degraded.returnedProperties).toHaveLength(18);
    fake.synonyms.set(2244, ["aspirin"]);
    const full = await service.getCompound(2244);
    expect(fake.calls.properties).toBe(2); // the degraded answer was not cached
    expect(full.synonyms).toMatchObject({ status: "ok", items: ["aspirin"] });
  });

  it("a synonym lookup that errors out (500) degrades the same way", async () => {
    const { fake, service } = setup();
    fake.queue(
      jsonResponse({ PropertyTable: { Properties: [{ CID: 2244, ...ASPIRIN_ROW }] } }),
      jsonResponse({ Fault: { Code: "PUGREST.ServerError", Message: "x" } }, 500),
    );
    const detail = await service.getCompound(2244);
    expect(detail.synonyms).toEqual({ status: "unavailable" });
  });
});

describe("images", () => {
  it("returns the PNG bytes with provenance, then serves the repeat from cache", async () => {
    const { fake, service } = setup();
    const first = await service.getImage("2244");
    expect(Array.from(first.bytes)).toEqual(Array.from(TINY_PNG));
    expect(first.provenance).toMatchObject({ operation: "cid-png", cached: false });
    const second = await service.getImage(2244);
    expect(fake.calls.png).toBe(1);
    expect(Array.from(second.bytes)).toEqual(Array.from(TINY_PNG));
    expect(second.provenance).toMatchObject({ cached: true, retrievedAt: first.provenance.retrievedAt });
  });

  it("expires after the image TTL (7 days)", async () => {
    const { fake, service, advance } = setup();
    await service.getImage(2244);
    advance(7 * DAY + 1);
    await service.getImage(2244);
    expect(fake.calls.png).toBe(2);
  });

  it("serves an image larger than the cache limit but does not cache it", async () => {
    const { fake, service } = setup();
    const big = new Uint8Array(MAX_CACHED_IMAGE_BYTES + 1024);
    big.set(TINY_PNG.subarray(0, 8));
    fake.images.set(2244, big);
    expect((await service.getImage(2244)).bytes.length).toBe(big.length);
    await service.getImage(2244);
    expect(fake.calls.png).toBe(2);
  });

  it("a missing image is NOT_FOUND", async () => {
    const { service } = setup();
    expect((await errorOf(service.getImage(999_000_001))).code).toBe("NOT_FOUND");
  });

  it("rejects an answer that is not a PNG (wrong content type, or HTML marked as PNG) and does not cache it", async () => {
    const { fake, service } = setup();
    fake.queue(new Response("<html></html>", { status: 200, headers: { "content-type": "text/html" } }));
    expect((await errorOf(service.getImage(2244))).code).toBe("UPSTREAM_BAD_RESPONSE");
    fake.queue(new Response("<html></html>", { status: 200, headers: { "content-type": "image/png" } }));
    expect((await errorOf(service.getImage(2244))).code).toBe("UPSTREAM_BAD_RESPONSE");
    await service.getImage(2244);
    expect(fake.calls.png).toBe(3);
  });

  it("rejects an oversized answer (over the 512 KiB image cap)", async () => {
    const { fake, service } = setup();
    const huge = new Uint8Array(600 * 1024);
    huge.set(TINY_PNG.subarray(0, 8));
    fake.images.set(2244, huge);
    expect((await errorOf(service.getImage(2244))).code).toBe("RESPONSE_TOO_LARGE");
  });

  it("an upstream failure is not cached", async () => {
    const { fake, service } = setup();
    fake.queue(jsonResponse({ Fault: { Code: "PUGREST.ServerError", Message: "x" } }, 500));
    expect((await errorOf(service.getImage(2244))).code).toBe("UPSTREAM_ERROR");
    expect((await service.getImage(2244)).bytes.length).toBe(TINY_PNG.length);
    expect(fake.calls.png).toBe(2);
  });

  it("ignores a cached entry whose bytes are no longer a PNG", async () => {
    const store = createProcessLocalCache();
    const { fake, service } = setup({ cache: store });
    await store.set(await (await import("@/lib/pubchem/cache")).cacheKey("image", "2244"), { b64: Buffer.from("not a png").toString("base64"), provenance: { source: "PubChem", retrievedAt: "x", recordUrls: [] } }, 60);
    const image = await service.getImage(2244);
    expect(Array.from(image.bytes)).toEqual(Array.from(TINY_PNG));
    expect(fake.calls.png).toBe(1);
  });
});

describe("shared request budget", () => {
  it("is honoured: with no shared budget (production without Upstash) nothing reaches PubChem", async () => {
    const fake = installFakePubChem();
    fake.names.set("aspirin", [2244]);
    const { createUnavailableBudget } = await import("@/lib/pubchem/request-budget");
    const service = createPubChemService({ client: makeTestClient(createUnavailableBudget("no shared budget")), cache: createProcessLocalCache() });
    expect((await errorOf(service.search("aspirin"))).code).toBe("RATE_BUDGET_UNAVAILABLE");
    expect((await errorOf(service.getCompound(2244))).code).toBe("RATE_BUDGET_UNAVAILABLE");
    expect((await errorOf(service.getImage(2244))).code).toBe("RATE_BUDGET_UNAVAILABLE");
    expect(fake.calls).toEqual({ name: 0, properties: 0, synonyms: 0, png: 0 });
  });

  it("an exhausted budget is reported with a retry time and nothing is cached", async () => {
    const fake = installFakePubChem();
    fake.names.set("aspirin", [2244]);
    fake.rows.set(2244, ASPIRIN_ROW);
    const budget = createProcessLocalBudget({ ratePerSecond: 1, burst: 1, now: () => 0 });
    const service = createPubChemService({ client: makeTestClient(budget), cache: createProcessLocalCache() });
    const spy = vi.spyOn(console, "error").mockImplementation(() => undefined);
    // the search needs two upstream calls; the budget allows one
    const err = await errorOf(service.search("aspirin"));
    expect(err).toMatchObject({ code: "RATE_BUDGET_EXHAUSTED", details: { retryAfterSeconds: 1 } });
    spy.mockRestore();
    expect(fake.calls.properties).toBe(0);
  });
});
