import { getAdminLang, tr } from "@/lib/adminI18n";
import { useCallback, useEffect, useMemo, useState } from "react";
import Papa from "papaparse";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { readAllRows } from "@/lib/paginatedRows";
import { archiveName, isRecordsArchive, type ArchiveInfo, type ArchivePlace } from "@/lib/archives";
import {
  CAUCASUS_PACKAGE, RECORD_COLUMNS, countCases, planRecordImport, safeHttps, summarizePlace, yearKind,
  type ArchiveRecord, type ImportPlan,
} from "@/lib/archiveRecords";
import { Download, Upload, ExternalLink } from "lucide-react";

const REVIEW_LABEL: Record<string, string> = {
  description_only: "Известно только по описанию", check_source: "Сверить с источником", check_dates: "Сверить даты",
};
interface Lead { id: number; collection: string; archive_ref: string; reason: string; description: string; years: string; source_url: string }

function download(name: string, text: string) {
  const url = URL.createObjectURL(new Blob(["\uFEFF" + text], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
const parseCsv = (file: File) => new Promise<Array<Record<string, string>>>((resolve, reject) => {
  Papa.parse<Record<string, string>>(file, {
    header: true, skipEmptyLines: true, encoding: "utf-8",
    transformHeader: (h) => h.replace(/^\uFEFF/, "").trim(),
    complete: (res) => resolve(res.data), error: (e) => reject(e),
  });
});

/** Register-level package: switch, repeatable import with preview, leads and rows for manual check. */
export function ArchiveRecordsAdmin({
  isAdmin, archives, places, onChanged,
}: { isAdmin: boolean; archives: ArchiveInfo[]; places: ArchivePlace[]; onChanged: () => void }) {
  const pkg = useMemo(() => archives.filter((a) => isRecordsArchive(a) && a.source_info?.package === CAUCASUS_PACKAGE), [archives]);
  const [records, setRecords] = useState<ArchiveRecord[] | null>(null);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [plan, setPlan] = useState<(ImportPlan & { fileName: string }) | null>(null);
  const [version, setVersion] = useState(() => `v-${new Date().toISOString().slice(0, 10)}`);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const [r, l] = await Promise.all([
      readAllRows<ArchiveRecord>((from, to) => supabase.from("archive_records").select(RECORD_COLUMNS).order("id").range(from, to) as any),
      supabase.from("archive_leads").select("id,collection,archive_ref,reason,description,years,source_url").order("id").limit(1000),
    ]);
    setRecords(r); setLeads((l.data ?? []) as Lead[]);
  }, []);
  useEffect(() => { load().catch((e) => toast.error(String(e.message ?? e))); }, [load]);

  const published = pkg.filter((a) => a.publication_status === "published").length;
  const setPackage = async (status: "published" | "under_review") => {
    setBusy(true);
    const { error } = await supabase.from("archives").update({ publication_status: status }).in("id", pkg.map((a) => a.id));
    setBusy(false);
    if (error) return toast.error(error.message);
    toast.success(status === "published" ? tr("Пакет опубликован") : tr("Пакет скрыт от посетителей")); onChanged();
  };

  const onFile = async (file: File) => {
    if (!records) return;
    try {
      const rows = await parseCsv(file);
      const p = planRecordImport(rows, records, {
        archiveIds: new Map(pkg.map((a) => [a.short_ru, a.id])), version: version.trim() || "v", pkg: CAUCASUS_PACKAGE,
      }, new Set(places.map((x) => x.id)));
      setPlan({ ...p, fileName: file.name });
    } catch (e) { toast.error(String((e as Error).message ?? e)); }
  };

  const apply = async () => {
    if (!plan || !records) return;
    setBusy(true);
    try {
      const rows = [...plan.fresh, ...plan.changed];
      for (let i = 0; i < rows.length; i += 400) {
        const { error } = await supabase.from("archive_records").upsert(rows.slice(i, i + 400) as any, { onConflict: "id" });
        if (error) throw error;
      }
      // Refresh the map summary of every place the import touched (manual edits and verified coordinates stay).
      const merged = new Map(records.map((r) => [r.id, r]));
      for (const r of rows) merged.set(r.id, r);
      const touched = new Set(rows.map((r) => r.place_key).filter((k): k is string => !!k));
      const byPlace = new Map<string, ArchiveRecord[]>();
      for (const r of merged.values()) if (r.place_key && touched.has(r.place_key)) (byPlace.get(r.place_key) ?? byPlace.set(r.place_key, []).get(r.place_key)!).push(r);
      for (const [key, list] of byPlace) {
        const manual = new Set(places.find((p) => p.id === key)?.manual_fields ?? []);
        const patch = Object.fromEntries(Object.entries(summarizePlace(list)).filter(([k]) => !manual.has(k)));
        const { error } = await supabase.from("archive_places").update(patch as any).eq("id", key);
        if (error) throw error;
      }
      const { data: { user } } = await supabase.auth.getUser();
      const main = rows[0]?.archive_id ?? pkg[0]?.id;
      if (main) await supabase.from("archive_import_runs").insert({
        archive_id: main, file_name: plan.fileName, created_by: user?.id ?? null,
        summary: { new: plan.fresh.length, updated: plan.changed.length, unchanged: plan.unchanged, rejected: plan.rejected.length, duplicates: plan.duplicates.length, version },
      });
      toast.success(tr("Импорт применён: новых {0}, обновлено {1}", [plan.fresh.length, plan.changed.length]));
      setPlan(null); await load(); onChanged();
    } catch (e) { toast.error(String((e as Error).message ?? e)); }
    finally { setBusy(false); }
  };

  const manual = useMemo(() => (records ?? []).filter((r) => r.review !== "description_only" || yearKind(r.year_status) === "warn"), [records]);
  const reviewCounts = useMemo(() => {
    const m: Record<string, number> = {};
    for (const r of records ?? []) m[r.review] = (m[r.review] ?? 0) + 1;
    return m;
  }, [records]);
  const exportManual = () => download("caucasus-manual-check.csv", Papa.unparse(manual.map((r) => ({
    record_id: r.id, archive: archives.find((a) => a.id === r.archive_id)?.short_ru ?? r.archive_id, settlement_ru: r.settlement_ru, church_ru: r.church_ru,
    years: r.years, year_status: r.year_status, events: r.events, archive_ref: r.archive_ref, review: r.review, notes: r.notes, source_url: r.source_url,
  }))));

  const lang = getAdminLang();
  return (
    <div className="space-y-5">
      <div className="rounded-lg border border-border p-3">
        <h3 className="font-semibold">{tr("Пакет «Кавказ. Метрические книги»")}</h3>
        <p className="mt-1 text-xs text-muted-foreground">
          {tr("Архивов в пакете: {0}, опубликовано: {1}.", [pkg.length, published])}{" "}
          {records ? tr("Записей: {0}, разных шифров дел: {1}, мест: {2}.", [records.length, countCases(records), places.filter((p) => pkg.some((a) => a.id === p.archive_id)).length]) : tr("Загрузка…")}
        </p>
        <p className="mt-1 text-xs text-muted-foreground">{tr("Пакет включается и выключается целиком, остальные слои карты при этом не меняются. Записи не удаляются.")}</p>
        <div className="mt-2 flex flex-wrap gap-2">
          <Button size="sm" disabled={!isAdmin || busy || published === pkg.length} onClick={() => setPackage("published")}>{tr("Опубликовать весь пакет")}</Button>
          <Button size="sm" variant="outline" disabled={!isAdmin || busy || published === 0} onClick={() => setPackage("under_review")}>{tr("Скрыть весь пакет от посетителей")}</Button>
        </div>
        <ul className="mt-2 grid gap-x-4 text-xs sm:grid-cols-2">
          {pkg.map((a) => (
            <li key={a.id} className="flex justify-between gap-2 border-b border-border/60 py-0.5">
              <span className="min-w-0 truncate">{archiveName(a, lang)}</span>
              <span className="shrink-0 tabular-nums text-muted-foreground">{(records ?? []).filter((r) => r.archive_id === a.id).length}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="rounded-lg border border-border p-3">
        <h3 className="font-semibold">{tr("Импорт записей (предпросмотр)")}</h3>
        <p className="mt-1 text-xs text-muted-foreground">{tr("CSV в формате Caucasus-registers: строки сопоставляются по record_id. Новые добавляются, изменённые обновляются, ничего не удаляется. Повторная загрузка того же файла ничего не меняет.")}</p>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <label className="text-xs text-muted-foreground">{tr("Версия набора")}
            <input value={version} onChange={(e) => setVersion(e.target.value)} className="ml-1.5 w-40 rounded-md border border-border bg-background px-2 py-1 text-xs" />
          </label>
          <label className={"inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-border bg-background px-3 py-1.5 text-xs font-medium hover:bg-accent " + (!isAdmin || !records ? "pointer-events-none opacity-50" : "")}>
            <Upload className="h-3.5 w-3.5" /> {tr("Выбрать CSV")}
            <input type="file" accept=".csv,text/csv" className="sr-only" disabled={!isAdmin || !records}
              onChange={(e) => { const f = e.target.files?.[0]; if (f) void onFile(f); e.target.value = ""; }} />
          </label>
        </div>
        {plan && (
          <div className="mt-3 space-y-2 text-xs" data-testid="records-import-preview">
            <p className="font-medium">{plan.fileName}: {tr("новых {0}, изменённых {1}, без изменений {2}, отклонено {3}, возможных дублей {4}", [plan.fresh.length, plan.changed.length, plan.unchanged, plan.rejected.length, plan.duplicates.length])}</p>
            {plan.duplicates.length > 0 && (
              <details className="rounded border border-amber-500/40 bg-amber-500/5 p-2">
                <summary className="cursor-pointer font-medium">{tr("Возможные дубли ({0})", [plan.duplicates.length])}</summary>
                <ul className="mt-1 max-h-40 space-y-0.5 overflow-y-auto">{plan.duplicates.slice(0, 200).map((d) => <li key={d.id}>{d.id} = {d.sameAs} · {d.archive_ref}</li>)}</ul>
              </details>
            )}
            {plan.rejected.length > 0 && (
              <details className="rounded border border-destructive/40 bg-destructive/5 p-2">
                <summary className="cursor-pointer font-medium">{tr("Отклонённые строки ({0})", [plan.rejected.length])}</summary>
                <ul className="mt-1 max-h-40 space-y-0.5 overflow-y-auto">{plan.rejected.slice(0, 200).map((d) => <li key={d.line}>{tr("строка {0}", [d.line])}: {d.reason}</li>)}</ul>
              </details>
            )}
            {(plan.fresh.length > 0 || plan.changed.length > 0) && (
              <details className="rounded border border-border p-2">
                <summary className="cursor-pointer font-medium">{tr("Что изменится (первые 50)")}</summary>
                <ul className="mt-1 max-h-48 space-y-0.5 overflow-y-auto">
                  {[...plan.fresh.map((r) => ["+", r] as const), ...plan.changed.map((r) => ["~", r] as const)].slice(0, 50).map(([m, r]) => (
                    <li key={r.id}><span className="font-mono">{m}</span> {r.settlement_ru || "—"} · {r.years || "—"} · {r.archive_ref}</li>
                  ))}
                </ul>
              </details>
            )}
            <div className="flex gap-2">
              <Button size="sm" disabled={busy || (plan.fresh.length === 0 && plan.changed.length === 0)} onClick={apply}>{tr("Применить импорт")}</Button>
              <Button size="sm" variant="outline" disabled={busy} onClick={() => setPlan(null)}>{tr("Отмена")}</Button>
            </div>
          </div>
        )}
      </div>

      <div className="rounded-lg border border-border p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-semibold">{tr("Строки для ручной сверки ({0})", [manual.length])}</h3>
          <Button size="sm" variant="outline" disabled={!manual.length} onClick={exportManual}><Download className="mr-1 h-3.5 w-3.5" />CSV</Button>
        </div>
        <p className="mt-1 text-xs text-muted-foreground">
          {Object.entries(reviewCounts).map(([k, n]) => `${tr(REVIEW_LABEL[k] ?? k)}: ${n}`).join(" · ")}
        </p>
        <p className="mt-1 text-xs text-muted-foreground">{tr("Ни одна запись не считается сверенной с подлинником.")}</p>
        <ul className="mt-2 max-h-72 space-y-1 overflow-y-auto text-xs">
          {manual.slice(0, 150).map((r) => (
            <li key={r.id} className="rounded border border-border px-2 py-1">
              <span className="font-medium">{r.settlement_ru || "—"}</span> · {r.years || tr("без дат")} · {r.archive_ref}
              <span className="text-muted-foreground"> · {tr(REVIEW_LABEL[r.review] ?? r.review)}{r.notes ? ` · ${r.notes}` : ""}</span>
            </li>
          ))}
        </ul>
        {manual.length > 150 && <p className="mt-1 text-xs text-muted-foreground">{tr("Показаны первые 150; полный список — в CSV.")}</p>}
      </div>

      <div className="rounded-lg border border-border p-3">
        <h3 className="font-semibold">{tr("Наводки для проверки источников ({0})", [leads.length])}</h3>
        <p className="mt-1 text-xs text-muted-foreground">{tr("Наводки не создают дел и точек на карте: это ссылки, которые стоит проверить.")}</p>
        <ul className="mt-2 max-h-72 space-y-1 overflow-y-auto text-xs">
          {leads.map((l) => {
            const url = safeHttps(l.source_url);
            return (
              <li key={l.id} className="rounded border border-border px-2 py-1">
                <span className="font-medium">{l.archive_ref}</span> · {l.description}{l.years ? ` · ${l.years}` : ""}
                <span className="text-muted-foreground"> · {l.collection} · {l.reason}</span>
                {url && <a href={url} target="_blank" rel="noopener noreferrer" className="ml-1 inline-flex items-center gap-0.5 text-primary hover:underline">{tr("источник")} <ExternalLink className="h-3 w-3" /></a>}
              </li>
            );
          })}
          {leads.length === 0 && <li className="text-muted-foreground">{tr("Пока нет записей.")}</li>}
        </ul>
      </div>
    </div>
  );
}
