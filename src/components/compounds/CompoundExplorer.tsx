"use client";

import { useCallback, useRef, useState, type FormEvent } from "react";
import { FlaskConical, Loader2, Search } from "lucide-react";
import { CompoundDetail, CompoundDetailSkeleton } from "@/components/compounds/CompoundDetail";
import { StudioContextPills } from "@/components/layout/StudioContextPills";
import { useAuth } from "@/context/AuthContext";
import { useLanguage } from "@/context/LanguageContext";
import { useTheme } from "@/context/ThemeContext";
import type { CompoundDetailResponse, SearchResponse } from "@/lib/pubchem/api-types";
import { fetchCompound, PubChemApiError, searchCompounds } from "@/lib/pubchem/browser-api";
import { cn } from "@/lib/utils";

type SearchState =
  | { kind: "idle" }
  | { kind: "loading"; query: string }
  | { kind: "done"; data: SearchResponse }
  | { kind: "empty"; query: string }
  | { kind: "error"; error: PubChemApiError };

type DetailState =
  | { kind: "idle" }
  | { kind: "loading"; cid: number }
  | { kind: "done"; data: CompoundDetailResponse }
  | { kind: "error"; cid: number; error: PubChemApiError };

function describeError(error: PubChemApiError): string {
  switch (error.code) {
    case "RATE_LIMITED":
      return `Too many requests. Please wait ${error.retryAfter ?? 60} seconds and try again.`;
    case "UPSTREAM_BUSY":
      return `PubChem is busy right now. Please try again${error.retryAfter ? ` in about ${error.retryAfter} seconds` : " in a moment"}.`;
    case "UPSTREAM_TIMEOUT":
      return "PubChem did not answer in time. Please try again.";
    case "COMPOUND_NOT_FOUND":
      return "PubChem has no record for this compound.";
    case "NETWORK_ERROR":
      return "Could not reach the server. Check your connection and try again.";
    default:
      return error.message || "The lookup could not be completed.";
  }
}

function asApiError(err: unknown): PubChemApiError {
  return err instanceof PubChemApiError ? err : new PubChemApiError("UPSTREAM_ERROR", "The lookup could not be completed.", 0);
}

const isAbort = (err: unknown) => err instanceof DOMException && err.name === "AbortError";

export function CompoundExplorer() {
  const { t } = useLanguage();
  const { ui, isWhiteLab } = useTheme();
  const { isAuthenticated, isHydrated, openAuthModal } = useAuth();
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState<SearchState>({ kind: "idle" });
  const [detail, setDetail] = useState<DetailState>({ kind: "idle" });
  const searchAbort = useRef<AbortController | null>(null);
  const detailAbort = useRef<AbortController | null>(null);
  const detailRef = useRef<HTMLDivElement>(null);

  const requireSignIn = useCallback(() => openAuthModal("login"), [openAuthModal]);

  const loadDetail = useCallback(
    async (cid: number) => {
      detailAbort.current?.abort();
      const controller = new AbortController();
      detailAbort.current = controller;
      setDetail({ kind: "loading", cid });
      detailRef.current?.scrollIntoView?.({ behavior: "smooth", block: "start" });
      try {
        const data = await fetchCompound(cid, controller.signal);
        if (!controller.signal.aborted) setDetail({ kind: "done", data });
      } catch (err) {
        if (isAbort(err) || controller.signal.aborted) return;
        const error = asApiError(err);
        if (error.code === "UNAUTHORIZED") requireSignIn();
        setDetail({ kind: "error", cid, error });
      }
    },
    [requireSignIn],
  );

  const runSearch = useCallback(
    async (event: FormEvent) => {
      event.preventDefault();
      const name = query.trim();
      if (!name) return;
      searchAbort.current?.abort();
      detailAbort.current?.abort();
      const controller = new AbortController();
      searchAbort.current = controller;
      setDetail({ kind: "idle" });
      setSearch({ kind: "loading", query: name });
      try {
        const data = await searchCompounds(name, controller.signal);
        if (controller.signal.aborted) return;
        setSearch({ kind: "done", data });
        // One match: open it. Several: the user chooses (nothing is picked silently).
        if (data.results.length === 1 && !data.ambiguous) void loadDetail(data.results[0]!.cid);
      } catch (err) {
        if (isAbort(err) || controller.signal.aborted) return;
        const error = asApiError(err);
        if (error.code === "NO_RESULTS") setSearch({ kind: "empty", query: name });
        else {
          if (error.code === "UNAUTHORIZED") requireSignIn();
          setSearch({ kind: "error", error });
        }
      }
    },
    [query, loadDetail, requireSignIn],
  );

  const panel = cn("rounded-2xl border p-4", ui.borders.subtle, isWhiteLab ? "bg-white" : "bg-white/5");
  const searching = search.kind === "loading";

  return (
    <main className="mx-auto min-h-screen w-full max-w-[1400px] px-4 pb-16 pt-24 md:px-6">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className={cn("mb-3 inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs", ui.panel.badge)}>
            <FlaskConical className={cn("h-3.5 w-3.5", ui.typography.iconAccent)} aria-hidden />
            {t.compounds_badge ?? "PubChem compound search"}
          </div>
          <h1 className={cn("home-section-title text-3xl md:text-4xl", ui.typography.title)}>
            {t.compounds_title ?? "Find a compound"}
          </h1>
          <p className={cn("mt-2 max-w-2xl text-sm md:text-base", ui.typography.subtitle)}>
            {t.compounds_subtitle ??
              "Look up a chemical by name and see its identifiers, computed properties and 2D structure, retrieved from PubChem. Lookups are free and do not use credits."}
          </p>
        </div>
        <StudioContextPills className="justify-end" />
      </div>

      {!isHydrated ? (
        <div role="status" className={cn("flex items-center gap-2 text-sm", ui.typography.muted)}>
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> Loading…
        </div>
      ) : !isAuthenticated ? (
        <div className={cn(panel, "max-w-xl text-center")}>
          <h2 className={cn("text-lg font-semibold", ui.typography.title)}>Sign in to search compounds</h2>
          <p className={cn("mt-2 text-sm", ui.typography.muted)}>
            Compound search is available to signed-in users. It is free and does not use credits.
          </p>
          <button
            type="button"
            onClick={requireSignIn}
            className="mt-4 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-indigo-500"
          >
            Sign in
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,24rem)_minmax(0,1fr)]">
          <section aria-label="Search" className="space-y-4">
            <form role="search" onSubmit={runSearch} className={cn(panel, "space-y-3")}>
              <label htmlFor="compound-query" className={cn("block text-sm font-medium", ui.typography.title)}>
                Compound name
              </label>
              <div className="flex gap-2">
                <input
                  id="compound-query"
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  maxLength={200}
                  autoComplete="off"
                  spellCheck={false}
                  placeholder="e.g. aspirin, caffeine, glucose"
                  className={cn(
                    "min-w-0 flex-1 rounded-xl border px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500/40",
                    isWhiteLab ? "border-slate-300 bg-white text-neutral-900 placeholder:text-neutral-500" : "border-white/10 bg-black/40 text-white placeholder:text-gray-500",
                  )}
                />
                <button
                  type="submit"
                  disabled={searching || !query.trim()}
                  className="flex shrink-0 items-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-2 text-sm font-medium text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {searching ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Search className="h-4 w-4" aria-hidden />}
                  Search
                </button>
              </div>
              <p className={cn("text-xs", ui.typography.muted)}>
                Searches PubChem by the compound&apos;s full name. Free; no credits are used.
              </p>
            </form>

            <div aria-live="polite" className="space-y-3">
              {search.kind === "loading" && (
                <p role="status" className={cn("flex items-center gap-2 text-sm", ui.typography.muted)}>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> Searching PubChem for “{search.query}”…
                </p>
              )}
              {search.kind === "empty" && (
                <div className={cn(panel, "text-sm")}>
                  <p className={ui.typography.title}>No compound found for “{search.query}”.</p>
                  <p className={cn("mt-1", ui.typography.muted)}>
                    PubChem matches the full name of a compound. Check the spelling or try another name or synonym.
                  </p>
                </div>
              )}
              {search.kind === "error" && (
                <div role="alert" className="rounded-2xl border border-red-500/40 bg-red-500/10 p-4 text-sm text-red-500">
                  {describeError(search.error)}
                </div>
              )}
              {search.kind === "done" && (
                <div className={panel}>
                  <p className={cn("text-sm font-medium", ui.typography.title)}>
                    {search.data.ambiguous
                      ? `${search.data.totalMatches} compounds match “${search.data.query}”. Choose one:`
                      : `1 compound matches “${search.data.query}”`}
                  </p>
                  {search.data.truncated && (
                    <p className={cn("mt-1 text-xs", ui.typography.muted)}>Showing the first {search.data.results.length} matches.</p>
                  )}
                  {search.data.omittedWithoutData > 0 && (
                    <p className={cn("mt-1 text-xs", ui.typography.muted)}>
                      {search.data.omittedWithoutData} further match{search.data.omittedWithoutData === 1 ? "" : "es"} had no data in PubChem and{" "}
                      {search.data.omittedWithoutData === 1 ? "is" : "are"} not listed.
                    </p>
                  )}
                  <ul className="mt-3 space-y-2">
                    {search.data.results.map((r) => {
                      const selected = (detail.kind === "done" && detail.data.cid === r.cid) || (detail.kind !== "idle" && detail.kind !== "done" && detail.cid === r.cid);
                      return (
                        <li key={r.cid}>
                          <button
                            type="button"
                            onClick={() => void loadDetail(r.cid)}
                            aria-pressed={selected}
                            className={cn(
                              "w-full rounded-xl border p-3 text-left transition",
                              selected ? "border-indigo-500 bg-indigo-500/10" : cn(ui.borders.subtle, "hover:border-indigo-400/60"),
                            )}
                          >
                            <span className={cn("block text-sm font-medium", ui.typography.title)}>{r.title ?? `Compound ${r.cid}`}</span>
                            <span className={cn("mt-0.5 block text-xs", ui.typography.muted)}>
                              CID {r.cid}
                              {r.molecularFormula ? ` · ${r.molecularFormula}` : ""}
                              {r.molecularWeight ? ` · ${r.molecularWeight} g/mol` : ""}
                            </span>
                            {r.iupacName && <span className={cn("mt-0.5 block break-words text-xs", ui.typography.muted)}>{r.iupacName}</span>}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}
            </div>
          </section>

          <section aria-label="Compound" ref={detailRef} aria-live="polite" className="min-w-0 scroll-mt-24">
            {detail.kind === "idle" && search.kind !== "loading" && (
              <div className={cn(panel, "flex min-h-[200px] flex-col items-center justify-center gap-2 text-center")}>
                <FlaskConical className={cn("h-10 w-10 opacity-30", ui.typography.iconMuted)} aria-hidden />
                <p className={cn("max-w-xs text-sm", ui.typography.muted)}>Search for a compound to see its details and 2D structure here.</p>
              </div>
            )}
            {detail.kind === "loading" && <CompoundDetailSkeleton />}
            {detail.kind === "error" && (
              <div role="alert" className="rounded-2xl border border-red-500/40 bg-red-500/10 p-4 text-sm text-red-500">
                {describeError(detail.error)}
              </div>
            )}
            {detail.kind === "done" && <CompoundDetail key={detail.data.cid} detail={detail.data} />}
          </section>
        </div>
      )}
    </main>
  );
}
