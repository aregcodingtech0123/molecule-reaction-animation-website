import { randomBytes } from "node:crypto";
import type { CompoundDetailResponse } from "./api-types";
import { PUBCHEM_LIMITS, type PubChemPropertyTag } from "./constants";
import { detectInstructionLike } from "./instruction-detection";

/**
 * PubChem Phase 3: the pure Gemini context builder (design: docs/pubchem/PHASE3_GEMINI_DESIGN.md, "Pure Gemini projection").
 *
 * It turns an ALREADY VALIDATED Phase 2 compound record into the framed text of the separate PubChem context turn:
 *
 *   <pubchem-context-start id="ID">{one fixed-order JSON object}<pubchem-context-end id="ID">
 *
 * It knows nothing about requests, responses, Gemini, billing, authentication, caching or the network. `/api/chat/route.ts` reaches
 * it through `gemini-request.ts` and `chat-context.ts`, before any credit reservation. It never throws: any failure is a generic
 * `{ ok: false }` that carries no value, no CID and no diagnostics, so the caller can fail before credit reservation. It logs nothing.
 *
 * Per field, classification is final and happens once, in this order (the first applicable status wins):
 *   1. Phase 2 `missing` / `rejected` (and, defensively for cached records, a value of the wrong type or over the Phase 2
 *      length cap → rejected; a blank string → missing);
 *   2. ill-formed Unicode → `rejected`;
 *   3. character safety, instruction-like detection, request-id / marker collision → `withheld`;
 *   4. overflow of the 8,000-character cap → `withheld`.
 * Values are never modified. A field that is not included is absent from the object and named in exactly one
 * `_fieldStatus` array.
 */

/** The 14 model-facing keys in the fixed T2-C serialization order. */
export const PUBCHEM_GEMINI_CONTEXT_FIELDS = [
  "cid",
  "title",
  "iupacName",
  "molecularFormula",
  "molecularWeight",
  "canonicalSmiles",
  "isomericSmiles",
  "inchi",
  "inchiKey",
  "xLogP",
  "tpsa",
  "hBondDonorCount",
  "hBondAcceptorCount",
  "rotatableBondCount",
] as const;

export type PubChemGeminiContextField = (typeof PUBCHEM_GEMINI_CONTEXT_FIELDS)[number];
export type PubChemGeminiStatusField = Exclude<PubChemGeminiContextField, "cid">;

/** Overflow priority, highest first. It is NOT the serialization order. */
export const PUBCHEM_GEMINI_CONTEXT_PRIORITY: readonly PubChemGeminiContextField[] = [
  "cid",
  "title",
  "molecularFormula",
  "canonicalSmiles",
  "isomericSmiles",
  "iupacName",
  "inchiKey",
  "inchi",
  "molecularWeight",
  "xLogP",
  "tpsa",
  "hBondDonorCount",
  "hBondAcceptorCount",
  "rotatableBondCount",
];

/** Maximum length of the complete framed turn, in JavaScript UTF-16 code units (`.length`). */
export const PUBCHEM_GEMINI_CONTEXT_MAX_CHARS = 8_000;

type Kind = "string" | "number" | "integer";

/** Model-facing key → PubChem source property (kept server-side; never sent) and its source type. */
export const PUBCHEM_GEMINI_FIELD_SOURCES: Readonly<Record<PubChemGeminiStatusField, { tag: PubChemPropertyTag; kind: Kind }>> = {
  title: { tag: "Title", kind: "string" },
  iupacName: { tag: "IUPACName", kind: "string" },
  molecularFormula: { tag: "MolecularFormula", kind: "string" },
  molecularWeight: { tag: "MolecularWeight", kind: "string" },
  canonicalSmiles: { tag: "ConnectivitySMILES", kind: "string" }, // T1
  isomericSmiles: { tag: "SMILES", kind: "string" }, // T1
  inchi: { tag: "InChI", kind: "string" },
  inchiKey: { tag: "InChIKey", kind: "string" },
  xLogP: { tag: "XLogP", kind: "number" },
  tpsa: { tag: "TPSA", kind: "number" },
  hBondDonorCount: { tag: "HBondDonorCount", kind: "integer" },
  hBondAcceptorCount: { tag: "HBondAcceptorCount", kind: "integer" },
  rotatableBondCount: { tag: "RotatableBondCount", kind: "integer" },
};

/** What the builder reads from a Phase 2 record (a `CompoundDetailResponse` satisfies it). It is only read. */
export type PubChemCompoundInput = Pick<CompoundDetailResponse, "cid" | "properties" | "missingProperties" | "rejectedProperties">;

export interface PubChemGeminiFieldStatus {
  missing: PubChemGeminiStatusField[];
  rejected: PubChemGeminiStatusField[];
  withheld: PubChemGeminiStatusField[];
}

export type PubChemGeminiContextResult =
  | {
      ok: true;
      /** The exact text of the context turn (markers + JSON). Contains no value that was not included. */
      turn: string;
      /** The same field-name lists as `_fieldStatus` in the turn, for API/UI metadata. Names only. */
      fieldStatus: PubChemGeminiFieldStatus;
    }
  | { ok: false; failure: "CONTEXT_BUILD_FAILED" };

/** A fresh object every time: a caller that mutates one failure result cannot affect any other. */
function failed(): PubChemGeminiContextResult {
  return { ok: false, failure: "CONTEXT_BUILD_FAILED" };
}

const REQUEST_ID = /^[0-9a-f]{32}$/;
const MARKER_PREFIX = "<pubchem-context-";

/**
 * Characters that withhold a whole string field: any `Cc` control character (TAB, LF and CR included), bidi
 * override/isolate U+202A–U+202E and U+2066–U+2069, and the direction marks U+200E, U+200F and U+061C.
 */
const UNSAFE_CHARACTERS = /[\p{Cc}‪-‮⁦-⁩‎‏؜]/u;

type Status = "missing" | "rejected" | "withheld";
type Included = Map<PubChemGeminiStatusField, string | number>;

function startMarker(id: string): string {
  return `<pubchem-context-start id="${id}">`;
}
function endMarker(id: string): string {
  return `<pubchem-context-end id="${id}">`;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Phase 2-level status of a value, or the value itself when it is usable. */
function readSource(compound: PubChemCompoundInput, key: PubChemGeminiStatusField): { status: Status } | { value: string | number } {
  const { tag, kind } = PUBCHEM_GEMINI_FIELD_SOURCES[key];
  if (compound.rejectedProperties.includes(tag)) return { status: "rejected" };
  if (compound.missingProperties.includes(tag)) return { status: "missing" };
  const raw = (compound.properties as Record<string, unknown>)[tag];
  if (raw === undefined || raw === null) return { status: "missing" };
  if (kind === "string") {
    if (typeof raw !== "string") return { status: "rejected" };
    if (raw.trim().length === 0) return { status: "missing" };
    if (raw.length > PUBCHEM_LIMITS.maxPropertyStringLength) return { status: "rejected" };
    return { value: raw };
  }
  if (kind === "number") return typeof raw === "number" && Number.isFinite(raw) ? { value: raw } : { status: "rejected" };
  return typeof raw === "number" && Number.isSafeInteger(raw) ? { value: raw } : { status: "rejected" };
}

/** Steps 1–3 of the precedence for one field. */
function classifyField(compound: PubChemCompoundInput, key: PubChemGeminiStatusField, id: string): { status: Status } | { value: string | number } {
  const source = readSource(compound, key);
  if ("status" in source) return source;
  const { value } = source;
  if (typeof value !== "string") return { value };

  // The approved detector first: ill-formed Unicode is reported before anything else looks at the string.
  const detection = detectInstructionLike(value);
  if (detection.kind === "ill_formed") return { status: "rejected" };
  if (detection.kind === "match") return { status: "withheld" };
  if (UNSAFE_CHARACTERS.test(value)) return { status: "withheld" };

  // Collision with this request's id or the marker prefix, in the serialized representation of the value.
  const serialized = JSON.stringify(value).toLowerCase();
  if (serialized.includes(id) || serialized.includes(MARKER_PREFIX)) return { status: "withheld" };
  return { value };
}

function statusLists(status: ReadonlyMap<PubChemGeminiStatusField, Status>): PubChemGeminiFieldStatus {
  const pick = (wanted: Status) =>
    PUBCHEM_GEMINI_CONTEXT_FIELDS.filter((k): k is PubChemGeminiStatusField => k !== "cid" && status.get(k) === wanted);
  return { missing: pick("missing"), rejected: pick("rejected"), withheld: pick("withheld") };
}

/** The complete framed turn for the current included set. Fixed key order; `_fieldStatus` last. Values untouched. */
function assemble(cid: number, included: Included, status: ReadonlyMap<PubChemGeminiStatusField, Status>, id: string): { turn: string; fieldStatus: PubChemGeminiFieldStatus } {
  const payload: Record<string, unknown> = { cid };
  for (const key of PUBCHEM_GEMINI_CONTEXT_FIELDS) {
    if (key !== "cid" && included.has(key)) payload[key] = included.get(key);
  }
  const fieldStatus = statusLists(status);
  payload._fieldStatus = fieldStatus;
  return { turn: `${startMarker(id)}${JSON.stringify(payload)}${endMarker(id)}`, fieldStatus };
}

/**
 * Final framing validation of a finished turn for a given request id. True only when: the id is exactly 32 lowercase hex
 * characters; the turn is the start marker, one compact JSON object and the end marker, with the same id and nothing else;
 * the payload contains neither the id nor the marker prefix (case-insensitive); the object has only the approved keys, in
 * the T2-C order, with `_fieldStatus` last and holding exactly `missing`, `rejected` and `withheld`; every one of the 13
 * non-CID fields is either present or named in exactly one array; and the turn is within the cap.
 */
export function isValidPubChemGeminiFrame(turn: string, id: string): boolean {
  try {
    if (!REQUEST_ID.test(id) || turn.length > PUBCHEM_GEMINI_CONTEXT_MAX_CHARS) return false;
    const start = startMarker(id);
    const end = endMarker(id);
    if (turn.length <= start.length + end.length || !turn.startsWith(start) || !turn.endsWith(end)) return false;
    const payload = turn.slice(start.length, turn.length - end.length);
    const lower = payload.toLowerCase();
    if (lower.includes(id) || lower.includes(MARKER_PREFIX)) return false;

    const parsed: unknown = JSON.parse(payload);
    if (!isPlainObject(parsed) || JSON.stringify(parsed) !== payload) return false;

    const keys = Object.keys(parsed);
    if (keys[0] !== "cid" || keys[keys.length - 1] !== "_fieldStatus" || typeof parsed.cid !== "number") return false;
    const chemicalKeys = keys.slice(0, -1);
    let last = -1;
    for (const key of chemicalKeys) {
      const index = PUBCHEM_GEMINI_CONTEXT_FIELDS.indexOf(key as PubChemGeminiContextField);
      if (index <= last) return false;
      last = index;
    }

    const fieldStatus = parsed._fieldStatus;
    if (!isPlainObject(fieldStatus)) return false;
    if (Object.keys(fieldStatus).join(",") !== "missing,rejected,withheld") return false;
    const named = new Set<string>();
    for (const list of [fieldStatus.missing, fieldStatus.rejected, fieldStatus.withheld]) {
      if (!Array.isArray(list)) return false;
      let previous = 0;
      for (const name of list) {
        const index = PUBCHEM_GEMINI_CONTEXT_FIELDS.indexOf(name as PubChemGeminiContextField);
        if (typeof name !== "string" || index < 1 || index <= previous || named.has(name)) return false;
        previous = index;
        named.add(name);
      }
    }
    for (const key of PUBCHEM_GEMINI_CONTEXT_FIELDS) {
      if (key === "cid") continue;
      if (chemicalKeys.includes(key) === named.has(key)) return false; // present XOR named in exactly one array
    }
    return true;
  } catch {
    return false;
  }
}

function buildWithId(compound: PubChemCompoundInput, id: string): PubChemGeminiContextResult {
  if (!REQUEST_ID.test(id)) return failed();
  const cid = compound.cid;
  if (!Number.isSafeInteger(cid) || cid < 1 || cid > PUBCHEM_LIMITS.maxCid) return failed();

  const included: Included = new Map();
  const status = new Map<PubChemGeminiStatusField, Status>();
  for (const key of PUBCHEM_GEMINI_CONTEXT_FIELDS) {
    if (key === "cid") continue;
    const outcome = classifyField(compound, key, id);
    if ("status" in outcome) status.set(key, outcome.status);
    else included.set(key, outcome.value);
  }

  let built = assemble(cid, included, status, id);
  // Overflow: withhold the lowest-priority included field, rebuild (status growth counted), re-measure.
  while (built.turn.length > PUBCHEM_GEMINI_CONTEXT_MAX_CHARS) {
    const victim = [...PUBCHEM_GEMINI_CONTEXT_PRIORITY]
      .reverse()
      .find((key): key is PubChemGeminiStatusField => key !== "cid" && included.has(key));
    // Defensive only: the mandatory cid-only frame (markers, a 10-digit cid, `_fieldStatus` naming all 13 other fields) is well
    // under the cap, so the loop always ends before nothing is left to withhold (tested as an invariant).
    if (victim === undefined) return failed();
    included.delete(victim);
    status.set(victim, "withheld");
    built = assemble(cid, included, status, id);
  }

  if (!isValidPubChemGeminiFrame(built.turn, id)) return failed();
  return { ok: true, turn: built.turn, fieldStatus: built.fieldStatus };
}

function hexId(bytes: Uint8Array): string | null {
  if (bytes.length !== 16) return null;
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

/**
 * Builds the framed PubChem context turn for one request. A new 128-bit id is drawn from Node's CSPRNG (`randomBytes(16)`)
 * on every call; callers cannot supply one, and this module exposes no random-source seam (tests fix the id by mocking
 * `node:crypto`). Returns a fresh `{ ok: false }` object (and nothing else) on any failure.
 */
export function buildPubChemGeminiContext(compound: PubChemCompoundInput): PubChemGeminiContextResult {
  try {
    const id = hexId(randomBytes(16));
    return id === null ? failed() : buildWithId(compound, id);
  } catch {
    return failed();
  }
}
