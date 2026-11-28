// @vitest-environment node
/**
 * PubChem Phase 2: per-user limits. Shared (Upstash) in production; process-local only outside it; fail closed in
 * production without Upstash.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  createProcessLocalUserLimiter,
  createSharedUserLimiter,
  PUBCHEM_USER_LIMITS,
  resolvePubChemUserLimiter,
  type SharedWindowLimiter,
} from "@/lib/rateLimit/pubchemLimiter";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("resolvePubChemUserLimiter", () => {
  it("fails closed in production without Upstash (refuses everyone, logs)", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const limiter = resolvePubChemUserLimiter({ NODE_ENV: "production" } as NodeJS.ProcessEnv);
    expect(limiter.scope).toBe("unavailable");
    await expect(limiter.check("lookup", "u1")).resolves.toEqual({ allowed: false, reason: "UNAVAILABLE" });
    await expect(limiter.check("image", "u1")).resolves.toEqual({ allowed: false, reason: "UNAVAILABLE" });
    expect(error).toHaveBeenCalledTimes(1);
  });

  it("is shared when Upstash is configured, process-local in development and test", () => {
    const upstash = { NODE_ENV: "production", UPSTASH_REDIS_REST_URL: "https://example.invalid", UPSTASH_REDIS_REST_TOKEN: "t" } as NodeJS.ProcessEnv;
    expect(resolvePubChemUserLimiter(upstash).scope).toBe("shared");
    expect(resolvePubChemUserLimiter({ NODE_ENV: "development" } as NodeJS.ProcessEnv).scope).toBe("process-local");
    expect(resolvePubChemUserLimiter({ NODE_ENV: "test" } as NodeJS.ProcessEnv).scope).toBe("process-local");
  });
});

describe("createProcessLocalUserLimiter", () => {
  it("allows the bucket's maximum per user per window, then limits with a retry time", async () => {
    let t = 0;
    const limiter = createProcessLocalUserLimiter(() => t);
    const { max } = PUBCHEM_USER_LIMITS.lookup;
    for (let i = 0; i < max; i++) await expect(limiter.check("lookup", "u1")).resolves.toEqual({ allowed: true });
    t = 10_000;
    await expect(limiter.check("lookup", "u1")).resolves.toEqual({ allowed: false, reason: "LIMITED", retryAfterSeconds: 50 });
    t = 60_000;
    await expect(limiter.check("lookup", "u1")).resolves.toEqual({ allowed: true });
  });

  it("limits each user and each bucket separately", async () => {
    const limiter = createProcessLocalUserLimiter(() => 0);
    for (let i = 0; i < PUBCHEM_USER_LIMITS.lookup.max; i++) await limiter.check("lookup", "u1");
    expect((await limiter.check("lookup", "u1")).allowed).toBe(false);
    expect((await limiter.check("lookup", "u2")).allowed).toBe(true);
    expect((await limiter.check("image", "u1")).allowed).toBe(true);
    expect(PUBCHEM_USER_LIMITS.image.max).toBeGreaterThan(PUBCHEM_USER_LIMITS.lookup.max);
  });
});

describe("createSharedUserLimiter", () => {
  const window = (result: Awaited<ReturnType<SharedWindowLimiter["limit"]>> | Error) => {
    const ids: string[] = [];
    const w: SharedWindowLimiter & { ids: string[] } = {
      ids,
      async limit(id) {
        ids.push(id);
        if (result instanceof Error) throw result;
        return result;
      },
    };
    return w;
  };

  it("keys by the user id and uses the bucket's own window", async () => {
    const lookup = window({ success: true, reset: 0 });
    const image = window({ success: true, reset: 0 });
    const limiter = createSharedUserLimiter({ lookup, image });
    await limiter.check("lookup", "u1");
    await limiter.check("image", "u2");
    expect(lookup.ids).toEqual(["u1"]);
    expect(image.ids).toEqual(["u2"]);
  });

  it("reports a limited user with seconds until reset (at least 1)", async () => {
    const limiter = createSharedUserLimiter({ lookup: window({ success: false, reset: 31_500 }), image: window({ success: true, reset: 0 }) }, () => 1_000);
    await expect(limiter.check("lookup", "u1")).resolves.toEqual({ allowed: false, reason: "LIMITED", retryAfterSeconds: 31 });
  });

  it("fails closed when Upstash errors or times out (its pass-through is not an allowance)", async () => {
    const down = createSharedUserLimiter({ lookup: window(new Error("down")), image: window({ success: true, reset: 0, reason: "timeout" }) });
    await expect(down.check("lookup", "u1")).resolves.toEqual({ allowed: false, reason: "UNAVAILABLE" });
    await expect(down.check("image", "u1")).resolves.toEqual({ allowed: false, reason: "UNAVAILABLE" });
  });
});
