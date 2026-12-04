# H3 scope revision — Stage 4 waiver, v1-only detector scope, and Stage 7–8 closure plan

**`H3 ENGINEERING WORKSTREAM: CLOSED WITH EXPLICIT EXCEPTIONS — FINAL H3 TECHNICAL ACCEPTANCE: ACCEPTED WITH EXPLICIT EXCEPTIONS (RETAINED V1 IMPLEMENTATION; EXACT EXPRESSIONS NOT SEPARATELY OWNER-APPROVED) — RR-1 TO RR-8: OPEN / NOT ACCEPTED — DP-9: NOT ACCEPTED — STAGE 4: WAIVED / NOT EXECUTED — STAGE 7: CLOSED WITH EXPLICIT EXCEPTIONS — D9: PENDING — PRODUCTION RELEASE BLOCKER — PRODUCTION RELEASE: NOT APPROVED`** (current status as of 2026-12-01, section 11.13; the earlier banner, "Stage 8 limited acceptance review in progress", is a dated snapshot of Step 8.7A kept in section 11.12)

**Date recorded:** 2026-11-30 · **Kind:** documentation and planning record only · **Production code, tests and configuration changed by this record:** none

**Purpose.** This record writes down the owner's scope revision of the H3 workstream (instruction-like text detection for PubChem values that enter
the Gemini context), reconciles the earlier H3 documents with it, and defines what Stage 7 must verify and what Stage 8 must show before H3 can be
accepted. It does **not** implement anything, run anything, collect any data, accept any risk, or authorize a commit or a push.

## 0. How to read this record

Five different things are kept apart throughout. A document saying one of them does not mean the next one happened.

| Step | Meaning | Example in this record |
| --- | --- | --- |
| a decision documented | the owner decided, and the record says so | the Stage 4 waiver (section 1) |
| a task implemented | code or documents changed to carry it out | nothing in code; documents only |
| a verification executed | a check was actually run, with its output kept | Stage 7a (Tranche A subset) only |
| a verification passed | the executed check met its criterion | Stage 7a items in section 7 |
| final acceptance | the owner accepts the result | **not given** |

Labels used: `WAIVED / NOT EXECUTED`, `NOT PURSUED`, `RETAINED`, `SUPERSEDED`, `OWNER DECISION REQUIRED`, `NOT VERIFIED`, `BLOCKED`, `PASS`, `FAIL`.
`PASS` or `FAIL` in section 7 is a **criterion**, not a result, unless the row says it was executed.

**Local paths.** Absolute paths in this record (`D:\...` and the `C:\...\scratchpad\...` session folder) are references to the owner's local machine, not portable repository resources. The Stage 7 evidence location `D:\Kendi Projelerim\molecule-h3-evidence\stage7\` is the owner-confirmed local evidence location: it is outside the repository, it is not a repository path and not an independent backup (it is on the same machine and drive as the repository), and other clones or machines should not be expected to contain it. Its manifest and hashes are historical records. No public or repository-relative evidence location exists.

## 1. Owner decision incorporated (2026-11-30)

The owner approved this revised H3 direction. It is recorded here in the owner's own terms, without addition.

1. **Stage 4 — `WAIVED / NOT EXECUTED`.** The PubChem corpus measurement is skipped entirely. It is **not** completed, passed, measured or evidenced.
   No 5,000-record collection or measurement is performed under this H3 scope. No PubChem API access, retrieval, sampling or corpus execution is
   authorized by this decision. The Stage 4 measurement plan stays in the repository as historical planning documentation.
2. **Stage 6 — no new detector patterns.** No new detector patterns are developed or introduced under H3. The existing instruction detector **v1 is the
   final detector scope** of this workstream. OVR-a and ROLE-a are not implemented or promoted. No new regex, Unicode filtering, tag-character
   filtering or other detector behaviour change is authorized. The Stage 4 waiver is **not** evidence that v1 has measured effectiveness or a
   quantified false-positive or false-negative rate.
3. **Stage 7 — revised full verification.** Stage 7 is completed against the reduced scope. It verifies the retained deliverables and the approved v1
   behaviour. It requires neither Stage 4 corpus evidence nor Stage 6 candidate patterns. Missing, stale, incomplete or non-reproducible evidence must
   be identified. Stage 7a results may be reused only after their relevance to the revised scope and the current repository state is checked.
4. **Stage 8 — final acceptance and release boundary.** Final acceptance criteria and a closure checklist are prepared. Stage 8 is not complete merely
   because the plan is written. **Commit and push are separately gated and need explicit owner authorization.**

## 2. What this decision is not

- It is **not** permission to run the corpus measurement or to touch production code.
- It is **not** a residual-risk acceptance. DP-9 stays `NOT ACCEPTED` (section 6).
- It is **not** evidence that the detector works. No recall, precision, false-positive rate, false-negative rate or prevalence was measured, and none can be
  claimed from this H3 work.
- It does **not** finally approve the v1 expressions (section 6.3, decision SR-2). The owner confirmed on 2026-11-30 that the exact expressions are not separately approved.
- It is **not** an approval of a commit, a push, a merge or any release. The production-release prohibition recorded elsewhere (the privacy review D9
  and the Phase 2 and Phase 3 release gates) is unchanged and outside H3.

## 3. Revised H3 stage inventory

| Stage | Scope | Status after the revision |
| --- | --- | --- |
| 1 | Finalize Tranche A scope | DONE (unchanged) |
| 2 | Resolve DP-1 to DP-10 | DONE as a decision-direction record; parts are superseded, waived or retained (section 4) |
| 3 | Node Unicode/ICU evidence | DONE as a local observation (Unicode 17.0, ICU 78.3 on Node.js 24.22.2). The comparison with an authoritative Unicode source was never done and is not required for H3 |
| 4 | PubChem corpus measurement | **`WAIVED / NOT EXECUTED`**. No corpus was collected or measured. This is not a pass and produces no evidence |
| 5 | Tranche A implementation | reported complete; **uncommitted** when this record was first written (2026-11-30); its source and tests are committed in `e84dc0c`, and the documentation in `baed956` and `d57546a`, all pushed (section 11.13); Stage 7 verification is recorded in sections 10 and 11 |
| 6 | Tranche B detector changes | **`NOT PURSUED`**: no new patterns; v1 is the final H3 detector scope. Nothing is implemented |
| 7 | Tests, typecheck, lint, security verification | Stage 7a (Tranche A subset) was run; a limited, database-free part was re-run fresh on 2026-11-30 (section 10); V7-10, V7-13 and V7-16 are not executed and the automated V7-15 check failed, so Stage 7 is **`CLOSED WITH EXPLICIT EXCEPTIONS`** (owner decisions SR-4 and the V7-15 exception, section 11) and is not fully verified. Its revised scope is section 7 |
| 8 | Final acceptance, commit, push | **`FINAL H3 TECHNICAL ACCEPTANCE: ACCEPTED WITH EXPLICIT EXCEPTIONS (RETAINED V1 IMPLEMENTATION); PRODUCTION RELEASE: NOT APPROVED`** (section 11.13). The commits and pushes were separately authorized and are recorded in sections 11.12 and 11.13; the status of Step 8.7A (`LIMITED ACCEPTANCE REVIEW IN PROGRESS — FINAL ACCEPTANCE NOT GRANTED; COMMIT 2 CREATED; COMMIT 1 PENDING; PUSH NOT PERFORMED; FETCH NOT AUTHORIZED (AS OF STEP 8.7A)`) is a dated snapshot. Criteria are section 8 |

## 4. Effect on the earlier decisions

The historical text of every decision is kept. The classification below is the effect of the 2026-11-30 revision only.

| Decision | Historical content | Effect of the revision |
| --- | --- | --- |
| DP-1 | v1 is the baseline; OVR-a and ROLE-a may be evaluated after corpus evidence | baseline part `RETAINED`; candidate evaluation `SUPERSEDED`: OVR-a and ROLE-a are not evaluated, implemented or promoted in H3 |
| DP-2 | NFKC, `i` flag, order, first match | `RETAINED` (v1 behaviour, unchanged) |
| DP-3 | evaluate a static default-ignorable list (D2-a); authoritative comparison outstanding | `NOT PURSUED`: no list, no Unicode filtering; the comparison is not performed; the limitation stays open |
| DP-4 | fields with Unicode tag characters should be withheld (H3-15) | `NOT AUTHORIZED UNDER THE REVISED SCOPE`: tag-character filtering is not implemented in H3. The direction is kept as history and is not described as withdrawn. The limitation stays open |
| DP-5, DP-6, DP-7a | fixed order and first match; whole-field withholding and fail-closed; no match logging | `RETAINED` (they describe v1 as implemented) |
| DP-7b | a fixed reason-code approach to builder-failure logging may be considered | no logging change is authorized under the revised scope; it remains an unimplemented consideration. Dropping it was not stated by the owner |
| DP-8 | keep the 10,000-character cap; Unicode and ICU versions are local observations | `RETAINED` |
| DP-9 | no residual risk accepted | **unchanged: `NOT ACCEPTED`; RR-1 to RR-8 stay open and not accepted (SR-1 answered 2026-11-30)** (section 6) |
| DP-10 | 5,000-compound corpus measurement, two populations | `WAIVED / NOT EXECUTED` |
| H3-0 | the exact v1 expressions and matching semantics are "baseline, not finally approved" | **`OPEN` (OWNER DECISION REQUIRED)**: on 2026-11-30 the owner retained the v1 implementation as final scope but did **not** separately approve its exact expressions and matching semantics (section 6.3, SR-2) |
| D4-1 to D4-5, D4-A1 to D4-X1, A1 to A11, the 45-line owner sheet, the 30-day retention and research decisions of 2026-11-30 | Stage 4 plan design and decision package | `WAIVED / NOT EXECUTED`: historical and moot for H3. Reinstating Stage 4 would need a new owner decision and fresh authorizations. The read-only research authorized on 2026-11-30 is not continued |

## 5. What may and may not be claimed

| May be stated | May **not** be stated |
| --- | --- |
| detector v1 is implemented as a standalone module, is consumed by the context builder and the chat route, and its behaviour is pinned by unit tests | that v1 is effective, validated, measured or "tested on PubChem data" as a corpus measurement (the limited eight-compound observation clarified below is not one) |
| Stage 4 was waived by the owner and not executed | that Stage 4 passed, completed or produced results |
| known limitations are documented and remain open | that residual risks were eliminated, mitigated by this revision, or accepted |
| no rate was measured | any recall, precision, false-positive rate, false-negative rate or prevalence figure |
| Stage 7a passed for the Tranche A subset | that full Stage 7 passed |

**The eight-compound observation (clarified 2026-12-01).** The design document reports, in its "Real PubChem sample" passage (about lines 1216 to 1227, repeated at about 1410 to 1411 and 1461; these passages were unqualified in the text committed in `baed956` and were qualified in the design document on 2026-12-01, section 11.13), a limited observation involving eight named compounds (aspirin 2244, caffeine 2519, D-glucose 5793, ibuprofen 3672, cholesterol 5997, paclitaxel 36314, vancomycin 14969, ciclosporin 5284373), taken from one read-only PUG REST request of 2026-11-28 (12:29:16Z) and kept as the offline fixture `tests/fixtures/pubchem/phase3-sample.ts`. In that sample no string value triggered the instruction-like detector. How to read it:
- It is an observation of those eight records only. The fixture header says they were well-known compounds chosen to span sizes. It is not a representative or random sample, it is not a PubChem corpus measurement, and it is not Stage 4: Stage 4 stays `WAIVED / NOT EXECUTED` and no corpus measurement was performed.
- It does not establish a population-level false-positive rate, or any rate, and it does not demonstrate general detector effectiveness.
- "No false positive in this sample" is limited to that sample and must not be generalized to PubChem or to other records. The design document's own qualifier is that eight compounds are evidence for typical and large drug-like molecules only, not proof for all of PubChem.
- The passage does not state the detector version, the pattern set or the methodology beyond "through the real Phase 2 normalisation and the builder". This record does not infer them: they are unknown here.
- The number of independent runs, any sampling procedure beyond the eight chosen identifiers, and any statistical confidence are not stated in the source records. They are unknown, and none is claimed.
- The statement that no PubChem false-positive rate has been measured (design document, about lines 703 and 799) remains accurate. The observation does not contradict it.

## 6. DP-9 and the residual-risk assessment

### 6.1 The exact wording

> **DP-9 — Residual risk.** `NOT ACCEPTED`. *Direction:* no residual risk is accepted at this stage. Known limitations and unverified assumptions stay open
> risks. Technical direction approval is not security acceptance. *Outstanding:* acceptance needs a later, explicit owner decision **based on completed
> evidence and verification**. (`PHASE3_GEMINI_DESIGN.md`, "DP-9")

### 6.2 Is there a conflict?

There is **no direct contradiction**, but there is a **changed precondition**.
- Waiving Stage 4 removes a measurement. It does not accept any risk. DP-9 was written "at this stage" and requires a later, explicit decision, so the waiver
  neither satisfies nor overrides it.
- DP-9 asked for a decision based on "completed evidence and verification". The corpus evidence that DP-10 would have supplied no longer exists and will not be
  produced. A future acceptance can therefore rest only on the Stage 7 verification of v1 and on the documented limitations, and the owner must make that
  choice knowingly.

Three things must stay apart: **(1)** waiving corpus measurement, **(2)** accepting the detector's remaining technical risks, **(3)** claiming the detector is
effective. Only (1) was decided. (2) is open. (3) is not supportable.

### 6.3 Owner decisions SR-1 to SR-3: the questions and the owner's answers (2026-11-30)

**SR-1 — Residual-risk acceptance for H3 closure (DP-9 gate).** Question: *for closing H3 with detector v1 and without corpus measurement, does the owner accept
the residual risks RR-1 to RR-8 below, or not?* Either answer is allowed and either one closes the gate; it must be explicit.
- Recommended wording if the owner accepts: "On the basis of the Stage 7 verification of detector v1 and without any corpus measurement, I accept for the closure
  of H3 the documented residual risks RR-1 to RR-8. I understand that no recall, precision, false-positive or false-negative rate has been measured, that v1 is a
  heuristic and not complete prompt-injection protection, and that this acceptance does not cover the privacy review D9 or production release."
- Recommended wording if the owner does not accept: "I do not accept RR-1 to RR-8. H3 closes with detector v1 delivered and these risks recorded as **open and not
  accepted**; production release stays prohibited."
- Impact: Stage 8 final acceptance cannot be recorded until this answer exists.

**Owner answer to SR-1, 2026-11-30 — risks NOT accepted.** **RR-1 through RR-8 remain `OPEN` and `NOT ACCEPTED`. DP-9 remains `NOT ACCEPTED`.** The owner has not accepted
the remaining detector risks. Skipping Stage 4 is a waiver of corpus measurement only; it is not risk acceptance. Stage 7 verification may establish that the retained v1
implementation and its documented behaviour pass the specified checks, and it must **not** be represented as empirical detector-effectiveness validation. No measured
recall, precision, false-positive rate, false-negative rate or corpus prevalence result may be claimed. Stage 8 must distinguish technical completion from risk
acceptance: technical closure does not imply that RR-1 to RR-8 were resolved or accepted. The recommended "accept" wording above was **not** adopted, and the risk
descriptions in section 6.4 are unchanged.

**SR-2 — Does retaining v1 as the final H3 detector scope finally approve its exact expressions, flags, normalisation and matching semantics (closing H3-0)?**
The H3-0 record says they are "baseline, not finally approved". Recommended answer: "Yes: v1 as implemented (`INSTRUCTION_DETECTION_VERSION = 1`) is approved as the
final H3 detector, as a heuristic with the documented limits." If the owner does not say so, H3-0 stays open and Stage 8 cannot show "approved v1 behaviour".

**Owner answer to SR-2, 2026-11-30 — partly approved; H3-0 stays OPEN.** The owner approves **retaining the existing instruction detector v1 as the final detector
implementation scope for H3**: no new patterns, regex changes, Unicode filtering, tag-character filtering or detector behaviour changes, and OVR-a and ROLE-a stay
unimplemented and unpromoted. The owner does **not** approve the exact regex expressions and their matching semantics as a separate final owner decision. The
recommended "yes" above was therefore **not** adopted. Retaining the implementation and approving every expression's exact text and semantics are kept distinct.
**H3-0 is not closed: `OPEN / OWNER DECISION REQUIRED`.** Whether exact-expression approval is a prerequisite for Stage 8 preparation, Stage 8 execution, a merge or a release is itself an owner decision that is still open. Stage 8 may describe the "retained v1 implementation",
and may not describe "finally approved expressions" unless the owner later decides so. `src/lib/pubchem/instruction-detection.ts` and the detector tests are not changed. *(Historical answer of 2026-11-30. The current decision, recorded on 2026-12-01, is in section 11.13: technical acceptance of the retained v1 implementation, with the exact expressions still not separately owner-approved.)*

**SR-3 — Stage 7 execution authorization.** Stage 7 needs commands this task was forbidden to run. The narrowest decision: authorize running the checks of section 7,
and say whether the database-backed chat suites and the production build are in or out (section 7, items V7-10 and V7-13). Without it, Stage 7 stays `NOT EXECUTED`. *(Historical: the question as asked on 2026-11-30, before the owner's SR-3 answer below.)*

**Owner answer to SR-3, 2026-11-30 — limited, database-free authorization only.** The owner authorizes these local verification items, subject to a safety preflight:
V7-01 (Tranche A integrity inspection); V7-02 to V7-08 (retained v1 behaviour and related unit verification); V7-09 (the database-free PubChem and root unit suites, only after
the exact commands are confirmed not to initialize or contact a database or any external service); V7-11 (TypeScript checks and lint; in this record the typecheck is V7-11
and the lint is V7-12); and V7-14, V7-15 and V7-17 (documentation, risk-wording and configuration-scope checks). **Not authorized:** V7-10 (database-backed chat tests),
V7-13 (production build), V7-16 (CI runtime variance), Stage 8 final acceptance, any commit, push, merge, rebase or branch operation, and any PubChem, Gemini, database,
Redis, Docker or external API access. *Status at the time of the SR-3 answer (historical; superseded by SR-4, section 11):* **V7-10 and V7-13 remain `BLOCKED / NOT AUTHORIZED`, and V7-16 remains `NOT VERIFIED`** unless authoritative CI evidence is found in the
repository without external access. Excluded items are not marked passed or waived. **Update 2026-11-30 (second authorization):** the owner later authorized V7-10 and V7-13 with restrictions and approved a lint disposition; the outcome is in section 10.7. The owner decision SR-4 (section 11) later recorded V7-10, V7-13 and V7-16 as owner-approved verification exceptions and supersedes the statuses in this paragraph.

### 6.4 The residual risks: RR-1 to RR-8 are `OPEN` and `NOT ACCEPTED` (SR-1, 2026-11-30)

| ID | Residual risk | Source |
| --- | --- | --- |
| RR-1 | **False negatives:** paraphrases, other languages, homoglyphs, letter-spacing, instructions split across fields, wording not yet seen | design doc "Known limits" |
| RR-2 | **False positives**, mainly in prose-like `title` or `iupacName` values; a match withholds the whole field | same |
| RR-3 | **Unicode gaps:** default-ignorable characters beyond the six removed, combining marks, and Unicode tag characters (U+E0000–U+E007F), which are neither withheld nor decoded; how Gemini treats tag characters is untested | same; DP-3, DP-4 |
| RR-4 | **Runtime variance:** NFKC and ICU data come from the Node.js runtime and are not pinned. The local Node.js 24.22.2 reports Unicode 17.0 and ICU 78.3; CI uses a floating `node-version: 24` that was not checked | DP-8 |
| RR-5 | **No measured effectiveness:** no corpus measurement; no recall, precision or prevalence; the v1 expressions are a heuristic baseline | this record |
| RR-6 | **Performance not benchmarked:** tests check correctness within a generous time limit only; NFKC can expand a code point up to 18 UTF-16 units, so the 10,000-character cap can reach about 180,000 normalised units | DP-8 |
| RR-7 | **One layer only:** PubChem text is third-party content; the detector cannot prevent prompt injection; the framing and preamble are untested against Gemini; the shared cache can serve data up to seven days old | `THREAT_MODEL.md` section 5.6 |
| RR-8 | **Verification gaps at closure:** whatever Stage 7 does not execute (for example the database-backed chat suites, the production build, a CI run); updated 2026-11-30 (section 10): V7-10 and V7-13 were `BLOCKED` at execution time (authorized with restrictions, preconditions unavailable; section 10.7) and V7-16 is `NOT VERIFIED`; since SR-4 (2026-11-30, section 11) all three are owner-approved verification exceptions, and V7-15's automated lexical check, which failed, has been an owner-approved exception since 2026-12-01 (section 11.10). None of these exceptions is a pass or a risk acceptance, and none resolves this risk, so RR-8 stays `OPEN / NOT ACCEPTED` | section 7, section 10 |

**Current context (2026-12-01, section 11.13):** the owner granted final technical acceptance of the retained v1 implementation while leaving RR-1 to RR-8 `OPEN / NOT ACCEPTED`. The risk descriptions, mitigations and limitations above are unchanged, no rate is established, and this acceptance is not DP-9 acceptance (DP-9 stays `NOT ACCEPTED`).

The privacy and legal review D9 and the production-release prohibition are separate Phase 3 matters. They are unchanged by this record. D9 privacy/legal review remains pending and is outside the scope of this H3 closure record. It remains a separate production-release blocker until that review and the applicable owner decisions are completed; this H3 documentation work does not complete or waive D9.

## 7. Revised Stage 7 verification matrix

**Rule for reusing Stage 7a.** The Stage 7a logs (2026-11-29, 17:27–17:29, Node.js 24.22.2) were kept only in a session scratchpad when this record was written, are not in the repository (a hash-verified copy with a SHA-256 manifest was made on 2026-12-01 under `D:\Kendi Projelerim\molecule-h3-evidence\stage7\stage7a\`, outside every worktree; the owner confirmed that location on 2026-12-01; it is not an independent backup), and are not tied
to file hashes. By file times, no source, test, package or configuration file changed after those runs. That makes them **supporting** evidence; full Stage 7
should rest on a fresh run recorded together with the SHA-256 of the files covered. Nothing below was executed by this record.

| ID | What is verified | Why it stays relevant | Required evidence | Existing evidence | Refresh | Criterion | Owner approval |
| --- | --- | --- | --- | --- | --- | --- | --- |
| V7-01 | Tranche A integrity: nine tracked files, detector unchanged | Tranche A is the retained deliverable | a read-only diff review: detector blob equal to HEAD; the two `src` files changed in comments only; four test files add tests only; no package or config change | detector diff empty and hash `96137d09…` unchanged in this session; `src`+`tests` +453/−4; "comment-only" was claimed at Tranche A time and is not re-derived here | yes | PASS iff the detector diff is empty and no code token changed in the two `src` files; otherwise FAIL | no |
| V7-02 | v1 patterns, flags, order and `INSTRUCTION_DETECTION_VERSION = 1` | v1 is the final detector scope | the four test files pass | 4 files, 353 tests passed (7a) | yes | all tests exit 0 | no |
| V7-03 | eight-field scan allowlist and field-status filtering | defines what reaches the detector | `gemini-context.test.ts` cases pass | included in the 353 (7a) | yes | all pass | no |
| V7-04 | NFKC and removal of the six invisible characters | the retained normalisation | `instruction-detection.test.ts` cases pass | included in the 353 (7a) | yes | all pass | no |
| V7-05 | ill-formed input is `rejected`, not normalised or matched | retained fail-closed behaviour | same files | included (7a) | yes | all pass | no |
| V7-06 | whole-field withholding, first match wins, classification precedence | retained behaviour (DP-5, DP-6) | same files | included (7a) | yes | all pass | no |
| V7-07 | fail-closed: a detector or builder failure gives a 500 before the credit reservation and before Gemini; all-withheld becomes ordinary chat | the security-relevant ordering | `chat-route.test.ts` and `chat-shared-infra.test.ts` cases pass | included (7a); these use mocks for the reservation | yes | all pass | no |
| V7-08 | no detector-match logging; no matched text, raw value or request id in responses or logs | DP-7a, privacy | the builder and route privacy tests pass | included (7a) | yes | all pass | no |
| V7-09 | no regression in the PubChem suite and the root unit suite | v1 is wired through the route | PubChem suite and root unit suite | 18 files / 941 tests; 65 files / 1,781 passed, 10 expected fail, 3 todo (7a) | yes | all exit 0 | no |
| V7-10 | **database-backed chat suites**: the real credit-reservation path | the security claim "before reservation" is only unit-tested with mocks | the `api` and database suites run against a database | **none**: never run (state when this matrix was written; at the limited run of 2026-11-30 it was `BLOCKED`) | yes (first run) | exit 0 | **yes**: needs a database and its own authorization, or a recorded exception under SR-1 (RR-8). **Current status: `WAIVED / NOT EXECUTED — OWNER-APPROVED EXCEPTION` (SR-4, section 11)** |
| V7-11 | typecheck: root and tests projects | type safety of the changed files | `tsc --noEmit` for both projects | 7a logs are empty (no diagnostics); exit codes were not stored | yes | exit 0, no diagnostics | no |
| V7-12 | lint over the project | rules apply to all files | full ESLint, with findings in the nine changed files listed | 7a ran ESLint on the changed files only | yes | zero findings in the changed files; unrelated findings are listed, not hidden | no |
| V7-13 | production build | the Next version differs from common knowledge (AGENTS.md); build was never run | `next build` after reading the relevant guide in `node_modules/next/dist/docs/` | **none** (state when written; at the limited run it was `BLOCKED`) | yes (first run) | exit 0 | **yes**: may need environment values, which this record does not touch; in or out per SR-3. **Current status: `WAIVED / NOT EXECUTED — OWNER-APPROVED EXCEPTION` (SR-4, section 11)** |
| V7-14 | documentation consistency: no document says Stage 4 is pending, required or passed; none says OVR-a or ROLE-a is approved for implementation; none implies measured effectiveness | the closure depends on accurate documents | the documentation audit of this record, repeated at Stage 8 | audit done in this task (section 9) | repeat | no contradiction found | no |
| V7-15 | residual-risk statements and the absence of corpus evidence are stated | prevents overclaiming | the same statements in the design doc, README, threat model and this record | present after this task | repeat | present and accurate. The automated lexical check printed `FAIL` (one flagged line); **current status: `AUTOMATED FAIL — OWNER-APPROVED EXCEPTION`** (section 11.10) | historical column: no; the exception was approved by the owner on 2026-12-01 |
| V7-16 | CI runtime variance (Unicode and ICU data of the floating Node.js 24) | RR-4 | a CI run, or an accepted limitation | **none** (state when written) | yes, or accept | PASS if checked; otherwise `NOT VERIFIED`, carried as RR-4 and RR-8 | **yes** (SR-1). **Current status: `NOT VERIFIED — OWNER-APPROVED EXCEPTION` (SR-4, section 11)** |
| V7-17 | no dependency, package or configuration change and no secret | scope control | read-only `git diff --numstat` over package and config files, and a diff review | none changed in this session | repeat | zero such changes | no |

**Current status (owner decision SR-4, section 11):** V7-10 and V7-13 are `WAIVED / NOT EXECUTED — OWNER-APPROVED EXCEPTION`; V7-16 is `NOT VERIFIED — OWNER-APPROVED EXCEPTION`. None is a pass. V7-15 is `AUTOMATED FAIL — OWNER-APPROVED EXCEPTION` (section 11.10): the automated result stays FAIL. The "Existing evidence" and "Owner approval" cells above describe the state when this matrix was written (historical). At the limited run of 2026-11-30 (section 10) V7-10 and V7-13 were `BLOCKED` and V7-16 was `NOT VERIFIED`.

**Do not weaken** a criterion to obtain a pass. A row that cannot be executed is reported `BLOCKED` or `NOT VERIFIED` and carried into the SR-1 decision.

## 8. Stage 8 acceptance checklist

Stage 8 is **not** complete when this plan exists, and its status is `FINAL H3 TECHNICAL ACCEPTANCE: ACCEPTED WITH EXPLICIT EXCEPTIONS (RETAINED V1 IMPLEMENTATION); PRODUCTION RELEASE: NOT APPROVED` (section 11.13). Each item needs its own evidence. The checklist below is the original ledger and is **not** marked all-passed: section 11.13 explains which items were updated on 2026-12-01 and why the others were left as they were.

### A. Technical acceptance
- [ ] this scope record is reviewed and confirmed by the owner (the wording above is the agent's drafting of the owner's decision)
- [ ] the Stage 4 waiver is recorded accurately in every H3 document (V7-14)
- [ ] the Stage 6 v1-only scope is recorded accurately; no document says a candidate is approved
- [x] every Stage 7 item of section 7 is `PASS`, or is an explicit, owner-recorded exception: Stage 7 verification was executed and closed with explicit exceptions on 2026-11-30 (V7-10, V7-13 and V7-16 are owner-approved exceptions under SR-4, V7-12's project-wide lint is an owner-approved exception, the other items are `PASS`; section 11). The automated V7-15 check had also failed on 2026-11-30, and its owner-approved exception was recorded afterwards, on 2026-12-01 (section 11.10); the criterion is therefore met through exceptions as of 2026-12-01. The exceptions stay listed in the final record
- [x] all blockers and exceptions are listed in the final record: consolidated in section 11.13 (2026-12-01)
- [ ] no unsupported effectiveness claim appears anywhere (section 5)

### B. Risk and owner acceptance
- [x] SR-1 is answered (2026-11-30): RR-1 to RR-8 stay open and **not accepted**, DP-9 stays `NOT ACCEPTED`. The final record must still show this and must separate technical completion from risk acceptance
- [x] SR-2 is answered (2026-11-30: v1 retained, exact expressions **not** separately approved) and **H3-0 is still `OPEN`**; this item is satisfied only if exact-expression approval is not a closure requirement, otherwise it needs a further owner decision. **Satisfied on 2026-12-01:** the owner's technical acceptance decision states that exact-expression approval is not a prerequisite for that acceptance (section 11.13). The four expressions and their detailed matching semantics remain not separately owner-approved
- [ ] the residual-risk list is accurate and updated with Stage 7's results (RR-8)
- [ ] no reviewer or owner approval is recorded that was not actually given

### C. Release readiness
- [ ] **expected changed files:** modified tracked, nine files (`docs/pubchem/PHASE3_GEMINI_DESIGN.md`, `docs/pubchem/README.md`, `docs/security/THREAT_MODEL.md`, `src/lib/pubchem/gemini-context.ts`, `src/lib/pubchem/gemini-request.ts`, `tests/unit/pubchem/chat-route.test.ts`, `chat-shared-infra.test.ts`, `gemini-context.test.ts`, `instruction-detection.test.ts`); untracked documents, three (`H3_STAGE4_CORPUS_MEASUREMENT_PLAN.md`, `H3_STAGE4_EXECUTION_READINESS.md`, this record). `src/lib/pubchem/instruction-detection.ts` must **not** be among them (this list is the state before Commit 2: the six source and test files are now committed, and the three modified and three untracked documents remain; section 11.12)
- [x] whether the three untracked documents enter the commit is decided by the owner at that time (recommended: yes, for traceability, with their waiver notices). **Owner decision of 2026-12-01 (section 11.10):** the two Stage 4 documents are approved for the future documentation commit scope (`OWNER APPROVED FOR FUTURE DOCUMENTATION COMMIT SCOPE — NOT STAGED`, a dated snapshot); **executed:** the three documents were committed together in `baed956` (section 11.13)
- [ ] baseline: branch `main`, HEAD `3f6fac3715bc1e20db592325eda2f268a8c20fb9`, in step with `origin/main`; if either moved, re-verify before anything else (HEAD moved on 2026-12-01 to Commit 2, `e84dc0cbd9902287c0ae896aced14f03ef0e6e3d`, whose parent is this baseline HEAD; the remote is not verified: section 11.12)
- [ ] a clean working tree apart from the expected files; nothing staged by anyone but the owner's explicit instruction; no unrelated file touched
- [ ] fresh Stage 7 evidence, with the SHA-256 of the covered files and the Node.js version, stored where the owner chooses (the 7a reports are not in the repository; a hash-verified copy of the Stage 7 and 7a evidence with a SHA-256 manifest exists since 2026-12-01 at `D:\Kendi Projelerim\molecule-h3-evidence\stage7\`, outside every worktree, and the owner confirmed that location on 2026-12-01; it is not an independent backup)
- [ ] a documentation and implementation diff review
- [ ] explicit owner release approval (for merging the H3 work; production release is a separate, still-prohibited matter)

### D. Git operations (not part of this task)
- commit, staging, branch choice (committing on `main` or on a feature branch) and push are **separate future operations**, each needing a new explicit owner authorization
- no commit message is drafted here, because no commit was authorized when this record was first written (2026-11-30); the current state is in section 11.12
- no force push, reset, clean, stash, rebase or merge is implied

## 9. Documentation consistency audit (2026-11-30)

| Area | Finding | Handling |
| --- | --- | --- |
| design doc stage inventory (rows 4, 6, 7, 8), "Known limits", H3-0 update, Stage 2 record | described Stage 4 as pending and candidates as to be evaluated | revised additively; the original decision text is kept; *Scope revision* lines added to DP-1, DP-3, DP-4, DP-7b, DP-9, DP-10 |
| `README.md` rows for H3, the Stage 4 plan and the readiness report | described Stage 4 as planned and evidence as outstanding | status and description revised; this record indexed |
| `THREAT_MODEL.md` section 5.6 | residual risks stated, no mention of the waiver | one sentence added |
| Stage 4 plan and readiness report | historical planning | **left unchanged apart from a status notice at the top** |
| test comments (`instruction-detection.test.ts:377,381,405`, `gemini-context.test.ts:707,709,716`) | say D2-a, H3-15 and DP-1 expressions are "open" | **not changed (code files).** They document v1 behaviour and stay true; "open" now means "not pursued under the revised scope" |
| Stage 7a reports | not stored in the repository | recorded as a gap (section 7 rule, section 8 C) |

No document was found that states Stage 4 passed or that a candidate pattern was implemented.

## 10. Stage 7 limited execution record (2026-11-30)

**`STAGE 7 PARTLY EXECUTED — LIMITED, DATABASE-FREE`. Full Stage 7 is not complete. Stage 8 is not executed.** (This is the status of this record on the day of the limited run; the later closure with explicit exceptions is in section 11.) No commit, push, staging or other Git operation was performed.
Authority: owner decision SR-3 (section 6.3). Only the items it names were run. A passing check here shows that the retained v1 implementation and its documented behaviour meet
the specified checks. It is **not** empirical detector-effectiveness validation, and no recall, precision, false-positive rate, false-negative rate or prevalence was measured.

**Second authorization (2026-11-30).** The owner then authorized V7-10 and V7-13 with restrictions and approved a lint disposition. Both preflights failed, so V7-10 and V7-13 are `BLOCKED` and were not run; see section 10.7. Owner decision SR-4 (section 11) later recorded both, and V7-16, as owner-approved verification exceptions.

### 10.1 Preflight (recorded before any command)

| Item | Value |
| --- | --- |
| Worktree, branch, HEAD | `D:\Kendi Projelerim\molecule-main-verify-wt`, `main`, `3f6fac3715bc1e20db592325eda2f268a8c20fb9`; 0 ahead and 0 behind `origin/main` |
| Working tree | 9 modified tracked files (the Tranche A scope) and 3 untracked documents (the Stage 4 plan, the readiness report, this record); staged 0; stash 0; no other user-owned change in this worktree |
| Node.js | **the shell's default `node` is v26.13.0 and was not used.** Every command used the absolute path `C:\Users\User\AppData\Roaming\fnm\node-versions\v24.22.2\installation\node.exe` (v24.22.2, Unicode 17.0, ICU 78.3), with that directory first on `PATH` for child processes. `package.json` engines: `>=24 <25`. No `npm run`, no `npm exec`, no install or download |
| Tools (local binaries) | vitest 4.1.12, TypeScript 5.9.3, ESLint 9.39.4 |
| Package scripts and what was run | `test:unit` is `vitest run --project unit`; `typecheck:tests` is `tsc --noEmit -p tsconfig.test.json`; `lint` is `eslint`. The root `test` script was **not** used: it also runs the `api` project, which has a database global setup (`global-db.ts`), and the service suite. Every vitest command passed `--project unit` |
| Safety inspection | `unit` project setup files read: a network guard that replaces `fetch` and throws on any non-loopback host, a jsdom loader, and a script that deletes `SITE_OWNER_*` variables. No database, Redis, Docker or process-spawning code in the 65 unit test files. `vitest.config.mts` aliases `dotenv` to test stubs. No real `.env` file exists in the worktree (only `.env.example` and `.env.test.example`, which Vite does not load). One unit test writes a docs file only if `I18N_REVIEW_UPDATE=1`: the variable was unset, and no sensitive variable name was present in the shell (names only were checked; no value was printed) |
| Excluded by command choice | the `pubchem` path filter would select `tests/api/chat.pubchem-billing.test.ts` (database-backed) without `--project unit`; with it, 18 files are selected |
| Typecheck cache | root `tsconfig.json` sets `incremental: true`; the root check ran with `--incremental false` so the existing `tsconfig.tsbuildinfo` was not overwritten |
| Hash baseline | 59 source, test, package, config and test-setup files hashed; combined SHA-256 `c3631ebfdf879dca…`; detector `96137d09b520…`; `package.json` `5fc4287fd237…`; `package-lock.json` `6f424bd67af2…`; `tsconfig.json` `ccded29ce65d…`; `tsconfig.test.json` `755389109a7d…`; `eslint.config.mjs` `f4e976043817…`; `vitest.config.mts` `6a23ff8707a4…` |

### 10.2 Results

All commands ran in `D:\Kendi Projelerim\molecule-main-verify-wt` on Node.js v24.22.2. Times are UTC. Logs are in the session scratchpad
`C:\Users\User\AppData\Local\Temp\claude\c1f2964f59838f39\ff36d99a-1508-4488-8125-3e33fb2cbc1d\scratchpad\stage7-limited\` (outside the repository; copied on 2026-12-01 to the owner-confirmed local evidence location described in section 0, "Local paths"). "sha" is the
first 16 hex digits of the log's SHA-256.

| ID | Command (local binary, absolute Node) | Start – end | Exit | Result | Log and sha | Status |
| --- | --- | --- | --- | --- | --- | --- |
| V7-01 | read-only inspection script (git and the TypeScript scanner) | 15:45:07 – 15:45:09 | 0 | exactly the nine expected files changed; detector blob `aca10b3a6074…` identical to HEAD; `gemini-context.ts` (1,174 tokens) and `gemini-request.ts` (541) have code tokens identical to HEAD, so only comments and whitespace changed; the four test files added 449 lines and removed none; package, lockfile, tsconfig, ESLint, vitest, Next, CI and network-guard files unchanged; nothing staged | `07-v7-01-integrity.log`, `05daaa3bda2fc30a` | **PASS** |
| V7-02 to V7-08 | `vitest.mjs run --project unit --reporter=verbose` on `instruction-detection`, `gemini-context`, `chat-route` and `chat-shared-infra` tests | 15:40:52 – 15:41:17 | 0 | 4 files, **353 passed**, 0 failed, 0 skipped | `01-four-files-verbose.log`, `8f581ddfe8289478` | **PASS** |
| V7-09 (PubChem) | `vitest.mjs run --project unit --reporter=verbose pubchem` | 15:41:25 – 15:41:33 | 0 | 18 files, **941 passed**, 0 failed; no `tests/api` file in the run | `02-pubchem-suite-verbose.log`, `6bb4be102922eec4` | **PASS** |
| V7-09 (root unit) | `vitest.mjs run --project unit` | 15:41:40 – 15:42:03 | 0 | 65 files, **1,781 passed**, 10 expected fail, 3 todo (1,794 total); the only extra output is jsdom's "navigation to another Document" notice | `03-root-unit.log`, `b9e90f87a35bfd35` | **PASS** |
| V7-11 (root) | `tsc.js --noEmit --incremental false` (`tsconfig.json`) | 15:42:12 – 15:42:37 | 0 | no diagnostics, no output | `04-tsc-root.log`, empty | **PASS** |
| V7-11 (tests) | `tsc.js --noEmit -p tsconfig.test.json` | 15:42:37 – 15:42:45 | 0 | no diagnostics, no output | `05-tsc-tests.log`, empty | **PASS** |
| V7-12 | `eslint.js` (whole project, no `--fix`, no cache) | 15:42:59 – 15:43:51 | **1** | 46 problems (22 errors, 24 warnings) in 38 files; **none of them is among the nine changed files, and none of the 38 is modified in the working tree** | `06-eslint-full.log`, `928841474d54a7c1` | **changed-file criterion: `PASS`. Project-wide lint command: `FAIL` (exit 1). H3 disposition: owner-approved non-blocking exception (section 10.7)** |
| V7-14, V7-15, V7-17 | read-only documentation and scope checks (`doc-checks.js`) | see 10.3 | 0 | see 10.3 | `09-doc-checks-final.log` | see 10.3 |

**On V7-12.** The 22 errors are all `react-hooks/*` rules (15 `set-state-in-effect`, 4 `refs`, and 1 each of `preserve-manual-memoization`, `immutability` and `globals`); the 24 warnings are 12
`import/no-anonymous-default-export`, 11 `@typescript-eslint/no-unused-vars` and 1 `react-hooks/exhaustive-deps`. They sit in unrelated files (i18n scripts, the billing service, canvas, context and
auth components). The lint config and package versions are unchanged from HEAD. The CI workflow runs `npx eslint .` as a job named "lint (non-blocking)".
Owner disposition (2026-11-30): these findings are recorded as a scoped, non-blocking, pre-existing project issue for H3 closure. That is an owner-approved scope exception, not a statement that the project lint is clean: the project-wide lint command `FAIL`s (exit 1), the findings remain outstanding technical debt, and no unrelated file was modified.

**What the V7-02 to V7-08 tests cover**, by test names in the fresh verbose log (name matching, not a coverage measurement): 96 tests on the four patterns, their order and the version; 35 on the eight-field
allowlist and statuses; 22 on NFKC and the six removed characters; 12 on ill-formed input; 47 on whole-field withholding, first match and precedence; 39 on fail-closed behaviour and the reservation order; 4 whose names
state no logging or no leakage (the builder "logs nothing" independence test, the builder privacy test "writes to no console method …", the route test "leaks no raw value, matched text, request id or
diagnostic into the response", and the route privacy test "logs none of them for a request whose fields are withheld"); other tests also spy on the console without saying so in their names. The
credit-reservation path is exercised in these unit tests **with mocks**; the real database-backed path is V7-10 and was not run.

### 10.3 Documentation, risk-wording and scope checks (V7-14, V7-15, V7-17)

Run on 2026-11-30 (about 18:49 local) on the documents as they stood then, that is **before** the owner decision SR-4 and before the 2026-12-01 reconciliation (`doc-checks.js`, read-only; log `09-doc-checks-final.log`). **This is a historical, pre-SR-4 result; it is not a check of the current documents.** The same checks were repeated on 2026-12-01 against the final post-SR-4, post-reconciliation documents. Their separate logs and the hashes of the checked files are in `D:\Kendi Projelerim\molecule-h3-evidence\stage7\final-docs-verification\` (listed in `SHA256-MANIFEST.txt`); the results were: V7-14 16 automated PASS lines and 0 FAIL; **V7-15 1 automated FAIL** (`PHASE3_GEMINI_DESIGN.md:1441`); V7-17 12 automated PASS lines and 0 FAIL. The owner-approved exception for V7-15 is recorded in section 11.10. The checks look for: Stage 4 recorded as `WAIVED / NOT EXECUTED`
in the design document, README and both Stage 4 documents; no live document saying Stage 4 passed, is pending or is required; Stage 6 recorded as `NOT PURSUED` with v1 final and no candidate described as
approved or implemented; DP-9 and RR-1 to RR-8 recorded as not accepted; H3-0 recorded as open; no effectiveness claim without a negation; the package, lockfile, config, workflow and detector files
unchanged; exactly the nine Tranche A tracked files changed; nothing staged. The automated search is a heuristic; its flagged lines were read and are discussed below.

| Check | Evidence | Status |
| --- | --- | --- |
| V7-14: Stage 4 is `WAIVED / NOT EXECUTED` everywhere | design document stage 4 row, README rows for the plan and the readiness report, and the notices at the top of both Stage 4 documents; no live document says Stage 4 passed, is pending or is required | **PASS** |
| V7-14: Stage 6 keeps v1 and adds no pattern | design document stage 6 row says `NOT PURSUED`; every mention of the two candidate families in the live documents is a negation, a candidate-family description or history; none is described as approved or implemented | **PASS** |
| V7-14: DP-9, RR-1 to RR-8 and H3-0 | `NOT ACCEPTED` and open in the closure record; stated in the design document, README and threat model; H3-0 stated as open in the closure record, the design document and the README; no live document says a residual risk was accepted | **PASS** |
| V7-14: Stage 7 and Stage 8 status wording | closure record, design document and README said at the time of the run that Stage 7 was partly executed (limited, database-free) with V7-10 and V7-13 `BLOCKED` (section 10.7) and V7-16 `NOT VERIFIED`, and that Stage 8 was not executed (read by eye); superseded by SR-4, whose wording is covered by the 2026-12-01 final check, not by this row | **PASS** (historical, pre-SR-4) |
| V7-15: no unsupported effectiveness claim | every line in the live documents that uses effectiveness vocabulary is negated or hedged, except one that the heuristic flagged: the design document's "Still required before any release" list, which names the preamble's effectiveness as a check still to be done. That line was read by hand: it lists an unperformed check and makes no claim | Recorded at the time as **PASS** (one line reviewed by hand). **That is a historical manual entry; the automated result was FAIL** (`09-doc-checks-final.log`). Current disposition: `AUTOMATED FAIL — OWNER-APPROVED EXCEPTION` (section 11.10) |
| V7-17: configuration and implementation scope | the ten package, lockfile, config, CI-workflow, network-guard and detector files are unchanged against HEAD; tracked changes are exactly the nine Tranche A files; nothing staged | **PASS** |

### 10.4 Items not executed

| ID | Status | Reason |
| --- | --- | --- |
| V7-10 database-backed chat suites | **`BLOCKED / NOT EXECUTED`** at execution time; since SR-4 **`WAIVED / NOT EXECUTED — OWNER-APPROVED EXCEPTION`** (section 11) | authorized with restrictions on 2026-11-30, but no local PostgreSQL server is running and the repository harness cannot use a uniquely named database (section 10.7); not run; not a pass; the real SQL-backed reservation path remains unverified |
| V7-13 production build | **`BLOCKED / NOT EXECUTED`** at execution time; since SR-4 **`WAIVED / NOT EXECUTED — OWNER-APPROVED EXCEPTION`** (section 11) | authorized with restrictions, but the build downloads Google fonts (external network) and the only offline route is a substitute environment value (section 10.7); not run; not a pass; the production build remains unverified |
| V7-16 CI runtime variance | **`NOT VERIFIED — OWNER-APPROVED EXCEPTION`** (SR-4, section 11) | the repository holds the CI workflow definition (`node-version: 24`, floating) but no CI result of any run; no external service was contacted |
| Stage 8 final acceptance, commit, push | `NOT EXECUTED` | not authorized |

### 10.5 Post-run comparison with the preflight

All 59 hashed source, test, package, config and test-setup files are byte-identical to the preflight (combined SHA-256 unchanged). The git status list (12 lines), the ignored-file list and the
staged count (0) are identical. `tsconfig.tsbuildinfo` is unchanged (`e480250f64c9…`). The only artifact that moved is the vitest results cache `node_modules/.vite/vitest/<id>/results.json` (ignored, inside
`node_modules`); it was left in place, and nothing was deleted or cleaned. No application code, test, dependency, configuration or user-owned artifact was modified by the verification.

### 10.6 Effect on the closure

- The retained v1 implementation and its documented behaviour passed the authorized checks on 2026-11-30 (a fresh run, recorded above). This is technical verification of the implementation only.
- RR-1 to RR-8 are unchanged: `OPEN` and `NOT ACCEPTED`. RR-8 stays open because V7-10, V7-13 and V7-16 were not executed.
- H3-0 stays `OPEN`: the exact expressions are not separately approved by the owner.
- Remaining before Stage 8 can be considered: Stage 7 is closed with explicit exceptions (SR-4, section 11) and the 46 pre-existing lint findings have an owner-approved non-blocking exception; H3-0 and the risk gates are still open; the evidence location (confirmed by the owner on 2026-12-01 as the accepted current Stage 7 evidence location; a hash-verified copy, not an independent backup; sections 11.9 and 11.10); a final documentation re-check (run on 2026-12-01: V7-14 and V7-17 automated PASS, V7-15 automated FAIL with an owner-approved exception, section 11.10); and separate authorizations for any commit and push.

### 10.7 Second authorization: V7-10, V7-13 and the lint disposition (2026-11-30)

**Result at that step: V7-10 `BLOCKED`. V7-13 `BLOCKED`. Neither was executed. Stage 7 was not complete. Stage 8 is not executed.** The status was superseded by the owner decision SR-4 (section 11), which records both as owner-approved exceptions and closes Stage 7 with explicit exceptions; the execution facts below are unchanged. No commit, push, staging or other Git operation was performed.

**Decisions recorded.** SR-1, SR-2 and SR-3 stand as recorded in section 6.3: RR-1 to RR-8 are `OPEN` and `NOT ACCEPTED`, DP-9 is `NOT ACCEPTED`, the detector stays v1 with no change, and H3-0 is `OPEN`
(`OWNER DECISION REQUIRED`). V7-16 stays `NOT VERIFIED`: no external CI service was contacted, and nothing was inferred from the workflow definition. The owner then authorized, with restrictions:
- **V7-10** only against one uniquely named, disposable, local PostgreSQL test database (server already running locally, loopback target, name not already in use, no existing database migrated, truncated,
  dropped or reset, the test configuration able to be directed to it, no external service); no Docker, no starting or stopping of a database service, no Redis or Upstash, no `.env`;
- **V7-13** as one production build attempt, only if a safety preflight shows that it needs no `.env`, secret, database, Redis, Docker, external API, PubChem, Gemini or download, and writes over nothing
  user-owned; no dummy environment values, no configuration change.

**Lint disposition (owner-approved), recorded without softening.**
1. H3 changed-file lint criterion (zero findings in the nine changed files): **`PASS`**.
2. Project-wide lint command: **`FAIL`**: exit 1, 46 pre-existing findings (22 errors, 24 warnings) in 38 files that are not modified.
3. H3 closure disposition: these unrelated findings are a scoped, non-blocking, pre-existing project issue. This is an owner-approved scope exception for H3 closure.
4. The project-wide lint is **not** described as passing or clean. The findings remain outstanding technical debt. No unrelated file was modified, and no finding was fixed.

#### V7-10: database-backed chat tests — `BLOCKED` at execution time (since SR-4: `WAIVED / NOT EXECUTED — OWNER-APPROVED EXCEPTION`, section 11)

**Test selected (the only one).** `tests/api/chat.pubchem-billing.test.ts` (15 tests). Its own header states what it proves: PubChem work finishes **before** any credit is reserved; every PubChem failure leaves the
balance, holds and ledger unchanged; a good answer is reserved once and captured once; the refund and withhold paths hold with context attached. It uses the real reservation, capture and release SQL, the Gemini
SDK mocked, and PubChem faked behind the network guard. The command that would have run is `vitest.mjs run --project api tests/api/chat.pubchem-billing.test.ts` on Node.js 24.22.2. **It was not run.** The full
`api` project and the root `test` script were not selected, as instructed.

| Precondition | Finding |
| --- | --- |
| A PostgreSQL server is already running locally | **Not met.** No listener on 127.0.0.1 ports 5432, 55432 or 5433 (socket listing, and a TCP connect that was refused), and no PostgreSQL process or Windows service is visible. Starting Docker or a database service is excluded, so nothing was started. The Docker command-line tool exists on the `PATH` and was not run |
| A uniquely named database that the test configuration can be directed to | **Not met by the harness design.** The database name is `moleculestudio_bff_test`, fixed in `vitest.config.mts` (`TEST_DB_NAME`) and read by the global setup from the project configuration, not from the shell. It cannot be redirected to another name without changing the configuration, which is prohibited |
| No existing database dropped, reset or modified | **Not met by the harness design.** The global setup runs `DROP DATABASE IF EXISTS` and `CREATE DATABASE` for that fixed name and then applies every migration in `database/init` |
| Nothing beyond one disposable database | **Not met by the harness design.** The global setup also provisions the cluster-wide login `moleculestudio_ack` from the staged scripts `S3-ack-role-creation.sql` and `S6-ack-role-deployment.sql` |
| Target is a recognised local disposable cluster | The drop-and-recreate step accepts any loopback host and a database name containing "test"; the `moleculestudio_ack` provisioning step is stricter and accepts only a password-less loopback URL on port 55432 (the Docker test cluster of `docker-compose.test.yml`), or GitHub-hosted CI on 5432, and refuses anything else |

The first precondition alone prevents execution. The other three show that, even with a server running, the unchanged repository harness could not satisfy the owner's isolation conditions (a unique name,
nothing dropped or reset, a single database). **No connection or login was attempted, no database was created, altered or dropped, and no disposable database exists, so there was nothing to clean up.**
At that step V7-10 was not marked passed or waived; SR-4 later recorded it as `WAIVED / NOT EXECUTED — OWNER-APPROVED EXCEPTION`, which is still not a pass. The real credit-reservation ordering remains verified only by the mocked unit tests (V7-07); the real SQL-backed path is unverified.

What would have unblocked it (owner choice; none was done, and SR-4 chose the exception instead): an explicit authorization to start the repository's own disposable test cluster (`docker-compose.test.yml`, port 55432) and to accept the harness's fixed
database name, its drop and recreate, and the `moleculestudio_ack` provisioning; or an owner-recorded exception.

#### V7-13: production build — `BLOCKED` at execution time (since SR-4: `WAIVED / NOT EXECUTED — OWNER-APPROVED EXCEPTION`, section 11)

| Check | Finding |
| --- | --- |
| Command and hooks | `build` is `next build` (Next.js 16.4.6); no `prebuild`, `postbuild` or `prepare` hook |
| Output and artifacts | no `.next`, `.next-e2e`, `.next-perf`, `.next-analyze`, `out` or `build` directory exists, so no user-owned output would be overwritten; `next-env.d.ts` is absent and gitignored |
| Secrets and files | no real `.env` file exists (only two templates that Next does not load); `src/instrumentation.ts` skips its secret check when `NEXT_PHASE` is `phase-production-build`; `next.config.ts` makes no build-time network call |
| **Network** | **Blocker.** `src/app/layout.tsx` imports `Inter` and `Syne` from `next/font/google`. The installed Next documentation (`font.md`) states that "CSS and font files are downloaded at build time". No local font cache exists (`.next/cache` and `node_modules/.cache` are absent). The build would therefore contact Google's font hosts and download files; external network access and downloads are excluded |
| Only offline route | Next's internals offer a mocked-response environment variable for Google fonts. Using it would be a substitute environment value to make the build pass, and changing the layout or configuration is also prohibited |

**The build was not run, and no `.next` directory was created.** At that step V7-13 was not marked passed or waived; SR-4 later recorded it as `WAIVED / NOT EXECUTED — OWNER-APPROVED EXCEPTION`, which is still not a pass, and the production build is unverified. What would have unblocked it (owner choice; SR-4 chose the exception instead): authorize one build attempt that may download the fonts from Google's
font hosts, or an owner-recorded exception. CI builds with network access, but no CI result is present in the repository (V7-16).

#### Stage 7 completion assessment

As of that step, Stage 7 was **not complete**: V7-10 `BLOCKED`, V7-13 `BLOCKED`, V7-16 `NOT VERIFIED` (superseded by the SR-4 closure with explicit exceptions, section 11). The items that were run (V7-01 to V7-09, V7-11, V7-12 on its changed-file criterion, V7-14, V7-15 (current disposition: section 11.10), V7-17) keep the results of
section 10.2 and 10.3. RR-8 stays open and not accepted. H3-0 stays open. Stage 8 is not executed.

#### Integrity after this step

All 59 hashed source, test, package, config and test-setup files are byte-identical to the preflight, and the detector hash is unchanged. The git status list (12 lines), the ignored-file list and the staged count (0) are identical. `tsconfig.tsbuildinfo` is unchanged. No build-output directory and no `next-env.d.ts` exists. The vitest cache under `node_modules/.vite` is unchanged since the last record and was preserved. No PostgreSQL listener appeared. The only network-related actions were three refused TCP connections to loopback ports (no login) and the read-only inspection above; no PubChem, Gemini, Redis, Docker, database or other external service was contacted, and no `.env` file was read. No existing database was touched, and none was created or removed. The other worktrees and user-owned files are unchanged.

## 11. Stage 7 closure record (2026-11-30)

**`STAGE 7: CLOSED WITH EXPLICIT EXCEPTIONS`**, by the owner's decision SR-4 (2026-11-30); the V7-15 exception and the other owner decisions of 2026-12-01 are recorded in section 11.10. **Current status (2026-12-01, section 11.13): engineering workstream `CLOSED WITH EXPLICIT EXCEPTIONS`; final H3 technical acceptance `ACCEPTED WITH EXPLICIT EXCEPTIONS`; production release `NOT APPROVED`.** The Stage 8 and Git wording of sections 11.6, 11.7 and 11.12 that describes a limited review, a pending Commit 1 or an unperformed push is a dated snapshot of Step 8.7A.

This section is documentation only. Nothing was run, built, connected to or changed for it. Every result below is a **historical** result of the runs recorded in section 10 (2026-11-30); none was re-executed
for this section.

### 11.1 Owner decision SR-4 (recorded 2026-11-30)

SR-4 asked the owner, for each of V7-10, V7-13 and V7-16 separately, whether to record an explicit Stage 7 verification exception (Option 1) or to authorize an unblock path (Option 2). **The owner approved Option 1
for all three.** The wording drafted in section 11.8 as an offer is not recorded as the owner's text; the decision is Option 1, as stated here.

| Item | Owner decision | Final status |
| --- | --- | --- |
| V7-10 — database-backed chat tests | Option 1: owner-approved verification exception | **`WAIVED / NOT EXECUTED — OWNER-APPROVED EXCEPTION`** |
| V7-13 — production build | Option 1: owner-approved verification exception | **`WAIVED / NOT EXECUTED — OWNER-APPROVED EXCEPTION`** |
| V7-16 — CI evidence | Option 1: owner-approved verification exception | **`NOT VERIFIED — OWNER-APPROVED EXCEPTION`** |

These are owner-approved **verification exceptions**. They are not successful verification results, none of them is a `PASS`, and none of them is a risk acceptance.

**V7-10.** The database-backed tests were not executed. No PostgreSQL or Docker was started, and no database was created, dropped, migrated or accessed. The reason it was not executed is unchanged (section 10.7): no
PostgreSQL server is running; the harness uses a fixed database name, drops and recreates it, and provisions the cluster-wide `moleculestudio_ack` login, which conflicts with the owner's isolation conditions; starting
Docker or a database service was not authorized. **The real SQL-backed reservation path remains unverified.** The mock-based unit tests (V7-07) show the order of PubChem work before a reservation against
mocks; they do not verify the real reservation, capture and release SQL.

**V7-13.** The production build was not executed: no `next build` or equivalent was run, no Google font was downloaded, no network was used, and no mocked or substituted font configuration was introduced. The reason is
unchanged (section 10.7): `src/app/layout.tsx` uses `next/font/google`, whose CSS and font files are downloaded at build time, and no local font cache exists. **The production build remains unverified.**

**V7-16.** The status stays `NOT VERIFIED`. No external CI service was accessed, and nothing was inferred from the workflow definition (`node-version: 24`, floating) or from the local test runs. The exception permits
Stage 7 closure **without treating CI verification as completed**. CI runtime variance (RR-4) remains unverified.

### 11.2 The closure and its basis

Stage 7 is closed under the acceptance policy of this record (section 7: a row that cannot be executed is reported `BLOCKED` or `NOT VERIFIED`; section 8, item A: every Stage 7 item is `PASS` or an explicit,
owner-recorded exception). That policy is now met: 12 items are `PASS`; V7-15 is an automated FAIL with an owner-approved exception (section 11.10); V7-12 is a passing changed-file criterion with an owner-recorded, scoped exception for the failing project-wide lint command; and V7-10, V7-13 and
V7-16 have the owner-recorded SR-4 exceptions above. **"Closed with explicit exceptions" does not mean "fully verified".** The exceptions are the unverified items, and they stay listed.

### 11.3 Consolidated Stage 7 evidence matrix (V7-01 to V7-17)

Evidence references are log names in the session scratchpad `…\scratchpad\stage7-limited\` (outside the repository) with the first 16 hex digits of their SHA-256, as in section 10.2. Hash-verified copies with identical SHA-256 values were made on 2026-12-01 under `D:\Kendi Projelerim\molecule-h3-evidence\stage7\stage7-limited\` (section 11.9). Dates are 2026-11-30, UTC. Test
counts and details are unchanged from section 10.

| ID | Verification | Actual execution status | Evidence | Exception or limitation | Closure disposition | Owner approval |
| --- | --- | --- | --- | --- | --- | --- |
| V7-01 | Tranche A integrity | **`PASS`** (executed 15:45:07–15:45:09, exit 0) | `07-v7-01-integrity.log`, `05daaa3bda2fc30a` | the "comment-only" finding is a token comparison against HEAD, not a semantic review | closed: PASS | not needed |
| V7-02 | four frozen patterns, order, version | **`PASS`** (executed, exit 0) | `01-four-files-verbose.log`, `8f581ddfe8289478`; 353 passed, 0 failed, 0 skipped | tests pin v1 and its documented gaps; they do not measure effectiveness; the 96 related tests are found by name matching, not a coverage measurement | closed: PASS | not needed |
| V7-03 | eight-field allowlist and status filtering | **`PASS`** (same run) | same log; 35 related tests | same | closed: PASS | not needed |
| V7-04 | NFKC and six-character removal | **`PASS`** (same run) | same log; 22 related tests | same | closed: PASS | not needed |
| V7-05 | ill-formed input handling | **`PASS`** (same run) | same log; 12 related tests | same | closed: PASS | not needed |
| V7-06 | whole-field withholding, first match, precedence | **`PASS`** (same run) | same log; 47 related tests | same | closed: PASS | not needed |
| V7-07 | fail-closed behaviour and reservation order | **`PASS`** (same run) | same log; 39 related tests | the credit-reservation path is exercised **with mocks**. This does not verify the real SQL reservation path (V7-10) | closed: PASS for the mocked-path scope only | not needed |
| V7-08 | no detector-match logging or matched-text exposure | **`PASS`** (same run) | same log; 4 tests whose names state it, other tests also spy on the console | same | closed: PASS | not needed |
| V7-09 | database-free PubChem and root unit suites | **`PASS`** (executed, exit 0) | `02-pubchem-suite-verbose.log`, `6bb4be102922eec4` (18 files, 941 passed); `03-root-unit.log`, `b9e90f87a35bfd35` (65 files, 1,781 passed, 10 expected fail, 3 todo) | unit project only; the `api` project, which needs a database, was excluded by design | closed: PASS | not needed |
| V7-10 | database-backed chat tests (real reservation path) | **`WAIVED / NOT EXECUTED — OWNER-APPROVED EXCEPTION`** (at execution time: `BLOCKED / NOT EXECUTED`) | section 10.7 preflight; no log, because nothing ran | the real SQL-backed reservation path **remains unverified**; no PostgreSQL server is running; the harness uses a fixed database name, drops and recreates it, and provisions a cluster-wide role; Docker and database-service start were not authorized. Not a pass | closed: owner-approved exception (SR-4) | recorded (SR-4) |
| V7-11 | TypeScript checks (root and tests projects) | **`PASS`** (executed, both exit 0, no diagnostics) | `04-tsc-root.log` and `05-tsc-tests.log` (both empty), `e3b0c44298fc1c14`; exit codes in `04-tsc-root.exit` and `05-tsc-tests.exit` | none | closed: PASS | not needed |
| V7-12 | lint | changed-file criterion **`PASS`**; project-wide command **`FAIL`** (exit 1) | `06-eslint-full.log`, `928841474d54a7c1`; 46 problems (22 errors, 24 warnings) in 38 files, none modified | project-wide ESLint is not clean and is not described as passing; the findings are outstanding technical debt | closed with the **owner-recorded, scoped, non-blocking exception** (2026-11-30) | recorded |
| V7-13 | production build | **`WAIVED / NOT EXECUTED — OWNER-APPROVED EXCEPTION`** (at execution time: `BLOCKED / NOT EXECUTED`) | section 10.7 preflight; no log, because nothing ran | the production build **remains unverified**; the build downloads Google fonts (`next/font/google`, no local cache); external network access was not authorized; no mocked or substituted font configuration was used. Not a pass | closed: owner-approved exception (SR-4) | recorded (SR-4) |
| V7-14 | documentation consistency | **`PASS`** (read-only text audit) | `09-doc-checks-final.log`, `13994b2abca72458`, and `11-doc-checks-closure.log`, `2edc20053f1c8982` are **pre-SR-4** results: they checked earlier versions of the documents and are not evidence for the final text. The final post-SR-4 check of 2026-12-01 is in `final-docs-verification\` of the evidence directory (section 11.9) | a lexical heuristic; the final run of 2026-12-01 gave 16 automated PASS lines and 0 FAIL; to be repeated at Stage 8 | closed: PASS | not needed |
| V7-15 | residual-risk and effectiveness wording | automated lexical check: **`FAIL`** (1 flagged line, `PHASE3_GEMINI_DESIGN.md:1441`); manual review of all 28 effectiveness-vocabulary lines in the four live documents: no unqualified effectiveness claim found | `09-doc-checks-final.log`, `13994b2abca72458`, and `11-doc-checks-closure.log`, `2edc20053f1c8982` (pre-SR-4; the same line flagged); `final-docs-verification\final-v7-15-documentation-check.log` (post-SR-4; FAIL) | a regular-expression heuristic: it does not run the detector or measure effectiveness, and it cannot reliably tell an outstanding verification requirement from an unsupported claim. The manual review is an owner-reviewed basis, not automated verification | **`AUTOMATED FAIL — OWNER-APPROVED EXCEPTION`** (section 11.10). Not a PASS. The earlier `PASS` and `closed: PASS` entries are historical | recorded (2026-12-01) |
| V7-16 | CI runtime variance | **`NOT VERIFIED — OWNER-APPROVED EXCEPTION`** | the repository holds the CI workflow definition (`node-version: 24`, floating) and no result of any CI run | a definition is not a run; no external CI service was accessed; nothing was inferred; CI verification is not treated as completed | closed: owner-approved exception (SR-4) | recorded (SR-4) |
| V7-17 | configuration and scope integrity | **`PASS`** (read-only git inspection) | `07-v7-01-integrity.log` (pre-SR-4), the two pre-SR-4 audit logs above, and the final check of 2026-12-01 in `final-docs-verification\` | none | closed: PASS | not needed |

Tally: 12 items `PASS`; V7-15 `AUTOMATED FAIL — OWNER-APPROVED EXCEPTION`; V7-12 passing on its changed-file criterion with an owner-recorded exception for the failing project-wide command; V7-10 and V7-13 `WAIVED / NOT EXECUTED — OWNER-APPROVED EXCEPTION`; V7-16
`NOT VERIFIED — OWNER-APPROVED EXCEPTION`.

**Supplementary CI evidence (2026-12-01).** The CI runs of 2026-12-01 (section 11.13) produced results after this matrix was written. They are recorded there as dated, supplementary observations. They do not change any status in this matrix: V7-10 and V7-13 stay `WAIVED / NOT EXECUTED`, V7-15 stays `AUTOMATED FAIL — OWNER-APPROVED EXCEPTION`, V7-16 stays `NOT VERIFIED`, and V7-12 stays a failed project-wide lint.

### 11.4 What the exceptions leave unverified

| Item | What stays unverified | Related risk |
| --- | --- | --- |
| V7-10 | the real reservation, capture and release SQL path under the chat route | RR-8 |
| V7-13 | that the production build succeeds | RR-8 |
| V7-16 | that the runtime's Unicode and ICU data behave the same in CI | RR-4, RR-8 |
| V7-15 | that the automated lexical wording check passes; the absence of unqualified effectiveness claims rests on a manual review | RR-5 |

The exceptions apply to the closure of Stage 7 only. The design document's list of items **still required before any release** (the database-backed chat and billing suites, a production build, and the other items it
names) is unchanged by SR-4.

### 11.5 What closing Stage 7 means and does not mean

Stage 7 closing with exceptions does **not** mean any of the following:
- that the detector is effective: Stage 7 verifies the retained v1 implementation and its documented behaviour only; the corpus measurement was `WAIVED / NOT EXECUTED`, and no precision, recall,
  false-positive rate, false-negative rate or prevalence was measured or may be claimed;
- that any residual risk was resolved or accepted: RR-1 to RR-8 stay `OPEN` and `NOT ACCEPTED`, and DP-9 stays `NOT ACCEPTED`. A verification exception is not a risk acceptance, and a risk acceptance is not a
  verification;
- that H3-0 is closed: the exact expressions and matching semantics are not separately owner-approved, and H3-0 stays `OPEN / OWNER DECISION REQUIRED`;
- that the real reservation path, the production build or CI behaviour were verified (V7-10, V7-13, V7-16);
- that the automated V7-15 check passed: it failed, and the exception rests on a manual review;
- that Stage 8, a commit, a push or a release is authorized.

### 11.6 Status of the gates

| Gate | Status |
| --- | --- |
| Stage 7 | **`CLOSED WITH EXPLICIT EXCEPTIONS`** (SR-4; exceptions V7-10, V7-13, V7-16; V7-15 automated FAIL exception; lint exception V7-12) |
| RR-1 to RR-8 | `OPEN / NOT ACCEPTED` (unchanged; RR-4 and RR-8 are the risks the exceptions touch; the owner granted technical acceptance with these risks open, section 11.13) |
| DP-9 | `NOT ACCEPTED` (final technical acceptance is not DP-9 acceptance, section 11.13) |
| H3-0 | **current (2026-12-01, section 11.13):** the retained v1 implementation is technically accepted; the exact expressions and matching semantics are `NOT SEPARATELY OWNER-APPROVED`. Historical record: `OPEN / OWNER DECISION REQUIRED`, Option A selected on 2026-12-01 (section 11.10) |
| SR-4 (Stage 7 verification exceptions) | decided 2026-11-30: Option 1 for V7-10, V7-13 and V7-16 |
| V7-15 | `AUTOMATED FAIL — OWNER-APPROVED EXCEPTION` (2026-12-01, section 11.10) |
| Stage 4 documents (two) | `OWNER APPROVED FOR FUTURE DOCUMENTATION COMMIT SCOPE` (section 11.10; the labels "untracked" and "not staged" are a dated snapshot): committed in `baed956` (section 11.13). Their content stays `WAIVED / NOT EXECUTED` |
| Stage 4 | `WAIVED / NOT EXECUTED` |
| Stage 6 | `NOT PURSUED`: detector v1 unchanged, no new pattern, no new Unicode or tag-character filtering |
| Stage 8 | `FINAL H3 TECHNICAL ACCEPTANCE: ACCEPTED WITH EXPLICIT EXCEPTIONS (RETAINED V1 IMPLEMENTATION); PRODUCTION RELEASE: NOT APPROVED` (section 11.13). Snapshot of Step 8.7A: `LIMITED ACCEPTANCE REVIEW IN PROGRESS — FINAL ACCEPTANCE NOT GRANTED; COMMIT 2 CREATED; COMMIT 1 PENDING; PUSH NOT PERFORMED; FETCH NOT AUTHORIZED (AS OF STEP 8.7A)` (section 11.12) |
| Commit strategy and target branch | planning decisions only: **B**, separate documentation and source/test commits, on `main` (section 11.11); owner-selected order: **Commit 2 (source and tests) first, then Commit 1 (documentation)**; as of Step 8.4 nothing was staged and neither commit existed (dated snapshot; the commits `e84dc0c`, `baed956` and `d57546a` now exist and are pushed, section 11.13); no manifest was approved by choosing the strategy, and the remote state is not verified |
| Commit 2 (source and tests) | `CREATED` on `main` as `e84dc0cbd9902287c0ae896aced14f03ef0e6e3d` (parent `3f6fac3715bc1e20db592325eda2f268a8c20fb9`); six files, +453/−4; pushed; not re-tested on its own, but its tests ran in CI as part of the run for `d57546a` (section 11.13) |
| Commit 1 (documentation) | `CREATED` as `baed956` (parent `e84dc0c`) with the six-file documentation manifest, and pushed. The text "not yet created" in section 11.12 is a dated snapshot of Step 8.7A. A follow-up commit `d57546a2eacb572e8a7c097d903383bd1a389064` (root `README.md` links to the three H3 documents, one line) was also pushed (section 11.13) |
| Push | `PERFORMED` by normal pushes to `origin/main` (the two commits `e84dc0c` and `baed956` together, then `d57546a`). Snapshot of Step 8.7A: "not performed" (section 11.12) |
| Fetch, pull, rebase, merge, force-push and release | `NOT AUTHORIZED` |
| Final H3 technical acceptance | **`ACCEPTED WITH EXPLICIT EXCEPTIONS`** (the retained v1 implementation; section 11.13). It accepts no residual risk |
| Latest CI run (`46619974925`, head `d57546a`) | **`FAILURE`** overall; see section 11.13. A fully green run is not a prerequisite of the technical acceptance |
| D9 | `PENDING — PRODUCTION RELEASE BLOCKER` |
| Production release | `NOT APPROVED` |

### 11.7 Stage 8

Stage 8 was a limited acceptance review. Its outcome is the owner's **final H3 technical acceptance of 2026-12-01, `ACCEPTED WITH EXPLICIT EXCEPTIONS`** (section 11.13). That acceptance concerns the retained v1 implementation. It is not a residual-risk acceptance, not an approval of the exact detector expressions, not DP-9 acceptance, not D9 clearance and not a production release approval. The earlier wording of this subsection (limited review in progress; Commit 1 pending; push not performed; at Steps 8.3 and 8.4 "staging, commit and push not authorized") was a dated snapshot of Steps 8.3 to 8.7A. The commits and pushes were separately authorized and are recorded in section 11.13. Closing Stage 7 was not an authorization for final acceptance or for any Git operation. Fetch, pull, rebase, merge, force-push and release remain not authorized. Its checklist (section 8) may refer to this record.

### 11.8 The assessment that preceded SR-4 (kept as history)

Before the owner's answer, this record found that no owner exception existed for V7-10, V7-13 or V7-16, so the acceptance policy was not met and recommended **Option B (closure blocked)**, because recording an
exception on the owner's behalf would have manufactured a waiver. SR-4 is the owner's answer to that decision, and with it Option A (closure with explicit exceptions) became applicable. The wording offered at that time
for the owner to adopt, edit or reject was: "For the closure of Stage 7 only, I record V7-10, V7-13 and V7-16 as explicit verification exceptions. They were not executed or not verified, they are not passed, and they
are not waived as risks. RR-4 and RR-8 stay `OPEN` and `NOT ACCEPTED`, DP-9 stays `NOT ACCEPTED`, and H3-0 stays `OPEN`. This exception does not authorize Stage 8, a commit or a push. The real reservation path and
the production build must still be verified before any release." That wording is shown for history only and is not recorded as the owner's own text.

### 11.9 Contradictions and notes

No contradiction between the live documents was found. Notes: the two Stage 4 documents keep their historical 2026-11-30 research and retention decisions under their waiver notices; two test comments call the
D2-a, H3-15 and DP-1 items "open" (they describe v1 behaviour and stay true; they are code and were not changed); the Stage 7 run logs were in a session scratchpad, not in the repository, when this record was written. On 2026-12-01 they, the Stage 7a logs and the documentation backups were copied with a SHA-256 manifest to `D:\Kendi Projelerim\molecule-h3-evidence\stage7\` (outside every worktree and not in the repository; the originals were not touched). That location was proposed in the preparation task and was confirmed by the owner on 2026-12-01 as the accepted current Stage 7 evidence location (section 11.10); it is a local, non-portable location and not an independent backup (section 0, "Local paths"), and whether any of it enters the repository remains an open owner decision. The eight-compound wording tension noted earlier was clarified on 2026-12-01 in section 5 ("The eight-compound observation"); the design document's own passages were not changed at that time (they were qualified on 2026-12-01, section 11.13).

### 11.10 Owner decisions recorded on 2026-12-01

These are disposition and documentation-scope decisions, recorded from the owner's instruction of 2026-12-01. They authorize no Stage 8, no staging, commit, push, merge or release, and accept no residual risk. No check, test or build was run, and no state-changing Git operation (staging, commit, push, merge, branch change) was performed, to record them; read-only Git inspection was used. The verification script and all earlier logs are unchanged.

**V7-15: Option B, an owner-approved verification exception. Recorded disposition: `AUTOMATED FAIL — OWNER-APPROVED EXCEPTION`.** The automated result stays FAIL. It is not a PASS and it is not successful automated verification.
- **Automated result.** The existing check (`doc-checks.js`, SHA-256 `1faf9b7c…`) printed one FAIL, for `docs/pubchem/PHASE3_GEMINI_DESIGN.md:1441` (window: lines 1440 to 1442, the "Still required before any release" list). The same line was flagged in each of the five runs of that script: `09-doc-checks-run1.log`, `09-doc-checks-final.log`, `10-doc-checks-after-v710.log`, `11-doc-checks-closure.log` and the final post-SR-4 `final-docs-verification\final-v7-15-documentation-check.log`. The check is a lexical regular-expression heuristic over four documents. It does not execute the detector and does not measure effectiveness.
- **What the flagged statement says.** It names the preamble's effectiveness as a live Gemini check that is still required before any release. It concerns the preamble, not the detector. The design document says the same at lines 1080 and 1460 ("Not verified").
- **Manual review.** The investigation of 2026-12-01 read all 28 effectiveness-vocabulary lines in the four live documents and found no unqualified effectiveness claim. This is a manual assessment. It was not run as a logged check, and it is not automated verification.
- **Why the result stays FAIL.** The check cannot reliably tell an outstanding verification requirement from an unsupported effectiveness claim, and the same or an equivalent statement can produce different results because of neighbouring-line wording: line 1441 is flagged, while, by reading the check's pattern, the equivalent statement at line 1460 passes only because the next line happens to contain "no".
- **What the exception is not.** It does not show that the detector is effective. It does not accept RR-1 to RR-8 or DP-9. It does not approve the exact detector expressions or matching semantics. It does not establish release readiness.
- **History.** The entries "PASS (one line reviewed by hand)" (section 10.3) and "closed: PASS" (section 11.3, earlier text) are historical manual entries and are superseded by this disposition; they were not deleted.
- **Not adopted.** Option C (clarifying what V7-15 verifies) was not adopted and the script and its criteria were not changed. A future task may separately consider clarifying the criterion, and how the manual review is logged, before V7-15 is repeated at Stage 8.

**The two Stage 4 documents: approved for the future documentation commit scope.**

| Candidate (untracked) | Status of the content | Scope status |
| --- | --- | --- |
| `docs/pubchem/H3_STAGE4_CORPUS_MEASUREMENT_PLAN.md` | historical; `WAIVED / NOT EXECUTED`; waiver notice intact | `OWNER APPROVED FOR FUTURE DOCUMENTATION COMMIT SCOPE — NOT STAGED` |
| `docs/pubchem/H3_STAGE4_EXECUTION_READINESS.md` | historical; `WAIVED / NOT EXECUTED`; waiver notice intact | `OWNER APPROVED FOR FUTURE DOCUMENTATION COMMIT SCOPE — NOT STAGED` |

Their inclusion is for historical traceability and to explain the Stage 4 waiver. Both remain historical and not executed. The approval authorizes no Stage 4 execution and no corpus measurement, and it does not authorize staging or committing them: actual commit inclusion needs a separately authorized commit operation. Neither document was changed. The other candidates of the proposed scope (the nine modified tracked files and this record) are `PROPOSED — OWNER APPROVAL PENDING — NOT STAGED`; whether this record itself is committed is still an open owner decision. *(Historical snapshot: the Stage 4 documents, this record and the nine files were committed in `e84dc0c` and `baed956`; section 11.13.)*

**Decisions preserved.**
- **H3-0: Option A.** H3-0 stays `OPEN / OWNER DECISION REQUIRED`. Narrowly scoped repository finalization is permissible when separately authorized. The four detector expressions and their matching semantics are not thereby approved, and no final-acceptance or release-readiness claim is permitted.
- **Evidence location.** The owner confirmed `D:\Kendi Projelerim\molecule-h3-evidence\stage7\` as the accepted current Stage 7 evidence location. It is the owner's confirmed local evidence location: outside the repository, not a portable repository path, on the same machine and drive as the repository, and not an independent backup. Other clones or machines should not be expected to contain it, and its manifest and hashes are historical records (section 0, "Local paths"). Its manifest is unchanged by this record; snapshots taken before this edit are in `pre-v715-exception-snapshots\` (not listed in that manifest).
- **Merge-candidate worktree.** The owner instructed that it be preserved unchanged; nothing in it was touched.
- **Unchanged:** RR-1 to RR-8 `OPEN / NOT ACCEPTED`; DP-9 `NOT ACCEPTED`; Stage 4 `WAIVED / NOT EXECUTED`; Stage 6 the existing v1 scope only, no new patterns; V7-10, V7-13 and V7-16 remain the owner-approved exceptions of SR-4; Stage 8 was `NOT STARTED / NOT AUTHORIZED` when this was recorded; at Step 8.4 its status was updated to `LIMITED ACCEPTANCE REVIEW IN PROGRESS — FINAL ACCEPTANCE NOT GRANTED; STAGING, COMMIT AND PUSH NOT AUTHORIZED` (a dated snapshot of that step; the current state is in section 11.13).

### 11.11 Owner decisions recorded for Stage 8, Step 8.2 (2026-12-01)

These are documentation and planning decisions. They authorize no staging, commit, push, merge, branch operation or release, and they do not grant final H3 acceptance. No state-changing Git operation was performed to record them; read-only Git inspection was used.
- **D1, eight-compound observation.** Clarified in section 5 ("The eight-compound observation"). The design document's own passages were not changed at Step 8.2 (they were qualified in Step 11, section 11.13).
- **D2, corrections.** The section 8-A chronology (Stage 7 execution on 2026-11-30, the V7-15 exception on 2026-12-01); V7-15 added to the exception lists in `README.md` row 24 and the design document's H3 scope paragraph; the RR-8 row; the local-path clarification (section 0, "Local paths", and sections 10.2, 11.9 and 11.10); the design document's stale "uncommitted" wording in its chat-integration status (that integration is committed on its branch and merged into `main`, as `README.md` records); and the Git-operation wording in sections 11.10 and 12. The "uncommitted" entries for the Tranche A rows (design stage inventory and section 3 row 5) were kept, because the Tranche A changes were uncommitted at that step (the later state is in section 11.12).
- **D3, H3-0.** Option A is preserved. H3-0 stays `OPEN / OWNER DECISION REQUIRED`. The exact detector expressions and matching semantics are not approved.
- **D4, commit strategy.** Option B, separate documentation and source/test commits, on `main`. These are planning decisions only. The proposed manifest is not approved by them: only the two Stage 4 documents are approved for the future documentation commit scope (section 11.10); every other file remains subject to the owner's review. Remote synchronization has not been verified, and no branch operation was performed.
- **D5, verification.** Only V7-14, V7-15 and V7-17 were re-run, once, after these corrections. Their outputs are kept in the session scratchpad: this step was not authorized to change the evidence directory, so they are not preserved there. The results are reported to the owner and are not recorded in this section. If V7-15 prints the known failure, its disposition stays `AUTOMATED FAIL — OWNER-APPROVED EXCEPTION`; a different or additional failure would be reported separately and is not covered by that exception.

### 11.12 Status as of the preparation of Commit 1 (Step 8.7A, 2026-12-01)

**Historical snapshot (Step 8.7A, 2026-12-01); the current state is in section 11.13.** This subsection stated the Git and authorization state at that step. It superseded the status wording of Steps 8.3 and 8.4 where they differed. That wording ("staging, commit and push not authorized"; "nothing is staged, neither commit exists") described its own time accurately and is kept as a dated snapshot in sections 8, 11.6, 11.10, 11.11 and 12.
- **Commit 2 (source and tests): created.** `e84dc0cbd9902287c0ae896aced14f03ef0e6e3d` on `main`, parent `3f6fac3715bc1e20db592325eda2f268a8c20fb9`. Six files, +453/−4: `gemini-context.ts` and `gemini-request.ts` (comment-only changes) and the four test files (added cases only). The detector was not touched. The commit has not been re-tested on its own.
- **Commit 1 (documentation): not yet created when this record was written.** The owner has authorized staging and creating it for its planned six-file manifest only: this record, `PHASE3_GEMINI_DESIGN.md`, `README.md`, `THREAT_MODEL.md` and the two Stage 4 documents (which remain `WAIVED / NOT EXECUTED`). That is to be carried out in a separately instructed step. This record is part of that manifest, so it describes the state before its own commit.
- **Push: not performed.** The owner authorized pushing both commits together to `origin/main`, only after both have been independently verified, in a separate step.
- **Not authorized:** fetch, pull, rebase, merge, force-push and release. Remote synchronization is `NOT VERIFIED`.
- **Unchanged:** final H3 acceptance `NOT GRANTED`; H3-0 `OPEN / OWNER DECISION REQUIRED` (Option A); RR-1 to RR-8 `OPEN / NOT ACCEPTED`; DP-9 `NOT ACCEPTED`; Stage 4 `WAIVED / NOT EXECUTED`; Stage 6 the existing v1 scope only, no new patterns; Stage 7 `CLOSED WITH EXPLICIT EXCEPTIONS`; V7-15 `AUTOMATED FAIL — OWNER-APPROVED EXCEPTION`; D9 pending and a production-release blocker.

### 11.13 Final H3 technical acceptance (owner decision package, recorded 2026-12-01)

This subsection records the owner's final technical acceptance decision and states the current status of H3. It was recorded on 2026-12-01 from the owner's instruction for this documentation step. No separate approval date, meeting, reviewer, signature or approval artifact is recorded or invented. It is a documentation record only: it accepts no residual risk, grants no legal or privacy clearance, and authorizes no production release.

**Current status (2026-12-01).**
- Engineering workstream: `CLOSED WITH EXPLICIT EXCEPTIONS`.
- Final H3 technical acceptance: `ACCEPTED WITH EXPLICIT EXCEPTIONS`.
- H3-0: the retained v1 implementation is accepted; the exact expressions and matching semantics are `NOT SEPARATELY OWNER-APPROVED`.
- RR-1 to RR-8: `OPEN / NOT ACCEPTED`. DP-9: `NOT ACCEPTED`.
- Stage 4: `WAIVED / NOT EXECUTED — OWNER-APPROVED EXCEPTION`. Stage 6: `NOT PURSUED`. Stage 7: `CLOSED WITH EXPLICIT EXCEPTIONS`.
- D9: `PENDING — PRODUCTION RELEASE BLOCKER`. Production release: `NOT APPROVED`.

**Owner decisions incorporated.**
1. **H3-0.** "Owner-approved technical acceptance of the retained v1 detector implementation. The four exact detector expressions and their detailed matching semantics remain not separately owner-approved. This acceptance does not constitute individual approval of those expressions." The historical Option A record (sections 6.3 and 11.10) is preserved as history and was not rewritten. This entry is the current decision: exact-expression approval is not a prerequisite for this technical acceptance.
2. **RR-1 to RR-8.** All eight stay `OPEN / NOT ACCEPTED`. The owner granted technical acceptance with these residual risks remaining open. Their descriptions, mitigations and limitations (section 6.4) are unchanged. No effectiveness, false-positive or false-negative rate is established.
3. **DP-9.** `NOT ACCEPTED`. Final technical acceptance is not DP-9 acceptance.
4. **CI.** A completely green CI run is not a prerequisite for this technical acceptance. The actual CI results are recorded below, with the pre-existing baseline failures kept apart from the one H3-related regression, and skipped jobs are not reported as passes.
5. **Stage 4, Stage 6 and Stage 7.** The existing exceptions are preserved and nothing is converted to a pass: Stage 4 `WAIVED / NOT EXECUTED — OWNER-APPROVED EXCEPTION`; Stage 6 `NOT PURSUED`; V7-10 and V7-13 `WAIVED / NOT EXECUTED`; V7-15 `AUTOMATED FAIL — OWNER-APPROVED EXCEPTION`; V7-16 `NOT VERIFIED`; V7-12 project-wide lint failed with 46 findings (22 errors, 24 warnings), under its scoped exception.
6. **D9.** `PENDING — PRODUCTION RELEASE BLOCKER`. No legal or privacy clearance has been given.
7. **Production release.** No authorization is granted. The technical acceptance is separate from production release approval.

**CI evidence (read from GitHub Actions; dated supplementary observation; no exception status changed).**
- **Run `46619974925`** (workflow `tests`, event `push`, branch `main`), head SHA exactly `d57546a2eacb572e8a7c097d903383bd1a389064`: conclusion **`failure`**.
- **Four H3 test files passed**: `gemini-context.test.ts` 106 tests, `chat-route.test.ts` 63, `chat-shared-infra.test.ts` 31, `instruction-detection.test.ts` 153: **353 tests**, the same count as the local Stage 7 run. The PubChem unit set passed (18 of 18 files) and the `unit` project passed (65 of 65 files).
- **Web job: failure.** 9 failed tests, which match the 9 failures of the pre-H3 baseline run `46267158033` (commit `3f6fac3`). They are pre-existing and are not H3 regressions.
- **Service job: failure.** 1 failed test, a worker-log test that also failed on the baseline run. Pre-existing, not an H3 regression.
- **`lint (non-blocking)`:** reported 46 problems (22 errors, 24 warnings), the same count as the local V7-12 run. It does not block the run through `continue-on-error`, and it is not clean.
- **Skipped, not passed:** `next build` and the bundle budget, and the jobs `e2e` and `e2e production build`.
- **Runtime:** CI used Node 24.22.3 (local required version 24.22.2).
- **Database-backed suites:** `tests/api/chat.pubchem-billing.test.ts` passed (19 tests) in CI against a PostgreSQL 18 service container. This is supplementary evidence only.
- **README regression.** The previous run `46607188070` included the docs-link regression (the three H3 documents added by `baed956` were not linked from the root `README.md`); `d57546a` added the links. The previous docs-link regression no longer appears among reported failures; the available CI output is consistent with the fix, but does not provide an explicit individual passing line. The failed-test count of that test file dropped from two to one.

**Eight-compound observation.** Eight named compounds were observed once. The observation is not representative, is not a corpus measurement, and establishes no population false-positive rate and no general detector effectiveness. The design document's passages that could read otherwise were qualified on 2026-12-01; the historical observation was kept.

**Git history, with the earlier snapshots reconciled.** `e84dc0c` (source and tests), `baed956` (documentation) and `d57546a` (root `README.md` links) are committed on `main` and pushed to `origin/main` by normal pushes. The wording in sections 11.6, 11.7, 11.10 and 11.12 that describes a pending Commit 1, an unperformed push, or untracked and unstaged Stage 4 documents is a dated snapshot. The Stage 4 documents are committed.

**The acceptance ledger (section 8).** The ledger was written for a Stage 8 in which every criterion passes. The owner's decision is a technical acceptance with open risks and exceptions, so the ledger is not marked all-passed. On 2026-12-01 three items were updated because the decision and the record satisfy them: B2 (exact-expression approval is not a requirement of this acceptance), A5 (all blockers and exceptions are listed here) and C2 (the three documents were committed). A4, B1 and the other previously checked items keep their state. The remaining items were not re-evaluated in this step and keep their earlier state, including the item requiring explicit owner release approval, which is not given.

**Consolidated exceptions and open items.**
- **Exceptions in force:** Stage 4 waived; V7-10 and V7-13 waived; V7-16 not verified; V7-15 automated FAIL; V7-12 project-wide lint failed; exact expressions not separately approved; the latest CI run failed (not a prerequisite of this acceptance).
- **Residual risks not accepted:** RR-1 to RR-8; DP-9.
- **Production-release blockers:** the D9 privacy and legal review; owner decisions on residual risk; a live, non-production Gemini check; native-speaker review of the machine-translated strings; browser verification; a production build (the CI build step was skipped); the database-backed chat and billing suites with explicit authorization (supplementary CI evidence exists; whether it satisfies the requirement is an owner decision); the Phase 2 gates, unchanged by this record; and a separate release approval.
- **Not authorized:** production release, fetch, pull, rebase, merge and force-push.

## 12. Document control

Written 2026-11-30 from a read-only inspection of the worktree at HEAD `3f6fac3`. The only changes made by this task are documentation: this record, short additive
edits to the design document, the README and the threat model, and status notices on the two Stage 4 documents. No source, test, package or configuration file,
no commit, no staging, and no external access. Section 10 and the records of SR-1 to SR-3 were added later on 2026-11-30: the limited Stage 7 run executed local, database-free commands (test runner, TypeScript, ESLint) that read the source and wrote only tool caches, with no external service contacted. Section 11 (the Stage 7 closure record, with the owner decision SR-4) was added afterwards without running, building or connecting to anything. Nothing in this record is a risk acceptance, and Stage 8 was not started and not authorized when section 11 was added (at Step 8.4 its status was `LIMITED ACCEPTANCE REVIEW IN PROGRESS — FINAL ACCEPTANCE NOT GRANTED; STAGING, COMMIT AND PUSH NOT AUTHORIZED`, a dated snapshot; its current state is in section 11.13). On 2026-12-01 a documentation-only reconciliation labelled the historical Stage 7 statements in sections 6.3, 7, 8 C, 10.3, 10.6, 10.7 and 11.3, aligned the design document's Stage 7 inventory row and its H3 scope paragraph, and recorded where the evidence copy is kept (section 11.9). The only command run was the existing V7-14, V7-15 and V7-17 documentation check. A second 2026-12-01 record (section 11.10) added the owner's decisions on V7-15, the two Stage 4 documents, H3-0 Option A, the evidence location and the merge-candidate worktree as documentation only: no check, test or build was run and no state-changing Git operation was performed (read-only Git inspection was used), and the verification script and all logs are unchanged. A third 2026-12-01 record (section 11.11, Stage 8 Step 8.2) made the corrections listed there and re-ran only the V7-14, V7-15 and V7-17 documentation check. A fourth 2026-12-01 record (Stage 8 Step 8.4) applied the owner-approved corrections to the Stage 8 status wording and the D9 statement, fixed the README table and date, and recorded the commit order as a planning decision; no check, test or build was run and no state-changing Git operation was performed (read-only Git inspection was used). A fifth 2026-12-01 record (Stage 8 Step 8.7A, section 11.12) reconciled the Git and authorization status wording after Commit 2 was created; it was a documentation edit only, with no check, test or build, no staging or commit, and no push or fetch. A sixth 2026-12-01 record (Step 11, section 11.13) recorded the owner's final H3 technical acceptance decision, reconciled the dated Git snapshots and added the CI evidence of run `46619974925`; it was a documentation edit only, with no code or test change, no check, test or build, no staging, commit, push or fetch, and no workflow trigger.
