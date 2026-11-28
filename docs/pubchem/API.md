# PubChem lookup API (Phase 2)

Free, signed-in-only compound lookups backed by PubChem (NCBI). Three read-only routes. The browser calls only these; it
never calls PubChem. Looking things up costs **no credits** and the routes never touch billing, credits or Gemini.

Contracts (TypeScript, importable from browser code): [`src/lib/pubchem/api-types.ts`](../../src/lib/pubchem/api-types.ts).

Request path of every call: **route** (`src/app/api/pubchem/**`) → **route logic** (`src/lib/pubchem/route-handlers.ts`:
authenticate → per-user limit → validate) → **service** (`service.ts`: cache + de-duplication) → **Phase 1 client**
(`client.ts`: fixed PubChem origin, shared request budget, deadline, size caps) → PubChem PUG REST.

## Authentication

Every route checks the session itself, server-side: the `session_token` cookie (or `Authorization: Bearer`) is verified
with the BFF's own `verifyJwtToken` (signature, issuer, audience, expiry, session-generation claim). The identity used
for rate limiting is the token's `sub`; nothing the client sends (user-id headers, query parameters) is used.

Not done here: a revocation (logout) lookup, which is a database check in the auth service. A token that is validly
signed and unexpired but already logged out can still use these free lookups until it expires.

No session → `401 UNAUTHORIZED`. `JWT_SECRET` missing on the server → `503 SERVICE_UNAVAILABLE`.

## Routes

### `GET /api/pubchem/search?q=<name>` → `200 SearchResponse`

- `q`: exactly once; a compound name, 1–200 characters after trimming/NFC-normalising, no control characters.
- PubChem's default whole-name match is used (partial names do not match).
- Returns up to 10 matches in PubChem's order with minimal fields (`cid`, `title`, `iupacName`, `molecularFormula`,
  `molecularWeight` — each present only if PubChem returned it). `ambiguous: true` when more than one compound matches:
  the UI must let the user choose. CIDs PubChem has no data for are counted in `omittedWithoutData`, not listed.
- Costs two PubChem calls on a cache miss (name → CIDs, then one property table for those CIDs).

### `GET /api/pubchem/compounds/<cid>` → `200 CompoundDetailResponse`

- `cid`: digits only, 1 to 2147483647.
- `properties` holds only the properties PubChem returned (the 18 Phase 1 tags), with PubChem's own types
  (`MolecularWeight`, `ExactMass`, `MonoisotopicMass` are strings). `missingProperties` lists the ones not returned;
  `rejectedProperties` lists ones returned with an unexpected type and dropped (never converted).
- `synonyms`: `{status:"ok", items (max 20), totalAvailable, truncated}` or `{status:"unavailable"}` if only the synonym
  lookup failed (the compound is still returned, and that answer is not cached).
- A CID PubChem has no data for is `404 COMPOUND_NOT_FOUND`, never an empty record.

### `GET /api/pubchem/compounds/<cid>/image` → `200 image/png`

- The 2D structure (PubChem `image_size=large`, 300×300). Headers: `Content-Type: image/png`, `Content-Length`,
  `Cache-Control: private, max-age=86400` (behind sign-in: the user's own browser only), `X-Content-Type-Options: nosniff`,
  `X-PubChem-Retrieved-At`.
- Only a real PNG (content type **and** signature) under 512 KiB is relayed; anything else is `502 UPSTREAM_ERROR`.
- Failures are JSON `ApiErrorBody` (an `<img>` simply fails to load and the UI shows a note).

### Provenance (`PublicProvenance`, on every success body)

`source: "PubChem"`, `publisher`, `operation`, the fixed `endpoint` template, `recordUrls` (public PubChem compound
pages), `retrievedAt` and `cached`. For a cached answer `retrievedAt` is the **original** retrieval time. Internal request
URLs and PubChem's throttling state are not exposed.

## Errors

All failures are `{ error: <code>, message: <fixed safe sentence>, retryAfter?: <seconds> }` with `Cache-Control: no-store`
(`Retry-After` is also set when `retryAfter` is). Messages never contain upstream text, URLs, stack traces or internals.

| HTTP | `error` | When |
|---|---|---|
| 400 | `INVALID_QUERY` | `q` missing, repeated, empty, over 200 characters, or containing control characters |
| 400 | `INVALID_CID` | the CID is not a positive whole number in range |
| 401 | `UNAUTHORIZED` | no valid session |
| 404 | `NO_RESULTS` | the name matched no compound |
| 404 | `COMPOUND_NOT_FOUND` | PubChem has no usable record for the CID |
| 404 | `IMAGE_NOT_FOUND` | PubChem has no image for the CID |
| 429 | `RATE_LIMITED` | this user is over their limit (`retryAfter`) |
| 500 | `INTERNAL_ERROR` | a bug on our side; nothing is exposed |
| 502 | `UPSTREAM_ERROR` | PubChem failed, or answered with something unusable (malformed JSON, wrong type, oversized, redirect) |
| 503 | `UPSTREAM_BUSY` | PubChem is busy/throttling, or the shared PubChem request budget is used up (`retryAfter`) |
| 503 | `SERVICE_UNAVAILABLE` | the feature is off for safety: no shared rate limiter / request budget (production without Upstash), or `JWT_SECRET` missing |
| 504 | `UPSTREAM_TIMEOUT` | PubChem did not answer within the 8 s deadline (one retry on 503/504 at most) |

## Caching

Normalised successes only; failures are never cached. Keys are `pubchem:v1:<search|compound|image>:<sha-256 of the
normalised input>` (never raw user text); entries carry a version and are ignored if it does not match.

| Data | TTL | Notes |
|---|---|---|
| search (name → matches) | 24 h | |
| compound (properties + synonyms) | 7 days | not stored when the synonym lookup failed |
| 2D image | 7 days | not stored above 256 KiB (still served) |

Scope: **Upstash Redis** when `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` are set (shared across
instances); **in-memory** only in development/test; **disabled** in production without Upstash (slower, never wrong).
Identical lookups in flight at the same moment in one process share one PubChem call.

## Rate limiting

- **Per user** (`src/lib/rateLimit/pubchemLimiter.ts`): lookups (search + details) 30 per 60 s, images 120 per 60 s.
- **PubChem as a whole** (Phase 1 `request-budget.ts`): one budget for all users, 4 requests per second (PubChem asks for
  at most 5).
- Both use Upstash in production and **fail closed** (`503 SERVICE_UNAVAILABLE`) when it is not configured or is down. The
  in-memory versions exist for development and tests only and are never used in production.

## Documented limitations (not verified as fact)

- The JSON `Fault` error body of PubChem has not been seen live (status codes drive classification).
- PNG responses, real multi-compound answers, and 503/Red/Black throttle behaviour have not been verified against the live
  API; they are covered by stubs only.
- Session revocation is not checked (see Authentication).
