import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";
import { PUBCHEM_LIMITS } from "./constants";

/**
 * The request budget for calls to PubChem.
 *
 * PubChem asks that "any user, application, or organization not make more than 5 requests per second" and blocks
 * IPs that keep exceeding its limits (docs: programmatic-access, dynamic-request-throttling). Every user of this
 * site shares the server's egress IPs, so the budget must be ONE budget for the whole deployment, not one per
 * process: serverless instances each have their own memory.
 *
 * Three scopes, never confused with each other:
 *  - "shared"        — Upstash Redis (UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN, the integration
 *                      src/lib/rateLimit/chatLimiter.ts already uses). The only acceptable production mode.
 *  - "process-local" — an in-memory token bucket for development and tests ONLY. It limits one process; it is not
 *                      a global limit.
 *  - "unavailable"   — production without Upstash: every request is refused (fail closed) instead of silently
 *                      running without a shared budget.
 */
export type BudgetScope = "shared" | "process-local" | "unavailable";

export type BudgetDecision =
  | { allowed: true }
  | { allowed: false; reason: "BUDGET_EXHAUSTED" | "SHARED_BUDGET_UNAVAILABLE"; retryAfterMs?: number; detail?: string };

export interface PubChemRequestBudget {
  readonly scope: BudgetScope;
  acquire(): Promise<BudgetDecision>;
}

/** One identifier: the whole deployment shares a single budget. */
export const SHARED_BUDGET_IDENTIFIER = "pubchem:global";

/** The subset of Upstash `Ratelimit#limit` this module relies on (lets tests pass a fake). */
export interface SharedLimiter {
  limit(identifier: string): Promise<{ success: boolean; reset: number; reason?: string }>;
}

/**
 * The shared budget. Fails closed: an Upstash error, or Upstash's own timeout pass-through (it *allows* the request
 * after `timeout` ms and reports `reason: "timeout"`), is treated as "no budget available".
 */
export function createSharedBudget(limiter: SharedLimiter, now: () => number = Date.now): PubChemRequestBudget {
  return {
    scope: "shared",
    async acquire() {
      let result: Awaited<ReturnType<SharedLimiter["limit"]>>;
      try {
        result = await limiter.limit(SHARED_BUDGET_IDENTIFIER);
      } catch {
        return { allowed: false, reason: "SHARED_BUDGET_UNAVAILABLE", detail: "The shared rate limiter could not be reached." };
      }
      if (result.reason === "timeout") {
        return { allowed: false, reason: "SHARED_BUDGET_UNAVAILABLE", detail: "The shared rate limiter timed out." };
      }
      if (!result.success) {
        return { allowed: false, reason: "BUDGET_EXHAUSTED", retryAfterMs: Math.max(0, result.reset - now()) };
      }
      return { allowed: true };
    },
  };
}

/**
 * Development / test only: a token bucket in this process's memory. Not a global limit (see the module comment).
 */
export function createProcessLocalBudget(
  options: { ratePerSecond?: number; burst?: number; now?: () => number } = {},
): PubChemRequestBudget {
  const rate = options.ratePerSecond ?? PUBCHEM_LIMITS.requestsPerSecond;
  const burst = options.burst ?? rate;
  const now = options.now ?? Date.now;
  let tokens = burst;
  let last = now();
  return {
    scope: "process-local",
    async acquire() {
      const t = now();
      tokens = Math.min(burst, tokens + ((t - last) / 1000) * rate);
      last = t;
      if (tokens >= 1) {
        tokens -= 1;
        return { allowed: true };
      }
      return { allowed: false, reason: "BUDGET_EXHAUSTED", retryAfterMs: Math.ceil(((1 - tokens) / rate) * 1000) };
    },
  };
}

/** Refuses every request; used in production when the shared limiter is not configured. */
export function createUnavailableBudget(detail: string): PubChemRequestBudget {
  return {
    scope: "unavailable",
    async acquire() {
      return { allowed: false, reason: "SHARED_BUDGET_UNAVAILABLE", detail };
    },
  };
}

function isProductionRuntime(env: NodeJS.ProcessEnv): boolean {
  return env.NODE_ENV === "production" && env.NEXT_PHASE !== "phase-production-build";
}

function hasUpstash(env: NodeJS.ProcessEnv): boolean {
  return Boolean(env.UPSTASH_REDIS_REST_URL?.trim() && env.UPSTASH_REDIS_REST_TOKEN?.trim());
}

/**
 * The production configuration problem, if any (null when fine). Not wired into `assertProductionConfig` or
 * `npm run check:config` in this phase: doing so would change what a production start accepts.
 */
export function pubchemBudgetConfigProblem(env: NodeJS.ProcessEnv): string | null {
  if (hasUpstash(env)) return null;
  return (
    "UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN are not both set: PubChem requests need one shared " +
    "request budget for the whole deployment (PubChem allows at most 5 requests per second), so they are refused."
  );
}

/**
 * Picks the budget for this runtime. Reads only the named variables from the given environment object.
 *  - Upstash configured → shared (Ratelimit sliding window, PUBCHEM_LIMITS.requestsPerSecond per second);
 *  - production without Upstash → unavailable (fail closed, logged once);
 *  - development / test without Upstash → process-local.
 */
export function resolvePubChemBudget(env: NodeJS.ProcessEnv = process.env): PubChemRequestBudget {
  if (hasUpstash(env)) {
    const limiter = new Ratelimit({
      redis: new Redis({ url: env.UPSTASH_REDIS_REST_URL!.trim(), token: env.UPSTASH_REDIS_REST_TOKEN!.trim() }),
      limiter: Ratelimit.slidingWindow(PUBCHEM_LIMITS.requestsPerSecond, "1 s"),
      prefix: "ratelimit:pubchem",
      timeout: 2_000,
    });
    return createSharedBudget(limiter);
  }
  if (isProductionRuntime(env)) {
    const problem = pubchemBudgetConfigProblem(env)!;
    console.error(`[pubchem] ${problem}`);
    return createUnavailableBudget(problem);
  }
  return createProcessLocalBudget();
}
