import { externalCalls, jsonResponse, stubExternal } from "../../scripts/test/network-guard.mjs";
import { createPubChemClient, type PubChemClient } from "@/lib/pubchem/client";
import { createProcessLocalBudget, type PubChemRequestBudget } from "@/lib/pubchem/request-budget";
import { HTML_503_BODY, TINY_PNG } from "../fixtures/pubchem/responses";

/**
 * A stand-in for the PubChem PUG REST API, registered on the test network guard (the real API is never contacted).
 * It answers in the JSON shapes captured from the live API on 2026-11-27, including the live behaviours the data layer
 * relies on: an unknown CID gets HTTP 200 with a CID-only property row; synonyms and images of an unknown CID and an
 * unknown name get a 404 (the 404 Fault body shape is NOT live-verified, see tests/fixtures/pubchem/responses.ts).
 *
 * `queue(...)` forces the next request(s) to answer with a given Response, whatever they were, to test failures.
 */
export const PUBCHEM_HOST = "pubchem.ncbi.nlm.nih.gov";

type Row = Record<string, string | number>;

export interface FakePubChem {
  calls: { name: number; properties: number; synonyms: number; png: number };
  names: Map<string, number[]>;
  rows: Map<number, Row>;
  synonyms: Map<number, unknown[]>;
  images: Map<number, Uint8Array>;
  /** Answer the next request(s) with these responses, in order, regardless of what is asked. */
  queue(...responses: Response[]): void;
}

const fault = (code: string, message: string) => ({ Fault: { Code: code, Message: message, Details: [message] } });
const notFound = () => jsonResponse(fault("PUGREST.NotFound", "SECRET-UPSTREAM-DETAIL: no record"), 404);

export const html503 = () => new Response(HTML_503_BODY, { status: 503, headers: { "content-type": "text/html" } });
export const pngResponse = (bytes: Uint8Array = TINY_PNG) => new Response(bytes as BodyInit, { status: 200, headers: { "content-type": "image/png" } });

export function installFakePubChem(): FakePubChem {
  const fake: FakePubChem = {
    calls: { name: 0, properties: 0, synonyms: 0, png: 0 },
    names: new Map(),
    rows: new Map(),
    synonyms: new Map(),
    images: new Map(),
    queue(...responses) {
      forced.push(...responses);
    },
  };
  const forced: Response[] = [];

  stubExternal(PUBCHEM_HOST, async (url: URL, init: RequestInit) => {
    const path = decodeURIComponent(url.pathname);
    const kind = path.includes("/compound/name/") ? "name" : path.includes("/property/") ? "properties" : path.endsWith("/synonyms/JSON") ? "synonyms" : path.includes("/PNG") ? "png" : null;
    if (kind) fake.calls[kind]++;
    const next = forced.shift();
    if (next) return next;

    if (kind === "name") {
      const name = new URLSearchParams(String(init.body ?? "")).get("name") ?? "";
      const cids = fake.names.get(name);
      return cids ? jsonResponse({ IdentifierList: { CID: cids } }) : notFound();
    }
    const cidList = /\/compound\/cid\/([0-9,]+)\//.exec(path)?.[1]?.split(",").map(Number) ?? [];
    if (kind === "properties") {
      return jsonResponse({ PropertyTable: { Properties: cidList.map((cid) => ({ CID: cid, ...(fake.rows.get(cid) ?? {}) })) } });
    }
    if (kind === "synonyms") {
      const list = fake.synonyms.get(cidList[0]!);
      return list ? jsonResponse({ InformationList: { Information: [{ CID: cidList[0], Synonym: list }] } }) : notFound();
    }
    if (kind === "png") {
      const bytes = fake.images.get(cidList[0]!);
      return bytes ? pngResponse(bytes) : notFound();
    }
    return new Response("unexpected", { status: 500 });
  });
  return fake;
}

/** A Phase 1 client wired to the fake, with a budget generous enough not to interfere and no real retry delays. */
export function makeTestClient(budget: PubChemRequestBudget = createProcessLocalBudget({ ratePerSecond: 10_000, burst: 10_000 }), now?: () => Date): PubChemClient {
  return createPubChemClient({ budget, sleep: async () => undefined, random: () => 0, ...(now && { now }) });
}

/** Every request that reached the (stubbed) network went to PubChem's PUG REST prefix and nowhere else. */
export function onlyPubChemWasContacted(): boolean {
  return externalCalls.every((c) => c.url.startsWith(`https://${PUBCHEM_HOST}/rest/pug/`));
}
