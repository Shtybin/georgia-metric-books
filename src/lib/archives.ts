// Multi-archive support: shared types, chronology helpers, search helpers and
// the mapping from an archive place row to a map feature.
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { readAllRows } from "@/lib/paginatedRows";
import { bucketOf } from "@/lib/userCoords";
import type { Lang } from "@/lib/i18n";
import { categorizeParish } from "@/lib/confessionRules";

export type ArchiveId = string;
export const HOME_ARCHIVE: ArchiveId = "NAG";

export interface ArchiveInfo {
  id: ArchiveId;
  name_ru: string;
  name_en: string;
  name_ka: string;
  name_hy: string | null;
  short_ru: string;
  short_en: string;
  publication_status: "draft" | "under_review" | "published" | "archived";
  source_info: any;
  sort_order: number;
}

export interface ArchivePlace {
  id: string;
  archive_id: ArchiveId;
  place_id: string;
  settlement_ru: string;
  settlement_en: string;
  uezd_ru: string;
  region_ru: string;
  years: string;
  missing_years: string;
  start_year: number | null;
  end_year: number | null;
  coverage: number | null;
  archive_refs: string;
  record_ids: string;
  year_status: string;
  undated_rows: number | null;
  aliases: string;
  country_code: string;
  modern_hint: string;
  lat: number | null;
  lon: number | null;
  geo_status: string;
  geoname_id: string;
  geo_name: string;
  geo_url: string;
  geo_name_ka: string;
  geo_name_hy: string;
  church_ru: string;
  review_ids: string;
  source_urls: string;
  verified_lat: number | null;
  verified_lon: number | null;
  coord_verified: boolean;
  manual_fields: string[];
}

export interface ArchiveAliasRow {
  alias: string;
  alias_latin: string;
  place_key: string | null;
}

export interface ArchiveLink {
  id: string;
  place_key: string;
  other_archive_id: string;
  other_feature_id: number;
  other_snapshot: any;
  score: number | null;
  distance_km: number | null;
  status: "unmatched" | "suggested" | "verified" | "rejected";
}

export const PLACE_COLUMNS =
  "id,archive_id,place_id,settlement_ru,settlement_en,uezd_ru,region_ru,years,missing_years,start_year,end_year,coverage,archive_refs,record_ids,year_status,undated_rows,aliases,country_code,modern_hint,lat,lon,geo_status,geoname_id,geo_name,geo_url,geo_name_ka,geo_name_hy,church_ru,review_ids,source_urls,verified_lat,verified_lon,coord_verified,manual_fields";

export function archiveName(a: Pick<ArchiveInfo, "id" | "name_ru" | "name_en" | "name_ka" | "name_hy">, lang: Lang): string {
  if (lang === "hy") return a.name_hy || (a.id === "NAG" ? "Վրաստանի ազգային արխիվ" : a.name_en);
  return lang === "ru" ? a.name_ru : lang === "ka" ? a.name_ka : a.name_en;
}
export function archiveShort(a: Pick<ArchiveInfo, "id" | "short_ru" | "short_en">, lang: Lang): string {
  if (lang === "hy") return a.id === "NAA" ? "ՀԱԱ" : a.id === "NAG" ? "ՎԱԱ" : a.short_en;
  return lang === "ru" ? a.short_ru : a.short_en;
}

const REF_ABBR: Record<Exclude<Lang, "ru">, [fond: string, opis: string, delo: string, list: string]> = {
  en: ["F.", "Op.", "D.", "L."],
  ka: ["ფ.", "ან.", "საქ.", "ფურც."],
  hy: ["Ֆ.", "Ց.", "Գ.", "Թ."],
};
/** Shows a Russian archive reference ("НАА. Ф. 53. Оп. 4. Д. 218") with the reader's abbreviations. */
export function localizeArchiveRef(ref: string, lang: Lang, archive?: Pick<ArchiveInfo, "id" | "short_ru" | "short_en">): string {
  if (lang === "ru" || !ref) return ref;
  const [f, op, d, l] = REF_ABBR[lang];
  let out = ref.replace(/Оп\./g, op).replace(/Ф\./g, f).replace(/Д\./g, d).replace(/Л\./g, l);
  if (archive) out = out.split(archive.short_ru).join(archiveShort(archive, lang));
  return out;
}

// ---------------------------------------------------------------------------
// Chronology. "1841, 1843-1848, 1851-1869" is three independent intervals,
// never a continuous 1841–1869 span.
// ---------------------------------------------------------------------------
export type Interval = [number, number];

export function parseIntervals(raw: string | null | undefined): Interval[] {
  const out: Interval[] = [];
  for (const part of String(raw ?? "").split(/[,;]/)) {
    const m = part.trim().match(/^(\d{4})(?:\s*[-–—]\s*(\d{4}))?$/);
    if (!m) continue;
    const a = Number(m[1]);
    const b = m[2] ? Number(m[2]) : a;
    out.push(a <= b ? [a, b] : [b, a]);
  }
  out.sort((x, y) => x[0] - y[0]);
  // Union: merge overlapping / adjacent intervals so years are never counted twice.
  const merged: Interval[] = [];
  for (const iv of out) {
    const last = merged[merged.length - 1];
    if (last && iv[0] <= last[1] + 1) last[1] = Math.max(last[1], iv[1]);
    else merged.push([iv[0], iv[1]]);
  }
  return merged;
}

export function coverageOf(ivs: Interval[]): number {
  return ivs.reduce((s, [a, b]) => s + (b - a + 1), 0);
}
export function coversYear(ivs: Interval[], y: number): boolean {
  return ivs.some(([a, b]) => y >= a && y <= b);
}
/** True when at least one documented year falls inside [from, to]. */
export function intersectsRange(ivs: Interval[], from: number, to: number): boolean {
  return ivs.some(([a, b]) => a <= to && b >= from);
}
export function unionIntervals(a: Interval[], b: Interval[]): Interval[] {
  return parseIntervals([...a, ...b].map(([x, y]) => `${x}-${y}`).join(","));
}
export function yearSet(ivs: Interval[]): Set<number> {
  const s = new Set<number>();
  for (const [a, b] of ivs) for (let y = a; y <= b; y++) s.add(y);
  return s;
}
export function formatIntervals(ivs: Interval[]): string {
  return ivs.map(([a, b]) => (a === b ? `${a}` : `${a}–${b}`)).join(", ");
}

export interface ArchiveComparison {
  onlyA: number;
  onlyB: number;
  both: number;
  neither: number;
  total: number;
  span: Interval | null;
}
/** Year-by-year comparison of two archives' documented coverage. */
export function compareCoverage(a: Interval[], b: Interval[]): ArchiveComparison {
  const sa = yearSet(a);
  const sb = yearSet(b);
  const all = [...sa, ...sb];
  if (!all.length) return { onlyA: 0, onlyB: 0, both: 0, neither: 0, total: 0, span: null };
  const lo = Math.min(...all);
  const hi = Math.max(...all);
  let onlyA = 0, onlyB = 0, both = 0, neither = 0;
  for (let y = lo; y <= hi; y++) {
    const ia = sa.has(y), ib = sb.has(y);
    if (ia && ib) both++;
    else if (ia) onlyA++;
    else if (ib) onlyB++;
    else neither++;
  }
  return { onlyA, onlyB, both, neither, total: onlyA + onlyB + both, span: [lo, hi] };
}

// ---------------------------------------------------------------------------
// Search helpers
// ---------------------------------------------------------------------------
/** Case-, diacritic- and hyphen-insensitive key. Keeps letters of every script. */
export function foldName(s: string | null | undefined): string {
  return String(s ?? "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/ə/gi, "e")
    .replace(/ı/g, "i")
    .replace(/ё/gi, "е")
    .toLocaleLowerCase()
    .replace(/[\s\-‐‑–—'’`.]+/g, " ")
    .trim();
}

export function splitAliases(raw: string): string[] {
  return raw.split("|").map((s) => s.trim()).filter(Boolean);
}

/** Every name a place can be found by. */
export function searchNames(p: ArchivePlace, extraAliases: string[] = []): string[] {
  const names = [
    p.settlement_ru, p.settlement_en, ...splitAliases(p.aliases), ...extraAliases,
    p.geo_name, p.geo_name_ka, p.geo_name_hy, p.place_id,
    ...p.modern_hint.split(",").slice(1).map((s) => s.trim()),
  ].filter(Boolean);
  const seen = new Set<string>();
  const out: string[] = [];
  for (const n of names) {
    const k = foldName(n);
    if (!k || seen.has(k)) continue;
    seen.add(k);
    out.push(n);
    // Folded twin so "Dag Ceyir" finds "Dağ Cəyir".
    if (k !== n.toLocaleLowerCase()) out.push(k);
  }
  return out;
}

export function matchesPlace(p: ArchivePlace, query: string, extraAliases: string[] = []): boolean {
  const q = foldName(query);
  if (!q) return false;
  return searchNames(p, extraAliases).some((n) => foldName(n).includes(q));
}

export interface CaseQuery { fond: string; opis?: string; caseNo?: string }
/**
 * Recognises archival-reference queries: "Ф. 53", "53/4", "53/4/325",
 * "НАА 47 3". A bare number is NOT a reference (it may be a year or a name).
 */
export function parseCaseQuery(raw: string): CaseQuery | null {
  let s = raw.trim().toLocaleLowerCase();
  if (!s) return null;
  // The abbreviations the cards print in each interface language: Ф./Оп./Д., F./Op./D., ფ./ან./საქ., Ֆ./Ց./Գ.
  const hadPrefix = /^(наа|naa|სეა|հաա|(?:ф|f|ფ|ֆ)\.?\s*\d)/.test(s);
  const hadSlash = /\d\s*\/\s*\d/.test(s);
  if (!hadPrefix && !hadSlash) return null;
  s = s.replace(/^(наа|naa|სეა|հաա)[\s.,:]*/, "");
  s = s.replace(/(^|[\s.,/])(фонд|fond|ფონდი|ֆոնդ|ф|f|ფ|ֆ)\.?\s*/g, "$1")
    .replace(/(^|[\s.,/])(опись|ანაწერი|ցուցակ|оп|op|ან|ց)\.?\s*/g, "$1")
    .replace(/(^|[\s.,/])(дело|საქმე|գործ|საქ|д|d|գ)\.?\s*/g, "$1");
  const parts = s.split(/[\s/.,;:]+/).filter(Boolean);
  if (!parts.length || parts.length > 3) return null;
  if (!parts.every((p) => /^\d+[\w-]*$/.test(p))) return null;
  const q: CaseQuery = { fond: parts[0]! };
  if (parts[1]) q.opis = parts[1];
  if (parts[2]) q.caseNo = parts[2].replace(/^0+(?=\d)/, "");
  return q;
}

/** Place keys whose registers match an archival reference query. */
export async function searchPlacesByCase(q: CaseQuery): Promise<string[]> {
  const [a, b] = await Promise.all([searchIndexPlacesByCase(q), searchRecordPlacesByCase(q).catch(() => [])]);
  return [...new Set([...a, ...b])];
}
async function searchIndexPlacesByCase(q: CaseQuery): Promise<string[]> {
  if (q.caseNo && q.opis) {
    const { data } = await supabase.from("archive_cases").select("place_key")
      .eq("fond", q.fond).eq("opis", q.opis).eq("case_no", q.caseNo).limit(1000);
    return [...new Set((data ?? []).map((r) => r.place_key))];
  }
  const rows = await readAllRows<{ place_key: string }>((from, to) => {
    let b = supabase.from("archive_registers").select("place_key").eq("fond", q.fond);
    if (q.opis) b = b.or(`opis.eq.${q.opis},opis.like.${q.opis}-%`);
    return b.order("id").range(from, to);
  });
  return [...new Set(rows.map((r) => r.place_key))];
}

/** Places of register-level archives whose records carry this reference. */
export async function searchRecordPlacesByCase(q: CaseQuery): Promise<string[]> {
  const rows = await readAllRows<{ place_key: string | null }>((from, to) => {
    let b = supabase.from("archive_records").select("place_key").eq("fond", q.fond).not("place_key", "is", null);
    if (q.opis) b = b.eq("opis", q.opis);
    if (q.caseNo) b = b.eq("case_no", q.caseNo);
    return b.order("id").range(from, to) as any;
  });
  return [...new Set(rows.map((r) => r.place_key).filter((k): k is string => !!k))];
}

// ---------------------------------------------------------------------------
// Coordinates and feature mapping
// ---------------------------------------------------------------------------
export type CoordClass = "verified" | "manual" | "auto" | "review" | "multiple" | "missing";

export function coordClass(p: Pick<ArchivePlace, "geo_status" | "lat" | "lon" | "coord_verified" | "verified_lat">): CoordClass {
  if (p.coord_verified) return "verified";
  if (p.lat == null || p.lon == null) {
    return p.geo_status === "ambiguous" || p.geo_status === "name_conflict" ? "multiple"
      : p.geo_status === "review" || p.geo_status === "region_review" ? "review" : "missing";
  }
  if (p.geo_status === "selected") return "manual";
  if (p.geo_status.startsWith("auto")) return "auto";
  return "review";
}

export function placeCoords(p: ArchivePlace): [number, number] | null {
  const lat = p.coord_verified && p.verified_lat != null ? p.verified_lat : p.lat;
  const lon = p.coord_verified && p.verified_lon != null ? p.verified_lon : p.lon;
  if (lat == null || lon == null || !Number.isFinite(lat) || !Number.isFinite(lon)) return null;
  if (lat === 0 && lon === 0) return null;
  return [lon, lat];
}

const REGION_LABELS: Record<string, { ru: string; en: string; ka: string }> = {
  "Эриванская": { ru: "Эриванская губерния", en: "Erivan Governorate", ka: "ერევნის გუბერნია" },
  "Тифлисская": { ru: "Тифлисская губерния", en: "Tiflis Governorate", ka: "ტფილისის გუბერნია" },
  "Елисаветпольская": { ru: "Елисаветпольская губерния", en: "Elisabethpol Governorate", ka: "ელისავეტპოლის გუბერნია" },
  "Карсская": { ru: "Карсская область", en: "Kars Oblast", ka: "ყარსის ოლქი" },
  "Кутайсская": { ru: "Кутаисская губерния", en: "Kutais Governorate", ka: "ქუთაისის გუბერნია" },
  "Закатальский окр.": { ru: "Закатальский округ", en: "Zakatal Okrug", ka: "ზაქათალის ოკრუგი" },
  "Сухумский округ": { ru: "Сухумский округ", en: "Sukhum Okrug", ka: "სოხუმის ოკრუგი" },
};

export const NAA_FEATURE_ID_BASE = 5_300_000;
export const RECORD_FEATURE_ID_BASE = 6_000_000;
export function placeFeatureId(p: Pick<ArchivePlace, "place_id">): number {
  if (/^NAA\d+$/.test(p.place_id)) return NAA_FEATURE_ID_BASE + (parseInt(p.place_id.replace(/\D/g, ""), 10) || 0);
  // Other archives use opaque ids ("CP-df96588e8d89"): a stable hash keeps marker ids unique.
  let h = 2166136261;
  for (let i = 0; i < p.place_id.length; i++) { h ^= p.place_id.charCodeAt(i); h = Math.imul(h, 16777619); }
  return RECORD_FEATURE_ID_BASE + ((h >>> 0) % 3_000_000);
}

/** True for archives whose data are register-level descriptions (archive_records), not an index of places. */
export function isRecordsArchive(a: Pick<ArchiveInfo, "source_info"> | undefined): boolean {
  return a?.source_info?.kind === "records";
}

/** Confession of an archive place: Armenian for the Armenian index, otherwise read from the church names only. */
export function placeCategories(p: Pick<ArchivePlace, "archive_id" | "church_ru">): string[] {
  if (p.archive_id === "NAA") return ["armenian_apostolic"];
  if (!p.church_ru.trim()) return ["other"];
  // Outside Georgia a church with no confession marker is a Russian Orthodox parish, not the Georgian Exarchate.
  return [...new Set(categorizeParish({ church: p.church_ru }).map((c) => (c === "orthodox_georgian" ? "orthodox_russian" : c)))];
}

/** Map feature in the same shape the Georgian layer uses, plus archive fields. */
export function placeToFeature(p: ArchivePlace, extraAliases: string[] = []): GeoJSON.Feature<GeoJSON.Point, any> | null {
  const c = placeCoords(p);
  if (!c) return null;
  const ivs = parseIntervals(p.years);
  const region = REGION_LABELS[p.region_ru] ?? { ru: p.region_ru, en: p.region_ru, ka: p.region_ru };
  const uezdRu = p.uezd_ru ? `${p.uezd_ru} уезд` : "";
  const cls = coordClass(p);
  return {
    type: "Feature",
    id: placeFeatureId(p),
    geometry: { type: "Point", coordinates: c },
    properties: {
      archive: p.archive_id,
      placeKey: p.id,
      place: p,
      // For the Armenian index geo_name_ka is the modern GeoNames place; elsewhere it is the Georgian spelling of the name itself.
      settlement: { ru: p.settlement_ru, en: p.settlement_en || p.settlement_ru, ka: (p.archive_id !== "NAA" && p.geo_name_ka) || p.settlement_en || p.settlement_ru },
      church: { ru: p.church_ru, en: p.church_ru, ka: p.church_ru },
      region,
      uezd: { ru: uezdRu, en: uezdRu, ka: uezdRu },
      yearsRaw: { ru: p.years, en: p.years, ka: p.years },
      missingRaw: { ru: p.missing_years, en: p.missing_years, ka: p.missing_years },
      startYear: p.start_year,
      endYear: p.end_year,
      // Never invent a year: undated places get their own bucket and size 1.
      coverage: ivs.length ? coverageOf(ivs) : 1,
      missingCount: 0,
      bucket: ivs.length ? bucketOf(ivs[0]![0]) : "undated",
      categories: placeCategories(p),
      provisional: cls !== "verified",
      coordClass: cls,
      searchNames: searchNames(p, extraAliases),
    },
  };
}

// ---------------------------------------------------------------------------
// Data hook. Row-level security decides what the visitor may see: places of an
// unpublished archive simply come back empty for the public.
// ---------------------------------------------------------------------------
export interface ArchiveData {
  archives: ArchiveInfo[];
  places: ArchivePlace[];
  aliases: ArchiveAliasRow[];
  links: ArchiveLink[];
  loaded: boolean;
}

export async function loadArchiveData(): Promise<Omit<ArchiveData, "loaded">> {
  const [arch, places, aliases, links] = await Promise.all([
    supabase.from("archives").select("*").order("sort_order"),
    readAllRows<ArchivePlace>((from, to) =>
      supabase.from("archive_places").select(PLACE_COLUMNS).order("id").range(from, to) as any),
    supabase.from("archive_aliases").select("alias,alias_latin,place_key").not("place_key", "is", null).limit(1000),
    readAllRows<ArchiveLink>((from, to) =>
      supabase.from("archive_place_links").select("id,place_key,other_archive_id,other_feature_id,other_snapshot,score,distance_km,status").order("id").range(from, to) as any),
  ]);
  return {
    archives: (arch.data ?? []) as ArchiveInfo[],
    places,
    aliases: (aliases.data ?? []) as ArchiveAliasRow[],
    links,
  };
}

export function useArchiveData(): ArchiveData {
  const [state, setState] = useState<ArchiveData>({ archives: [], places: [], aliases: [], links: [], loaded: false });
  useEffect(() => {
    let alive = true;
    loadArchiveData()
      .then((d) => { if (alive) setState({ ...d, loaded: true }); })
      .catch((e) => { console.error("[archives]", e); if (alive) setState((s) => ({ ...s, loaded: true })); });
    return () => { alive = false; };
  }, []);
  return state;
}

/** "NAG,NAA" → set; empty / missing means every archive. */
export function parseArchivesParam(raw: string | undefined, known: string[]): Set<string> {
  const ids = String(raw ?? "").split(",").map((s) => s.trim().toUpperCase()).filter((s) => known.includes(s));
  return new Set(ids.length ? ids : known);
}
export function formatArchivesParam(sel: Set<string>, known: string[]): string | undefined {
  if (known.every((k) => sel.has(k))) return undefined;
  return known.filter((k) => sel.has(k)).join(",");
}
