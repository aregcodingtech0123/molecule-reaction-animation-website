import { PUBCHEM_CHAT_UI, type PubChemChatUi } from "@/lib/i18n/pubchem-chat-ui";
import type { ChatPubChemContextMetadata } from "./chat-types";

/**
 * Client-side helpers for attaching a PubChem compound to the AI chat (Phase 3). Pure: no network, no server code.
 * The client only ever picks a CID; everything about the compound is retrieved and verified by the server.
 */

/** The largest CID PubChem's schema allows (xs:int); mirrors the server's validation, which is authoritative. */
const MAX_CID = 2_147_483_647;

/** Parses what a user typed into a CID, or null. A plain positive decimal whole number only. */
export function parseCidInput(text: string): number | null {
  const trimmed = text.trim();
  if (!/^[1-9][0-9]{0,9}$/.test(trimmed)) return null;
  const cid = Number(trimmed);
  return Number.isSafeInteger(cid) && cid <= MAX_CID ? cid : null;
}

/** The query parameter the compound page uses to hand a CID to the AI Lab. */
export const PUBCHEM_CID_PARAM = "pubchemCid";

/**
 * `search` (as in `location.search`: "" or "?a=1&b=2") with every `pubchemCid` parameter removed and everything else left
 * byte-for-byte as it was (no re-encoding, same order). Returns "" when nothing remains, so the URL has no dangling "?".
 */
export function stripPubChemCidParam(search: string): string {
  const query = search.startsWith("?") ? search.slice(1) : search;
  if (!query) return "";
  const kept = query.split("&").filter((segment) => {
    const rawKey = segment.split("=", 1)[0] ?? "";
    let key = rawKey;
    try {
      key = decodeURIComponent(rawKey.replace(/\+/g, " "));
    } catch {
      /* a malformed escape is not our parameter: keep the raw key */
    }
    return key !== PUBCHEM_CID_PARAM;
  });
  return kept.length > 0 ? `?${kept.join("&")}` : "";
}

/**
 * Removes only the `pubchemCid` parameter from the address bar, without navigating or reloading: the other parameters, the hash
 * and the current history state object are kept (the state is passed back unchanged so the Next.js router's own entry survives),
 * and no history entry is added. A no-op when the parameter is absent, outside the browser, or if the History API refuses.
 */
export function removePubChemCidFromLocation(): void {
  if (typeof window === "undefined") return;
  try {
    const { pathname, search, hash } = window.location;
    const next = stripPubChemCidParam(search);
    if (next === search) return;
    window.history.replaceState(window.history.state, "", `${pathname}${next}${hash}`);
  } catch {
    /* Cosmetic only: a failure here must never affect the chat. */
  }
}

/** True when the response says at least one field was left out of the AI context (any of the three arrays is non-empty). */
export function pubchemContextHasOmissions(meta: ChatPubChemContextMetadata | undefined | null): boolean {
  if (!meta || typeof meta !== "object" || !meta.fieldStatus) return false;
  const { missing, rejected, withheld } = meta.fieldStatus;
  return [missing, rejected, withheld].some((list) => Array.isArray(list) && list.length > 0);
}

const ERROR_KEYS: Record<string, keyof PubChemChatUi> = {
  PUBCHEM_COMPOUND_NOT_FOUND: "pubchem_err_not_found",
  PUBCHEM_CONTEXT_UNAVAILABLE: "pubchem_err_unavailable",
  PUBCHEM_RATE_LIMITED: "pubchem_err_rate_limited",
  INVALID_CID: "pubchem_err_invalid",
  INVALID_CONTEXT: "pubchem_err_invalid",
};

/**
 * The user-facing sentence for a PubChem-specific chat error code, or null for any other code (those keep their existing
 * handling). `t` is the active dictionary; English is the fallback. `INTERNAL_ERROR` is deliberately not here: it is the
 * generic error and stays generic.
 */
export function pubchemChatErrorText(code: string, t: Record<string, string | undefined>): string | null {
  // Own keys only: the code comes from a network response, so inherited names (`constructor`, `toString`, `__proto__`…) must not resolve.
  if (typeof code !== "string" || !Object.hasOwn(ERROR_KEYS, code)) return null;
  const key = ERROR_KEYS[code];
  return t[key] ?? PUBCHEM_CHAT_UI.en[key];
}

/** `{cid}` substitution for the selected-compound label. */
export function formatSelectedLabel(template: string, cid: number): string {
  return template.replace("{cid}", String(cid));
}
