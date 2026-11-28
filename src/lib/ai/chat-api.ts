import type { ChatErrorBody, ChatMessage, ChatRequestBody, ChatResponseBody } from "./chat-types";
import { safeJson } from "@/lib/api/safe-json";
import {
  insufficientCreditsFromBody,
  isInsufficientCreditsResponse,
} from "@/lib/billing/credit-errors";
import { extractSmilesFromMessage, stripSmilesTags } from "./smiles";
import { fetchMoleculeFromSMILES } from "@/lib/molecules/sdf-parser";
import type { MoleculeData } from "@/lib/molecules/types";

/**
 * `pubchemCid`, when given, is the ONLY PubChem data the client sends (a JSON number): the server retrieves and verifies the
 * compound itself. Without it the request body is exactly `{ messages }`, as before.
 */
export async function postChatMessages(
  messages: Pick<ChatMessage, "role" | "content">[],
  pubchemCid?: number | null,
): Promise<ChatResponseBody> {
  const body: ChatRequestBody =
    typeof pubchemCid === "number" ? { messages, pubchemContext: { cid: pubchemCid } } : { messages };
  const res = await fetch("/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify(body),
  });

  const data: unknown = await safeJson<unknown>(res);

  if (!res.ok) {
    if (isInsufficientCreditsResponse(res.status, data)) {
      throw insufficientCreditsFromBody(data);
    }

    const errMsg =
      data && typeof data === "object" && "error" in data && typeof (data as ChatErrorBody).error === "string"
        ? (data as ChatErrorBody).error
        : "Request failed.";
    throw new Error(errMsg);
  }

  return data as ChatResponseBody;
}

export interface ProcessedChatReply {
  displayMessage: string;
  smiles: string | null;
  molecule: MoleculeData | null;
}

/** Parse assistant reply, fetch 3D structure from SMILES when present. */
export async function processAssistantReply(rawMessage: string): Promise<ProcessedChatReply> {
  const smiles = extractSmilesFromMessage(rawMessage);
  const displayMessage = stripSmilesTags(rawMessage);

  if (!smiles) {
    return { displayMessage, smiles: null, molecule: null };
  }

  const molecule = await fetchMoleculeFromSMILES(smiles);
  return { displayMessage, smiles, molecule };
}
