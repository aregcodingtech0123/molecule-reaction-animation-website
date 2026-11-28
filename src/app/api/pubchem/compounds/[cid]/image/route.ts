import { createPubChemRouteHandlers } from "@/lib/pubchem/route-handlers";

/** GET /api/pubchem/compounds/<cid>/image — the 2D structure PNG, signed-in users only; free (no credits). */
const handlers = createPubChemRouteHandlers();

export const GET = handlers.image;
