export type ChatRole = "user" | "assistant";

export interface ChatMessage {
  id: string;
  role: ChatRole;
  content: string;
}

/**
 * Optional PubChem compound selection (Phase 3). The client sends ONLY a CID, as a JSON number; the server retrieves, verifies
 * and frames every property itself. Absent = an ordinary chat request.
 */
export interface ChatPubChemSelector {
  cid: number;
}

export interface ChatRequestBody {
  messages: Pick<ChatMessage, "role" | "content">[];
  pubchemContext?: ChatPubChemSelector;
}

/**
 * Present on a response only when useful PubChem context was sent to the model. The three arrays are always present; entries
 * are fixed camelCase field names (never raw values or PubChem property names). Describes the context used, not what the
 * model did with it.
 */
export interface ChatPubChemContextMetadata {
  cid: number;
  retrievedAt: string;
  cached: boolean;
  fieldStatus: {
    missing: string[];
    rejected: string[];
    withheld: string[];
  };
}

export interface ChatResponseBody {
  message: string;
  pubchemContext?: ChatPubChemContextMetadata;
}

export interface ChatErrorBody {
  error: string;
}
