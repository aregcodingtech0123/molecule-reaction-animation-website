/**
 * PubChem Phase 3, client side: the two entry points (compound page "Ask AI about this compound", chat "Add compound context"),
 * the selected-context chip and "Remove context", the request body (CID only), the omission notice, the PubChem error texts and
 * locale completeness. /api/chat is a fetch double; nothing here calls the network, PubChem or Gemini.
 */
import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { json, LinkMock, renderWithProviders, routeFetch, signedIn } from "../../support/mocks";

const auth = vi.hoisted(() => ({ current: {} as Record<string, unknown> }));
vi.mock("@/context/AuthContext", () => ({ useAuth: () => auth.current }));
vi.mock("@/lib/toast", () => ({ toast: { success: vi.fn(), error: vi.fn(), info: vi.fn() } }));
vi.mock("next/link", () => ({ default: LinkMock }));
vi.mock("@/components/ai/AiLabCanvas", () => ({ AiLabCanvas: () => null }));
vi.mock("@/components/layout/StudioContextPills", () => ({ StudioContextPills: () => null }));
vi.mock("@/components/ai/LazyChatMessageContent", () => ({
  LazyChatMessageContent: ({ content }: { content: string }) => <span>{content}</span>,
  preloadChatRenderer: () => () => undefined,
}));

import { AiChatPanel } from "@/components/ai/AiChatPanel";
import { CompoundDetail } from "@/components/compounds/CompoundDetail";
import AiLabPage from "@/app/ai-lab/page";
import { useAiChat } from "@/hooks/useAiChat";
import { formatSelectedLabel, parseCidInput, pubchemChatErrorText, pubchemContextHasOmissions, stripPubChemCidParam } from "@/lib/ai/chat-pubchem";
import { PUBCHEM_PROPERTY_TAGS } from "@/lib/pubchem/constants";
import type { CompoundDetailResponse } from "@/lib/pubchem/api-types";
import { getUiExtensions } from "@/lib/i18n/ui-extensions";
import { PUBCHEM_CHAT_UI } from "@/lib/i18n/pubchem-chat-ui";
import { LOCALES } from "@/lib/i18n/types";

const NOTICE = "Some PubChem fields were not included in the AI context.";

function Harness() {
  const chat = useAiChat({ autoScroll: false });
  return <AiChatPanel chat={chat} />;
}

let bodies: Record<string, unknown>[] = [];
let nextReply: () => Response;

function install() {
  bodies = [];
  vi.stubGlobal(
    "fetch",
    routeFetch({
      "POST /api/chat": (init) => {
        bodies.push(JSON.parse(String(init?.body)) as Record<string, unknown>);
        return nextReply();
      },
    }),
  );
}

const reply = (extra: Record<string, unknown> = {}) => () => json({ message: "An answer.", balance: 4, ...extra });
const metadata = (fieldStatus: { missing?: string[]; rejected?: string[]; withheld?: string[] }, cid = 2244) => ({
  pubchemContext: { cid, retrievedAt: "2026-11-20T08:00:00.000Z", cached: true, fieldStatus: { missing: [], rejected: [], withheld: [], ...fieldStatus } },
});

async function typeAndSend(text = "Is it soluble?") {
  const box = document.querySelector("textarea") as HTMLTextAreaElement;
  fireEvent.change(box, { target: { value: text } });
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name: "Send message" }));
  });
}

async function addCompound(cidText: string) {
  fireEvent.click(screen.getByRole("button", { name: "Add compound context" }));
  fireEvent.change(screen.getByLabelText("PubChem CID"), { target: { value: cidText } });
  fireEvent.click(screen.getByRole("button", { name: "Add" }));
}

beforeEach(() => {
  auth.current = signedIn({ credits: 5 });
  nextReply = reply();
  install();
});

describe("chat entry point: Add compound context", () => {
  it("without a selection the request body is exactly { messages } and no chip or notice is shown", async () => {
    renderWithProviders(<Harness />);
    expect(screen.queryByTestId("pubchem-context-chip")).toBeNull();
    await typeAndSend();
    expect(bodies).toEqual([{ messages: [{ role: "user", content: "Is it soluble?" }] }]);
    expect(screen.queryByTestId("pubchem-context-notice")).toBeNull();
  });

  it("rejects input that is not a positive whole number and selects nothing", async () => {
    renderWithProviders(<Harness />);
    fireEvent.click(screen.getByRole("button", { name: "Add compound context" }));
    for (const bad of ["", "abc", "0", "-3", "1.5", "2244abc", "99999999999"]) {
      fireEvent.change(screen.getByLabelText("PubChem CID"), { target: { value: bad } });
      fireEvent.click(screen.getByRole("button", { name: "Add" }));
      expect(screen.getByRole("alert").textContent).toBe("Enter a positive whole number.");
      expect(screen.queryByTestId("pubchem-context-chip")).toBeNull();
    }
  });

  it("a valid CID shows a visible chip with a Remove action and sends only { cid } with the next request", async () => {
    renderWithProviders(<Harness />);
    await addCompound("2244");
    const chip = screen.getByTestId("pubchem-context-chip");
    expect(chip.textContent).toContain("PubChem compound · CID 2244");
    expect(within(chip).getByRole("button", { name: "Remove context" })).toBeTruthy();

    await typeAndSend();
    expect(bodies).toHaveLength(1);
    expect(bodies[0]).toEqual({ messages: [{ role: "user", content: "Is it soluble?" }], pubchemContext: { cid: 2244 } });
    expect(Object.keys(bodies[0]!.pubchemContext as object)).toEqual(["cid"]); // the CID is the only PubChem data the client sends
    expect(typeof (bodies[0]!.pubchemContext as { cid: unknown }).cid).toBe("number");
    expect(screen.getByTestId("pubchem-context-chip")).toBeTruthy(); // stays selected after the answer
  });

  it("keeps PubChem data out of the visible transcript: the user's message is what they typed, nothing else is added", async () => {
    nextReply = reply(metadata({}));
    renderWithProviders(<Harness />);
    await addCompound("2244");
    await typeAndSend("Is it soluble?");
    const transcript = document.body.textContent ?? "";
    expect(transcript).toContain("Is it soluble?");
    expect(transcript).toContain("An answer.");
    expect(transcript).not.toMatch(/pubchem-context|_fieldStatus|retrievedAt|2026-11-20/);
  });

  it("Remove context clears the selection, so the next request is ordinary with no pubchemContext", async () => {
    renderWithProviders(<Harness />);
    await addCompound("2244");
    await typeAndSend("First");
    fireEvent.click(screen.getByRole("button", { name: "Remove context" }));
    expect(screen.queryByTestId("pubchem-context-chip")).toBeNull();
    await typeAndSend("Second");
    expect(bodies).toHaveLength(2);
    expect(bodies[0]).toHaveProperty("pubchemContext");
    expect(bodies[1]).not.toHaveProperty("pubchemContext");
    expect(JSON.stringify(bodies[1])).not.toContain("2244");
  });

  it("selecting another compound replaces the previous one", async () => {
    renderWithProviders(<Harness />);
    await addCompound("2244");
    fireEvent.click(screen.getByRole("button", { name: "Remove context" }));
    await addCompound("2519");
    await typeAndSend();
    expect((bodies[0]!.pubchemContext as { cid: number }).cid).toBe(2519);
    expect(screen.getByTestId("pubchem-context-chip").textContent).toContain("2519");
  });
});

describe("omission notice", () => {
  it.each([
    ["missing", { missing: ["xLogP"] }],
    ["rejected", { rejected: ["tpsa"] }],
    ["withheld", { withheld: ["iupacName"] }],
  ])("shows the approved sentence when only %s is non-empty, and never the status label or field name", async (_label, status) => {
    nextReply = reply(metadata(status));
    renderWithProviders(<Harness />);
    await addCompound("2244");
    await typeAndSend();
    const notice = await screen.findByTestId("pubchem-context-notice");
    expect(notice.textContent).toBe(NOTICE);
    expect(notice.getAttribute("role")).toBe("status");
    expect(document.body.textContent).not.toMatch(/withheld|rejected|missing|xLogP|iupacName|tpsa/);
  });

  it("is not shown when all three arrays are empty, for ordinary replies, or for replies without metadata", async () => {
    nextReply = reply(metadata({}));
    renderWithProviders(<Harness />);
    await addCompound("2244");
    await typeAndSend();
    expect(screen.queryByTestId("pubchem-context-notice")).toBeNull();

    nextReply = reply();
    await typeAndSend("Again");
    expect(screen.queryByTestId("pubchem-context-notice")).toBeNull();
  });

  it("disappears when the context is removed", async () => {
    nextReply = reply(metadata({ withheld: ["inchi"] }));
    renderWithProviders(<Harness />);
    await addCompound("2244");
    await typeAndSend();
    await screen.findByTestId("pubchem-context-notice");
    fireEvent.click(screen.getByRole("button", { name: "Remove context" }));
    expect(screen.queryByTestId("pubchem-context-notice")).toBeNull();
  });

  it("pubchemContextHasOmissions is true only for a non-empty array", () => {
    const base = metadata({}).pubchemContext;
    expect(pubchemContextHasOmissions(undefined)).toBe(false);
    expect(pubchemContextHasOmissions(null)).toBe(false);
    expect(pubchemContextHasOmissions(base)).toBe(false);
    expect(pubchemContextHasOmissions({ ...base, fieldStatus: { ...base.fieldStatus, rejected: ["tpsa"] } })).toBe(true);
  });
});

describe("PubChem error texts", () => {
  it.each([
    ["PUBCHEM_COMPOUND_NOT_FOUND", 404, "PubChem has no compound with that ID. Remove the context or choose another."],
    ["PUBCHEM_CONTEXT_UNAVAILABLE", 503, "PubChem data is temporarily unavailable. Try again, or remove the context."],
    ["PUBCHEM_RATE_LIMITED", 429, "Too many compound lookups. Try again in a moment."],
    ["INVALID_CID", 400, "That compound selection is not valid. Remove the context and choose again."],
    ["INVALID_CONTEXT", 400, "That compound selection is not valid. Remove the context and choose again."],
  ])("%s shows a sentence, not the raw code", async (code, status, text) => {
    nextReply = () => json({ error: code }, status);
    renderWithProviders(<Harness />);
    await addCompound("2244");
    await typeAndSend();
    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toBe(text);
    expect(document.body.textContent).not.toContain(code);
    expect(screen.getByTestId("pubchem-context-chip")).toBeTruthy(); // the user can retry or remove it
  });

  it("other codes keep their existing handling (INTERNAL_ERROR stays generic and is not mapped)", () => {
    expect(pubchemChatErrorText("INTERNAL_ERROR", {})).toBeNull();
    expect(pubchemChatErrorText("RATE_LIMITED", {})).toBeNull();
    expect(pubchemChatErrorText("PUBCHEM_RATE_LIMITED", {})).toBe(PUBCHEM_CHAT_UI.en.pubchem_err_rate_limited);
  });

  it.each(["constructor", "toString", "valueOf", "__proto__", "hasOwnProperty", "no-such-code-4f9a"])(
    "an inherited or unknown name (%s) is not a PubChem code: null, never a translated key",
    (code) => {
      expect(pubchemChatErrorText(code, {})).toBeNull();
      expect(pubchemChatErrorText(code, { ...PUBCHEM_CHAT_UI.en })).toBeNull();
    },
  );

  it.each([
    ["PUBCHEM_COMPOUND_NOT_FOUND", "pubchem_err_not_found"],
    ["PUBCHEM_CONTEXT_UNAVAILABLE", "pubchem_err_unavailable"],
    ["PUBCHEM_RATE_LIMITED", "pubchem_err_rate_limited"],
    ["INVALID_CID", "pubchem_err_invalid"],
    ["INVALID_CONTEXT", "pubchem_err_invalid"],
  ] as const)("the legitimate code %s still translates, with the English fallback", (code, key) => {
    expect(pubchemChatErrorText(code, {})).toBe(PUBCHEM_CHAT_UI.en[key]);
    expect(pubchemChatErrorText(code, { [key]: "localized sentence" })).toBe("localized sentence");
  });
});

describe("compound page entry point: Ask AI about this compound", () => {
  const DETAIL = {
    cid: 2244,
    recordUrl: "https://pubchem.ncbi.nlm.nih.gov/compound/2244",
    properties: { Title: "Aspirin", MolecularFormula: "C9H8O4" },
    returnedProperties: ["Title", "MolecularFormula"],
    missingProperties: PUBCHEM_PROPERTY_TAGS.filter((t) => t !== "Title" && t !== "MolecularFormula"),
    rejectedProperties: [],
    synonyms: { status: "unavailable" },
    provenance: {
      properties: { source: "PubChem", publisher: "National Center for Biotechnology Information (NCBI)", operation: "cid-properties", endpoint: "/x", recordUrls: [], retrievedAt: "2026-11-27T12:00:00.000Z", cached: false },
      synonyms: null,
    },
  } as unknown as CompoundDetailResponse;

  it("links to the existing AI Lab with only the CID in the URL", () => {
    renderWithProviders(<CompoundDetail detail={DETAIL} />);
    const link = screen.getByRole("link", { name: /Ask AI about this compound/ });
    expect(link.getAttribute("href")).toBe("/ai-lab?pubchemCid=2244");
  });

  it("the AI Lab turns that URL into the same visible, removable selection", async () => {
    window.history.pushState({}, "", "/ai-lab?pubchemCid=2244");
    renderWithProviders(<AiLabPage />);
    const chip = await screen.findByTestId("pubchem-context-chip");
    expect(chip.textContent).toContain("CID 2244");
    await typeAndSend();
    expect(bodies[0]).toMatchObject({ pubchemContext: { cid: 2244 } });
    fireEvent.click(screen.getByRole("button", { name: "Remove context" }));
    expect(screen.queryByTestId("pubchem-context-chip")).toBeNull();
  });

  it.each(["abc", "0", "-1", "1.5", "99999999999", "2244%20OR%201"])("ignores a malformed pubchemCid in the URL (%s)", async (raw) => {
    window.history.pushState({}, "", `/ai-lab?pubchemCid=${raw}`);
    renderWithProviders(<AiLabPage />);
    await waitFor(() => expect(screen.getByRole("button", { name: "Add compound context" })).toBeTruthy());
    expect(screen.queryByTestId("pubchem-context-chip")).toBeNull();
  });
});

describe("the consumed ?pubchemCid= parameter is removed from the URL (no reload, no navigation)", () => {
  const here = () => `${window.location.pathname}${window.location.search}${window.location.hash}`;

  it("a valid initial CID is selected once and only its parameter is removed: other parameters, the hash and the history state survive", async () => {
    window.history.pushState({ marker: "keep-me" }, "", "/ai-lab?a=1&pubchemCid=2244&b=x%20y&c=%E2%9C%93#frag");
    const lengthBefore = window.history.length;
    const replace = vi.spyOn(window.history, "replaceState");
    const push = vi.spyOn(window.history, "pushState");
    renderWithProviders(<AiLabPage />);
    const chip = await screen.findByTestId("pubchem-context-chip");
    expect(chip.textContent).toContain("CID 2244");
    expect(here()).toBe("/ai-lab?a=1&b=x%20y&c=%E2%9C%93#frag"); // untouched bytes for the other parameters
    expect(window.history.state).toEqual({ marker: "keep-me" });
    expect(window.history.length).toBe(lengthBefore); // replaced, not added
    expect(replace).toHaveBeenCalledTimes(1);
    expect(push).not.toHaveBeenCalled();
    expect(replace.mock.calls[0]![0]).toEqual({ marker: "keep-me" }); // the existing state object is handed back unchanged
    replace.mockRestore();
    push.mockRestore();
  });

  it("the parameter alone leaves a clean path (no dangling ?), and the hash is kept", async () => {
    window.history.pushState({}, "", "/ai-lab?pubchemCid=2244#top");
    renderWithProviders(<AiLabPage />);
    await screen.findByTestId("pubchem-context-chip");
    expect(here()).toBe("/ai-lab#top");
  });

  it.each(["abc", "0", "1.5", "99999999999"])("an invalid initial CID (%s) selects nothing and its parameter is removed too", async (raw) => {
    window.history.pushState({ marker: "x" }, "", `/ai-lab?keep=1&pubchemCid=${raw}#h`);
    renderWithProviders(<AiLabPage />);
    await waitFor(() => expect(screen.getByRole("button", { name: "Add compound context" })).toBeTruthy());
    expect(screen.queryByTestId("pubchem-context-chip")).toBeNull();
    expect(here()).toBe("/ai-lab?keep=1#h");
    expect(window.history.state).toEqual({ marker: "x" });
  });

  it("a URL without the parameter is not rewritten at all", async () => {
    window.history.pushState({}, "", "/ai-lab?a=1#h");
    const replace = vi.spyOn(window.history, "replaceState");
    renderWithProviders(<AiLabPage />);
    await waitFor(() => expect(screen.getByRole("button", { name: "Add compound context" })).toBeTruthy());
    expect(replace).not.toHaveBeenCalled();
    replace.mockRestore();
  });

  it("Remove context clears the chip and the URL parameter, and the next request is ordinary", async () => {
    window.history.pushState({ marker: "m" }, "", "/ai-lab?pubchemCid=2244&keep=1#frag");
    renderWithProviders(<AiLabPage />);
    await screen.findByTestId("pubchem-context-chip");
    fireEvent.click(screen.getByRole("button", { name: "Remove context" }));
    expect(screen.queryByTestId("pubchem-context-chip")).toBeNull();
    expect(here()).toBe("/ai-lab?keep=1#frag");
    await typeAndSend("Next question");
    expect(bodies).toHaveLength(1);
    expect(bodies[0]).toEqual({ messages: [{ role: "user", content: "Next question" }] }); // no pubchemContext
  });

  it("Remove context also removes a parameter that is still in the URL (a chip added by hand, then removed)", async () => {
    window.history.pushState({ marker: "m" }, "", "/chat?pubchemCid=77&keep=1#frag");
    renderWithProviders(<Harness />);
    await addCompound("2244");
    fireEvent.click(screen.getByRole("button", { name: "Remove context" }));
    expect(here()).toBe("/chat?keep=1#frag");
    expect(window.history.state).toEqual({ marker: "m" });
  });

  it("remounting from the cleaned URL does not bring a removed context back", async () => {
    window.history.pushState({}, "", "/ai-lab?pubchemCid=2244");
    const first = renderWithProviders(<AiLabPage />);
    await screen.findByTestId("pubchem-context-chip");
    fireEvent.click(screen.getByRole("button", { name: "Remove context" }));
    first.unmount();
    renderWithProviders(<AiLabPage />); // a reload: same address bar
    await waitFor(() => expect(screen.getByRole("button", { name: "Add compound context" })).toBeTruthy());
    expect(screen.queryByTestId("pubchem-context-chip")).toBeNull();
    await typeAndSend();
    expect(bodies[0]).toEqual({ messages: [{ role: "user", content: "Is it soluble?" }] });
  });

  it("stripPubChemCidParam removes every occurrence of exactly that key and re-encodes nothing", () => {
    expect(stripPubChemCidParam("")).toBe("");
    expect(stripPubChemCidParam("?pubchemCid=1")).toBe("");
    expect(stripPubChemCidParam("?a=1&pubchemCid=1&pubchemCid=2&b=%20%2B")).toBe("?a=1&b=%20%2B");
    expect(stripPubChemCidParam("?xpubchemCid=1&pubchemCidx=2&PUBCHEMCID=3")).toBe("?xpubchemCid=1&pubchemCidx=2&PUBCHEMCID=3");
    expect(stripPubChemCidParam("?pubchemCid&a")).toBe("?a");
    expect(stripPubChemCidParam("?%70ubchemCid=1&a=%zz")).toBe("?a=%zz");
    expect(stripPubChemCidParam("?a=%zz")).toBe("?a=%zz"); // a malformed escape elsewhere is kept as it is
  });
});

describe("helpers", () => {
  it("parseCidInput accepts only plain positive whole numbers within the int range", () => {
    expect(parseCidInput(" 2244 ")).toBe(2244);
    expect(parseCidInput("2147483647")).toBe(2_147_483_647);
    for (const bad of ["", "0", "01", "-1", "1.5", "1e3", "2147483648", "abc", "١٢٣"]) expect(parseCidInput(bad)).toBeNull();
  });

  it("formatSelectedLabel substitutes {cid}", () => {
    expect(formatSelectedLabel("X {cid} Y", 7)).toBe("X 7 Y");
  });
});

describe("locales", () => {
  const en = PUBCHEM_CHAT_UI.en;
  const keys = Object.keys(en) as (keyof typeof en)[];

  it("the English notice is the approved sentence", () => {
    expect(en.pubchem_ctx_notice).toBe(NOTICE);
    expect(en.pubchem_ctx_add).toBe("Add compound context");
    expect(en.pubchem_ctx_remove).toBe("Remove context");
    expect(en.pubchem_ctx_ask_ai).toBe("Ask AI about this compound");
  });

  it.each([...LOCALES])("%s has every key, non-empty, with only the {cid} placeholder, and reaches the dictionary", (locale) => {
    const entry = PUBCHEM_CHAT_UI[locale];
    expect(Object.keys(entry).sort()).toEqual([...keys].sort());
    const dictionary = getUiExtensions(locale);
    for (const key of keys) {
      expect(entry[key].trim().length, `${locale}.${key}`).toBeGreaterThan(0);
      expect(dictionary[key]).toBe(entry[key]);
      const found = entry[key].match(/\{\w+\}/g) ?? [];
      expect(found, `${locale}.${key}`).toEqual(key === "pubchem_ctx_selected" ? ["{cid}"] : []);
    }
    if (locale !== "en") {
      // Not an English string pasted into another locale (the notice and the actions are never identical to English).
      for (const key of ["pubchem_ctx_notice", "pubchem_ctx_add", "pubchem_ctx_remove", "pubchem_ctx_ask_ai"] as const) {
        expect(entry[key], `${locale}.${key}`).not.toBe(en[key]);
      }
    }
  });

  it("no locale's notice names the internal status labels", () => {
    for (const locale of LOCALES) expect(PUBCHEM_CHAT_UI[locale].pubchem_ctx_notice).not.toMatch(/withheld|rejected|missing|malicious|unsafe/i);
  });
});
