# Decision record — Upstash disclosure

**Status: `PENDING OWNER DECISION`** · **Date:** 2026-11-27 · **Decision owner:** the project owner · **Related, separate
record:** [DECISION_PRIVACY_DISCLOSURE.md](DECISION_PRIVACY_DISCLOSURE.md)

**Scope.** Whether Upstash (the hosted Redis the application already uses for rate limiting) should be named in the privacy
material, and how its roles should be described, now that the PubChem feature also keeps cache entries and a shared request budget
there. This record states what the code does. **It does not decide the disclosure, does not edit the privacy page, and does not
assert any retention, deletion or compliance position.** It is kept apart from the privacy record on purpose: that one concerns
the flow to PubChem; this one concerns a processor that holds counters and cached results.

**Authorization boundary.** No privacy-page, trust-document, configuration or Upstash change, and no contact with Upstash, is
authorised by this record. The production configuration has **not** been verified.

## 1. Verified technical roles (source inspection, 2026-11-27)

All of them use the same two variables, `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`, read only by the web server
(never a `NEXT_PUBLIC_*` variable), and only when **both** are non-empty.

| Role | Where | What is stored | Key | User id in the key? | Lifetime |
| --- | --- | --- | --- | --- | --- |
| **PubChem request budget** (all users together; PubChem asks for at most 5 requests/second, we allow 4) | `src/lib/pubchem/request-budget.ts` | Rate-limit counters for one shared identifier | prefix `ratelimit:pubchem`, identifier `pubchem:global`, sliding window 4 per 1 s | **No** | Counter window (managed by the `@upstash/ratelimit` library; its exact expiry was not verified here) |
| **Per-user lookup limit** (search + details) | `src/lib/rateLimit/pubchemLimiter.ts` | Rate-limit counters per user | prefix `ratelimit:pubchem-lookup`, identifier = the user's id from the verified session, 30 per 60 s | **Yes** | Counter window, as above |
| **Per-user image limit** | same | Rate-limit counters per user | prefix `ratelimit:pubchem-image`, identifier = user id, 120 per 60 s | **Yes** | Counter window, as above |
| **Search cache** | `src/lib/pubchem/cache.ts`, `service.ts` | The normalised successful search result: the **searched name** (as `query`), up to 10 matches (CID, title, formula, molecular weight, IUPAC name), counts, provenance | `pubchem:v1:search:<SHA-256 of the normalised name>` | **No** | **24 hours** (explicit `EX`) |
| **Compound-detail cache** | same | The normalised successful detail: CID, the returned properties, up to 20 synonyms, provenance | `pubchem:v1:compound:<SHA-256 of the CID>` | **No** | **7 days** (explicit `EX`) |
| **Image cache** | same | The 2D PNG as base64 plus provenance, only if ≤ 256 KiB | `pubchem:v1:image:<SHA-256 of the CID>` | **No** | **7 days** (explicit `EX`) |

Facts behind the table:

- **Cache entries are shared and contain no user identifier.** The cache layer is never given one (`service.ts` and `cache.ts`
  contain no user, session or account reference). A cache key is a hash of the normalised name or CID, never raw text.
- **The search cache stores what people searched for**, in the value (`query`), not in the key. Only **successful** results are
  stored: a name that matched nothing, an error or a malformed answer is never cached.
- **Per-user limiter keys do contain the user id** (the account identifier from the session token) — these are the only
  user-linked items added by this feature. They hold counters, not search text.
- **The chat limiter is pre-existing** (`src/lib/rateLimit/chatLimiter.ts`, prefix `ratelimit:chat`) and also keys by the user id
  when Upstash is configured. So Upstash holding user ids predates PubChem; PubChem adds the shared budget, two more
  user-keyed limiters and the shared cache.
- **No Upstash analytics** are enabled in the code (the library option is not set).
- **Nothing in this feature writes to a database table**, so account export and deletion, which are database-based, do not cover
  Upstash data; see the questions below.

## 2. Verified failure behaviour (as implemented and unit-tested; not verified in a deployment)

- **Request budget and per-user limiters fail closed in production** when either variable is missing, when Upstash errors, and when
  Upstash's own timeout pass-through occurs: the routes answer `503 SERVICE_UNAVAILABLE`. Upstash configured but unreachable has
  the same effect.
- **Cache degrades to misses:** a read or write failure is swallowed and the lookup goes to PubChem (subject to the budget). In
  production without Upstash the cache is disabled.
- **No process-local fallback is intended in production** for any of the three. Per-process in-memory versions exist for
  development and tests only, selected when `NODE_ENV` is not `production`.
- **Not verified:** that production has `NODE_ENV=production` and both variables, that Upstash is reachable from the deployment,
  the Upstash region, plan, or data-retention settings, and the library's own key-expiry behaviour. None of it was inspected;
  no secret or value was read.

## 3. What the existing disclosure material says today

Upstash is **not named** in `src/app/privacy/page.tsx`, the terms or about pages, or `docs/seo/` (checked 2026-11-27). The page's
"Who receives your data" list names Google, Lemon Squeezy, Resend and PubChem. The deployment documents already say Upstash is
optional and used for distributed limiting (`docs/ops/LAUNCH_CHECKLIST.md`, `docs/ops/PRODUCTION_RUNBOOK.md`, `README.md`).

## 4. Questions for the owner

1. **Should Upstash be named** in the privacy material at all, given it was already an (undisclosed) holder of user-keyed
   counters before this feature, and now also of cached public-chemistry results and the searched names?
2. **How should its roles be described accurately** — rate limiting (user-keyed counters), a shared request budget (no user), and
   a cache of public chemical results that includes the searched text for up to 24 hours? The wording and its level of detail are
   the owner's and counsel's to choose.
3. **Is the current data inventory sufficient** (`docs/seo/TRUST_PAGES.md`, `PRIVACY_FOLLOWUPS.md`), which lists no Upstash row?
4. **Do retention and deletion documentation need changes?** Upstash entries are not covered by account export or deletion
   (`docs/seo/ACCOUNT_DELETION_*`, which are database-based). The user-keyed counters expire with their window and the cache by
   TTL; whether that suffices, and whether anything should be done on account deletion, is an owner/legal question. **No retention
   period is proposed here.**
5. **Operations:** whether the Upstash account's region, plan and retention settings should be recorded in the deployment
   documents (to be filled from the owner's own console, not from the code).

## 5. Decision to be recorded by the owner

| Question | Owner decision | Date |
| --- | --- | --- |
| Name Upstash in the privacy material? | *not decided* | — |
| Approved description of its roles | *not decided* | — |
| Data inventory and retention/deletion documentation changes | *not decided* | — |

Do not mark this record approved on the strength of a recommendation anywhere in the repository.
