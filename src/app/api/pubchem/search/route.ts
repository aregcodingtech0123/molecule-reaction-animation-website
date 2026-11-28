import { createPubChemRouteHandlers } from "@/lib/pubchem/route-handlers";

/** GET /api/pubchem/search?q=<name> — signed-in users only; free (no credits). Contract: src/lib/pubchem/api-types.ts. */
const handlers = createPubChemRouteHandlers();

export const GET = handlers.search;
