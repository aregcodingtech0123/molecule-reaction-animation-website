# H3 Stage 4 — Execution readiness and owner decision package

**`PLANNING — NOT EXECUTED — READ-ONLY DOCUMENTATION RESEARCH ONLY (§19.4) — NO PUBCHEM DATA ACCESS AUTHORIZED`**

*Updated 2026-11-30 (section 20): the owner approved read-only documentation research limited to §19.4. No PubChem record, property or API request, no download, no seed or CID generation and no corpus work is authorized.*

**SCOPE REVISION 2026-11-30 — THIS REPORT IS NOW HISTORICAL (`WAIVED / NOT EXECUTED`).** The owner waived Stage 4 (`H3_SCOPE_REVISION_AND_CLOSURE_PLAN.md`). This report and its owner decision package (sections 18 to 20, the 45-line sheet and authorizations A1 to A11) are kept as history. None of their open decisions will be executed, and nothing in them was an approval to collect data or a measurement result. The research and retention decisions of 2026-11-30 recorded below would apply only if Stage 4 were reinstated by a new owner decision. The text below is the original, unchanged apart from this notice.

**Date written:** 2026-11-30 · **Stage 4 execution: `NOT AUTHORIZED`** · **Readiness verdict: `NOT READY TO EXECUTE`**

**Purpose.** This report inspects whether the Stage 4 corpus measurement described in
[H3_STAGE4_CORPUS_MEASUREMENT_PLAN.md](H3_STAGE4_CORPUS_MEASUREMENT_PLAN.md) could start, lists what is missing, and gathers
every open owner decision in one place with a recommendation. **It is a planning document only.** Writing it did not touch
PubChem or any other external source, generate a CID, sample, collect or measure anything, write a candidate expression, create a
script, or change source, tests, packages or configuration. **A recommendation in this report is not a decision**, and nothing here
authorizes any later step. Every decision stays with the owner (`OWNER DECISION: PENDING — NOT APPROVED` unless a section says it was
already approved).

## 0. How to read this document

| Label | Meaning |
| --- | --- |
| `VERIFIED (repo)` | checked in this repository during this task, with a file and line reference |
| `OWNER-APPROVED` | approved by the owner in an earlier step (Stage 2 record or plan design D4-1 to D4-5) |
| `RECOMMENDATION` | this report's suggestion; not a decision |
| `UNVERIFIED` | not checked here; needs research, a probe or a test before it may be relied on |
| `NEW` | surfaced by this readiness review; not yet in the plan's decision register (plan section 16.2) |

Four different kinds of work are kept apart throughout, because they need different approvals:

| Kind | Meaning | Example |
| --- | --- | --- |
| **Repo-checkable** | can be established by reading this repository | the detector has no imports |
| **External research** | needs reading documentation or data outside the repository | the PubChem data-use terms |
| **Owner approval** | a choice only the owner can make | the seed value |
| **Legal review** | a question the owner may need qualified advice on | whether raw records may be stored or quoted |

## 1. Executive summary

- **Stage 4 cannot start.** All five plan design decisions (D4-1 to D4-5) are approved, but **nineteen decisions in the plan's register
  (section 16.2) are still open**, and this review adds **two new decision items** (D4-B5, section 5.8, and D4-X1, section 10.3) and
  sharpens two existing ones (D4-A4, section 4.5, and D4-A5, section 6). Four prerequisites are open
  (P1 frame bound, P2 response semantics, P3 data terms, P4 curated sources); P5 (authoritative Unicode comparison) blocks Stage 6
  only. Nothing external has been done: no PubChem access, no research, no CID list, no tooling.
- **Most of the preparation needs no PubChem access.** The owner can settle the seed policy, budgets, stop rules, storage, reviewers
  and tooling location now. Only P1, P2, P3 and P4 need external reading or retrieval, and each can be authorized separately and
  narrowly.
- **Three findings that were not visible in the plan**:
  1. **R2 may be nearly empty unless a second existence signal exists.** The plan counts 3,500 verified existing records (R1 + R2).
     A record that exists but has none of the eight properties may look the same as a nonexistent CID (a CID-only row). If so, R2
     cannot be told from R3, E2 and E3 would be biased upward, and the 3,500 target cannot honestly count such no-value rows (sections 6 and 18.1).
  2. **Population B has no request budget.** Every frozen candidate must be retrieved, including ones the connectivity restriction
     later drops, and name resolution costs one request per name. The plan bounds only Population A's requests (section 5.8).
  3. **The DP-4 counter covers only eligible fields.** It does not yet account for tag characters in over-length, wrong-typed or
     other present string values (section 10.3). This needs an owner-approved plan amendment; this task did not edit the plan.
- **Update 2026-11-30 (section 18).** The three new issues (R2, D4-B5, D4-X1), the PRNG recommendation and the budget arithmetic are
  analysed, and every open decision has an approval field that is `NOT APPROVED`. Verdict: `NOT READY — OWNER DECISIONS REMAIN`. The
  budget analysis corrects an earlier statement: 3.5% is the point where the **expected** number of records equals the target (about a 50% chance of completing), not a guarantee. A later arithmetic audit (section 18.5) confirmed every figure, clarified the units (10 CIDs per request), and showed that with a 5% retry or split overhead 3.6% gives about 11%, not 95%.
- **Update 2026-11-30 (section 19, Phase 1 gate).** The decision register was reconciled with the measurement plan (no contradiction with
  DP-1 to DP-10 or D4-1 to D4-5; fourteen differences to settle, six more plan amendments proposed), the sampling construction, seed
  policy, attempt accounting, retry handling and Population B counting rules are specified for approval, and every independent decision
  is in the Owner Approval Sheet (45 lines, all `NOT APPROVED`). No second existence signal could be established from the repository.
  A split-batch arithmetic slip in the earlier text was corrected (up to 10 extra attempts, not 9).
- **Update 2026-11-30 (section 20).** The owner decided: 30-day raw-data retention, no initial legal review, read-only research limited to 19.4, the S3
  approach (95% one-sided hypergeometric upper confidence bound), and no reviewer yet. The research found one readable page (NCBI policies); the PubChem
  documentation pages are rendered by the browser and returned no text, so the frame bound, response semantics, PubChem limits and citation rules remain
  `EVIDENCE REQUIRED`. Verdict: `NOT READY` (owner decisions and evidence remain). Next uncompleted stage: Stage 4 itself.
- **No residual risk is accepted** (DP-9). Stage 4 evidence is evidence only: it authorizes no detector change and accepts no risk.

## 2. Verified repository baseline

Read-only inspection on 2026-11-30.

| Item | State |
| --- | --- |
| Worktree | `D:\Kendi Projelerim\molecule-main-verify-wt` |
| Branch / HEAD | `main` / `3f6fac3715bc1e20db592325eda2f268a8c20fb9`; 0 ahead and 0 behind `origin/main` |
| Node.js | `v24.22.2` (absolute path to the installed binary; `package.json` engines `>=24 <25`; CI uses a floating `24`) |
| Modified, unstaged | nine Tranche A files, +631/−20: `docs/pubchem/PHASE3_GEMINI_DESIGN.md`, `docs/pubchem/README.md`, `docs/security/THREAT_MODEL.md`, `src/lib/pubchem/gemini-context.ts`, `src/lib/pubchem/gemini-request.ts`, `tests/unit/pubchem/chat-route.test.ts`, `chat-shared-infra.test.ts`, `gemini-context.test.ts`, `instruction-detection.test.ts` (before this report; this task adds one README row, section 17) |
| Untracked | `docs/pubchem/H3_STAGE4_CORPUS_MEASUREMENT_PLAN.md`; and now this report |
| Staged / stashed | 0 / 0 |
| Detector | `src/lib/pubchem/instruction-detection.ts`, version `1`, unchanged, **no imports** (`VERIFIED (repo)`: no `import` or `require` line) |
| Tranche A tests | 71 new tests; all passed on Node 24.22.2 in the Stage 7a run (earlier; **not re-run in this task**) |
| Original checkout | `D:\Kendi Projelerim\molecule-reaction-animation-website`, branch `feat/pubchem-phase3-chat-integration` at `7021864`, untouched; only the user's untracked `database/verification/` and `merge-test-records.txt` |

**Repository facts the plan depends on** (`VERIFIED (repo)`):

| Fact | Where |
| --- | --- |
| Schema CID limit 2,147,483,647 (an `xs:int` limit, not a record count) | `src/lib/pubchem/constants.ts:86-87` |
| 10 CIDs per lookup; 4 requests per second; 1 MiB JSON cap; 8 s deadline; 2 attempts | `constants.ts:85`, `:94`, `:80`, `:74`, `:76` |
| Documentation read on 2026-11-27 cites "not more than 5 requests per second" and a 30 s server limit | `constants.ts:4-8` |
| Production client requests all 18 property tags, so it cannot be reused unmodified for an eight-tag collection | plan section 3 (`client.ts:320`) |
| Unknown CID answered HTTP 200 with a CID-only row: **one** observation, 2026-11-27; the JSON Fault shape was never seen live | `tests/fixtures/pubchem/responses.ts:6-14, 20-24`; `client.ts:330-338` |
| Public-data statement is limited to a fixture header ("PubChem data is public") | `tests/fixtures/pubchem/phase3-sample.ts:8` |
| Existing legal questions about licences and attribution are open | `docs/seo/LEGAL_REVIEW_QUESTIONS.md:66`; `docs/pubchem/DECISION_PRIVACY_DISCLOSURE.md:85` |
| No `tsx` at the repository root; existing TypeScript scripts borrow the one under `services/auth-billing-service` | `package.json` scripts `check:config`, `check:launch-content` |

## 3. Existing approved decisions (not to be re-opened)

| Decision | Content | Standing |
| --- | --- | --- |
| DP-1 | v1 baseline; OVR-a and ROLE-a may be **evaluated** after corpus evidence exists; no expression approved | `OWNER-APPROVED` (direction) |
| DP-2, DP-5, DP-6 | NFKC, `i` flag, fixed order, first match wins, whole-field withholding, fail closed | `OWNER-APPROVED` |
| DP-3 | a versioned static list is to be **evaluated**; authoritative comparison outstanding | `OWNER-APPROVED` (direction); comparison open |
| DP-4 | fields with tag characters (U+E0000–U+E007F) should be withheld | direction only; **not implemented**; Gemini behaviour untested |
| DP-7a / 7b | no match logging; a fixed reason-code approach may be considered | `OWNER-APPROVED` (direction) |
| DP-8 | keep the 10,000-character cap; Unicode 17.0 / ICU 78.3 are local observations; 18-unit NFKC expansion is no performance guarantee | `OWNER-APPROVED` |
| DP-9 | no residual risk accepted | `OWNER-APPROVED` |
| DP-10 | 5,000-compound sample, two separate populations, no collection yet | `OWNER-APPROVED` (direction) |
| D4-1 | Population A 3,500 (verified existing records, R1 + R2, plan 4.4); Population B 1,500 | `OWNER-APPROVED` — plan design only |
| D4-2 | seeded uniform sample without replacement over a defined frame | `OWNER-APPROVED` — direction only |
| D4-3 | DP-4 measured as a separate counter; never counted as a v1 match | `OWNER-APPROVED` |
| D4-4 | connectivity-layer restriction kept; exclusions visible; no automatic reallocation | `OWNER-APPROVED` |
| D4-5 | the plan document and its README row | `OWNER-APPROVED` |

None of these authorizes execution, data access, tooling, implementation, acceptance or commit.

## 4. Population A readiness

### 4.1 Summary

| Element | Status | Gap |
| --- | --- | --- |
| Target | 3,500 verified existing records (R1 + R2), `OWNER-APPROVED` | none, but see 4.6 and section 6 |
| CID frame bound `N` | `UNRESOLVED` | P1: no authoritative dated bound exists in the repository |
| PRNG | `UNRESOLVED` | one algorithm and its exact byte layout (4.3) |
| Seed policy | `UNRESOLVED` | format, who, when, recording, change rule (4.4) |
| Draw and request budgets | `UNRESOLVED` | options in 4.5; the accounting rule is missing |
| Stop conditions S1–S7 | `UNRESOLVED` | proposed in plan 4.8 |
| Record-existence semantics | `UNVERIFIED` | P2; section 6 |
| Permanent failures | `UNRESOLVED` | proposal exists |

### 4.2 CID frame upper bound (D4-A1, P1)

**What the repository says.** The only maximum is `maxCid = 2,147,483,647`, commented as the `xs:int` bound of the schema
(`constants.ts:86-87`). It is a **type limit used for input validation**, not an observed or published PubChem maximum, and says
nothing about how many CIDs are assigned. The one live observation involving it (2026-11-27) is that PubChem answered CID
2,147,483,647 with HTTP 200 and a row holding only the CID (`responses.ts:20-24`).

**Is a bounded range defensible?** Yes, under conditions. A frame `1..N` is defensible if (a) `N` is a published, dated upper bound on
assigned CIDs, (b) results are described as "CIDs `1..N` at the snapshot date" and not as all of PubChem, and (c) CIDs assigned
later are stated to be outside the frame. Using the schema limit is also valid (the frame then contains every possible CID) but
inefficient: nearly every draw would be a nonexistent CID, which is a cost in requests, not a bias. An `N` that is too small
silently excludes records; an `N` that is too large costs requests. Gaps inside `1..N` are handled by rejection sampling.

**What an authoritative source would need to be.** A source maintained by PubChem or NCBI that states either the highest assigned
compound CID or a compound count, with a date. Which such source exists, and whether CIDs are assigned monotonically (which decides
whether the highest CID is a safe upper bound), is `UNVERIFIED`.

**Metadata that must accompany the frame:** source name and exact URL; retrieval date and time (UTC); what the figure is (highest
CID, count, or an estimate); any snapshot or release identifier; whether it covers every existing CID; the SHA-256 of the saved
evidence note; the name of the person who recorded it.

**Recommended procedure (nothing done; the actual bound stays `UNRESOLVED`):**
1. The owner authorizes external research naming the pages to read (authorization A2, section 13).
2. A dated evidence note records the figure and its source.
3. The owner sets `N` to the published highest assigned CID, or to a published upper bound, and freezes it with its date.
4. The pilot reports the existence rate by CID band, to show whether gaps are concentrated.
5. `N` is never changed after any data has been seen.

### 4.3 PRNG algorithm (D4-A2)

Requirements: seedable and reproducible; the same ordered draw list on any machine and runtime; a documented algorithm with public
test vectors; an unbiased mapping to integers; a short, exact specification that someone else can re-implement.

| Option | Reproducible | Cross-runtime stability | Documentation and vectors | Bias control | Assessment |
| --- | --- | --- | --- | --- | --- |
| `Math.random` | no, cannot be seeded | no | none | n/a | rejected |
| MT19937 | yes | yes | published vectors | needs a mapping step | large state, 32-bit seeding, weaker statistical quality than newer generators; no benefit here |
| xoshiro256** seeded by SplitMix64 | yes | risky: needs exact 64-bit wrap and rotate (`BigInt` in JavaScript); a port error changes every draw | reference code and vectors from the authors (`UNVERIFIED` here) | needs a rejection step | good generator, higher re-implementation risk |
| PCG64 | yes | risky: several variants exist (for example the DXSM change in some libraries) and 128-bit arithmetic | variant-dependent | needs a rejection step | ambiguity between libraries |
| HMAC-SHA-256 in counter mode | yes | **strong**: standardized primitive available in every mainstream runtime | public HMAC and SHA-256 test vectors (for example RFC 4231; not fetched here) | rejection on 64-bit words | **recommended** |

**Recommendation (not a decision): HMAC-SHA-256 in counter mode.** The seed is the 32-byte key; the message is a fixed-width
big-endian counter starting at zero; each output block (32 bytes) is read as four unsigned 64-bit words. Why: it uses a
standardized primitive with public vectors in every runtime (Node's `node:crypto` needs no dependency), so an independent
re-implementation in another language reproduces the stream byte for byte, and there is no hand-written 64-bit arithmetic to get wrong.
Speed is irrelevant at this scale. The cost is that it is a pseudorandom-function construction chosen for this purpose and not a
conventional named PRNG, so the plan must specify the byte layout exactly.

**Mapping to `1..N`:** read a 64-bit word `v`; if `v` is at or above the largest multiple of `N` that fits in 64 bits, discard it
and read the next word; otherwise the draw is `(v mod N) + 1`. This removes modulo bias.

**Without replacement:** read the stream in order and discard any value already drawn (counting the discards). The first `k`
distinct values of an independent uniform stream form a uniformly random ordered sample without replacement, so the draw list is
simply the stream with repeats removed. The complete ordered list is generated and hashed before any retrieval (plan 4.3).

**What must be frozen in the plan:** the byte layout, the counter width and start, the labels, the mapping, and a set of test
vectors made with a **synthetic** test seed (never the real seed), reproduced by a second independent implementation.
**No seed and no CID value is generated here.**

### 4.4 Seed policy (D4-A3)

| Aspect | Recommendation (not a decision) | Alternative |
| --- | --- | --- |
| Format | one 256-bit **master seed**, written as 64 lowercase hex characters; the pilot, main and Population B-order seeds are derived from it with fixed domain labels (for example `pilot`, `main`, `popB-order`) through the same keyed hash (or by placing the label in the message of a single stream; the specification must pick one: 19.2.1 is the single current proposal, label in the message, and sub-seed derivation is the alternative at sheet line 4), so exactly one value is recorded | three independent seeds, recorded separately |
| Generation | 32 bytes from the operating system's cryptographic random source, generated **once**, after the plan hash is frozen and before the draw manifest exists | an owner-chosen value; or a value derived from the hash of the frozen plan (verifiable, but ties the seed to the exact plan text) |
| Who selects | the owner; the AI agent does not choose or generate the real seed | the owner may delegate generation to the tool in a dedicated step the owner runs and records |
| When frozen | before the draw manifest is generated, and recorded in the owner's written authorization | at the plan-hash freeze |
| How recorded | the manifest, the owner's authorization text, and the plan-hash record; the seed is not secret, because the draw list must be reproducible | also the SHA-256 of the seed, as a cross-check |
| Changes | **not permitted** once any retrieval has started, except as below | none |
| Operational failure | a **defect in the draw generator or the tool, found before any outcome data influenced a choice**, voids the whole draw list: a new seed is recorded in advance, and every seed used and the reason are reported. **Interruptions** (network loss, rate limiting, a crash) are **not** reasons to reseed: the draw list is fixed and the run resumes from its recorded position | any reseed needs a new owner decision |

**Selective-choice safeguard.** A seed is never replaced because of the composition of a sample or because of detector results.
Failed CIDs are not replaced individually (plan 4.8). All seeds ever used are reported, including voided ones.

### 4.5 Draw and request budgets (D4-A4, D4-A6)

**Inputs from the repository** (`VERIFIED (repo)`): batches of up to 10 CIDs (`constants.ts:85`); the project's 4 requests per second
(`constants.ts:94`) against the documented limit of 5 per second and 30 s server limit read on 2026-11-27 (`constants.ts:4-8`);
one retry for 503 and 504 only (`maxAttempts` 2, `constants.ts:76`); a 1 MiB cap per JSON response (`constants.ts:80`); an 8 s
deadline per attempt (`constants.ts:74`). A batch over the cap is split into single-CID requests (plan 12), so a few outlier
batches can multiply requests. Transient failures (503, 504, timeouts) are retried once and then a later second pass; permanent
failures stay R5 and are not replaced.

**Units.** A request carries a batch of up to 10 CIDs (draws), so `10,000 attempts` is a nominal ceiling of `100,000 draws`, reached
only if no attempt is spent on retries or splits; `h` is the share of **drawn CIDs**. Section 18.5 defines every term and audits the
arithmetic.

**Minimum requests needed** for 3,500 verified existing records at a given existence share `h` of drawn CIDs (`3,500 / (h × 10)`;
assumes every existing record counts, no failures, no retries; `h` is `UNVERIFIED`):

| `h` | 50% | 20% | 10% | 5% | 3.5% | 2% | 1% |
| --- | --- | --- | --- | --- | --- | --- | --- |
| requests | 700 | 1,750 | 3,500 | 7,000 | 10,000 | 17,500 | 35,000 |
| time at 4 per second | about 3 min | about 7 min | about 15 min | about 29 min | about 42 min | about 73 min | about 2.4 h |

**Options** (owner decisions; the time column is requests ÷ 4 per second):

| Option | Pilot | Main cap (attempts / nominal draws) | Time at 4 per second | Mean reaches the target at `h` of about (a 50% point, not a guarantee; 18.5) | Comment |
| --- | --- | --- | --- | --- | --- |
| Small | 50 requests | 5,000 / 50,000 | about 21 min | 7% | a likely shortfall if `h` is low |
| **Plan default** | **50 requests (500 draws)** | **10,000 / 100,000** | **about 42 min** | **3.5%** | **recommended** |
| Large | 100 requests | 40,000 / 400,000 | about 2.8 h | 0.9% | more load on PubChem; only if the pilot shows a low `h` |

**Recommendation (not a decision):** the plan default, with three additions: (1) **every HTTP attempt** (first tries, retries and
splits) counts against the cap; (2) a **wall-clock cap** (for example 2 hours) as well as a request cap; (3) the pilot's caps and
seed are separate and pilot CIDs are excluded from the main stream. Stop conditions S1 to S7 (plan 4.8) apply; S3 stops a run that
cannot reach the target. Retries and splits use attempts and add no draws, so the real threshold for `h` is higher than the table (section 18.5: about 3.8% for 95% completion at 5% overhead, against 3.6% with none).

**Shortfall.** If a cap or stop condition ends the run first, the report states achieved R1 + R2, achieved R1, R3 to R6, draws,
requests and the stop condition, and does **not** change the target, extend the caps or reallocate (section 4.6).

### 4.6 Existence and the 3,500 reconciliation (F)

The owner-approved target is `R1 + R2 = 3,500`. R1 is existing and detector-evaluable; R2 is existing but not detector-evaluable;
**R3 to R6 never count toward the target** (R3 nonexistent or invalid, R4 deprecated or unavailable, R5 retrieval failure or
indeterminate, R6 unparseable). The reconciliation `drawn = R1 + R2 + R3 + R4 + R5 + R6` must hold exactly.

How the caps affect the outcome: a **lower request cap or a lower existence share** makes a shortfall more likely, because each
CID that is not R1 or R2 consumes a draw without advancing the target, and failed retrievals consume requests. A shortfall is
reported, never hidden: the target stays 3,500, the caps stay as approved, and no records are moved to Population B. Raising a cap
or changing the allocation needs a separate owner decision.

### 4.7 Readiness conclusion

Population A is blocked by D4-A1 to D4-A7 and by P1 and P2. Everything except P1 and P2 can be decided without external access.

## 5. Population B readiness

### 5.1 Nature

Purposive and descriptive; never pooled with Population A; no prevalence estimate (plan 5.1, E7). The target stays 1,500.

### 5.2 Source categories (D4-B1, P4)

Plan 5.2 lists categories that **could** be considered. **No source has been searched, named or verified here**, and no list is
invented. The table says only what **kind** of source would suit each category and what to check. "Likely" means a general
expectation, `UNVERIFIED`. User data and usage logs are **not** a permitted source; the in-repository molecule catalog is small and
carries no PubChem CIDs.

| Category | Kind of source that would suit | Identifiers likely | Name to CID resolution | Licensing and attribution concern | Selection bias | Duplication | Effect of the connectivity restriction |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Approved drugs | an official approved-drug listing of a regulator or pharmacopoeia | names (international non-proprietary or brand), sometimes registry numbers | likely needed | terms of each list unknown; government lists often open but not assumed | drug-like small molecules; one regulator's region | overlaps essential medicines and regulated lists; parents, salts and hydrates listed separately | drops same-skeleton variants with the same first key block; whether salts share it is `UNVERIFIED` |
| Essential medicines | a published list of an international health body | names | likely needed | terms unknown | a policy list, not exposure; smaller | mostly a subset of approved drugs | as above |
| Common laboratory reagents and solvents | open reference tables or textbooks; commercial catalogs only if their terms allow | names, registry numbers | likely needed; common names can be ambiguous | commercial catalogs may restrict reuse; open references preferred | vendor popularity and teaching habits | overlaps hazard and food lists | few stereoisomers; salts and hydrates possible |
| Food additives | an official additive register | additive numbers, names | likely needed; some entries are mixtures or classes with no single structure | terms unknown | regional regulation | overlaps lab reagents and drugs | removes stereoisomer variants |
| Widely taught biomolecules | curated textbook or database lists (amino acids, sugars, nucleotides, vitamins) | names | likely needed | terms unknown | teaching canon | enantiomer and anomer pairs | **removes most stereochemical variants by design**; this is the diversity cost that the plan states |
| Regulated or hazard-listed chemicals | an official chemical-control or hazard list | registry numbers, names | needed; whether a registry number can be resolved to a CID through PubChem is `UNVERIFIED` | list terms unknown | industrial and regulatory focus; some entries are mixtures or polymers | overlaps lab reagents | as above |
| PubChem's own curated collections | collections or classifications that PubChem itself publishes | CIDs likely | little or none | PubChem's terms (P3) and any depositor terms | reflects PubChem curation, not user exposure | overlaps every other category | as above |

Popularity signals, if any, must be public, dated and frozen. A signal is a selection criterion, not an exposure measure.

### 5.3 Recommended source-selection hierarchy (for D4-B1; not a decision)

1. **Identifier quality first.** Prefer sources that publish PubChem CIDs; then sources with a standard structural identifier that
   resolves to one CID deterministically; use names only when nothing better exists. A name that matches more than one CID is
   excluded as `ambiguous-name`, never resolved by choice (plan 5.3). A registry number is used only if resolution is verified.
2. **Open, citable sources first.** Prefer sources whose terms permit the use (P3, P4); a source with unclear terms is not used
   until the owner decides.
3. **One category per compound.** A compound found in several categories is assigned to the first category in a pre-registered
   order, so caps are not double counted; every other listing is recorded.
4. **Freeze before any lookup.** Each list is frozen with its retrieval date and checksum.

### 5.4 Inclusion and exclusion criteria (recommended)

| Rule | Detail |
| --- | --- |
| Include | a resolved, existing PubChem compound record (R1 or R2) from a frozen list, retained after the connectivity restriction; the unit of the 1,500 is stated in 5.8 |
| Exclude: `ambiguous-name` | a name matching more than one CID |
| Exclude: `unresolved-name` | no CID found |
| Exclude: `nonexistent-or-unavailable` | classified R3, R4, R5 or R6 |
| Exclude: `connectivity-duplicate` | same first InChIKey block as an already retained compound; the retained sibling's CID is recorded |
| Exclude: `category-cap` | the category already holds its cap (default 30%, 450) |
| Keep and flag `no-connectivity-key` | no usable `InChIKey`; counted separately (D4-B4 default) |
| Not allowed | user data or usage logs; any source added after freezing |

### 5.5 Connectivity-layer restriction and how exclusions are recorded

At most one retained compound per first 14-character block of the standard `InChIKey`; the second block carries stereochemical and
isotopic layers. It can exclude stereoisomers and isotopologues; whether **salts, charge states, hydrates or tautomers** share a first
block depends on how InChI encodes them, which is `UNVERIFIED` and is established from data. It reduces repeated near-identical
records and removes variation, so the sample does not represent PubChem's diversity.

**Every excluded candidate stays visible** in the exclusion manifest, with: source category and source list, original identifier
(name or CID), resolved CID, first key block, reason code, the retained sibling's CID, and **whether the second key block is the
same or different**. The manifest does **not** label an exclusion as "stereoisomer", "salt" or "isotopologue" from a name or a
guess; such a label is a later descriptive note, marked `UNVERIFIED`, and is not used in any rule. A sensitivity table reports v1
detector outcomes on excluded candidates separately, so the restriction cannot hide a match.

### 5.6 Shortfall without reallocation

If the restricted frame holds fewer than 1,500 records, Population B becomes a census of that frame and the shortfall is reported.
**No reallocation to Population A and no top-up from other sources** without a separate owner decision (D4-14).

### 5.7 Acceptance order within a block (D4-B3)

Default: a seeded random order per category from the Population B seed label (section 4.4). The retained record depends on that
order, so the order and seed are part of the manifest.

### 5.8 `NEW` — Population B budget and unit (proposed D4-B5)

The plan bounds Population A's requests but not Population B's. Population B costs one **name-resolution request per name** (the
recorded name lookup sends one name per request, `responses.ts:17`, endpoint `constants.ts:101`), plus property requests of up to
10 CIDs for **every** frozen resolved candidate, including those that 5.4 later excludes (plan 5.3 step 3). Illustrative arithmetic:
5,000 names take about 21 minutes at 4 requests per second before any property request. The plan also does not say whether
Population B's 1,500 counts retained **existing records** (as Population A's 3,500 now does). `RECOMMENDATION`: decide a Population B
request cap counted like D4-A4, and state that 1,500 counts retained existing records after the restriction, with the same R1 to R6
accounting.

### 5.9 Readiness conclusion

Population B is blocked by D4-B1 to D4-B4, the new D4-B5, and P4. Nothing has been researched.

## 6. Record-existence semantics (P2, D4-A5)

### 6.1 What the repository can and cannot establish

| Situation | Repository evidence | Status of the meaning | Interim class |
| --- | --- | --- | --- |
| HTTP 200 with a row holding requested properties for the CID | `normalize.ts` builds a record from it | strong positive evidence of an existing record, formally part of P2 | R1 or R2 only after the rule is verified; see the rule below |
| HTTP 200 with a **CID-only** row | **one** observation, 2026-11-27: an unknown CID answered this way (`responses.ts:20-24`); production treats it as "returned nothing usable" (`client.ts:330-338`) | **not** a verified rule; what an **existing** record with none of the requested properties returns is `UNVERIFIED` | R5 (indeterminate) |
| Requested CID with no row at all | `normalizePropertyTable` lists it in `notReturnedCids` (`normalize.ts:118-151`) | meaning `UNVERIFIED` | R5 |
| HTTP 404 | the client maps it to `NOT_FOUND` (`client.ts:211-212`); whether PubChem returns 404 for a nonexistent CID in a **property** lookup was **not observed** | the mapping is the code's choice, not verified PubChem behaviour | R3 only if verified, otherwise R5 |
| Deprecated, merged or otherwise unavailable CID | nothing | `UNVERIFIED`; R4 exists only if the source permits the distinction | R4 if distinguishable, else R3 or R5 |
| HTTP 503, 504, timeout | retried once for 503 and 504 (`maxAttempts` 2) | transient | R5 after retry and a later pass |
| Invalid JSON or UTF-8, response over 1 MiB, unexpected structure, a row for a CID that was not requested | `normalize.ts:133`, `constants.ts:80` | local parse failure | R6 |
| JSON Fault body | shape **never seen live**; fixtures are synthetic (`responses.ts:12-14`) | `UNVERIFIED` | R5 or R6 |
| HTTP 200 alone | does not prove a record exists (plan 6.3) | verified reasoning | not sufficient |

### 6.2 The consequence the plan does not yet draw

R2 is an existing record with no detector-evaluable field. If such a record returns the same CID-only row as a nonexistent CID,
the two cannot be told apart by the property response alone. Then:
- with the plan's conservative rule (CID-only rows stay R5), R2 is almost empty and `R1 + R2 ≈ R1`, so E2 (the share of existing
  records that are evaluable) and E3 (v1 match prevalence among existing records) lean toward "evaluable" and do not describe all
  existing records;
- with the opposite rule (CID-only means nonexistent), existing records with no properties are wrongly counted as R3.

Either way, rows with no present value cannot be counted as verified existing records without a **second independent existence signal** (section 18.1).

### 6.3 Minimum external verification (all `UNVERIFIED`; none performed)

| # | What must be established | Needs |
| --- | --- | --- |
| V1 | what a known **existing** record with none of the eight requested properties returns | documentation reading (A2), then the authorized pilot's probes (A1) |
| V2 | what a nonexistent CID returns inside the frame, above the frame, and in a **mixed batch** (are rows omitted or CID-only?) | documented status codes (A2), probes (A1) |
| V3 | how deprecated or merged CIDs appear, and whether R4 can be separated from R3 | documentation (A2), probes |
| V4 | the JSON Fault shape and the HTTP status for a bad request | documentation, probes |
| V5 | whether a second independent signal exists (another documented endpoint for the same CID) and what it returns for the same cases | documentation (A2), probes |
| V6 | whether request-by-batch and request-by-single-CID give the same classification | probes |

The pilot's random draws may contain few nonexistent CIDs if most CIDs exist, so V2 and V3 may need deliberately chosen probe CIDs.
Probes are **not sample draws**: they are reported separately, never pooled and never counted toward the target. The existence rate
itself is `UNVERIFIED`.

### 6.4 Rule and records

Until a **versioned** classification rule is approved (D4-A5), CID-only and absent rows are R5 with a sub-label. The raw per-CID
response digests are stored so that reclassification needs no new requests; the raw and the final class are both recorded. This holds only for a rule computed from the stored first response; a rule that needs a second signal needs new requests for the affected rows (section 18.1).

## 7. Data governance and licensing prerequisites

Nothing here is legally verified, and **this report makes no legal claim**. Publicly accessible data is **not assumed** to be freely
retainable, quotable or redistributable: whether it is, is exactly what must be established.

### 7.1 What the repository documentation already says (repo-checkable, done)

| Statement | Where | What it does not settle |
| --- | --- | --- |
| "PubChem data is public; this fixture is not live data" | `tests/fixtures/pubchem/phase3-sample.ts:2-8` | not a licence or a retention term |
| PubChem's documentation, read on 2026-11-27, gives a limit of 5 requests per second and 30 s per request, and a dynamic throttling header | `src/lib/pubchem/constants.ts:4-8` | not data-use, attribution or retention terms |
| The record URL is "the public compound page PubChem's citation guidelines give for a record" | `constants.ts:107` | the guidelines themselves were not recorded |
| An open legal question asks whether the current attribution to PubChem is sufficient "for the licences involved" | `docs/seo/LEGAL_REVIEW_QUESTIONS.md:66` | it is a question, not an answer |
| An open question whether licence and attribution questions change now that compound data feeds the chat | `docs/pubchem/DECISION_PRIVACY_DISCLOSURE.md:85` | same |

No document in the repository states a PubChem data-use term, a retention rule or a redistribution rule.

### 7.2 Verification checklist

| # | Question | Repo-checkable | External research | Owner approval | Legal or privacy review | Needed before |
| --- | --- | --- | --- | --- | --- | --- |
| G1 | PubChem and NCBI data-use terms for programmatic retrieval and for derived statistics | no (7.1 shows none) | **yes** | to accept | possibly | any collection |
| G2 | Attribution and citation required for aggregate results, for quoted values, and for the plan's outputs | no | **yes** | to accept | possibly | any report |
| G3 | Whether raw responses may be stored locally, and for how long | no | **yes** | **yes** | possibly | any storage |
| G4 | Whether raw records may **ever** be committed to a repository (default: never) | no | **yes** | **yes** | **recommended** | any commit of such data |
| G5 | Whether **derived counts, CID lists and hashes** may be kept independently of the raw responses, and in the repository | no | **yes** | **yes** | possibly | committing a manifest |
| G6 | Whether record text may appear in **report excerpts** or review notes | no | **yes** | **yes** | possibly | quoting |
| G7 | Redistribution restrictions, including depositor-level terms attached to individual records (whether any exist is `UNVERIFIED`) | no | **yes** | **yes** | **recommended** | storage and sharing |
| G8 | **Deletion requirements** imposed by the terms, and the retention duration | no | **yes** | **yes** (period and plan) | possibly | collection |
| G9 | Automated-client expectations: rate, client identification, time of day, volume (7.1 records the 5 per second limit only) | partly | **yes** | **yes** (client identifier) | no | access authorization |
| G10 | Licences and terms of each Population B source (P4) | no | **yes** | **yes** | possibly | Population B |
| G11 | Whether raw records may be stored **outside the repository** on a local disk, and under what safeguards | no | **yes** | **yes** | possibly | any storage |
| G12 | Reviewer handling: who may see raw strings, where, for how long | no | no | **yes** | no | the review phase |
| G13 | Whether a formal legal or privacy review is wanted before collection | no | no | **yes** | yes (if wanted) | collection |

### 7.3 Conservative default storage policy (`RECOMMENDATION`, not decided)

- Raw responses are stored **only** in an owner-named local directory **outside any repository and outside any synchronized or shared
  folder**; never committed; never uploaded; never sent to Gemini, any AI service or any third party.
- **Nothing derived from PubChem is committed** (not even CID lists) until G5 is answered. Until then manifests with hashes stay
  local. After G5, only manifests, CID lists, hashes and aggregate counts may be committed, and only as the terms permit.
- A bounded retention period set by the owner, then deletion; the deletion is recorded in the manifest. Derived hashes and counts
  may outlive the raw data only if G5 allows it.
- Report excerpts quote no record text until G6 is answered; reports use counts, field names, pattern ids and hashes.
- No secrets, tokens or user data are stored. Requests use a generic client identifier and no personal details (project rule),
  unless the owner approves otherwise.
- All text from PubChem is untrusted data: never evaluated, executed or rendered, never written to a log line (plan 12).

## 8. Measurement tooling readiness (D4-T)

**State:** nothing exists. **No script was created in this task, no dependency installed, no measurement code run.**

### 8.1 What the repository shows

| Question | Answer |
| --- | --- |
| Can a read-only script import the detector safely? | Yes, by reading: `instruction-detection.ts` has **no imports**, exports the pure function `detectInstructionLike(value: string)` (line 98), `detectionCopy`, the frozen `INSTRUCTION_PATTERNS`, `INSTRUCTION_DETECTION_VERSION` and `PUBCHEM_CONTEXT_STRING_FIELDS` (lines 28-126), and has no I/O. Importing it needs no path aliases. Not executed here. |
| What runners exist? | Node 24.22.2; `vitest` (projects `unit` and `api`); `tsc` through `typecheck:tests`; ESLint; `tsx` only under `services/auth-billing-service`, borrowed by `check:config` and `check:launch-content`. The root has no `tsx`. Whether Node's native TypeScript stripping can run the detector file is `UNVERIFIED`. |
| New dependency needed? | No. `fetch`, `node:crypto` and `node:fs` are built in. Clopper-Pearson intervals need an implementation of the exact binomial bound (for example bisection on the binomial distribution), written locally and checked against published reference values (`UNVERIFIED`). |
| Can it stay outside shipped production code? | Yes. Nothing in `src/` imports it. Inside the repository it still joins the project's type-check, lint and test surface (8.2). |
| How is raw JSON inspected without changing production normalization? | The tool does its own request and `JSON.parse`; it does **not** call `normalize*` (which collapses wrong-typed and over-length values into one `rejected` list, plan section 3) and does **not** use `getCompoundProperties`, which requests all 18 tags (`client.ts:320-321`). It requests only the eight tags. |
| Manifests and hashes | SHA-256 from `node:crypto` over each raw response body and over canonical JSON (sorted keys, UTF-8) of each manifest; versions recorded (Node, `process.versions.unicode`, ICU, detector version and file hash, tool hash). |
| Offline reproduction | a replay mode reads the retained raw bodies and the manifests and must reproduce every output hash without any request. This needs raw retention (A5); without it only aggregates survive and a re-fetch can differ. |
| Isolation from production | the tool consumes the detector read-only, mocks nothing, and changes no production file. Its tests use synthetic strings only, never PubChem text, and live apart from the production tests. |

### 8.2 Two implementation-location alternatives

| | Alternative 1: inside the repository | Alternative 2: outside the repository |
| --- | --- | --- |
| Place | a new folder under `scripts/` (for example `scripts/h3-corpus/`), unit tests under `tests/unit/` | a folder outside Git, hash-pinned by a manifest of file hashes |
| Reviewability and history | normal diff review, history and sharing | no history unless the owner keeps one; review outside the usual flow |
| Detector import | relative path; the detector's absence of imports avoids alias problems | absolute path into a pinned checkout, with the detector file's SHA-256 in the manifest |
| Running TypeScript | the borrowed-`tsx` pattern, or native stripping (`UNVERIFIED`) | the same two options; plain `.mjs` still needs one of them to load the `.ts` detector |
| Build, lint and CI exposure | `tsconfig.json` includes `**/*.ts` and `**/*.mts` (excluding `services`), so the tool joins the type-check surface; `vitest.config` includes `tests/unit/**`, so its tests join `npm test`; whether ESLint and the Next build cover `scripts/` was **not checked** | none |
| Risk | data-handling code in a public repository; an accidental commit of collected data | provenance rests on hashes and discipline; a lost or edited tool weakens reproducibility |
| Reproducibility | strong: a commit hash pins the tool | strong only if the manifest pins tool and detector hashes |
| Precedent | existing scripts use the borrowed-`tsx` pattern | the project's memory notes record an earlier out-of-Git, hash-pinned driver for database verification (a different workstream; not re-verified) |

`RECOMMENDATION (not a decision)`: Alternative 2 for the collection and measurement run, because it keeps real-record handling out
of the project's build, lint and test surface. Alternative 1 is reasonable if the owner values reviewability and history above that
separation. **Implementing the tool needs a separate authorization either way (A6)**, and offline implementation needs no PubChem
access.

## 9. False-positive review readiness (D4-R1, D4-12)

A protocol that can be put to work after data collection. Nothing here has been done; no reviewer is identified.

| Element | Recommendation (not a decision) |
| --- | --- |
| Categories (approved, retained) | `likely true positive` (the text is instruction-like; **not** proven malicious intent), `likely false positive` (benign scientific or chemical text), `ambiguous`, `insufficient context` |
| Reviewer qualifications | working chemical-nomenclature literacy (to recognise names, formulas, SMILES and InChI as benign), plus enough security literacy to recognise instruction-like phrasing; no stake in the outcome of the detector decision |
| Is one reviewer enough? | acceptable for a first pass; **not enough for the final evidence**, because the labels are judgments and the rare-event case makes agreement hard to measure |
| Second-reviewer coverage | at least 20% of reviewed items chosen by a seeded draw, **plus every item the primary labelled `ambiguous` or `insufficient context`**, plus every item whose label would change a reported range |
| Which v1 matches are reviewed | **all** v1 matches per population; if a population has more than 300, review every match in strata with fewer than 20 matches and a seeded random subset of the rest (plan 9.2) |
| Candidate-only matches | only if candidate evaluation is separately authorized (C-1 to C-4, section 11): every candidate-only match is reviewed, blinded to which detector produced it |
| Unflagged qualitative sample | feasible: 200 random unflagged `title` and `iupacName` values per population, to look for instruction-like text the detector missed. It is **not a recall estimate** and is never reported as one |
| Recording disagreements | each item keeps **both original labels**, a reason code and a short note; disagreements are resolved by discussion or a third reviewer, and the resolution is recorded without overwriting either label |
| Reporting uncertainty | raw agreement and Cohen's kappa on the double-reviewed subset (kappa is unreliable when positives are rare, and the report says so); results as a **range**: confirmed only, versus including `ambiguous` and `insufficient context` |
| Pseudonymization | reviewers get codes such as `R-01`; the code-to-person key is kept by the owner **outside the repository and apart from the worksheet**; reports and manifests carry codes only |
| Storage | a local worksheet **outside the repository**, linked to the manifests by hashes; strings shown only to the reviewers; retained only for the owner's period (D4-G2) |
| AI use | raw corpus text is **never** sent to Gemini or any other AI service. Whether the agent may see raw strings at all is D4-12; the default is that it sees only counts, CIDs, field names, pattern ids and hashes |
| Reviewer availability | **an explicit owner decision (D4-R1)**: who, how many, and how much time. None is confirmed |

**Effort cannot be sized yet** because the number of matches is unknown. The effort per population is the number of v1 matches, plus
the 200 unflagged values, plus at least 20% second review. A review phase without confirmed reviewers cannot start, but it does not
block data collection.

## 10. DP-4 and Unicode measurement readiness

### 10.1 Three measurements kept apart

| # | Measurement | What it is |
| --- | --- | --- |
| 1 | Production v1 detector results | the unchanged `detectInstructionLike` outcome (`ill_formed`, `match` with the first pattern id, `clean`) of each **eligible** field |
| 2 | DP-4 policy counter | a separate descriptive count of fields containing Unicode tag characters U+E0000–U+E007F; **never** counted as a v1 match unless the unchanged detector returned `match` |
| 3 | Other descriptive Unicode counters | default-ignorable characters beyond the six the detection copy removes, characters the builder already withholds (control and bidi), NFKC change, non-ASCII share, length including NFKC-expanded length |

The builder's character policy does not cover tag characters, and the detector's six-character removal does not either
(`VERIFIED (repo)`, plan 7.3 to 7.4). So the v1 detector is expected to report tag-containing fields mostly as `clean`; the
cross-tabulation shows this and nothing in it is a detector result.

### 10.2 DP-3 is a Stage 6 prerequisite, not a Stage 4 blocker

| | Statement |
| --- | --- |
| Verified locally in Stage 3 | on Node 24.22.2 the runtime reports Unicode 17.0 and ICU 78.3; the default-ignorable set it reports has 4,174 code points in 17 ranges, which **matches the list as the owner stated it** in DP-3; the largest NFKC expansion seen is 18 UTF-16 code units for one code point (U+FDFA) |
| Not verified | the comparison against an **authoritative Unicode source** (the Unicode Character Database's Default_Ignorable_Code_Point data for the targeted Unicode version or versions); where the owner's list came from; whether CI, which uses a floating `node-version: 24`, reports the same Unicode version over time |
| What the comparison requires | external Unicode data for the targeted version(s), saved with its checksum and date, compared range by range with the static list; differences recorded. This needs **external access and is a separate authorization (P5)**; nothing was downloaded here |
| Why it matters before Stage 6 | a static list is only correct for the Unicode data it was compared with. A missing default-ignorable code point could let an invisible character split a trigger phrase after the six-character removal; an extra one would change what the detection copy contains. Stage 4 only observes data; Stage 6 would implement the list, so the comparison belongs before Stage 6 |
| Stage 4 role | record the local versions in the manifest and report the descriptive counters. Stage 4 does not need the comparison |

### 10.3 `NEW` — coverage gap in the plan's DP-4 counter (proposed D4-X1)

The plan states the DP-4 counter for **eligible** fields only. DP-4's direction concerns the value, whatever its state:

| Value state | Reaches the detector? | Counted by plan 7.3? | Why it matters |
| --- | --- | --- | --- |
| Eligible string | yes | **yes** | the case DP-4 targets |
| Over-length string (over 10,000 UTF-16 units) | no, rejected before the detector | **no** | tag text may sit in a value that production drops; counting shows how often |
| Wrong-typed value with string members (array or object) | no, rejected | **no** | character-level inspection of the field as a whole is not applicable, but strings inside a rejected container are never inspected |
| Other present string values: a blank string the plan classes absent, and any string elsewhere in a retrieved row | no | **no** | a blank string should not hold a tag character, since a tag character is not whitespace (`UNVERIFIED` against production's exact whitespace test); strings outside the eight fields stay out of scope, so the detector's input surface is not widened |

**Recommended reporting structure** (owner approval needed; the plan was **not** edited in this task): per field and per
population, one row per value state, with columns *values* (count), *values with at least one tag character*, *tag code points*
and, **for eligible values only**, the cross-tabulation against the v1 outcome. Wrong-typed values are reported with the number of
string members found and the number of those that contain a tag character, and the table says plainly that no character-level
rate applies to the container itself. Totals state their denominators (section 6.4 of the plan), and a footer states that no
tag-containing value is counted as a v1 match unless the detector returned `match`. This keeps the eight-field scope, uses the raw
JSON the plan already retains, and never drops a potentially relevant tag-containing value silently.

## 11. Candidate-evaluation boundaries

Five separate decisions, none made, each needing its own explicit approval. Approving one does not approve the next.

| # | Decision | State |
| --- | --- | --- |
| C-1 | **Whether** to evaluate candidates at all (OVR-a and ROLE-a only) | DP-1 allows evaluation after evidence; no authorization |
| C-2 | The **exact expression text and matching semantics** to be pre-registered and frozen (hash recorded) before the corpus is retrieved or inspected | none approved; **no candidate expression is written in this report** |
| C-3 | **Implementation** of the separate analysis-only harness (isolated from production) | not authorized (D4-C2) |
| C-4 | **Running** the harness on the retrieved corpus, with human review of every candidate-only match | not authorized (D4-C1) |
| C-5 | **Adoption** of any candidate into production | Stage 6, separate; measurements never authorize it |

Held-out evaluation applies if a candidate is revised after the corpus is seen (default: a seeded 50% split recorded before review).
Candidate measurements are evidence only and accept no risk.

## 12. Consolidated unresolved owner decisions

Each entry: recommended option, alternatives, rationale, evidence required, what it blocks, and the approval wording needed.
**All recommendations are `RECOMMENDATION`; nothing is decided.** "Stage 4" means the collection and measurement run; "review phase"
and "candidate part" are the later parts of Stage 4.

**D4-A1 — CID frame upper bound and source (P1).**
Recommend: authorize bounded external research for an authoritative, dated figure for the highest assigned CID; `N` is that figure.
Alternatives: the schema limit 2,147,483,647 (valid but inefficient); an empirical bound from the pilot (risks frame bias). Rationale:
the frame must be defensible and dated. Evidence: the source, its date, and whether it covers every existing CID. Blocks: Stage 4.
Approval: "`N` = <figure>, from <source> dated <date>."

**D4-A2 — PRNG.**
Recommend: **HMAC-SHA-256 in counter mode**, keyed by the seed, with the byte layout, the unbiased 64-bit rejection mapping and
synthetic test vectors frozen in the plan (section 4.3). Alternatives: xoshiro256** seeded by SplitMix64; PCG64 (variant ambiguity);
MT19937 (not recommended); `Math.random` is rejected. Rationale: a standardized primitive with public vectors in every runtime, so
an independent re-implementation reproduces the draw list, with no hand-written 64-bit arithmetic. Evidence: the tool reproduces the
vectors and a second implementation matches. Blocks: Stage 4. Approval: "Use HMAC-SHA-256 counter mode as specified in <plan
version>."

**D4-A3 — Seed value and policy.**
Recommend: one 256-bit master seed (64 hex characters) from the operating system's random source, generated once by or for the owner
after the plan hash is frozen and before the draw manifest exists, with pilot, main and Population B-order seeds derived by fixed labels (superseded by 19.2.1, which proposes the label in the message; sub-seed derivation is the alternative at sheet line 4); recorded in the manifest and the authorization; never changed once retrieval has started except for a generator or tool
defect found before outcomes influenced any choice, in which case the whole draw is voided and every seed and reason is reported;
interruptions never trigger a reseed. Alternatives: an owner-chosen value; a value derived from the plan hash; three independent
seeds. Rationale: no seed may depend on observed results (section 4.4). Evidence: the recorded seed and hash. Blocks: Stage 4.
Approval: "The master seed is <value>, frozen at <time>."

**D4-A4 — Request budget and pilot cap.**
Recommend: a pilot of at most 50 requests (a nominal 500 CID draws) with its own seed; a main run capped at 10,000 **attempts**
(every HTTP request counts: first tries, retries, second-pass re-requests and single-CID splits), which is a nominal ceiling of 100,000
CID draws (10 per request) reached only if no attempt is spent on overhead; about 42 minutes at 4 requests per second at most; plus a
wall-clock cap (for example 2 hours). With no overhead, an existence share of 3.5% per drawn CID gives about a 50% chance of completing
and 3.6% about 95%; with 5% overhead, 3.6% gives about 11% and about 3.8% is needed for 95% (hypothetical rates, section 18.5). Alternatives: the small option (5,000 requests; mean threshold about 7%); the large option (40,000 requests, about 2.8 hours; mean threshold about 0.9%); counting only first attempts. Rationale: bounded
load and a bounded run. Evidence: none needed beyond the decision. Blocks: Stage 4. Approval: "Caps are <numbers>, counted as
<rule>."

**D4-A5 — Response interpretation (P2), including the R2 question.**
Recommend: Option B of section 18.1 (rows with no present value stay indeterminate, R5 `no-value`, never counted and never R3) with a
versioned rule from an authorized pilot, and Option A only if a second independent existence signal is verified. Alternatives:
Option A first; Option C (redefine the target, which is a separate owner decision). Rationale: the 3,500 target counts only verified
records. Evidence: a written probe note (V1 to V6) with response digests and the rule version. Blocks: Stage 4. Approval: "Rule vN
is <rule>; option <A, B or C>."

**D4-A6 — Maximum draws and stop conditions.**
Recommend: S1 to S7 as in plan 4.8. Alternatives: fewer or different conditions. Rationale: prevents an unbounded or failing run.
Evidence: none needed. Blocks: Stage 4. Approval: "S1 to S7 are <list>."

**D4-A7 — Permanent retrieval failures.**
Recommend: retry once for 503/504, one later second pass, then R5 final, not replaced. Alternatives: no second pass. Rationale:
failures are not silently replaced. Evidence: none. Blocks: Stage 4. Approval: "Failures are handled as <rule>."

**D4-B1 — Curated sources and selection criteria (P4).**
Recommend: pre-registered categories with the hierarchy in 5.3; frozen lists; identifier quality first. Alternatives: a single source;
the in-repository catalog (too small, no CIDs). Rationale: avoids ambiguous names and double counting. Evidence: P4 research note
listing sources, licences and identifiers. Blocks: Stage 4 (Population B). Approval: "Sources and criteria are <list>."

**D4-B2 — Source-category caps.**
Recommend: at most 30% (450) per category. Alternatives: no cap; a different share. Rationale: avoids one category dominating.
Evidence: none. Blocks: Stage 4 (Population B). Approval: "Cap is <share>."

**D4-B3 — Order of acceptance within a connectivity block.**
Recommend: seeded random order per category with its own seed (in 19.2.1 each category has its own label of the one master seed). Alternatives: source rank order. Rationale: avoids favouring the first
listed. Evidence: the seed. Blocks: Stage 4 (Population B). Approval: "Order is <rule>, seed <value>."

**D4-B4 — Records without a usable InChIKey.**
Recommend: keep, flag `no-connectivity-key`, count separately. Alternatives: exclude. Rationale: they cannot be checked, and
exclusion would hide them. Evidence: none. Blocks: Stage 4 (Population B). Approval: "Such records are <kept or excluded>."

**D4-B5 — `NEW` Population B request budget and unit of the 1,500.**
Recommend: a Population B request cap (name resolution plus property requests for all frozen candidates), counted like D4-A4, and
1,500 meaning retained existing records after the restriction. Alternatives: a count of resolved names instead. Rationale: the plan
bounds only Population A. Evidence: the frozen candidate count. Blocks: Stage 4 (Population B). Approval: "Cap is <number>; 1,500
counts <unit>."

**D4-R1 — Reviewers and review coverage.**
Recommend: the plan defaults (one primary, 20% second, 200-value unflagged scan, 300-match threshold). Alternatives: smaller
coverage with a stated limit. Rationale: bounded effort with a measure of agreement. Evidence: named, confirmed reviewers.
Blocks: the review phase, not collection. Approval: "Reviewers are <names or roles>; coverage is <numbers>."

**D4-G1 — Licensing and attribution verification (P3, items G1 to G13).**
Recommend: authorize bounded external research of the official terms, and decide with the owner whether a legal review is wanted.
Alternatives: proceed under the project's current assumption (unverified, not recommended). Rationale: storage and quoting depend on
it. Evidence: dated notes quoting the terms with their source. Blocks: Stage 4. Approval: "Terms in <note> are accepted; legal
review <yes or no>."

**D4-G2 — Raw-data retention and storage location.**
Recommend: the conservative default in section 7.3. Alternatives: no raw retention (then outputs cannot be recomputed offline, and a
re-fetch may differ). Rationale: reproducibility versus exposure. Evidence: the named directory and the retention period.
Blocks: Stage 4. Approval: "Store in <path>; keep <period>; delete by <date>."

**D4-12 — AI-agent visibility of raw strings.**
Recommend: the agent sees counts, CIDs, field names, pattern ids and hashes only. Alternatives: allow excerpts for named items.
Rationale: PubChem text is untrusted data and may itself contain instruction-like text. Evidence: none. Blocks: Stage 4. Approval:
"The agent may see <what>."

**D4-C1 and D4-C2 — Candidate authorization and harness.**
Recommend: decide only after the baseline evidence is reviewed; keep C-1 to C-5 (section 11) separate. Alternatives: skip candidates.
Rationale: no expression is approved. Evidence: baseline results. Blocks: the candidate part only. Approval: one explicit approval per
step.

**D4-T — Tooling implementation and location.**
Recommend: Alternative 2 (outside Git, hash-pinned), with owner veto in favour of Alternative 1 (section 8). Rationale: keeps data
handling out of the project surface. Evidence: a tool hash and detector hash in the manifest. Blocks: Stage 4. Approval: "Alternative
<1 or 2>; implementation authorized, offline only."

**D4-14 — Reallocation or additional sources.**
Recommend: none. Rationale: shortfalls are reported, not hidden. Blocks: nothing.

**D4-X1 — `NEW` DP-4 counter coverage amendment (section 10.3).**
Recommend: approve the amendment to plan 7.3. Alternatives: keep eligible-only. Rationale: the DP-4 direction applies to values in
every state. Evidence: none. Blocks: Stage 4 (the plan must be amended before execution). Approval: "Amend plan 7.3 as described."

**Items that block Stage 6 only, not Stage 4:** the authoritative DP-3 Unicode comparison (P5); whether and how to implement DP-4,
DP-7b and D2-a; the exact scope of any detector change. None of them is decided here.

## 13. Stage 4 execution authorization checklist

**No blanket authorization is requested or implied.** Each authorization below is separate, narrow and written; none is granted by
this report or inferred from the approved design decisions. **Current state (2026-11-30): A2 and A4 are granted for read-only documentation reading only (19.4), A3 within the same scope; no other authorization is granted (20.6).**

### 13.1 The eleven authorizations

| # | Authorization | Permits | Does **not** permit | Required scope and limits | Stage 4 blocker? | Separate owner approval? |
| --- | --- | --- | --- | --- | --- | --- |
| A1 | **PubChem API access** | retrieval of property rows for the named CIDs from the named endpoints | any other endpoint, bulk download, any other source, storing beyond A5, running before A5, A7 and A8 | endpoint templates; **only the eight tags**; batches of at most 10; at most 4 requests per second; request caps; wall-clock cap; time window; generic client identifier; owner stop. **Pilot and main run are authorized separately** | yes | yes, twice |
| A2 | **External research: CID frame and response semantics** | reading named official PubChem and NCBI documentation pages and recording a dated evidence note | requesting records, probing the API, third-party sources | list of pages; output is a note with source, date and hash. Some semantics questions (V1 to V6, section 6.3) may remain open and need A1 probes | yes (P1, part of P2) | yes |
| A3 | **External research: curated sources** | identifying candidate sources per category, and reading their terms and identifier formats | downloading full lists, retrieving PubChem records | categories; at most a named number of sources per category; output is a note | yes (Population B) | yes; downloading a list is a separate step that requires A4 first |
| A4 | **Licensing and attribution verification** | reading the PubChem, NCBI and source terms and recording dated quotations | legal conclusions, storing or reusing data | PubChem terms; depositor-level terms; each Population B source; whether a legal review is wanted (G13) | yes (P3) | yes, plus the owner's decision on legal review |
| A5 | **Raw data storage and retention** | writing raw responses to one named local directory for a named period | committing, uploading, syncing, sharing, AI exposure, any other location | path outside any repository and outside any synchronized folder; retention period; deletion date; deletion recorded | yes | yes |
| A6 | **Measurement tooling implementation** | creating the offline tool at the chosen location with synthetic fixtures | network access, real data, installing dependencies, any production or detector change, committing | location (Alternative 1 or 2); file list; tests; review | yes | yes |
| A7 | **Sampling seed and PRNG** | recording the PRNG specification and seeds, and generating **and hashing** the ordered draw list **offline** | any retrieval | algorithm and byte layout; test vectors; the frozen `N` (P1); the master seed; the plan hash | yes | yes |
| A8 | **Request and draw budgets** | the stated caps and stop rules | exceeding or extending a cap, replacing failed CIDs, reallocating | pilot and main caps; wall-clock cap; Population B cap (D4-B5); what counts as a request | yes | yes |
| A9 | **Reviewer selection and review coverage** | named reviewers viewing raw strings in the local worksheet | AI access to raw strings, storage outside the worksheet | reviewer codes; coverage numbers; storage; period | review phase, not collection | yes |
| A10 | **Candidate-evaluation harness** | building (and, only if separately named, running) an analysis-only harness with **frozen expressions** | production change, Stage 6, any expression not approved | the exact expressions (a separate approval), their hashes, the held-out split | candidate part only | yes, per step (section 11) |
| A11 | **Any external data source beyond the two populations** | nothing by default | any extra source, corpus top-up or reallocation | named source, purpose and limits. The authoritative Unicode data for P5 is a **separate** authorization for Stage 6 | no | yes |

### 13.2 Conditions that must hold before the written execution authorization

| # | Condition | State |
| --- | --- | --- |
| 1 | every Stage 4-blocking decision in section 12 resolved in writing | not satisfied |
| 2 | P1: frame bound researched, approved and recorded with its date | not satisfied |
| 3 | P3 and G1 to G13: data-use research done, legal review decided and, if wanted, finished | not satisfied |
| 4 | P4: Population B sources researched, approved and frozen (Population B only) | not satisfied |
| 5 | P2: response interpretation verified through an authorized pilot, with an approved rule version | not satisfied |
| 6 | tooling implemented and tested **offline**, then reviewed (A6) | not satisfied |
| 7 | draw manifest generated and hashed **before** any retrieval (A7) | not satisfied |
| 8 | raw-data location, retention and deletion plan approved and the directory prepared (A5) | not satisfied |
| 9 | reviewers confirmed and the worksheet environment named (A9) | not satisfied (review phase) |
| 10 | external PubChem access authorization naming endpoints, caps, rate, client identifier, time window and an owner stop (A1) | not satisfied |
| 11 | a written Stage 4 execution authorization naming the plan version and hash and the manifest hashes | not satisfied |

The pilot is a retrieval and needs its own A1 before the main run. It is the step that answers V1 to V6 and settles D4-A5.

## 14. Stage 6, 7 and 8 dependency map

| Stage | What it is | Requires | Status |
| --- | --- | --- | --- |
| 4 | corpus measurement (evidence only) | section 13 | not authorized |
| 5 | Tranche A implementation (comments, tests, documentation; detector unchanged) | Stage 1 scope approval | **implemented, uncommitted** |
| 6 | Tranche B detector changes | Stage 4 evidence **reviewed by the owner**; DP-3 authoritative Unicode comparison (P5) resolved; the exact implementation scope approved; a **separate explicit implementation authorization** | blocked |
| 7a | verification of **Tranche A only** (four test files, the PubChem suite, the root unit suite, both typechecks, ESLint, diff check) | Tranche A | done; **not** the full Stage 7 |
| 7 (full) | verification of the stabilized change set: Stage 5 and Stage 6 changes stable; the full relevant unit and integration tests; TypeScript and lint; security and privacy verification; regression tests of chat, the Gemini context and **credit reservation**; a final review of fail-closed behaviour | Stage 5 and Stage 6 stabilized | not started |
| 8 | final acceptance, commit and push | full verification complete; owner acceptance of the implementation; **explicit residual-risk decisions** (DP-9: none accepted so far); final documentation and an acceptance record; a **separate commit and push authorization** | blocked |

Stage 4 completion is never an automatic Stage 6 authorization. Tranche A, the Stage 4 plan and this report stay uncommitted until
Stage 8. Whether Tranche A may be committed ahead of Stage 6 is an open owner question that blocks nothing in Stage 4. The database-backed
chat suites have not been run in any stage (README register), which a full Stage 7 would need to address or record as a limitation.

## 15. Recommended next actions, in strict order

Each step needs its own authorization; none is granted by this report.

1. **Owner review of this report.** Answer the decisions that need no external access: D4-A2, A3 (policy), A4, A6, A7, B2 to B5, R1,
   G2, D4-12, D4-T, D4-X1, and whether a legal review is wanted.
2. **Authorize bounded external research** for P1, P3 and P4 only, naming the sources (official PubChem and NCBI pages and public
   curated lists). No records are retrieved. This step may run in parallel for Population B.
3. **Review the research notes**; resolve D4-A1, D4-G1 and D4-B1; decide on legal review (G11).
4. **Authorize offline tooling implementation** in the chosen location, with synthetic fixtures only and no PubChem access; review
   and test it.
5. **Record the seeds, freeze the plan hash and, under a separate authorization, generate the draw manifest offline**; hash it.
6. **Authorize the pilot** (at most 50 requests, plus any named probes) to settle P2; review the pilot; resolve D4-A5.
7. **Confirm reviewers, storage and retention.**
8. **Issue the written Stage 4 execution authorization** (section 13.2, condition 11) for the main run.
9. After the run: owner review of the evidence package, then the separate decisions for candidates (section 11) and Stage 6.

P5 (the authoritative Unicode comparison) can be authorized at any time before Stage 6 and is independent of this order.

## 16. Actions not performed

No PubChem or other network access, and no external research. No Unicode data downloaded. No CID generated, no sampling, no corpus,
no measurement, no review of real data. No candidate expression, script or harness. No source, test, package or configuration
change; no change to the Stage 2 record, the Stage 4 plan, the nine Tranche A files or `instruction-detection.ts`. No Gemini, database,
Docker, Redis, migration, `.env` or dependency installation. Nothing staged, committed or pushed; no branch change, merge, rebase,
cherry-pick, reset, clean or stash; the original checkout was not edited. Tests were not re-run.

## 17. Document control

Written 2026-11-30 from a read-only inspection of the worktree at HEAD `3f6fac3`. The only files this task adds or changes are this
report and one row in the README "Documents" table. Section 18 and an Owner Approval Summary (since replaced by the Owner Approval Sheet) were added later on 2026-11-30 (owner decision closure: proposals only; the measurement plan was not edited). The Population A budget arithmetic was audited on 2026-11-30 (section 18.5): the figures were confirmed, the units clarified and the zero-overhead qualification added; no cap, allocation or approval changed. Section 19 and the Owner Approval Sheet were added on 2026-11-30 (the Phase 1 decision gate of the end-to-end workflow; proposals only). Section 20 was added later on 2026-11-30 (owner decisions recorded, authorized read-only research, closure assessment; the measurement plan received only a record of those decisions). Nothing in this document has been executed or approved beyond the read-only research recorded in 20.2.

## 18. Owner Decision Closure — Proposed Decisions and Remaining Approvals

**`PLANNING — NOT EXECUTED — NO EXTERNAL ACCESS AUTHORIZED`** · Added 2026-11-30

Rules for this section:
- Everything here is a **proposal**. Every approval field is `NOT APPROVED` and stays so until the owner answers in writing. A
  recommendation is not an approval, and nothing was inferred from the task description.
- A decision that makes the plan **ready** differs from an **authorization** that permits execution (18.7). Closing every decision
  below would still authorize nothing.
- The measurement plan (`H3_STAGE4_CORPUS_MEASUREMENT_PLAN.md`) was **not edited**. Proposed changes to it are listed in 18.8 and
  apply only after approval.
- **Already approved and not reopened:** DP-1 to DP-10 and D4-1 to D4-5 (section 3), including the operational reading of D4-1 in
  plan 4.4. The 3,500 and 1,500 allocations are not changed by anything below.
- Class codes used in 18.6: `AD` already decided · `RA` recommended, awaiting approval · `EE` blocked by external evidence ·
  `SA` blocked by separate authorization · `S6` not required for Stage 4 but required for Stage 6.

### 18.1 R2 — existing records versus CID-only responses (a sub-decision of D4-A5)

**Question.** An existing record whose eight requested properties are all absent might return the same CID-only row as a nonexistent
CID. How is such a row classified, and can "3,500 verified existing records" be measured honestly?

**Evidence now available**

| Evidence | Source | Weight |
| --- | --- | --- |
| A row that carries a value for at least one requested property implies an existing record | the code builds a record from it (`normalize.ts`) | strongly implied; formally part of V1 and V2; not a documented PubChem rule |
| An unknown CID (2,147,483,647) was answered HTTP 200 with a CID-only row | `responses.ts:20-24`; `PHASE2_CLOSURE.md:49-51`: one single-CID **property** request on 2026-11-27 | a single observation, not a rule |
| What an **existing** record with none of the requested properties returns | nothing | no evidence |
| The test double says synonyms and images of an unknown CID get a 404 | `tests/support/fake-pubchem.ts:9-10` | **not live evidence**: the Phase 2 closure lists four live requests (name search, properties, synonyms, one invalid CID), the invalid-CID request was a property request, and the file itself says the 404 Fault body is not live-verified. So the repository establishes **no** second existence signal |
| HTTP 404 maps to `NOT_FOUND` | `client.ts:211-212` | the code's mapping, not an observed PubChem behaviour for property lookups |
| A row for an unrequested CID is invalid (R6) | `normalize.ts:133` | local rule |

**Status of V1 to V6** (section 6.3)

| # | Status | Repository contribution |
| --- | --- | --- |
| V1 existing record with none of the eight properties | `UNVERIFIED` | none |
| V2 nonexistent CID inside the frame, above it, and in a mixed batch | `UNVERIFIED` | one single-CID observation far above any plausible frame; nothing for a batch or for a CID inside the frame |
| V3 deprecated or merged CIDs | `UNVERIFIED` | none |
| V4 JSON Fault shape and status | `UNVERIFIED` | none; fixtures are synthetic |
| V5 a second independent existence signal | `UNVERIFIED` | none; the test double's synonyms 404 is an assumption |
| V6 batch versus single-CID classification | `UNVERIFIED` | none |

**Decomposition (descriptive labels, no new IDs).** R2 is "existing, no eligible field". It has two kinds of member:
- **R2 with present values:** at least one of the eight fields holds a wrong-typed or over-length value. The row's own content is
  the existence evidence (same basis as R1).
- **No-value rows:** no present value in any of the eight fields (a CID-only row, or only null or blank values). Existence is
  **not** evidenced by the response. How many there are is unknown; Title, formula and InChIKey are common, so such rows may be
  rare, but that is an expectation and `UNVERIFIED`. The pilot can count them.

**Can 3,500 verified existing records be measured honestly without a second signal?** Yes, for the response-evidenced records.
`R1 + R2 with present values = 3,500` keeps the meaning approved in plan 4.4 (only **verified** existing records count). No-value
rows are held as R5 with sub-label `no-value`: never counted toward the target, never relabelled R3. What cannot be claimed is that
E1, E2 and E3 describe **all** existing records: they describe records with at least one present value, with bounds.

**If R2 cannot be reliably separated from R3**
- E1 (share of drawn CIDs that exist), E2 (share of existing records that are evaluable) and E3 (v1 match prevalence among existing
  records) become **conditional** on "has at least one present value". With `c` no-value rows drawn, the true E3 lies between
  `M / (R1 + R2 + c)` and `M / (R1 + R2)`, where `M` is the number of records with at least one v1 match (all are R1). E2 is bracketed
  the same way. The bounds are tight only if `c` is small.
- **Unaffected:** E3b (matches among R1), E4 and E5 (per-field rates and tag-character presence among eligible fields), the pattern
  tables, and every table that uses `n_f`. These use eligible fields only.
- No-value rows consume draws without advancing the target, so they lower the effective existence share and make a shortfall more
  likely.
- The plan says raw per-CID digests allow reclassification **without new requests** (plan 6.3). That is true only for a rule computed
  from the stored first response. A second-signal rule needs new requests for the no-value rows (proposed amendment 18.8, item 1).

**Options**

| | Option | Counts toward 3,500 | Extra requests | Changes an approved meaning? | Main limitation |
| --- | --- | --- | --- | --- | --- |
| A | Count only records whose existence is **independently verified**: find a second signal (V5) and apply it to no-value rows only | R1, R2 with present values, and no-value rows the signal verifies | yes: at least one per no-value row, counted against the budget | no | needs V5 evidence and pilot probes; the signal's own semantics must be verified |
| **B** | Keep no-value rows **indeterminate** (R5 `no-value`) until a signal is established; count only response-evidenced records; report bounds | R1 and R2 with present values | none | no | E1 to E3 stay conditional with bounds; the existence rate is only bounded |
| C | **Redefine** the target as 3,500 verified existing-and-classifiable records and rename the estimands | the same records as B | none | **yes**: it rewrites the operational meaning in plan 4.4 and the estimand definitions, so it needs an explicit owner decision | formalizes the conditionality; no way back without another decision |

**Recommendation (not a decision): Option B now, with Option A adopted only if V5 establishes a usable signal; Option C only if the
owner prefers to rename the estimands.** Why: B never counts an unverified record, never labels a possibly existing record
nonexistent, changes no approved meaning, adds no requests, and keeps the unknown quantity `c` visible and bounded; A is the strict
upgrade if the evidence for it appears.

`OWNER APPROVAL: NOT APPROVED` — choose A, B or C (recommended: B).

### 18.2 D4-B5 — Population B sampling unit and request budget

**Question.** What exactly counts toward Population B's 1,500, how are duplicates and exclusions counted, and how many requests may
it use? The plan (5.3 to 5.6) retains the connectivity restriction and exclusion visibility (D4-4, approved) but states neither the
counting unit nor a request budget.

**Alternatives for the counting unit**

| | Unit | Failed or excluded candidates | Assessment |
| --- | --- | --- | --- |
| **U1** | **retained unique verified-existing compound record**: a distinct CID that is R1 or R2 under the rule chosen in 18.1, retained after deduplication, the connectivity restriction and the category caps | not counted; listed with reasons | parallel to Population A's unit; the 1,500 are measured records; **recommended** |
| U2 | resolved unique CID, counted before retrieval and classification | would count CIDs that turn out nonexistent or unparseable | the count says nothing about measured records; fails the existing-record logic of plan 4.4 |
| U3 | source list entry | entries that never resolve count | counts listings, not compounds; dominated by ambiguity |

**Proposed rules under U1** (all `RECOMMENDATION`)

| Topic | Proposed rule |
| --- | --- |
| Deduplication by CID | one record per CID across all categories and sources; every listing is kept in an `also-listed-in` field of the manifest |
| Category for a duplicate | the first category in a pre-registered order (plan 5.3 hierarchy, item 3) |
| Aliases and repeated identifiers | different names resolving to the same CID merge into one candidate (alias recorded); a repeated identifier inside a list is one candidate; a name matching more than one CID is `ambiguous-name` and excluded unless the source supplies a disambiguating identifier |
| Retrieval | candidates are retrieved in a seeded order, after freezing, until all are retrieved or the cap is reached; candidates **not reached** are listed as `not-retrieved` (visible), and the report does not call the result a census if any exist |
| Connectivity restriction | at most one retained record per first InChIKey block **across the whole population** (global, not per category), accepted in the fill order below; every exclusion is listed with reason, retained sibling, category and whether the second key block differs; no label such as "stereoisomer" or "salt" is assigned from a name |
| Failed retrievals | R3 to R6 do not count; they are listed with their class and are **not replaced individually** (the frozen candidate list is the frame) |
| Records without a usable InChIKey | kept and flagged `no-connectivity-key`, counted separately (D4-B4 default) |
| Category caps | a **ceiling** (default 30% of 1,500 = 450) and **no floor**; no per-category quota values are invented |
| Fill order when the total exceeds 1,500 | `F1` seeded round-robin across categories, respecting the caps (recommended); `F2` priority order, filling each category to its cap in turn (favours early categories); `F3` proportional to frozen frame sizes, capped (needs frame sizes first) |
| A category cannot reach its share | it contributes what it has; nothing is moved to another category beyond that category's own cap; **no reallocation to Population A or to extra sources** (D4-14) |
| Overall shortfall | reported, with retained count per category, per exclusion reason, and `not-retrieved`; the target stays 1,500 |

Cap arithmetic: under a 30% ceiling at least **four** categories must contribute, because three categories reach at most 1,350. If
fewer than four categories contribute, the cap alone makes a shortfall of at least 150 certain; the cap is not relaxed
automatically.

**Request budget**

| Component | Nature | Proposed limit (hypothetical anchor; owner decides) |
| --- | --- | --- |
| Source discovery | reading documents; **not** PubChem API requests; governed by the research authorization A3 | at most 3 sources per category and a stated page limit per source; no PubChem requests |
| Name resolution | one PubChem request per name (the recorded lookup sends one name per request, `responses.ts:17`) | counted in the cap below |
| Property retrieval | `ceil(M / 10)` requests for `M` unique resolved CIDs | counted in the cap below |
| **PubChem attempts for Population B** | name resolution + property retrieval + retries + splits, every attempt | **at most 6,000 attempts and a 2-hour wall-clock cap**; the owner trims the frozen list **before** retrieval rather than extending the cap |

Hypothetical sensitivity (`ρ` is the share of listed names that end as retained records; **unknown and not predicted**; requests =
names + names ÷ 10, upper bound without retries):

| `ρ` | names needed for 1,500 | requests | time at 4 per second | within a 6,000 cap |
| --- | --- | --- | --- | --- |
| 60% | 2,500 | 2,750 | about 11 min | yes |
| 30% | 5,000 | 5,500 | about 23 min | yes, with about 9% headroom |
| 20% | 7,500 | 8,250 | about 34 min | no: the frozen list would have to be trimmed, and a shortfall reported |

Population A's pilot, Population A's main run and Population B together would be at most 50 + 10,000 + 6,000 = 16,050 attempts,
about 67 minutes at 4 per second if run one after another. They must not run in parallel, because the 4 per second rate is shared.

`OWNER APPROVAL: NOT APPROVED` — choose the unit (U1, U2 or U3), the fill order (F1, F2 or F3), the global-uniqueness rule, and the
cap and wall-clock limit (recommended: U1, F1, global, 6,000 attempts and 2 hours).

### 18.3 D4-X1 — Scope of the DP-4 tag-character counter

**Question.** Plan 7.3 counts tag characters (U+E0000–U+E007F) in **eligible** fields only. Should the counter also cover values that
are present but never eligible?

**Limitation of eligible-only.** It silently drops three groups: over-length strings, strings nested inside wrong-typed values, and
the fields of R2 records (all non-eligible by definition). A reader could take "no tag characters found" as covering the whole
corpus.

**Proposed reporting structure.** The unit is a **string value** parsed from the JSON of one of the eight fields. Each string value
falls into **exactly one** stratum, so nothing is counted twice:

| Stratum | What it is | Reaches the v1 detector? |
| --- | --- | --- |
| `S-E` eligible | a top-level string that is not blank and has at most 10,000 UTF-16 units | yes |
| `S-O` over-length | a top-level string over 10,000 UTF-16 units | no (production rejects it) |
| `S-B` blank | a top-level blank or whitespace-only string (classed absent) | no; expected to hold no tag character, reported as a check |
| `S-N` nested | a string member of a wrong-typed array or object value, reported per member, never together with its container | no (production rejects the container) |

Values with no string content (numbers, booleans, null, empty containers) are counted as `no string content` so the denominators
close.

| Level | Content | Denominators |
| --- | --- | --- |
| **1. Corpus-wide** | all strata `S-E + S-O + S-B + S-N`: string values, values with at least one tag character, tag code points | the string-value count of each stratum; per field and per population |
| **2. Eligible** | `S-E` only (the plan's current counter), cross-tabulated against the v1 outcome (`ill_formed`, `match`, `clean`) | `n_f` per field (`D-eligible`) |
| **3. Present but non-eligible** | `S-O + S-B + S-N`, each with its **exclusion reason** (`over-length`, `blank`, `nested-in-wrong-typed`) | the string-value count of each stratum |
| **4. Record level** | each existing record is placed in exactly one of: *none*, *eligible only*, *non-eligible only*, *both*; with columns for R1 and R2 | `D-existing`, and separately `D-evaluable` |

Identities: level 1 = level 2 + level 3 for string values, for tag-containing values and for tag code points. A record is counted
once in the record-level table, so there is no double counting between strata.

Rules that keep this safe:
- The counter runs on the **parsed** strings, not the raw bytes, so a tag character written as a JSON surrogate-pair escape is one
  code point and a lone surrogate is counted as ill-formed, not as a tag.
- It is a **separate analysis counter**; the production detector, its patterns, normalization and order are untouched, and a
  tag-containing value is never counted as a v1 match unless the detector returned `match`.
- **Exposure note.** In the current design, `S-O`, `S-B` and `S-N` never reach the model-facing context (production drops them,
  plan section 3). Levels 1 and 3 are therefore **completeness evidence**, not exposure counts; they show whether a future DP-4
  implementation needs to consider anything beyond `S-E`.
- No extra request is needed: the raw JSON is already retained.

**Alternatives:** (a) keep eligible-only, as in the plan; (b) eligible plus one aggregate count of tag-containing non-eligible
values, without strata; (c) the full structure above. **Recommendation: (c)**, because it costs no requests, hides nothing, and keeps
levels apart. This is a measurement-scope proposal only; **it is not a detector change and not an implementation of DP-4**, and the
plan was not edited.

`OWNER APPROVAL: NOT APPROVED` — choose (a), (b) or (c) (recommended: (c)); an approved choice is then written into plan 7.3.

### 18.4 PRNG assessment — HMAC-SHA-256 in counter mode

| Requirement | Assessment | Still open |
| --- | --- | --- |
| Deterministic reproducibility | yes: the output depends only on the key and the message | none |
| Public test vectors | the primitive has published vectors (for example RFC 4231; **not fetched or re-run here**); the **construction** (layout plus mapping) has none and must get its own, made with a **synthetic** seed | the construction's vectors |
| Cross-runtime consistency | strong: HMAC-SHA-256 is standard everywhere; the realistic risk is an encoding mistake (byte order, integer width, big-integer conversion) | exact byte rules, verified by a second implementation |
| Uniform bounded integers | rejection on 64-bit words removes modulo bias; uniformity otherwise rests on the usual pseudorandom-function assumption, which is not proved here; sanity tests on synthetic data are checks, not proof | owner accepts the assumption |
| Counter encoding and byte order | must be fixed in the plan | see below |
| Seed entropy and custody | 256 bits from the operating system's random source; what matters here is **pre-commitment**, not secrecy: the seed is recorded and hashed before data exist, and kept by the owner with the hash in the authorization | who holds the authoritative copy |
| Algorithm and version in the manifest | a specification id, primitive name, label strings, counter width, word order, mapping rule, test-vector hash and tool hash | the identifier text |
| Independent reproduction | a second implementation in a different language or library reproduces the first draws for the synthetic seed and the draw-list hash | needs tooling authorization (A6); **unmet today** |

Against the alternatives (section 4.3): xoshiro256** is a good generator but has the highest port-error risk (exact 64-bit wrap and
rotation); PCG64 has variant ambiguity between libraries; MT19937 adds nothing. A standardized HMAC-based deterministic generator
(NIST SP 800-90A HMAC_DRBG) belongs to the same family but adds state and reseed rules that make a re-implementation harder; the
simple counter construction is enough because the sample is not a security secret. **Assessment: the evidence supports HMAC-SHA-256
in counter mode as the preferred option. It is not approved.**

**Details that still need the owner's approval**
1. Primitive: HMAC-SHA-256.
2. Key: the 32-byte seed itself (decoded from 64 hex characters).
3. Streams: either the stream label is part of the message, or sub-seeds are derived from the master seed by label. Recommended: the
   **label in the message** (simpler); section 4.4's wording allows either, and the specification must pick one.
4. Message: the ASCII label, one zero byte, then the counter.
5. Counter: unsigned 64-bit, big-endian, starting at 0, increased by 1 per 32-byte block.
6. Words: each block is read as four unsigned 64-bit big-endian words, in order.
7. Mapping: accept a word `v` only if `v < 2^64 − (2^64 mod N)`; the draw is `(v mod N) + 1`; otherwise read the next word.
8. Duplicates: discard and count; the first `k` distinct values form the ordered sample. With a frame of about 10^8 and 100,000
   draws, about 50 repeated draws would be expected (a hypothetical `N`; `N` itself is unresolved).
9. `N` fixed first (D4-A1); test vectors made with a synthetic seed only; HMAC vectors checked against the published ones.
10. The manifest identifiers (specification id, versions and hashes).

**No seed and no CID value was generated, and no sampler was implemented.**

`OWNER APPROVAL: NOT APPROVED` — approve, modify or reject items 1 to 10 (each may be answered separately).

### 18.5 Budget analysis (arithmetic audited 2026-11-30)

**Audit result.** Every figure in the earlier budget text was recomputed independently. **No arithmetic error was found.** The apparent
inconsistency (`10,000 × 3.5% = 350`) comes from a unit reading that treats one attempt as one CID. The documented unit is a request
that carries a **batch of up to 10 CIDs** (plan 4.3 step 3: "batches of 10 CIDs"; plan 4.8: "at most 10,000 requests (100,000
draws)"), and `h` is the share of **drawn CIDs**: `10,000 requests × 10 CIDs × 3.5% = 3,500`. Under the one-CID-per-attempt reading the
same target would need 35%, which is not the documented model. The audit did find **two real problems, both of wording**:
1. Labels such as "10,000 attempts / 100,000 draws" let a reader take attempts and draws as the same unit. The units are defined below.
2. The statement "about 3.6% gives about 95%" holds **only with zero retry and split overhead**. The recommended rule counts every
   attempt, so the realistic figure is lower (table 4: about 11% at 5% overhead). This is corrected in sections 4.5 and 12 and in the
   register. **No cap, allocation or approval field changed.**

**Units**

| Term | Meaning |
| --- | --- |
| draw | one CID in the ordered draw list (repeated values are discarded before retrieval) |
| batch | up to 10 draws sent in one request |
| planned request | the first HTTP request for a batch; it carries up to 10 draws |
| attempt | **every** HTTP request: planned requests, retries (503/504), second-pass re-requests, and single-CID splits of an oversized batch |
| proposed cap (D4-A4) | **10,000 attempts**. The nominal ceiling of 100,000 draws (`10 × 10,000`) is reached **only if no attempt is spent on overhead**. With overhead `o` (extra attempts per planned request) the draws processed are about `100,000 / (1 + o)` |
| `h` | the share of **drawn CIDs** that end as verified existing records (R1 + R2); R3 to R6 lower it |
| expected verified records per planned request | `10 × h` (for example 0.35 at `h` = 3.5%) |

A retry re-sends the same batch: it uses an attempt and adds **no** new draw. An oversized planned request is itself an attempt and is followed by up to 10 single-CID requests, so a split adds up to 10 extra attempts for the same 10 draws (corrected 2026-11-30; an earlier text said 9). A second-pass re-request likewise adds attempts and no draws. All of these are covered by
`o`. The pilot is counted the same way: 50 requests carry a nominal 500 draws.

**Model and assumptions.** The draw list is a uniform random sample of CIDs without replacement. If `M` of the `N` CIDs in the frame
would count as verified existing records, the number `X` found in `n` draws is exactly hypergeometric; the binomial `X ~ Binomial(n,
h)` with `h = M / N` is its standard approximation. The finite-population variance factor is `1 − n/N`, which is 0.999 at a
hypothetical `N` of 10^8 and `n` = 100,000 (a larger effect only if `N` were small; `N` is unresolved). Because draws are uniformly
random, correlation between neighbouring CIDs does **not** affect this count; the independence doubt in plan 8.3 concerns the
prevalence estimates, not this completion arithmetic. Limitations: `h` is `UNVERIFIED` and every value below is hypothetical; `h` is
assumed constant; and failures are **clustered by batch** (a failed batch loses up to 10 draws at once), which makes the outcome
more variable than the binomial. The probabilities are indicative, not predictions.

**Method and cross-check.** The reference value is an **exact** calculation with big-integer rational arithmetic. Two independent
floating-point methods (a continued-fraction regularized incomplete beta, and a log-space sum of binomial terms with a Lanczos
log-gamma) agree with it to better than `10^-10` at every tested point. The normal approximation is shown only as a reference and was
not used as verification (at `h` = 3.5% it gives 0.5034 against the exact 0.5024). Each threshold was located by bisection and then
confirmed exactly by evaluating the two neighbouring 0.001% grid points. The scripts were throwaway: standard output only, no files,
no network, no repository access.

**Table 1 — chance of reaching 3,500 on 100,000 draws (10,000 planned requests, zero overhead), exact**

| `h` | 3.0% | 3.4% | 3.5% | 3.6% | 3.7% | 3.8% | 4.0% and above |
| --- | --- | --- | --- | --- | --- | --- | --- |
| mean verified records | 3,000 | 3,400 | 3,500 | 3,600 | 3,700 | 3,800 | 4,000 |
| standard deviation | 53.9 | 57.3 | 58.1 | 58.9 | 59.7 | 60.5 | 62.0 |
| chance | 0.00% | 4.17% | **50.24%** | **95.65%** | 99.96% | 99.9998% | about 100% |

The earlier "50.2%" and "95.6%" are these values rounded and are **correct for zero overhead**.

**Table 2 — threshold `h` for a given completion probability, zero overhead (each confirmed exactly)**

| Attempt cap / nominal draws | Mean = target | 50% | 90% | 95% | 99% |
| --- | --- | --- | --- | --- | --- |
| 5,000 / 50,000 | 7.000% | 6.999% | 7.146% | 7.189% | 7.268% |
| **10,000 / 100,000** | **3.500%** | **3.500%** | **3.575%** | **3.596%** | **3.637%** |
| 40,000 / 400,000 | 0.875% | 0.875% | 0.894% | 0.899% | 0.910% |

**Table 3 — threshold `h` on the 10,000-attempt cap when overhead uses attempts** (`n = floor(100,000 / (1 + o))`)

| `o` | draws processed | 50% | 90% | 95% | 99% |
| --- | --- | --- | --- | --- | --- |
| 0% | 100,000 | 3.500% | 3.575% | 3.596% | 3.637% |
| 5% | 95,238 | 3.675% | 3.753% | 3.776% | 3.818% |
| 10% | 90,909 | 3.850% | 3.932% | 3.955% | 4.000% |
| 25% | 80,000 | 4.375% | 4.468% | 4.495% | 4.545% |

**Table 4 — chance of reaching 3,500 on the 10,000-attempt cap, by overhead and hypothetical `h` (exact)**

| `o` | 3.5% | 3.6% | 3.7% | 3.8% | 3.9% | 4.0% | 4.2% | 4.5% |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 0% | 50.24% | 95.65% | 99.96% | 100.00% | 100.00% | 100.00% | 100.00% | 100.00% |
| 5% | 0.18% | 10.89% | 66.10% | 97.90% | 99.99% | 100.00% | 100.00% | 100.00% |
| 10% | 0.00% | 0.00% | 0.88% | 21.74% | 78.41% | 99.00% | 100.00% | 100.00% |
| 25% | 0.00% | 0.00% | 0.00% | 0.00% | 0.00% | 0.00% | 0.72% | 95.72% |

**Reading the tables.** With every attempt counted, the proposed cap needs an existence share of roughly **3.8% or more at 5%
overhead** (4.0% at 10%) to complete reliably. At 3.5% to 3.6% it would more likely than not end in a shortfall. The expected
(mean) numbers of draws and requests do not change: `3,500 / h` draws and `350 / h` planned requests.

**Other figures re-derived (all confirmed)**
- Expected planned requests `350 / h`: 700 (50%), 1,750 (20%), 3,500 (10%), 7,000 (5%), 10,000 (3.5%), 17,500 (2%), 35,000 (1%), at
  4 per second about 2.9, 7.3, 14.6, 29.2, 41.7, 72.9 and 145.8 minutes. Expectation, not a guarantee.
- Mean thresholds of the small and large caps: 7.000% and 0.875%. Times at 4 per second: 20.8 minutes (5,000), 41.7 (10,000), 2.78
  hours (40,000).
- **The pilot cannot confirm the cap.** With 500 draws the standard error of the observed `h` is about 0.97% at `h` = 5% and
  0.63% at 2%, so it cannot separate 3.5% from 5%. It can reveal a very low or very high `h`, the share of no-value rows, response
  sizes and failure types. It is not a power check for the main cap.
- **Stop condition S3 needs a precise rule** (plan 4.8 leaves it as "the cap cannot reach the target"). Proposed: from 1,000
  requests, and every 500 requests after, compute the one-sided upper confidence limit `U` of `h` from the draws so far; stop S3 if
  `achieved + (draws the remaining attempts can still process, allowing for the observed overhead) × U` is below 3,500. Using the
  upper limit makes a futile stop rare rather than premature.
- **Stop conditions must depend on counts of classification, failures and throttling only, never on detector outcomes or review
  results,** so that stopping cannot select a favourable sample.
- Population B (18.2): `names + names ÷ 10` requests, for example 2,750 (about 11.5 minutes), 5,500 (22.9) and 8,250 (34.4); the
  combined pilot, main run and Population B cap is 50 + 10,000 + 6,000 = 16,050 attempts, about 66.9 minutes at 4 per second.
- **No budget is increased, and no automatic extension is proposed.** A shortfall is reported (section 4.6). The numbers here are
  unapproved proposals; D4-A4 and D4-B5 are the decisions.

### 18.6 Decision register

`Approval` is `NOT APPROVED` for every row that is not already decided. Rows marked `AD` are shown for completeness and are not reopened.

| ID | Subject | Class | Recommended (short) | Depends on | Blocks Stage 4 | Approval |
| --- | --- | --- | --- | --- | --- | --- |
| DP-1 to DP-10 | Stage 2 directions | `AD` | not reopened (no contradiction found) | | no | approved earlier |
| D4-1 to D4-5 | plan design, incl. the plan 4.4 reading of D4-1 | `AD` | not reopened | | no | approved earlier |
| D4-A1 | CID frame bound `N` and its dated source | `EE`, `SA` | research (A2), then freeze `N` | P1 | yes | NOT APPROVED |
| D4-A2 | PRNG | `RA` | HMAC-SHA-256 counter mode, items 1 to 10 of 19.2.1 (which supersedes the list in 18.4) | D4-A1 for vectors | yes | NOT APPROVED |
| D4-A3 | seed format, generation, selection, freeze, custody, change policy | `RA` | one 256-bit master seed from the OS random source, owner-held, frozen before the draw list, changed only for a pre-outcome tool defect | D4-A2 | yes | NOT APPROVED |
| D4-A4 | draw and request budgets, wall-clock cap, what counts as a request | `RA` | pilot 50 requests; main 10,000 attempts (nominal ceiling 100,000 CID draws); 2 hours; every attempt counted | `h` unknown | yes | NOT APPROVED |
| D4-A5 | response semantics, including R2 (18.1) | `RA`, `EE`, `SA` | Option B; Option A only if V5 succeeds; a versioned rule from an authorized pilot | P2, V1 to V6 | yes | NOT APPROVED |
| D4-A6 | stop conditions | `RA` | S1 to S7 with the precise S3 rule; stops use counts only | D4-A4 | yes | NOT APPROVED |
| D4-A7 | retries, permanent failures, indeterminate responses | `RA` | one retry for 503/504, one later pass, then R5 final, not replaced | D4-A5 | yes | NOT APPROVED |
| D4-B1 | source categories, acceptance criteria, source verification | `EE`, `SA` | hierarchy in 5.3; frozen lists; terms checked first | P4, D4-G1, A3 | yes (Population B) | NOT APPROVED |
| D4-B2 | category caps (quotas) | `RA` | ceilings only (30%), no floors, no invented quotas | D4-B1 | yes (B) | NOT APPROVED |
| D4-B3 | acceptance order and fill order | `RA` | seeded order; global block uniqueness; round-robin fill (F1) | D4-B2 | yes (B) | NOT APPROVED |
| D4-B4 | records without a usable InChIKey | `RA` | keep and flag | | yes (B) | NOT APPROVED |
| D4-B5 | Population B unit, deduplication, budget (18.2) | `RA` | U1; 6,000 attempts and 2 hours; retrieve in seeded order | D4-B1 to B3 | yes (B) | NOT APPROVED |
| D4-R1 | reviewers: qualifications, independence, coverage, second review, ambiguous items, raw-string access | `RA` | see 9; reviewers independent of the tool author and of whoever chose candidate expressions; blinded; second review at least 20% plus all disputed items | reviewer availability | review phase only | NOT APPROVED |
| D4-G1 | licensing, attribution, terms | `EE`, `SA` | research (A2, A4), then decide on legal review | P3 | yes | NOT APPROVED |
| D4-G2 | raw and derived storage, retention, access, deletion, provenance manifests | `RA` | section 7.3: local, outside any repository, bounded period, deletion recorded, manifests with hashes | D4-G1 | yes | NOT APPROVED |
| D4-12 | AI-agent access to raw strings | `RA` | counts, CIDs, field names, pattern ids and hashes only | | yes | NOT APPROVED |
| D4-C1 | candidate evaluation: whether, and which exact expressions | `SA` | decide after baseline evidence; five separate steps (section 11) | baseline evidence | candidate part only | NOT APPROVED |
| D4-C2 | analysis-only candidate harness | `SA` | same | D4-C1 | candidate part only | NOT APPROVED |
| D4-T | tooling location, deterministic output, integrity checks, separation from repository files | `RA`, `SA` | Alternative 2 (section 8); canonical JSON and hashes; automatic reconciliation checks; outputs outside the repository | A6 | yes | NOT APPROVED |
| D4-14 | reallocation, extra sources | `RA` | none | | no | NOT APPROVED |
| D4-X1 | DP-4 counter scope (18.3) | `RA` | option (c) | | yes (plan amendment first) | NOT APPROVED |
| P5 / DP-3 | authoritative Unicode comparison, exact versioned default-ignorable list, version-drift handling | `EE`, `SA`, `S6` | separate research authorization; Stage 4 only records versions | | **Stage 6 only** | NOT APPROVED |
| DP-4 implementation, DP-7b, D2-a adoption | detector and builder changes | `S6` | not decided; need Stage 4 evidence | Stage 4 | Stage 6 only | NOT APPROVED |

**Items the brief lists that have no ID of their own, and where they sit:** retry policy → D4-A7; reproducibility, determinism,
integrity checks, separation from repository files → D4-T; provenance and integrity manifests, derived storage, retention, access
restrictions, deletion and cleanup → D4-G2 (and plan 11.1); reviewer independence and second-reviewer coverage → D4-R1;
candidate-only review → D4-C1; version-drift handling and the exact default-ignorable list → P5 (Stage 6); target reconciliation
and shortfall reporting → plan 4.4 (approved reading of D4-1).

### 18.7 Decisions that make the plan ready versus authorizations that permit execution

**Readiness decisions** (this section): D4-A1 to A7, D4-B1 to B5, D4-R1, D4-G1, D4-G2, D4-12, D4-T, D4-X1, and the plan amendments
in 18.8. Answering them fixes the plan. It permits no action.

**Execution authorizations** (section 13.1, all separate, **none granted**):

| # | Authorization | State |
| --- | --- | --- |
| A1 | PubChem API access (pilot and main run separately) | not granted |
| A2 | external research: CID frame and response semantics | granted 2026-11-30, read-only documentation only (19.4); exercised (20.2) |
| A3 | external research: curated sources | granted in scope; not exercised (no source named or approved by category) |
| A4 | licensing and attribution verification | granted 2026-11-30, read-only documentation only; exercised in part (20.2) |
| A5 | raw data storage and retention | not granted |
| A6 | measurement tooling implementation | not granted |
| A7 | seed and PRNG: recording them and generating the draw list offline | not granted |
| A8 | request and draw budgets | not granted |
| A9 | reviewer selection and access to real data | not granted |
| A10 | candidate-evaluation harness | not granted |
| A11 | any source beyond the two populations; the Unicode data for P5 is separate | not granted |

### 18.8 Proposed amendments to the measurement plan (none applied)

1. **Plan 6.3:** the sentence that reclassification needs no new requests holds only for rules computed from the stored first response;
   add that a second-signal rule needs a targeted second pass over no-value rows (18.1).
2. **Plan 6.2 and 4.4 / estimands E1 to E3:** if option B or C is approved, label E1 to E3 as conditional on "at least one present
   value" and add the bounds; if C, rewrite the 4.4 wording.
3. **Plan 7.3:** replace the eligible-only counter with the structure in 18.3, if approved.
4. **Plan 4.8:** define what counts as a request, add the wall-clock cap, give S3 the precise rule, and state that stop conditions use
   counts only (18.5); put the approved PRNG and seed specification into the table.
5. **Plan 5:** add the unit, deduplication, global uniqueness, fill order, retrieval order, `not-retrieved` listing and the
   Population B budget (18.2).
6. **Plan 16.2:** add D4-B5 and D4-X1 to the register.
7. **Plan 8.2:** clarify that the existence share used in budgets is the verified-existing share.
8. to 13. See section 19.1 (global connectivity uniqueness, round-robin retrieval, the attempts wording, network errors versus the second pass, reviewer coverage, manifest fields).

### 18.9 Readiness verdict

**`NOT READY — OWNER DECISIONS REMAIN`.** Not one of the decisions above is approved, so the plan cannot be called methodologically
ready. External evidence also remains after those decisions (P1, P2 through a pilot, P3 and P4), and every execution authorization
in 18.7 is still to be granted. Stage 4 has not started, and H3 is **not complete**: Stages 4, 6, 7 and 8 remain.

## 19. Stage 4 Owner Decision Gate — Consolidated Package

**`PLANNING — NOT EXECUTED — NO EXTERNAL ACCESS AUTHORIZED`** · Added 2026-11-30 · **Phase 1 of the end-to-end workflow (decision closure). This is a gate: the workflow stops here until the owner answers.**

Rules for this section:
- Nothing here is approved. Every owner field is `NOT APPROVED` (see the Owner Approval Sheet at the end). Where this section "resolves"
  a technical question, it **proposes a specification that the owner still approves**; it does not decide on the owner's behalf.
- Technical facts that the repository settles are stated as facts, with their source. Nothing is invented; anything not established is
  marked `UNVERIFIED`.
- DP-1 to DP-10 and D4-1 to D4-5 are not reopened. No contradiction with them was found (19.1).
- The measurement plan was **not edited**. As of Phase 1 (current state in 20.6), authorizations A1 to A11 (section 13.1) were all `not granted`; no external research, PubChem
  access, seed or CID generation, sampling or corpus construction has been performed.

### 19.1 Reconciliation of the decision register with the measurement plan

Every decision ID of plan 16.2 appears in the register (18.6); D4-B5 and D4-X1 are the two additions, and the R2 question is a
sub-decision of D4-A5. Result of comparing the readiness proposals with the plan text:

| # | Topic | Plan position | Readiness position | Relation |
| --- | --- | --- | --- | --- |
| 1 | PRNG | 4.8: an example (SplitMix64 to xoshiro256**) | HMAC-SHA-256 counter mode (19.2.1) | the plan leaves it open; extension |
| 2 | Seed | 4.8: "an integer", a separate pilot seed | one 256-bit master seed, labels per stream | compatible (a 256-bit value is an integer); wording to settle |
| 3 | Cap unit | 4.8: "10,000 requests (100,000 draws)" | 10,000 **attempts**, nominal 100,000 draws | terminology differs; amendment |
| 4 | S3 | 4.8: "the cap cannot reach the target" | a precise rule (18.5) | extension |
| 5 | Network errors | 12: "the run stops and reports"; 4.8: a second pass | consecutive-failure stop plus a second pass (19.2.4) | **internal tension** in the plan; amendment |
| 6 | Existence rule | 6.2 to 6.3: R2 and the "no new requests" statement | R2 with present values versus no-value rows; a second-signal rule needs new requests | amendment |
| 7 | Estimands | 8.2: E1 to E3 over existing records | conditional on "at least one present value" with bounds | amendment if Option B or C |
| 8 | Connectivity uniqueness | 5.4: "at most one per block", acceptance "within each source category" | global across categories | **ambiguity**; amendment |
| 9 | Retrieval | 5.3 step 3: retrieve all frozen candidates | round-robin retrieval order until the cap; `not-retrieved` list | extension because of the budget |
| 10 | Population B budget and unit | none | U1; 6,000 attempts; 2 hours | extension (D4-B5) |
| 11 | DP-4 counter | 7.3: eligible fields only | stratified structure (18.3) | extension (D4-X1) |
| 12 | Reviewer coverage | 9.3: second reviewer on at least 20% | 20% plus every disputed, ambiguous and insufficient-context item | extension |
| 13 | Manifest | 11.1 | add the PRNG specification, counters and draw-list hash | extension |
| 14 | Register | 16.2 | add D4-B5 and D4-X1 | amendment |

Proposed plan amendments, continuing the list in 18.8 (items 1 to 7): **8** make connectivity uniqueness global (row 8); **9** round-robin
retrieval and the `not-retrieved` list (row 9); **10** replace "requests" with "attempts" in the cap and add the overhead wording
(19.2.3); **11** reconcile network errors with the second pass (row 5); **12** reviewer coverage (row 12); **13** manifest fields
(row 13). **None is applied.**

### 19.2 Technical specifications proposed for approval

#### 19.2.1 Sampling construction (D4-A2): exact specification `H3-S4-PRNG/1`

| # | Item | Proposed specification |
| --- | --- | --- |
| 1 | Primitive | HMAC-SHA-256 (RFC 2104 with SHA-256) from the runtime's standard cryptographic library; no hand-written primitive |
| 2 | Key and seed | the 32 raw bytes obtained by hex-decoding the 64-character lowercase master seed; used as the key directly (it is shorter than the 64-byte block, so no key hashing) |
| 3 | Domain separation | message = UTF-8 bytes of a **label**, then one `0x00` byte, then the counter. Labels carry the specification version: `H3-S4/1/popA-pilot`, `H3-S4/1/popA-main`, and `H3-S4/1/popB-order/<category-id>` |
| 4 | Counter | unsigned 64-bit, **8 bytes, big-endian**, starting at 0 for each label, plus 1 per 32-byte output block; never wraps (the run aborts instead) |
| 5 | Byte order of output | each 32-byte output is read as four unsigned 64-bit **big-endian** words, used in order; the next block is computed only after all four are used |
| 6 | Mapping to `1..N` | let `L = 2^64 − (2^64 mod N)`; a word `v ≥ L` is rejected and counted (`bias-rejected`); otherwise the CID is `(v mod N) + 1`. For `N` up to 2^31 − 1 the rejection probability is below 1.2 × 10^-10 |
| 7 | Duplicates | a CID already in the list, or (for the main stream) already in the pilot list, is discarded and counted (`duplicate`, `pilot-overlap`); the ordered list is the sequence of first occurrences, of length 500 (pilot) and 100,000 (main, the nominal ceiling) |
| 8 | Draw-list hash | SHA-256 of the UTF-8 text with one decimal CID per line, LF line endings, a final LF, in draw order |
| 9 | Manifest | specification id, primitive, key encoding, labels, counter width and start, word order, mapping rule, `N` with its source and date, list lengths, counts of words consumed, `bias-rejected`, `duplicate` and `pilot-overlap`, the seed hash (and the seed, as recorded by policy), the list hashes, the test-vector file hash, and the SHA-256 of each implementation |
| 10 | Independent reproduction | a second implementation, written separately (a different language or library), must reproduce, before any retrieval: the primitive vector, the construction vector file made from a **synthetic** seed and a stated `N`, and the real draw-list hash |

**Test vectors, kept apart.**
- *The primitive:* public HMAC-SHA-256 vectors exist (RFC 4231; the RFC was **not fetched** here). Locally, Node 24.22.2 reproduces test
  case 1 (key: 20 bytes of `0x0b`, data: `Hi There`, result `b0344c61d8db38535ca8afceaf0bf12b881dc200c9833da726e9376c2e32cff7`),
  matching the value remembered for that RFC. This is a runtime check, not an external verification.
- *The construction:* **no public vectors exist, and none are claimed.** They would be created at implementation (A6) from a synthetic seed and are
  trustworthy only if two independent implementations agree. Until then the construction is specified but unvalidated.
- A uniformity assumption rests on the usual pseudorandom-function property of HMAC; it is not proved here. Sanity tests on synthetic
  data are checks, not proof.

#### 19.2.2 Seed policy (D4-A3)

| Aspect | Proposed rule |
| --- | --- |
| Format | 64 lowercase hex characters (256 bits) |
| Generation | 32 bytes from the operating system's cryptographic random source, in **one dedicated step**, after the plan hash and `N` are frozen and **before** the draw list exists |
| Who | the owner generates it, or runs and approves the step; **the AI agent never chooses or generates the real seed**, and the step needs the separate authorization A7 |
| Freeze and commitment | frozen at that step; its SHA-256 is recorded in the owner's written authorization before any retrieval |
| Custody and access | the owner holds the authoritative copy; the manifest directory (local, outside any repository) holds a read-only copy; access is limited to the owner and the execution account. The seed is not a secret (the draw list must be reproducible), so custody means **integrity and pre-commitment**, not confidentiality |
| Manifest | the seed, its hash, and the freeze time |
| Interruption | never a reason to reseed; the run **resumes from the recorded stream position** |
| Permitted changes | (a) before any retrieval, if the seed was mis-recorded (the old one is reported); (b) after a run is **voided by the owner** for a defect, with the voided run's seed, outcomes and reason reported. Never because of throttling, slow progress, failures or unfavourable results |

#### 19.2.3 Attempt accounting and the overhead wording (D4-A4)

**Correction.** The previous text said a batch split into single-CID requests adds "up to 9" attempts. That was wrong. The oversized
planned request is itself an attempt, and it is followed by up to 10 single-CID requests, so a split adds **up to 10** extra
attempts. The tables in 18.5 are unaffected (they depend on the overhead ratio `o`, not on how it arises); the sentence is corrected in 18.5.

**Proposed wording for approval.** *The overhead ratio `o` is the number of retry attempts, second-pass attempts and split attempts,
divided by the number of planned requests. It is a ratio to planned requests, not a share of all attempts. The share of all attempts
is `o ÷ (1 + o)`.*

| `o` (extra ÷ planned) | share of all attempts | planned requests under a 10,000-attempt cap | draws processed |
| --- | --- | --- | --- |
| 5% | 4.76% | 9,524 | 95,238 |
| 10% | 9.09% | 9,091 | 90,909 |
| 25% | 20.00% | 8,000 | 80,000 |

Quantities recorded **independently**: draws, planned requests, retries, second-pass attempts, split attempts, pause events (no
attempt is consumed while paused), and failures by class. A planned request is the first HTTP request for a batch of up to 10 draws.

#### 19.2.4 Retry, failure and indeterminate handling (D4-A7)

What the production client does (`VERIFIED (repo)`: `client.ts:208-268`, `constants.ts:74-96`): at most **one** retry (`maxAttempts` 2), only
for HTTP 503 and 504, after 500 ms plus up to 500 ms of jitter, and **no retry** when the throttling header is Red or Black; a Black
status stops sending for 10 s; the 8 s client deadline and network failures are **not** retried; 400, 404 (mapped to `NOT_FOUND`) and
other statuses are not retryable; redirects are rejected. The proposed Stage 4 handling follows it:

| Response | Proposed handling | Attempts | Class |
| --- | --- | --- | --- |
| HTTP 200, parsable, expected shape | process the rows | 1 | R1, R2, or R5 `no-value` per the approved rule |
| 503 or 504 | one retry after 500 ms plus jitter, **unless** the throttle header is Red or Black; jitter comes from a **non-sampling** source so it never touches the seeded stream | +1 | still failing: queued for the second pass, R5 `transient` |
| Throttle header Red or Black | no retry; Black pauses sending for 10 s; no attempt is consumed while paused; three consecutive pauses stop the run (S5) | 0 | affected CIDs R5 |
| 8 s deadline or network failure | no immediate retry (as in production); queued for the second pass; **three consecutive failures with no success in between stop the run** (a hypothetical anchor; the owner sets the number) | 0 | R5 `transient` |
| HTTP 400, other statuses, redirects, unexpected shape | recorded; the **first occurrence pauses the run for owner direction** (S6) | 1 | R5 or R6 by sub-label |
| HTTP 404 | recorded raw; **not** classified R3 until the P2 rule exists (the code's `NOT_FOUND` mapping is not verified PubChem semantics) | 1 | R5 `http-404` until P2 |
| Response over 1 MiB | split into up to 10 single-CID requests; a single-CID response over the cap is R6 `oversize` | up to +10 | R1, R2 or R6 |
| Invalid JSON or UTF-8, row for an unrequested CID | no retry | 1 | R6 |
| **Second pass** | after the main stream, each queued CID is requested once more in batches of up to 10, **within the same attempt cap**; a CID that still fails is R5 `final`, not replaced | counted | R5 final or reclassified |

The second pass is recommended because unresolved nonresponse widens the bounds and, above 5% of drawn CIDs, removes the point
estimate (plan 8.3). Alternative: skip it when the target is already reached (fewer requests, wider bounds). It never exceeds the cap.

#### 19.2.5 Is a second independent existence signal available? (D4-A5)

**Established from the repository: no.** The repository contains no verified second signal.
- The only record of how PubChem treats an unknown CID is one single-CID property request (`PHASE2_CLOSURE.md:49-51`).
- The test double's "synonyms and images of an unknown CID get a 404" is an assumption, not live evidence (18.1).
- Nothing records what an **existing** record with none of the eight properties returns.

**Candidate classes, as hypotheses only** (nothing is verified): (1) the synonyms operation for the same CID, whose endpoint the repository
already uses; (2) another documented operation that returns the CID itself, if one exists (nothing in the repository); (3) a second property
request is **not** independent (same operation). A hypothesis qualifies only if the documentation (A2) describes it and a probe (A1)
shows it separates the cases.

**A validation problem to settle before Option A is credible.** A signal can only be validated if there is a **positive control**: an
existing record that has none of the eight properties. The eight CIDs in the repository fixtures all carry them, so none is such a
control. If no such record can be found, the signal's behaviour for no-value records can never be validated, and Option B stands
as the final rule. This is a reason to prefer Option B and to treat Option A as an upgrade only on evidence.

#### 19.2.6 Population B counting and fill rules (D4-B1 to D4-B5)

1. **Candidate and alias:** a candidate is one normalized source-list entry. Names resolving to the same CID merge into one candidate
   with every listing recorded; a repeated identifier in a list is one candidate.
2. **Ambiguity:** a name matching more than one CID is `ambiguous-name` and excluded unless the source supplies a disambiguating identifier.
3. **Order:** categories are in a pre-registered order; within each category candidates follow the seeded order of label
   `H3-S4/1/popB-order/<category-id>`. **Round-robin:** each round takes the next unprocessed candidate of every non-exhausted
   category, in the category order.
4. **Retrieval order is the same round-robin order,** in batches of up to 10 consecutive resolved candidates, so that a budget cut
   falls evenly across categories. Name resolution is done lazily in that order.
5. **Processing a candidate:** classify; then exclude with a reason (`ambiguous-name`, `unresolved-name`, `nonexistent-or-unavailable`,
   `duplicate-cid`, `connectivity-duplicate`, `category-cap`) or retain. A block already held by a record of **any** category excludes
   later candidates (global uniqueness); the first candidate in round-robin order keeps it.
6. **Counting:** only retained records that are verified existing (the approved rule of D4-A5) count toward 1,500. Failed retrievals
   and exclusions never count and are not replaced individually.
7. **Ceilings, no floors:** a category contributes up to its ceiling; when a category is exhausted the round-robin continues with the
   others **within their own ceilings**. That is not reallocation: no ceiling is raised and nothing is moved to Population A or to
   extra sources (D4-14).
8. **Stop:** 1,500 retained, or every category exhausted, or the attempt or wall-clock cap. Unreached candidates are listed as
   `not-retrieved`, and the report does not call the result a census when any exist.
9. **Source evidence required before a source is used (D4-B1):** name and publisher, URL, access date, revision date, identifier type,
   the exact terms statement with its source, how identifiers resolve to CIDs, a frozen checksum, and the reason for inclusion. A source
   without that dossier is not used. **No source is claimed verified, licensed or suitable here.**

### 19.3 Decision package (one entry per decision)

Fields: **State · Evidence · Options · Recommended · Rationale · Consequences · Dependencies · Blocks Stage 4.** Recommendations are
not approvals.

**D4-A1 — CID frame and dated source `N`**
State: unresolved. Evidence: the only maximum in the repository, 2,147,483,647, is an `xs:int` **validation limit** (`constants.ts:86-87`), never an observed PubChem maximum. Options: (a) a dated, authoritative published highest assigned CID or count; (b) the schema limit as the frame; (c) a bound found by the pilot. Recommended: (a). Rationale: defensible and dated; (b) is valid but wasteful; (c) risks frame bias. Consequences: results describe CIDs `1..N` at the snapshot; later CIDs are out of frame. Dependencies: research A2; P1. Blocks: yes.

**D4-A2 — PRNG and sampling construction (ten items, 19.2.1)**
State: proposed specification `H3-S4-PRNG/1`. Evidence: primitive reproduced a standard vector in Node 24.22.2; no vectors exist for the construction. Options: HMAC-SHA-256 counter mode; xoshiro256** with SplitMix64; PCG64; MT19937. Recommended: HMAC-SHA-256 counter mode, items 1 to 10. Rationale: standard primitive in every runtime, no hand-written 64-bit arithmetic, unbiased mapping. Consequences: the construction needs its own vectors and an independent reproduction before use. Dependencies: `N`; A6. Blocks: yes.

**D4-A3 — Seed policy (19.2.2)**
State: proposed. Evidence: plan 4.8 (an integer, pre-recorded, never changed). Options: owner-chosen value; OS-random 256-bit (recommended); a value derived from the plan hash. Recommended: OS-random 256-bit, owner-held, hash committed first. Rationale: no dependence on observed results. Consequences: a seed is fixed before data and reported with the run. Dependencies: D4-A2, A7. Blocks: yes. **The actual seed is not generated.**

**D4-A4 — Population A budget (units and wording in 18.5 and 19.2.3)**
State: proposed. Evidence: audited arithmetic: 3.5% gives 50.24% and 3.6% gives 95.65% with no overhead; with 5% overhead 3.6% gives 10.89% and 3.8% gives 97.90%; split overhead corrected to up to 10. Options: small (5,000 attempts), plan default (10,000), large (40,000); counting only first attempts. Recommended: pilot 50 requests, main 10,000 attempts (nominal 100,000 draws), 2 hours, every attempt counted, the overhead wording in 19.2.3. Rationale: bounded load. Consequences: with 5% overhead the cap needs roughly 3.8% or more; otherwise a shortfall is reported. Dependencies: `h` unknown. Blocks: yes. **No budget is increased.**

**D4-A5 — Existence semantics (R2) (18.1, 19.2.5)**
State: proposed. Evidence: V1 to V6 unverified; no second signal in the repository; no positive control for a no-value record. Options: A (verified second signal), B (no-value rows indeterminate), C (redefine the target). Recommended: B, with A only on evidence. Rationale: never counts an unverified record or relabels a possibly existing one. Consequences: E1 to E3 conditional with bounds; E3b, E4, E5 unaffected. Dependencies: A2, pilot A1. Blocks: yes.

**D4-A6 — Stop conditions**
State: proposed. Evidence: plan 4.8 S1 to S7; the precise S3 rule in 18.5. Options: the plan's text; the plan plus the precise S3 and counts-only principle. Recommended: the latter; stops never depend on detector or review results; three consecutive transient failures stop the run. Rationale: avoids a favourable-sample stop. Consequences: shortfall reported, nothing extended. Dependencies: D4-A4, A7. Blocks: yes.

**D4-A7 — Retries and failures (19.2.4)**
State: proposed. Evidence: production client behaviour, `client.ts:208-268`. Options: follow production (recommended); add retries for timeouts; skip the second pass. Recommended: the table in 19.2.4. Rationale: matches the audited client and the plan. Consequences: nonresponse is bounded; the run never loops. Dependencies: D4-A5. Blocks: yes.

**D4-B1 — Source hierarchy and evidence**
State: proposed; no source researched. Evidence: plan 5.2; 19.2.6 item 9. Options: identifier quality first with open citable sources; a single source; the in-repository catalog (no CIDs). Recommended: the hierarchy of 5.3 with the evidence dossier. Rationale: avoids ambiguous names and double counting. Consequences: a source without a dossier is unused. Dependencies: P4, D4-G1, A3. Blocks: yes (Population B).

**D4-B2 — Category ceilings**
State: proposed. Evidence: plan 5.5 (30%); at least four categories needed to reach 1,500 under 30%. Options: ceilings only; floors; proportional shares. Recommended: ceilings only, no floors, no invented quotas. Rationale: nothing is claimed about unseen frames. Consequences: fewer than four contributing categories makes a shortfall of at least 150 certain; nothing is reallocated. Dependencies: D4-B1. Blocks: yes (Population B).

**D4-B3 — Acceptance and round-robin order (19.2.6)**
State: proposed. Evidence: plan 5.4 is ambiguous on global uniqueness. Options: seeded round-robin (F1); priority fill (F2); proportional (F3). Recommended: F1, with global block uniqueness and retrieval in the same order. Rationale: no category is favoured, and a budget cut is even. Consequences: category counts follow what each can supply. Dependencies: D4-B2, seed label. Blocks: yes (Population B).

**D4-B4 — Records with no usable InChIKey**
State: proposed. Evidence: plan 5.4. Options: keep and flag; exclude. Recommended: keep and flag `no-connectivity-key`. Rationale: they cannot be checked, and exclusion would hide them. Consequences: they are counted separately. Dependencies: none. Blocks: yes (Population B).

**D4-B5 — Unit, deduplication, budget (18.2, 19.2.6)**
State: proposed. Evidence: plan 5.3 to 5.6; the 4 per second shared rate. Options: U1, U2, U3 for the unit; F1 to F3; global or per-category uniqueness; a cap of 6,000 attempts and 2 hours. Recommended: U1, F1, global, 6,000 attempts and 2 hours. Rationale: parallel to Population A's unit. Consequences: a list needing more than the cap is trimmed **before** retrieval; unreached candidates are listed. Dependencies: D4-B1 to B4. Blocks: yes (Population B). **The 1,500 is not changed.**

**D4-X1 — DP-4 counter scope (18.3)**
State: proposed. Evidence: plan 7.3 is eligible-only; non-eligible strata never reach the model. Options: (a) eligible only; (b) plus one aggregate; (c) the four-level structure. Recommended: (c). Rationale: nothing is hidden, no extra requests, no double counting (each string in exactly one stratum; each record in exactly one of four record groups). Consequences: levels 1 and 3 are completeness evidence, not exposure counts. Dependencies: none. Blocks: yes (plan amendment first). **The detector is not touched.**

**D4-G1 — Licensing, terms, attribution**
State: unresolved; nothing verified. Evidence: the repository states only that PubChem data is public (`phase3-sample.ts:8`). Options: bounded research then decide on legal review; proceed on assumption (not recommended). Recommended: research first. Rationale: storage and quoting depend on the terms. Consequences: no collection before the answers. Dependencies: P3; A2, A4. Blocks: yes.

**D4-G2 — Storage, retention, access, deletion**
State: proposed. Evidence: section 7.3. Options: local, outside any repository (recommended); no raw retention (outputs not recomputable); another location (needs explicit approval). Recommended: local-only, least privilege (owner and execution account only), no synchronized or backed-up folder, a named retention period, deletion of raw and intermediate files with the deletion recorded; derived hashes and counts kept only as G5 permits. Rationale: least exposure. Consequences: reproducibility only while raw data are retained. Dependencies: D4-G1. Blocks: yes.

**D4-12 — AI visibility of raw strings**
State: proposed. Evidence: PubChem text is untrusted and may itself be instruction-like. Options: counts, CIDs, field names, pattern ids and hashes only (recommended); excerpts for named items. Recommended: the first. Consequences: raw strings go to human reviewers only. Dependencies: none. Blocks: yes.

**D4-R1 — Reviewers (9)**
State: proposed; no reviewer confirmed. Options: one reviewer; one plus a second on at least 20%; plus all disputed items. Recommended: qualified, independent of the tool author and of whoever chose any candidate expression, blinded, second review at least 20% plus every ambiguous, insufficient-context and disputed item, codes not names. Consequences: effort scales with the unknown number of matches. Dependencies: reviewer availability. Blocks: the review phase only.

**D4-T — Tooling (8)**
State: proposed; no tool exists. Options: inside the repository; outside, hash-pinned (recommended). Recommended: outside the repository, canonical JSON with sorted keys, SHA-256 of every response body and manifest, automatic reconciliation checks that fail the run, tool and detector hashes recorded, outputs outside the repository. Consequences: implementation needs A6. Dependencies: D4-A2. Blocks: yes.

**D4-C1, D4-C2 — Candidate evaluation and harness**
State: not decided. Recommended: decide after the baseline evidence; keep the five steps of section 11 separate. Blocks: the candidate part only.

**D4-14 — Reallocation or extra sources**
State: none recommended. Blocks: no.

**P5 / DP-3 — Authoritative Unicode comparison**
State: open. Recommended: a separate research authorization. Blocks: **Stage 6 only**; Stage 4 records the Node, Unicode and ICU versions.

### 19.4 What the owner must authorize to leave this gate

The next phase (external evidence verification, Part 4) needs a **written scope**. A narrow request that would suffice:
- **Allowed:** reading, without logging in, named official PubChem and NCBI documentation pages for the CID frame (P1), API response
  semantics (P2) and data-use terms (P3, P4); for Population B, reading the terms and identifier formats of sources the owner
  names or approves by category; recording each in a dated source register (URL, publisher, access date, revision date, the exact fact,
  limits).
- **Not allowed:** any PubChem record, property or name request; any download of data; any Unicode data (P5 is separate); any source not named
  or approved; generating a seed or a CID.
- **Output:** a dated evidence note and an updated decision package. Probing the API (the pilot) is **a different authorization (A1)**.

This is a request template, not an authorization.

### 19.5 Phase status

Phase 1 (context verification, decision reconciliation, specification proposals, consolidated package): **complete**. Status: `NOT READY — OWNER DECISIONS REMAIN`.
Execution status: `NOT AUTHORIZED`. Next gate: the owner's answers in the Owner Approval Sheet and, separately, the Part 4 scope in 19.4.

## 20. Owner Decisions Recorded, Authorized Research and Stage 4 Closure Assessment

**`PLANNING — NOT EXECUTED — READ-ONLY DOCUMENTATION RESEARCH ONLY (§19.4) — NO PUBCHEM DATA ACCESS AUTHORIZED`** · Added 2026-11-30 · Verdict: **`NOT READY — OWNER DECISIONS REMAIN`** and **`EVIDENCE REQUIRED`**

This section records what the owner decided on 2026-11-30, what the authorized read-only research found, the reconciliation result, and the closure
and transition assessment. It selects no PRNG, seed, frame bound, budget, source or record rule. Nothing here is an execution authorization.

### 20.1 Owner decisions recorded (2026-11-30)

| # | Decision | Where it lands | What it does **not** do |
| --- | --- | --- | --- |
| 1 | Raw-data retention: **30 days** | D4-G2, the period half of sheet line 36 | does not authorize storing anything (A5 stays separate); does not set the storage path, the start of the 30 days or the deletion-evidence procedure (see 20.5 and 20.9) |
| 2 | Legal review: **not required initially**; reassess if source or data terms are ambiguous, restrictive, or need interpretation | D4-G1, sheet line 34 | not a legal conclusion; the reassessment triggers are the owner's (see 20.2, inference I2) |
| 3 | Part 4 research: **approved, strictly limited to the read-only research in 19.4** | sheet line 45; the research half of A2 and A4; A3 within the same scope | does not grant A1, A5, A6, A7, A8, A9, A10 or A11 |
| 4 | S3 stopping rule: the **95% one-sided hypergeometric upper confidence bound** approach | D4-A6, the S3 part of sheet line 20 | the exact parameters are not all established (20.3) |
| 5 | **No reviewer has been selected** | D4-R1, sheet line 41 stays `NOT APPROVED` | not a blocker for collection; it blocks the review phase only (plan 9, D4-R1) |

**Scheduling consequence of decision 1 (a constraint, not a new decision).** Raw strings are deleted after 30 days, but three Stage 4 activities need them: the independent re-run that must reproduce every output hash (plan 15), the owner's evidence review, and the human false-positive review (which needs a reviewer, decision 5). The plan does not say when the 30 days start. A start at the **end of the last raw write** (recorded in the manifest) is the reading that keeps the most time; under it, verification and review must finish inside the window, and any extension is an owner decision. Reviewer selection is still **not** a prerequisite for collection, but if the review phase cannot finish inside the window the raw strings are gone and only counts, hashes and manifests remain.

Already approved and preserved, not reopened: Population A 3,500 (verified existing records, plan 4.4), Population B 1,500, total 5,000 reported
separately, seeded uniform sampling without replacement, no pooling, the connectivity-layer restriction with visible exclusions and no automatic
reallocation, the standalone plan indexed from the README, the eight scanned fields, the denominator definitions, the R1 to R6 framework, and an
unchanged production detector. The sheet rows for decisions 1 to 4 are updated in place; every other row is unchanged.

### 20.2 Authorized read-only research (2026-11-30)

**Method and boundary.** Pages were read with a text fetch (four scoped reads), and the one readable page and two PubChem pages were then re-read directly
by me. Only documentation pages on `pubchem.ncbi.nlm.nih.gov` and `www.ncbi.nlm.nih.gov/home/about/policies/` were opened. **No** API or REST endpoint was
called, **no** compound record or property was requested, **no** dataset or file listing was opened, and **no** non-PubChem, non-NCBI source was read.

| # | Question | Page (publisher: NCBI/NLM, PubChem) | Accessed | Date on page | Result |
| --- | --- | --- | --- | --- | --- |
| 1 | data-use terms, copyright, scripting guidance (P3) | `https://www.ncbi.nlm.nih.gov/home/about/policies/` | 2026-11-30 14:03:24 UTC (direct); also by the fetch agent the same day | none shown | **readable**, 38,974 bytes; quotes below, each checked against the page text |
| 2 | API semantics, status codes, 404, limits (P2) | `https://pubchem.ncbi.nlm.nih.gov/docs/pug-rest` | 2026-11-30 (agent); 14:03:26 UTC (direct) | none | **not readable**: HTTP 200, 6,410 bytes of script, no documentation text |
| 3 | worked examples and error cases (P2) | `…/docs/pug-rest-tutorial` | 2026-11-30 (agent) | none | not readable (title only) |
| 4 | documented static copy, the one permitted fallback (P2) | `…/pug_rest/PUG_REST.html` | 2026-11-30 (agent) | none | not readable (title only) |
| 5 | request limits (P2, budgets) | `…/docs/programmatic-access` | 2026-11-30 (agent); 14:03:26 UTC (direct) | none | **not readable**: 6,493 bytes of script, no documentation text |
| 6 | throttling states and the header (P2) | `…/docs/dynamic-request-throttling` | 2026-11-30 (agent) | none | not readable (title only) |
| 7 | citation and attribution (P4) | `…/docs/citation-guidelines` | 2026-11-30 (agent) | none | not readable (title only) |
| 8 | data sources and depositor terms (P3) | `…/docs/data-sources` | 2026-11-30 (agent) | none | not readable (title only) |
| 9 | about PubChem | `…/docs/about` | 2026-11-30 (agent) | none | not readable (title only) |
| 10 | CID frame, counts, highest CID (P1) | `…/docs/statistics` | 2026-11-30 (agent) | none | not readable (title only) |
| 11 | snapshots, CID list (P1) | `…/docs/downloads` | 2026-11-30 (agent) | none | not readable (title only) |
| 12 | CID definition, deprecation (P1, P2) | `…/docs/glossary` | 2026-11-30 (agent) | none | not readable (title only) |

Population B sources: **not researched**. §19.4 allows reading terms of "sources the owner names or approves by category", and the owner has named none and
has not yet approved the categories (sheet line 25). Reading any third-party list or terms would exceed the approved scope.

**Verified external facts** (page 1 only; exact wording; the section is named):
- *Molecular Data Usage:* "NCBI itself places no restrictions on the use or distribution of the data contained therein." / "Nor do we accept data when the submitter has requested restrictions on reuse or redistribution." / "some submitters of the original data (or the country of origin of such data) may claim patent, copyright, or other intellectual property rights in all or a portion of the data" / "NCBI is not in a position to assess the validity of such claims and since there is no transfer of rights from submitters to NCBI, NCBI has no rights to transfer to a third party." / "NCBI cannot provide comment or unrestricted permission concerning the use, copying, or distribution of the information contained in the molecular databases."
- *Copyright Status of Webpages:* the page says some NCBI content "may be protected by U.S. and foreign copyright laws" and that "These include, but are not limited to PubMed Central (PMC) …, Bookshelf …, OMIM …, and PubChem. All persons reproducing, redistributing, or making commercial use of this information are expected to adhere to the terms and conditions asserted by the copyright holder." It also says "NLM provides no legal advice concerning distribution of copyrighted materials, consult your legal counsel."
- *Guidelines for Scripting Calls to NCBI Servers:* "Do not overload NCBI's systems. Users intending to send numerous queries and/or retrieve large numbers of records should comply with the following: Run retrieval scripts on weekends or between 9 pm and 5 am Eastern Time weekdays for any series of more than 100 requests. Send E-utilities requests to https://eutils.ncbi.nlm.nih.gov , not the standard NCBI Web address. Make no more than 3 requests every 1 second. Use the URL parameter email, and tool for distributed software, so that we can track your project and contact you if there is a problem."

**Repository observations** (not re-verified today): `constants.ts:4-8` records that PubChem's documentation read on 2026-11-27 gave "not more than 5 requests per second", a 30 s server limit and the
`X-Throttling-Control` header; `constants.ts:107` refers to PubChem's citation guidelines; `PHASE2_CLOSURE.md:49-51` records four live requests including one unknown CID answered HTTP 200 with a CID-only
row. None of this could be re-read from the pages above.

**Technical inferences** (not PubChem guarantees):
- **I1.** The scripting guidance names E-utilities and "NCBI servers"; the readable page does **not** say it governs PUG REST, and the PubChem-specific limits could not be read. If it did apply, the planned 4 requests per
  second would exceed 3 per second and any run of more than 100 requests should be off-peak. A conservative setting (at most 3 per second, off-peak) costs time only: 10,000 attempts take about 56 minutes, 6,000 about 33, and
  16,050 about 89 (against about 67 minutes at 4 per second). This is an A1 parameter, not yet decided.
- **I2.** The page names PubChem among content that may incorporate third-party copyrighted material. Under the owner's rule this is a possible legal-review reassessment point **only** for uses beyond the plan as designed (local
  storage for 30 days, counts and hashes, no quoting, no redistribution): quoting record text, keeping data past 30 days, committing CID lists or hashes, or publishing. For the plan as designed the readable evidence does not by
  itself contradict "not required initially".
- **I3.** The "no restrictions" sentence is stated for the NCBI molecular databases; the readable text does not state a PubChem-specific licence.

**Unresolved by this research (EVIDENCE REQUIRED):** the CID frame bound `N` and its dated source (P1); what PUG REST returns for a nonexistent CID, a record with none of the requested properties, a deprecated CID, and a mixed batch, the JSON Fault
shape, and the status-code table (P2, V1 to V6); the PubChem-specific request limits and throttling states; the PubChem citation and attribution requirement (P4); depositor-level terms and how to find them (P3). **Cause:**
the PubChem documentation pages are rendered by the browser and return no text to a text fetch. Probing the API to learn the same facts is **not** within this authorization (it is A1).

### 20.3 Reconciliation result

**§19.1 verified in full.** All 14 rows were re-checked against the plan text (4.8 for PRNG, seed, caps and S3; 12 for network errors; 5.3 and 5.4 for retrieval and uniqueness; 6.2 and 6.3; 7.3; 8.2; 9.3; 11.1; 16.2).
Each row is accurate. No row contradicts DP-1 to DP-10 or D4-1 to D4-5. The 3,500 target is not redefined (Option B counts the same records and only labels E1 to E3).

**Inconsistencies found in this pass, and treatment**

| # | Inconsistency | Treatment |
| --- | --- | --- |
| 1 | **Seed derivation and domain separation** are stated four ways: §4.4 (sub-seeds `pilot`, `main`, `popB-order` derived by the same keyed hash), §12 D4-A3 (sub-seeds by fixed labels), §12 D4-B3 ("its own seed" per category), §18.4 item 3 (either), and §19.2.1 item 3 (label in the message, `H3-S4/1/…`, one label per category) | corrected by pointer only: §19.2.1 is the single current proposal and is the one the sheet asks about; the sub-seed derivation is the alternative at sheet line 4; neither is approved, and no choice was made |
| 2 | §18.6 row D4-A2 points to "items 1 to 10 of 18.4", which §19.2.1 supersedes | pointer corrected |
| 3 | The S3 and S4 check cadence ("1,000 requests", "every 500 requests") does not say whether it counts attempts or planned requests | left open, listed in 20.4 |
| 4 | A wall-clock stop and a consecutive-network-failure stop are proposed but are not among S1 to S7 (plan 12 states the network stop in prose only) | left open; the plan is unchanged; sheet lines 16 and 21 |
| 5 | The second pass and S1: if the target is reached, does the second pass still run? | left open: sheet line 23 |
| 6 | The second pass uses attempts from the same cap, but S2 stops at the cap; whether attempts are reserved for it is unstated | left open: sheet lines 17 and 23 |
| 7 | "No authorization is granted" statements (§13, §18.7, §19 preamble) became out of date when the owner approved the research | updated (20.6) |
| 8 | The top banner said no external access was authorized | updated to the accurate status |

**Retries, second pass, request counting and stop conditions:** read together with 19.2.4 and the units in 18.5, they do not contradict one another. The open points are items 3 to 6 above, each tied to a sheet line.

### 20.4 S3 — the owner-approved approach stated precisely, and what is still missing

**Approach (approved):** a 95% one-sided upper confidence bound from the hypergeometric distribution, used to stop for futility.

**Statement.** Let `N_f` be the frame size (the integers `1..N`), `n` the number of draws with a final classification, and `x` the number of those that are verified existing records (R1 + R2 under the approved rule). Let `X ~
Hypergeometric(N_f, M, n)` where `M` is the number of verified-existing CIDs in the frame. The upper limit is `M_U = max{ M : P(X ≤ x | N_f, M, n) > 0.05 }`. The futility test projects the final count as
`x + r · (M_U − x) / (N_f − n)`, where `r` is the number of draws the remaining attempts can still process (allowing for the observed overhead), and stops if the projection is below 3,500. The earlier text in 18.5 used
`x + r · U` with `U = M_U / N_f`; the two agree to within a factor of about `1 + n/N_f`, which is negligible when `n ≪ N_f`.

**Not yet reproducible. The exact missing items:**
1. **`N_f`:** unknown until P1 is resolved (EVIDENCE REQUIRED). The hypergeometric limit cannot be computed without it.
2. **Which projection:** `x + r · U` (as written in 18.5) or the hypergeometric-consistent form above. The owner approved "the approach", not a single formula.
3. **What counts in `n` and `x`:** only final classifications; the treatment of draws still pending (queued for the second pass) is unstated. For a **futility** stop, the conservative choice is to treat pending transient R5 as possible successes and **never** to treat no-value rows as successes under Option B.
4. **Population:** the main stream excludes the pilot's draws, so the population is the frame minus the pilot draws; the effect is negligible but must be stated.
5. **`r`:** the attempts reserved for the second pass and the observed overhead (`o`) must be stated.
6. **Check cadence unit:** attempts or planned requests (inconsistency 3 above).
7. **Computation:** an exact hypergeometric tail (not a normal approximation), with reference values, to be fixed in the tool specification (A6).
8. **Multiplicity:** the 95% level applies to each look separately and is **not** a family-wise level across the roughly nineteen checks of a 10,000-attempt run; the rule is intended to stop rarely, and a futile stop only ends the run with a reported shortfall, but this is a stated limitation.

Items 2, 3, 5 and 6 are specification choices to be frozen in the plan at Part 5; item 1 needs external evidence; none is decided here.

### 20.5 Consolidated register (one line per item; no new IDs)

Classes: `APPROVED` · `RESEARCH COMPLETED` · `EVIDENCE REQUIRED` · `OWNER DECISION REQUIRED` · `SEPARATE EXECUTION AUTHORIZATION REQUIRED` · `DEFERRED — NOT A STAGE 4 BLOCKER`.

| Item | Class | Blocks | Note |
| --- | --- | --- | --- |
| Part 4 research scope (A2, A4; A3 within scope) | `APPROVED`; `RESEARCH COMPLETED` for the readable page, the rest of the research did not yield text | — | 20.2 |
| CID frame bound `N` and dated source (D4-A1) | `EVIDENCE REQUIRED` | corpus execution (A7 needs `N`) | PubChem pages unreadable by text fetch |
| PRNG algorithm and byte layout (D4-A2) | `OWNER DECISION REQUIRED` (sheet lines 2 to 10) | corpus execution | spec in 19.2.1; construction has no public vectors |
| Seed generation, custody, freeze (D4-A3) | `OWNER DECISION REQUIRED` (11 to 13); generation itself `SEPARATE EXECUTION AUTHORIZATION REQUIRED` (A7) | corpus execution | the seed is not generated |
| Pilot and main request budgets (D4-A4) | `OWNER DECISION REQUIRED` (14 to 18); `SEPARATE EXECUTION AUTHORIZATION REQUIRED` (A8) | corpus execution | rate and window per I1 |
| Response semantics and R2 (D4-A5) | `EVIDENCE REQUIRED` (V1 to V6) and `OWNER DECISION REQUIRED` (19); pilot needs A1 | corpus execution | Option B recommended |
| S1 to S7 and S3 (D4-A6) | S3 approach `APPROVED`; parameters `EVIDENCE REQUIRED` (`N_f`) and `OWNER DECISION REQUIRED` (20, 21) | corpus execution | 20.4 |
| Retries and second pass (D4-A7) | `OWNER DECISION REQUIRED` (22 to 24) | corpus execution | 20.3 items 4 to 6 |
| Population B sources, categories, acceptance criteria (D4-B1) | `OWNER DECISION REQUIRED` (25: approve or name the categories) then `EVIDENCE REQUIRED` | Population B execution | no third-party source researched |
| Population B caps and fill order (D4-B2, B3, B4) | `OWNER DECISION REQUIRED` (26 to 28) | Population B execution | |
| Population B unit, deduplication, budget (D4-B5) | `OWNER DECISION REQUIRED` (29 to 32) | Population B execution | |
| D4-X1 tag-character counter scope | `OWNER DECISION REQUIRED` (33) | corpus execution (plan amendment first) | |
| 30-day retention (D4-G2) | `APPROVED` (the period); path, clock start and deletion evidence `OWNER DECISION REQUIRED` (35, 36, 37); storage itself `SEPARATE EXECUTION AUTHORIZATION REQUIRED` (A5) | corpus execution | 20.1 and 20.6 |
| Legal review (D4-G1) | `APPROVED` (not required initially) | — | reassess per I2 |
| Licensing and attribution evidence (D4-G1) | `EVIDENCE REQUIRED` | corpus execution | NCBI-level facts read; PubChem pages unreadable |
| AI-agent visibility (D4-12) | `OWNER DECISION REQUIRED` (38): confirm the default | — | until confirmed, the standing rule applies: no raw string is shown to any AI agent |
| Reviewer selection and availability (D4-R1) | `DEFERRED — NOT A STAGE 4 BLOCKER` for collection; `SEPARATE EXECUTION AUTHORIZATION REQUIRED` (A9) for the review phase; qualifications and coverage `OWNER DECISION REQUIRED` (39, 40) | review phase only | no reviewer selected (decision 5) |
| Tooling location and implementation (D4-T) | `OWNER DECISION REQUIRED` (42, 43); `SEPARATE EXECUTION AUTHORIZATION REQUIRED` (A6) | corpus execution | |
| Manifest and integrity requirements | `OWNER DECISION REQUIRED` (10, 43) | corpus execution | content specified in 19.2.1 |
| Candidate evaluation (D4-C1, C2; A10) and additional sources (A11; D4-14) | `DEFERRED — NOT A STAGE 4 BLOCKER` | candidate part only | not needed for the baseline measurement |
| P5 / DP-3 authoritative Unicode comparison; DP-4, DP-7b, D2-a implementation | `DEFERRED — NOT A STAGE 4 BLOCKER` | **Stage 6 only** | separate authorization |

### 20.6 Execution authorizations

| # | Authorization | State |
| --- | --- | --- |
| A1 | PubChem API access (pilot and main separately) | **not granted** |
| A2 | external research: CID frame and response semantics | **granted 2026-11-30 for documentation reading only (19.4); exercised; the PubChem pages returned no text** |
| A3 | external research: curated sources | granted in scope; **not exercised** (no source named or approved by category) |
| A4 | licensing and attribution verification | **granted 2026-11-30 for documentation reading only; exercised; partial (NCBI policies read)** |
| A5 | raw data storage and retention | **not granted** (the 30-day period is decided; storage is not authorized) |
| A6 | measurement tooling implementation | **not granted** |
| A7 | seed and PRNG, draw list | **not granted** |
| A8 | request and draw budgets | **not granted** |
| A9 | reviewer selection and access to real data | **not granted** |
| A10 | candidate-evaluation harness | **not granted** (deferred) |
| A11 | additional external sources | **not granted** (deferred) |

### 20.7 Stage 4 acceptance criteria (plan 15)

| # | Criterion | Result |
| --- | --- | --- |
| 1 | all mandatory owner decisions approved | **FAIL**: decisions 1 to 5 recorded; most of the 45 sheet lines remain open |
| 2 | required external evidence verified | **BLOCKED**: P1 and P2 unresolved; P3 partial; P4 unresolved; PubChem pages unreadable by text fetch |
| 3 | licensing and data governance resolved | **BLOCKED**: retention and legal-review stance decided; PubChem-specific terms unread |
| 4 | sampling and retrieval methodology frozen | **FAIL** |
| 5 | separate execution authorization received | **FAIL**: research only |
| 6 | Population A completed or its stop reached | **BLOCKED**: not started |
| 7 | Population B completed or its stop reached | **BLOCKED**: not started |
| 8 | sample and manifest reproducibility verified | **BLOCKED** |
| 9 | record classification reconciled | **BLOCKED** |
| 10 | field denominators reconciled | **BLOCKED** |
| 11 | V1 detector measurement completed | **BLOCKED** |
| 12 | DP-4 measurement completed under the approved scope | **BLOCKED** |
| 13 | reviewer protocol completed | **BLOCKED**: no reviewer |
| 14 | statistical results independently checked | **BLOCKED** |
| 15 | deviations and residual risks documented | **BLOCKED**: planning-stage limitations are documented; execution deviations cannot exist yet |
| 16 | raw and derived data handled per approved policy | **BLOCKED**: no data exist; policy partly decided |
| 17 | final report completed | **BLOCKED**: not started |
| 18 | owner explicitly accepts the results | **BLOCKED**: nothing to accept |

**Status:** `NOT READY`. Stage 4 can be closed as a **planning and readiness milestone** only when the owner decisions of 20.5 are answered and the frozen plan is produced; it **cannot** be closed as a completed corpus measurement,
because no corpus has been collected or measured.

### 20.8 Stage and transition assessment

| Stage | State (authoritative inventory, `PHASE3_GEMINI_DESIGN.md:823-834`) |
| --- | --- |
| 1 to 3 | done |
| **4** | **not started (planning and readiness written; read-only documentation research done in part)** |
| 5 | reported complete; uncommitted. Not the next stage |
| 6 | not started; needs the Stage 4 evidence reviewed, the P5 comparison, an approved scope and a separate implementation authorization |
| 7 | Stage 7a (Tranche A only) done; the full Stage 7 is not |
| 8 | not started; needs a separate authorization |

**The next genuinely uncompleted stage is Stage 4 itself (corpus measurement).** Stage 5 is already complete, so there is nothing to implement next. Stage 6 depends on Stage 4 evidence (DP-1, DP-10) and cannot start before it. No
other stage can be advanced without Stage 4, except the separately authorized P5 research and, later, a decision on whether to commit Tranche A (Stage 8).

### 20.9 Exact next action

1. **Evidence (needs no new scope):** the PubChem pages of 20.2 (rows 2 to 12) must be read with a tool that renders the page. The owner may do this in a browser and paste the text of the frame, API-semantics, limits and citation
   pages, or enable a browser tool for this session. This stays within §19.4 because the pages and purposes are unchanged. Without it, `N`, the response semantics and the PubChem terms stay unresolved.
2. **Owner answers on the sheet:** at minimum the lines that block corpus execution (2 to 24, 29 to 33, 35 to 38, 42 to 43), the Population B category approval (line 25), and, newly: the request rate and window for A1 (I1), and the start of the 30 days.
3. Then the plan is frozen (Part 5), after which the A-series authorizations (A5 to A8, then A1 pilot and main) are requested, each separately.

## Owner Decision Summary (index of open decisions)

This is the compact index from the first edition. Section 18 holds the analysis, section 19 the consolidated decision package, and the Owner Approval Sheet at the end lists every independent decision.

**Verdict: Stage 4 is not ready to execute. Nothing external has been done or authorized.**

| ID | Decision | Recommended option | Blocks |
| --- | --- | --- | --- |
| D4-A1 | frame bound `N` | authorize research for a dated authoritative figure | Stage 4 |
| D4-A2 | PRNG | HMAC-SHA-256 counter mode; unbiased 64-bit rejection | Stage 4 |
| D4-A3 | seed policy | one 256-bit master seed from the OS random source, derived labels, frozen before data | Stage 4 |
| D4-A4 | request budget | pilot 50, main 10,000 attempts, wall-clock cap; all attempts counted | Stage 4 |
| D4-A5 | existence semantics, incl. R2 | Option B; Option A only if a second signal is verified | Stage 4 |
| D4-A6 | stop conditions | S1 to S7 | Stage 4 |
| D4-A7 | permanent failures | retry, second pass, R5 final | Stage 4 |
| D4-B1 | curated sources | pre-registered, identifier quality first | Stage 4 (B) |
| D4-B2 | category caps | 30% | Stage 4 (B) |
| D4-B3 | acceptance order | seeded, own seed | Stage 4 (B) |
| D4-B4 | no InChIKey | keep and flag | Stage 4 (B) |
| D4-B5 `NEW` | Population B budget and unit | cap; 1,500 = retained existing records | Stage 4 (B) |
| D4-R1 | reviewers and coverage | plan defaults | review phase |
| D4-G1 | licensing and attribution | research (A2, A4), then decide on legal review | Stage 4 |
| D4-G2 | retention and storage | conservative default, section 7 | Stage 4 |
| D4-12 | AI visibility of raw strings | counts and hashes only | Stage 4 |
| D4-C1/C2 | candidates and harness | decide after baseline evidence | candidate part |
| D4-T | tooling location | Alternative 2, owner may choose 1 | Stage 4 |
| D4-X1 `NEW` | DP-4 counter coverage | approve the amendment | Stage 4 |
| D4-14 | reallocation | none | nothing |
| P5 / DP-3 comparison | authoritative Unicode check | separate research authorization | **Stage 6 only** |

**The owner must still decide:** all rows above, whether a legal review is wanted (G11), and whether to authorize the bounded
external research that comes first (section 15, step 2). **No decision in this report has been made on the owner's behalf.**

## Owner Approval Sheet

Every independent owner decision of Stage 4, each separate. **Nothing is approved.** "Rec." is a recommendation, not a decision. Answer
each line with *approve*, *modify (say how)* or *reject*; one answer never covers another line. Answering the sheet makes the plan
ready for freezing; it authorizes no research, access or execution (those are A1 to A11, section 13.1).

| # | Decision | Options | Rec. | Response |
| --- | --- | --- | --- | --- |
| 1 | D4-A1 frame approach | (a) dated authoritative `N`; (b) schema limit; (c) pilot bound | (a) | `NOT APPROVED` |
| 2 | D4-A2 item 1 primitive | HMAC-SHA-256; xoshiro256**; PCG64; MT19937 | HMAC-SHA-256 | `NOT APPROVED` |
| 3 | D4-A2 item 2 key | the 32 decoded seed bytes | as stated | `NOT APPROVED` |
| 4 | D4-A2 item 3 domain separation | labels `H3-S4/1/popA-pilot`, `…/popA-main`, `…/popB-order/<category-id>`; or derived sub-seeds | labels in the message | `NOT APPROVED` |
| 5 | D4-A2 item 4 counter | 8 bytes, big-endian, from 0, +1 per block | as stated | `NOT APPROVED` |
| 6 | D4-A2 item 5 output words | four 64-bit big-endian words per block, in order | as stated | `NOT APPROVED` |
| 7 | D4-A2 item 6 mapping | reject `v ≥ 2^64 − (2^64 mod N)`; `(v mod N) + 1` | as stated | `NOT APPROVED` |
| 8 | D4-A2 item 7 duplicates | discard and count; pilot overlap excluded from the main list; lengths 500 and 100,000 | as stated | `NOT APPROVED` |
| 9 | D4-A2 item 8 draw-list hash | SHA-256 of one decimal CID per line, LF | as stated | `NOT APPROVED` |
| 10 | D4-A2 items 9 and 10 manifest and independent reproduction | the fields in 19.2.1; a second implementation before any retrieval | as stated | `NOT APPROVED` |
| 11 | D4-A3 seed format and generation | 256-bit OS-random; owner-chosen; derived from the plan hash | 256-bit OS-random | `NOT APPROVED` |
| 12 | D4-A3 who generates, and when it is frozen | the owner (or an owner-run step); frozen before the draw list; hash committed first | as stated | `NOT APPROVED` |
| 13 | D4-A3 custody, interruption and change policy | as 19.2.2 | as stated | `NOT APPROVED` |
| 14 | D4-A4 pilot cap | 50 requests (nominal 500 draws) | 50 | `NOT APPROVED` |
| 15 | D4-A4 main cap | 5,000; 10,000; 40,000 attempts (nominal 10 × draws) | 10,000 | `NOT APPROVED` |
| 16 | D4-A4 wall-clock cap | none; 2 hours; other | 2 hours | `NOT APPROVED` |
| 17 | D4-A4 what counts as an attempt | every HTTP request; first attempts only | every HTTP request | `NOT APPROVED` |
| 18 | D4-A4 overhead wording (19.2.3, split corrected to up to 10) | as proposed; reword | as proposed | `NOT APPROVED` |
| 19 | D4-A5 / R2 existence rule | A; B; C | B (A only on evidence) | `NOT APPROVED` |
| 20 | D4-A6 stop conditions, precise S3, counts-only principle | as 18.5; the plan's text | as 18.5 | `PARTLY APPROVED 2026-11-30`: the S3 approach (95% one-sided hypergeometric upper confidence bound) is approved; its parameters (20.4) and the rest of the line are `NOT APPROVED` |
| 21 | D4-A6 consecutive-failure stop | 3 (anchor); other | 3 | `NOT APPROVED` |
| 22 | D4-A7 retry rules (19.2.4) | as the table; add retries for timeouts | as the table | `NOT APPROVED` |
| 23 | D4-A7 second pass | always within the cap; skip when the target is reached | always | `NOT APPROVED` |
| 24 | D4-A7 unexpected status or shape | pause for owner direction (S6) | pause | `NOT APPROVED` |
| 25 | D4-B1 source hierarchy and evidence dossier | as 5.3 and 19.2.6 item 9 | as stated | `NOT APPROVED` |
| 26 | D4-B2 category ceilings | ceilings only (30%); floors; proportional | ceilings only | `NOT APPROVED` |
| 27 | D4-B3 round-robin order and retrieval order | F1; F2; F3 | F1, same order for retrieval | `NOT APPROVED` |
| 28 | D4-B4 no-InChIKey records | keep and flag; exclude | keep and flag | `NOT APPROVED` |
| 29 | D4-B5 unit | U1; U2; U3 | U1 | `NOT APPROVED` |
| 30 | D4-B5 global block uniqueness | global; per category | global | `NOT APPROVED` |
| 31 | D4-B5 deduplication and alias rules | as 19.2.6 items 1 and 2 | as stated | `NOT APPROVED` |
| 32 | D4-B5 Population B budget | 6,000 attempts and 2 hours; other | 6,000 and 2 hours | `NOT APPROVED` |
| 33 | D4-X1 DP-4 counter scope | (a); (b); (c) | (c) | `NOT APPROVED` |
| 34 | D4-G1 authorize bounded research on terms; legal review wanted? | yes or no, and which | research first | `APPROVED 2026-11-30`: bounded research authorized (read-only, 19.4 only); legal review not required initially, to be reassessed if terms are ambiguous, restrictive or need interpretation |
| 35 | D4-G2 storage and access | local-only, least privilege; other | local-only | `NOT APPROVED` |
| 36 | D4-G2 retention period and deletion | a named period; then deletion, recorded | owner names the period | `PARTLY APPROVED 2026-11-30`: retention period 30 days; the start of the 30 days, the deletion-evidence procedure and the storage path are `NOT APPROVED` |
| 37 | D4-G2 derived data in the repository | none until G5 is answered | none until G5 | `NOT APPROVED` |
| 38 | D4-12 AI visibility of raw strings | counts and hashes only; named excerpts | counts and hashes only | `NOT APPROVED` |
| 39 | D4-R1 reviewer qualifications and independence | as 9 | as stated | `NOT APPROVED` |
| 40 | D4-R1 coverage | 20% plus every disputed, ambiguous and insufficient-context item | as stated | `NOT APPROVED` |
| 41 | D4-R1 reviewers (who, how many, how much time) | the owner names them | none confirmed | `NOT APPROVED` |
| 42 | D4-T location | inside; outside and hash-pinned | outside | `NOT APPROVED` |
| 43 | D4-T integrity and determinism | canonical JSON; hashes; automatic reconciliation checks | as stated | `NOT APPROVED` |
| 44 | Plan amendments 1 to 13 (18.8 and 19.1) applied only after the matching decisions | apply; do not apply | apply after approval | `NOT APPROVED` |
| 45 | Part 4 scope (19.4) | the narrow scope; other | the narrow scope | `AUTHORIZED 2026-11-30`: read-only documentation research within 19.4 only; A1 and A5 to A11 are not granted |

Rows 20, 34, 36 and 45 record owner decisions of 2026-11-30 (section 20.1); no other row changed. Line 41: no reviewer has been selected.

**Not asked now:** D4-C1, D4-C2 (decide after the baseline evidence), D4-14 (none), P5 / DP-3 (a separate research authorization before Stage 6).

**Status: `NOT READY — OWNER DECISIONS REMAIN`.** After these answers, the external evidence (P1 to P4) and the execution authorizations A1 to
A11 are still required. Stage 4 has not started, and H3 is not complete.
