/**
 * Fixed values for the PubChem data layer (PubChem integration, Phase 1).
 *
 * Source of every name and limit here: PubChem's own documentation, read on 2026-11-27 —
 *  - PUG REST specification  https://pubchem.ncbi.nlm.nih.gov/docs/pug-rest  (property table, status codes)
 *  - Programmatic access     https://pubchem.ncbi.nlm.nih.gov/docs/programmatic-access  ("not make more than 5
 *    requests per second"; 30 s server time limit per request)
 *  - Dynamic throttling      https://pubchem.ncbi.nlm.nih.gov/docs/dynamic-request-throttling  (X-Throttling-Control)
 *  - XML schema              https://pubchem.ncbi.nlm.nih.gov/pug_rest/pug_rest.xsd  (value types; every property optional)
 */

/** The only origin this module ever contacts. Never derived from input. */
export const PUBCHEM_ORIGIN = "https://pubchem.ncbi.nlm.nih.gov";

/** Common prefix of every PUG REST request. */
export const PUG_REST_PREFIX = "/rest/pug";

/**
 * The compound properties requested for the MVP, spelled exactly as in the current PUG REST property table.
 * `SMILES` (with stereochemistry and isotopes) and `ConnectivitySMILES` (connectivity only) are the current names;
 * the older `CanonicalSMILES` / `IsomericSMILES` are not in the documented table and must not be requested.
 */
export const PUBCHEM_PROPERTY_TAGS = [
  "Title",
  "IUPACName",
  "MolecularFormula",
  "MolecularWeight",
  "SMILES",
  "ConnectivitySMILES",
  "InChI",
  "InChIKey",
  "XLogP",
  "ExactMass",
  "MonoisotopicMass",
  "TPSA",
  "Charge",
  "HBondDonorCount",
  "HBondAcceptorCount",
  "RotatableBondCount",
  "HeavyAtomCount",
  "Complexity",
] as const;

export type PubChemPropertyTag = (typeof PUBCHEM_PROPERTY_TAGS)[number];

/**
 * The JSON value type of each property, from pug_rest.xsd: xs:string → "string", xs:double → "number",
 * xs:int → "integer". MolecularWeight, ExactMass and MonoisotopicMass are strings in the schema and stay strings:
 * they are never parsed or reformatted.
 */
export const PUBCHEM_PROPERTY_KINDS = {
  Title: "string",
  IUPACName: "string",
  MolecularFormula: "string",
  MolecularWeight: "string",
  SMILES: "string",
  ConnectivitySMILES: "string",
  InChI: "string",
  InChIKey: "string",
  XLogP: "number",
  ExactMass: "string",
  MonoisotopicMass: "string",
  TPSA: "number",
  Charge: "integer",
  HBondDonorCount: "integer",
  HBondAcceptorCount: "integer",
  RotatableBondCount: "integer",
  HeavyAtomCount: "integer",
  Complexity: "integer",
} as const satisfies Record<PubChemPropertyTag, "string" | "number" | "integer">;

export const PUBCHEM_LIMITS = {
  /** Our deadline per HTTP attempt (well under PubChem's own 30 s limit). */
  requestDeadlineMs: 8_000,
  /** One retry at most, and only for 503 / 504 answers. */
  maxAttempts: 2,
  retryBaseDelayMs: 500,
  retryJitterMs: 500,
  /** Response-size caps. */
  maxJsonBytes: 1024 * 1024,
  maxPngBytes: 512 * 1024,
  maxErrorBodyBytes: 64 * 1024,
  /** Input caps. */
  maxNameLength: 200,
  maxCidsPerLookup: 10,
  /** xs:int upper bound (CID is xs:int in pug_rest.xsd). */
  maxCid: 2_147_483_647,
  /** Output caps. */
  maxSearchResults: 10,
  maxSynonyms: 20,
  maxSynonymLength: 300,
  maxPropertyStringLength: 10_000,
  /** Shared budget: below PubChem's documented maximum of 5 requests per second. */
  requestsPerSecond: 4,
  /** How long this process stops sending after PubChem reports a Black (blocked / overloaded) status. */
  throttlePauseMs: 10_000,
} as const;

/** Fixed endpoint templates (recorded in provenance; the real paths are built from validated values only). */
export const PUBCHEM_ENDPOINTS = {
  nameToCids: `${PUG_REST_PREFIX}/compound/name/cids/JSON`,
  cidProperties: `${PUG_REST_PREFIX}/compound/cid/{cid}/property/{properties}/JSON`,
  cidSynonyms: `${PUG_REST_PREFIX}/compound/cid/{cid}/synonyms/JSON`,
  cidPng: `${PUG_REST_PREFIX}/compound/cid/{cid}/PNG?image_size=large`,
} as const;

/** The public compound page PubChem's citation guidelines give for a record. */
export function pubchemRecordUrl(cid: number): string {
  return `${PUBCHEM_ORIGIN}/compound/${cid}`;
}
