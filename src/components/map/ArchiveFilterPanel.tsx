import { Archive, ListTree, Maximize2 } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { tR } from "@/lib/i18n-records";
import type { RecordStats } from "@/lib/archiveRecords";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import type { Lang } from "@/lib/i18n";
import { tA } from "@/lib/i18n-archives";
import { archiveName, parseIntervals, isRecordsArchive, HOME_ARCHIVE, type ArchiveInfo, type ArchiveLink, type ArchivePlace } from "@/lib/archives";

export type CoordFilter = "all" | "verified" | "auto" | "review";

export function DiamondIcon({ dashed, className }: { dashed?: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 16 16" className={className ?? "h-3.5 w-3.5"} aria-hidden="true">
      <path d="M8 1.5 14.5 8 8 14.5 1.5 8Z" fill="currentColor" fillOpacity="0.55" stroke="currentColor" strokeWidth="1.3" strokeDasharray={dashed ? "2 1.6" : undefined} />
    </svg>
  );
}

interface Props {
  lang: Lang;
  archives: ArchiveInfo[];
  /** Archives that actually have data visible to this visitor. */
  available: string[];
  enabled: Set<string>;
  onToggle: (id: string) => void;
  onAll: () => void;
  yearFrom: string;
  yearTo: string;
  onYears: (from: string, to: string) => void;
  coordFilter: CoordFilter;
  onCoordFilter: (v: CoordFilter | "none") => void;
  multiOnly: boolean;
  onMultiOnly: (v: boolean) => void;
  onFit: () => void;
  places: ArchivePlace[];
  /** Register and case counts of register-level archives. */
  recordStats?: RecordStats[];
  links: ArchiveLink[];
  nagStats: { total: number; withCoords: number; withoutCoords: number } | null;
  shownCount: number;
}

export function ArchiveFilterPanel(p: Props) {
  const A = tA(p.lang);
  const R = tR(p.lang);
  const hasRecords = (p.recordStats?.length ?? 0) > 0;
  const list = p.archives.filter((a) => p.available.includes(a.id));
  if (list.length < 2) return null;
  const allOn = list.every((a) => p.enabled.has(a.id));
  const active = !allOn || p.yearFrom || p.yearTo || p.coordFilter !== "all" || p.multiOnly;
  const verified = p.links.filter((l) => l.status === "verified").length;

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          title={A.archives}
          aria-label={A.archives}
          className={
            "flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium shadow-lg backdrop-blur transition-colors " +
            (active ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card/95 text-foreground hover:bg-accent")
          }
        >
          <Archive className="h-3.5 w-3.5 shrink-0" />
          <span className="hidden sm:inline">{A.archives}</span>
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="max-h-[70dvh] w-[min(92vw,340px)] overflow-y-auto p-3 text-sm">
        <fieldset>
          <legend className="mb-1.5 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">{A.archives}</legend>
          <label className="flex cursor-pointer items-center gap-2 py-1">
            <input type="checkbox" checked={allOn} onChange={p.onAll} className="h-4 w-4 accent-[var(--color-primary)]" />
            <span className="font-medium">{A.allArchives}</span>
          </label>
          {list.map((a) => (
            <label key={a.id} className="flex cursor-pointer items-center gap-2 py-1">
              <input type="checkbox" checked={p.enabled.has(a.id)} onChange={() => p.onToggle(a.id)} className="h-4 w-4 accent-[var(--color-primary)]" />
              {a.id === HOME_ARCHIVE
                ? <span className="h-3 w-3 shrink-0 rounded-full bg-muted-foreground/60 ring-1 ring-foreground/60" aria-hidden="true" />
                : <DiamondIcon className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />}
              <span>{archiveName(a, p.lang)}</span>
            </label>
          ))}
          <p className="mt-1 flex items-center gap-1.5 text-[11px] text-muted-foreground">
            <DiamondIcon dashed className="h-3.5 w-3.5 shrink-0" /> {A.provisionalHint}
          </p>
        </fieldset>

        {hasRecords && (
          <Link to="/catalog" search={{ lang: p.lang }}
            className="mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-md border border-border bg-background px-2 py-1.5 text-xs font-medium hover:bg-accent">
            <ListTree className="h-3.5 w-3.5" /> {R.catalog}
          </Link>
        )}

        <div className="mt-3 border-t border-border pt-2.5">
          <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">{A.yearFilter}</div>
          <div className="flex items-center gap-2 text-xs">
            <label className="flex items-center gap-1">{A.yearFrom}
              <input inputMode="numeric" value={p.yearFrom} placeholder="1840" aria-label={`${A.yearFilter} ${A.yearFrom}`}
                onChange={(e) => p.onYears(e.target.value.replace(/\D/g, "").slice(0, 4), p.yearTo)}
                className="w-16 rounded-md border border-border bg-background px-2 py-1 tabular-nums outline-none focus-visible:ring-2 focus-visible:ring-ring" />
            </label>
            <label className="flex items-center gap-1">{A.yearTo}
              <input inputMode="numeric" value={p.yearTo} placeholder="1850" aria-label={`${A.yearFilter} ${A.yearTo}`}
                onChange={(e) => p.onYears(p.yearFrom, e.target.value.replace(/\D/g, "").slice(0, 4))}
                className="w-16 rounded-md border border-border bg-background px-2 py-1 tabular-nums outline-none focus-visible:ring-2 focus-visible:ring-ring" />
            </label>
            <span className="ml-auto tabular-nums text-muted-foreground" data-testid="archive-shown-count">{p.shownCount.toLocaleString()}</span>
          </div>
          <p className="mt-1 text-[11px] leading-snug text-muted-foreground">{A.yearFilterHint}</p>
        </div>

        <div className="mt-3 border-t border-border pt-2.5">
          <label className="block text-[10px] font-semibold uppercase tracking-wide text-muted-foreground" htmlFor="coord-filter">{A.coordFilter}</label>
          <select id="coord-filter" value={p.coordFilter} onChange={(e) => p.onCoordFilter(e.target.value as CoordFilter | "none")}
            className="mt-1 w-full rounded-md border border-border bg-background px-2 py-1.5 text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring">
            <option value="all">{A.coordAll}</option>
            <option value="verified">{A.coordVerified}</option>
            <option value="auto">{A.coordAuto}</option>
            <option value="review">{A.coordReview}</option>
            <option value="none">{A.coordNone}</option>
          </select>
          <label className="mt-2 flex cursor-pointer items-start gap-2 text-xs">
            <input type="checkbox" checked={p.multiOnly} onChange={(e) => p.onMultiOnly(e.target.checked)} className="mt-0.5 h-4 w-4 accent-[var(--color-primary)]" />
            <span>{A.multiArchiveOnly} <span className="tabular-nums text-muted-foreground">({verified})</span></span>
          </label>
          <button type="button" onClick={p.onFit}
            className="mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-md border border-border bg-background px-2 py-1.5 text-xs font-medium hover:bg-accent">
            <Maximize2 className="h-3.5 w-3.5" /> {A.fitExtent}
          </button>
        </div>

        <div className="mt-3 border-t border-border pt-2.5">
          {list.filter((a) => p.enabled.has(a.id)).map((a) => {
            const rows: Array<[string, number | undefined]> = [];
            if (a.id === HOME_ARCHIVE) {
              if (p.nagStats) rows.push([A.stats.registers, p.nagStats.total], [A.stats.geolocated, p.nagStats.withCoords], [A.stats.unlocated, p.nagStats.withoutCoords]);
            } else if (isRecordsArchive(a)) {
              const pl = p.places.filter((x) => x.archive_id === a.id);
              const st = p.recordStats?.find((x) => x.archive_id === a.id);
              rows.push(
                [A.stats.places, pl.length], [A.stats.geolocated, pl.filter((x) => x.lat != null && x.lon != null).length],
                [A.stats.registers, st?.records], [A.stats.cases, st?.cases],
              );
            } else {
              const pl = p.places.filter((x) => x.archive_id === a.id);
              const geo = pl.filter((x) => x.lat != null && x.lon != null).length;
              rows.push(
                [A.stats.places, pl.length], [A.stats.geolocated, geo], [A.stats.unlocated, pl.length - geo],
                [A.stats.undated, pl.filter((x) => parseIntervals(x.years).length === 0).length],
                [A.stats.registers, a.source_info?.stats?.registers], [A.stats.cases, a.source_info?.stats?.cases],
                [A.stats.regions, new Set(pl.map((x) => x.region_ru).filter(Boolean)).size],
                [A.stats.uezds, new Set(pl.map((x) => x.uezd_ru).filter(Boolean)).size],
              );
            }
            return (
              <div key={a.id} className="mb-2 last:mb-0">
                <div className="text-xs font-semibold">{archiveName(a, p.lang)}</div>
                <dl className="grid grid-cols-[1fr_auto] gap-y-0.5 text-[11px]">
                  {rows.filter(([, v]) => v != null).map(([k, v]) => (
                    <div key={k} className="contents"><dt className="text-muted-foreground">{k}</dt><dd className="tabular-nums">{Number(v).toLocaleString()}</dd></div>
                  ))}
                </dl>
              </div>
            );
          })}
          <dl className="grid grid-cols-[1fr_auto] text-[11px]">
            <dt className="text-muted-foreground">{A.stats.matches}</dt><dd className="tabular-nums">{verified}</dd>
          </dl>
          <p className="mt-1.5 text-[10px] leading-snug text-muted-foreground">{A.method}</p>
          {hasRecords && <p className="mt-1 text-[10px] leading-snug text-muted-foreground">{R.casesNote}</p>}
        </div>
      </PopoverContent>
    </Popover>
  );
}
