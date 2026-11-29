import type {
  CompoundDetailResponse,
  CompoundSummary,
  PublicProvenance,
  SearchResponse,
} from "./api-types";
import { cacheKey, resolvePubChemCache, type PubChemCache } from "./cache";
import { parseCachedCompoundDetail } from "./cache-record";
import { getPubChemClient, type PubChemClient } from "./client";
import { PUBCHEM_LIMITS, pubchemRecordUrl } from "./constants";
import { PubChemError } from "./errors";
import { hasPngSignature } from "./normalize";
import type { PubChemProvenance } from "./types";
import { validateCid, validateCompoundName } from "./validate";

/**
 * The PubChem lookups the API routes serve (Phase 2): the Phase 1 client plus caching. Server-only.
 *
 *  - Input is validated here first (the cache key is built from the NORMALISED value, never raw input), then again by
 *    the client. Nothing here builds a URL.
 *  - Only complete, validated successes are cached; any PubChemError propagates uncached. A compound whose synonym
 *    lookup failed is returned without synonyms and NOT cached, so the next request tries again.
 *  - A cached answer keeps its original `retrievedAt`; only `cached` flips to true.
 *  - Identical lookups running at the same moment in this process share one upstream call. The caller's abort signal
 *    is deliberately not passed down: one caller leaving must not cancel the call for the others (the client's own
 *    8 s deadline bounds it).
 */

export const PUBCHEM_CACHE_TTL_SECONDS = {
  /** Name → compounds: PubChem's name index can change. */
  search: 24 * 60 * 60,
  /** Computed properties and synonyms of a CID change rarely. */
  compound: 7 * 24 * 60 * 60,
  image: 7 * 24 * 60 * 60,
} as const;

/** Larger images are served but not cached (Redis REST payload size). A 300x300 structure image is a few kB. */
export const MAX_CACHED_IMAGE_BYTES = 256 * 1024;

export interface CompoundImage {
  cid: number;
  bytes: Uint8Array;
  provenance: PublicProvenance;
}

export interface PubChemService {
  readonly cacheScope: PubChemCache["scope"];
  search(name: unknown): Promise<SearchResponse>;
  getCompound(cid: unknown): Promise<CompoundDetailResponse>;
  getImage(cid: unknown): Promise<CompoundImage>;
}

export function toPublicProvenance(p: PubChemProvenance, cached = false): PublicProvenance {
  return {
    source: p.source,
    publisher: p.publisher,
    operation: p.operation,
    endpoint: p.endpoint,
    recordUrls: [...p.recordUrls],
    retrievedAt: p.retrievedAt,
    cached,
  };
}

const asCached = (p: PublicProvenance): PublicProvenance => ({ ...p, cached: true });

function isProvenance(value: unknown): value is PublicProvenance {
  const p = value as Partial<PublicProvenance> | null;
  return !!p && p.source === "PubChem" && typeof p.retrievedAt === "string" && Array.isArray(p.recordUrls);
}

function isSearchResponse(value: unknown): value is SearchResponse {
  const v = value as Partial<SearchResponse> | null;
  return (
    !!v &&
    typeof v.query === "string" &&
    Array.isArray(v.results) &&
    typeof v.totalMatches === "number" &&
    isProvenance(v.provenance?.nameSearch) &&
    isProvenance(v.provenance?.properties)
  );
}

interface CachedImage {
  b64: string;
  provenance: PublicProvenance;
}

function isCachedImage(value: unknown): value is CachedImage {
  const v = value as Partial<CachedImage> | null;
  return !!v && typeof v.b64 === "string" && isProvenance(v.provenance);
}

function toBase64(bytes: Uint8Array): string {
  return Buffer.from(bytes).toString("base64");
}

function fromBase64(b64: string): Uint8Array {
  return new Uint8Array(Buffer.from(b64, "base64"));
}

export interface PubChemServiceOptions {
  client: PubChemClient;
  cache: PubChemCache;
}

export function createPubChemService({ client, cache }: PubChemServiceOptions): PubChemService {
  const inflight = new Map<string, Promise<unknown>>();

  function once<T>(key: string, run: () => Promise<T>): Promise<T> {
    const existing = inflight.get(key);
    if (existing) return existing as Promise<T>;
    const promise = run().finally(() => inflight.delete(key));
    inflight.set(key, promise);
    return promise;
  }

  function validName(input: unknown): string {
    const result = validateCompoundName(input);
    if (!result.ok) throw new PubChemError("INVALID_INPUT", result.reason);
    return result.value;
  }

  function validCid(input: unknown): number {
    const result = validateCid(input);
    if (!result.ok) throw new PubChemError("INVALID_INPUT", result.reason);
    return result.value;
  }

  return {
    cacheScope: cache.scope,

    async search(input) {
      const name = validName(input);
      const key = await cacheKey("search", name);
      const hit = await cache.get(key);
      if (isSearchResponse(hit)) {
        return { ...hit, provenance: { nameSearch: asCached(hit.provenance.nameSearch), properties: asCached(hit.provenance.properties) } };
      }

      return once(key, async () => {
        const found = await client.searchCidsByName(name);
        const table = await client.getCompoundProperties(found.cids);
        const byCid = new Map(table.records.map((r) => [r.cid, r]));
        const results: CompoundSummary[] = [];
        for (const cid of found.cids) {
          const record = byCid.get(cid);
          if (!record) continue;
          const p = record.properties;
          results.push({
            cid,
            recordUrl: record.recordUrl,
            ...(p.Title !== undefined && { title: p.Title }),
            ...(p.IUPACName !== undefined && { iupacName: p.IUPACName }),
            ...(p.MolecularFormula !== undefined && { molecularFormula: p.MolecularFormula }),
            ...(p.MolecularWeight !== undefined && { molecularWeight: p.MolecularWeight }),
          });
        }
        const response: SearchResponse = {
          query: found.query,
          results,
          totalMatches: found.totalMatches,
          truncated: found.truncated,
          ambiguous: found.ambiguous,
          omittedWithoutData: found.cids.length - results.length,
          provenance: {
            nameSearch: toPublicProvenance(found.provenance),
            properties: toPublicProvenance(table.provenance),
          },
        };
        await cache.set(key, response, PUBCHEM_CACHE_TTL_SECONDS.search);
        return response;
      });
    },

    async getCompound(input) {
      const cid = validCid(input);
      const key = await cacheKey("compound", String(cid));
      const hit = await cache.get(key);
      if (hit !== null) {
        // T3 amendment: a cached record is used only if it is THIS compound's record and has the shape the producer writes
        // (./cache-record.ts); what is returned is rebuilt from an allowlist, never the cached object. Anything else is a miss:
        // one refetch through the flow below, and its existing write replaces the entry. Nothing is deleted. Fixed reason only.
        const parsed = parseCachedCompoundDetail(hit, cid);
        if (parsed.ok) {
          const record = parsed.value;
          return {
            ...record,
            provenance: {
              properties: asCached(record.provenance.properties),
              synonyms: record.provenance.synonyms ? asCached(record.provenance.synonyms) : null,
            },
          };
        }
        console.warn("[pubchem/cache] cached compound record rejected", { reason: parsed.reason });
      }

      return once(key, async () => {
        // Properties decide whether the compound exists (NOT_FOUND propagates). Synonyms are optional extras.
        const table = await client.getCompoundProperties([cid]);
        const record = table.records[0]!;
        let synonyms: CompoundDetailResponse["synonyms"] = { status: "unavailable" };
        let synonymsProvenance: PublicProvenance | null = null;
        try {
          const syn = await client.getSynonyms(cid);
          synonyms = { status: "ok", items: syn.synonyms, totalAvailable: syn.totalAvailable, truncated: syn.truncated };
          synonymsProvenance = toPublicProvenance(syn.provenance);
        } catch (err) {
          if (!(err instanceof PubChemError)) throw err;
        }
        const response: CompoundDetailResponse = {
          cid,
          recordUrl: pubchemRecordUrl(cid),
          properties: record.properties,
          returnedProperties: record.returnedProperties,
          missingProperties: record.missingProperties,
          rejectedProperties: record.rejectedProperties,
          synonyms,
          provenance: { properties: toPublicProvenance(table.provenance), synonyms: synonymsProvenance },
        };
        if (synonyms.status === "ok") await cache.set(key, response, PUBCHEM_CACHE_TTL_SECONDS.compound);
        return response;
      });
    },

    async getImage(input) {
      const cid = validCid(input);
      const key = await cacheKey("image", String(cid));
      const hit = await cache.get(key);
      if (isCachedImage(hit)) {
        const bytes = fromBase64(hit.b64);
        if (hasPngSignature(bytes) && bytes.length <= MAX_CACHED_IMAGE_BYTES) {
          return { cid, bytes, provenance: asCached(hit.provenance) };
        }
      }

      return once(key, async () => {
        const image = await client.getCompoundPng(cid);
        const provenance = toPublicProvenance(image.provenance);
        if (image.bytes.length <= Math.min(MAX_CACHED_IMAGE_BYTES, PUBCHEM_LIMITS.maxPngBytes)) {
          await cache.set(key, { b64: toBase64(image.bytes), provenance } satisfies CachedImage, PUBCHEM_CACHE_TTL_SECONDS.image);
        }
        return { cid, bytes: image.bytes, provenance };
      });
    },
  };
}

let defaultService: PubChemService | null = null;

/** The server's service (one per process): Phase 1 client with its request budget, and the resolved cache. */
export function getPubChemService(): PubChemService {
  defaultService ??= createPubChemService({ client: getPubChemClient(), cache: resolvePubChemCache(process.env) });
  return defaultService;
}
