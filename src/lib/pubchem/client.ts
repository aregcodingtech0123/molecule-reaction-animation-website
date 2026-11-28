import { withDeadline } from "@/lib/http/deadline";
import {
  PUBCHEM_ENDPOINTS,
  PUBCHEM_LIMITS,
  PUBCHEM_ORIGIN,
  PUBCHEM_PROPERTY_TAGS,
  PUG_REST_PREFIX,
  pubchemRecordUrl,
} from "./constants";
import { faultDetails, isPubChemError, PubChemError } from "./errors";
import {
  hasPngSignature,
  normalizeIdentifierList,
  normalizePropertyTable,
  normalizeSynonyms,
  parseFault,
  parseJsonBytes,
} from "./normalize";
import { resolvePubChemBudget, type PubChemRequestBudget } from "./request-budget";
import { readResponseBodyWithLimit } from "./response-body";
import { isThrottleBlocked, parseThrottlingControl, throttleForbidsRetry } from "./throttle";
import type {
  CompoundImageResult,
  CompoundPropertiesResult,
  NameSearchResult,
  PubChemOperation,
  PubChemProvenance,
  SynonymsResult,
  ThrottleStatus,
} from "./types";
import { validateCid, validateCidList, validateCompoundName, type ValidationResult } from "./validate";

/**
 * Server-only PubChem PUG REST client (PubChem integration, Phase 1).
 *
 * - Contacts only PUBCHEM_ORIGIN, on fixed endpoint templates filled with validated values; no URL from input.
 * - Names go in a form-encoded POST body (PUG REST's documented way to pass strings with `/` and other reserved
 *   characters), never in the URL path.
 * - Redirects are never followed (`redirect: "manual"`: the 3xx answer is returned as is and rejected).
 * - 8 s deadline per attempt via the project's `withDeadline`; at most one retry, for 503 / 504 only, and none
 *   when PubChem's throttling header is Red or Black.
 * - Every attempt draws from the request budget (./request-budget.ts) first.
 * - Response bodies are size-capped; JSON and PNG are checked before use; HTML error pages are handled.
 *
 * Use `getPubChemClient()` on the server. `createPubChemClient` exists for tests and explicit wiring.
 */

export interface PubChemCallOptions {
  /** Aborts the call (e.g. the incoming request's signal). Reported as CANCELLED. */
  signal?: AbortSignal;
}

export interface PubChemClient {
  readonly budgetScope: PubChemRequestBudget["scope"];
  searchCidsByName(name: unknown, options?: PubChemCallOptions): Promise<NameSearchResult>;
  getCompoundProperties(cids: unknown, options?: PubChemCallOptions): Promise<CompoundPropertiesResult>;
  getSynonyms(cid: unknown, options?: PubChemCallOptions): Promise<SynonymsResult>;
  getCompoundPng(cid: unknown, options?: PubChemCallOptions): Promise<CompoundImageResult>;
}

export interface PubChemClientOptions {
  budget: PubChemRequestBudget;
  /** Defaults to the global fetch, looked up at call time. */
  fetch?: typeof fetch;
  /** Clock for provenance timestamps and the throttle pause. */
  now?: () => Date;
  /** Delay before the single retry; must honour the signal. */
  sleep?: (ms: number, signal?: AbortSignal) => Promise<void>;
  random?: () => number;
  deadlineMs?: number;
}

type Expect = "json" | "png";

interface RequestSpec {
  operation: PubChemOperation;
  method: "GET" | "POST";
  /** Path (and fixed query) under PUBCHEM_ORIGIN, built only from constants and validated values. */
  path: string;
  endpoint: string;
  body?: URLSearchParams;
  expect: Expect;
  maxBytes: number;
}

interface Received {
  bytes: Uint8Array;
  throttle: ThrottleStatus | null;
  requestUrl: string;
  retrievedAt: Date;
}

type Attempt = { ok: true; received: Received } | { ok: false; error: PubChemError; retryable: boolean };

const ACCEPT: Record<Expect, string> = { json: "application/json", png: "image/png" };

function defaultSleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(signal.reason);
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      reject(signal!.reason);
    };
    signal?.addEventListener("abort", onAbort, { once: true });
  });
}

/** AbortSignal.any where available, a manual combination otherwise. */
function anySignal(signals: AbortSignal[]): AbortSignal {
  if (typeof AbortSignal.any === "function") return AbortSignal.any(signals);
  const controller = new AbortController();
  for (const s of signals) {
    if (s.aborted) {
      controller.abort(s.reason);
      break;
    }
    s.addEventListener("abort", () => controller.abort(s.reason), { once: true });
  }
  return controller.signal;
}

function isTimeoutError(err: unknown): boolean {
  return !!err && typeof err === "object" && "name" in err && (err as { name: unknown }).name === "TimeoutError";
}

function mediaType(response: Response): string {
  return (response.headers.get("content-type") ?? "").split(";")[0]!.trim().toLowerCase();
}

function retryAfterSeconds(response: Response): number | undefined {
  const raw = response.headers.get("retry-after");
  if (!raw || !/^\d{1,5}$/.test(raw.trim())) return undefined;
  return Math.min(3600, Number(raw.trim()));
}

function invalid(result: Extract<ValidationResult<unknown>, { ok: false }>): PubChemError {
  return new PubChemError("INVALID_INPUT", result.reason);
}

export function createPubChemClient(options: PubChemClientOptions): PubChemClient {
  const { budget } = options;
  const fetchImpl: typeof fetch = options.fetch ?? ((input, init) => globalThis.fetch(input, init));
  const now = options.now ?? (() => new Date());
  const sleep = options.sleep ?? defaultSleep;
  const random = options.random ?? Math.random;
  const deadlineMs = options.deadlineMs ?? PUBCHEM_LIMITS.requestDeadlineMs;
  /** Epoch ms until which this process sends nothing (after a Black throttle status). */
  let pausedUntil = 0;

  function notePause(throttle: ThrottleStatus | null) {
    if (isThrottleBlocked(throttle)) pausedUntil = now().getTime() + PUBCHEM_LIMITS.throttlePauseMs;
  }

  async function send(spec: RequestSpec, signal: AbortSignal): Promise<Attempt> {
    const url = new URL(spec.path, PUBCHEM_ORIGIN);
    if (url.origin !== PUBCHEM_ORIGIN || !url.pathname.startsWith(`${PUG_REST_PREFIX}/`)) {
      // Unreachable with the fixed templates; kept so a future edit cannot turn this into an open fetch.
      throw new Error("[pubchem] refusing to build a request outside the PubChem PUG REST prefix");
    }
    const headers: Record<string, string> = { Accept: ACCEPT[spec.expect] };
    if (spec.body) headers["Content-Type"] = "application/x-www-form-urlencoded";

    const response = await fetchImpl(url, {
      method: spec.method,
      headers,
      body: spec.body?.toString(),
      // "manual": Node's fetch returns the 3xx response untouched (not followed), so it is classified below as
      // REDIRECT_REJECTED. "error" would make fetch throw a generic TypeError, reported as UPSTREAM_UNAVAILABLE.
      redirect: "manual",
      signal,
    });

    const throttle = parseThrottlingControl(response.headers.get("x-throttling-control"));
    notePause(throttle);
    const base = { httpStatus: response.status, throttle };

    if ((response.status >= 300 && response.status < 400) || response.type === "opaqueredirect" || response.redirected) {
      await response.body?.cancel().catch(() => undefined);
      return { ok: false, retryable: false, error: new PubChemError("REDIRECT_REJECTED", "PubChem answered with a redirect; redirects are not followed.", base) };
    }

    if (response.status === 200) {
      const bytes = await readResponseBodyWithLimit(response, spec.maxBytes);
      const type = mediaType(response);
      if (spec.expect === "json" && type !== "application/json") {
        return { ok: false, retryable: false, error: new PubChemError("UPSTREAM_BAD_RESPONSE", `PubChem answered with ${type || "no content type"} instead of JSON.`, base) };
      }
      if (spec.expect === "png" && (type !== "image/png" || !hasPngSignature(bytes))) {
        return { ok: false, retryable: false, error: new PubChemError("UPSTREAM_BAD_RESPONSE", "PubChem did not answer with a PNG image.", base) };
      }
      return { ok: true, received: { bytes, throttle, requestUrl: url.toString(), retrievedAt: now() } };
    }

    // Error statuses: read a bounded body only to look for a JSON Fault. A 503 may be an HTML page.
    let fault = null;
    try {
      const bytes = await readResponseBodyWithLimit(response, PUBCHEM_LIMITS.maxErrorBodyBytes);
      if (mediaType(response) === "application/json") fault = parseFault(parseJsonBytes(bytes));
    } catch {
      fault = null;
    }
    const details = { ...base, ...faultDetails(fault), retryAfterSeconds: retryAfterSeconds(response) };

    switch (response.status) {
      case 400:
        return { ok: false, retryable: false, error: new PubChemError("UPSTREAM_BAD_REQUEST", "PubChem rejected the request as malformed.", details) };
      case 404:
        return { ok: false, retryable: false, error: new PubChemError("NOT_FOUND", "PubChem has no record for this input.", details) };
      case 503:
        return { ok: false, retryable: true, error: new PubChemError("UPSTREAM_BUSY", "PubChem is busy or throttling requests.", details) };
      case 504:
        return { ok: false, retryable: true, error: new PubChemError("UPSTREAM_TIMEOUT", "PubChem timed out.", details) };
      default:
        return { ok: false, retryable: false, error: new PubChemError("UPSTREAM_ERROR", `PubChem answered with HTTP ${response.status}.`, details) };
    }
  }

  async function request(spec: RequestSpec, callerSignal?: AbortSignal): Promise<Received> {
    for (let attempt = 1; ; attempt++) {
      if (callerSignal?.aborted) throw new PubChemError("CANCELLED", "The PubChem call was cancelled.");

      const pausedMs = pausedUntil - now().getTime();
      if (pausedMs > 0) {
        throw new PubChemError("UPSTREAM_BUSY", "PubChem reported a blocked or overloaded status; pausing requests.", {
          retryAfterSeconds: Math.ceil(pausedMs / 1000),
        });
      }

      const decision = await budget.acquire();
      if (!decision.allowed) {
        if (decision.reason === "BUDGET_EXHAUSTED") {
          throw new PubChemError("RATE_BUDGET_EXHAUSTED", "The shared PubChem request budget is used up for now.", {
            retryAfterSeconds: Math.max(1, Math.ceil((decision.retryAfterMs ?? 1000) / 1000)),
          });
        }
        throw new PubChemError("RATE_BUDGET_UNAVAILABLE", decision.detail ?? "No shared PubChem request budget is available.");
      }

      let outcome: Attempt;
      try {
        outcome = await withDeadline(deadlineMs, (deadlineSignal) =>
          send(spec, callerSignal ? anySignal([deadlineSignal, callerSignal]) : deadlineSignal),
        );
      } catch (err) {
        if (callerSignal?.aborted) throw new PubChemError("CANCELLED", "The PubChem call was cancelled.");
        if (isPubChemError(err)) throw err;
        if (isTimeoutError(err)) {
          throw new PubChemError("UPSTREAM_TIMEOUT", `PubChem did not answer within ${deadlineMs} ms.`);
        }
        throw new PubChemError("UPSTREAM_UNAVAILABLE", "The request to PubChem did not complete.");
      }

      if (outcome.ok) return outcome.received;
      const canRetry =
        outcome.retryable && attempt < PUBCHEM_LIMITS.maxAttempts && !throttleForbidsRetry(outcome.error.details.throttle ?? null);
      if (!canRetry) throw outcome.error;

      const delay = PUBCHEM_LIMITS.retryBaseDelayMs + Math.floor(random() * PUBCHEM_LIMITS.retryJitterMs);
      try {
        await sleep(delay, callerSignal);
      } catch {
        throw new PubChemError("CANCELLED", "The PubChem call was cancelled.");
      }
    }
  }

  function provenance(spec: RequestSpec, received: Received, cids: number[]): PubChemProvenance {
    return {
      source: "PubChem",
      publisher: "National Center for Biotechnology Information (NCBI)",
      operation: spec.operation,
      method: spec.method,
      endpoint: spec.endpoint,
      requestUrl: received.requestUrl,
      recordUrls: cids.map(pubchemRecordUrl),
      retrievedAt: received.retrievedAt.toISOString(),
      throttle: received.throttle,
    };
  }

  return {
    budgetScope: budget.scope,

    async searchCidsByName(input, options = {}) {
      const name = validateCompoundName(input);
      if (!name.ok) throw invalid(name);
      const spec: RequestSpec = {
        operation: "name-to-cids",
        method: "POST",
        path: PUBCHEM_ENDPOINTS.nameToCids,
        endpoint: PUBCHEM_ENDPOINTS.nameToCids,
        body: new URLSearchParams({ name: name.value }),
        expect: "json",
        maxBytes: PUBCHEM_LIMITS.maxJsonBytes,
      };
      const received = await request(spec, options.signal);
      const all = normalizeIdentifierList(parseJsonBytes(received.bytes));
      if (all.length === 0) {
        throw new PubChemError("NOT_FOUND", "PubChem returned no CID for this name.", { httpStatus: 200, throttle: received.throttle });
      }
      const cids = all.slice(0, PUBCHEM_LIMITS.maxSearchResults);
      return {
        query: name.value,
        cids,
        totalMatches: all.length,
        truncated: all.length > cids.length,
        ambiguous: all.length > 1,
        provenance: provenance(spec, received, cids),
      };
    },

    async getCompoundProperties(input, options = {}) {
      const list = validateCidList(input);
      if (!list.ok) throw invalid(list);
      const cids = list.value;
      const properties = [...PUBCHEM_PROPERTY_TAGS];
      const path = `${PUG_REST_PREFIX}/compound/cid/${cids.join(",")}/property/${properties.join(",")}/JSON`;
      const spec: RequestSpec = {
        operation: "cid-properties",
        method: "GET",
        path,
        endpoint: PUBCHEM_ENDPOINTS.cidProperties,
        expect: "json",
        maxBytes: PUBCHEM_LIMITS.maxJsonBytes,
      };
      const received = await request(spec, options.signal);
      const { records, notReturnedCids } = normalizePropertyTable(parseJsonBytes(received.bytes), cids, properties);
      if (records.length === 0) {
        // Nothing usable for any requested CID (live: an unknown CID is answered 200 with a CID-only row).
        throw new PubChemError("NOT_FOUND", "PubChem returned no properties for the requested CID(s).", {
          httpStatus: 200,
          throttle: received.throttle,
        });
      }
      return {
        requestedCids: cids,
        requestedProperties: properties,
        records,
        notReturnedCids,
        provenance: provenance(spec, received, records.map((r) => r.cid)),
      };
    },

    async getSynonyms(input, options = {}) {
      const cid = validateCid(input);
      if (!cid.ok) throw invalid(cid);
      const spec: RequestSpec = {
        operation: "cid-synonyms",
        method: "GET",
        path: `${PUG_REST_PREFIX}/compound/cid/${cid.value}/synonyms/JSON`,
        endpoint: PUBCHEM_ENDPOINTS.cidSynonyms,
        expect: "json",
        maxBytes: PUBCHEM_LIMITS.maxJsonBytes,
      };
      const received = await request(spec, options.signal);
      const normalized = normalizeSynonyms(parseJsonBytes(received.bytes), cid.value);
      return { cid: cid.value, ...normalized, provenance: provenance(spec, received, [cid.value]) };
    },

    async getCompoundPng(input, options = {}) {
      const cid = validateCid(input);
      if (!cid.ok) throw invalid(cid);
      const spec: RequestSpec = {
        operation: "cid-png",
        method: "GET",
        path: `${PUG_REST_PREFIX}/compound/cid/${cid.value}/PNG?image_size=large`,
        endpoint: PUBCHEM_ENDPOINTS.cidPng,
        expect: "png",
        maxBytes: PUBCHEM_LIMITS.maxPngBytes,
      };
      const received = await request(spec, options.signal);
      return { cid: cid.value, contentType: "image/png", bytes: received.bytes, provenance: provenance(spec, received, [cid.value]) };
    },
  };
}

let defaultClient: PubChemClient | null = null;

/**
 * The server's PubChem client (one per process, so the throttle pause and the budget are shared within it).
 * Throws in a browser: PubChem must only be reached through the backend.
 */
export function getPubChemClient(): PubChemClient {
  if (typeof window !== "undefined") {
    throw new Error("[pubchem] the PubChem client is server-only; call it from a route handler.");
  }
  defaultClient ??= createPubChemClient({ budget: resolvePubChemBudget(process.env) });
  return defaultClient;
}
