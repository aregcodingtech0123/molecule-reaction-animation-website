# PubChem Production Readiness — DB Regression & Upstash Verification

**Status: `PLANNED — NOT EXECUTED`** · **Date written:** 2026-11-27 · **Release: `PENDING SEPARATE RELEASE APPROVAL`**

**Purpose.** Phase 2 is `TECHNICALLY CLOSED` ([PHASE2_CLOSURE.md](PHASE2_CLOSURE.md)) but has never been run against a database,
a real Upstash, or in a production-like environment. This is the specification of the separate task that closes that gap. It is a
plan only: **nothing in it has been run, and writing it authorises nothing.** Every command below is taken from the repository's
own `package.json` files, `playwright.config.mts`, `.github/workflows/test.yml` and test folders; nothing is invented.

## 0. Authorizations required (each separate, none implied)

| Needed for | Authorization that must be given explicitly before it is done |
| --- | --- |
| Part A — any database-backed test | **Database access** (a disposable *test* database only, never a real one), and the test environment file (`TEST_DATABASE_URL`) being provided by the owner; the agent does not read `.env*` files |
| Part A — starting the test database or the E2E stack | **Docker** start/stop (`docker-compose.test.yml`) or an owner-provided Postgres |
| Part B — any contact with Upstash | **Contact with the real Upstash** in an owner-named staging or production-like environment |
| Part B — any request that reaches PubChem | **Live PubChem requests**, each batch with an agreed maximum (PubChem asks for ≤ 5 requests/second) |
| Part B — breaking Upstash on purpose or changing environment settings | **Staging configuration changes**, named and reversible |
| Any deployment or production change | A separate **deployment** authorization; this task never deploys |
| Part A/B interplay with Step 7.5 | This plan makes no statement about Step 7.5. If the owner's Step 7.5 process restricts when database-backed suites may run on this branch, that restriction applies |

Writing, changing or adding test files is also a change that needs authorization; the new tests proposed in §A.4 are proposals.

## Part A — Database-backed regression

### A.1 Why these suites

The PubChem routes verify the session JWT locally and never call Express, billing or the database. The risk this part guards
against is **cross-feature effect**: that the Phase 2 edits (a new page in the SEO registry, Navbar/Footer links, a `vitest.config.mts`
line, a new route family, README/docs links) disturbed something the database-free suites cannot see — session gating, the
chat/billing flow, the BFF's headers and CSP, or the docs-consistency tests.

### A.2 Commands (from `package.json` and CI)

| Step | Command | Needs |
| --- | --- | --- |
| Start a disposable test Postgres | `npm run test:db:up` (`docker compose -f docker-compose.test.yml up -d --wait`) | Docker |
| Prepare the guarded test database | `npm run test:db:prepare` (`node scripts/test/prepare-test-db.mjs`) | Database |
| Root `api` project (BFF routes against a real in-process Express and the test DB) | `npm run test:api` (`vitest run --project api`) | Database |
| Everything at the root (`unit` + `api`) | `npx vitest run` (CI runs it as `npx vitest run --coverage`) | Database |
| Express service suites (`unit`, `api`, `db` projects) | `npm test --prefix services/auth-billing-service` (`vitest run`); the DB project alone: `npm run test:db` | Database |
| Typecheck steps CI also runs | `npm run typecheck:tests` (root) and `npm run typecheck --prefix services/auth-billing-service` | none |
| Build and bundle budget (CI steps) | `npx next build`, `npm run perf:bundle-budget` | Network for fonts (**unverified**; CI has network) |
| Playwright E2E (starts its own Express on :4100, a guarded `moleculestudio_e2e_test` database and Next on :3100) | `npm run test:e2e`; compiled-middleware gating: `E2E_NEXT_MODE=production npm run test:e2e` | Docker/Postgres, Chromium |
| Stop and discard the test DB | `npm run test:db:down` | Docker |

### A.3 Suites that matter, by verification area

Names are the existing files; what to look at in the result is in the right-hand column.

| Area | Existing suites | What a pass shows |
| --- | --- | --- |
| Session cookie and authenticated routes | `tests/api/session-cookie.test.ts` (pins `PROTECTED_PREFIXES` to `/dashboard`, `/ai-lab`, `/profile`; unchanged by Phase 2 and expected to pass), `tests/api/client-ip-resolution.test.ts`, `tests/api/instrumentation.test.ts` | The proxy/gating is unaffected by the new page and routes |
| Authentication and authorization integration | `tests/api/gateway.test.ts`, `gateway.rate-limit*.test.ts`, `gateway.deletion.test.ts`, `gateway.export.test.ts`; service: `tests/api/auth.*.test.ts` (password, jwt-google, takeover-sessions, enumeration-timing), `users.*.test.ts`, `tests/db/account-deletion.test.ts` | Session, revocation and `token_version` behaviour of the existing routes is unchanged |
| Billing and credit isolation | service: `tests/api/billing.*.test.ts`, `ai-daily-caps.test.ts`, `delivery-attempt.test.ts`, `hold-expiry-race.test.ts`, `webhook.*.test.ts`; `tests/db/ledger.test.ts`, `capture-release-race.test.ts`, `concurrency.test.ts`, `reconciliation.test.ts` | No ledger, balance or hold behaviour changed |
| Chat/billing regression | `tests/api/chat.route.test.ts`, `chat.csrf.test.ts`, `chat.limits.test.ts`, `chat.billing-timeout.test.ts`, `chat.output-filter-billing.test.ts`, `chat.delivery-ack.test.ts`, `chat.settlement-*.test.ts` (after-logout, capability, lost-response, visibility) | The billing-critical route behaves exactly as before (its source was not modified) |
| Headers, CSP, config | `tests/api/csp.test.ts`, `check-config.test.ts`, `bff-body-limit.test.ts` | The new `/api/pubchem/*` routes and `/compounds` page did not disturb headers or config checks |
| Docs and SEO consistency | `tests/api/readme-docs.test.ts`, `seo-launch-docs.test.ts`, `seo-verify-live.test.ts`, `launch-content.test.ts`; E2E `seo.spec.mts`, `gating.spec.mts`, `security-headers.spec.mts` | See the expected-failure note below |
| PostgreSQL-dependent behaviour | `services/auth-billing-service/tests/db/*` (migrations, immutability, function hardening) and the service's `tests/api/app-role.test.ts` | Database layer untouched (no migration was added) |
| End to end | `tests/e2e/gating.spec.mts`, `guest.spec.mts`, `paid-journey.spec.mts`, `security-headers.spec.mts`, `scene-assets.spec.mts`, `production-config.spec.mts` | Existing journeys still work with the new page and links present |

**Known item to check first (found by reading, not yet run).** `tests/api/readme-docs.test.ts` asserts that *every* `docs/**/*.md`
file is linked from the README (a Markdown link whose target begins with `docs/`). The Phase 2 docs were added without such links, and the README rows that satisfy
the test were added when this plan was written; confirm that test passes. Also confirm the `docs/` files added since are all
linked if more are created.

### A.4 New tests proposed (not written; need authorization to write and run)

1. **PubChem routes × a real session:** log in through the real Express service in the existing in-process harness
   (`tests/support/express-server.ts`, `tests/support/bff.ts`), then call the three routes with that real token and the existing
   network-guard stubbing PubChem; expect `200`, and `401` without it.
2. **Billing isolation against database state:** run all three routes (successes and failures) and assert, with read-only queries
   on the *test* database, that `credit_ledger_transactions`, `user_balances` and `ai_credit_holds` are unchanged.
3. **Logout characterisation:** after Express logout (the token's `jti` revoked), `/api/pubchem/*` currently still answers `200`
   while `/api/chat` answers `401`. This test would **document** the accepted limitation (see §C); it is not a request to change
   it, and it must be changed or removed if the owner later decides to add a revocation check.

### A.5 Pass/fail

- **Pass:** every suite in §A.3 passes, or each failure is explained and classified (introduced by PubChem / pre-existing / environment / blocked) with evidence, and none is introduced by PubChem and unexplained.
- **Fail:** any unexplained failure; any suite skipped without a stated reason; the database used was not a disposable test database; or the results cannot be tied to the working-tree state tested.
- **Record:** exact commands, Node version (the repository requires `>=24 <25`; the verified version is 24.22.2), commit/working-tree state, counts, and a failure classification table.

## Part B — Real Upstash verification (staging or an approved production-like environment)

Use an Upstash database dedicated to this verification where possible. **Never print or record variable values** (read presence from
the platform's own console). Keys the feature creates are named in
[DECISION_UPSTASH_DISCLOSURE.md](DECISION_UPSTASH_DISCLOSURE.md).

| # | Check | How | Pass |
| --- | --- | --- | --- |
| B1 | `NODE_ENV=production` on the web server | Platform settings; behaviour: a missing variable gives `503`, not a silent fallback | Confirmed in the deployment |
| B2 | Both `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` present (names only) | Platform settings. Nothing in the repository checks them at startup or in `npm run check:config` | Both present and non-empty |
| B3 | HTTPS reachability from the web server to Upstash and PubChem | Via the app's own routes; any egress allow-list includes `pubchem.ncbi.nlm.nih.gov` and the Upstash REST host | Authenticated requests succeed |
| B4 | Authenticated lookups succeed | Search, details, image for an approved test account (needs live PubChem authorization; keep to a few requests) | `200` with provenance; image `image/png` |
| B5 | Per-user limits | 30 lookups in 60 s then `429 RATE_LIMITED` with `Retry-After`; image bucket 120/60 s; a second user unaffected; if more than one instance runs, the limit holds **across** instances | Thresholds exactly as documented in [API.md](API.md) |
| B6 | Shared request budget under concurrency | Concurrent clients above 4 requests/s of *uncached* lookups. There is no per-call upstream counter in the code, so assert behaviour: excess requests get `503 UPSTREAM_BUSY` with `Retry-After` rather than reaching PubChem, and a cached repeat uses no budget | Burst is throttled, PubChem not hammered; document how the upstream rate was observed |
| B7 | Cache hit / miss | First lookup `cached:false`; identical repeat `cached:true` with the **same** `retrievedAt` | As stated |
| B8 | Cache expiry | Do not wait 24 h / 7 days: read the TTL of a test key in Upstash's console and confirm ≤ 86,400 s (search) or ≤ 604,800 s (details, images) | TTL present and within bounds |
| B9 | Fail closed when Upstash is unavailable | In staging only, make Upstash unreachable or invalid (reversible), then call all three routes | `503 SERVICE_UNAVAILABLE`, PubChem not contacted, one log line; restore afterwards |
| B10 | No process-local fallback in production | With `NODE_ENV=production` and the variables removed, the routes still refuse (never `200`). Also confirm the deployment is not running with `NODE_ENV` other than `production` | Refused; correct `NODE_ENV` |
| B11 | Monitoring and cost | Measure Upstash commands per lookup on staging (one per limiter check, budget check, and cache get/set; **not yet measured**), set usage alerts, and alert on the log lines `[pubchem] UPSTASH_REDIS_REST_URL …`, `[api/pubchem] No shared PubChem request budget …` and `PubChem lookup failed` | Command usage known and alerted |
| B12 | Session lifetime | Record the deployed `JWT_EXPIRES_IN` (code default 7 days) from the owner's settings, for the revocation consideration in §C | Recorded |

## Part C — Release consideration: JWT revocation (documented, not an implementation requirement)

Verified from source: the PubChem routes check the JWT's signature, issuer, audience, expiry and claims, and do **not** check logout
revocation or `token_version` (only the Express `requireAuth` does, against the database). A copied, unexpired token stays usable
for these free, rate-limited lookups after logout until it expires. The release decision must record one of: **accept** the
limitation as documented; **shorten** the session lifetime; or **commission** a separate, narrowly scoped change (for example a
short-lived cached revocation check through the existing Express mechanism). This plan does not choose, and does not require any
change.

## Part D — Release approval criteria

This task is **not complete**, and no release may be approved on its basis, until all of the following hold:

1. Part A has been run with explicit authorization and meets §A.5.
2. Part B has been completed in an approved environment and every row passes, or a failure is recorded with an owner decision.
3. Outstanding owner decisions that affect release are resolved and recorded: the privacy disclosure
   ([DECISION_PRIVACY_DISCLOSURE.md](DECISION_PRIVACY_DISCLOSURE.md)), the Upstash disclosure
   ([DECISION_UPSTASH_DISCLOSURE.md](DECISION_UPSTASH_DISCLOSURE.md)), whether `/compounds` should be added to `PROTECTED_PREFIXES`
   (which would also change `tests/api/session-cookie.test.ts` and the E2E gating lists), whether a desktop navigation entry is wanted,
   and the Part C choice.
4. No unexplained regression remains.
5. A **separate owner release decision** is recorded.

| Sign-off | Who | Date | Result |
| --- | --- | --- | --- |
| Part A executed and passed | *not executed* | — | — |
| Part B executed and passed | *not executed* | — | — |
| Owner decisions in D.3 | *not decided* | — | — |
| Release decision | *not decided* | — | — |

The output of the future task is a results report with the evidence above. It does not itself approve a release.
