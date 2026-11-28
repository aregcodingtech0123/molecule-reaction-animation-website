import type { PubChemOperation, PubChemPropertyValues } from "./types";
import type { PubChemPropertyTag } from "./constants";

/**
 * Public contracts of the PubChem API routes (PubChem integration, Phase 2). Types only: safe to import from
 * browser code (nothing here pulls in the server-side client).
 *
 *   GET /api/pubchem/search?q=<name>               → 200 SearchResponse
 *   GET /api/pubchem/compounds/<cid>               → 200 CompoundDetailResponse
 *   GET /api/pubchem/compounds/<cid>/image         → 200 image/png (bytes), or an ApiErrorBody
 *
 * Every route requires a signed-in session and answers failures with `ApiErrorBody` (see `ApiErrorCode`).
 * Looking things up is free: no route in this family touches credits, billing or the AI model.
 */

/** What PubChem told us about where a value came from; internal request details (URLs, throttle state) are not exposed. */
export interface PublicProvenance {
  source: "PubChem";
  publisher: "National Center for Biotechnology Information (NCBI)";
  operation: PubChemOperation;
  /** Fixed endpoint template that was called (placeholders, never a user-controlled URL). */
  endpoint: string;
  /** Public PubChem compound pages of the records involved. */
  recordUrls: string[];
  /** ISO 8601 time PubChem answered. For a cached answer this is the ORIGINAL retrieval time, not the time of this request. */
  retrievedAt: string;
  /** True when this answer was served from our cache. */
  cached: boolean;
}

/** One search hit. Every field except `cid` is present only if PubChem returned it. */
export interface CompoundSummary {
  cid: number;
  recordUrl: string;
  title?: string;
  iupacName?: string;
  molecularFormula?: string;
  /** A string exactly as PubChem sends it (e.g. "180.16"). */
  molecularWeight?: string;
}

export interface SearchResponse {
  /** The validated, normalised name that was searched. */
  query: string;
  /** In PubChem's order, at most 10. Only compounds PubChem returned property data for. */
  results: CompoundSummary[];
  /** How many CIDs the name matched in total. */
  totalMatches: number;
  /** More matches exist than were listed. */
  truncated: boolean;
  /** More than one compound matches the name: the user must choose; nothing is picked automatically. */
  ambiguous: boolean;
  /** Matched CIDs left out of `results` because PubChem returned no property data for them. */
  omittedWithoutData: number;
  provenance: { nameSearch: PublicProvenance; properties: PublicProvenance };
}

export type SynonymsPart =
  | { status: "ok"; items: string[]; totalAvailable: number; truncated: boolean }
  /** The synonym lookup failed after the properties succeeded; the compound is still shown. */
  | { status: "unavailable" };

export interface CompoundDetailResponse {
  cid: number;
  recordUrl: string;
  /** Only the properties PubChem returned, with PubChem's own types. A key that is absent here was not returned. */
  properties: PubChemPropertyValues;
  returnedProperties: PubChemPropertyTag[];
  /** Requested but not returned by PubChem. */
  missingProperties: PubChemPropertyTag[];
  /** Returned with an unexpected type and dropped (never converted). */
  rejectedProperties: PubChemPropertyTag[];
  synonyms: SynonymsPart;
  provenance: { properties: PublicProvenance; synonyms: PublicProvenance | null };
}

export const API_ERROR_CODES = [
  /** 401 — no valid signed-in session. */
  "UNAUTHORIZED",
  /** 400 — the `q` parameter is missing, empty, too long or malformed. */
  "INVALID_QUERY",
  /** 400 — the CID is not a positive whole number in range. */
  "INVALID_CID",
  /** 404 — the name matched no compound. */
  "NO_RESULTS",
  /** 404 — PubChem has no usable record for this CID. */
  "COMPOUND_NOT_FOUND",
  /** 404 — PubChem has no image for this CID. */
  "IMAGE_NOT_FOUND",
  /** 429 — this user sent too many requests (see `retryAfter`). */
  "RATE_LIMITED",
  /** 503 — PubChem is busy or our shared PubChem request budget is used up (see `retryAfter`). */
  "UPSTREAM_BUSY",
  /** 504 — PubChem did not answer in time. */
  "UPSTREAM_TIMEOUT",
  /** 502 — PubChem failed or answered with something unusable. */
  "UPSTREAM_ERROR",
  /** 503 — the feature is switched off for safety (no shared rate limiter / request budget, or server auth not configured). */
  "SERVICE_UNAVAILABLE",
  /** 500 — a bug on our side (never PubChem's fault); nothing about it is exposed. */
  "INTERNAL_ERROR",
] as const;

export type ApiErrorCode = (typeof API_ERROR_CODES)[number];

export interface ApiErrorBody {
  error: ApiErrorCode;
  /** A short, safe, human-readable sentence (never upstream text, stack traces or internal details). */
  message: string;
  /** Seconds to wait before retrying; also sent as a `Retry-After` header. */
  retryAfter?: number;
}
