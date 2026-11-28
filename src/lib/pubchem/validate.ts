import { PUBCHEM_LIMITS } from "./constants";

/**
 * Input validation for every user-supplied value that reaches a PubChem request. Nothing is sent unless it passed
 * these checks; the client builds URLs only from their outputs.
 */
export type ValidationResult<T> = { ok: true; value: T } | { ok: false; reason: string };

/** C0/C1 control characters and bidirectional overrides/isolates (can disguise what is displayed). */
const FORBIDDEN_NAME_CHARS = /[\p{Cc}‪-‮⁦-⁩]/u;
const CID_STRING = /^[1-9][0-9]{0,9}$/;

/**
 * A compound name as the user typed it. Normalised to NFC, runs of whitespace collapsed to one space, trimmed.
 * Characters such as `/`, `#`, `?`, `&` and `+` are allowed: names are sent in a form-encoded POST body, never in the
 * URL path.
 */
export function validateCompoundName(input: unknown): ValidationResult<string> {
  if (typeof input !== "string") return { ok: false, reason: "The compound name must be a string." };
  if (!input.isWellFormed()) return { ok: false, reason: "The compound name contains invalid Unicode." };
  if (FORBIDDEN_NAME_CHARS.test(input.replace(/[\t\n\r]/g, " "))) {
    return { ok: false, reason: "The compound name contains control characters." };
  }
  const name = input.normalize("NFC").replace(/\s+/gu, " ").trim();
  if (name.length === 0) return { ok: false, reason: "The compound name is empty." };
  if ([...name].length > PUBCHEM_LIMITS.maxNameLength) {
    return { ok: false, reason: `The compound name is longer than ${PUBCHEM_LIMITS.maxNameLength} characters.` };
  }
  return { ok: true, value: name };
}

/** A PubChem Compound ID: a positive xs:int, given as a number or a plain decimal string. */
export function validateCid(input: unknown): ValidationResult<number> {
  let cid: number;
  if (typeof input === "number") {
    cid = input;
  } else if (typeof input === "string" && CID_STRING.test(input)) {
    cid = Number(input);
  } else {
    return { ok: false, reason: "The CID must be a positive whole number." };
  }
  if (!Number.isSafeInteger(cid) || cid < 1 || cid > PUBCHEM_LIMITS.maxCid) {
    return { ok: false, reason: `The CID must be a whole number from 1 to ${PUBCHEM_LIMITS.maxCid}.` };
  }
  return { ok: true, value: cid };
}

/** 1 to PUBCHEM_LIMITS.maxCidsPerLookup CIDs; duplicates removed, order kept. */
export function validateCidList(input: unknown): ValidationResult<number[]> {
  if (!Array.isArray(input) || input.length === 0) return { ok: false, reason: "At least one CID is required." };
  const cids: number[] = [];
  for (const item of input) {
    const result = validateCid(item);
    if (!result.ok) return result;
    if (!cids.includes(result.value)) cids.push(result.value);
  }
  if (cids.length > PUBCHEM_LIMITS.maxCidsPerLookup) {
    return { ok: false, reason: `At most ${PUBCHEM_LIMITS.maxCidsPerLookup} CIDs can be looked up at once.` };
  }
  return { ok: true, value: cids };
}
