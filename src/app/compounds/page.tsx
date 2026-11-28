import { CompoundExplorer } from "@/components/compounds/CompoundExplorer";

/**
 * PubChem compound search (Phase 2). Signed-in users only: the page shows a sign-in prompt to everyone else, and the
 * three /api/pubchem routes it calls each enforce the session themselves (the page is not trusted to).
 */
export default function CompoundsPage() {
  return <CompoundExplorer />;
}
