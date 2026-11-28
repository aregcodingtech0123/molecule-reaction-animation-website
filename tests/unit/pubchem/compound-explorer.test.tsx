/**
 * PubChem Phase 2: the compound search page. The browser must only ever call our own /api/pubchem routes, show what the
 * API returned (labelling anything PubChem did not provide), credit PubChem as the source, and gate on sign-in.
 */
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ApiErrorBody, CompoundDetailResponse, PublicProvenance, SearchResponse } from "@/lib/pubchem/api-types";
import { PUBCHEM_PROPERTY_TAGS } from "@/lib/pubchem/constants";
import { json, LinkMock, makeAuth, renderWithProviders, routeFetch, signedIn } from "../../support/mocks";

const auth = vi.hoisted(() => ({ current: {} as Record<string, unknown> }));
vi.mock("@/context/AuthContext", () => ({ useAuth: () => auth.current }));
vi.mock("next/link", () => ({ default: LinkMock }));

import { CompoundExplorer } from "@/components/compounds/CompoundExplorer";

const prov = (operation: PublicProvenance["operation"], cached = false): PublicProvenance => ({
  source: "PubChem",
  publisher: "National Center for Biotechnology Information (NCBI)",
  operation,
  endpoint: "/rest/pug/compound/cid/{cid}/property/{properties}/JSON",
  recordUrls: ["https://pubchem.ncbi.nlm.nih.gov/compound/2244"],
  retrievedAt: "2026-11-27T12:00:00.000Z",
  cached,
});

const ASPIRIN_SEARCH: SearchResponse = {
  query: "aspirin",
  results: [{ cid: 2244, recordUrl: "https://pubchem.ncbi.nlm.nih.gov/compound/2244", title: "Aspirin", iupacName: "2-acetyloxybenzoic acid", molecularFormula: "C9H8O4", molecularWeight: "180.16" }],
  totalMatches: 1,
  truncated: false,
  ambiguous: false,
  omittedWithoutData: 0,
  provenance: { nameSearch: prov("name-to-cids"), properties: prov("cid-properties") },
};

const ASPIRIN: CompoundDetailResponse = {
  cid: 2244,
  recordUrl: "https://pubchem.ncbi.nlm.nih.gov/compound/2244",
  properties: {
    Title: "Aspirin",
    IUPACName: "2-acetyloxybenzoic acid",
    MolecularFormula: "C9H8O4",
    MolecularWeight: "180.16",
    SMILES: "CC(=O)OC1=CC=CC=C1C(=O)O",
    ConnectivitySMILES: "CC(=O)OC1=CC=CC=C1C(=O)O",
    InChI: "InChI=1S/C9H8O4/c1-6(10)13-8-5-3-2-4-7(8)9(11)12/h2-5H,1H3,(H,11,12)",
    InChIKey: "BSYNRYMUTXBXSQ-UHFFFAOYSA-N",
    XLogP: 1.2,
    TPSA: 63.6,
    Charge: 0,
  },
  returnedProperties: ["Title", "IUPACName", "MolecularFormula", "MolecularWeight", "SMILES", "ConnectivitySMILES", "InChI", "InChIKey", "XLogP", "TPSA", "Charge"],
  missingProperties: PUBCHEM_PROPERTY_TAGS.filter((t) => !["Title", "IUPACName", "MolecularFormula", "MolecularWeight", "SMILES", "ConnectivitySMILES", "InChI", "InChIKey", "XLogP", "TPSA", "Charge"].includes(t)),
  rejectedProperties: [],
  synonyms: { status: "ok", items: ["aspirin", "ACETYLSALICYLIC ACID", "50-78-2"], totalAvailable: 737, truncated: true },
  provenance: { properties: prov("cid-properties"), synonyms: prov("cid-synonyms") },
};

const apiError = (error: ApiErrorBody["error"], status: number, extra: Partial<ApiErrorBody> = {}) => json({ error, message: "msg", ...extra }, status);

let fetchMock: ReturnType<typeof routeFetch>;
function useFetch(routes: Parameters<typeof routeFetch>[0]) {
  fetchMock = routeFetch(routes);
  vi.stubGlobal("fetch", fetchMock);
}
const calledUrls = () => fetchMock.mock.calls.map((c) => String(c[0]));

async function search(text = "aspirin") {
  const user = userEvent.setup();
  await user.type(screen.getByLabelText("Compound name"), text);
  await user.click(screen.getByRole("button", { name: /search/i }));
}

beforeEach(() => {
  auth.current = signedIn();
});

describe("sign-in gating", () => {
  it("logged out: shows a sign-in prompt, no search form, and makes no request", async () => {
    const ctx = makeAuth();
    auth.current = ctx;
    useFetch({});
    renderWithProviders(<CompoundExplorer />);
    expect(screen.getByText("Sign in to search compounds")).toBeInTheDocument();
    expect(screen.queryByLabelText("Compound name")).not.toBeInTheDocument();
    await userEvent.setup().click(screen.getByRole("button", { name: "Sign in" }));
    expect(ctx.openAuthModal).toHaveBeenCalledWith("login");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("before the session is known: no form and no request", () => {
    auth.current = makeAuth({ isHydrated: false });
    useFetch({});
    renderWithProviders(<CompoundExplorer />);
    expect(screen.queryByLabelText("Compound name")).not.toBeInTheDocument();
    expect(screen.queryByText("Sign in to search compounds")).not.toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("the server saying 401 (expired session) opens the sign-in dialog", async () => {
    const ctx = signedIn();
    auth.current = ctx;
    useFetch({ "GET /api/pubchem/search": () => apiError("UNAUTHORIZED", 401) });
    renderWithProviders(<CompoundExplorer />);
    await search();
    await waitFor(() => expect(ctx.openAuthModal).toHaveBeenCalledWith("login"));
  });
});

describe("search and results", () => {
  it("a single match opens its compound, with identifiers, properties, synonyms and the 2D image from our own route", async () => {
    useFetch({
      "GET /api/pubchem/search": () => json(ASPIRIN_SEARCH),
      "GET /api/pubchem/compounds/2244": () => json(ASPIRIN),
    });
    renderWithProviders(<CompoundExplorer />);
    await search();

    expect(await screen.findByRole("heading", { name: "Aspirin" })).toBeInTheDocument();
    const article = within(screen.getByRole("article"));
    expect(article.getByText("2-acetyloxybenzoic acid")).toBeInTheDocument();
    // aspirin's SMILES and connectivity SMILES are the same string, so both rows show it
    expect(article.getAllByText("CC(=O)OC1=CC=CC=C1C(=O)O")).toHaveLength(2);
    expect(screen.getByText("BSYNRYMUTXBXSQ-UHFFFAOYSA-N")).toBeInTheDocument();
    expect(screen.getByText("180.16 g/mol")).toBeInTheDocument();
    expect(screen.getByText("ACETYLSALICYLIC ACID")).toBeInTheDocument();
    expect(screen.getByText("Showing 3 of 737 synonyms.")).toBeInTheDocument();

    const image = screen.getByAltText("2D structure of Aspirin");
    expect(image).toHaveAttribute("src", "/api/pubchem/compounds/2244/image");

    // the browser only ever talks to our own routes
    expect(calledUrls()).toEqual(["/api/pubchem/search?q=aspirin", "/api/pubchem/compounds/2244"]);
    for (const url of calledUrls()) expect(url).toMatch(/^\/api\/pubchem\//);
    expect(document.body.innerHTML).not.toMatch(/src="https?:/);
  });

  it("credits PubChem as the source, links to the record safely, and says the values are not AI-generated", async () => {
    useFetch({ "GET /api/pubchem/search": () => json(ASPIRIN_SEARCH), "GET /api/pubchem/compounds/2244": () => json({ ...ASPIRIN, provenance: { properties: prov("cid-properties", true), synonyms: prov("cid-synonyms", true) } }) });
    renderWithProviders(<CompoundExplorer />);
    await search();
    await screen.findByRole("heading", { name: "Aspirin" });

    expect(screen.getByText("Source: PubChem (NCBI), CID 2244")).toBeInTheDocument();
    expect(screen.getByText(/None of it is generated by AI/)).toBeInTheDocument();
    const link = screen.getByRole("link", { name: /View on PubChem/ });
    expect(link).toHaveAttribute("href", "https://pubchem.ncbi.nlm.nih.gov/compound/2244");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
    expect(link).toHaveAttribute("target", "_blank");
    expect(screen.getByText(/Properties retrieved .*served from our cache; this is the original retrieval time/)).toBeInTheDocument();
  });

  it("properties PubChem did not return are labelled as missing, never filled in", async () => {
    useFetch({ "GET /api/pubchem/search": () => json(ASPIRIN_SEARCH), "GET /api/pubchem/compounds/2244": () => json({ ...ASPIRIN, rejectedProperties: ["Complexity"], missingProperties: ASPIRIN.missingProperties.filter((t) => t !== "Complexity") }) });
    renderWithProviders(<CompoundExplorer />);
    await search();
    await screen.findByRole("heading", { name: "Aspirin" });
    expect(screen.getAllByText("Not provided by PubChem").length).toBeGreaterThanOrEqual(5);
    expect(screen.getByText("PubChem sent a value in an unexpected format (not shown)")).toBeInTheDocument();
    expect(screen.queryByText("Heavy atoms")?.nextElementSibling).toHaveTextContent("Not provided by PubChem");
  });

  it("several matches: lists them for the user to choose from, loads nothing until one is chosen", async () => {
    const many: SearchResponse = {
      ...ASPIRIN_SEARCH,
      query: "glucose",
      ambiguous: true,
      totalMatches: 2,
      results: [
        { cid: 5793, recordUrl: "x", title: "D-Glucose", molecularFormula: "C6H12O6", molecularWeight: "180.16" },
        { cid: 107526, recordUrl: "x", title: "L-Glucose", molecularFormula: "C6H12O6" },
      ],
    };
    useFetch({
      "GET /api/pubchem/search": () => json(many),
      "GET /api/pubchem/compounds/107526": () => json({ ...ASPIRIN, cid: 107526, properties: { Title: "L-Glucose" } }),
    });
    renderWithProviders(<CompoundExplorer />);
    await search("glucose");
    expect(await screen.findByText("2 compounds match “glucose”. Choose one:")).toBeInTheDocument();
    expect(calledUrls()).toEqual(["/api/pubchem/search?q=glucose"]);
    await userEvent.setup().click(screen.getByRole("button", { name: /L-Glucose/ }));
    expect(await screen.findByRole("heading", { name: "L-Glucose" })).toBeInTheDocument();
    expect(calledUrls()).toEqual(["/api/pubchem/search?q=glucose", "/api/pubchem/compounds/107526"]);
  });

  it("tells the user when more matches exist than are shown, or PubChem had no data for some", async () => {
    useFetch({
      "GET /api/pubchem/search": () => json({ ...ASPIRIN_SEARCH, ambiguous: true, totalMatches: 15, truncated: true, omittedWithoutData: 2, results: [ASPIRIN_SEARCH.results[0], { ...ASPIRIN_SEARCH.results[0]!, cid: 5793 }] }),
    });
    renderWithProviders(<CompoundExplorer />);
    await search();
    expect(await screen.findByText("Showing the first 2 matches.")).toBeInTheDocument();
    expect(screen.getByText(/2 further matches had no data in PubChem and are not listed/)).toBeInTheDocument();
  });

  it("encodes the name and sends it only as the q parameter", async () => {
    useFetch({ "GET /api/pubchem/search": () => apiError("NO_RESULTS", 404) });
    renderWithProviders(<CompoundExplorer />);
    await search("2,4/6 x & y#");
    await screen.findByText(/No compound found for/);
    expect(calledUrls()).toEqual([`/api/pubchem/search?q=${encodeURIComponent("2,4/6 x & y#")}`]);
  });

  it("the search button is disabled for an empty name, and no request is sent", async () => {
    useFetch({});
    renderWithProviders(<CompoundExplorer />);
    expect(screen.getByRole("button", { name: /search/i })).toBeDisabled();
    await userEvent.setup().type(screen.getByLabelText("Compound name"), "   ");
    expect(screen.getByRole("button", { name: /search/i })).toBeDisabled();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe("loading, empty and error states", () => {
  it("shows a loading state while searching", async () => {
    let release!: (r: Response) => void;
    useFetch({ "GET /api/pubchem/search": () => new Promise<Response>((r) => (release = r)) });
    renderWithProviders(<CompoundExplorer />);
    await search();
    expect(await screen.findByText(/Searching PubChem for “aspirin”/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /search/i })).toBeDisabled();
    release(apiError("NO_RESULTS", 404));
    await screen.findByText(/No compound found for/);
  });

  it("shows an empty state for a name that matches nothing", async () => {
    useFetch({ "GET /api/pubchem/search": () => apiError("NO_RESULTS", 404) });
    renderWithProviders(<CompoundExplorer />);
    await search("zzzz");
    expect(await screen.findByText("No compound found for “zzzz”.")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it.each([
    ["RATE_LIMITED", 429, { retryAfter: 12 }, /Too many requests\. Please wait 12 seconds/],
    ["UPSTREAM_BUSY", 503, { retryAfter: 5 }, /PubChem is busy right now\. Please try again in about 5 seconds/],
    ["UPSTREAM_TIMEOUT", 504, {}, /PubChem did not answer in time/],
    ["UPSTREAM_ERROR", 502, {}, /msg/],
    ["SERVICE_UNAVAILABLE", 503, {}, /msg/],
  ] as const)("a %s answer is shown as an error", async (code, status, extra, text) => {
    useFetch({ "GET /api/pubchem/search": () => apiError(code, status, extra) });
    renderWithProviders(<CompoundExplorer />);
    await search();
    expect(await screen.findByRole("alert")).toHaveTextContent(text);
  });

  it("a network failure and a non-JSON answer are shown as errors, not crashes", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValueOnce(new TypeError("fetch failed")).mockResolvedValueOnce(new Response("<html>bad gateway</html>", { status: 502 })));
    renderWithProviders(<CompoundExplorer />);
    await search();
    expect(await screen.findByRole("alert")).toHaveTextContent("Could not reach the server");
    await userEvent.setup().click(screen.getByRole("button", { name: /search/i }));
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("The lookup could not be completed."));
    expect(document.body.textContent).not.toContain("bad gateway");
  });

  it("an unknown compound on selection is reported, and the results stay available", async () => {
    useFetch({ "GET /api/pubchem/search": () => json(ASPIRIN_SEARCH), "GET /api/pubchem/compounds/2244": () => apiError("COMPOUND_NOT_FOUND", 404) });
    renderWithProviders(<CompoundExplorer />);
    await search();
    expect(await screen.findByRole("alert")).toHaveTextContent("PubChem has no record for this compound.");
    expect(screen.getByRole("button", { name: /Aspirin/ })).toBeInTheDocument();
  });

  it("synonyms that could not be loaded are said so; a missing 2D image falls back to a note", async () => {
    useFetch({
      "GET /api/pubchem/search": () => json(ASPIRIN_SEARCH),
      "GET /api/pubchem/compounds/2244": () => json({ ...ASPIRIN, synonyms: { status: "unavailable" }, provenance: { properties: prov("cid-properties"), synonyms: null } }),
    });
    renderWithProviders(<CompoundExplorer />);
    await search();
    await screen.findByRole("heading", { name: "Aspirin" });
    expect(screen.getByText("Synonyms could not be loaded just now.")).toBeInTheDocument();
    fireEvent.error(screen.getByAltText("2D structure of Aspirin"));
    expect(await screen.findByText("2D structure image not available from PubChem.")).toBeInTheDocument();
  });
});
