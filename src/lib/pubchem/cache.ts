import { Redis } from "@upstash/redis";

/**
 * The cache for normalised PubChem results (Phase 2). Same scoping rules as the request budget
 * (./request-budget.ts), for the same reason: several application instances serve the site.
 *
 *  - "shared"        — Upstash Redis (UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN, already a dependency
 *                      and already used for rate limiting). The only cache that is correct across instances.
 *  - "process-local" — memory of this process, development and tests ONLY.
 *  - "disabled"      — production without Upstash: nothing is cached and every call goes to PubChem. That is slower,
 *                      never wrong; and without Upstash the shared request budget refuses PubChem calls anyway.
 *
 * Only successful, validated results are ever stored (the service layer writes after normalisation succeeded). Errors
 * are never cached. Keys are built by `cacheKey`: a fixed prefix, a version, an operation name and a SHA-256 of the
 * normalised input — never raw user text. Entries carry a version and are ignored when it does not match.
 */
export type CacheScope = "shared" | "process-local" | "disabled";

export interface PubChemCache {
  readonly scope: CacheScope;
  /** The stored value, or null for a miss / an unusable entry. Never throws. */
  get(key: string): Promise<unknown | null>;
  /** Stores a JSON-serialisable value for `ttlSeconds`. Never throws; a failed write is just a missed cache. */
  set(key: string, value: unknown, ttlSeconds: number): Promise<void>;
}

export const CACHE_ENTRY_VERSION = 1;
const KEY_PREFIX = "pubchem";

interface Envelope {
  v: number;
  data: unknown;
}

function wrap(value: unknown): Envelope {
  return { v: CACHE_ENTRY_VERSION, data: value };
}

function unwrap(raw: unknown): unknown | null {
  if (typeof raw !== "object" || raw === null) return null;
  const envelope = raw as Partial<Envelope>;
  return envelope.v === CACHE_ENTRY_VERSION && envelope.data !== undefined ? envelope.data : null;
}

/** `pubchem:v1:<operation>:<sha256 hex of the normalised input>`. Async because Web Crypto is. */
export async function cacheKey(operation: "search" | "compound" | "image", input: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(input));
  const hex = Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
  return `${KEY_PREFIX}:v${CACHE_ENTRY_VERSION}:${operation}:${hex}`;
}

/** The subset of the Upstash client this module uses (lets tests pass a fake). */
export interface RedisLike {
  get(key: string): Promise<unknown>;
  set(key: string, value: unknown, options: { ex: number }): Promise<unknown>;
}

export function createSharedCache(redis: RedisLike): PubChemCache {
  return {
    scope: "shared",
    async get(key) {
      try {
        return unwrap(await redis.get(key));
      } catch {
        return null;
      }
    },
    async set(key, value, ttlSeconds) {
      try {
        await redis.set(key, wrap(value), { ex: ttlSeconds });
      } catch {
        /* a failed write only costs a later cache miss */
      }
    },
  };
}

/** Development / test only. Entries expire by TTL; the map is bounded. */
export function createProcessLocalCache(options: { now?: () => number; maxEntries?: number } = {}): PubChemCache {
  const now = options.now ?? Date.now;
  const maxEntries = options.maxEntries ?? 500;
  const store = new Map<string, { expiresAt: number; value: Envelope }>();
  return {
    scope: "process-local",
    async get(key) {
      const entry = store.get(key);
      if (!entry) return null;
      if (entry.expiresAt <= now()) {
        store.delete(key);
        return null;
      }
      return unwrap(entry.value);
    },
    async set(key, value, ttlSeconds) {
      if (store.size >= maxEntries && !store.has(key)) {
        const oldest = store.keys().next().value;
        if (oldest !== undefined) store.delete(oldest);
      }
      // A structured copy, as a real cache would give: callers must not share mutable state through it.
      store.set(key, { expiresAt: now() + ttlSeconds * 1000, value: JSON.parse(JSON.stringify(wrap(value))) as Envelope });
    },
  };
}

export function createDisabledCache(): PubChemCache {
  return { scope: "disabled", get: async () => null, set: async () => undefined };
}

function hasUpstash(env: NodeJS.ProcessEnv): boolean {
  return Boolean(env.UPSTASH_REDIS_REST_URL?.trim() && env.UPSTASH_REDIS_REST_TOKEN?.trim());
}

/** Upstash when configured; production without it → disabled; development / test → process-local. */
export function resolvePubChemCache(env: NodeJS.ProcessEnv = process.env): PubChemCache {
  if (hasUpstash(env)) {
    return createSharedCache(new Redis({ url: env.UPSTASH_REDIS_REST_URL!.trim(), token: env.UPSTASH_REDIS_REST_TOKEN!.trim() }));
  }
  if (env.NODE_ENV === "production" && env.NEXT_PHASE !== "phase-production-build") return createDisabledCache();
  return createProcessLocalCache();
}
