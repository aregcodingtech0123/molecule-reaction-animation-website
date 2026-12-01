# H3 Stage 4 — PubChem corpus measurement plan

**Status: `PLANNED — NOT EXECUTED`** · **Date written:** 2026-11-29 · **Execution: `NOT AUTHORIZED`**

**Status notice (2026-11-30): `WAIVED / NOT EXECUTED`.** On 2026-11-30 the owner waived Stage 4 under a revised H3 scope (`H3_SCOPE_REVISION_AND_CLOSURE_PLAN.md`). This plan was **not executed** and is kept only as a historical planning document. Its sample sizes, formulas, stop rules, candidate evaluations and collection procedures are proposals that were never run; they are **not execution evidence**, and the waiver is not a pass. This document and the waiver authorize no PubChem access, no corpus collection and no measurement. Everything below is the original text, unchanged apart from section 16.3 and this notice.

**Purpose.** This is the plan for Stage 4 of the H3 workstream (instruction-like text detection for PubChem values that enter the
Gemini context): a bounded, reproducible measurement of how the unchanged v1 detector behaves on real PubChem records, and the
evidence needed before any detector change is considered. It is a plan only: **nothing in it has been run, and writing it authorizes
nothing.** In particular it does not authorize any PubChem or other network access, CID generation or sampling, corpus creation,
measurement, tooling, candidate evaluation, Stage 6 implementation, or acceptance, commit or push.

## 0. How to read this document

Every item carries one of these labels.

| Label | Meaning |
| --- | --- |
| `OWNER-APPROVED — PLAN DESIGN` | the owner approved this as part of the plan design; it is **not** an execution authorization |
| `PROPOSED DEFAULT` | the plan's suggestion; not decided |
| `UNRESOLVED — OWNER DECISION REQUIRED` | no default is assumed; execution cannot start without a decision |
| `SEPARATE AUTHORIZATION REQUIRED` | needs its own explicit authorization before it is done |
| `UNVERIFIED` | a claim or assumption that has not been checked here |

**Relationship to other records.** The owner's Stage 2 direction for the measurement (DP-10) is recorded in `PHASE3_GEMINI_DESIGN.md`
("H3 Stage 2 decision record"). This plan elaborates it; it does not replace or modify it. Measurements produced under this plan are
**evidence**, not acceptance of any residual risk (DP-9: no residual risk is accepted).

## 1. Owner-approved plan design

| ID | Decision | Status | How it is represented below |
| --- | --- | --- | --- |
| D4-1 | Allocation: Population A (random CID) **3,500** compounds; Population B (curated/popular) **1,500**; total target **5,000** | `OWNER-APPROVED — PLAN DESIGN` | sections 4, 5, 8. These are **targets**, not guaranteed retrieval counts: achieved counts, exclusions and shortfalls are always reported. Population A's 3,500 means verified existing records (R1 + R2), not detector-evaluable records (section 4.4). |
| D4-2 | Population A is a seeded uniform sample **without replacement** over a defined CID frame, with rejection handling and explicit accounting of ineligible draws; the procedure must be reproducible | `OWNER-APPROVED — PLAN DESIGN` (direction only) | section 4. The frame bound, PRNG, seed policy, pilot, draw cap, stop conditions and treatment of permanent failures are **not** decided; they are proposed in section 4.8 and listed in section 16. |
| D4-3 | DP-4 is measured as **two separate things**: the production v1 baseline (the unchanged detector's actual result) and a separate descriptive DP-4 policy counter of fields containing Unicode tag characters U+E0000–U+E007F | `OWNER-APPROVED — PLAN DESIGN` | section 7: separate tables. The v1 detector does **not** implement the DP-4 withholding direction, and a tag-containing field is never counted as a v1 detector match merely because it contains tag characters. |
| D4-4 | The primary curated/popular sample keeps the connectivity-layer diversity restriction; what it can exclude is documented; excluded candidates are counted and reported separately and remain visible; no automatic reallocation of unused slots | `OWNER-APPROVED — PLAN DESIGN` | section 5.4 to 5.6. Any reallocation needs a separate owner decision. |
| D4-5 | This plan document and one README index entry | `OWNER-APPROVED — PLAN DESIGN` | this file; `README.md` "Documents" table |

## 2. Carried-forward decisions (Stage 2 record)

Summarized only; the record in `PHASE3_GEMINI_DESIGN.md` is authoritative.

- **DP-1:** v1 is the baseline. OVR-a (verb inflections and separators for `PCP-OVR-1`) and ROLE-a (contraction forms for
  `PCP-ROLE-1`) may be evaluated after corpus evidence exists. No expression text or semantics is approved; other candidate families
  remain deferred and unapproved.
- **DP-2, DP-5, DP-6:** NFKC, the `i` flag, the fixed pattern order, first-match-wins, whole-field withholding, rejection of
  ill-formed input and fail-closed behaviour are retained.
- **DP-3:** a versioned static Unicode list is to be evaluated; the comparison with an authoritative Unicode source is outstanding.
  Node.js 24.22.2 reports Unicode 17.0 and ICU 78.3 locally. No external Unicode data is fetched under this plan.
- **DP-4:** the direction is that fields with tag characters should be withheld; it is not implemented and Gemini's interpretation is
  untested.
- **DP-7a/7b:** no detector-match logging; a fixed reason-code approach for builder failures may only be considered.
- **DP-8:** the 10,000-character per-field cap is retained; Stage 3 observed at most 18 UTF-16 code units of NFKC expansion for one
  code point (up to about 180,000 for a maximum-length field), which is not a performance guarantee.
- **DP-9:** no residual risk is accepted.

## 3. Measurement scope: the eight detector fields

Verified against the implementation at HEAD `3f6fac3` (`src/lib/pubchem/instruction-detection.ts:108-117` and
`src/lib/pubchem/gemini-context.ts:72-80`). **No discrepancy was found.**

| Context field | PubChem property tag requested |
| --- | --- |
| `title` | `Title` |
| `iupacName` | `IUPACName` |
| `molecularFormula` | `MolecularFormula` |
| `molecularWeight` | `MolecularWeight` (a string in PubChem's schema) |
| `canonicalSmiles` | `ConnectivitySMILES` |
| `isomericSmiles` | `SMILES` |
| `inchi` | `InChI` |
| `inchiKey` | `InChIKey` |

- **Not scanned and not measured as detector input:** `cid`, `recordUrl`, synonyms, provenance, the tag lists, the five numeric
  model-facing fields, and the string-typed tags `ExactMass` and `MonoisotopicMass` (never model-facing). The detector's input
  surface is not expanded.
- **Only these eight tags are requested.** The production client always requests all 18 tags (`client.ts:320`), so the production
  client is not reused unmodified for collection; the tooling question is decision D4-T (section 16).
- **Limit:** the 10,000-character cap is retained (`PUBCHEM_LIMITS.maxPropertyStringLength`, `constants.ts:92`), counted in UTF-16
  code units as in production.
- **What is measured by the detector:** the unchanged production function `detectInstructionLike`, imported read-only, so the exact
  production code path is measured. Other builder checks (control and bidi characters, request-id collision, overflow) are not
  detector results and are reported, if at all, only as descriptive counters.
- **Raw JSON is inspected**, because production collapses "wrong type" and "over-length" into one `rejected` list
  (`normalize.ts:75-88`); the measurement separates them.

## 4. Population A: random CID sample

### 4.1 What the sample is, and is not

A sample of **existing PubChem compound records within a defined CID frame at a stated snapshot**, subject to the eligibility and
response-verification rules in section 6. It is **not** a sample of all chemicals, chemical structures, unique substances, scientific
importance, or all of PubChem without a defined frame.

**Randomness over identifiers is not randomness over chemistry.** A uniform draw over the integers of a frame, with rejection of
non-existent CIDs, is uniform over the *existing CIDs in that frame*. That is not necessarily uniform over chemical structures,
unique substances or importance: CIDs are assigned by PubChem in deposition order, are not guaranteed to be dense, and related
records (for example bulk depositions of similar structures) can occupy neighbouring CIDs. The effect of this on the sample has
**not been measured** and no claim is made about it. CID-band reporting (4.7) is a diagnostic only; it does not correct selection
bias.

### 4.2 Frame and snapshot

- The frame is the finite set of integers `1..N` for an upper bound `N`. **`N` is unresolved** (decision D4-A1). The only bound in
  the repository is PubChem's schema limit 2,147,483,647 (`constants.ts:86-87`), which is a type limit, not a statement of how many
  records exist; using it would work but would reject almost every draw. No authoritative bound has been verified here.
- The frame bound must come from an authoritative, dated source (prerequisite P1). The snapshot date is the retrieval date.
- A record above `N` is outside the frame by definition. The source of `N` must say whether it covers every existing CID at the
  snapshot; if it does not, results describe the frame only and the report says so.

### 4.3 Procedure

1. Fix, before any retrieval: frame bound, PRNG, seed, plan hash (decisions in section 16).
2. Generate the **complete ordered list of draws** from the seeded PRNG, uniform over `1..N`, **without replacement** (a draw already
   made is discarded and not re-drawn), and hash it. No CID list is generated by this plan.
3. Retrieve in draw order in batches of 10 CIDs (`PUBCHEM_LIMITS.maxCidsPerLookup`), requesting only the eight tags.
4. Classify every drawn CID into exactly one record-level category (section 6).
5. Continue the stream until the **target** is met or a stop condition (4.8) applies. Ineligible draws are not "replaced"
   individually: they are discarded and counted, and the stream simply continues (equivalent to sampling until the target of existing
   records is reached). Each drawn CID stays in the accounting.

### 4.4 Target unit (operational interpretation of D4-1)

Population A's target of **3,500 means 3,500 verified existing PubChem compound records** (categories **R1 + R2** of section 6), **not**
3,500 detector-evaluable records. This is the operational interpretation of the already owner-approved 3,500-record allocation
(D4-1). It is **not** a new decision and **not** an execution authorization. Consequences:

- **R1 + R2 must reach 3,500.** Existing records that have no detector-evaluable field (R2) are included in the 3,500.
- **Only verified existing records count.** A CID counts toward the target only if it is classified as existing under a **verified**
  response interpretation (section 6.3). Nonexistent or invalid CIDs (R3), deprecated or otherwise unavailable records (R4),
  retrieval failures and indeterminate statuses (R5) and unparseable responses (R6) do **not** count.
- **Detector-evaluable records are reported separately.** The achieved R1 count, and R1 as a share of R1 + R2, are reported beside
  the existing-record count (estimands E2, E3 and E3b in section 8). R1 can be lower than R1 + R2.
- **Shortfall.** If the target cannot be reached within the approved draw and request caps (4.8), the report states the shortfall:
  achieved R1 + R2, achieved R1, draws, requests and the stop condition that applied. The plan does **not** change the target,
  does **not** silently reallocate records to Population B or elsewhere, and does **not** extend the caps; any such change needs a
  separate owner decision.
- **Scope.** This clarification concerns Population A only. Population B's selection is described in section 5 and is unchanged.

### 4.5 Nonresponse

Draws that end in R5 (retrieval failure or indeterminate) or R6 (unparseable) do not count toward the target and are reported as
nonresponse. If nonresponse correlates with record properties (for example very large responses), it can bias results; section 8.4
describes bounding.

### 4.6 Interpretation limits

Finite frame, rejection sampling, unknown existing-record count, deposit-order clustering and nonresponse all limit what the
percentages mean (section 8). If the plan cannot support a defensible population estimate, results are restricted to descriptive
sample statistics.

### 4.7 Diagnostics

Report counts per CID band (`PROPOSED DEFAULT`: ten equal-width bands of the frame). This shows whether results concentrate in some
part of the frame. It is descriptive and does not correct anything.

### 4.8 Proposed parameters (none decided)

| Parameter | Status | Proposal |
| --- | --- | --- |
| Frame upper bound `N` and its source | `UNRESOLVED — OWNER DECISION REQUIRED` | an authoritative, dated figure found under authorized research (P1); none is claimed |
| PRNG | `UNRESOLVED` | a documented, seedable 64-bit generator with published test vectors (for example SplitMix64 to seed a xoshiro256**), mapped to `1..N` by unbiased rejection; `Math.random` is not acceptable because it cannot be seeded |
| Seed value and policy | `UNRESOLVED` | the owner chooses an integer **before** any data exists and records it with the plan hash; never changed after seeing results; a reseed is allowed only for a documented operational failure and every seed used is reported |
| Pilot | `UNRESOLVED` | at most **50 requests** (500 draws) using a separate, pre-recorded pilot seed; pilot CIDs are excluded from the main stream; pilot records are descriptive only and never pooled; purposes: existence-rate estimate, response-semantics verification (P2), response sizes |
| Maximum total draws and requests | `UNRESOLVED` | at most 10,000 requests (100,000 draws) for the main run, about 42 minutes at the project's 4 requests per second |
| Stop conditions | `UNRESOLVED` | S1 the existing-record target (R1 + R2 = 3,500) reached; S2 request cap reached (the shortfall is reported; the target and allocation are not changed, section 4.4); S3 after at least 1,000 requests, the observed existence rate shows the cap cannot reach the target (stop and report); S4 R5 plus R6 above 5% of draws over a rolling 500 requests (pause and report); S5 repeated PubChem throttling signals (pause, then stop after three consecutive pauses); S6 any response structure not covered by the plan; S7 owner stop |
| Permanent retrieval failures | `UNRESOLVED` | one retry for 503 and 504 (as in the existing client), then one more attempt in a later second pass; a CID that still fails stays R5 (final), is not replaced individually, and is reported |

**Illustrative arithmetic (not a prediction; the existence rate `h` is `UNVERIFIED`):** requests needed is about `3,500 / h / 10`.
At `h` = 50% that is about 700 requests (about 3 minutes at 4 per second); at 10%, about 3,500 (about 15 minutes); at 1%, about
35,000 (about 2.4 hours, above the proposed cap, so S3 would stop the run).

## 5. Population B: curated or popular sample

### 5.1 Nature

A **purposive (non-probability) sample** selected for practical exposure: compounds users plausibly attach in chat. It is **not** a
prevalence sample, is never merged statistically with Population A, and does not estimate broad PubChem prevalence.

### 5.2 Prerequisites (none done here)

- The definition of "curated" and "popular", the source list and the selection criteria are **unresolved** (decision D4-B1).
- Candidate source **categories** that could be considered, none of which has been checked: approved drugs; essential medicines;
  common laboratory reagents and solvents; food additives; widely taught biomolecules; regulated or hazard-listed chemicals;
  PubChem's own curated collections. Which sources exist, their licenses, whether they carry CIDs or names, and which public
  popularity signals exist are prerequisite research (P4). The in-repo molecule catalog is small and carries no PubChem CIDs, so
  it is at most a minor supplement.
- User data and usage logs are **not** a permitted source.

### 5.3 Procedure

1. Freeze each source's candidate list (with its retrieval date and checksum) **before** any lookup.
2. Resolve names to CIDs with a pre-registered rule. A name that matches more than one CID is **excluded with reason
   `ambiguous-name`**, never resolved by choosing; unresolved names are listed with reasons and the resolution rate is reported.
3. Retrieve all frozen, resolved candidates (not only the ones that will be kept): the connectivity key used in 5.4 comes from the
   retrieved `InChIKey`.
4. Apply the connectivity-layer restriction (5.4) and the source-category caps (5.5).
5. Select up to 1,500 records, or fewer if the frame is smaller (5.6).

### 5.4 Connectivity-layer diversity restriction (retained)

- **Rule:** at most one retained compound per **connectivity block**, defined as the first block (14 characters) of the standard
  `InChIKey`, which is derived from the structure's main connectivity layers. Stereochemical and isotopic layers are encoded in the
  second block.
- **Order of acceptance:** within each source category, candidates are taken in a seeded random order (a separate, pre-recorded
  Population B seed) and the first candidate per connectivity block is kept (`PROPOSED DEFAULT`, decision D4-B3).
- **What it can exclude:** compounds that share a first block with an already retained compound. By the definition above this
  includes stereoisomers (enantiomers, diastereomers, E/Z forms) and isotopologues, and can include structures that standard InChI
  represents with the same main layers. Whether **salts, charge states or protonation variants** share a first block depends on
  how InChI places those layers; this is **`UNVERIFIED`** here and will be established from the data. The restriction does not
  recognise a salt as "its parent" by name; it only compares keys.
- **What it improves, and what it costs:** it reduces repeated near-identical records and so improves one aspect of structural
  diversity. It also removes stereochemical, isotopic and (possibly) salt-related variation, so the retained sample does **not**
  represent the practical diversity of PubChem. No such claim is made.
- **Records without a usable `InChIKey`** (absent, wrong-typed, over-length) cannot be checked. `PROPOSED DEFAULT`: they are kept,
  flagged `no-connectivity-key`, counted separately (decision D4-B4).
- **Excluded candidates remain visible:** the selection manifest lists every excluded candidate with the reason, the retained
  sibling's CID, and its source category. Their counts are reported separately and are never discarded.
- **Sensitivity table (proposed):** the detector outcomes on excluded candidates are reported in a separate table, not in
  Population B's primary results, to show whether the restriction hid any v1 matches.

### 5.5 Source-category caps

`PROPOSED DEFAULT`: no single source category above 30% of the 1,500 target (450), reported per category (decision D4-B2).

### 5.6 Candidate frame smaller than 1,500

Report the shortfall. Population B becomes a census of the restricted frame. **No automatic reallocation to Population A and no
top-up from other sources.** Any reallocation or extra source needs a separate owner decision (D4-14).

## 6. Record-level classification

### 6.1 Two different concepts

- **Existing compound record:** a CID that is confirmed, under a **verified** response interpretation, to correspond to an existing
  PubChem compound record.
- **Detector-evaluable record:** an existing record with at least one of the eight fields **eligible** for detector evaluation
  (section 7.1).

A record can exist while all eight fields are absent, null, blank, wrong-typed or over-length. Such a record is **not** a nonexistent
or invalid CID.

### 6.2 Mutually exclusive categories

Every drawn (A) or selected (B) CID falls into exactly one category.

| Code | Category |
| --- | --- |
| R1 | Existing and detector-evaluable |
| R2 | Existing but not detector-evaluable |
| R3 | Nonexistent or invalid CID |
| R4 | Deprecated or otherwise unavailable record (only if the source permits that distinction; otherwise empty, and such CIDs fall into R3 or R5 according to the verified rule) |
| R5 | Retrieval failure or indeterminate status (including a CID-only row or an absent row until their meaning is verified) |
| R6 | Retrieved but unparseable (invalid JSON or UTF-8, response over the size cap, unexpected structure, a row for a CID that was not requested as in `normalize.ts:133`) |

Reconciliation identity: `drawn (or selected) = R1 + R2 + R3 + R4 + R5 + R6`.

### 6.3 Response interpretation is an outstanding prerequisite (P2)

- **HTTP 200 alone does not prove that a record exists.**
- **A CID-only row does not definitively mean a nonexistent CID.** The repository records one observation (2026-11-27) that PubChem
  answered an unknown CID with HTTP 200 and a row holding only `CID` (`normalize.ts:136-141`); that is a single recorded
  observation, not a verified general rule, and the production code uses it only to say "returned nothing usable". It does not say what
  PubChem returns for an **existing** record that has none of the requested properties, or for a deprecated or merged CID.
- Until P2 is completed under an authorized pilot or research step, CID-only rows and absent rows are classified **R5
  (indeterminate)** with a sub-label. After P2, they are reclassified by a **versioned rule**. The raw per-CID response digests are
  stored so that reclassification does not require new requests; both the raw and the final classification are recorded.

### 6.4 Denominators

Five different quantities are used as denominators. They are never interchanged, and every percentage names the one it uses.

| Label | Quantity | Definition |
| --- | --- | --- |
| `D-existing` | existing records | R1 + R2 |
| `D-evaluable` | detector-evaluable records | R1 |
| `D-slots` | **expected field slots** | `8 × (R1 + R2)`: one slot for each of the eight scanned fields of each existing record |
| `D-present` | **present field values** | slots whose field is present in the retrieved record: wrong-typed, over-length and eligible values (section 7.1) |
| `D-eligible` | **detector-eligible fields** | slots eligible for actual v1 detector evaluation; for one field `f` this is `n_f` |

**Reconciliation identities** (exact, per population and per field; section 7.1 gives the states):

- `D-slots = absent + wrong-typed + over-length + eligible`
- `D-present = D-slots − absent = wrong-typed + over-length + eligible`
- `D-eligible = ill_formed + match + clean` (the production v1 outcomes of the eligible fields)
- For one field `f`, every existing record contributes exactly one slot, so `D-slots(f) = R1 + R2` and
  `eligible(f) ≤ present(f) ≤ D-slots(f)`.
- Fields of R2 records are all non-eligible (absent, wrong-typed or over-length), so every R2 slot is counted in `D-slots` and none
  in `D-eligible`.

**Rules for percentages**

- **Expected slots are never treated as detector-eligible fields.** `D-slots` is a coverage denominator only.
- Shares of absent, wrong-typed and over-length fields use `D-slots` (or `D-present` where the table says so).
- Shares of `ill_formed`, `match` and `clean`, and the pattern-level and DP-4 tag-character shares, use `D-eligible`
  (`n_f` per field).
- Compound-level prevalences use `D-existing` (E3) or `D-evaluable` (E3b); record-level shares use the R1 to R6 counts.
- Record-level and field-level denominators are **never mixed** in one percentage; each percentage states its numerator, its
  denominator label and the denominator value.

## 7. Field-level measurement

### 7.1 Field-state taxonomy (mutually exclusive, per field slot of an existing record)

1. **Absent:** key missing, null, or a blank or whitespace-only string (production treats these as missing).
2. **Wrong-typed:** present and not a string.
3. **Over-length:** a string longer than 10,000 UTF-16 code units.
4. **Eligible:** everything else.

Eligible fields receive exactly one production detector outcome: `ill_formed`, `match` (with the first matching pattern id), or
`clean`. **"Ill-formed" is therefore not a fifth state:** it is a v1 outcome of an eligible field.

- **What "present" means.** A field is **present** when its state is wrong-typed, over-length or eligible. A blank or whitespace-only
  string is a value in the raw response, but it is classified **absent**, because production treats it as missing. The absent count
  is reported with sub-counts (key missing, null, blank) so this stays visible.
- **Reconciliation.** Expected slots (`8 × (R1 + R2)`), present values and detector-eligible fields reconcile under the identities in
  section 6.4, for every population and every field. Expected slots are not detector-eligible fields.

### 7.2 Table family 1: production v1 detector outcome (unchanged detector)

Per population, per field, and combined across fields (descriptive only), with the denominator of each column named (section 6.4):

| Columns | Denominator |
| --- | --- |
| expected slots (`D-slots`) | the count itself |
| absent (with key-missing, null and blank sub-counts), wrong-typed, over-length, eligible | `D-slots` |
| present (this count is `D-present`) | `D-slots` |
| `ill_formed`, `match`, `clean` | `D-eligible` (`n_f` per field) |
| compounds with at least one match; compounds with none | `D-existing` and, separately, `D-evaluable` |

### 7.3 Table family 2: DP-4 policy counter (separate; not a detector result)

A separate descriptive count of **eligible** fields containing a Unicode tag character U+E0000–U+E007F, with a cross-tabulation
against the v1 outcome. The v1 detector does not implement the DP-4 withholding direction, so tag-containing fields are expected
to appear mostly as `clean` in v1; the cross-tabulation shows this explicitly. A tag-containing field is **never** counted as a v1
match unless the unchanged detector actually returned `match`.

### 7.4 Table family 3: other descriptive Unicode counters (analysis-only; not detector results)

Per eligible field: contains default-ignorable characters beyond the six the detection copy removes; contains characters the
existing builder policy already withholds (control and bidi characters); changes under NFKC; non-ASCII share; length distribution
including the NFKC-expanded length. These feed DP-3, DP-4 and DP-8 evidence and change nothing in production.

### 7.5 Pattern-level results and their limits

For matches, the first matching pattern id is the only classification the detector exposes. Report counts per pattern and per field
and per population. **They are not independent pattern hit rates**: first-match-wins means a later pattern is not counted when an
earlier one matched. Independent per-pattern rates would need a separate, non-production analysis run, which is a separate
authorization (section 17). Production matching is not changed to obtain extra statistics.

## 8. Statistical methodology

### 8.1 Principles

- Each percentage states its numerator and denominator, its population, and its estimand.
- Population A and Population B are reported **separately**; there is **no pooled rate**.
- A low or zero observed match rate does not prove the detector safe.
- If the data cannot support a defensible population estimate, the report is restricted to descriptive sample statistics.

### 8.2 Estimands and intervals

Clopper-Pearson (exact binomial) intervals are a **proposed conservative method where binomial assumptions are plausible**. They are
not presented as universally valid for every sampling design.

| # | Estimand | Sampling unit | Numerator / denominator | Population | Interval | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| E1 | share of drawn CIDs that are existing records | drawn CID | R1 + R2 / drawn CIDs (with and without R5, R6 in the denominator) | A, frame at snapshot | proposed Clopper-Pearson | describes the frame; depends on P2 |
| E2 | share of existing records that are detector-evaluable | existing record | R1 / (R1 + R2) | A | proposed Clopper-Pearson | |
| E3 | v1 match prevalence among **existing** records (primary compound-level estimand) | existing record | records with at least one v1 match / (R1 + R2) | A | proposed Clopper-Pearson, labelled conditional | R2 records contribute zero matches |
| E3b | v1 match prevalence among **detector-evaluable** records | detector-evaluable record | records with at least one v1 match / R1 | A | same | reported beside E3, never substituted for it |
| E4 | per-field v1 match rate | existing record with eligible field `f` | matched fields / `n_f` | A | proposed Clopper-Pearson per field | pooled field-level figures are descriptive only, with no interval |
| E5 | per-field and overall DP-4 tag-character presence | existing record with eligible field `f` | fields with tag characters / `n_f` | A | as E4 | a policy counter, not a detector rate |
| E6 | share of reviewed v1 matches judged likely false positive | reviewed match | likely false positive / reviewed matches (range, 9.4) | matches of each population | none; counts and a range | matches are not a random sample of anything |
| E7 | Population B descriptive rates | selected record | as E2 to E5 | the selected set only | **descriptive only** (default) | B is purposive; intervals would not have a defensible meaning |

### 8.3 Assumptions and limitations of the intervals

- **With versus without replacement, finite frame.** Sampling is without replacement from a finite frame. Clopper-Pearson assumes
  independent Bernoulli trials. For a small sampling fraction of the existing records the difference is negligible; a finite
  population correction is relevant only if the sample is a non-trivial share of the existing records, and that share is unknown
  until the number of existing records in the frame is credibly estimated (it is **unknown** now, so no correction is applied
  and none is claimed unnecessary).
- **Rejection sampling.** The estimand refers to existing records in the frame, not to all integers of the frame. The count of
  existing records in the frame is estimated from the existence rate and carries its own uncertainty.
- **Independence.** Independence between records is **doubtful**, because related records can occupy neighbouring CIDs and bulk
  depositions create clusters. Intervals computed as if records were independent can be too narrow. The report states this and shows
  CID-band counts; it does not assert a design effect or an effective sample size, which are not measured.
- **Nonresponse.** R5 and R6 records are missing outcomes. Report **bounds**: a lower bound treating every indeterminate record as
  non-matching and an upper bound treating every indeterminate record as matching, for E3. When R5 plus R6 exceeds 5% of drawn CIDs
  (`PROPOSED DEFAULT` threshold), no point estimate is promoted; the report is descriptive with the bounds.
- **Zero observed events.** For zero events in `n` independent trials, the 95% upper confidence bound is `1 − 0.05^(1/n)`, which the
  "rule of three" approximates as about `3/n`. For `n` = 3,500 the exact value is about 0.086%. This holds **only** under the stated
  assumptions (independence, a binomial model, no nonresponse bias); it is a scale indicator, not a universal bound.

### 8.4 Four different quantities (kept apart)

1. **Observed corpus match rate:** a count in the sample.
2. **Estimated prevalence in a defined sampling population:** only for Population A, only under the assumptions above.
3. **Human-reviewed false-positive share among matches:** reported as counts by category and as a range (confirmed only, versus
   including ambiguous and insufficient-context), never as a population false-positive rate unless every match was reviewed and
   every unflagged value is assumed benign, which cannot be established.
4. **Detector recall:** **not estimable.** No independently labeled attack dataset exists, and none is fabricated. A synthetic set can
   measure coverage of constructed forms, not recall.

## 9. Human false-positive review

### 9.1 Categories

`likely true positive` (the text is instruction-like; **not** proven malicious intent), `likely false positive` (benign scientific or
chemical text), `ambiguous`, `insufficient context`. A reviewer judgment is not proof of intent.

### 9.2 Coverage (`PROPOSED DEFAULT`; unresolved, decision D4-R1)

- Every v1 match, per population. If a population has more than 300 matches, review every match in the rarest strata (pattern × field
  strata with fewer than 20 matches) and a seeded random subset of the rest.
- Every candidate-only match, if candidate evaluation is separately authorized (section 10).
- A **separate qualitative scan** of 200 randomly selected unflagged `title` and `iupacName` values per population, to look for
  instruction-like text the detector missed. This is **not a recall estimate** and is never reported as one.

### 9.3 Reviewers and process

One primary reviewer with chemistry and security literacy, plus a second reviewer on at least a 20% subsample if available (number
and coverage are owner decisions, D4-R1). Reviewers are blinded to which detector variant produced a match. Each record has a reason
code and a short note; disagreements are logged, resolved by discussion or a third reviewer, and **both original labels are kept**.
Report raw agreement and Cohen's kappa on the double-reviewed subsample, noting that kappa is unreliable when positives are rare.
Reviewer uncertainty is represented by the ranges in 8.4.

### 9.4 Data handling

Review strings are shown only to human reviewers, in a **local worksheet outside the repository**, linked to the manifests by hashes.
They are **not** sent to Gemini or any other AI service. Whether an AI agent may see raw strings at all is an owner decision (D4-12);
the default is that the agent sees only counts, CIDs, field names, pattern ids and hashes.

## 10. Candidate evaluation (OVR-a and ROLE-a only; separately authorized)

- v1 remains the production baseline. Exact candidate expressions and matching semantics are **not approved**; **no candidate
  expression is written or run in this plan.**
- Candidate evaluation is isolated from production: it runs only in a separate analysis-only harness, which is a **separate
  authorization** and does not touch production code. Other candidate families remain deferred.
- **Pre-registration:** the exact candidate expressions are decided by the owner and frozen (their text hashed) **before** the
  corpus is retrieved or inspected.
- **Comparison:** per candidate, a discordance table (matched by v1 only, by the candidate only, by both, by neither). A candidate that
  is a superset of v1 should have no v1-only cases; any would be a defect. Every candidate-only match is reviewed (section 9).
- **Holdout:** if a candidate is revised after the corpus has been seen, the revision is evaluated only on a held-out portion not used
  for the revision (`PROPOSED DEFAULT`: a seeded 50% split recorded before review).
- **Limits:** candidate measurements are evidence only. They do not authorize production implementation, and they are not residual-risk
  acceptance.

## 11. Reproducibility, provenance and data governance

### 11.1 Manifest (JSON; SHA-256 hashes)

Plan version and hash; population; sampling method; PRNG name and version with its test vectors; seed(s); frame bound with source and
date; ordered draw list and hash; Population B frozen source lists, selection and exclusion manifests with hashes; collection start and
end (UTC); endpoint template and request parameters; per request: status, retries, throttle header, response-body hash and size;
**raw and final record-level classification with the response-interpretation rule version**; field coverage; exclusions with reasons;
detector version and a hash of the pinned pattern set; measurement script name, version and hash; Node.js, Unicode and ICU versions;
measurement configuration; review decisions with pseudonymous reviewer ids and timestamps; output hashes.

### 11.2 Raw versus derived

Raw responses stay in a local directory **outside the repository**. The repository would hold only manifests, CID lists, hashes and
aggregate counts, and only if the data terms (P3) permit. Derived results are recomputable offline from the retained raw responses
without new requests. Without raw retention a re-fetch can differ because PubChem changes; the manifest records the retrieval date.

### 11.3 Governance items, all `UNVERIFIED` and requiring verification before collection

PubChem data-use terms, attribution and citation requirements; whether raw text may be stored locally, for how long, and whether it may
be committed or quoted; the retention period and deletion plan. The repository states only that PubChem data is public (the fixture
header). No licensing or retention requirement has been verified.

No secrets, tokens or user data are stored. Request headers use a generic client identifier and no personal details unless the owner
approves otherwise.

## 12. Execution controls (proposed; not authorized)

- All PubChem text is untrusted data: never evaluated, executed or rendered, and never written to a log line. Logging prints only
  counts, CIDs, field names, pattern ids and hashes.
- Malformed or ill-formed strings are counted, not repaired. NFKC happens only inside the production detector's own copy.
- Response size cap of 1 MiB per response as in production (`maxJsonBytes`); a batch over the cap is split into single-CID requests and
  recorded.
- Rate: at most 4 requests per second (the project's constant, below PubChem's documented 5), one retry for 503/504 only, and pausing
  on PubChem throttling signals as the existing client does.
- On network error the run stops and reports instead of looping; a request cap and the stop conditions of 4.8 apply.
- No path sends corpus text to Gemini or any AI service; no new route, cache, billing, prompt or production data-flow change.
- Offline measurement and production behaviour stay separate: the tool consumes the detector read-only.

## 13. Prerequisites (none done)

| # | Prerequisite | Blocks |
| --- | --- | --- |
| P1 | Authoritative, dated CID frame bound (and its source) | Population A |
| P2 | Verified response interpretation: what HTTP 200, a CID-only row and an absent row mean for existing, nonexistent and deprecated CIDs, and whether a second independent existence signal is available | record-level classification (section 6) |
| P3 | PubChem data-use, attribution, retention and redistribution requirements | collection and any storage |
| P4 | Curated sources: which exist, license, identifiers, popularity signals | Population B |
| P5 | Authoritative Unicode source comparison for DP-3 | **Stage 6 only**, not Stage 4 |

## 14. Stage 4 deliverables

"Needs access" means external access to PubChem or other external sources.

| # | Deliverable | Purpose and acceptance criteria | Needs access | Human review | Separate authorization |
| --- | --- | --- | --- | --- | --- |
| 1 | Approved sampling specification | owner-approved allocation, frame bound, PRNG, seed policy, caps, stop rules, criteria; no open item | no | owner | yes |
| 2 | Population A draw manifest | ordered draw list, seed, PRNG, plan hash; created before retrieval; hash recorded | no | no | yes (CID generation) |
| 3 | Population B selection manifest | frozen sources, criteria, resolution, exclusions (with retained sibling), caps; hash | source research | owner | yes |
| 4 | Collection provenance manifest | every request, response hash, timestamps, versions | **yes** | no | **yes** |
| 5 | Record and field reconciliation report | R1 to R6 reconcile to drawn or selected; expected slots `8 × (R1 + R2)` = absent + wrong-typed + over-length + eligible; present = wrong-typed + over-length + eligible; eligible = `ill_formed` + `match` + `clean`; per field as well; expected slots are never used as detector-eligible fields; every percentage names its denominator | no | no | no |
| 6 | Production v1 baseline report | table family 1 for both populations | no | no | no |
| 7 | DP-4 and Unicode descriptive report | table families 2 and 3, cross-tabulation with v1 | no | no | no |
| 8 | Pattern-level report | section 7.5 with the first-match caveat | no | no | no |
| 9 | False-positive review report | category counts, disagreements, agreement, uncertainty ranges, the unflagged scan reported as qualitative | no | **yes** | no |
| 10 | Statistical report per population | section 8; no pooled rate; descriptive-only where assumptions fail | no | owner | no |
| 11 | Candidate-evaluation report | discordance tables, only if separately authorized | no | yes | **yes** |
| 12 | Reproducibility instructions | an independent person can recompute offline and match hashes | no | yes | no |
| 13 | Limitations and unresolved-risk register | every limitation and unverified assumption; no risk shown as accepted | no | owner | no |
| 14 | Stage 4 completion report and Stage 6 evidence package | exit criteria evidence (section 15) | no | owner | no |

## 15. Stage 4 exit criteria and Stage 6 handoff

Stage 4 is **not** complete when records have been downloaded. It is complete only when all of these hold:

- Sampling manifests are valid and reproducible, and were fixed before retrieval.
- Record-level classifications are correct under a **verified** response interpretation; R1 to R6 reconcile.
- Populations A and B are reported separately; no pooled figure.
- Retrieval and exclusion counts reconcile, and any shortfall is explained (including the Population B restriction and the absence of
  any reallocation).
- Eight-field coverage reconciles for every existing record: expected slots, present values and detector-eligible fields reconcile
  under the section 6.4 identities, and every percentage names its denominator.
- Population A has reached 3,500 verified existing records (R1 + R2), or the shortfall is reported without changing the target or
  reallocating records (section 4.4); detector-evaluable (R1) counts are reported separately.
- Production v1 measurements are reported; DP-4 and other Unicode counters are reported **separately**.
- Human review is complete for the required items, with disagreements and uncertainty ranges stated.
- Statistical reporting states estimands, units, numerators, denominators and assumptions, and is restricted to descriptive statistics
  where assumptions fail.
- A second run from the retained raw data reproduces every output hash.
- Candidate-evaluation limits and open evidence gaps are stated.
- The owner has reviewed the evidence.

**Evidence presented before the owner considers Stage 6:** deliverables 5 to 10, 12 and 13, the provenance manifest, and, if
authorized, deliverable 11.

**Stage 6 remains blocked** until: the Stage 4 evidence is reviewed; DP-3's authoritative Unicode source comparison (P5) is resolved;
the exact implementation scope is approved; and the owner separately and explicitly authorizes Stage 6 implementation. Stage 4
completion is never an automatic Stage 6 authorization.

## 16. Owner decision register

### 16.1 Approved plan design (no execution authorization)

D4-1 allocation, D4-2 sampling direction, D4-3 DP-4 measurement design, D4-4 diversity restriction and exclusion reporting, and D4-5
this document and its README entry (section 1). The operational interpretation of D4-1 for Population A (3,500 = verified existing
records, R1 + R2; formerly the proposed default D4-A8) is recorded in section 4.4; it is not a new execution authorization.

### 16.2 Unresolved decisions (none decided here)

| ID | Decision | Proposed default or options | Blocks execution |
| --- | --- | --- | --- |
| D4-A1 | CID frame upper bound and source | an authoritative dated figure (P1); no bound is claimed | yes |
| D4-A2 | PRNG algorithm | seedable 64-bit generator with test vectors (4.8) | yes |
| D4-A3 | Seed value and seed policy | owner-chosen before data; never changed afterwards; reseeds reported | yes |
| D4-A4 | Request budget and pilot cap | pilot at most 50 requests; main run at most 10,000 requests | yes |
| D4-A5 | Response interpretation for existing versus nonexistent CIDs | resolve through P2; CID-only rows stay R5 until then | yes |
| D4-A6 | Maximum total draws and stop conditions | S1 to S7 (4.8) | yes |
| D4-A7 | Treatment of permanent retrieval failures | retry, second pass, then R5 final, not replaced | yes |
| D4-B1 | Curated source list and selection criteria | pre-registered categories; frozen lists (P4) | yes |
| D4-B2 | Source-category caps | at most 30% per category | yes |
| D4-B3 | Order of acceptance within a connectivity block | seeded random order with its own seed | yes |
| D4-B4 | Records without a usable `InChIKey` | keep and flag | yes |
| D4-R1 | Human reviewers and review coverage | one primary reviewer, 20% second review, 200-value unflagged scan, 300-match stratification threshold | yes (review phase) |
| D4-G1 | Licensing and attribution verification (P3) | verify before collection | yes |
| D4-G2 | Raw-data retention and storage location | local, outside the repository, bounded period, then deleted | yes |
| D4-12 | AI-agent visibility of raw strings | the agent sees counts, CIDs, field names, pattern ids and hashes only | yes |
| D4-C1 | Candidate evaluation authorization and exact expressions | OVR-a and ROLE-a only; frozen before data; separate authorization | yes (candidate part) |
| D4-C2 | Whether candidate evaluation needs an analysis-only harness | yes, separate and isolated | yes (candidate part) |
| D4-T | Measurement-tool implementation and location | outside shipped code, read-only use of the detector; needs implementation authorization | yes |
| D4-14 | Any reallocation of unused Population B slots, and any additional corpus source | none without a separate decision | no |

### 16.3 Owner decisions recorded 2026-11-30 (records only; no execution authorization)

| Decision | Effect on this plan |
| --- | --- |
| Raw-data retention is **30 days** | the retention period of D4-G2 and section 11.3 is 30 days; the start of the period, the storage path and the deletion evidence are not yet decided; storing data still needs its own authorization |
| Legal review is **not required initially**; reassess if source or data terms are ambiguous, restrictive or need interpretation | D4-G1 and P3: bounded documentation research proceeds without a legal review |
| Read-only research is authorized, **limited to the research described in section 19.4 of the readiness report** | part of authorization 3 of section 17 (documentation reading only); it does not authorize any PubChem record, property or API request, any download, or collection |
| S3 uses a **95% one-sided hypergeometric upper confidence bound** | the approach for stop condition S3 in section 4.8; its parameters are specified in section 20.4 of the readiness report and are not all established |
| **No reviewer** has been selected | the review phase of section 9 cannot start; collection is not blocked by this |

These records change no other decision, no allocation and no classification rule. The readiness report (`H3_STAGE4_EXECUTION_READINESS.md`, sections 18 to 20) holds the proposals still awaiting the owner.

## 17. Authorizations required before Stage 4 execution

1. Owner approval of the unresolved decisions above (16.2).
2. **External PubChem access**, naming endpoints (property requests for batches of up to 10 CIDs, and name resolution if needed), the
   request caps and the rate.
3. **External research** for P1, P3 and P4 (frame bound, data terms, curated sources).
4. **Tooling:** implementation authorization and a location for the measurement tool.
5. A named local location and retention plan for raw data; confirmed reviewers.
6. A separate authorization for any candidate-evaluation harness and for the exact candidate expressions.
7. **Not part of Stage 4:** Stage 6 implementation and Stage 8 acceptance, commit and push remain separately blocked.

## 18. Document control

Written 2026-11-29 from the H3 Stage 3 evidence and the Stage 2 decision record. Revision of the earlier proposed plan: record-level
classification split into existing versus detector-evaluable records; confidence-interval assumptions restated per estimand; the DP-4
counter separated from the v1 detector result; the curated diversity restriction retained with exclusion reporting; owner decisions
D4-1 to D4-5 recorded. Clarified 2026-11-30 (documentation only): Population A's 3,500 target means verified existing records (R1 + R2)
as the operational interpretation of D4-1 (section 4.4), and the field-level denominators (expected slots, present values,
detector-eligible fields) are defined and reconciled (sections 6.4 and 7.1). Section 16.3 was added on 2026-11-30 to record owner decisions, and a status notice was added at the top the same day (the plan was waived and not executed); no other part of this document was changed. Nothing in this document has been executed.
