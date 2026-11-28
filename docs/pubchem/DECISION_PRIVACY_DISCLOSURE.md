# Decision record — privacy disclosure of the PubChem compound search

**Status: `PENDING OWNER/LEGAL DECISION`** · **Date:** 2026-11-27 · **Decision owner:** the project owner, with legal review
where appropriate · **Related, separate record:** [DECISION_UPSTASH_DISCLOSURE.md](DECISION_UPSTASH_DISCLOSURE.md)

**Scope.** Whether and how the privacy page and its supporting trust documents should describe the new server-side PubChem
compound search. This record states verified facts and open questions. **It makes no legal, privacy or product decision, it
does not edit the privacy policy, and nothing in it is approved wording.** No legal basis, retention period or compliance
statement is asserted or proposed here.

**Authorization boundary.** Editing `src/app/privacy/page.tsx`, its tests or any trust document is not authorised by this record.
That needs the owner's decision and, per the README, review by counsel: the privacy and terms pages carry a "Draft — needs legal
review" notice until `SITE_OWNER_LEGAL_REVIEWED=true`, and the open questions for counsel are in
[`../seo/LEGAL_REVIEW_QUESTIONS.md`](../seo/LEGAL_REVIEW_QUESTIONS.md).

## 1. Verified facts (from source, 2026-11-27)

**The new search flow**

1. Only signed-in users can search; the three routes verify the session themselves
   (`src/lib/pubchem/route-handlers.ts`).
2. The browser sends the typed name to our own route: `GET /api/pubchem/search?q=<name>`
   (`src/lib/pubchem/browser-api.ts`). The name is therefore in the **query string of a request to our own server**.
3. Our server sends it to PubChem as a form-encoded `POST` body (`name=<name>`) to the fixed origin
   `https://pubchem.ncbi.nlm.nih.gov` (`src/lib/pubchem/client.ts`). Details and images are `GET`s with the CID in the path.
4. **What PubChem receives:** the search term (or CID) and our server's network address. The request headers our code sets are
   `Accept` and, for the `POST`, `Content-Type`. Any further headers added by the Node runtime were not inspected.
5. **What our code does not send to PubChem:** no user id, email, session token or the user's browser address. The service layer
   that calls PubChem is never given a user identifier (`src/lib/pubchem/service.ts`). The user's own browser does not contact
   PubChem in this flow. All users share the server's egress address, so PubChem cannot tell them apart by it.
6. **A repeated search served from our cache sends nothing to PubChem.** The cache holds successful results (see the Upstash
   record for exactly what and for how long).
7. **What our PubChem code logs:** error events carry the route kind, an error code and an upstream status
   (`console.error` calls in `route-handlers.ts`, `request-budget.ts`, `pubchemLimiter.ts`); no search term, name or CID is
   written by this code. Logging by the hosting platform or any proxy in front of the server was **not** inspected; because the
   term is in a URL query string, such logs may contain it.
8. Searches are **not stored per user in our database** (no table was added); the only server-side stores are the Upstash cache
   and limiter described in the other record.

**The existing flow, unchanged**

9. When the AI Lab assistant suggests a molecule, the user's **browser** loads its 3D structure directly from PubChem, sending
   the SMILES string and the user's address (`src/lib/molecules/sdf-parser.ts`; the CSP still lists PubChem in `connect-src`).
   Neither file was modified by Phase 2.

**What the privacy page says today** (`src/app/privacy/page.tsx`, unmodified)

10. Lines 117–121: "When the assistant suggests a molecule, your browser loads its 3D structure directly from PubChem … so PubChem receives
    the molecule's structure (as a SMILES string) and your IP address." Line 185 (*Who receives your data*): "PubChem: the structure of
    a suggested molecule and your IP address, from your browser."
11. **These sentences remain accurate for the 3D flow (items 9–10).** They do not describe the compound search, and the page
    does not mention the search at all. The page lists no other PubChem flow. **The existing wording is not shown to be wrong; it
    is incomplete for the new feature.** (An earlier Phase 2 report listed the privacy text as still saying the browser calls PubChem; that is true only of the
    3D flow, which has not changed. The accurate finding is *incomplete, not inaccurate*.)

## 2. Topics for owner/legal review (not proposed wording)

1. **Whether and how to describe the server-side search flow:** that a signed-in user's search term is sent by our server to
   PubChem, and what PubChem receives (item 4).
2. **The "Who receives your data" list:** whether the existing PubChem line should be split into the two flows (browser 3D
   retrieval, server-side search), and whether the search-term-in-our-URL point (items 2 and 7) belongs in the page or in the
   hosting/log-retention statements the owner already supplies (`SITE_OWNER_*` log-retention variable).
3. **Upstash** — decided separately: [DECISION_UPSTASH_DISCLOSURE.md](DECISION_UPSTASH_DISCLOSURE.md).
4. **Supporting documents to bring in line after a decision:** the trust-page data inventory
   [`../seo/TRUST_PAGES.md`](../seo/TRUST_PAGES.md) (one row per claim, currently the 3D flow only), the PubChem sentence in
   [`../seo/ACCOUNT_DELETION_DESIGN.md`](../seo/ACCOUNT_DELETION_DESIGN.md) (§6, "Other parties", the PubChem bullet), the
   list of parties that hold data in [`../seo/PRIVACY_FOLLOWUPS.md`](../seo/PRIVACY_FOLLOWUPS.md) (§3), and the PubChem item in
   [`../seo/LEGAL_REVIEW_QUESTIONS.md`](../seo/LEGAL_REVIEW_QUESTIONS.md), which today asks only about the browser's direct
   requests. Pinned tests would need updating if the page text changes (`tests/unit/legal/privacy-signup-ip.test.tsx`,
   `trust-pages.test.tsx`).

**Candidate factual statements for review, drawn only from §1 and not approved:** "When you search for a compound by name, our
server sends the name to PubChem to find it. PubChem receives the name and our server's address." The owner and counsel may
change, narrow or drop it. It deliberately makes no claim about what PubChem does with the data, which is governed by PubChem's
own policies; those were **not** reviewed for this record.

## 3. Unresolved questions

- Is naming the search term as sent to PubChem enough, or should the page also say the term travels in the URL of a request to
  our own server and may appear in hosting logs?
- Is "not tied to your account" an acceptable description, given the user's session is verified in the same request and the
  per-user limiter is keyed by user id (see the Upstash record)? **Nothing here supports a claim that no personal data is
  processed.**
- What PubChem's own handling and retention of requests is. Not reviewed here; it should not be asserted without reading it.
- Whether the licence and attribution questions already in `LEGAL_REVIEW_QUESTIONS.md` change now that the compound
  data shown to users comes straight from PubChem rather than curated values checked against it.
- Whether the page should be reviewed together with the Gemini phase if PubChem data later reaches the AI model
  ([PHASE3_GEMINI_DESIGN.md](PHASE3_GEMINI_DESIGN.md)), which would be a further data flow. (The Phase 3 design now requires its own
  owner/legal review of that flow before release — its decision D9, status `PENDING`; this record's status is unchanged.)

## 4. Decision to be recorded by the owner

| Question | Owner decision | Date | Legal review |
| --- | --- | --- | --- |
| Describe the server-side search flow on the privacy page? | *not decided* | — | *not requested / not recorded* |
| Change the "Who receives your data" PubChem entry? | *not decided* | — | — |
| Approve final wording | *not decided* | — | — |

Do not mark this record approved on the strength of a recommendation anywhere in the repository.
