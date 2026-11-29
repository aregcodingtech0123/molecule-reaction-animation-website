import {
  PUBCHEM_LIMITS,
  PUBCHEM_PROPERTY_KINDS,
  pubchemRecordUrl,
  type PubChemPropertyTag,
} from "./constants";
import { PubChemError } from "./errors";
import type { CompoundPropertiesRecord, PubChemFault, PubChemPropertyValues } from "./types";

/**
 * Validation and normalisation of PubChem JSON. Shapes follow pug_rest.xsd; JSON output mirrors the XML element
 * names (IdentifierList.CID, PropertyTable.Properties, InformationList.Information[].Synonym, Fault).
 *
 * Rules: nothing is invented. A property that is absent is reported missing; one of the wrong type is reported
 * rejected and dropped — never converted (MolecularWeight arriving as a number is rejected, not stringified).
 */

type JsonObject = Record<string, unknown>;

function isObject(value: unknown): value is JsonObject {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function badResponse(message: string): PubChemError {
  return new PubChemError("UPSTREAM_BAD_RESPONSE", message, { httpStatus: 200 });
}

export function parseJsonBytes(bytes: Uint8Array): unknown {
  let text: string;
  try {
    text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    throw badResponse("PubChem response is not valid UTF-8.");
  }
  try {
    return JSON.parse(text) as unknown;
  } catch {
    throw badResponse("PubChem response is not valid JSON.");
  }
}

/** A JSON Fault body (`{"Fault": {"Code", "Message", "Details"?}}`), or null for anything else. */
export function parseFault(value: unknown): PubChemFault | null {
  if (!isObject(value) || !isObject(value.Fault)) return null;
  const { Code, Message, Details } = value.Fault;
  if (typeof Code !== "string" || !/^PUGREST\.[A-Za-z]{1,40}$/.test(Code)) return null;
  return {
    code: Code,
    message: typeof Message === "string" ? Message : "",
    details: Array.isArray(Details) ? Details.filter((d): d is string => typeof d === "string").slice(0, 10) : [],
  };
}

function isCid(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 1 && value <= PUBCHEM_LIMITS.maxCid;
}

/**
 * `IdentifierList.CID[]` → CIDs in PubChem's order, duplicates removed. A CID of 0 is skipped (defensive: some
 * lookups answer "no match" that way); any other non-CID value makes the whole answer invalid.
 */
export function normalizeIdentifierList(value: unknown): number[] {
  if (!isObject(value) || !isObject(value.IdentifierList) || !Array.isArray(value.IdentifierList.CID)) {
    throw badResponse("PubChem response has no IdentifierList.CID array.");
  }
  const cids: number[] = [];
  for (const item of value.IdentifierList.CID) {
    if (item === 0) continue;
    if (!isCid(item)) throw badResponse("PubChem IdentifierList contains a value that is not a CID.");
    if (!cids.includes(item)) cids.push(item);
  }
  return cids;
}

export function acceptValue(tag: PubChemPropertyTag, raw: unknown): { kind: "ok"; value: string | number } | { kind: "missing" } | { kind: "rejected" } {
  if (raw === undefined || raw === null) return { kind: "missing" };
  switch (PUBCHEM_PROPERTY_KINDS[tag]) {
    case "string":
      if (typeof raw !== "string") return { kind: "rejected" };
      if (raw.trim().length === 0) return { kind: "missing" };
      if (raw.length > PUBCHEM_LIMITS.maxPropertyStringLength) return { kind: "rejected" };
      return { kind: "ok", value: raw };
    case "number":
      return typeof raw === "number" && Number.isFinite(raw) ? { kind: "ok", value: raw } : { kind: "rejected" };
    case "integer":
      return typeof raw === "number" && Number.isSafeInteger(raw) ? { kind: "ok", value: raw } : { kind: "rejected" };
  }
}

function normalizePropertyRow(row: JsonObject, cid: number, requested: readonly PubChemPropertyTag[]): CompoundPropertiesRecord {
  const properties: Record<string, string | number> = {};
  const returnedProperties: PubChemPropertyTag[] = [];
  const missingProperties: PubChemPropertyTag[] = [];
  const rejectedProperties: PubChemPropertyTag[] = [];
  for (const tag of requested) {
    const result = acceptValue(tag, row[tag]);
    if (result.kind === "ok") {
      properties[tag] = result.value;
      returnedProperties.push(tag);
    } else if (result.kind === "missing") {
      missingProperties.push(tag);
    } else {
      rejectedProperties.push(tag);
    }
  }
  return {
    source: "pubchem",
    cid,
    recordUrl: pubchemRecordUrl(cid),
    properties: properties as PubChemPropertyValues,
    returnedProperties,
    missingProperties,
    rejectedProperties,
  };
}

/**
 * `PropertyTable.Properties[]` → one record per requested CID PubChem returned data for, in request order; the others
 * are listed in `notReturnedCids` (including CIDs PubChem answered with a CID-only row, see below). A row for a CID
 * that was not requested, or without a valid CID, makes the answer invalid.
 */
export function normalizePropertyTable(
  value: unknown,
  requestedCids: readonly number[],
  requestedProperties: readonly PubChemPropertyTag[],
): { records: CompoundPropertiesRecord[]; notReturnedCids: number[] } {
  if (!isObject(value) || !isObject(value.PropertyTable) || !Array.isArray(value.PropertyTable.Properties)) {
    throw badResponse("PubChem response has no PropertyTable.Properties array.");
  }
  const byCid = new Map<number, CompoundPropertiesRecord>();
  for (const row of value.PropertyTable.Properties) {
    if (!isObject(row) || !isCid(row.CID)) throw badResponse("PubChem property row has no valid CID.");
    if (!requestedCids.includes(row.CID)) throw badResponse("PubChem returned properties for a CID that was not requested.");
    if (byCid.has(row.CID)) continue;
    const record = normalizePropertyRow(row, row.CID, requestedProperties);
    // Live check (2026-11-27): for a CID PubChem has no record of, the property endpoint answers HTTP 200 with a row
    // holding only `CID` ({"PropertyTable":{"Properties":[{"CID":2147483647}]}}), not a 404 Fault. A row with no usable
    // and no wrongly-typed property is therefore "PubChem returned nothing for this CID", not a compound whose
    // properties are all missing. (A row whose values were all rejected for their type stays a record: that is
    // upstream data we could not use, and it is reported in rejectedProperties.)
    if (record.returnedProperties.length === 0 && record.rejectedProperties.length === 0) continue;
    byCid.set(row.CID, record);
  }
  const records: CompoundPropertiesRecord[] = [];
  const notReturnedCids: number[] = [];
  for (const cid of requestedCids) {
    const record = byCid.get(cid);
    if (record) records.push(record);
    else notReturnedCids.push(cid);
  }
  return { records, notReturnedCids };
}

/**
 * `InformationList.Information[]` → the synonyms of `cid`: strings only, trimmed, empty / over-long ones dropped,
 * exact duplicates removed, capped at `max`. PubChem's order is kept.
 */
export function normalizeSynonyms(
  value: unknown,
  cid: number,
  max: number = PUBCHEM_LIMITS.maxSynonyms,
): { synonyms: string[]; totalAvailable: number; truncated: boolean } {
  if (!isObject(value) || !isObject(value.InformationList) || !Array.isArray(value.InformationList.Information)) {
    throw badResponse("PubChem response has no InformationList.Information array.");
  }
  const entry = value.InformationList.Information.find((item) => isObject(item) && item.CID === cid);
  if (!isObject(entry)) throw badResponse("PubChem synonyms response has no entry for the requested CID.");
  const raw = entry.Synonym;
  if (raw !== undefined && !Array.isArray(raw)) throw badResponse("PubChem Synonym field is not an array.");

  const usable = new Set<string>();
  for (const item of raw ?? []) {
    if (typeof item !== "string") continue;
    const synonym = item.trim();
    if (synonym.length === 0 || synonym.length > PUBCHEM_LIMITS.maxSynonymLength) continue;
    usable.add(synonym);
  }
  const all = [...usable];
  return { synonyms: all.slice(0, max), totalAvailable: all.length, truncated: all.length > max };
}

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

export function hasPngSignature(bytes: Uint8Array): boolean {
  return bytes.length > PNG_SIGNATURE.length && PNG_SIGNATURE.every((b, i) => bytes[i] === b);
}
