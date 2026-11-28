"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { ChatMessage } from "@/lib/ai/chat-types";
import { postChatMessages, processAssistantReply } from "@/lib/ai/chat-api";
import { pubchemChatErrorText, pubchemContextHasOmissions, removePubChemCidFromLocation } from "@/lib/ai/chat-pubchem";
import {
  creditShortfallMessage,
  INSUFFICIENT_CREDITS_CODE,
  INSUFFICIENT_CREDITS_MESSAGE,
  isInsufficientCreditsError,
} from "@/lib/billing/credit-errors";
import type { MoleculeData } from "@/lib/molecules/types";
import { useAuth } from "@/context/AuthContext";
import { useLanguage } from "@/context/LanguageContext";
import { toast } from "@/lib/toast";

export const WELCOME_MESSAGE_ID = "welcome";
export const AUTH_GATE_LOGIN_MESSAGE = "Sign in to generate 3D structures.";
export const AUTH_GATE_CREDITS_MESSAGE =
  "Insufficient credits. Please top up your balance.";
export const AUTH_GATE_VERIFY_MESSAGE =
  "Verify your email to unlock AI features and starter credits. Check your inbox for the link.";

export const DEFAULT_WELCOME_MESSAGE: ChatMessage = {
  id: WELCOME_MESSAGE_ID,
  role: "assistant",
  content:
    "Hi! I'm your MoleculeStudio Lab Assistant. Ask me about molecules, chemical properties, biological effects, reactions, or material science — in any language you prefer.",
};

function createMessageId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export interface UseAiChatOptions {
  welcomeMessage?: ChatMessage;
  /** Called when Gemini returns a SMILES block and 3D coords are resolved */
  onMoleculeGenerated?: (molecule: MoleculeData, smiles: string) => void;
  /** Auto-scroll when messages change */
  autoScroll?: boolean;
}

export function useAiChat(options: UseAiChatOptions = {}) {
  const {
    welcomeMessage = DEFAULT_WELCOME_MESSAGE,
    onMoleculeGenerated,
    autoScroll = true,
  } = options;

  const [messages, setMessages] = useState<ChatMessage[]>([welcomeMessage]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Optional PubChem compound selected for this chat: only its CID is ever sent. Never part of the visible transcript.
  const [pubchemCid, setPubchemCid] = useState<number | null>(null);
  // True when the last response said some PubChem fields were not included in the AI context.
  const [pubchemNotice, setPubchemNotice] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const { isAuthenticated, credits, user, openAuthModal, openBillingModal, fetchBalance } = useAuth();
  const { t } = useLanguage();

  const scrollToBottom = useCallback(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, []);

  useEffect(() => {
    if (autoScroll) scrollToBottom();
  }, [messages, loading, autoScroll, scrollToBottom]);

  const resetChat = useCallback(() => {
    setMessages([welcomeMessage]);
    setInput("");
    setError(null);
    setLoading(false);
    setPubchemCid(null);
    setPubchemNotice(false);
  }, [welcomeMessage]);

  const selectPubChemCid = useCallback((cid: number) => {
    setPubchemCid(cid);
    setPubchemNotice(false);
  }, []);

  /** Clears the selection: the next request is an ordinary one with no PubChem context. */
  const clearPubChemContext = useCallback(() => {
    setPubchemCid(null);
    setPubchemNotice(false);
    // A `?pubchemCid=` left in the address bar would re-select the removed compound on reload or when this page is revisited.
    removePubChemCidFromLocation();
  }, []);

  const sendMessage = useCallback(async () => {
    const text = input.trim();
    if (!text || loading) return;

    const userMessage: ChatMessage = { id: createMessageId(), role: "user", content: text };

    if (!isAuthenticated) {
      setMessages((prev) => [
        ...prev,
        userMessage,
        {
          id: createMessageId(),
          role: "assistant",
          content: t.ai_gate_login ?? AUTH_GATE_LOGIN_MESSAGE,
        },
      ]);
      setInput("");
      toast.info(t.ai_gate_login ?? AUTH_GATE_LOGIN_MESSAGE);
      openAuthModal("login");
      return;
    }

    if (user && !user.isVerified) {
      setMessages((prev) => [
        ...prev,
        userMessage,
        {
          id: createMessageId(),
          role: "assistant",
          content: t.ai_gate_verify ?? AUTH_GATE_VERIFY_MESSAGE,
        },
      ]);
      setInput("");
      toast.info(t.ai_gate_verify ?? AUTH_GATE_VERIFY_MESSAGE);
      return;
    }

    if (credits !== null && credits <= 0) {
      setMessages((prev) => [
        ...prev,
        userMessage,
        {
          id: createMessageId(),
          role: "assistant",
          content: t.ai_gate_credits ?? AUTH_GATE_CREDITS_MESSAGE,
        },
      ]);
      setInput("");
      toast.error(t.ai_gate_credits ?? AUTH_GATE_CREDITS_MESSAGE);
      openBillingModal(INSUFFICIENT_CREDITS_MESSAGE);
      return;
    }

    const historyForApi = [...messages, userMessage]
      .filter((m) => m.id !== WELCOME_MESSAGE_ID)
      .map((m) => ({ role: m.role, content: m.content }));

    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setError(null);
    setPubchemNotice(false);
    setLoading(true);

    try {
      const reply = await postChatMessages(historyForApi, pubchemCid);
      setPubchemNotice(pubchemContextHasOmissions(reply.pubchemContext));
      const { displayMessage, smiles, molecule } = await processAssistantReply(reply.message);

      if (molecule && smiles && onMoleculeGenerated) {
        onMoleculeGenerated(molecule, smiles);
        toast.success(t.toast_molecule_ready ?? "3D structure loaded in the viewer.");
      }

      const assistantMessage: ChatMessage = {
        id: createMessageId(),
        role: "assistant",
        content: displayMessage,
      };
      setMessages((prev) => [...prev, assistantMessage]);

      // Every chat turn is metered, so the balance is stale regardless of
      // whether the reply happened to contain a structure.
      await fetchBalance();
    } catch (e) {
      // Out of credits: the server told us exactly what the operation needed,
      // so surface that rather than a generic failure, and put the top-up path
      // directly in front of the user.
      if (isInsufficientCreditsError(e)) {
        const shortfall = creditShortfallMessage(e);
        setMessages((prev) => [
          ...prev,
          { id: createMessageId(), role: "assistant", content: shortfall },
        ]);
        setError(INSUFFICIENT_CREDITS_CODE);
        toast.error(shortfall);
        openBillingModal(shortfall);
        void fetchBalance();
        return;
      }

      const errMsg =
        e instanceof Error ? e.message : (t.toast_request_failed ?? "Request could not be completed.");
      if (errMsg === "EMAIL_NOT_VERIFIED") {
        setMessages((prev) => [
          ...prev,
          {
            id: createMessageId(),
            role: "assistant",
            content: t.ai_gate_verify ?? AUTH_GATE_VERIFY_MESSAGE,
          },
        ]);
      } else if (errMsg === "INSUFFICIENT_CREDITS" || errMsg.toLowerCase().includes("insufficient")) {
        setMessages((prev) => [
          ...prev,
          {
            id: createMessageId(),
            role: "assistant",
            content: t.ai_gate_credits ?? AUTH_GATE_CREDITS_MESSAGE,
          },
        ]);
        openBillingModal(INSUFFICIENT_CREDITS_MESSAGE);
      }
      const pubchemText = pubchemChatErrorText(errMsg, t);
      setError(pubchemText ?? errMsg);
      toast.error(
        pubchemText ??
          (errMsg === "EMAIL_NOT_VERIFIED"
          ? (t.ai_gate_verify ?? AUTH_GATE_VERIFY_MESSAGE)
          : errMsg === "INSUFFICIENT_CREDITS"
            ? (t.ai_gate_credits ?? AUTH_GATE_CREDITS_MESSAGE)
            : errMsg === "UNAUTHORIZED"
              ? (t.toast_session_expired ?? "Your session has expired. Please sign in again.")
              : errMsg),
      );
    } finally {
      setLoading(false);
    }
  }, [
    input,
    loading,
    messages,
    onMoleculeGenerated,
    isAuthenticated,
    user,
    credits,
    openAuthModal,
    openBillingModal,
    fetchBalance,
    pubchemCid,
    t,
  ]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        void sendMessage();
      }
    },
    [sendMessage],
  );

  return {
    messages,
    input,
    setInput,
    loading,
    error,
    sendMessage,
    resetChat,
    scrollRef,
    inputRef,
    handleKeyDown,
    setError,
    pubchemCid,
    pubchemNotice,
    selectPubChemCid,
    clearPubChemContext,
  };
}

export type UseAiChatReturn = ReturnType<typeof useAiChat>;
