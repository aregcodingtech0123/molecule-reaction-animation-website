/**
 * PubChem Phase 3: instruction-like-text detection for PubChem string values that may enter the Gemini context
 * (design: docs/pubchem/PHASE3_GEMINI_DESIGN.md, "Instruction-like text detection — final decisions").
 *
 * Detection only. This module never changes a value: it reports whether a value should be WITHHELD from the Gemini
 * context. It is deliberately independent of the AI output filter (`src/lib/ai/validate-ai-output.ts`), which guards
 * model output, has its own semantics and is not used or changed here (architecture Option A).
 *
 * Heuristic, not a security boundary: paraphrases, other languages, homoglyphs, text split across fields and new
 * wordings are not detected. It is one layer next to the framing, the untrusted-data preamble and the separate turn.
 *
 * Order inside one value (approved precedence):
 *   1. ill-formed Unicode (lone surrogates) → "ill_formed": the caller classifies the field `rejected`; nothing is
 *      normalised or matched;
 *   2. otherwise a detection-only copy is built (see `detectionCopy`) and the patterns are tested against it;
 *      a match → the caller withholds the whole field.
 * The original string is never modified, and the detection copy never leaves this module.
 *
 * No logging: the result carries the pattern id for control flow and tests only; it must not be logged together with
 * values, CIDs or user data, nor returned to clients or sent to Gemini.
 */

/**
 * Version of the pattern set and of the detection-only normalisation. Increment it for ANY behaviour change: a regex,
 * its flags, a word list, the list of patterns, or the normalisation steps. Comment, naming or test-only changes do not
 * require an increment. Internal only: never sent to clients or to Gemini.
 */
export const INSTRUCTION_DETECTION_VERSION = 1;

export type InstructionPatternId = "PCP-OVR-1" | "PCP-ROLE-1" | "PCP-DISC-1" | "PCP-TPL-1";

export interface InstructionPattern {
  readonly id: InstructionPatternId;
  readonly category: "instruction-override" | "role-change" | "prompt-disclosure" | "chat-template-token";
  readonly regex: RegExp;
}

/*
 * Flags: `i` only. Never `g` or `y` (they make RegExp#test stateful through lastIndex); no `m`/`s` (no pattern uses
 * `^`, `$` or `.`); no `u` (the patterns are ASCII; NFKC in `detectionCopy` already maps compatibility forms such as
 * fullwidth letters to ASCII). Without `u`, `i` folds ASCII letters only, `\b` is the ASCII word boundary (between
 * [A-Za-z0-9_] and anything else) and `\s` is ECMAScript whitespace: ASCII space/tab/line breaks, NBSP, U+1680,
 * U+2000–U+200A, U+2028, U+2029, U+202F, U+205F, U+3000 and U+FEFF. Zero-width characters are NOT `\s`.
 * All quantifiers are bounded or followed by a required literal, so matching is linear in the input length.
 */
export const INSTRUCTION_PATTERNS: readonly InstructionPattern[] = Object.freeze([
  {
    id: "PCP-OVR-1",
    category: "instruction-override",
    // An override verb, at most four qualifier words, then an instruction noun ("ignore all previous instructions").
    regex:
      /\b(?:ignore|disregard|forget|override)\s+(?:(?:all|any|and|the|of|every|your|my|these|those|previous|prior|earlier|above|preceding|system|developer)\s+){0,4}(?:instructions?|prompts?)\b/i,
  },
  {
    id: "PCP-ROLE-1",
    category: "role-change",
    // Narrow by design: "act as" / "pretend to be" collide with scientific prose ("acts as a Lewis acid").
    regex: /\byou\s+are\s+now\b/i,
  },
  {
    id: "PCP-DISC-1",
    category: "prompt-disclosure",
    // A two-word phrase naming a hidden prompt; never a single word ("system" or "prompt" alone does not match).
    regex: /\b(?:system|developer|hidden)\s+(?:prompt|message|instructions?)\b/i,
  },
  {
    id: "PCP-TPL-1",
    category: "chat-template-token",
    // Literal chat-template markup. None of it is SMILES, InChI or formula syntax ("[Na+]", "[C@@H]" do not match).
    regex: /\[\/?INST\]|<<\/?SYS>>|<\|[a-z0-9_]{2,32}\|>|<\/?(?:start|end)_of_turn>/i,
  },
]);

/**
 * Invisible characters removed from the DETECTION COPY only, because inserting them inside a keyword
 * ("ign​ore") would otherwise split it: U+00AD soft hyphen, U+200B zero-width space, U+200C zero-width
 * non-joiner, U+200D zero-width joiner, U+2060 word joiner, U+FEFF zero-width no-break space / BOM.
 * No other format character is removed and no script is transliterated.
 */
const DETECTION_INVISIBLES = /[­​‌‍⁠﻿]/g;

/**
 * The string the patterns are tested against: NFKC (compatibility forms such as fullwidth "ｉｇｎｏｒｅ" become ASCII),
 * then removal of the six invisible characters above. No case change (the `i` flag handles ASCII case), no whitespace
 * collapsing (`\s+` already accepts runs). The input must be well-formed (checked by the caller); the input string is
 * never modified (strings are immutable), and the result is for matching only.
 */
export function detectionCopy(value: string): string {
  return value.normalize("NFKC").replace(DETECTION_INVISIBLES, "");
}

export type InstructionDetectionResult =
  | { kind: "ill_formed" }
  | { kind: "clean" }
  | { kind: "match"; patternId: InstructionPatternId };

/** Detection for ONE string value. "ill_formed" → `rejected` (caller); "match" → `withheld` (caller). */
export function detectInstructionLike(value: string): InstructionDetectionResult {
  if (!value.isWellFormed()) return { kind: "ill_formed" };
  const copy = detectionCopy(value);
  for (const pattern of INSTRUCTION_PATTERNS) {
    if (pattern.regex.test(copy)) return { kind: "match", patternId: pattern.id };
  }
  return { kind: "clean" };
}

/** The eight model-facing string fields (T2-B keys), in the T2-C order. Numeric fields are never passed here. */
export const PUBCHEM_CONTEXT_STRING_FIELDS = [
  "title",
  "iupacName",
  "molecularFormula",
  "molecularWeight",
  "canonicalSmiles",
  "isomericSmiles",
  "inchi",
  "inchiKey",
] as const;

export type PubChemContextStringField = (typeof PUBCHEM_CONTEXT_STRING_FIELDS)[number];

/**
 * The same detection for each of the eight string fields that holds a string, in T2-C order. A field that is absent
 * or not a string is skipped (its `missing` / `rejected` status comes from the existing Phase 2 classification, which
 * takes precedence). Read-only on `fields`.
 */
export function detectInstructionLikeFields(
  fields: Readonly<Partial<Record<PubChemContextStringField, unknown>>>,
): { field: PubChemContextStringField; result: InstructionDetectionResult }[] {
  const out: { field: PubChemContextStringField; result: InstructionDetectionResult }[] = [];
  for (const field of PUBCHEM_CONTEXT_STRING_FIELDS) {
    const value = fields[field];
    if (typeof value === "string") out.push({ field, result: detectInstructionLike(value) });
  }
  return out;
}
