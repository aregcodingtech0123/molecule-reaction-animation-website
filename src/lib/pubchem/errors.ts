import type { PubChemFault, ThrottleStatus } from "./types";

/**
 * Error codes of the PubChem data layer, in the project's UPPER_SNAKE convention (`RATE_LIMITED`, `AI_TIMEOUT` …).
 * They describe what happened; mapping them to HTTP statuses for the browser is the API routes' job (later phase).
 */
export const PUBCHEM_ERROR_CODES = [
  /** Input failed validation; nothing was sent. */
  "INVALID_INPUT",
  /** PubChem 404 (PUGREST.NotFound) or no usable CID in the answer. */
  "NOT_FOUND",
  /** PubChem 400 (PUGREST.BadRequest). */
  "UPSTREAM_BAD_REQUEST",
  /** PubChem 503 (busy / throttled / maintenance — may be an HTML page), or a recent Black throttle status. */
  "UPSTREAM_BUSY",
  /** PubChem 504, or our own per-request deadline passed. */
  "UPSTREAM_TIMEOUT",
  /** Any other non-success status from PubChem. */
  "UPSTREAM_ERROR",
  /** The request did not complete at the network level. */
  "UPSTREAM_UNAVAILABLE",
  /** 200 with an unexpected content type, unparseable JSON or a shape that does not match the schema. */
  "UPSTREAM_BAD_RESPONSE",
  /** The answer exceeded the size cap. */
  "RESPONSE_TOO_LARGE",
  /** PubChem answered with a redirect; redirects are never followed. */
  "REDIRECT_REJECTED",
  /** The caller's signal aborted the call. */
  "CANCELLED",
  /** The shared PubChem request budget is used up for now. */
  "RATE_BUDGET_EXHAUSTED",
  /** No shared request budget is available (production without the distributed limiter, or the limiter failed). */
  "RATE_BUDGET_UNAVAILABLE",
] as const;

export type PubChemErrorCode = (typeof PUBCHEM_ERROR_CODES)[number];

export interface PubChemErrorDetails {
  /** HTTP status PubChem answered with, when there was an answer. */
  httpStatus?: number;
  /** PUGREST.* code from a JSON Fault body. */
  faultCode?: string;
  /** Fault message, truncated; for logs only, not for end users. */
  faultMessage?: string;
  /** Seconds until a retry makes sense, when known. */
  retryAfterSeconds?: number;
  throttle?: ThrottleStatus | null;
}

export class PubChemError extends Error {
  readonly code: PubChemErrorCode;
  readonly details: PubChemErrorDetails;

  constructor(code: PubChemErrorCode, message: string, details: PubChemErrorDetails = {}) {
    super(message);
    this.name = "PubChemError";
    this.code = code;
    this.details = details;
  }
}

export function isPubChemError(err: unknown): err is PubChemError {
  return err instanceof PubChemError;
}

const MAX_FAULT_MESSAGE_CHARS = 300;

export function faultDetails(fault: PubChemFault | null): Pick<PubChemErrorDetails, "faultCode" | "faultMessage"> {
  if (!fault) return {};
  return { faultCode: fault.code, faultMessage: fault.message.slice(0, MAX_FAULT_MESSAGE_CHARS) };
}
