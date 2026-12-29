import { useEffect, useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { AlertTriangle, ChevronDown, ChevronUp, ExternalLink, ListTree } from "lucide-react";
import type { Lang } from "@/lib/i18n";
import { tA } from "@/lib/i18n-archives";
import { tR } from "@/lib/i18n-records";
import {
  archiveShort, coordClass, formatIntervals, localizeArchiveRef, parseIntervals, coverageOf,
  type ArchiveInfo, type ArchivePlace,
} from "@/lib/archives";
import {
  decodeEvents, hostOf, isOfficialSource, recordCoversRange, recordIntervals, recordsOfPlace, safeHttps, yearKind,
  type ArchiveRecord,
} from "@/lib/archiveRecords";
import { useRecordTexts, trText } from "@/lib/recordTexts";
import { ArchiveBadge } from "./ArchiveCardSection";

const KIND_CLASS: Record<string, string> = {
  described: "border-emerald-600/40 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200",
  within: "border-dashed border-sky-600/60 bg-sky-500/5 text-sky-800 dark:text-sky-200",
  warn: "border-amber-500/50 bg-amber-500/10 text-amber-800 dark:text-amber-200",
};

/** One register description. All CSV text is rendered as plain text; links only when they are valid https. */
export function RecordItem({
  r, lang, archive, showPlace, highlight,
}: {
  r: ArchiveRecord; lang: Lang; archive?: ArchiveInfo | undefined; showPlace?: boolean; highlight?: boolean;
}) {
  const R = tR(lang);
  const texts = useRecordTexts(lang);
  const ivs = recordIntervals(r);
  const kind = yearKind(r.year_status);
  const events = decodeEvents(r.events);
  const url = safeHttps(r.source_url);
  const more = safeHttps(r.additional_url);
  const official = isOfficialSource(r.source_type);
  const docHint = R.docHints[r.document_type];
  return (
    <li
      data-testid="archive-record"
      data-record-id={r.id}
      className={"rounded-md border px-2.5 py-2 text-xs leading-snug " + (highlight ? "border-primary/50 bg-primary/5" : "border-border bg-background/60")}
    >
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <span className="font-semibold tabular-nums" data-testid="record-years">
          {ivs.length ? formatIntervals(ivs) : R.yearStatus["unknown"]}
        </span>
        <span className={"rounded-full border px-1.5 py-0.5 text-[10px] font-medium " + KIND_CLASS[kind]} data-testid="record-kind">
          {R.yearKind[kind]}
        </span>
        {archive && <span className="rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-semibold text-primary">{archiveShort(archive, lang)}</span>}
      </div>
      {showPlace && (
        <div className="mt-1 font-medium">{trText(texts, "settlement", r.settlement_ru) || <span className="font-normal text-muted-foreground">{R.noPlace}</span>}</div>
      )}
      <dl className="mt-1 grid grid-cols-[auto_minmax(0,1fr)] gap-x-2 gap-y-0.5">
        <dt className="text-muted-foreground">{R.community}</dt>
        <dd className="break-words">{trText(texts, "church", r.church_ru) || <span className="text-muted-foreground">{R.notSpecified}</span>}</dd>
        <dt className="text-muted-foreground">{R.events}</dt>
        <dd data-testid="record-events">
          {events.length ? events.map((e) => R.eventNames[e]).join(", ") : <span className="text-muted-foreground">{R.notSpecified}</span>}
        </dd>
        <dt className="text-muted-foreground">{R.reference}</dt>
        <dd className="break-words" data-testid="record-ref">{r.archive_ref ? localizeArchiveRef(r.archive_ref, lang, archive) : <span className="text-muted-foreground">{R.notSpecified}</span>}</dd>
        {r.area_ru && (<><dt className="text-muted-foreground">{R.area}</dt><dd className="break-words">{trText(texts, "area", r.area_ru)}</dd></>)}
        {r.catalog_dates && (<><dt className="text-muted-foreground">{R.catalogDates}</dt><dd className="tabular-nums">{r.catalog_dates}</dd></>)}
      </dl>
      {(r.document_type !== "register" || r.level !== "case" || r.units != null || r.collection) && (
        <div className="mt-1 flex flex-wrap gap-1">
          {r.document_type && r.document_type !== "register" && (
            <span title={docHint} className="rounded-full border border-violet-500/40 bg-violet-500/10 px-1.5 py-0.5 text-[10px]">{R.docTypes[r.document_type] ?? r.document_type}</span>
          )}
          {r.level && r.level !== "case" && (
            <span className="rounded-full border border-border px-1.5 py-0.5 text-[10px]">{R.level}: {R.levels[r.level] ?? r.level}</span>
          )}
          {r.units != null && <span className="rounded-full border border-border px-1.5 py-0.5 text-[10px] tabular-nums">{R.units(r.units)}</span>}
          {r.collection && <span title={R.collectionNote} className="rounded-full border border-border px-1.5 py-0.5 text-[10px] text-muted-foreground">{R.collection}: {trText(texts, "collection", r.collection)}</span>}
        </div>
      )}
      {docHint && <p className="mt-1 text-[11px] text-muted-foreground">{docHint}</p>}
      {kind === "warn" && (
        <p className="mt-1 flex items-start gap-1 text-[11px] text-amber-800 dark:text-amber-200" data-testid="record-warning">
          <AlertTriangle className="mt-px h-3 w-3 shrink-0" />
          <span>{R.yearStatus[r.year_status] ?? R.yearKind["warn"]}</span>
        </p>
      )}
      {r.notes && <p className="mt-1 break-words text-[11px] text-muted-foreground"><span className="font-medium">{R.notes}:</span> {trText(texts, "note", r.notes)}</p>}
      <p className="mt-1 text-[11px] text-muted-foreground">
        <span className={official ? "font-medium text-foreground" : ""}>{official ? R.official : R.secondary}</span>
        {r.source_type ? ` · ${R.sourceTypes[r.source_type] ?? r.source_type}` : ""}
        {url && (<>{" · "}<a href={url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-0.5 text-primary underline-offset-2 hover:underline">{hostOf(url)} <ExternalLink className="h-3 w-3" /></a></>)}
        {more && (<>{" · "}<a href={more} target="_blank" rel="noopener noreferrer" className="text-primary underline-offset-2 hover:underline">{R.moreLink}</a></>)}
        {r.review && R.review[r.review] ? ` · ${R.review[r.review]}` : ""}
      </p>
    </li>
  );
}

export function ArchiveRecordsSection({
  place, archive, lang, yearFrom, yearTo,
}: {
  place: ArchivePlace; archive: ArchiveInfo; lang: Lang;
  /** Active year filter of the map; matching records are listed first and marked. */
  yearFrom?: number | null; yearTo?: number | null;
}) {
  const A = tA(lang);
  const R = tR(lang);
  const [records, setRecords] = useState<ArchiveRecord[] | null>(null);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    let alive = true;
    setRecords(null); setExpanded(false);
    recordsOfPlace(place.id).then((d) => { if (alive) setRecords(d); }).catch(() => { if (alive) setRecords([]); });
    return () => { alive = false; };
  }, [place.id]);

  const from = yearFrom ?? yearTo ?? null;
  const to = yearTo ?? yearFrom ?? null;
  const filtering = from != null && to != null;
  const ordered = useMemo(() => {
    if (!records) return [];
    if (!filtering) return records;
    const lo = Math.min(from!, to!), hi = Math.max(from!, to!);
    const hit = records.filter((r) => recordCoversRange(r, lo, hi));
    return [...hit, ...records.filter((r) => !hit.includes(r))];
  }, [records, filtering, from, to]);
  const hits = useMemo(() => {
    if (!records || !filtering) return new Set<string>();
    const lo = Math.min(from!, to!), hi = Math.max(from!, to!);
    return new Set(records.filter((r) => recordCoversRange(r, lo, hi)).map((r) => r.id));
  }, [records, filtering, from, to]);

  const ivs = parseIntervals(place.years);
  const cls = coordClass(place);
  const geoUrl = safeHttps(place.geo_url);
  const shown = expanded ? ordered : ordered.slice(0, filtering ? Math.max(4, Math.min(hits.size, 8)) : 4);

  return (
    <div className="space-y-3" data-testid="archive-records-section">
      <ArchiveBadge archive={archive} lang={lang} />
      <dl className="grid grid-cols-[minmax(0,9.5rem)_minmax(0,1fr)] gap-x-3 gap-y-1.5 text-sm [&>dt]:text-[13px] [&>dt]:leading-snug">
        {place.modern_hint && place.modern_hint !== place.settlement_ru && (<>
          <dt className="text-muted-foreground">{A.modernName}</dt><dd>{place.modern_hint}</dd>
        </>)}
        <dt className="text-muted-foreground">{R.summaryYears}</dt>
        <dd className="tabular-nums">
          {ivs.length ? (<>{formatIntervals(ivs)} <span className="text-muted-foreground">({A.yearsCount(coverageOf(ivs))})</span></>)
            : <span className="text-muted-foreground">{A.noYears}</span>}
        </dd>
        <dt className="text-muted-foreground">{A.coordStatus}</dt>
        <dd className="text-xs">
          {A.coordClass[cls]}
          {geoUrl && (<a href={geoUrl} target="_blank" rel="noopener noreferrer" className="ml-1.5 inline-flex items-center gap-0.5 text-primary underline-offset-2 hover:underline">GeoNames <ExternalLink className="h-3 w-3" /></a>)}
        </dd>
      </dl>
      <p className="text-[11px] leading-snug text-muted-foreground">{R.summaryNote}</p>

      <section className="rounded-md border border-border bg-muted/30 px-2.5 py-2">
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <div className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
            {R.records}{records ? ` · ${records.length}` : ""}{filtering && records ? ` · ${hits.size} ${R.matchYears}` : ""}
          </div>
          <Link to="/catalog" search={{ lang, place: place.id }} className="inline-flex items-center gap-1 rounded-md border border-border bg-background px-1.5 py-0.5 text-[11px] hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
            <ListTree className="h-3 w-3" /> {R.openInCatalog}
          </Link>
        </div>
        {records === null ? (
          <p className="text-xs text-muted-foreground">{R.loading}</p>
        ) : (
          <ul className="space-y-1.5">
            {shown.map((r) => <RecordItem key={r.id} r={r} lang={lang} archive={archive} highlight={hits.has(r.id)} />)}
          </ul>
        )}
        {records && records.length > shown.length || expanded ? (
          <button type="button" onClick={() => setExpanded((v) => !v)} aria-expanded={expanded}
            className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:underline">
            {expanded ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
            {expanded ? R.collapse : R.showAll(records?.length ?? 0)}
          </button>
        ) : null}
      </section>

      <div className="space-y-1 text-[11px] leading-snug text-muted-foreground">
        <p>{R.notVerified}</p>
        <p>{R.attribution}</p>
      </div>
    </div>
  );
}
