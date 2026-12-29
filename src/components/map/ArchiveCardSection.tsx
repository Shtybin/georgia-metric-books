import { useEffect, useMemo, useState } from "react";
import { Copy, Check, ChevronDown, ChevronUp, ExternalLink, Archive } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import type { Lang } from "@/lib/i18n";
import { tA } from "@/lib/i18n-archives";
import { localizeArchiveNote } from "@/lib/archiveNotes";
import {
  archiveName, archiveShort, compareCoverage, coverageOf, formatIntervals, parseIntervals,
  splitAliases, unionIntervals, coordClass, localizeArchiveRef,
  type ArchiveInfo, type ArchivePlace, type Interval,
} from "@/lib/archives";

interface RegisterRow {
  id: string; record_id: string; years_raw: string; years: string; archive_ref: string;
  year_status: string; film_candidates: string; notes: string; start_year: number | null; end_year: number | null;
}
interface IssueRow { id: number; field: string; value: string; comment: string }

/** Horizontal year bar: filled = documented, light = not listed, hatched = uncertain. */
export function CoverageBar({
  intervals, span, uncertain, outlineOnly, color = "var(--color-primary)", label,
}: {
  intervals: Interval[]; span: Interval; uncertain?: boolean; outlineOnly?: boolean; color?: string; label: string;
}) {
  const [lo, hi] = span;
  const total = Math.max(1, hi - lo + 1);
  return (
    <div role="img" aria-label={`${label}: ${formatIntervals(intervals) || "—"}`}>
      <div className="relative h-2.5 w-full overflow-hidden rounded-sm bg-muted">
        {intervals.map(([a, b]) => (
          <span
            key={`${a}-${b}`}
            className="absolute inset-y-0"
            style={{
              left: `${((a - lo) / total) * 100}%`,
              width: `max(2px, ${((b - a + 1) / total) * 100}%)`,
              background: outlineOnly
                ? "transparent"
                : uncertain
                  ? `repeating-linear-gradient(45deg, ${color} 0 3px, transparent 3px 5px)`
                  : color,
              border: outlineOnly ? `1px dashed ${color}` : undefined,
            }}
          />
        ))}
      </div>
      <div className="mt-0.5 flex justify-between text-[10px] tabular-nums text-muted-foreground">
        <span>{lo}</span><span>{hi}</span>
      </div>
    </div>
  );
}

export function ArchiveBadge({ archive, lang }: { archive: ArchiveInfo; lang: Lang }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-md border border-primary/30 bg-primary/10 px-2 py-1 text-[11px] font-semibold text-foreground">
      <Archive className="h-3.5 w-3.5 shrink-0" />
      {archiveShort(archive, lang)} — {archiveName(archive, lang)}
    </span>
  );
}

export function ArchiveCardSection({
  place, archive, lang, otherArchive, otherYears,
}: {
  place: ArchivePlace;
  archive: ArchiveInfo;
  lang: Lang;
  /** Verified match in another archive (only verified links are shown). */
  otherArchive?: ArchiveInfo | undefined;
  otherYears?: string | undefined;
}) {
  const A = tA(lang);
  const [registers, setRegisters] = useState<RegisterRow[] | null>(null);
  const [issues, setIssues] = useState<IssueRow[]>([]);
  const [expanded, setExpanded] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let alive = true;
    setRegisters(null); setIssues([]); setExpanded(false);
    supabase.from("archive_registers")
      .select("id,record_id,years_raw,years,archive_ref,year_status,film_candidates,notes,start_year,end_year")
      .eq("place_key", place.id).order("source_row")
      .then(({ data }) => { if (alive) setRegisters((data ?? []) as RegisterRow[]); });
    supabase.from("archive_issues").select("id,field,value,comment").eq("place_key", place.id)
      .then(({ data }) => { if (alive) setIssues((data ?? []) as IssueRow[]); });
    return () => { alive = false; };
  }, [place.id]);

  const ivs = useMemo(() => parseIntervals(place.years), [place.years]);
  const cov = coverageOf(ivs);
  const bookSpan: Interval | null =
    !ivs.length && place.start_year != null && place.end_year != null ? [place.start_year, place.end_year] : null;
  const span: Interval | null = ivs.length ? [ivs[0]![0], ivs[ivs.length - 1]![1]] : bookSpan;
  const alt = [...splitAliases(place.aliases), place.geo_name_hy, place.geo_name_ka].filter(
    (n, i, arr) => n && n !== place.settlement_ru && arr.indexOf(n) === i,
  );
  const modernName = place.modern_hint.split(",").slice(1).join(",").trim() || place.geo_name;
  const cls = coordClass(place);
  const refsText = (registers?.length ? registers.map((r) => `${r.years_raw || A.noDates}: ${r.archive_ref}`) : [place.archive_refs]).join("\n");
  const shown = registers ? (expanded ? registers : registers.slice(0, 3)) : [];
  const urls = [...new Set(place.source_urls.split("|").map((s) => s.trim()).filter(Boolean))];

  const otherIvs = useMemo(() => parseIntervals(otherYears), [otherYears]);
  const cmp = otherArchive ? compareCoverage(otherIvs, ivs) : null;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`${place.settlement_ru}\n${refsText}`);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch { /* clipboard unavailable */ }
  };

  return (
    <div className="space-y-3" data-testid="archive-card-section">
      <ArchiveBadge archive={archive} lang={lang} />

      <dl className="grid grid-cols-[minmax(0,9.5rem)_minmax(0,1fr)] gap-x-3 gap-y-1.5 text-sm [&>dt]:text-[13px] [&>dt]:leading-snug">
        {place.country_code && (<>
          <dt className="text-muted-foreground">{A.modernCountry}</dt>
          <dd>{A.countries[place.country_code] ?? place.country_code}</dd>
        </>)}
        {modernName && (<>
          <dt className="text-muted-foreground">{A.modernName}</dt>
          <dd>{modernName}</dd>
        </>)}
        {place.church_ru && (<>
          <dt className="text-muted-foreground">⛪</dt>
          <dd>{place.church_ru}</dd>
        </>)}
        <dt className="text-muted-foreground">{A.years}</dt>
        <dd className="tabular-nums">
          {ivs.length ? (
            <>
              {formatIntervals(ivs)}
              <span className="ml-1 text-muted-foreground">({A.yearsCount(cov)})</span>
            </>
          ) : bookSpan ? (
            <>{bookSpan[0]}–{bookSpan[1]}</>
          ) : (
            <span className="text-muted-foreground">{A.noYears}</span>
          )}
        </dd>
        {place.missing_years && (
          <div className="col-span-2">
            <dt className="text-muted-foreground">{A.missing}</dt>
            <dd className="text-xs tabular-nums">{place.missing_years.replace(/-/g, "–")}</dd>
          </div>
        )}
        <dt className="text-muted-foreground">{A.coordStatus}</dt>
        <dd className="text-xs">
          {A.coordClass[cls]}
          {place.geo_url && (
            <a href={place.geo_url} target="_blank" rel="noreferrer" className="ml-1.5 inline-flex items-center gap-0.5 text-primary underline-offset-2 hover:underline">
              GeoNames <ExternalLink className="h-3 w-3" />
            </a>
          )}
        </dd>
      </dl>

      {alt.length > 0 && (
        <div>
          <div className="mb-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">{A.altNames}</div>
          <div className="flex flex-wrap gap-1">
            {alt.map((n) => (
              <span key={n} className="rounded-full border border-border bg-background/60 px-2 py-0.5 text-[11px]">{n}</span>
            ))}
          </div>
        </div>
      )}

      {span && (
        <div>
          <CoverageBar
            intervals={ivs.length ? ivs : [span]}
            span={span}
            uncertain={place.year_status === "review" || place.year_status === "partial"}
            outlineOnly={!ivs.length}
            label={A.coverageBar}
          />
        </div>
      )}
      <p className="text-[11px] leading-snug text-muted-foreground">
        {A.yearStatus[place.year_status] ?? ""}{place.missing_years ? ` ${A.missingNote}` : ""}
      </p>

      <section className="rounded-md border border-border bg-muted/30 px-2.5 py-2">
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <div className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">{A.refs}</div>
          <button
            type="button"
            onClick={copy}
            className="inline-flex items-center gap-1 rounded-md border border-border bg-background px-1.5 py-0.5 text-[11px] hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
            {copied ? A.copied : A.copy}
          </button>
        </div>
        {registers === null ? (
          <p className="text-xs text-muted-foreground">{A.loading}</p>
        ) : registers.length === 0 ? (
          <p className="break-words text-xs">{localizeArchiveRef(place.archive_refs, lang, archive)}</p>
        ) : (
          <ul className="space-y-1.5">
            {shown.map((r) => (
              <li key={r.id} className="text-xs leading-snug">
                <div className="font-medium tabular-nums">
                  {r.years_raw ? r.years_raw.replace(/-/g, "–") : (r.start_year && r.end_year ? `${r.start_year}–${r.end_year}` : A.noDates)}
                  {r.year_status && r.year_status !== "indexed" && (
                    <span className="ml-1.5 font-normal text-muted-foreground" title={A.yearStatus[r.year_status] ?? ""}>· {(A.yearStatus[r.year_status] ?? r.year_status).replace(/\.$/, "")}</span>
                  )}
                </div>
                <div className="break-words">{localizeArchiveRef(r.archive_ref, lang, archive)}</div>
                {r.film_candidates && <div className="text-[11px] text-muted-foreground">{A.films}: {r.film_candidates}</div>}
                {r.notes && <div className="text-[11px] text-muted-foreground">{localizeArchiveNote(r.notes, lang)}</div>}
              </li>
            ))}
          </ul>
        )}
        {registers && registers.length > 3 && (
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            aria-expanded={expanded}
            className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:underline"
          >
            {expanded ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
            {expanded ? A.hideRefs : A.showAllRefs(registers.length)}
          </button>
        )}
        <p className="mt-1.5 text-[10px] leading-snug text-muted-foreground">{A.refsNote}</p>
      </section>

      {cmp && otherArchive && cmp.span && (
        <section className="rounded-md border border-emerald-500/30 bg-emerald-500/5 px-2.5 py-2">
          <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-300">{A.comparison}</div>
          <div className="space-y-1.5 text-[11px]">
            <div>{archiveName(otherArchive, lang)}<CoverageBar intervals={otherIvs} span={cmp.span} label={archiveName(otherArchive, lang)} /></div>
            <div>{archiveName(archive, lang)}<CoverageBar intervals={ivs} span={cmp.span} label={archiveName(archive, lang)} /></div>
            <div>{A.combined}<CoverageBar intervals={unionIntervals(otherIvs, ivs)} span={cmp.span} color="#059669" label={A.combined} /></div>
          </div>
          <dl className="mt-2 grid grid-cols-[1fr_auto] gap-y-0.5 text-[11px]">
            <dt className="text-muted-foreground">{A.onlyIn(archiveShort(otherArchive, lang))}</dt><dd className="tabular-nums">{cmp.onlyA}</dd>
            <dt className="text-muted-foreground">{A.onlyIn(archiveShort(archive, lang))}</dt><dd className="tabular-nums">{cmp.onlyB}</dd>
            <dt className="text-muted-foreground">{A.inBoth}</dt><dd className="tabular-nums">{cmp.both}</dd>
            <dt className="text-muted-foreground">{A.inNeither}</dt><dd className="tabular-nums">{cmp.neither}</dd>
            <dt className="font-medium">{A.totalYears}</dt><dd className="font-medium tabular-nums">{cmp.total}</dd>
          </dl>
        </section>
      )}

      {issues.length > 0 && (
        <details className="rounded-md border border-amber-500/30 bg-amber-500/5 px-2.5 py-2">
          <summary className="cursor-pointer text-[11px] font-semibold text-amber-700 dark:text-amber-300">{A.quality} ({issues.length})</summary>
          <ul className="mt-1.5 space-y-1 text-[11px] leading-snug">
            {issues.map((i) => (<li key={i.id}>{i.value ? <span className="font-medium">{i.value}: </span> : null}{localizeArchiveNote(i.comment, lang)}</li>))}
          </ul>
        </details>
      )}

      <div className="text-[11px] leading-snug text-muted-foreground">
        <p>{A.method}</p>
        {urls.length > 0 && (
          <p className="mt-1">
            {A.sources}:{" "}
            {urls.map((u, i) => (
              <a key={u} href={u} target="_blank" rel="noreferrer" className="text-primary underline-offset-2 hover:underline">
                {i > 0 ? ", " : ""}{new URL(u).hostname.replace(/^www\./, "").startsWith("xn--") ? "ГенЭкспо" : new URL(u).hostname.replace(/^www\./, "")}
              </a>
            ))}
            {" · "}GeoNames (CC BY 4.0)
          </p>
        )}
      </div>
    </div>
  );
}
