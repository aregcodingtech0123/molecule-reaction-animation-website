# PubChem integration — status register and index

**Last updated:** 2026-11-28. This page is the one place that states where every part of the PubChem integration stands.
Each line is a status, not a decision: nothing marked *pending* has been approved by anyone, and a recommendation written in
any of these documents is not an approval.

## Status register

| Item | Status | Record |
| --- | --- | --- |
| PubChem Phase 1 — data layer (`src/lib/pubchem/`) | **Completed with documented limitations** | [PHASE2_CLOSURE.md §3](PHASE2_CLOSURE.md#3-phase-1-state-carried-into-phase-2) |
| PubChem Phase 2 — authenticated routes, cache, per-user limits, `/compounds` page | `TECHNICALLY CLOSED` (production-readiness requirements still outstanding, see below) | [PHASE2_CLOSURE.md](PHASE2_CLOSURE.md) |
| PubChem production release | `NOT APPROVED` (`PENDING SEPARATE RELEASE APPROVAL`) | [PRODUCTION_READINESS_TASK.md](PRODUCTION_READINESS_TASK.md) |
| Production readiness (database-backed regression and real Upstash verification) | `PLANNED — NOT EXECUTED` | [PRODUCTION_READINESS_TASK.md](PRODUCTION_READINESS_TASK.md) |
| Privacy disclosure of the server-side compound search | `PENDING OWNER/LEGAL DECISION` | [DECISION_PRIVACY_DISCLOSURE.md](DECISION_PRIVACY_DISCLOSURE.md) |
| Upstash disclosure | `PENDING OWNER DECISION` | [DECISION_UPSTASH_DISCLOSURE.md](DECISION_UPSTASH_DISCLOSURE.md) |
| PubChem × Gemini integration (Phase 3) | `DESIGN APPROVED — CHAT INTEGRATION IMPLEMENTED (DATABASE-FREE), NOT RELEASED` | [PHASE3_GEMINI_DESIGN.md](PHASE3_GEMINI_DESIGN.md) |
| Phase 3 owner decisions D1–D9 | `OWNER DECISIONS COMPLETE` (design approvals only) | [PHASE3_GEMINI_DESIGN.md — resolution](PHASE3_GEMINI_DESIGN.md#owner-decision-resolution-d1d9) |
| Phase 3 technical decisions T1 (SMILES mapping), T3 (`getCompound` / cache) and degraded-synonym behaviour | Resolved — design approvals only (2026-11-28) | [PHASE3_GEMINI_DESIGN.md — T1/T3 resolution](PHASE3_GEMINI_DESIGN.md#technical-decision-resolution-t1-t3-degraded-synonym-behavior) |
| Phase 3 technical decision T2 (compound-context serialization, T2-A to T2-G) | `OWNER APPROVED — DESIGN ONLY` (2026-11-28). The items T2 leaves open remain open | [PHASE3_GEMINI_DESIGN.md — T2 decisions](PHASE3_GEMINI_DESIGN.md#technical-decision-resolution-t2--compound-context-serialization) |
| Phase 3 technical decision T4 (error contract of a context request, T4-A to T4-J) | `OWNER APPROVED — DESIGN ONLY` (2026-11-28); T4-H resolved with Option A (upstream retry duration, else 10 s fallback only for 503 busy/throttle and 503 budget-exhausted; never for 502, 504, 503 limiter/dependency-unavailable or the D5 429). Documentation updated; implementation not authorized; no response behaviour implemented | [PHASE3_GEMINI_DESIGN.md — T4 decisions](PHASE3_GEMINI_DESIGN.md#t4--approved-error-contract-decisions) |
| Phase 3 chat integration (placement, character safety, framing, 8,000-character cap, preamble, `pubchemContext` metadata, T6 policy, both UI entry points) | `IMPLEMENTED (DATABASE-FREE), UNIT-TESTED, NOT RELEASED` (2026-11-28, branch `feat/pubchem-phase3-chat-integration`, uncommitted). Server: `src/lib/pubchem/chat-context.ts` called from `/api/chat/route.ts`, all PubChem work before credit reservation; builder, detector and composition modules in `src/lib/pubchem/`. Client: `pubchemContext` selector and metadata types, `useAiChat`, `PubChemContextBar` in the shared chat panel, the compound-page link, twelve locales (eleven machine-translated, pending review). **Not verified:** the database-backed chat suites were not run; no live Gemini or PubChem check; no production build or browser check. D9 (privacy/legal review) is pending and production release is not approved | [PHASE3_GEMINI_DESIGN.md — T5 and T2 residual](PHASE3_GEMINI_DESIGN.md#t5-and-t2-residual--owner-decisions-on-placement-character-safety-framing-and-size) |
| Phase 3 framing-failure response (`INTERNAL_ERROR`, 500, before reservation, within the T4-F contract) and `_fieldStatus` array ordering (T2-C order) | `OWNER APPROVED — DESIGN ONLY` (2026-11-28); not implemented | [same section](PHASE3_GEMINI_DESIGN.md#t5-and-t2-residual--owner-decisions-on-placement-character-safety-framing-and-size) |
| Phase 3 technical decisions T6–T9 | T6 resolved and implemented, T7 implemented, T8 done (D8 assessment), T9 residual risks documented (2026-11-28) | [PHASE3_GEMINI_DESIGN.md §12](PHASE3_GEMINI_DESIGN.md#12-owner-decisions-and-remaining-open-technical-decisions) |
| Phase 3 implementation | The chat integration was authorized separately on 2026-11-28 (D8 assessment: PASS with conditions) and is implemented on its own branch; everything else, and any release, still needs separate explicit authorization. Conditions: run the database-backed chat suites, a live non-production Gemini check, native review of the translations, and land the branch apart from the Step 7.5 changes (D-01) | [PHASE3_GEMINI_DESIGN.md §11](PHASE3_GEMINI_DESIGN.md#11-prerequisites) |
| Phase 3 privacy/legal review (D9: PubChem context sent to Google/Gemini) | `PENDING` | [PHASE3_GEMINI_DESIGN.md — D9](PHASE3_GEMINI_DESIGN.md#d9--privacy-review-of-pubchem-context-sent-to-googlegemini--approved-option-c-ownerlegal-review-required) |
| PubChem 3D retrieval and migration of the browser-side SMILES→3D flow | Deferred (not designed, not started) | [PHASE2_CLOSURE.md §6](PHASE2_CLOSURE.md#6-explicitly-not-part-of-the-closure) |
| Step 7.5 (billing / webhook work) | Unchanged by any PubChem work; tracked independently of this register | `docs/ops/BEHAVIOUR_CHANGES.md` and the Phase 2C material under `docs/ops/` and `database/staged/` |

## Documents

| Document | What it is | Status |
| --- | --- | --- |
| [API.md](API.md) | Contracts, error table, cache and rate-limit behaviour of the three `/api/pubchem/*` routes | Reference |
| [PHASE2_CLOSURE.md](PHASE2_CLOSURE.md) | Canonical technical closure record of Phase 2 with its evidence | `TECHNICALLY CLOSED` |
| [DECISION_PRIVACY_DISCLOSURE.md](DECISION_PRIVACY_DISCLOSURE.md) | Verified data flow of the new search and the privacy-page questions it raises | `PENDING OWNER/LEGAL DECISION` |
| [DECISION_UPSTASH_DISCLOSURE.md](DECISION_UPSTASH_DISCLOSURE.md) | What Upstash holds for PubChem and the disclosure questions it raises | `PENDING OWNER DECISION` |
| [PRODUCTION_READINESS_TASK.md](PRODUCTION_READINESS_TASK.md) | Specification of the separate task that must pass before a release decision | `PLANNED — NOT EXECUTED` |
| [PHASE3_GEMINI_DESIGN.md](PHASE3_GEMINI_DESIGN.md) | Design of giving Gemini verified PubChem context, the owner's recorded decisions, the chat integration as implemented, and the T9 residual risks | `DESIGN APPROVED — CHAT INTEGRATION IMPLEMENTED (DATABASE-FREE), NOT RELEASED` |

The two decision records are deliberately separate: approving one does not approve the other.

## Statuses used in these documents

`TECHNICALLY CLOSED` · `PENDING OWNER/LEGAL DECISION` · `PENDING OWNER DECISION` · `PLANNED — NOT EXECUTED` ·
`DESIGN APPROVED — IMPLEMENTATION NOT AUTHORIZED` (earlier state) · `DESIGN APPROVED — CHAT INTEGRATION IMPLEMENTED (DATABASE-FREE), NOT RELEASED` · `OWNER DECISIONS COMPLETE` · `NOT AUTHORIZED` · `NOT APPROVED` ·
`PENDING` · `PENDING SEPARATE RELEASE APPROVAL` · `OWNER DECISIONS RECORDED — DESIGN ONLY`
An owner-approved design decision (`OWNER DECISIONS COMPLETE`, `DESIGN APPROVED`) is never an implementation authorization or a
release approval; each of those needs its own explicit authorization.
