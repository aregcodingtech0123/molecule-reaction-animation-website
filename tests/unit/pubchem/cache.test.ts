// @vitest-environment node
/**
 * PubChem Phase 2: the cache layer (no network). Scopes mirror the request budget: shared Upstash, process-local for
 * development/test only, and disabled in production without Upstash.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  cacheKey,
  CACHE_ENTRY_VERSION,
  createDisabledCache,
  createProcessLocalCache,
  createSharedCache,
  resolvePubChemCache,
  type RedisLike,
} from "@/lib/pubchem/cache";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("cacheKey", () => {
  it("is stable, versioned and namespaced by operation", async () => {
    const a = await cacheKey("search", "aspirin");
    expect(a).toMatch(new RegExp(`^pubchem:v${CACHE_ENTRY_VERSION}:search:[0-9a-f]{64}$`));
    expect(await cacheKey("search", "aspirin")).toBe(a);
    expect(await cacheKey("search", "Aspirin")).not.toBe(a);
    expect(await cacheKey("compound", "aspirin")).not.toBe(a);
  });

  it("never contains the raw input, whatever it is", async () => {
    for (const hostile of ["../../etc/passwd", "https://evil.example/x?y=1", "a b\r\nSET x y", "😀".repeat(50)]) {
      const key = await cacheKey("search", hostile);
      expect(key).toMatch(/^pubchem:v1:search:[0-9a-f]{64}$/);
    }
  });
});

describe("createProcessLocalCache", () => {
  it("returns a stored value until its TTL passes, then misses (and forgets it)", async () => {
    let t = 1_000;
    const cache = createProcessLocalCache({ now: () => t });
    expect(cache.scope).toBe("process-local");
    await cache.set("k", { a: 1 }, 60);
    expect(await cache.get("k")).toEqual({ a: 1 });
    t += 59_999;
    expect(await cache.get("k")).toEqual({ a: 1 });
    t += 1;
    expect(await cache.get("k")).toBeNull();
  });

  it("hands out copies, so a caller cannot mutate what is cached", async () => {
    const cache = createProcessLocalCache();
    const stored = { list: [1, 2] };
    await cache.set("k", stored, 60);
    stored.list.push(3);
    const first = (await cache.get("k")) as { list: number[] };
    expect(first.list).toEqual([1, 2]);
  });

  it("is bounded", async () => {
    const cache = createProcessLocalCache({ maxEntries: 2 });
    await cache.set("a", 1, 60);
    await cache.set("b", 2, 60);
    await cache.set("c", 3, 60);
    expect(await cache.get("a")).toBeNull();
    expect(await cache.get("c")).toBe(3);
  });
});

describe("createSharedCache", () => {
  function fakeRedis() {
    const store = new Map<string, unknown>();
    const sets: { key: string; ex: number }[] = [];
    const redis: RedisLike = {
      get: async (k) => store.get(k) ?? null,
      set: async (k, v, o) => {
        sets.push({ key: k, ex: o.ex });
        store.set(k, v);
        return "OK";
      },
    };
    return { redis, store, sets };
  }

  it("writes with the TTL, in a versioned envelope, and reads the value back", async () => {
    const { redis, store, sets } = fakeRedis();
    const cache = createSharedCache(redis);
    expect(cache.scope).toBe("shared");
    await cache.set("k", { x: 1 }, 86_400);
    expect(sets).toEqual([{ key: "k", ex: 86_400 }]);
    expect(store.get("k")).toEqual({ v: CACHE_ENTRY_VERSION, data: { x: 1 } });
    expect(await cache.get("k")).toEqual({ x: 1 });
  });

  it("ignores entries of another version, or of the wrong shape", async () => {
    const { redis, store } = fakeRedis();
    const cache = createSharedCache(redis);
    store.set("old", { v: CACHE_ENTRY_VERSION + 1, data: { x: 1 } });
    store.set("raw", "just a string");
    store.set("empty", { v: CACHE_ENTRY_VERSION });
    expect(await cache.get("old")).toBeNull();
    expect(await cache.get("raw")).toBeNull();
    expect(await cache.get("empty")).toBeNull();
  });

  it("treats a failing Redis as a miss on read and a no-op on write (never throws)", async () => {
    const redis: RedisLike = {
      get: async () => {
        throw new Error("down");
      },
      set: async () => {
        throw new Error("down");
      },
    };
    const cache = createSharedCache(redis);
    await expect(cache.get("k")).resolves.toBeNull();
    await expect(cache.set("k", 1, 10)).resolves.toBeUndefined();
  });
});

describe("resolvePubChemCache", () => {
  it("is shared when Upstash is configured (no request is made at construction)", () => {
    const env = { NODE_ENV: "production", UPSTASH_REDIS_REST_URL: "https://example.invalid", UPSTASH_REDIS_REST_TOKEN: "t" } as NodeJS.ProcessEnv;
    expect(resolvePubChemCache(env).scope).toBe("shared");
  });

  it("is disabled in production without Upstash (never a per-process cache standing in for a shared one)", async () => {
    const cache = resolvePubChemCache({ NODE_ENV: "production" } as NodeJS.ProcessEnv);
    expect(cache.scope).toBe("disabled");
    await cache.set("k", 1, 60);
    expect(await cache.get("k")).toBeNull();
    expect(createDisabledCache().scope).toBe("disabled");
  });

  it("is process-local in development and test, and during the production build", () => {
    expect(resolvePubChemCache({ NODE_ENV: "development" } as NodeJS.ProcessEnv).scope).toBe("process-local");
    expect(resolvePubChemCache({ NODE_ENV: "test" } as NodeJS.ProcessEnv).scope).toBe("process-local");
    expect(resolvePubChemCache({ NODE_ENV: "production", NEXT_PHASE: "phase-production-build" } as NodeJS.ProcessEnv).scope).toBe("process-local");
  });
});
