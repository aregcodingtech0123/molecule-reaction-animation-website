"use client";

import { useState } from "react";
import Link from "next/link";
import { ExternalLink, Loader2, Sparkles } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import { useTheme } from "@/context/ThemeContext";
import type { CompoundDetailResponse, PublicProvenance } from "@/lib/pubchem/api-types";
import { compoundImageUrl } from "@/lib/pubchem/browser-api";
import type { PubChemPropertyTag } from "@/lib/pubchem/constants";
import { pubchemRecordUrl } from "@/lib/pubchem/constants";
import { PUBCHEM_CHAT_UI } from "@/lib/i18n/pubchem-chat-ui";
import { cn } from "@/lib/utils";

/**
 * One compound as PubChem returned it. Everything in the property tables is a PubChem value shown as received; a property
 * PubChem did not return is labelled as such, never filled in. Nothing on this card is AI-generated.
 */
interface Row {
  tag: PubChemPropertyTag;
  label: string;
  unit?: string;
  mono?: boolean;
}

const IDENTIFIER_ROWS: Row[] = [
  { tag: "IUPACName", label: "IUPAC name" },
  { tag: "MolecularFormula", label: "Molecular formula" },
  { tag: "SMILES", label: "SMILES", mono: true },
  { tag: "ConnectivitySMILES", label: "Connectivity SMILES", mono: true },
  { tag: "InChI", label: "InChI", mono: true },
  { tag: "InChIKey", label: "InChIKey", mono: true },
];

const PROPERTY_ROWS: Row[] = [
  { tag: "MolecularWeight", label: "Molecular weight", unit: "g/mol" },
  { tag: "ExactMass", label: "Exact mass" },
  { tag: "MonoisotopicMass", label: "Monoisotopic mass" },
  { tag: "XLogP", label: "XLogP" },
  { tag: "TPSA", label: "Topological polar surface area", unit: "Å²" },
  { tag: "Charge", label: "Charge" },
  { tag: "HBondDonorCount", label: "Hydrogen-bond donors" },
  { tag: "HBondAcceptorCount", label: "Hydrogen-bond acceptors" },
  { tag: "RotatableBondCount", label: "Rotatable bonds" },
  { tag: "HeavyAtomCount", label: "Heavy atoms" },
  { tag: "Complexity", label: "Complexity" },
];

function when(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleString();
}

function ProvenanceLine({ label, p }: { label: string; p: PublicProvenance }) {
  return (
    <li>
      {label} retrieved {when(p.retrievedAt)}
      {p.cached ? " (served from our cache; this is the original retrieval time)" : ""}
    </li>
  );
}

export function CompoundDetail({ detail }: { detail: CompoundDetailResponse }) {
  const { ui, isWhiteLab } = useTheme();
  const { t } = useLanguage();
  const [imageFailed, setImageFailed] = useState(false);
  const title = detail.properties.Title;
  const heading = title ?? `Compound ${detail.cid}`;
  const card = cn("rounded-2xl border p-4 sm:p-5", ui.borders.subtle, isWhiteLab ? "bg-white" : "bg-white/5");

  const renderRows = (rows: Row[]) => (
    <dl className="grid grid-cols-1 gap-x-6 gap-y-2.5 text-sm sm:grid-cols-[max-content_minmax(0,1fr)]">
      {rows.map((row) => {
        const value = detail.properties[row.tag];
        const rejected = detail.rejectedProperties.includes(row.tag);
        return (
          <div key={row.tag} className="contents">
            <dt className={cn("font-medium", ui.typography.muted)}>{row.label}</dt>
            <dd className={cn("min-w-0", ui.typography.body)}>
              {value !== undefined ? (
                <span className={cn(row.mono && "break-all font-mono text-xs leading-relaxed")}>
                  {String(value)}
                  {row.unit ? ` ${row.unit}` : ""}
                </span>
              ) : (
                <span className={cn("italic", ui.typography.muted)}>
                  {rejected ? "PubChem sent a value in an unexpected format (not shown)" : "Not provided by PubChem"}
                </span>
              )}
            </dd>
          </div>
        );
      })}
    </dl>
  );

  return (
    <article className="space-y-4" aria-label={`Compound ${heading}`}>
      <header className={card}>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
          <div className="mx-auto flex h-[200px] w-[200px] shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-white sm:mx-0">
            {imageFailed ? (
              <p className="px-4 text-center text-xs text-neutral-600">2D structure image not available from PubChem.</p>
            ) : (
              // A same-origin, signed-in-only PNG served by our own route (not a PubChem URL), so next/image's
              // optimiser has nothing to add.
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={compoundImageUrl(detail.cid)}
                alt={`2D structure of ${heading}`}
                width={200}
                height={200}
                className="h-full w-full object-contain"
                onError={() => setImageFailed(true)}
              />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <h2 className={cn("break-words text-2xl font-semibold", ui.typography.title)}>{heading}</h2>
            <p className={cn("mt-1 text-sm", ui.typography.muted)}>
              PubChem CID {detail.cid}
              {detail.properties.MolecularFormula ? ` · ${detail.properties.MolecularFormula}` : ""}
            </p>
            <a
              href={pubchemRecordUrl(detail.cid)}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-flex items-center gap-1.5 text-sm text-indigo-500 underline-offset-2 hover:underline"
            >
              View on PubChem <ExternalLink className="h-3.5 w-3.5" aria-hidden />
            </a>
            {/* Entry point A (Phase 3): the same explicit, removable chat selection as the chat's own "Add compound context"; only
                the CID travels, and the AI Lab reads it from the URL. */}
            <Link
              href={`/ai-lab?pubchemCid=${detail.cid}`}
              className="ml-4 mt-3 inline-flex items-center gap-1.5 text-sm text-indigo-500 underline-offset-2 hover:underline"
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden /> {t.pubchem_ctx_ask_ai ?? PUBCHEM_CHAT_UI.en.pubchem_ctx_ask_ai}
            </Link>
          </div>
        </div>
      </header>

      <section className={card} aria-labelledby="compound-identifiers">
        <h3 id="compound-identifiers" className={cn("mb-3 text-sm font-semibold", ui.typography.title)}>
          Identifiers
        </h3>
        {renderRows(IDENTIFIER_ROWS)}
      </section>

      <section className={card} aria-labelledby="compound-properties">
        <h3 id="compound-properties" className={cn("mb-3 text-sm font-semibold", ui.typography.title)}>
          Computed properties
        </h3>
        {renderRows(PROPERTY_ROWS)}
      </section>

      <section className={card} aria-labelledby="compound-synonyms">
        <h3 id="compound-synonyms" className={cn("mb-3 text-sm font-semibold", ui.typography.title)}>
          Synonyms
        </h3>
        {detail.synonyms.status === "ok" ? (
          detail.synonyms.items.length > 0 ? (
            <>
              <ul className="flex flex-wrap gap-1.5">
                {detail.synonyms.items.map((s) => (
                  <li key={s} className={cn("rounded-full border px-2.5 py-1 text-xs", ui.panel.badge)}>
                    {s}
                  </li>
                ))}
              </ul>
              {detail.synonyms.truncated && (
                <p className={cn("mt-2 text-xs", ui.typography.muted)}>
                  Showing {detail.synonyms.items.length} of {detail.synonyms.totalAvailable} synonyms.
                </p>
              )}
            </>
          ) : (
            <p className={cn("text-sm italic", ui.typography.muted)}>PubChem lists no synonyms for this compound.</p>
          )
        ) : (
          <p className={cn("text-sm italic", ui.typography.muted)}>Synonyms could not be loaded just now.</p>
        )}
      </section>

      <footer className={cn("rounded-2xl border p-4 text-xs leading-relaxed", ui.borders.subtle, ui.typography.muted)}>
        <p className={cn("font-medium", ui.typography.body)}>Source: PubChem (NCBI), CID {detail.cid}</p>
        <p className="mt-1">
          Every value above was retrieved from PubChem, the public chemical database of the U.S. National Center for
          Biotechnology Information. None of it is generated by AI, and a value PubChem did not return is shown as
          missing rather than guessed. PubChem&apos;s computed properties are not a substitute for laboratory data.
        </p>
        <ul className="mt-2 list-disc space-y-0.5 pl-5">
          <ProvenanceLine label="Properties" p={detail.provenance.properties} />
          {detail.provenance.synonyms && <ProvenanceLine label="Synonyms" p={detail.provenance.synonyms} />}
        </ul>
      </footer>
    </article>
  );
}

export function CompoundDetailSkeleton() {
  const { ui } = useTheme();
  return (
    <div role="status" aria-live="polite" className={cn("flex items-center gap-2 rounded-2xl border p-6 text-sm", ui.borders.subtle, ui.typography.muted)}>
      <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> Loading compound from PubChem…
    </div>
  );
}
