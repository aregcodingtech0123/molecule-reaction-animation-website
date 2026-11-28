import { resolveSessionTokenFromRequest } from "@/lib/auth/resolve-session-token";
import { isJwtConfigured, verifyJwtToken } from "@/lib/auth/verify-jwt";
import { getPubChemUserLimiter, type LimiterBucket, type PubChemUserLimiter } from "@/lib/rateLimit/pubchemLimiter";
import type { ApiErrorBody, ApiErrorCode } from "./api-types";
import { isPubChemError, PubChemError } from "./errors";
import { getPubChemService, type PubChemService } from "./service";

/**
 * Request handling shared by the three PubChem routes (Phase 2). Each `route.ts` is one line over this module, so the
 * behaviour can be tested without Next's runtime.
 *
 * Order for every request: authenticate → per-user limit → validate → service. A request is refused at the first step it
 * fails, and nothing is fetched from PubChem before all three checks pass.
 *
 * These routes never touch billing, credits or the AI model: lookups are free by design, and this module imports
 * nothing from `@/lib/billing` or `@/lib/ai` (a test enforces it).
 *
 * Authentication is the BFF's own mechanism, the one `src/proxy.ts` uses for the signed-in pages and `/api/chat`
 * starts with: the session JWT from the cookie (or Bearer header), verified for signature, issuer, audience, expiry
 * and generation claim. Identity comes only from that token. Revocation (logout) is NOT looked up here — it is a
 * database check in the auth service, which a free, rate-limited, public-data lookup does not call per request.
 */

export interface PubChemRouteDeps {
  service: () => PubChemService;
  limiter: () => PubChemUserLimiter;
}

type Kind = "search" | "compound" | "image";

const NO_STORE = { "Cache-Control": "no-store" } as const;

function errorResponse(error: ApiErrorCode, status: number, message: string, retryAfter?: number): Response {
  const body: ApiErrorBody = { error, message, ...(retryAfter !== undefined && { retryAfter }) };
  return Response.json(body, {
    status,
    headers: { ...NO_STORE, ...(retryAfter !== undefined && { "Retry-After": String(retryAfter) }) },
  });
}

/** Maps a failure to a safe response: fixed messages only, never upstream text, URLs or stack traces. */
export function failureResponse(err: unknown, kind: Kind): Response {
  if (!isPubChemError(err)) {
    console.error("[api/pubchem] Unexpected error", { kind, name: err instanceof Error ? err.name : typeof err });
    return errorResponse("INTERNAL_ERROR", 500, "Something went wrong.");
  }
  const retry = err.details.retryAfterSeconds;
  switch (err.code) {
    case "INVALID_INPUT":
      return kind === "compound" || kind === "image"
        ? errorResponse("INVALID_CID", 400, "The compound ID must be a positive whole number.")
        : errorResponse("INVALID_QUERY", 400, "Enter a compound name of up to 200 characters.");
    case "NOT_FOUND":
      return kind === "search"
        ? errorResponse("NO_RESULTS", 404, "No compound matches that name.")
        : kind === "image"
          ? errorResponse("IMAGE_NOT_FOUND", 404, "PubChem has no structure image for this compound.")
          : errorResponse("COMPOUND_NOT_FOUND", 404, "PubChem has no record for this compound ID.");
    case "UPSTREAM_BUSY":
    case "RATE_BUDGET_EXHAUSTED":
      return errorResponse("UPSTREAM_BUSY", 503, "PubChem is busy right now. Try again in a moment.", retry ?? 10);
    case "RATE_BUDGET_UNAVAILABLE":
      console.error("[api/pubchem] No shared PubChem request budget: refusing the request", { kind });
      return errorResponse("SERVICE_UNAVAILABLE", 503, "Compound lookup is temporarily unavailable.");
    case "UPSTREAM_TIMEOUT":
      return errorResponse("UPSTREAM_TIMEOUT", 504, "PubChem did not answer in time.");
    default:
      console.error("[api/pubchem] PubChem lookup failed", {
        kind,
        code: err.code,
        httpStatus: err.details.httpStatus,
        faultCode: err.details.faultCode,
      });
      return errorResponse("UPSTREAM_ERROR", 502, "PubChem could not complete the lookup.");
  }
}

type Gate = { ok: true; userId: string } | { ok: false; response: Response };

async function gate(request: Request, bucket: LimiterBucket, limiter: PubChemUserLimiter): Promise<Gate> {
  const token = resolveSessionTokenFromRequest(request);
  if (!token) return { ok: false, response: errorResponse("UNAUTHORIZED", 401, "Sign in to look up compounds.") };
  if (!isJwtConfigured()) {
    console.error("[api/pubchem] JWT_SECRET is not configured on the Next.js server.");
    return { ok: false, response: errorResponse("SERVICE_UNAVAILABLE", 503, "Compound lookup is temporarily unavailable.") };
  }
  const session = await verifyJwtToken(token);
  if (!session) return { ok: false, response: errorResponse("UNAUTHORIZED", 401, "Sign in to look up compounds.") };

  const decision = await limiter.check(bucket, session.sub);
  if (decision.allowed) return { ok: true, userId: session.sub };
  if (decision.reason === "LIMITED") {
    return { ok: false, response: errorResponse("RATE_LIMITED", 429, "Too many requests. Slow down.", decision.retryAfterSeconds) };
  }
  return { ok: false, response: errorResponse("SERVICE_UNAVAILABLE", 503, "Compound lookup is temporarily unavailable.") };
}

const JSON_OK_HEADERS = { "Cache-Control": "private, max-age=60", Vary: "Cookie" } as const;

export function createPubChemRouteHandlers(deps: PubChemRouteDeps = { service: getPubChemService, limiter: getPubChemUserLimiter }) {
  return {
    async search(request: Request): Promise<Response> {
      const allowed = await gate(request, "lookup", deps.limiter());
      if (!allowed.ok) return allowed.response;
      const values = new URL(request.url).searchParams.getAll("q");
      if (values.length !== 1) return failureResponse(new PubChemError("INVALID_INPUT", "q must appear once."), "search");
      try {
        return Response.json(await deps.service().search(values[0]), { headers: JSON_OK_HEADERS });
      } catch (err) {
        return failureResponse(err, "search");
      }
    },

    async compound(request: Request, ctx: { params: Promise<{ cid: string }> }): Promise<Response> {
      const allowed = await gate(request, "lookup", deps.limiter());
      if (!allowed.ok) return allowed.response;
      try {
        const { cid } = await ctx.params;
        return Response.json(await deps.service().getCompound(cid), { headers: JSON_OK_HEADERS });
      } catch (err) {
        return failureResponse(err, "compound");
      }
    },

    async image(request: Request, ctx: { params: Promise<{ cid: string }> }): Promise<Response> {
      const allowed = await gate(request, "image", deps.limiter());
      if (!allowed.ok) return allowed.response;
      try {
        const { cid } = await ctx.params;
        const image = await deps.service().getImage(cid);
        return new Response(image.bytes as BodyInit, {
          status: 200,
          headers: {
            "Content-Type": "image/png",
            "Content-Length": String(image.bytes.length),
            // Behind sign-in: only the user's own browser may keep it (never a shared cache).
            "Cache-Control": "private, max-age=86400",
            Vary: "Cookie",
            "X-Content-Type-Options": "nosniff",
            "Content-Disposition": `inline; filename="pubchem-cid-${image.cid}.png"`,
            "X-PubChem-Retrieved-At": image.provenance.retrievedAt,
          },
        });
      } catch (err) {
        return failureResponse(err, "image");
      }
    },
  };
}
