/**
 * PubChem Phase 1: response validation and normalisation (pure, no network). Nothing missing is invented and
 * nothing of the wrong type is coerced.
 */
import { describe, expect, it } from "vitest";
import { PUBCHEM_PROPERTY_TAGS } from "@/lib/pubchem/constants";
import { PubChemError } from "@/lib/pubchem/errors";
import {
  hasPngSignature,
  normalizeIdentifierList,
  normalizePropertyTable,
  normalizeSynonyms,
  parseFault,
  parseJsonBytes,
} from "@/lib/pubchem/normalize";
import {
  ASPIRIN_PROPERTIES,
  ASPIRIN_SYNONYMS,
  FAULT_NOT_FOUND,
  LIVE_ASPIRIN_SYNONYMS_SAMPLE,
  LIVE_UNKNOWN_CID_PROPERTIES,
  MANY_SYNONYMS,
  NAME_SEARCH_MULTIPLE,
  NAME_SEARCH_SINGLE,
  SPARSE_PROPERTIES,
  TINY_PNG,
} from "../../fixtures/pubchem/responses";

const TAGS = [...PUBCHEM_PROPERTY_TAGS];

function expectBadResponse(fn: () => unknown) {
  try {
    fn();
  } catch (err) {
    expect(err).toBeInstanceOf(PubChemError);
    expect((err as PubChemError).code).toBe("UPSTREAM_BAD_RESPONSE");
    return;
  }
  throw new Error("expected UPSTREAM_BAD_RESPONSE");
}

describe("property tags", () => {
  it("are the documented current names, without the obsolete SMILES tags", () => {
    expect(TAGS).toEqual([
      "Title", "IUPACName", "MolecularFormula", "MolecularWeight", "SMILES", "ConnectivitySMILES", "InChI", "InChIKey",
      "XLogP", "ExactMass", "MonoisotopicMass", "TPSA", "Charge", "HBondDonorCount", "HBondAcceptorCount",
      "RotatableBondCount", "HeavyAtomCount", "Complexity",
    ]);
    expect(TAGS).not.toContain("CanonicalSMILES");
    expect(TAGS).not.toContain("IsomericSMILES");
  });
});

describe("parseJsonBytes", () => {
  it("parses JSON and rejects malformed JSON or invalid UTF-8", () => {
    expect(parseJsonBytes(new TextEncoder().encode('{"a":1}'))).toEqual({ a: 1 });
    expectBadResponse(() => parseJsonBytes(new TextEncoder().encode('{"IdentifierList": {"CID": [2244')));
    expectBadResponse(() => parseJsonBytes(Uint8Array.from([0xff, 0xfe, 0x7b])));
  });
});

describe("parseFault", () => {
  it("reads a documented Fault body", () => {
    expect(parseFault(FAULT_NOT_FOUND)).toEqual({
      code: "PUGREST.NotFound",
      message: "No CID found",
      details: ["No CID found that matches the given name"],
    });
  });

  it("ignores anything that is not a PUGREST Fault", () => {
    expect(parseFault(null)).toBeNull();
    expect(parseFault({ Fault: { Code: 404 } })).toBeNull();
    expect(parseFault({ Fault: { Code: "<script>" } })).toBeNull();
    expect(parseFault({ IdentifierList: { CID: [1] } })).toBeNull();
  });
});

describe("normalizeIdentifierList", () => {
  it("keeps every CID in order", () => {
    expect(normalizeIdentifierList(NAME_SEARCH_MULTIPLE)).toEqual([5793, 107526, 79025, 64689]);
  });

  it("dedupes and skips 0, but rejects non-CID values", () => {
    expect(normalizeIdentifierList({ IdentifierList: { CID: [0, 2244, 2244] } })).toEqual([2244]);
    expectBadResponse(() => normalizeIdentifierList({ IdentifierList: { CID: ["2244"] } }));
    expectBadResponse(() => normalizeIdentifierList({ IdentifierList: { CID: [-5] } }));
    expectBadResponse(() => normalizeIdentifierList({ IdentifierList: {} }));
    expectBadResponse(() => normalizeIdentifierList([2244]));
  });
});

describe("normalizePropertyTable", () => {
  it("normalises a full row and keeps MolecularWeight a string", () => {
    const { records, notReturnedCids } = normalizePropertyTable(ASPIRIN_PROPERTIES, [2244], TAGS);
    expect(notReturnedCids).toEqual([]);
    const [aspirin] = records;
    expect(aspirin!.source).toBe("pubchem");
    expect(aspirin!.recordUrl).toBe("https://pubchem.ncbi.nlm.nih.gov/compound/2244");
    expect(aspirin!.properties.MolecularWeight).toBe("180.16");
    expect(typeof aspirin!.properties.MolecularWeight).toBe("string");
    expect(aspirin!.properties.ExactMass).toBe("180.04225873");
    expect(aspirin!.properties.XLogP).toBe(1.2);
    expect(aspirin!.properties.HeavyAtomCount).toBe(13);
    expect(aspirin!.returnedProperties).toEqual(TAGS);
    expect(aspirin!.missingProperties).toEqual([]);
    expect(aspirin!.rejectedProperties).toEqual([]);
  });

  it("reports missing optional properties instead of filling them (empty strings count as missing)", () => {
    const [glucose] = normalizePropertyTable(SPARSE_PROPERTIES, [5793], TAGS).records;
    expect(glucose!.properties).toEqual({ MolecularFormula: "C6H12O6", MolecularWeight: "180.16", Title: "D-Glucose" });
    expect(glucose!.returnedProperties).toEqual(["Title", "MolecularFormula", "MolecularWeight"]);
    expect(glucose!.missingProperties).toContain("IUPACName");
    expect(glucose!.missingProperties).toContain("SMILES");
    expect(glucose!.missingProperties).toHaveLength(TAGS.length - 3);
    expect("SMILES" in glucose!.properties).toBe(false);
  });

  it("rejects values of the wrong type instead of coercing them", () => {
    const table = {
      PropertyTable: {
        Properties: [{ CID: 2244, MolecularWeight: 180.16, XLogP: "1.2", HeavyAtomCount: 13.5, Charge: 0, InChI: "x".repeat(10_001) }],
      },
    };
    const [record] = normalizePropertyTable(table, [2244], TAGS).records;
    expect(record!.properties).toEqual({ Charge: 0 });
    expect(record!.rejectedProperties).toEqual(["MolecularWeight", "InChI", "XLogP", "HeavyAtomCount"]);
  });

  it("lists requested CIDs PubChem did not return, keeping request order", () => {
    const { records, notReturnedCids } = normalizePropertyTable(ASPIRIN_PROPERTIES, [5793, 2244], TAGS);
    expect(records.map((r) => r.cid)).toEqual([2244]);
    expect(notReturnedCids).toEqual([5793]);
  });

  it("treats a CID-only row (what PubChem answers for an unknown CID, observed live) as not returned", () => {
    const { records, notReturnedCids } = normalizePropertyTable(LIVE_UNKNOWN_CID_PROPERTIES, [2147483647], TAGS);
    expect(records).toEqual([]);
    expect(notReturnedCids).toEqual([2147483647]);
  });

  it("keeps a row whose values were all of the wrong type as a record, with them listed as rejected", () => {
    const table = { PropertyTable: { Properties: [{ CID: 2244, MolecularWeight: 180.16, XLogP: "1.2" }] } };
    const { records, notReturnedCids } = normalizePropertyTable(table, [2244], TAGS);
    expect(notReturnedCids).toEqual([]);
    expect(records[0]!.returnedProperties).toEqual([]);
    expect(records[0]!.rejectedProperties).toEqual(["MolecularWeight", "XLogP"]);
  });

  it("normalises the live CID 2244 row: all 18 properties, with PubChem's own types", () => {
    const [aspirin] = normalizePropertyTable(ASPIRIN_PROPERTIES, [2244], TAGS).records;
    expect(aspirin!.returnedProperties).toHaveLength(18);
    expect(aspirin!.missingProperties).toEqual([]);
    expect(aspirin!.rejectedProperties).toEqual([]);
    expect(aspirin!.properties).toMatchObject({
      MolecularWeight: "180.16",
      ExactMass: "180.04225873",
      XLogP: 1.2,
      TPSA: 63.6,
      Complexity: 212,
      Charge: 0,
      HeavyAtomCount: 13,
    });
    expect(aspirin!.properties).not.toHaveProperty("CID");
  });

  it("rejects malformed tables and rows for CIDs that were not requested", () => {
    expectBadResponse(() => normalizePropertyTable({ PropertyTable: {} }, [2244], TAGS));
    expectBadResponse(() => normalizePropertyTable({ PropertyTable: { Properties: [{ MolecularWeight: "1" }] } }, [2244], TAGS));
    expectBadResponse(() => normalizePropertyTable({ PropertyTable: { Properties: [{ CID: 999 }] } }, [2244], TAGS));
  });
});

describe("normalizeSynonyms", () => {
  it("trims, drops non-strings, empty and over-long entries, and dedupes", () => {
    expect(normalizeSynonyms(ASPIRIN_SYNONYMS, 2244)).toEqual({
      synonyms: ["aspirin", "ACETYLSALICYLIC ACID", "50-78-2", "2-Acetoxybenzoic acid"],
      totalAvailable: 4,
      truncated: false,
    });
  });

  it("handles the live synonym answer: number CID, string array, PubChem's order kept", () => {
    const result = normalizeSynonyms(LIVE_ASPIRIN_SYNONYMS_SAMPLE, 2244);
    expect(result.synonyms.slice(0, 4)).toEqual(["aspirin", "ACETYLSALICYLIC ACID", "50-78-2", "2-Acetoxybenzoic acid"]);
    expect(result).toMatchObject({ totalAvailable: 25, truncated: true });
  });

  it("the live name-search answer is a plain IdentifierList.CID array", () => {
    expect(normalizeIdentifierList(NAME_SEARCH_SINGLE)).toEqual([2244]);
  });

  it("caps the list at 20 and reports the total", () => {
    const result = normalizeSynonyms(MANY_SYNONYMS, 2244);
    expect(result.synonyms).toHaveLength(20);
    expect(result.synonyms[0]).toBe("synonym-0");
    expect(result.totalAvailable).toBe(50);
    expect(result.truncated).toBe(true);
  });

  it("returns an empty list when the entry has no Synonym field, and rejects a wrong shape", () => {
    expect(normalizeSynonyms({ InformationList: { Information: [{ CID: 2244 }] } }, 2244).synonyms).toEqual([]);
    expectBadResponse(() => normalizeSynonyms({ InformationList: { Information: [{ CID: 1 }] } }, 2244));
    expectBadResponse(() => normalizeSynonyms({ InformationList: { Information: [{ CID: 2244, Synonym: "aspirin" }] } }, 2244));
    expectBadResponse(() => normalizeSynonyms({}, 2244));
  });
});

describe("hasPngSignature", () => {
  it("recognises PNG bytes only", () => {
    expect(hasPngSignature(TINY_PNG)).toBe(true);
    expect(hasPngSignature(new TextEncoder().encode("<html>"))).toBe(false);
    expect(hasPngSignature(new Uint8Array())).toBe(false);
  });
});
