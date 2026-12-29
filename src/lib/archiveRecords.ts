// Register-level archive descriptions ("Caucasus parish registers" package):
// shared row shape, CSV mapping, chronology rules and catalogue queries.
// Every text coming from a CSV is data: it is never executed or trusted as a link
// unless it is a well-formed https URL.
import { supabase } from "@/integrations/supabase/client";
import { foldName, parseIntervals, coverageOf, formatIntervals, yearSet, parseCaseQuery, type Interval } from "@/lib/archives";

export const CAUCASUS_PACKAGE = "caucasus";

export interface ArchiveRecord {
  id: string;
  archive_id: string;
  place_key: string | null;
  package: string;
  dataset_version: string;
  collection: string;
  settlement_ru: string;
  church_ru: string;
  years: string;
  year_status: string;
  start_year: number | null;
  end_year: number | null;
  year_set: number[];
  events: string;
  archive_ref: string;
  fond: string;
  opis: string;
  case_no: string;
  folios: string;
  level: string;
  source_type: string;
  document_type: string;
  scope: string;
  area_ru: string;
  units: number | null;
  notes: string;
  source_url: string;
  additional_url: string;
  catalog_dates: string;
  review: string;
  aliases: string;
  search_text: string;
  approved: boolean;
}

export const RECORD_COLUMNS =
  "id,archive_id,place_key,package,dataset_version,collection,settlement_ru,church_ru,years,year_status,start_year,end_year,year_set,events,archive_ref,fond,opis,case_no,folios,level,source_type,document_type,scope,area_ru,units,notes,source_url,additional_url,catalog_dates,review,aliases,search_text,approved";

/** Fields compared when a re-import decides whether a stored record changed. */
export const RECORD_DATA_FIELDS = [
  "archive_id", "place_key", "collection", "settlement_ru", "church_ru", "years", "year_status", "start_year", "end_year",
  "events", "archive_ref", "fond", "opis", "case_no", "folios", "level", "source_type", "document_type", "scope",
  "area_ru", "units", "notes", "source_url", "additional_url", "catalog_dates", "review", "aliases",
] as const;

// ---------------------------------------------------------------------------
// Chronology
// ---------------------------------------------------------------------------
/** How far the years of a record can be trusted. */
export type YearKind = "described" | "within" | "warn";
export function yearKind(status: string): YearKind {
  if (status === "listed" || status === "guide_years") return "described";
  if (status === "case_dates" || status === "inventory_span") return "within";
  return "warn"; // mixed, partial, uncertain, unknown and anything unrecognised
}
/** Statuses whose years may colour a place and count as documented coverage. */
export function countsForCoverage(status: string): boolean {
  return status === "listed" || status === "guide_years" || status === "case_dates";
}

/** Years exactly as listed: separate years and intervals, gaps kept. Never from start/end. */
export function recordIntervals(r: Pick<ArchiveRecord, "years">): Interval[] {
  return parseIntervals(r.years);
}
export function recordCoversRange(r: Pick<ArchiveRecord, "years">, from: number, to: number): boolean {
  return recordIntervals(r).some(([a, b]) => a <= to && b >= from);
}

// ---------------------------------------------------------------------------
// Events: Cyrillic letters Р, К, Б, С, П, Д
// ---------------------------------------------------------------------------
export type EventKey = "birth" | "baptism" | "marriage" | "death" | "burial" | "divorce";
export const EVENT_LETTERS: Record<string, EventKey> = {
  "Р": "birth", "К": "baptism", "Б": "marriage", "С": "death", "П": "burial", "Д": "divorce",
};
export const EVENT_ORDER: EventKey[] = ["birth", "baptism", "marriage", "death", "burial", "divorce"];
export function letterOfEvent(k: EventKey): string {
  return Object.keys(EVENT_LETTERS).find((l) => EVENT_LETTERS[l] === k) ?? "";
}
export function decodeEvents(raw: string): EventKey[] {
  const out: EventKey[] = [];
  for (const ch of raw) {
    const k = EVENT_LETTERS[ch];
    if (k && !out.includes(k)) out.push(k);
  }
  return out;
}

// ---------------------------------------------------------------------------
// Sources
// ---------------------------------------------------------------------------
const OFFICIAL_SOURCES = new Set(["catalog", "archive_pdf", "guide", "acquisition"]);
/** Official archival description vs a secondary reference (transcription, index, researcher, report…). */
export function isOfficialSource(sourceType: string): boolean {
  return OFFICIAL_SOURCES.has(sourceType);
}
/** Only well-formed https links are ever rendered as links. */
export function safeHttps(raw: string | null | undefined): string | null {
  const s = String(raw ?? "").trim();
  if (!/^https:\/\//i.test(s)) return null;
  try {
    const u = new URL(s);
    return u.protocol === "https:" && u.hostname.includes(".") ? u.toString() : null;
  } catch { return null; }
}
export function hostOf(url: string): string {
  try { return new URL(url).hostname.replace(/^www\./, ""); } catch { return ""; }
}

// ---------------------------------------------------------------------------
// CSV → record
// ---------------------------------------------------------------------------
const intOrNull = (v: unknown): number | null => {
  const s = String(v ?? "").trim();
  return /^-?\d+$/.test(s) ? Number(s) : null;
};
const str = (v: unknown): string => String(v ?? "").replace(/^\uFEFF/, "").trim();

export function recordSearchText(r: Pick<ArchiveRecord, "settlement_ru" | "church_ru" | "area_ru" | "aliases" | "archive_ref" | "collection" | "id">): string {
  return [r.settlement_ru, r.church_ru, r.area_ru, r.aliases.replace(/\|/g, " "), r.archive_ref, r.collection, r.id]
    .map((s) => foldName(s)).filter(Boolean).join(" · ");
}

export interface CsvContext {
  /** Archive short name as written in the CSV ("ГАКК") → archive id. */
  archiveIds: Map<string, string>;
  version: string;
  pkg: string;
  /** record_id → collection / catalogue dates / extra link (Evidence.csv, Regional-crossrefs.csv). */
  evidence?: Map<string, { collection?: string; catalog_dates?: string; additional_url?: string }>;
}

/** Maps one CSV row to a record. Returns an error text instead of guessing when the row is unusable. */
export function recordFromCsv(row: Record<string, unknown>, ctx: CsvContext): ArchiveRecord | { error: string } {
  const id = str(row["record_id"]);
  if (!id) return { error: "нет record_id" };
  const archiveShort = str(row["archive"]);
  const archive_id = ctx.archiveIds.get(archiveShort);
  if (!archive_id) return { error: `неизвестный архив «${archiveShort}»` };
  const placeId = str(row["place_id"]);
  const ev = ctx.evidence?.get(id);
  const years = str(row["years"]);
  const r: ArchiveRecord = {
    id,
    archive_id,
    place_key: placeId ? `${archive_id}:${placeId}` : null,
    package: ctx.pkg,
    dataset_version: ctx.version,
    collection: str(row["collection"]) || ev?.collection || "",
    settlement_ru: str(row["settlement_ru"]),
    church_ru: str(row["church_ru"]),
    years,
    year_status: str(row["year_status"]) || "unknown",
    start_year: intOrNull(row["start_year"]),
    end_year: intOrNull(row["end_year"]),
    year_set: [...yearSet(parseIntervals(years))].sort((a, b) => a - b),
    events: str(row["events"]),
    archive_ref: str(row["archive_ref"]),
    fond: str(row["fond"]),
    opis: str(row["opis"]),
    case_no: str(row["case_no"]),
    folios: str(row["folios"]),
    level: str(row["level"]),
    source_type: str(row["source_type"]),
    document_type: str(row["document_type"]),
    scope: str(row["scope"]),
    area_ru: str(row["area_ru"]),
    units: intOrNull(row["units"]),
    notes: str(row["notes"]),
    source_url: str(row["source_url"]),
    additional_url: ev?.additional_url ?? "",
    catalog_dates: ev?.catalog_dates ?? "",
    review: str(row["review"]),
    aliases: str(row["aliases"]),
    search_text: "",
    approved: true,
  };
  r.search_text = recordSearchText(r);
  return r;
}

export function recordChanged(a: ArchiveRecord, b: ArchiveRecord): boolean {
  return RECORD_DATA_FIELDS.some((f) => (a[f] ?? null) !== (b[f] ?? null));
}

/** Key of a possible duplicate: same archive reference, years and community under another id. */
export function duplicateKey(r: Pick<ArchiveRecord, "archive_id" | "archive_ref" | "years" | "church_ru" | "settlement_ru" | "events">): string {
  return [r.archive_id, foldName(r.archive_ref), r.years, foldName(r.settlement_ru), foldName(r.church_ru), r.events].join("|");
}

/** Distinct archive/fond/opis/case combinations, counted only where the case number is filled. */
export function countCases(rows: Array<Pick<ArchiveRecord, "archive_id" | "fond" | "opis" | "case_no">>): number {
  const s = new Set<string>();
  for (const r of rows) if (r.case_no) s.add([r.archive_id, r.fond, r.opis, r.case_no].join("\u0001"));
  return s.size;
}

// ---------------------------------------------------------------------------
// Place summary (what colours the marker and feeds the map's year filter)
// ---------------------------------------------------------------------------
export interface PlaceSummary {
  years: string;
  start_year: number | null;
  end_year: number | null;
  coverage: number | null;
  year_status: string;
  undated_rows: number;
  church_ru: string;
  archive_refs: string;
  aliases: string;
  source_urls: string;
}
const uniq = (xs: string[]) => [...new Set(xs.filter(Boolean))];

export function summarizePlace(rows: ArchiveRecord[]): PlaceSummary {
  let ivs: Interval[] = [];
  for (const r of rows) if (countsForCoverage(r.year_status)) ivs = parseIntervals([...ivs, ...recordIntervals(r)].map(([a, b]) => `${a}-${b}`).join(","));
  const churches = uniq(rows.map((r) => r.church_ru));
  const holdings = uniq(rows.map((r) => r.archive_ref.split(/\. Д\. /)[0]!.trim()));
  return {
    years: ivs.map(([a, b]) => (a === b ? `${a}` : `${a}-${b}`)).join(", "),
    start_year: ivs.length ? ivs[0]![0] : null,
    end_year: ivs.length ? ivs[ivs.length - 1]![1] : null,
    coverage: ivs.length ? coverageOf(ivs) : null,
    year_status: ivs.length ? "indexed" : "unknown",
    undated_rows: rows.filter((r) => recordIntervals(r).length === 0).length,
    church_ru: churches.slice(0, 3).join("; ") + (churches.length > 3 ? ` (+${churches.length - 3})` : ""),
    archive_refs: holdings.slice(0, 4).join("; ") + (holdings.length > 4 ? ` (+${holdings.length - 4})` : ""),
    aliases: uniq(rows.flatMap((r) => r.aliases.split("|").map((s) => s.trim()))).join(" | "),
    source_urls: uniq(rows.map((r) => safeHttps(r.source_url) ?? "")).slice(0, 4).join(" | "),
  };
}

export { formatIntervals };

// ---------------------------------------------------------------------------
// Catalogue queries (row-level security decides what the visitor may see)
// ---------------------------------------------------------------------------
export interface RecordFilters {
  q?: string;
  yearFrom?: number | null;
  yearTo?: number | null;
  archive?: string;
  event?: EventKey | "none" | "";
  level?: string;
  documentType?: string;
  collection?: string;
  yearKind?: YearKind | "";
  source?: "official" | "secondary" | "";
  place?: string;
}
export const PAGE_SIZE = 50;

const KIND_STATUSES: Record<YearKind, string[]> = {
  described: ["listed", "guide_years"],
  within: ["case_dates", "inventory_span"],
  warn: ["mixed", "partial", "uncertain", "unknown"],
};

/**
 * Words of a catalogue query in two forms. `search_text` is stored folded (й → и, accents stripped),
 * the notes and translations are stored as written, so «древнеармянский» and «Գևորգի» need the plain form there.
 */
export function searchWords(q: string): [folded: string, plain: string][] {
  const clean = (w: string) => w.replace(/[%_\\*,()"]/g, "");
  return q.toLocaleLowerCase().replace(/ё/g, "е").split(/[\s\-‐‑–—'’`.]+/)
    .map((w): [string, string] => [clean(foldName(w)), clean(w)])
    .filter(([a, b]) => !!a && !!b)
    .slice(0, 6);
}

export async function queryRecords(f: RecordFilters, page: number): Promise<{ rows: ArchiveRecord[]; total: number }> {
  let b = supabase.from("archive_records").select(RECORD_COLUMNS, { count: "exact" });
  const q = (f.q ?? "").trim();
  if (q) {
    const cq = parseCaseQuery(q);
    if (cq) {
      b = b.eq("fond", cq.fond);
      if (cq.opis) b = b.eq("opis", cq.opis);
      if (cq.caseNo) b = b.eq("case_no", cq.caseNo);
    } else {
      for (const [folded, plain] of searchWords(q)) {
        // Russian source text, or the note and the English, Georgian and Armenian renderings.
        b = b.or(`search_text.ilike.*${folded}*,search_i18n.ilike.*${plain}*`);
      }
    }
  }
  const from = f.yearFrom ?? f.yearTo ?? null;
  const to = f.yearTo ?? f.yearFrom ?? null;
  if (from != null && to != null) {
    const lo = Math.min(from, to), hi = Math.max(from, to);
    const span = Array.from({ length: Math.min(hi - lo + 1, 400) }, (_, i) => lo + i);
    b = b.overlaps("year_set", span);
  }
  if (f.archive) b = b.eq("archive_id", f.archive);
  if (f.place) b = b.eq("place_key", f.place);
  if (f.level) b = b.eq("level", f.level);
  if (f.documentType) b = b.eq("document_type", f.documentType);
  if (f.collection) b = b.eq("collection", f.collection);
  if (f.event === "none") b = b.eq("events", "");
  else if (f.event) b = b.like("events", `%${letterOfEvent(f.event)}%`);
  if (f.yearKind) b = b.in("year_status", KIND_STATUSES[f.yearKind]);
  if (f.source === "official") b = b.in("source_type", [...OFFICIAL_SOURCES]);
  if (f.source === "secondary") b = b.not("source_type", "in", `(${[...OFFICIAL_SOURCES].join(",")})`);
  const { data, count, error } = await b
    .order("settlement_ru").order("start_year", { nullsFirst: false }).order("id")
    .range(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE - 1);
  if (error) throw error;
  return { rows: (data ?? []) as unknown as ArchiveRecord[], total: count ?? 0 };
}

export async function recordsOfPlace(placeKey: string): Promise<ArchiveRecord[]> {
  const out: ArchiveRecord[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabase.from("archive_records").select(RECORD_COLUMNS)
      .eq("place_key", placeKey).order("start_year", { nullsFirst: false }).order("id").range(from, from + 999);
    if (error) throw error;
    out.push(...((data ?? []) as unknown as ArchiveRecord[]));
    if (!data || data.length < 1000) break;
  }
  return out;
}

export interface RecordStats { archive_id: string; records: number; cases: number }
export async function loadRecordStats(): Promise<RecordStats[]> {
  const { data, error } = await supabase.rpc("archive_record_stats");
  if (error) throw error;
  return (data ?? []).map((r: any) => ({ archive_id: r.archive_id, records: Number(r.records), cases: Number(r.cases) }));
}

// ---------------------------------------------------------------------------
// Repeatable import: compare a CSV with what is stored. Nothing is ever deleted.
// ---------------------------------------------------------------------------
export interface ImportPlan {
  fresh: ArchiveRecord[];
  changed: ArchiveRecord[];
  unchanged: number;
  rejected: Array<{ line: number; reason: string }>;
  /** New rows that repeat a stored or earlier row under another id. */
  duplicates: Array<{ id: string; sameAs: string; archive_ref: string }>;
}

export function planRecordImport(
  rows: Array<Record<string, unknown>>,
  existing: ArchiveRecord[],
  ctx: CsvContext,
  knownPlaces: Set<string>,
): ImportPlan {
  const stored = new Map(existing.map((r) => [r.id, r]));
  const dupIndex = new Map(existing.map((r) => [duplicateKey(r), r.id]));
  const plan: ImportPlan = { fresh: [], changed: [], unchanged: 0, rejected: [], duplicates: [] };
  const seen = new Set<string>();
  rows.forEach((raw, i) => {
    const line = i + 2;
    const rec = recordFromCsv(raw, ctx);
    if ("error" in rec) { plan.rejected.push({ line, reason: rec.error }); return; }
    if (seen.has(rec.id)) { plan.rejected.push({ line, reason: `${rec.id}: повтор record_id в файле` }); return; }
    seen.add(rec.id);
    if (rec.place_key && !knownPlaces.has(rec.place_key)) {
      plan.rejected.push({ line, reason: `${rec.id}: места ${rec.place_key} нет в справочнике` }); return;
    }
    const cur = stored.get(rec.id);
    if (cur) {
      // Collection and catalogue links come from a separate file: keep what is stored when the CSV has none.
      rec.collection ||= cur.collection;
      rec.additional_url ||= cur.additional_url;
      rec.catalog_dates ||= cur.catalog_dates;
      rec.approved = cur.approved;
      rec.search_text = recordSearchText(rec);
      if (recordChanged(cur, rec)) plan.changed.push(rec); else plan.unchanged++;
      return;
    }
    const key = duplicateKey(rec);
    const same = dupIndex.get(key);
    if (same && same !== rec.id) plan.duplicates.push({ id: rec.id, sameAs: same, archive_ref: rec.archive_ref });
    else dupIndex.set(key, rec.id);
    plan.fresh.push(rec);
  });
  return plan;
}
