/**
 * PubChem PUG REST response fixtures for the data-layer tests. The tests never call PubChem.
 *
 * Two kinds of fixture live here, kept apart on purpose:
 *
 *  1. LIVE_* and NAME_SEARCH_SINGLE / ASPIRIN_PROPERTIES: captured from the official API on 2026-11-27 (four requests,
 *     see the Phase 1 live-verification report). Values are PubChem's own, unchanged; the synonym sample is the first
 *     25 of the 737 returned. They are the only evidence of the real JSON shapes: IdentifierList.CID[],
 *     PropertyTable.Properties[] (MolecularWeight a string "180.16", XLogP/TPSA numbers, counts integers),
 *     InformationList.Information[] {CID: number, Synonym: string[]}, Content-Type "application/json" (no charset),
 *     and the X-Throttling-Control header.
 *  2. Everything else (SPARSE_PROPERTIES, the multi-match and many-synonym lists, the FAULT_* bodies, the HTML 503):
 *     synthetic. Their shapes follow the XML schema (https://pubchem.ncbi.nlm.nih.gov/pug_rest/pug_rest.xsd) and the
 *     status-code table (https://pubchem.ncbi.nlm.nih.gov/docs/pug-rest). The JSON Fault shape has NOT been seen live.
 */

/** Live: POST /rest/pug/compound/name/cids/JSON, body name=aspirin → 200. */
export const NAME_SEARCH_SINGLE = { IdentifierList: { CID: [2244] } };

/**
 * Live: GET /rest/pug/compound/cid/2147483647/property/Title/JSON → HTTP 200 (not 404): PubChem answers an unknown CID
 * with a row that holds only the CID.
 */
export const LIVE_UNKNOWN_CID_PROPERTIES = { PropertyTable: { Properties: [{ CID: 2147483647 }] } };

/** Live: first 25 of the 737 synonyms of CID 2244 (none empty, duplicated or over 300 characters in the full list). */
export const LIVE_ASPIRIN_SYNONYMS_SAMPLE = {
  InformationList: {
    Information: [
      {
        CID: 2244,
        Synonym: [
          "aspirin", "ACETYLSALICYLIC ACID", "50-78-2", "2-Acetoxybenzoic acid", "2-(Acetyloxy)benzoic acid", "Acylpyrin",
          "Acetophen", "O-Acetylsalicylic acid", "Acenterine", "o-Acetoxybenzoic acid", "Ecotrin", "Aceticyl",
          "Salicylic acid acetate", "Acetonyl", "Acetosalin", "Polopiryna", "Acetosalic acid", "Acetylsal", "Aspirdrops",
          "Pharmacin", "Premaspin", "Salcetogen", "Benaspir", "Empirin", "Endydol",
        ],
      },
    ],
  },
};

/** Live response headers (identical on all four requests apart from the percentages). */
export const LIVE_JSON_CONTENT_TYPE = "application/json";
export const LIVE_THROTTLE_HEADER = "Request Count status: Green (1%), Request Time status: Green (0%), Service status: Green (20%)";

/** "glucose" matches several CIDs (PUG REST tutorial: "a name may often refer to more than one record"). */
export const NAME_SEARCH_MULTIPLE = { IdentifierList: { CID: [5793, 107526, 79025, 64689] } };

export const NAME_SEARCH_MANY = { IdentifierList: { CID: Array.from({ length: 15 }, (_, i) => 1000 + i) } };

/** Live: GET /rest/pug/compound/cid/2244/property/<the 18 Phase 1 tags>/JSON → 200, verbatim (key order as returned). */
export const ASPIRIN_PROPERTIES = {
  PropertyTable: {
    Properties: [
      {
        CID: 2244,
        MolecularFormula: "C9H8O4",
        MolecularWeight: "180.16",
        SMILES: "CC(=O)OC1=CC=CC=C1C(=O)O",
        ConnectivitySMILES: "CC(=O)OC1=CC=CC=C1C(=O)O",
        InChI: "InChI=1S/C9H8O4/c1-6(10)13-8-5-3-2-4-7(8)9(11)12/h2-5H,1H3,(H,11,12)",
        InChIKey: "BSYNRYMUTXBXSQ-UHFFFAOYSA-N",
        IUPACName: "2-acetyloxybenzoic acid",
        XLogP: 1.2,
        ExactMass: "180.04225873",
        MonoisotopicMass: "180.04225873",
        TPSA: 63.6,
        Complexity: 212,
        Charge: 0,
        HBondDonorCount: 1,
        HBondAcceptorCount: 4,
        RotatableBondCount: 3,
        HeavyAtomCount: 13,
        Title: "Aspirin",
      },
    ],
  },
};

/** Every property is optional in the schema: this row has only a few. */
export const SPARSE_PROPERTIES = {
  PropertyTable: {
    Properties: [{ CID: 5793, MolecularFormula: "C6H12O6", MolecularWeight: "180.16", Title: "D-Glucose", IUPACName: "" }],
  },
};

export const ASPIRIN_SYNONYMS = {
  InformationList: {
    Information: [
      {
        CID: 2244,
        Synonym: ["aspirin", "ACETYLSALICYLIC ACID", "50-78-2", "2-Acetoxybenzoic acid", "aspirin", "  ", 42, "x".repeat(400)],
      },
    ],
  },
};

export const MANY_SYNONYMS = {
  InformationList: { Information: [{ CID: 2244, Synonym: Array.from({ length: 50 }, (_, i) => `synonym-${i}`) }] },
};

export const FAULT_NOT_FOUND = {
  Fault: { Code: "PUGREST.NotFound", Message: "No CID found", Details: ["No CID found that matches the given name"] },
};

export const FAULT_SERVER_BUSY = {
  Fault: { Code: "PUGREST.ServerBusy", Message: "Too many requests or server too busy" },
};

export const FAULT_BAD_REQUEST = {
  Fault: { Code: "PUGREST.BadRequest", Message: "Unable to parse the request" },
};

/** PubChem warns a 503 "may" come back as an HTML document (programmatic-access, dynamic-request-throttling). */
export const HTML_503_BODY = "<!DOCTYPE html><html><head><title>Service Unavailable</title></head><body>Try again later.</body></html>";

/** The documented example header (dynamic-request-throttling). */
export const THROTTLE_GREEN = "Request Count status: Green (0%), Request Time status: Green (0%), Service status: Green (20%)";
export const THROTTLE_RED = "Request Count status: Red (80%), Request Time status: Yellow (60%), Service status: Green (10%)";
export const THROTTLE_BLACK = "Request Count status: Black (100%), Request Time status: Red (90%), Service status: Red (70%)";

/** Minimal valid PNG (signature + IHDR + IEND), 1x1. */
export const TINY_PNG = Uint8Array.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52, 0x00, 0x00, 0x00,
  0x01, 0x00, 0x00, 0x00, 0x01, 0x08, 0x06, 0x00, 0x00, 0x00, 0x1f, 0x15, 0xc4, 0x89, 0x00, 0x00, 0x00, 0x00, 0x49,
  0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82,
]);
