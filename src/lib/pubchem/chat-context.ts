import { getPubChemUserLimiter, type PubChemUserLimiter } from "@/lib/rateLimit/pubchemLimiter";
import { PUBCHEM_LIMITS } from "./constants";
import { isPubChemError } from "./errors";
import {
  composeGeminiRequest,
  preparePubChemContext,
  type GeminiTextContent,
  type PubChemContextMetadata,
} from "./gemini-request";
import { getPubChemService, type PubChemService } from "./service";
import { validateCid } from "./validate";

/**
 * PubChem Phase 3: everything the chat route does for a request that carries a PubChem compound selection, in one place, so
 * the route diff stays small and the whole sequence is testable without billing or a model.
 *
 * Order (all of it BEFORE the route reserves any credit; nothing here imports billing, auth or the SDK):
 *   1. validate the selector `{ cid }` (T4-A, T4-B, T4-J);
 *   2. consume ONE unit of the shared per-user PubChem lookup bucket (D5) — before retrieval, and also for a cache hit (T6);
 *   3. retrieve through the Phase 2 service: its shared cache first (a hit makes no upstream request and so uses no global
 *      4/s slot), its Phase 1 client otherwise, with that client's existing per-attempt deadline and one retry (T6: no
 *      chat-specific timeout exists or is added here);
 *   4. `preparePubChemContext`, then `composeGeminiRequest`.
 * Every failure is a `PubChemChatFailure`, mapped to the approved T4 contract by `pubchemChatFailureResponse`.
 *
 * Without a selector (`undefined`) nothing is touched: no limiter call, no lookup, the request is returned as given.
 */

export type PubChemChatErrorCode =
  | "INVALID_CONTEXT"
  | "INVALID_CID"
  | "PUBCHEM_COMPOUND_NOT_FOUND"
  | "PUBCHEM_RATE_LIMITED"
  | "PUBCHEM_CONTEXT_UNAVAILABLE"
  | "INTERNAL_ERROR";

export interface PubChemChatFailure {
  status: 400 | 404 | 429 | 500 | 502 | 503 | 504;
  error: PubChemChatErrorCode;
  /** Integer seconds; present only when a retry hint is known (T4-H). */
  retryAfter?: number;
}

export interface PubChemChatDeps {
  service: () => PubChemService;
  limiter: () => PubChemUserLimiter;
}

export type PubChemChatResolution =
  | { kind: "ordinary"; systemInstruction: string; contents: GeminiTextContent[] }
  | { kind: "context"; systemInstruction: string; contents: GeminiTextContent[]; pubchemContext: PubChemContextMetadata }
  | { kind: "failure"; failure: PubChemChatFailure };

/** The T4-H fallback, used only for the HTTP 503 busy / shared-budget cases when no upstream duration is known. */
const BUSY_RETRY_FALLBACK_SECONDS = 10;

const failure = (status: PubChemChatFailure["status"], error: PubChemChatErrorCode, retryAfter?: number): PubChemChatResolution => ({
  kind: "failure",
  failure: { status, error, ...(retryAfter !== undefined && { retryAfter }) },
});

function wholeSeconds(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value) && value > 0 ? Math.max(1, Math.ceil(value)) : undefined;
}

/**
 * The only accepted selector is a plain object with exactly one key, `cid`, whose value is a JSON number (never a string).
 * Anything else about the context is rejected rather than read.
 */
export function parsePubChemChatSelector(raw: unknown): { ok: true; cid: number } | { ok: false; error: "INVALID_CONTEXT" | "INVALID_CID" } {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) return { ok: false, error: "INVALID_CONTEXT" };
  const keys = Object.keys(raw);
  if (!keys.includes("cid") || keys.length !== 1) return { ok: false, error: "INVALID_CONTEXT" };
  const cid = (raw as { cid: unknown }).cid;
  if (typeof cid !== "number") return { ok: false, error: "INVALID_CID" };
  const checked = validateCid(cid);
  return checked.ok ? { ok: true, cid: checked.value } : { ok: false, error: "INVALID_CID" };
}

export async function resolvePubChemChatContext(
  input: { selector: unknown; userId: string; systemInstruction: string; contents: readonly GeminiTextContent[] },
  deps: PubChemChatDeps = { service: getPubChemService, limiter: getPubChemUserLimiter },
): Promise<PubChemChatResolution> {
  const { selector, userId, systemInstruction, contents } = input;
  if (selector === undefined) return { kind: "ordinary", systemInstruction, contents: [...contents] };

  const parsed = parsePubChemChatSelector(selector);
  if (!parsed.ok) return failure(400, parsed.error);

  try {
    const decision = await deps.limiter().check("lookup", userId);
    if (!decision.allowed) {
      return decision.reason === "LIMITED"
        ? failure(429, "PUBCHEM_RATE_LIMITED", wholeSeconds(decision.retryAfterSeconds))
        : failure(503, "PUBCHEM_CONTEXT_UNAVAILABLE"); // limiter / dependency unavailable: no retry hint, no fallback
    }

    let compound;
    try {
      compound = await deps.service().getCompound(parsed.cid);
    } catch (err) {
      return mapRetrievalFailure(err);
    }

    // Defence in depth (T3 amendment): whatever the service returned must be the compound the user selected. Before any
    // preparation, composition or reservation; a fixed reason code only (never the CID, the record or the user).
    if (compound.cid !== parsed.cid) {
      console.error("[api/chat] PubChem record identity check failed", { reason: "cid_mismatch" });
      return failure(500, "INTERNAL_ERROR");
    }

    const prepared = preparePubChemContext(compound);
    if (prepared.kind === "failed") return failure(500, "INTERNAL_ERROR");
    if (prepared.kind === "not_useful") return { kind: "ordinary", systemInstruction, contents: [...contents] };

    const composed = composeGeminiRequest({ systemInstruction, contents, pubchem: prepared.context });
    if (!composed.ok || !composed.pubchemContext) return failure(500, "INTERNAL_ERROR");
    return { kind: "context", systemInstruction: composed.systemInstruction, contents: composed.contents, pubchemContext: composed.pubchemContext };
  } catch (err) {
    // Fixed fields only: never the CID, the user, a value or the error message.
    console.error("[api/chat] PubChem context preparation failed unexpectedly", { name: err instanceof Error ? err.name : typeof err });
    return failure(500, "INTERNAL_ERROR");
  }
}

function mapRetrievalFailure(err: unknown): PubChemChatResolution {
  if (!isPubChemError(err)) {
    console.error("[api/chat] PubChem lookup failed unexpectedly", { name: err instanceof Error ? err.name : typeof err });
    return failure(500, "INTERNAL_ERROR");
  }
  switch (err.code) {
    case "INVALID_INPUT":
      return failure(400, "INVALID_CID");
    case "NOT_FOUND":
      return failure(404, "PUBCHEM_COMPOUND_NOT_FOUND");
    case "UPSTREAM_BUSY":
    case "RATE_BUDGET_EXHAUSTED":
      return failure(503, "PUBCHEM_CONTEXT_UNAVAILABLE", wholeSeconds(err.details.retryAfterSeconds) ?? BUSY_RETRY_FALLBACK_SECONDS);
    case "RATE_BUDGET_UNAVAILABLE":
      return failure(503, "PUBCHEM_CONTEXT_UNAVAILABLE");
    case "UPSTREAM_TIMEOUT":
      return failure(504, "PUBCHEM_CONTEXT_UNAVAILABLE");
    default:
      console.error("[api/chat] PubChem lookup failed", { code: err.code, httpStatus: err.details.httpStatus });
      return failure(502, "PUBCHEM_CONTEXT_UNAVAILABLE");
  }
}

/** The approved error envelope: `{ error, retryAfter? }`, no message, `no-store`, `Retry-After` matching `retryAfter`. */
export function pubchemChatFailureResponse(f: PubChemChatFailure): Response {
  return Response.json(
    { error: f.error, ...(f.retryAfter !== undefined && { retryAfter: f.retryAfter }) },
    {
      status: f.status,
      headers: { "Cache-Control": "no-store", ...(f.retryAfter !== undefined && { "Retry-After": String(f.retryAfter) }) },
    },
  );
}

/** Re-exported for tests: the one retrieval deadline in force is the Phase 1 client's, unchanged. */
export const PUBCHEM_RETRIEVAL_DEADLINE_MS = PUBCHEM_LIMITS.requestDeadlineMs;
