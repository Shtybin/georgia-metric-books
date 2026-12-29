import { getAdminLang, tr } from "@/lib/adminI18n";
import { useCallback, useEffect, useMemo, useState } from "react";
import Papa from "papaparse";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { readAllRows } from "@/lib/paginatedRows";
import {
  PLACE_COLUMNS, archiveName, coordClass, placeCoords, placeToFeature,
  type ArchiveInfo, type ArchiveLink, type ArchivePlace,
} from "@/lib/archives";
import { tA } from "@/lib/i18n-archives";
import { ArchiveRecordsAdmin } from "./ArchiveRecordsAdmin";
import { listArchiveIssueStatuses } from "@/lib/archiveAdmin.functions";
import { Check, X, Download, Upload, RotateCcw, ExternalLink } from "lucide-react";

const SOURCE_COLS = [
  "place_id", "settlement_ru", "uezd_ru", "region_ru", "years", "missing_years", "start_year", "end_year", "coverage",
  "archive_refs", "record_ids", "year_status", "undated_rows", "settlement_en", "aliases", "country_code", "modern_hint",
  "lat", "lon", "geo_status", "geoname_id", "geo_name", "geo_url", "geo_name_ka", "geo_name_hy", "church_ru", "review_ids", "source_urls",
] as const;
const INT_COLS = new Set(["start_year", "end_year", "coverage", "undated_rows"]);
const NUM_COLS = new Set(["lat", "lon"]);
const STATUS_LABEL: Record<string, string> = { draft: "Черновик", under_review: "На проверке", published: "Опубликован", archived: "В архиве" };
const LINK_LABEL: Record<string, string> = { suggested: "Предложено", verified: "Подтверждено", rejected: "Отклонено", unmatched: "Нет совпадения" };

type Row = Record<string, string | number | null>;
interface Preview {
  fileName: string;
  fresh: Row[];
  updated: Row[];
  unchanged: number;
  rejected: Array<{ line: number; reason: string }>;
}

/** Validates and normalises one CSV row. Returns an error text or the row. */
export function normaliseImportRow(raw: Record<string, string>, archiveId: string): { row?: Row; error?: string } {
  const pid = String(raw["place_id"] ?? "").trim();
  if (!/^[A-Za-z]+\d+$/.test(pid)) return { error: tr("нет кода места (place_id)") };
  if (!String(raw["settlement_ru"] ?? "").trim()) return { error: tr("{0}: пустое название", [pid]) };
  const row: Row = { id: `${archiveId}:${pid}`, archive_id: archiveId };
  for (const c of SOURCE_COLS) {
    const v = String(raw[c] ?? "").trim();
    if (INT_COLS.has(c)) {
      if (v === "") row[c] = null;
      else if (/^\d+$/.test(v)) row[c] = Number(v);
      else return { error: tr("{0}: {1} не число ({2})", [pid, c, v]) };
    } else if (NUM_COLS.has(c)) {
      if (v === "") row[c] = null;
      else if (Number.isFinite(Number(v))) row[c] = Number(v);
      else return { error: tr("{0}: {1} не число ({2})", [pid, c, v]) };
    } else row[c] = v;
  }
  const lat = row["lat"] as number | null, lon = row["lon"] as number | null;
  if ((lat == null) !== (lon == null)) return { error: tr("{0}: указана только одна координата", [pid]) };
  if (lat != null && lon != null && ((lat === 0 && lon === 0) || Math.abs(lat) > 90 || Math.abs(lon) > 180)) return { error: tr("{0}: недопустимые координаты", [pid]) };
  if (!row["year_status"]) row["year_status"] = "unknown";
  if (!row["geo_status"]) row["geo_status"] = "no_match";
  return { row };
}

function download(name: string, text: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement("a");
  a.href = url; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export function ArchivesAdminPanel({ isAdmin }: { isAdmin: boolean }) {
  const A = tA(getAdminLang());
  const [archives, setArchives] = useState<ArchiveInfo[]>([]);
  const [places, setPlaces] = useState<ArchivePlace[]>([]);
  const [links, setLinks] = useState<ArchiveLink[]>([]);
  const [runs, setRuns] = useState<any[]>([]);
  const [issues, setIssues] = useState<any[]>([]);
  const [archiveId, setArchiveId] = useState("NAA");
  const [section, setSection] = useState<"status" | "import" | "links" | "coords" | "issues" | "records">("status");
  const [preview, setPreview] = useState<Preview | null>(null);
  const [busy, setBusy] = useState(false);
  const [linkFilter, setLinkFilter] = useState("suggested");
  const [coordFilterV, setCoordFilterV] = useState("manual");
  const [q, setQ] = useState("");
  const [openKey, setOpenKey] = useState<string | null>(null);
  const [cands, setCands] = useState<any[]>([]);
  const [edit, setEdit] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    const [a, p, l, r, i] = await Promise.all([
      supabase.from("archives").select("*").order("sort_order"),
      readAllRows<ArchivePlace>((from, to) => supabase.from("archive_places").select(PLACE_COLUMNS).order("id").range(from, to) as any),
      readAllRows<ArchiveLink>((from, to) => supabase.from("archive_place_links").select("id,place_key,other_archive_id,other_feature_id,other_snapshot,score,distance_km,status").order("id").range(from, to) as any),
      supabase.from("archive_import_runs").select("*").order("created_at", { ascending: false }).limit(20),
      supabase.from("archive_issues").select("id,place_key,record_key,field,value,comment").order("id").limit(1000),
    ]);
    // The review state is hidden from visitors, so it comes from a staff-only server call.
    const statuses = new Map((await listArchiveIssueStatuses()).map((x) => [x.id, x.status]));
    setArchives((a.data ?? []) as ArchiveInfo[]); setPlaces(p); setLinks(l); setRuns(r.data ?? []);
    setIssues((i.data ?? []).map((x: any) => ({ ...x, status: statuses.get(Number(x.id)) ?? "open" })));
  }, []);
  useEffect(() => { load().catch((e) => toast.error(String(e.message ?? e))); }, [load]);

  const byKey = useMemo(() => new Map(places.map((p) => [p.id, p])), [places]);
  const mine = useMemo(() => places.filter((p) => p.archive_id === archiveId), [places, archiveId]);

  const setStatus = async (id: string, status: string) => {
    const { error } = await supabase.from("archives").update({ publication_status: status as any }).eq("id", id);
    if (error) return toast.error(error.message);
    toast.success(tr("Статус: {0}", [tr(STATUS_LABEL[status] ?? status)])); load();
  };

  const onFile = (file: File) => {
    Papa.parse<Record<string, string>>(file, {
      header: true, skipEmptyLines: true, encoding: "utf-8",
      transformHeader: (h) => h.replace(/^\uFEFF/, "").trim(),
      complete: (res) => {
        const pv: Preview = { fileName: file.name, fresh: [], updated: [], unchanged: 0, rejected: [] };
        const seen = new Set<string>();
        res.data.forEach((raw, idx) => {
          const { row, error } = normaliseImportRow(raw, archiveId);
          if (!row) { pv.rejected.push({ line: idx + 2, reason: error ?? tr("ошибка") }); return; }
          const id = row["id"] as string;
          if (seen.has(id)) { pv.rejected.push({ line: idx + 2, reason: tr("{0}: повтор кода в файле", [id]) }); return; }
          seen.add(id);
          const cur = byKey.get(id) as any;
          if (!cur) { pv.fresh.push({ ...row, source: raw as any }); return; }
          const manual = new Set<string>(cur.manual_fields ?? []);
          const patch: Row = {};
          for (const c of SOURCE_COLS) {
            if (c === "place_id" || manual.has(c)) continue;
            // Verified coordinates live in separate columns and are never touched.
            if ((row[c] ?? null) !== (cur[c] ?? null)) patch[c] = row[c] ?? null;
          }
          if (Object.keys(patch).length) pv.updated.push({ id, ...patch }); else pv.unchanged++;
        });
        setPreview(pv);
      },
      error: (e) => toast.error(e.message),
    });
  };

  const applyImport = async () => {
    if (!preview) return;
    setBusy(true);
    try {
      for (let i = 0; i < preview.fresh.length; i += 200) {
        const { error } = await supabase.from("archive_places").insert(preview.fresh.slice(i, i + 200) as any);
        if (error) throw error;
      }
      for (const u of preview.updated) {
        const { id, ...patch } = u;
        const { error } = await supabase.from("archive_places").update(patch as any).eq("id", id as string);
        if (error) throw error;
      }
      const { data: { user } } = await supabase.auth.getUser();
      await supabase.from("archive_import_runs").insert({
        archive_id: archiveId, file_name: preview.fileName, created_by: user?.id ?? null,
        summary: { new: preview.fresh.length, updated: preview.updated.length, unchanged: preview.unchanged, rejected: preview.rejected.length },
      });
      toast.success(tr("Импорт применён")); setPreview(null); await load();
    } catch (e: any) { toast.error(e.message ?? String(e)); } finally { setBusy(false); }
  };

  const setLink = async (id: string, status: string) => {
    const { data: { user } } = await supabase.auth.getUser();
    const { error } = await supabase.from("archive_place_links").update({ status: status as any, reviewed_by: user?.id ?? null, reviewed_at: new Date().toISOString() }).eq("id", id);
    if (error) return toast.error(error.message);
    setLinks((ls) => ls.map((l) => (l.id === id ? { ...l, status: status as any } : l)));
  };

  const patchPlace = async (id: string, patch: Record<string, any>) => {
    const { error } = await supabase.from("archive_places").update(patch as never).eq("id", id);
    if (error) { toast.error(error.message); return false; }
    setPlaces((ps) => ps.map((p) => (p.id === id ? ({ ...p, ...patch } as ArchivePlace) : p)));
    return true;
  };
  const verifyCoords = async (p: ArchivePlace, lat: number, lon: number) => {
    const { data: { user } } = await supabase.auth.getUser();
    if (await patchPlace(p.id, { verified_lat: lat, verified_lon: lon, coord_verified: true, coord_reviewed_by: user?.id ?? null, coord_reviewed_at: new Date().toISOString() })) toast.success(tr("Координаты подтверждены"));
  };
  const openPlace = async (p: ArchivePlace) => {
    if (openKey === p.id) { setOpenKey(null); return; }
    setOpenKey(p.id); setCands([]);
    setEdit({ settlement_ru: p.settlement_ru, settlement_en: p.settlement_en, aliases: p.aliases, years: p.years, archive_refs: p.archive_refs, lat: String(p.verified_lat ?? p.lat ?? ""), lon: String(p.verified_lon ?? p.lon ?? "") });
    const { data } = await supabase.from("archive_candidates").select("*").eq("place_key", p.id).order("selected", { ascending: false });
    setCands(data ?? []);
  };
  const saveEdit = async (p: ArchivePlace) => {
    const patch: Record<string, any> = {};
    const manual = new Set(p.manual_fields ?? []);
    for (const f of ["settlement_ru", "settlement_en", "aliases", "years", "archive_refs"] as const) {
      if ((edit[f] ?? "") !== p[f]) { patch[f] = edit[f] ?? ""; manual.add(f); }
    }
    if (!Object.keys(patch).length) return;
    patch["manual_fields"] = [...manual];
    if (await patchPlace(p.id, patch)) toast.success(tr("Сохранено. Импорт больше не перезапишет эти поля."));
  };

  const exportCsv = () => {
    const rows = mine.map((p) => {
      const c = placeCoords(p);
      return { ...Object.fromEntries(SOURCE_COLS.map((k) => [k, (p as any)[k] ?? ""])), lat: c ? c[1] : "", lon: c ? c[0] : "", coord_verified: p.coord_verified ? 1 : 0, manual_fields: (p.manual_fields ?? []).join("|") };
    });
    download(`${archiveId}-places-corrected.csv`, "\uFEFF" + Papa.unparse(rows), "text/csv;charset=utf-8");
  };
  const exportGeo = () => {
    const features = mine.map((p) => placeToFeature(p)).filter(Boolean).map((f: any) => { const { place: _p, searchNames: _s, ...props } = f.properties; return { ...f, properties: { ...props, archiveRefs: f.properties.place.archive_refs } }; });
    download(`${archiveId}-places.geojson`, JSON.stringify({ type: "FeatureCollection", features }), "application/geo+json");
  };

  const shownLinks = links.filter((l) => linkFilter === "all" || l.status === linkFilter);
  const shownPlaces = useMemo(() => {
    const s = q.trim().toLocaleLowerCase();
    return mine.filter((p) => (coordFilterV === "all" || coordClass(p) === coordFilterV)
      && (!s || `${p.settlement_ru} ${p.settlement_en} ${p.aliases} ${p.place_id} ${p.geo_name}`.toLocaleLowerCase().includes(s))).slice(0, 80);
  }, [mine, coordFilterV, q]);
  const classCounts = useMemo(() => { const m: Record<string, number> = {}; for (const p of mine) { const c = coordClass(p); m[c] = (m[c] ?? 0) + 1; } return m; }, [mine]);

  const tabBtn = (k: typeof section, label: string) => (
    <button key={k} onClick={() => setSection(k)} className={"rounded-md px-3 py-1 text-xs " + (section === k ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:bg-accent")}>{label}</button>
  );

  return (
    <section className="mx-auto max-w-6xl space-y-4 px-4 py-4 text-sm">
      <div className="flex flex-wrap items-center gap-2">
        <label className="text-xs text-muted-foreground" htmlFor="adm-archive">{tr("Архив")}</label>
        <select id="adm-archive" value={archiveId} onChange={(e) => { setArchiveId(e.target.value); setPreview(null); }} className="rounded-md border border-border bg-background px-2 py-1 text-xs">
          {archives.filter((a) => a.id !== "NAG").map((a) => <option key={a.id} value={a.id}>{archiveName(a, getAdminLang())}</option>)}
        </select>
        {tabBtn("status", tr("Публикация и история"))}
        {tabBtn("import", tr("Импорт CSV"))}
        {tabBtn("links", tr("Совпадения между архивами ({0})", [links.filter((l) => l.status === "suggested").length]))}
        {tabBtn("coords", tr("Координаты и названия"))}
        {tabBtn("issues", tr("Замечания ({0})", [issues.filter((i) => i.status === "open").length]))}
        {tabBtn("records", tr("Кавказ: записи"))}
        <span className="ml-auto flex gap-1">
          <Button size="sm" variant="outline" onClick={exportCsv}><Download className="mr-1 h-3.5 w-3.5" />CSV</Button>
          <Button size="sm" variant="outline" onClick={exportGeo}><Download className="mr-1 h-3.5 w-3.5" />GeoJSON</Button>
        </span>
      </div>
      {!isAdmin && <p className="rounded-md border border-border bg-muted/40 p-2 text-xs text-muted-foreground">{tr("Изменять данные архивов могут только администраторы. Вам доступен просмотр.")}</p>}

      {section === "status" && (
        <div className="space-y-4">
          <div className="overflow-hidden rounded-lg border border-border">
            {archives.map((a) => (
              <div key={a.id} className="flex flex-wrap items-center gap-3 border-b border-border px-3 py-2 last:border-b-0">
                <div className="min-w-0 flex-1">
                  <div className="font-medium">{archiveName(a, getAdminLang())} <span className="text-xs text-muted-foreground">({a.id})</span></div>
                  <div className="text-xs text-muted-foreground">{a.name_en} · {a.name_ka}{a.name_hy ? ` · ${a.name_hy}` : ""}</div>
                </div>
                <select value={a.publication_status} disabled={!isAdmin} onChange={(e) => setStatus(a.id, e.target.value)} aria-label={tr("Статус публикации: {0}", [archiveName(a, getAdminLang())])} className="rounded-md border border-border bg-background px-2 py-1 text-xs">
                  {Object.entries(STATUS_LABEL).map(([k, v]) => <option key={k} value={k}>{tr(v)}</option>)}
                </select>
              </div>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">{tr("Посетители видят данные архива только в статусе «Опубликован». Администраторы и редакторы видят их всегда.")}</p>
          <div>
            <h3 className="mb-1 font-semibold">{tr("Сводка:")} {((a) => (a ? archiveName(a, getAdminLang()) : ""))(archives.find((a) => a.id === archiveId))}</h3>
            <p className="text-xs text-muted-foreground">{tr("Карточек мест:")} {mine.length} {tr("· с координатами:")} {mine.filter((p) => p.lat != null).length} {tr("· без координат:")} {mine.filter((p) => p.lat == null).length} {tr("· без дат:")} {mine.filter((p) => !p.years).length} {tr("· подтверждено координат:")} {mine.filter((p) => p.coord_verified).length}</p>
          </div>
          <div>
            <h3 className="mb-1 font-semibold">{tr("История импортов")}</h3>
            <ul className="space-y-1 text-xs">
              {runs.map((r) => (<li key={r.id} className="rounded border border-border px-2 py-1">{new Date(r.created_at).toLocaleString("ru-RU")} · {r.archive_id} · {r.file_name} {tr("· новых")} {r.summary?.new ?? 0}{tr(", обновлено")} {r.summary?.updated ?? 0}{tr(", без изменений")} {r.summary?.unchanged ?? 0}{tr(", отклонено")} {r.summary?.rejected ?? 0}</li>))}
              {runs.length === 0 && <li className="text-muted-foreground">{tr("Пока нет записей.")}</li>}
            </ul>
          </div>
        </div>
      )}

      {section === "import" && (
        <div className="space-y-3">
          <p className="text-xs text-muted-foreground">{tr("Загрузите CSV со списком мест (UTF-8, как NAA-places.csv). Повторная загрузка не создаёт дубликатов: совпадающие коды обновляются. Подтверждённые координаты и вручную исправленные поля не перезаписываются.")}</p>
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-border bg-card px-3 py-2 text-xs font-medium hover:bg-accent">
            <Upload className="h-4 w-4" /> {tr("Выбрать файл CSV")}
            <input type="file" accept=".csv,text/csv" className="sr-only" disabled={!isAdmin} onChange={(e) => { const f = e.target.files?.[0]; if (f) onFile(f); e.target.value = ""; }} />
          </label>
          {preview && (
            <div className="rounded-lg border border-border p-3" data-testid="import-preview">
              <div className="font-medium">{preview.fileName}</div>
              <div className="mt-1 grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
                <div className="rounded bg-muted p-2">{tr("Новых:")} <b>{preview.fresh.length}</b></div>
                <div className="rounded bg-muted p-2">{tr("Обновится:")} <b>{preview.updated.length}</b></div>
                <div className="rounded bg-muted p-2">{tr("Без изменений:")} <b>{preview.unchanged}</b></div>
                <div className="rounded bg-muted p-2">{tr("Отклонено:")} <b>{preview.rejected.length}</b></div>
              </div>
              {preview.updated.length > 0 && (
                <details className="mt-2 text-xs"><summary className="cursor-pointer">{tr("Что изменится")}</summary>
                  <ul className="mt-1 max-h-48 space-y-0.5 overflow-y-auto">{preview.updated.slice(0, 100).map((u) => <li key={String(u["id"])}>{String(u["id"])}: {Object.keys(u).filter((k) => k !== "id").join(", ")}</li>)}</ul>
                </details>
              )}
              {preview.rejected.length > 0 && (
                <details className="mt-2 text-xs" open><summary className="cursor-pointer text-destructive">{tr("Отклонённые строки")}</summary>
                  <ul className="mt-1 max-h-48 space-y-0.5 overflow-y-auto">{preview.rejected.slice(0, 100).map((r) => <li key={r.line}>{tr("строка")} {r.line}: {r.reason}</li>)}</ul>
                </details>
              )}
              <div className="mt-3 flex gap-2">
                <Button size="sm" disabled={busy || !isAdmin || (preview.fresh.length === 0 && preview.updated.length === 0)} onClick={applyImport}>{tr("Применить импорт")}</Button>
                <Button size="sm" variant="ghost" onClick={() => setPreview(null)}>{tr("Отмена")}</Button>
              </div>
            </div>
          )}
        </div>
      )}

      {section === "links" && (
        <div className="space-y-2">
          <div className="flex flex-wrap gap-1">
            {["suggested", "verified", "rejected", "all"].map((s) => (
              <button key={s} onClick={() => setLinkFilter(s)} className={"rounded-md px-2.5 py-1 text-xs " + (linkFilter === s ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground")}>{s === "all" ? tr("Все") : tr(LINK_LABEL[s] ?? s)} ({s === "all" ? links.length : links.filter((l) => l.status === s).length})</button>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">{tr("Совпадения предложены по близости (до 5 км) и сходству названий. На карте как совпадение показываются только подтверждённые; записи архивов при этом не объединяются.")}</p>
          <div className="overflow-hidden rounded-lg border border-border">
            {shownLinks.map((l) => {
              const p = byKey.get(l.place_key); const o = l.other_snapshot ?? {};
              return (
                <div key={l.id} className="grid grid-cols-1 gap-2 border-b border-border px-3 py-2 text-xs last:border-b-0 sm:grid-cols-[1fr_1fr_auto]">
                  <div><div className="font-medium">{tr("НАА ·")} {p?.settlement_ru} <span className="text-muted-foreground">({p?.place_id})</span></div><div className="text-muted-foreground">{p?.uezd_ru} {tr("уезд ·")} {p?.years || tr("без дат")}</div><div className="text-muted-foreground">{p?.aliases}</div></div>
                  <div><div className="font-medium">{tr("НАГ ·")} {o.settlement?.ru} <span className="text-muted-foreground">(#{l.other_feature_id})</span></div><div className="text-muted-foreground">{o.region?.ru}{o.uezd?.ru ? ` · ${o.uezd.ru}` : ""} · {o.years}</div><div className="text-muted-foreground">{o.church?.ru}</div></div>
                  <div className="flex items-center gap-1.5">
                    <span className="tabular-nums text-muted-foreground">{l.distance_km} {tr("км ·")} {Math.round(Number(l.score ?? 0) * 100)}%</span>
                    <span className="rounded bg-muted px-1.5 py-0.5">{tr(LINK_LABEL[l.status] ?? l.status)}</span>
                    {isAdmin && l.status !== "verified" && <Button size="sm" variant="outline" className="h-7 px-2" onClick={() => setLink(l.id, "verified")} aria-label={tr("Подтвердить")}><Check className="h-3.5 w-3.5" /></Button>}
                    {isAdmin && l.status !== "rejected" && <Button size="sm" variant="outline" className="h-7 px-2" onClick={() => setLink(l.id, "rejected")} aria-label={tr("Отклонить")}><X className="h-3.5 w-3.5" /></Button>}
                    {isAdmin && l.status !== "suggested" && <Button size="sm" variant="ghost" className="h-7 px-2" onClick={() => setLink(l.id, "suggested")} aria-label={tr("Вернуть в предложенные")}><RotateCcw className="h-3.5 w-3.5" /></Button>}
                  </div>
                </div>
              );
            })}
            {shownLinks.length === 0 && <div className="p-3 text-xs text-muted-foreground">{tr("Нет записей.")}</div>}
          </div>
        </div>
      )}

      {section === "coords" && (
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-1">
            {["manual", "auto", "review", "multiple", "missing", "verified", "all"].map((s) => (
              <button key={s} onClick={() => setCoordFilterV(s)} className={"rounded-md px-2.5 py-1 text-xs " + (coordFilterV === s ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground")}>{s === "all" ? tr("Все") : A.coordClass[s]} ({s === "all" ? mine.length : classCounts[s] ?? 0})</button>
            ))}
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={tr("Поиск по названию или коду")} aria-label={tr("Поиск места")} className="ml-auto w-56 rounded-md border border-border bg-background px-2 py-1 text-xs" />
          </div>
          <div className="overflow-hidden rounded-lg border border-border">
            {shownPlaces.map((p) => {
              const c = placeCoords(p);
              return (
                <div key={p.id} className="border-b border-border last:border-b-0">
                  <button onClick={() => openPlace(p)} className="flex w-full flex-wrap items-center gap-2 px-3 py-2 text-left text-xs hover:bg-accent">
                    <span className="font-medium">{p.settlement_ru}</span><span className="text-muted-foreground">{p.place_id} · {p.uezd_ru} · {p.region_ru}</span>
                    <span className="ml-auto tabular-nums text-muted-foreground">{c ? `${c[1].toFixed(4)}, ${c[0].toFixed(4)}` : "—"}</span>
                    <span className="rounded bg-muted px-1.5 py-0.5">{A.coordClass[coordClass(p)]}</span>
                  </button>
                  {openKey === p.id && (
                    <div className="space-y-2 bg-muted/30 px-3 py-2 text-xs">
                      <div className="grid gap-2 sm:grid-cols-2">
                        {(["settlement_ru", "settlement_en", "aliases", "years", "archive_refs"] as const).map((f) => (
                          <label key={f} className={f === "archive_refs" ? "sm:col-span-2" : ""}>
                            <span className="text-muted-foreground">{{ settlement_ru: tr("Название (рус.)"), settlement_en: tr("Название (лат.)"), aliases: tr("Другие названия (через |)"), years: tr("Годы (интервалы через запятую)"), archive_refs: tr("Архивные шифры") }[f]}{p.manual_fields?.includes(f) ? tr(" · исправлено вручную") : ""}</span>
                            <input value={edit[f] ?? ""} disabled={!isAdmin} onChange={(e) => setEdit((s) => ({ ...s, [f]: e.target.value }))} className="mt-0.5 w-full rounded-md border border-border bg-background px-2 py-1" />
                          </label>
                        ))}
                      </div>
                      {isAdmin && <Button size="sm" variant="outline" onClick={() => saveEdit(p)}>{tr("Сохранить поля")}</Button>}
                      <div className="flex flex-wrap items-end gap-2 border-t border-border pt-2">
                        <label>{tr("Широта")}<input value={edit["lat"] ?? ""} onChange={(e) => setEdit((s) => ({ ...s, lat: e.target.value }))} className="mt-0.5 block w-28 rounded-md border border-border bg-background px-2 py-1" /></label>
                        <label>{tr("Долгота")}<input value={edit["lon"] ?? ""} onChange={(e) => setEdit((s) => ({ ...s, lon: e.target.value }))} className="mt-0.5 block w-28 rounded-md border border-border bg-background px-2 py-1" /></label>
                        {isAdmin && <Button size="sm" onClick={() => { const la = Number(edit["lat"]), lo = Number(edit["lon"]); if (!edit["lat"] || !edit["lon"] || !Number.isFinite(la) || !Number.isFinite(lo) || Math.abs(la) > 90 || Math.abs(lo) > 180 || (la === 0 && lo === 0)) return toast.error(tr("Проверьте координаты")); verifyCoords(p, la, lo); }}>{tr("Подтвердить эти координаты")}</Button>}
                        {isAdmin && p.coord_verified && <Button size="sm" variant="ghost" onClick={() => patchPlace(p.id, { coord_verified: false, verified_lat: null, verified_lon: null })}>{tr("Снять подтверждение")}</Button>}
                        {c && <a className="inline-flex items-center gap-1 text-primary hover:underline" target="_blank" rel="noreferrer" href={`https://www.openstreetmap.org/?mlat=${c[1]}&mlon=${c[0]}#map=13/${c[1]}/${c[0]}`}>{tr("Открыть на карте")} <ExternalLink className="h-3 w-3" /></a>}
                      </div>
                      <p className="text-muted-foreground">{tr("Исходные координаты из файла сохраняются:")} {p.lat != null ? `${p.lat}, ${p.lon}` : tr("нет")} ({p.geo_status}).</p>
                      {cands.length > 0 && (
                        <div>
                          <div className="mb-1 font-medium">{tr("Кандидаты GeoNames")}</div>
                          <ul className="space-y-1">
                            {cands.map((cd) => (
                              <li key={cd.id} className="flex flex-wrap items-center gap-2 rounded border border-border bg-background px-2 py-1">
                                <span className="font-medium">{cd.name}</span><span className="text-muted-foreground">{cd.admin1} · {cd.class_code} · {cd.lat}, {cd.lon}{cd.selected ? tr(" · выбран в файле") : ""}</span>
                                <a className="text-primary hover:underline" href={cd.source_url} target="_blank" rel="noreferrer">GeoNames</a>
                                <a className="text-primary hover:underline" href={`https://www.openstreetmap.org/?mlat=${cd.lat}&mlon=${cd.lon}#map=13/${cd.lat}/${cd.lon}`} target="_blank" rel="noreferrer">{tr("карта")}</a>
                                {isAdmin && cd.lat != null && <Button size="sm" variant="outline" className="ml-auto h-6 px-2" onClick={async () => { await verifyCoords(p, cd.lat, cd.lon); await supabase.from("archive_candidates").update({ status: "approved" }).eq("id", cd.id); }}>{tr("Принять")}</Button>}
                                {isAdmin && <Button size="sm" variant="ghost" className="h-6 px-2" onClick={async () => { await supabase.from("archive_candidates").update({ status: "rejected" }).eq("id", cd.id); setCands((cs) => cs.map((x) => (x.id === cd.id ? { ...x, status: "rejected" } : x))); }}>{cd.status === "rejected" ? tr("Отклонён") : tr("Отклонить")}</Button>}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
            {shownPlaces.length === 0 && <div className="p-3 text-xs text-muted-foreground">{tr("Нет записей.")}</div>}
          </div>
          <p className="text-xs text-muted-foreground">{tr("Показаны первые 80 записей; уточните поиск.")}</p>
        </div>
      )}

      {section === "records" && <ArchiveRecordsAdmin isAdmin={isAdmin} archives={archives} places={places} onChanged={() => { void load(); }} />}

      {section === "issues" && (
        <div className="overflow-hidden rounded-lg border border-border">
          {issues.map((i) => (
            <div key={i.id} className={"flex flex-wrap items-center gap-2 border-b border-border px-3 py-1.5 text-xs last:border-b-0 " + (i.status !== "open" ? "opacity-50" : "")}>
              <span className="font-medium">{byKey.get(i.place_key)?.settlement_ru ?? "—"}</span>
              <span className="text-muted-foreground">{String(i.record_key ?? "").replace(/^[A-Z]+:/, "")} · {i.field}: {i.value}</span>
              <span className="min-w-0 flex-1">{i.comment}</span>
              {isAdmin && <Button size="sm" variant="ghost" className="h-6 px-2" onClick={async () => { const st = i.status === "open" ? "resolved" : "open"; const { error } = await supabase.from("archive_issues").update({ status: st }).eq("id", i.id); if (error) return toast.error(error.message); setIssues((xs) => xs.map((x) => (x.id === i.id ? { ...x, status: st } : x))); }}>{i.status === "open" ? tr("Решено") : tr("Вернуть")}</Button>}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
