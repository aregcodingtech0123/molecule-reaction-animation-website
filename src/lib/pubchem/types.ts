import type { PubChemPropertyTag } from "./constants";

/**
 * Normalised PubChem records. These types are deliberately separate from `MoleculeData`
 * (src/lib/molecules/types.ts): a PubChem record is source data with provenance, not a catalog molecule, and
 * nothing here is ever filled from AI output. Values are only produced by the normalisers in ./normalize.ts
 * from a PubChem response.
 */

/** JSON value type of each requested property (pug_rest.xsd). */
export interface PubChemPropertyValueTypes {
  Title: string;
  IUPACName: string;
  MolecularFormula: string;
  /** A string in PubChem's schema (e.g. "180.16"); kept exactly as returned. */
  MolecularWeight: string;
  SMILES: string;
  ConnectivitySMILES: string;
  InChI: string;
  InChIKey: string;
  XLogP: number;
  ExactMass: string;
  MonoisotopicMass: string;
  TPSA: number;
  Charge: number;
  HBondDonorCount: number;
  HBondAcceptorCount: number;
  RotatableBondCount: number;
  HeavyAtomCount: number;
  Complexity: number;
}

/** Only the properties PubChem actually returned; a missing key means "not returned", never a default. */
export type PubChemPropertyValues = Partial<PubChemPropertyValueTypes>;

export type ThrottleLevel = "Green" | "Yellow" | "Red" | "Black";

export interface ThrottleIndicator {
  level: ThrottleLevel;
  percent: number;
}

/** Parsed `X-Throttling-Control` header (docs: dynamic-request-throttling). Absent indicators stay undefined. */
export interface ThrottleStatus {
  requestCount?: ThrottleIndicator;
  requestTime?: ThrottleIndicator;
  service?: ThrottleIndicator;
}

export type PubChemOperation = "name-to-cids" | "cid-properties" | "cid-synonyms" | "cid-png";

/** Where a value came from and when. Returned with every result. */
export interface PubChemProvenance {
  source: "PubChem";
  publisher: "National Center for Biotechnology Information (NCBI)";
  operation: PubChemOperation;
  method: "GET" | "POST";
  /** Fixed endpoint template (see PUBCHEM_ENDPOINTS). */
  endpoint: string;
  /** The exact URL requested (for POST the input is in the form body, not the URL). */
  requestUrl: string;
  /** Public compound pages of the records involved (PubChem citation guidelines). */
  recordUrls: string[];
  /** ISO 8601 time the PubChem response was received. */
  retrievedAt: string;
  /** Throttling status PubChem reported with this response, if any. */
  throttle: ThrottleStatus | null;
}

export interface CompoundPropertiesRecord {
  readonly source: "pubchem";
  cid: number;
  recordUrl: string;
  properties: PubChemPropertyValues;
  /** Requested and returned with a value of the documented type. */
  returnedProperties: PubChemPropertyTag[];
  /** Requested but absent (or empty) in PubChem's answer. */
  missingProperties: PubChemPropertyTag[];
  /** Present but not of the documented type (or over the length cap): dropped, never coerced. */
  rejectedProperties: PubChemPropertyTag[];
}

export interface CompoundPropertiesResult {
  requestedCids: number[];
  requestedProperties: PubChemPropertyTag[];
  /** In the order the CIDs were requested. */
  records: CompoundPropertiesRecord[];
  /** Requested CIDs PubChem's property table did not include. */
  notReturnedCids: number[];
  provenance: PubChemProvenance;
}

export interface NameSearchResult {
  /** The validated, normalised name actually sent. */
  query: string;
  /** At most PUBCHEM_LIMITS.maxSearchResults CIDs, in PubChem's order. */
  cids: number[];
  totalMatches: number;
  truncated: boolean;
  /** More than one CID matched: the caller must let the user choose, never pick silently. */
  ambiguous: boolean;
  provenance: PubChemProvenance;
}

export interface SynonymsResult {
  cid: number;
  synonyms: string[];
  /** Usable synonyms PubChem returned before the cap. */
  totalAvailable: number;
  truncated: boolean;
  provenance: PubChemProvenance;
}

export interface CompoundImageResult {
  cid: number;
  contentType: "image/png";
  bytes: Uint8Array;
  provenance: PubChemProvenance;
}

/** Raw PubChem Fault (pug_rest.xsd: Code, Message, Details*). */
export interface PubChemFault {
  code: string;
  message: string;
  details: string[];
}
