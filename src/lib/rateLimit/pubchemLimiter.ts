import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

/**
 * Per-user limits for the PubChem API routes (Phase 2), on the same Upstash Redis as `chatLimiter.ts` and the Phase 1
 * request budget (a separate prefix each, so the limits never interact).
 *
 * This protects against ONE signed-in user hammering the routes. The deployment-wide protection of PubChem itself
 * (5 requests per second for every user together) is the Phase 1 request budget, applied at the upstream call.
 *
 * Scopes, as for the budget and the cache:
 *  - "shared"        — Upstash sliding windows, correct across instances.
 *  - "process-local" — in-memory windows, development and tests ONLY.
 *  - "unavailable"   — production without Upstash: every request is refused (fail closed). A per-process counter would
 *                      silently multiply the real limit by the number of instances, so it is not offered in production.
 *
 * Two buckets: "lookup" (search and compound details; each can cost upstream calls) and "image" (cheap, cached, and a
 * page shows several at once, so a larger allowance).
 */
export type LimiterBucket = "lookup" | "image";
export type LimiterScope = "shared" | "process-local" | "unavailable";

export const PUBCHEM_USER_LIMITS: Record<LimiterBucket, { max: number; windowSeconds: number }> = {
  lookup: { max: 30, windowSeconds: 60 },
  image: { max: 120, windowSeconds: 60 },
};

export type LimitDecision =
  | { allowed: true }
  | { allowed: false; reason: "LIMITED"; retryAfterSeconds: number }
  | { allowed: false; reason: "UNAVAILABLE" };

export interface PubChemUserLimiter {
  readonly scope: LimiterScope;
  check(bucket: LimiterBucket, userId: string): Promise<LimitDecision>;
}

/** The subset of Upstash `Ratelimit#limit` used here (lets tests pass a fake). */
export interface SharedWindowLimiter {
  limit(identifier: string): Promise<{ success: boolean; reset: number; reason?: string }>;
}

/** Fails closed: an Upstash error, or its timeout pass-through (it allows the request and sets reason "timeout"), is "unavailable". */
export function createSharedUserLimiter(
  windows: Record<LimiterBucket, SharedWindowLimiter>,
  now: () => number = Date.now,
): PubChemUserLimiter {
  return {
    scope: "shared",
    async check(bucket, userId) {
      let result: Awaited<ReturnType<SharedWindowLimiter["limit"]>>;
      try {
        result = await windows[bucket].limit(userId);
      } catch {
        return { allowed: false, reason: "UNAVAILABLE" };
      }
      if (result.reason === "timeout") return { allowed: false, reason: "UNAVAILABLE" };
      if (result.success) return { allowed: true };
      return { allowed: false, reason: "LIMITED", retryAfterSeconds: Math.max(1, Math.ceil((result.reset - now()) / 1000)) };
    },
  };
}

/** Development / test only: fixed windows kept in this process's memory. */
export function createProcessLocalUserLimiter(now: () => number = Date.now): PubChemUserLimiter {
  const windows = new Map<string, { count: number; resetAt: number }>();
  return {
    scope: "process-local",
    async check(bucket, userId) {
      const { max, windowSeconds } = PUBCHEM_USER_LIMITS[bucket];
      const key = `${bucket}:${userId}`;
      const t = now();
      const w = windows.get(key);
      if (!w || t >= w.resetAt) {
        windows.set(key, { count: 1, resetAt: t + windowSeconds * 1000 });
        return { allowed: true };
      }
      if (w.count >= max) return { allowed: false, reason: "LIMITED", retryAfterSeconds: Math.max(1, Math.ceil((w.resetAt - t) / 1000)) };
      w.count += 1;
      return { allowed: true };
    },
  };
}

export function createUnavailableUserLimiter(): PubChemUserLimiter {
  return { scope: "unavailable", check: async () => ({ allowed: false, reason: "UNAVAILABLE" }) };
}

function hasUpstash(env: NodeJS.ProcessEnv): boolean {
  return Boolean(env.UPSTASH_REDIS_REST_URL?.trim() && env.UPSTASH_REDIS_REST_TOKEN?.trim());
}

export function resolvePubChemUserLimiter(env: NodeJS.ProcessEnv = process.env): PubChemUserLimiter {
  if (hasUpstash(env)) {
    const redis = new Redis({ url: env.UPSTASH_REDIS_REST_URL!.trim(), token: env.UPSTASH_REDIS_REST_TOKEN!.trim() });
    const window = (bucket: LimiterBucket) =>
      new Ratelimit({
        redis,
        limiter: Ratelimit.slidingWindow(PUBCHEM_USER_LIMITS[bucket].max, `${PUBCHEM_USER_LIMITS[bucket].windowSeconds} s`),
        prefix: `ratelimit:pubchem-${bucket}`,
        timeout: 2_000,
      });
    return createSharedUserLimiter({ lookup: window("lookup"), image: window("image") });
  }
  if (env.NODE_ENV === "production" && env.NEXT_PHASE !== "phase-production-build") {
    console.error(
      "[pubchem] UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN are not both set: per-user PubChem limits need the shared limiter, so PubChem requests are refused.",
    );
    return createUnavailableUserLimiter();
  }
  return createProcessLocalUserLimiter();
}

let defaultLimiter: PubChemUserLimiter | null = null;

export function getPubChemUserLimiter(): PubChemUserLimiter {
  defaultLimiter ??= resolvePubChemUserLimiter(process.env);
  return defaultLimiter;
}
