import type { CompoundDetailResponse, PublicProvenance } from "./api-types";
import { PUBCHEM_ENDPOINTS, PUBCHEM_LIMITS, PUBCHEM_PROPERTY_TAGS, pubchemRecordUrl, type PubChemPropertyTag } from "./constants";
import { acceptValue } from "./normalize";
import type { PubChemPropertyValues } from "./types";

/**
 * The read-side contract of a cached compound record (T3 amendment, 2026-11-29). Pure: no logging, no network, no cache access.
 *
 * `parseCachedCompoundDetail(raw, requestedCid)` decides whether a value read from the cache may be used as the answer for
 * `requestedCid`, and if so returns a record REBUILT from an explicit allowlist — never the cached object itself. A record is
 * accepted verbatim or rejected; nothing is repaired, completed or invented. Everything checked here is a property of what
 * `service.getCompound` writes (see the producer reference on each check); nothing is checked that the producer cannot create.
 *
 * Rejection reasons are fixed and carry no value:
 *   - `cid_mismatch`: the record's `cid` is a valid CID but not the requested one (checked first, so an identity problem is never
 *                     hidden behind another defect);
 *   - `structure`:    anything else.
 *
 * Deliberately NOT checked (the fresh path accepts them and the Gemini builder handles them): Unicode well-formedness,
 * control characters, instruction-like text, array order, and whether all 18 property tags are accounted for (partial sets are valid).
 *
 * Unknown object KEYS (top level, provenance, synonyms) are projected away. Unknown property TAG NAMES (in `properties` or in a
 * tag list) reject the record, because dropping one would change what the record says.
 */

export type CachedCompoundRejection = "cid_mismatch" | "structure";

export type CachedCompoundResult =
  | { ok: true; value: CompoundDetailResponse }
  | { ok: false; reason: CachedCompoundRejection };

type JsonObject = Record<string, unknown>;

const KNOWN_TAGS: ReadonlySet<string> = new Set(PUBCHEM_PROPERTY_TAGS);

/** `toPublicProvenance` copies this constant from the Phase 1 client's provenance (client.ts `provenance()`). */
const PUBLISHER = "National Center for Biotechnology Information (NCBI)";

function isPlainObject(value: unknown): value is JsonObject {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const proto: unknown = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

/** An own property only: an inherited name never counts. */
function own(object: JsonObject, key: string): unknown {
  return Object.hasOwn(object, key) ? object[key] : undefined;
}

function isValidCid(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 1 && value <= PUBCHEM_LIMITS.maxCid;
}

/** `normalizePropertyRow` fills each list with distinct requested tags; a list can never be longer than the tag set. */
function parseTagList(value: unknown): PubChemPropertyTag[] | null {
  if (!Array.isArray(value) || value.length > PUBCHEM_PROPERTY_TAGS.length) return null;
  const seen = new Set<string>();
  const tags: PubChemPropertyTag[] = [];
  for (let i = 0; i < value.length; i++) {
    const item: unknown = value[i];
    if (typeof item !== "string" || !KNOWN_TAGS.has(item) || seen.has(item)) return null;
    seen.add(item);
    tags.push(item as PubChemPropertyTag);
  }
  return tags;
}

/** `normalizePropertyRow` stores only values `acceptValue` calls "ok" (a blank or null one is "missing" and is not stored). */
function parseProperties(value: unknown): PubChemPropertyValues | null {
  if (!isPlainObject(value)) return null;
  const keys = Object.keys(value);
  if (!keys.every((key) => KNOWN_TAGS.has(key))) return null;
  const accepted: Record<string, string | number> = {};
  for (const tag of PUBCHEM_PROPERTY_TAGS) {
    if (!Object.hasOwn(value, tag)) continue;
    const result = acceptValue(tag, value[tag]);
    if (result.kind !== "ok") return null;
    accepted[tag] = result.value;
  }
  return accepted as PubChemPropertyValues;
}

/** `toISOString()` output, the producer's format (client.ts `provenance()`): it survives a Date round trip unchanged. */
function isProducerTimestamp(value: unknown): value is string {
  if (typeof value !== "string") return false;
  const time = new Date(value).getTime();
  return !Number.isNaN(time) && new Date(time).toISOString() === value;
}

/**
 * `toPublicProvenance(client provenance)`: constants from the client (`source`, `publisher`), the request's `operation` and
 * `endpoint`, `recordUrls` = the requested CIDs' record pages (one CID per call here), `retrievedAt` from `toISOString()`,
 * `cached` false when written. The stored `cached` is not meaningful (a hit rebuilds it as true), so any boolean is accepted.
 */
function parseProvenance(
  value: unknown,
  expected: { operation: "cid-properties" | "cid-synonyms"; endpoint: string },
  cid: number,
): PublicProvenance | null {
  if (!isPlainObject(value)) return null;
  if (own(value, "source") !== "PubChem" || own(value, "publisher") !== PUBLISHER) return null;
  if (own(value, "operation") !== expected.operation || own(value, "endpoint") !== expected.endpoint) return null;
  const recordUrls = own(value, "recordUrls");
  if (!Array.isArray(recordUrls) || recordUrls.length !== 1 || recordUrls[0] !== pubchemRecordUrl(cid)) return null;
  const retrievedAt = own(value, "retrievedAt");
  if (!isProducerTimestamp(retrievedAt)) return null;
  const cached = own(value, "cached");
  if (typeof cached !== "boolean") return null;
  return {
    source: "PubChem",
    publisher: PUBLISHER,
    operation: expected.operation,
    endpoint: expected.endpoint,
    recordUrls: [recordUrls[0]],
    retrievedAt,
    cached,
  };
}

/**
 * Only `status: "ok"` is ever cached (service.ts). `normalizeSynonyms` makes `items` distinct, trimmed, 1..maxSynonymLength long and
 * at most `maxSynonyms` many; `totalAvailable` is the number of usable synonyms and `truncated` is "more than were kept".
 */
function parseSynonyms(value: unknown): Extract<CompoundDetailResponse["synonyms"], { status: "ok" }> | null {
  if (!isPlainObject(value) || own(value, "status") !== "ok") return null;
  const items = own(value, "items");
  if (!Array.isArray(items) || items.length > PUBCHEM_LIMITS.maxSynonyms) return null;
  const seen = new Set<string>();
  const kept: string[] = [];
  for (let i = 0; i < items.length; i++) {
    const item: unknown = items[i];
    if (typeof item !== "string" || item.length < 1 || item.length > PUBCHEM_LIMITS.maxSynonymLength) return null;
    if (item.trim() !== item || seen.has(item)) return null;
    seen.add(item);
    kept.push(item);
  }
  const totalAvailable = own(value, "totalAvailable");
  if (typeof totalAvailable !== "number" || !Number.isSafeInteger(totalAvailable) || totalAvailable < kept.length) return null;
  const truncated = own(value, "truncated");
  if (typeof truncated !== "boolean" || truncated !== totalAvailable > kept.length) return null;
  return { status: "ok", items: kept, totalAvailable, truncated };
}

function parse(raw: unknown, requestedCid: number): CachedCompoundResult {
  const structure: CachedCompoundResult = { ok: false, reason: "structure" };
  if (!isValidCid(requestedCid) || !isPlainObject(raw)) return structure;

  // Identity first: a valid CID that is not the requested one is reported as such whatever else is wrong with the record.
  const cid = own(raw, "cid");
  if (!isValidCid(cid)) return structure;
  if (cid !== requestedCid) return { ok: false, reason: "cid_mismatch" };

  if (own(raw, "recordUrl") !== pubchemRecordUrl(cid)) return structure;

  const properties = parseProperties(own(raw, "properties"));
  const returned = parseTagList(own(raw, "returnedProperties"));
  const missing = parseTagList(own(raw, "missingProperties"));
  const rejected = parseTagList(own(raw, "rejectedProperties"));
  if (!properties || !returned || !missing || !rejected) return structure;

  // `returnedProperties` is exactly the stored properties; the three lists never overlap; a record with nothing returned and
  // nothing rejected is never created (normalizePropertyTable drops that row). Coverage of all tags is NOT required.
  const stored = Object.keys(properties);
  if (returned.length !== stored.length || !returned.every((tag) => Object.hasOwn(properties, tag))) return structure;
  const returnedSet = new Set<string>(returned);
  const rejectedSet = new Set<string>(rejected);
  if (missing.some((tag) => returnedSet.has(tag) || rejectedSet.has(tag))) return structure;
  if (rejected.some((tag) => returnedSet.has(tag))) return structure;
  if (returned.length + rejected.length === 0) return structure;

  const synonyms = parseSynonyms(own(raw, "synonyms"));
  if (!synonyms) return structure;

  const provenance = own(raw, "provenance");
  if (!isPlainObject(provenance)) return structure;
  const propertiesProvenance = parseProvenance(own(provenance, "properties"), { operation: "cid-properties", endpoint: PUBCHEM_ENDPOINTS.cidProperties }, cid);
  // A cacheable record has synonyms status "ok", and the service stores the synonyms provenance in the same step: never null here.
  const synonymsProvenance = parseProvenance(own(provenance, "synonyms"), { operation: "cid-synonyms", endpoint: PUBCHEM_ENDPOINTS.cidSynonyms }, cid);
  if (!propertiesProvenance || !synonymsProvenance) return structure;

  return {
    ok: true,
    value: {
      cid,
      recordUrl: pubchemRecordUrl(cid),
      properties,
      returnedProperties: returned,
      missingProperties: missing,
      rejectedProperties: rejected,
      synonyms,
      provenance: { properties: propertiesProvenance, synonyms: synonymsProvenance },
    },
  };
}

/** Never throws: any unexpected failure while reading an untrusted value is a `structure` rejection. */
export function parseCachedCompoundDetail(raw: unknown, requestedCid: number): CachedCompoundResult {
  try {
    return parse(raw, requestedCid);
  } catch {
    return { ok: false, reason: "structure" };
  }
}
