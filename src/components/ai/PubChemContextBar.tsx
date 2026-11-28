"use client";

import { useId, useState } from "react";
import Link from "next/link";
import { FlaskConical, Plus, X } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import { useTheme } from "@/context/ThemeContext";
import { formatSelectedLabel, parseCidInput } from "@/lib/ai/chat-pubchem";
import { PUBCHEM_CHAT_UI, type PubChemChatUi } from "@/lib/i18n/pubchem-chat-ui";
import { cn } from "@/lib/utils";

interface PubChemContextBarProps {
  /** The selected compound's CID, or null when no compound is attached. */
  cid: number | null;
  /** True when the last answer used PubChem context with at least one field left out of it. */
  notice: boolean;
  onSelect: (cid: number) => void;
  onClear: () => void;
  disabled?: boolean;
}

/**
 * Attaches one PubChem compound to the chat (Phase 3, entry point B). Only a CID is ever chosen here; the selection is explicit
 * client state shown as a chip outside the transcript, and "Remove context" clears it so the next request is ordinary.
 * Labels come from the locale dictionary with English fallbacks; nothing here shows PubChem data.
 */
export function PubChemContextBar({ cid, notice, onSelect, onClear, disabled = false }: PubChemContextBarProps) {
  const { t } = useLanguage();
  const { ui, isWhiteLab } = useTheme();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [invalid, setInvalid] = useState(false);
  const inputId = useId();
  const label = (key: keyof PubChemChatUi) => t[key] ?? PUBCHEM_CHAT_UI.en[key];

  const buttonClass = cn(
    "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs transition-colors disabled:opacity-50",
    isWhiteLab ? "border-slate-300 text-slate-700 hover:bg-slate-100" : "border-white/10 text-gray-300 hover:bg-white/5",
  );

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const parsed = parseCidInput(text);
    if (parsed === null) {
      setInvalid(true);
      return;
    }
    onSelect(parsed);
    setText("");
    setInvalid(false);
    setOpen(false);
  }

  return (
    <div className="flex flex-col gap-1.5 px-3 pb-2" data-testid="pubchem-context-bar">
      {cid !== null ? (
        <div
          className={cn(
            "flex items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-xs",
            isWhiteLab ? "border-indigo-200 bg-indigo-50 text-indigo-900" : "border-indigo-400/20 bg-indigo-500/10 text-indigo-100",
          )}
          data-testid="pubchem-context-chip"
        >
          <span className="flex min-w-0 items-center gap-1.5">
            <FlaskConical className="h-3.5 w-3.5 flex-shrink-0" aria-hidden />
            <span className="truncate">{formatSelectedLabel(label("pubchem_ctx_selected"), cid)}</span>
          </span>
          <button type="button" onClick={onClear} disabled={disabled} className={buttonClass}>
            <X className="h-3 w-3" aria-hidden />
            {label("pubchem_ctx_remove")}
          </button>
        </div>
      ) : (
        <>
          <div>
            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              aria-expanded={open}
              disabled={disabled}
              className={buttonClass}
            >
              <Plus className="h-3 w-3" aria-hidden />
              {label("pubchem_ctx_add")}
            </button>
          </div>
          {open && (
            <form onSubmit={submit} className="flex flex-wrap items-center gap-2" noValidate>
              <label htmlFor={inputId} className={cn("text-xs", ui.typography.muted)}>
                {label("pubchem_ctx_cid_label")}
              </label>
              <input
                id={inputId}
                value={text}
                onChange={(e) => {
                  setText(e.target.value);
                  setInvalid(false);
                }}
                inputMode="numeric"
                autoComplete="off"
                aria-invalid={invalid}
                className={cn(
                  "w-28 rounded-lg border px-2 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500/30",
                  isWhiteLab ? "border-slate-300 bg-white text-neutral-900" : "border-white/10 bg-black/40 text-white",
                )}
              />
              <button type="submit" className={buttonClass}>
                {label("pubchem_ctx_confirm")}
              </button>
              <Link href="/compounds" className="text-xs text-indigo-500 underline-offset-2 hover:underline">
                {label("pubchem_ctx_find")}
              </Link>
              {invalid && (
                <span role="alert" className="w-full text-xs text-red-500">
                  {label("pubchem_ctx_invalid")}
                </span>
              )}
            </form>
          )}
        </>
      )}
      {notice && (
        <p role="status" className={cn("text-xs", ui.typography.muted)} data-testid="pubchem-context-notice">
          {label("pubchem_ctx_notice")}
        </p>
      )}
    </div>
  );
}
