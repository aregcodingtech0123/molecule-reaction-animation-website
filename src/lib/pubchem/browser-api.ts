import { safeJson } from "@/lib/api/safe-json";
import { API_ERROR_CODES, type ApiErrorBody, type ApiErrorCode, type CompoundDetailResponse, type SearchResponse } from "./api-types";

/**
 * Browser-side calls to OUR PubChem routes (Phase 2). The browser never talks to PubChem: every request here goes to
 * this application's own `/api/pubchem/...` routes, with a CID or a name as the only variable part (a CID is checked to
 * be digits and the name is URL-encoded), so no caller can steer a request to another URL.
 */
export class PubChemApiError extends Error {
  readonly code: ApiErrorCode | "NETWORK_ERROR";
  readonly status: number;
  readonly retryAfter?: number;

  constructor(code: ApiErrorCode | "NETWORK_ERROR", message: string, status: number, retryAfter?: number) {
    super(message);
    this.name = "PubChemApiError";
    this.code = code;
    this.status = status;
    this.retryAfter = retryAfter;
  }
}

function isApiErrorBody(value: unknown): value is ApiErrorBody {
  const v = value as Partial<ApiErrorBody> | null;
  return !!v && typeof v.message === "string" && (API_ERROR_CODES as readonly string[]).includes(v.error as string);
}

async function getJson<T>(path: string, signal?: AbortSignal): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, { method: "GET", credentials: "include", signal, headers: { Accept: "application/json" } });
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") throw err;
    throw new PubChemApiError("NETWORK_ERROR", "Could not reach the server.", 0);
  }
  const data: unknown = await safeJson<unknown>(res);
  if (res.ok) return data as T;
  if (isApiErrorBody(data)) throw new PubChemApiError(data.error, data.message, res.status, data.retryAfter);
  throw new PubChemApiError("UPSTREAM_ERROR", "The lookup could not be completed.", res.status);
}

export function searchCompounds(query: string, signal?: AbortSignal): Promise<SearchResponse> {
  return getJson<SearchResponse>(`/api/pubchem/search?q=${encodeURIComponent(query)}`, signal);
}

export function fetchCompound(cid: number, signal?: AbortSignal): Promise<CompoundDetailResponse> {
  if (!Number.isSafeInteger(cid) || cid < 1) throw new PubChemApiError("INVALID_CID", "Invalid compound ID.", 400);
  return getJson<CompoundDetailResponse>(`/api/pubchem/compounds/${cid}`, signal);
}

/** The same-origin URL of a compound's 2D structure image (served by our route, never PubChem directly). */
export function compoundImageUrl(cid: number): string {
  if (!Number.isSafeInteger(cid) || cid < 1) throw new PubChemApiError("INVALID_CID", "Invalid compound ID.", 400);
  return `/api/pubchem/compounds/${cid}/image`;
}
