/**
 * PubChem Phase 1: the shared request budget. Production never runs silently without a shared (distributed)
 * budget; the in-memory bucket is development/test only and says so in its scope.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  createProcessLocalBudget,
  createSharedBudget,
  pubchemBudgetConfigProblem,
  resolvePubChemBudget,
  SHARED_BUDGET_IDENTIFIER,
  type SharedLimiter,
} from "@/lib/pubchem/request-budget";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("resolvePubChemBudget", () => {
  it("fails closed in production without Upstash (refuses every request, logs once)", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const budget = resolvePubChemBudget({ NODE_ENV: "production" } as NodeJS.ProcessEnv);
    expect(budget.scope).toBe("unavailable");
    await expect(budget.acquire()).resolves.toMatchObject({ allowed: false, reason: "SHARED_BUDGET_UNAVAILABLE" });
    expect(error).toHaveBeenCalledTimes(1);
    expect(String(error.mock.calls[0]![0])).toContain("UPSTASH_REDIS_REST_URL");
  });

  it("treats a half-configured Upstash as not configured", () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const env = { NODE_ENV: "production", UPSTASH_REDIS_REST_URL: "https://example.invalid" } as NodeJS.ProcessEnv;
    expect(resolvePubChemBudget(env).scope).toBe("unavailable");
  });

  it("uses the shared limiter when Upstash is configured (no request is made at construction)", () => {
    const env = {
      NODE_ENV: "production",
      UPSTASH_REDIS_REST_URL: "https://example.invalid",
      UPSTASH_REDIS_REST_TOKEN: "test-token",
    } as NodeJS.ProcessEnv;
    expect(resolvePubChemBudget(env).scope).toBe("shared");
  });

  it("uses a process-local bucket outside production, labelled as such", () => {
    expect(resolvePubChemBudget({ NODE_ENV: "development" } as NodeJS.ProcessEnv).scope).toBe("process-local");
    expect(resolvePubChemBudget({ NODE_ENV: "test" } as NodeJS.ProcessEnv).scope).toBe("process-local");
  });

  it("does not fail the production build phase", () => {
    const env = { NODE_ENV: "production", NEXT_PHASE: "phase-production-build" } as NodeJS.ProcessEnv;
    expect(resolvePubChemBudget(env).scope).toBe("process-local");
  });
});

describe("pubchemBudgetConfigProblem", () => {
  it("names the missing variables, and is null when both are set", () => {
    expect(pubchemBudgetConfigProblem({} as NodeJS.ProcessEnv)).toContain("UPSTASH_REDIS_REST_TOKEN");
    expect(
      pubchemBudgetConfigProblem({
        NODE_ENV: "production",
        UPSTASH_REDIS_REST_URL: "https://x.invalid",
        UPSTASH_REDIS_REST_TOKEN: "t",
      } as NodeJS.ProcessEnv),
    ).toBeNull();
  });
});

describe("createSharedBudget", () => {
  const limiter = (result: Awaited<ReturnType<SharedLimiter["limit"]>> | Error): SharedLimiter & { ids: string[] } => {
    const ids: string[] = [];
    return {
      ids,
      async limit(id) {
        ids.push(id);
        if (result instanceof Error) throw result;
        return result;
      },
    };
  };

  it("draws from one deployment-wide identifier", async () => {
    const fake = limiter({ success: true, reset: 0 });
    await expect(createSharedBudget(fake).acquire()).resolves.toEqual({ allowed: true });
    expect(fake.ids).toEqual([SHARED_BUDGET_IDENTIFIER]);
  });

  it("reports exhaustion with the time until reset", async () => {
    const budget = createSharedBudget(limiter({ success: false, reset: 1_700 }), () => 1_000);
    await expect(budget.acquire()).resolves.toEqual({ allowed: false, reason: "BUDGET_EXHAUSTED", retryAfterMs: 700 });
  });

  it("fails closed on Upstash's timeout pass-through and on errors", async () => {
    await expect(createSharedBudget(limiter({ success: true, reset: 0, reason: "timeout" })).acquire()).resolves.toMatchObject({
      allowed: false,
      reason: "SHARED_BUDGET_UNAVAILABLE",
    });
    await expect(createSharedBudget(limiter(new Error("network"))).acquire()).resolves.toMatchObject({
      allowed: false,
      reason: "SHARED_BUDGET_UNAVAILABLE",
    });
  });
});

describe("createProcessLocalBudget", () => {
  it("allows a burst of 4 per second by default, then refills over time", async () => {
    let t = 0;
    const budget = createProcessLocalBudget({ now: () => t });
    expect(budget.scope).toBe("process-local");
    for (let i = 0; i < 4; i++) await expect(budget.acquire()).resolves.toEqual({ allowed: true });
    await expect(budget.acquire()).resolves.toMatchObject({ allowed: false, reason: "BUDGET_EXHAUSTED", retryAfterMs: 250 });
    t = 250;
    await expect(budget.acquire()).resolves.toEqual({ allowed: true });
    await expect(budget.acquire()).resolves.toMatchObject({ allowed: false });
  });
});
