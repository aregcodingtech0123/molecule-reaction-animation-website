# PubChem Phase 2 — technical closure record

**Status: `TECHNICALLY CLOSED`** · **Date:** 2026-11-27 · **Release: `PENDING SEPARATE RELEASE APPROVAL`**

**Scope of this record.** The Phase 2 implementation, built within the scope the owner approved (authenticated backend routes, caching, per-user rate limiting,
the `/compounds` page) and the final verification that was permitted without a database, Docker, secrets, a real Upstash
or the live PubChem API. It records what was built and what was measured. It is **not** a release decision and does not say
the PubChem feature is ready for production: see §6 and §7.

**Boundaries it was closed under.** No database access or SQL, no Docker, no migrations, no `.env` or secret reads, no
deployment, no Git writes, no billing, credit, payment or webhook changes, no changes to `/api/chat/route.ts` or the Gemini
integration, no live PubChem requests beyond the four authorised in Phase 1 verification, and no Step 7.3 / 7.5 operations.

## 1. What is technically complete

- **Authenticated backend routes** — `GET /api/pubchem/search`, `/api/pubchem/compounds/[cid]` and
  `/api/pubchem/compounds/[cid]/image`. Each route verifies the session itself (the BFF's own `verifyJwtToken`); identity
  comes only from the verified token. Contract and error table: [API.md](API.md).
- **Free.** PubChem search, details and 2D images consume no credits and touch no billing code (§5).
- **Existing Gemini credit system unchanged.** Gemini chat and analysis remain on the existing credit rules; `/api/chat/route.ts`
  was not modified.
- **Cache and rate limiting on the existing Upstash infrastructure** (`@upstash/redis`, `@upstash/ratelimit`, already
  dependencies): a Phase 1 shared PubChem request budget (4 requests/second for all users together), per-user limits
  (lookups 30/min, images 120/min) and a cache of successful normalised results (TTLs in [API.md](API.md)). In production
  without Upstash the budget and limiter fail closed; the cache is then disabled. No process-local fallback is used in
  production.
- **No new database table** and no migration.
- **The browser uses the application's own routes** for the new search/detail flow: it never calls PubChem for it (asserted by
  tests and observed in the browser run, §4).
- **The existing browser-side 3D flow is unchanged** (`src/lib/molecules/sdf-parser.ts` and the CSP were not modified).
- **Provenance** (source, publisher, operation, retrieval time, `cached` flag, PubChem record link) is returned with every
  result and shown on the page; a cached answer keeps its original retrieval time.

## 2. Files delivered

New: `src/lib/pubchem/` (Phase 1 data layer plus `api-types.ts`, `cache.ts`, `service.ts`, `route-handlers.ts`,
`browser-api.ts`), `src/lib/rateLimit/pubchemLimiter.ts`, `src/app/api/pubchem/**`, `src/app/compounds/`,
`src/components/compounds/`, `tests/unit/pubchem/`, `tests/fixtures/pubchem/`, `tests/support/{fake-pubchem,session-jwt}.ts`,
`tests/setup/dom-when-available.ts`, `docs/pubchem/`.

Modified outside the PubChem folders (each small): `src/lib/seo/routes.ts` (registers `/compounds` as `noindex`; a test requires
every page to be classified), `src/components/layout/Navbar.tsx` (a mobile-menu link), `src/components/layout/Footer.tsx`
(a footer link), `vitest.config.mts` (one line: the DOM test setup is loaded through a wrapper so a test file can run in a
Node environment), `docs/ops/LAUNCH_CHECKLIST.md` (the Outbound row now notes that the web server itself calls PubChem and
Upstash for this feature), and `README.md` (documentation links).

## 3. Phase 1 state carried into Phase 2

**Phase 1 — completed with documented limitations.** The data layer was verified on Node 24 and against four live PubChem
requests on 2026-11-27 (name search, properties, synonyms, one invalid CID). That live check found and fixed two defects:
an unknown CID is answered `200` with a CID-only property row (now reported as not found, never as an empty record), and a
real redirect was misclassified (now `REDIRECT_REJECTED`). **Still unverified against the live API** and therefore not claimed
as fact: the JSON `Fault` error body, PNG responses, a real multi-CID answer, and 503 / Red / Black throttle behaviour (all
covered by stubs only).

## 4. Verification evidence (all permitted, all on Node v24.22.2, npm 11.19.1)

| Check | Result |
| --- | --- |
| PubChem unit tests (`npx vitest run --project unit tests/unit/pubchem`) | 10 files, **256 passed** |
| Full database-free unit suite (`npx vitest run --project unit`) | 55 files, **1,080 passed**, 10 expected-fail, 3 todo, 0 failures |
| TypeScript, `tsconfig.test.json` and `tsconfig.json` | Both exit 0 (the latter includes Next's generated route validator for the three routes) |
| ESLint on the PubChem-related changed files | Passed |
| Browser verification, real Chromium against a Next dev server with PubChem answered by a local stub | **69/69 checks passed** |

The browser run covered: signed-out gating and `401` from all three routes; search, loading, results, empty and error states;
detail, 2D image, identifiers, properties, synonyms and attribution; the real per-user limiter (`429`); the browser making
requests only to `/api/pubchem/*`; and horizontal overflow at 1440, 1280, 1024, 768, 390, 360 (plus 320 and 375) pixels.

**Limits of that evidence.** The browser harness was a throwaway outside the repository (nothing from it is committed), so the
run is not reproducible from the repository alone; PubChem and the account hydration calls were stubbed; no Safari, Firefox or
real device was used; Upstash and Express were not involved. The unit suites run under jsdom or Node with stubs.

## 5. Billing and Gemini isolation evidence

A test walks the full import graph of the three routes and finds no billing, credit, payment, AI or chat module and no
`@google/genai`; another confirms no chat, Gemini or billing file imports anything PubChem; a runtime test exercises successes
and failures on all three routes with billing and Gemini replaced by spies and none is called. `git status` showed the chat
route, billing code, AI code, `proxy.ts`, auth, gateway, `services/` and `database/` unmodified. The **existing chat/billing
suites were not run** (they need a database); their code is unchanged.

## 6. Explicitly NOT part of the closure

- **Production release approval** — `PENDING SEPARATE RELEASE APPROVAL`.
- **Real Upstash verification** in a staging or production-like environment — not performed.
- **Database-backed regression tests** (`tests/api/*`, the Express service's `api`/`db` suites, Playwright E2E) — not run.
- **Privacy and legal approval** of how the new server-side search is disclosed — `PENDING OWNER/LEGAL DECISION`.
- **Upstash disclosure** — `PENDING OWNER DECISION`.
- **Any Gemini integration** — a separate phase: design approved, implementation not authorized
  (`DESIGN APPROVED — IMPLEMENTATION NOT AUTHORIZED`, see [PHASE3_GEMINI_DESIGN.md](PHASE3_GEMINI_DESIGN.md)); nothing of it exists in code.
- **The deferred 3D migration** (PubChem 3D retrieval and moving the browser-side SMILES→3D flow behind the backend).
- **Step 7.5** — unchanged by this work and tracked independently; this record makes no statement about its completion.

## 7. Known residual items (none upgraded to a stronger claim)

- **Session revocation.** The PubChem routes verify the JWT (signature, issuer, audience, expiry, claims) and do **not** check
  logout revocation or the session-generation (`token_version`) state, which only the Express service checks against the
  database. A copied token that is unexpired remains usable for these free lookups after logout, until it expires. The signing
  default lifetime in code is 7 days; the deployed value was not inspected. Treated as a documented release consideration,
  not an implementation requirement.
- **Production needs Upstash** (`UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`) or every PubChem route answers `503`.
  Nothing checks this at startup. Production behaviour has not been verified.
- **Desktop navigation.** A "Compounds" link in the desktop link bar collided with the logo and controls and was removed;
  desktop users reach the page through the footer, and the mobile menu has a link. Whether to add a desktop entry point is an
  owner design decision.
- **Pre-existing, not introduced by PubChem:** the Navbar ESLint error `react-hooks/set-state-in-effect` (present at HEAD, one line
  earlier); and the primary link bar already overlapping the logo or language selector at 1024–1280 px for everyone and at
  1440 px for signed-in users.
- **Defects fixed during verification (both introduced by this work):** the desktop-bar link collision above, and horizontal
  overflow of the `/compounds` grid below 375 px (a missing single-column template).
- **`/compounds` is not in `PROTECTED_PREFIXES`.** Deliberate: that list is pinned by a database-backed test. The page shows a
  sign-in prompt and the routes are the real gate. Whether to gate the page too is an owner decision.

## 8. Authorization boundary of this record

Closing Phase 2 technically authorises nothing further. Production release, deployment, database access, real-Upstash
verification, any privacy-page edit and any Gemini work each need their own explicit authorisation.
