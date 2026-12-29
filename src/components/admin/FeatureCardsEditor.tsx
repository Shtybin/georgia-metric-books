import { tr } from "@/lib/adminI18n";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { EditableMiniMap } from "@/components/map/EditableMiniMap";
import {
  applyOverrides,
  emptyFeatureData,
  featureToData,
  validateFeatureData,
  type FeatureData,
  type FeatureOverride,
  type ValidationIssue,
} from "@/lib/featureOverrides";
import { Pencil, Trash2, Plus, Eye, EyeOff, RotateCcw, Save, X as XIcon, AlertTriangle, Download, Upload } from "lucide-react";
import { FeatureImportDialog } from "./FeatureImportDialog";
import { readAllRows } from "@/lib/paginatedRows";

type BaseFeature = GeoJSON.Feature<GeoJSON.Point, any>;
type FC = GeoJSON.FeatureCollection<GeoJSON.Point, any>;

interface EffectiveRow {
  /** Original geojson id, or null for new additions */
  feature_id: number | null;
  /** Synthetic key for React */
  key: string;
  data: FeatureData;
  override: FeatureOverride | null;
  source: "original" | "added" | "edited" | "deleted";
}

export function FeatureCardsEditor() {
  const [base, setBase] = useState<FC | null>(null);
  const [overrides, setOverrides] = useState<FeatureOverride[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | "drafts" | "published" | "deleted">("all");
  const [editing, setEditing] = useState<EffectiveRow | null>(null);
  const [creating, setCreating] = useState(false);
  const [importing, setImporting] = useState(false);

  // Load base + overrides
  useEffect(() => {
    let mounted = true;
    (async () => {
      setLoading(true);
      const [baseRes, ovRes] = await Promise.all([
        fetch("/data/parishes.geojson", { cache: "no-cache" }).then((r) => r.json() as Promise<FC>),
        readAllRows((from, to) => supabase
          .from("feature_overrides")
          .select("id, feature_id, action, data, published, notes, created_at, updated_at")
          .order("updated_at", { ascending: false })
          .order("id", { ascending: true })
          .range(from, to)),
      ]);
      if (!mounted) return;
      setBase(baseRes);
      setOverrides(ovRes as unknown as FeatureOverride[]);
      setLoading(false);
    })();
    return () => {
      mounted = false;
    };
  }, []);

  async function reloadOverrides() {
    try {
    const data = await readAllRows((from, to) => supabase
      .from("feature_overrides")
      .select("id, feature_id, action, data, published, notes, created_at, updated_at")
      .order("updated_at", { ascending: false })
      .order("id", { ascending: true })
      .range(from, to));
    setOverrides((data as unknown as FeatureOverride[]) || []);
    } catch (error) { alert(error instanceof Error ? error.message : String(error)); }
  }

  // Merge a possibly-partial override.data onto a full-shaped fallback so
  // downstream renderers can safely read d.settlement.ru etc. Older overrides
  // may miss keys (settlement/uezd/region/church/yearsRaw) and crash RowCard.
  function normalizeData(
    partial: FeatureData | null | undefined,
    fallback: FeatureData,
  ): FeatureData {
    if (!partial) return fallback;
    const ml = (a: any, b: any) => ({
      ru: a?.ru ?? b?.ru ?? "",
      en: a?.en ?? b?.en ?? "",
      ka: a?.ka ?? b?.ka ?? "",
    });
    return {
      ...fallback,
      ...partial,
      settlement: ml(partial.settlement, fallback.settlement),
      church: ml(partial.church, fallback.church),
      region: ml(partial.region, fallback.region),
      uezd: ml(partial.uezd, fallback.uezd),
      yearsRaw: {
        ru: partial.yearsRaw?.ru ?? fallback.yearsRaw?.ru ?? "",
        en: partial.yearsRaw?.en ?? fallback.yearsRaw?.en ?? "",
        ka: partial.yearsRaw?.ka ?? fallback.yearsRaw?.ka ?? "",
      },
      historicalName: ml(partial.historicalName, fallback.historicalName),
      aliases: ml(partial.aliases, fallback.aliases),
      discrepancyNote: ml(partial.discrepancyNote, fallback.discrepancyNote),
      missingYearsRaw: {
        ru: partial.missingYearsRaw?.ru ?? fallback.missingYearsRaw?.ru ?? "",
        en: partial.missingYearsRaw?.en ?? fallback.missingYearsRaw?.en ?? "",
        ka: partial.missingYearsRaw?.ka ?? fallback.missingYearsRaw?.ka ?? "",
      },
    };
  }

  // Compute effective rows
  const rows: EffectiveRow[] = useMemo(() => {
    if (!base) return [];
    const editById = new Map<number, FeatureOverride>();
    const deleteById = new Map<number, FeatureOverride>();
    const adds: FeatureOverride[] = [];
    for (const o of overrides) {
      if (o.action === "edit" && o.feature_id != null) editById.set(o.feature_id, o);
      else if (o.action === "delete" && o.feature_id != null) deleteById.set(o.feature_id, o);
      else if (o.action === "add") adds.push(o);
    }
    const out: EffectiveRow[] = [];
    for (const f of base.features) {
      const fid = f.id as number;
      const del = deleteById.get(fid);
      const ed = editById.get(fid);
      const baseData = featureToData(f);
      if (del) {
        out.push({
          feature_id: fid,
          key: `f-${fid}`,
          data: normalizeData(ed?.data, baseData),
          override: del,
          source: "deleted",
        });
      } else if (ed) {
        out.push({
          feature_id: fid,
          key: `f-${fid}`,
          data: normalizeData(ed.data, baseData),
          override: ed,
          source: "edited",
        });
      } else {
        out.push({
          feature_id: fid,
          key: `f-${fid}`,
          data: baseData,
          override: null,
          source: "original",
        });
      }
    }
    for (const o of adds) {
      if (!o.data) continue;
      out.push({
        feature_id: null,
        key: `a-${o.id}`,
        data: normalizeData(o.data, emptyFeatureData()),
        override: o,
        source: "added",
      });
    }
    return out;
  }, [base, overrides]);



  const filtered = useMemo(() => {
    const q = search.trim().toLocaleLowerCase();
    return rows
      .filter((r) => {
        if (filter === "drafts") {
          if (!r.override || r.override.published) return false;
        } else if (filter === "published") {
          if (!r.override || !r.override.published) return false;
        } else if (filter === "deleted") {
          if (r.source !== "deleted") return false;
        } else {
          // "all" — show overridden first; only show originals if searching
          if (!q && !r.override) return false;
        }
        if (!q) return true;
        const d = r.data;
        const haystack = [
          d.settlement?.ru, d.settlement?.en, d.settlement?.ka,
          d.region?.ru, d.region?.en, d.region?.ka,
          d.uezd?.ru, d.uezd?.en, d.uezd?.ka,
          d.church?.ru, d.church?.en, d.church?.ka,
        ].filter(Boolean).join(" ").toLocaleLowerCase();

        return haystack.includes(q);
      })
      .slice(0, 200);
  }, [rows, search, filter]);

  return (
    <section className="mx-auto max-w-6xl px-4 py-4">
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <Input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={tr("Поиск по селу, церкви, уезду, региону…")}
          className="max-w-sm"
        />
        <div className="flex gap-1 text-xs">
          {([
            ["all", tr("Изменённые")],
            ["drafts", tr("Черновики")],
            ["published", tr("Опубликовано")],
            ["deleted", tr("Удалённые")],
          ] as const).map(([k, label]) => (
            <button
              key={k}
              onClick={() => setFilter(k)}
              className={
                "rounded-md px-3 py-1 transition-colors " +
                (filter === k
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-muted-foreground hover:bg-accent")
              }
            >
              {label}
            </button>
          ))}
        </div>
        <div className="ml-auto flex gap-1">
          <Button
            size="sm"
            variant="outline"
            onClick={() => exportPublishedGeoJSON(base, overrides, "published")}
            disabled={!base}
            title={tr("Скачать опубликованную карту с учётом правок")}
          >
            <Download className="mr-1 h-4 w-4" /> {tr("Экспорт (опубл.)")}
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => exportPublishedGeoJSON(base, overrides, "all")}
            disabled={!base}
            title={tr("Скачать с учётом всех правок, включая черновики")}
          >
            <Download className="mr-1 h-4 w-4" /> {tr("Экспорт (все)")}
          </Button>
          <Button size="sm" variant="outline" onClick={() => setImporting(true)}>
            <Upload className="mr-1 h-4 w-4" /> {tr("Импорт CSV/Excel")}
          </Button>
          <Button size="sm" onClick={() => setCreating(true)}>
            <Plus className="mr-1 h-4 w-4" /> {tr("Добавить точку")}
          </Button>
        </div>
      </div>
      <p className="mb-3 text-xs text-muted-foreground">
        {tr("Базовых точек:")} {base?.features.length ?? "—"} {tr("· правок:")} {overrides.length}
        {filter === "all" && !search && tr(" · введите поисковый запрос, чтобы увидеть оригинальные карточки")}
      </p>

      {loading ? (
        <p className="text-sm text-muted-foreground">{tr("Загрузка…")}</p>
      ) : filtered.length === 0 ? (
        <p className="text-sm text-muted-foreground">{tr("Ничего не найдено.")}</p>
      ) : (
        <ul className="space-y-2">
          {filtered.map((r) => (
            <RowCard
              key={r.key}
              row={r}
              onEdit={() => setEditing(r)}
              onDeleteToggle={async () => {
                if (r.source === "deleted" && r.override) {
                  // restore: remove the delete override
                  if (!confirm(tr("Восстановить точку?"))) return;
                  const { error } = await supabase
                    .from("feature_overrides")
                    .delete()
                    .eq("id", r.override.id);
                  if (error) return alert(error.message);
                  await reloadOverrides();
                } else if (r.feature_id != null) {
                  if (!confirm(tr("Скрыть эту точку с карты? (Можно отменить)"))) return;
                  const { error } = await supabase.from("feature_overrides").insert({
                    feature_id: r.feature_id,
                    action: "delete",
                    data: null,
                    published: false,
                  });
                  if (error) return alert(error.message);
                  await reloadOverrides();
                } else if (r.override) {
                  // delete the addition entirely
                  if (!confirm(tr("Удалить добавленную точку?"))) return;
                  const { error } = await supabase
                    .from("feature_overrides")
                    .delete()
                    .eq("id", r.override.id);
                  if (error) return alert(error.message);
                  await reloadOverrides();
                }
              }}
              onTogglePublished={async () => {
                if (!r.override) return;
                const { error } = await supabase
                  .from("feature_overrides")
                  .update({ published: !r.override.published })
                  .eq("id", r.override.id);
                if (error) return alert(error.message);
                await reloadOverrides();
              }}
              onRevert={async () => {
                if (!r.override) return;
                if (!confirm(tr("Удалить правку и вернуть оригинальные данные?"))) return;
                const { error } = await supabase
                  .from("feature_overrides")
                  .delete()
                  .eq("id", r.override.id);
                if (error) return alert(error.message);
                await reloadOverrides();
              }}
            />
          ))}
        </ul>
      )}

      {editing && (
        <EditDialog
          row={editing}
          onClose={() => setEditing(null)}
          onSaved={async () => {
            setEditing(null);
            await reloadOverrides();
          }}
        />
      )}
      {creating && (
        <EditDialog
          row={null}
          onClose={() => setCreating(false)}
          onSaved={async () => {
            setCreating(false);
            await reloadOverrides();
          }}
        />
      )}
      <FeatureImportDialog
        open={importing}
        onOpenChange={setImporting}
        onImported={() => { void reloadOverrides(); }}
      />
    </section>
  );
}

function RowCard({
  row,
  onEdit,
  onDeleteToggle,
  onTogglePublished,
  onRevert,
}: {
  row: EffectiveRow;
  onEdit: () => void;
  onDeleteToggle: () => void;
  onTogglePublished: () => void;
  onRevert: () => void;
}) {
  const d = row.data;
  const statusBadge = (() => {
    if (row.source === "deleted") {
      return <Badge tone="destructive">{row.override?.published ? tr("удалено · публично") : tr("удалено · черновик")}</Badge>;
    }
    if (row.source === "added") {
      return <Badge tone="info">{row.override?.published ? tr("новая · публично") : tr("новая · черновик")}</Badge>;
    }
    if (row.source === "edited") {
      return <Badge tone="amber">{row.override?.published ? tr("правка · публично") : tr("правка · черновик")}</Badge>;
    }
    return <Badge tone="muted">{tr("оригинал")}</Badge>;
  })();

  return (
    <li className="rounded-xl border border-border bg-card p-3 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="font-medium">
            {d.settlement?.ru || d.settlement?.en || d.settlement?.ka || "—"}
            <span className="ml-2 text-xs text-muted-foreground">
              {[d.uezd?.ru || d.uezd?.en, d.region?.ru || d.region?.en].filter(Boolean).join(" · ")}
            </span>
            <span className="ml-2">{statusBadge}</span>
          </div>
          {(d.church?.ru || d.church?.en) && (
            <div className="text-xs italic text-muted-foreground">
              {(d.church?.ru || d.church?.en || "").replace(/\|/g, " · ")}
            </div>
          )}
          <div className="mt-1 flex flex-wrap gap-x-3 text-xs tabular-nums text-muted-foreground">
            <span>id {row.feature_id ?? tr("новый")}</span>
            <span>lat {typeof d.lat === "number" ? d.lat.toFixed(4) : "—"}, lon {typeof d.lon === "number" ? d.lon.toFixed(4) : "—"}</span>
            {d.yearsRaw?.ru && <span>{d.yearsRaw.ru}</span>}
          </div>

        </div>
        <div className="flex shrink-0 flex-wrap gap-1">
          {row.override && (
            <Button size="sm" variant="outline" onClick={onTogglePublished}>
              {row.override.published ? <><EyeOff className="mr-1 h-3.5 w-3.5" /> {tr("Снять")}</> : <><Eye className="mr-1 h-3.5 w-3.5" /> {tr("Опубликовать")}</>}
            </Button>
          )}
          {row.source !== "deleted" && (
            <Button size="sm" variant="outline" onClick={onEdit}>
              <Pencil className="mr-1 h-3.5 w-3.5" /> {tr("Править")}
            </Button>
          )}
          {row.source === "edited" && (
            <Button size="sm" variant="ghost" onClick={onRevert} title={tr("Вернуть оригинал")}>
              <RotateCcw className="h-3.5 w-3.5" />
            </Button>
          )}
          <Button size="sm" variant="ghost" onClick={onDeleteToggle}>
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
    </li>
  );
}

function Badge({ children, tone }: { children: React.ReactNode; tone: "muted" | "amber" | "info" | "destructive" }) {
  const cls = {
    muted: "bg-muted text-muted-foreground",
    amber: "bg-amber-500/15 text-amber-700 dark:text-amber-300",
    info: "bg-primary/15 text-primary",
    destructive: "bg-destructive/15 text-destructive",
  }[tone];
  return <span className={"inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-medium " + cls}>{children}</span>;
}

function EditDialog({
  row,
  onClose,
  onSaved,
}: {
  row: EffectiveRow | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [data, setData] = useState<FeatureData>(() => row?.data ?? emptyFeatureData());
  const [publish, setPublish] = useState<boolean>(() => row?.override?.published ?? false);
  const [saving, setSaving] = useState(false);
  const [showAllIssues, setShowAllIssues] = useState(false);

  const issues = useMemo<ValidationIssue[]>(() => validateFeatureData(data), [data]);
  const errors = issues.filter((i) => i.severity === "error");
  const warnings = issues.filter((i) => i.severity === "warning");
  const errFields = new Set(errors.map((i) => i.field));
  const warnFields = new Set(warnings.map((i) => i.field));
  const fieldClass = (f: ValidationIssue["field"]) =>
    errFields.has(f)
      ? "border-destructive focus-visible:ring-destructive"
      : warnFields.has(f)
        ? "border-amber-500 focus-visible:ring-amber-500"
        : "";

  function setLang(
    field: "settlement" | "church" | "region" | "uezd" | "historicalName" | "aliases" | "discrepancyNote",
    lang: "ru" | "en" | "ka",
    value: string,
  ) {
    setData((d) => {
      const cur = (d as any)[field] ?? { ru: "", en: "", ka: "" };
      return { ...d, [field]: { ...cur, [lang]: value } };
    });
  }

  async function save() {
    if (errors.length > 0) {
      setShowAllIssues(true);
      return;
    }
    setSaving(true);
    try {
      if (row?.override) {
        // Update existing override
        const { error } = await supabase
          .from("feature_overrides")
          .update({ data: data as any, published: publish })
          .eq("id", row.override.id);
        if (error) throw error;
      } else if (row && row.feature_id != null) {
        // Create new edit override for an existing feature
        const { error } = await supabase.from("feature_overrides").insert({
          feature_id: row.feature_id,
          action: "edit",
          data: data as any,
          published: publish,
        });
        if (error) throw error;
      } else {
        // Brand-new addition
        const { error } = await supabase.from("feature_overrides").insert({
          feature_id: null,
          action: "add",
          data: data as any,
          published: publish,
        });
        if (error) throw error;
      }
      onSaved();
    } catch (e: any) {
      alert(e.message ?? String(e));
    } finally {
      setSaving(false);
    }
  }

  const title = !row
    ? tr("Новая точка")
    : row.feature_id != null
      ? tr("Правка точки #{0}", [row.feature_id])
      : tr("Правка добавленной точки");

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>

        <div className="grid gap-4">
          <FieldGroup label={tr("Село")} field="settlement" data={data} setLang={setLang} />
          <FieldGroup label={tr("Уезд")} field="uezd" data={data} setLang={setLang} />
          <FieldGroup label={tr("Регион")} field="region" data={data} setLang={setLang} />
          <FieldGroup label={tr("Церковь")} field="church" data={data} setLang={setLang} />
          <FieldGroup
            label={tr("Историческое название (бывш. …)")}
            field="historicalName"
            data={data}
            setLang={setLang}
          />
          <FieldGroup
            label={tr("Бывшие / альтернативные названия (через запятую) — попадают в поиск")}
            field="aliases"
            data={data}
            setLang={setLang}
            placeholder={tr("напр.: Ахалкалаки, Akhalkalaki")}
          />
          <FieldGroup
            label={tr("Заметка о расхождении (уезд / атрибуция)")}
            field="discrepancyNote"
            data={data}
            setLang={setLang}
          />

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-muted-foreground">{tr("Годы (текстом)")}</label>
              <Input
                value={data.yearsRaw.ru}
                onChange={(e) => setData((d) => ({ ...d, yearsRaw: { ru: e.target.value, en: e.target.value, ka: e.target.value } }))}
                placeholder="1845-1916"
                className={fieldClass("yearsRaw")}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-muted-foreground">{tr("Начало")}</label>
              <Input
                type="number"
                value={data.startYear}
                onChange={(e) => setData((d) => ({ ...d, startYear: parseInt(e.target.value, 10) || 0 }))}
                className={fieldClass("startYear")}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-muted-foreground">{tr("Конец")}</label>
              <Input
                type="number"
                value={data.endYear}
                onChange={(e) => setData((d) => ({ ...d, endYear: parseInt(e.target.value, 10) || 0 }))}
                className={fieldClass("endYear")}
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-muted-foreground">
              {tr("Пропущенные годы (Missing Years) — например «1850, 1855-1857»")}
            </label>
            <Input
              value={data.missingYearsRaw?.ru ?? ""}
              onChange={(e) =>
                setData((d) => ({
                  ...d,
                  missingYearsRaw: { ru: e.target.value, en: e.target.value, ka: e.target.value },
                }))
              }
              placeholder="1850, 1855-1857"
              className={fieldClass("missingYearsRaw")}
            />
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-muted-foreground">{tr("Широта (lat)")}</label>
              <Input
                type="number"
                step="0.000001"
                value={data.lat}
                onChange={(e) => setData((d) => ({ ...d, lat: parseFloat(e.target.value) || 0 }))}
                className={fieldClass("lat")}
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-muted-foreground">{tr("Долгота (lon)")}</label>
              <Input
                type="number"
                step="0.000001"
                value={data.lon}
                onChange={(e) => setData((d) => ({ ...d, lon: parseFloat(e.target.value) || 0 }))}
                className={fieldClass("lon")}
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-muted-foreground">
              {tr("Перетащите маркер или кликните по карте, чтобы изменить координаты")}
            </label>
            <div className="overflow-hidden rounded-md border border-border">
              <EditableMiniMap
                lat={data.lat}
                lon={data.lon}
                className="h-72 w-full"
                onChange={(la, lo) => setData((d) => ({ ...d, lat: la, lon: lo }))}
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={publish}
              onChange={(e) => setPublish(e.target.checked)}
              className="h-4 w-4 rounded border-border"
            />
            {tr("Сразу опубликовать на карте")}
          </label>
        </div>

        {(errors.length > 0 || warnings.length > 0) && (
          <div
            className={
              "mt-3 rounded-md border p-3 text-xs " +
              (errors.length > 0
                ? "border-destructive/40 bg-destructive/10 text-destructive"
                : "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300")
            }
          >
            <div className="mb-1 flex items-center gap-2 font-medium">
              <AlertTriangle className="h-4 w-4" />
              {errors.length > 0
                ? tr("Ошибок: {0}{1}", [errors.length, warnings.length ? tr(", предупреждений: {0}", [warnings.length]) : ""])
                : tr("Предупреждений: {0}", [warnings.length])}
              {!showAllIssues && (errors.length + warnings.length) > 3 && (
                <button
                  type="button"
                  className="ml-auto underline"
                  onClick={() => setShowAllIssues(true)}
                >
                  {tr("показать все")}
                </button>
              )}
            </div>
            <ul className="ml-5 list-disc space-y-0.5">
              {(showAllIssues ? [...errors, ...warnings] : [...errors, ...warnings].slice(0, 3)).map((i, idx) => (
                <li key={idx}>{i.message}</li>
              ))}
            </ul>
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={saving}>
            <XIcon className="mr-1 h-4 w-4" /> {tr("Отмена")}
          </Button>
          <Button onClick={save} disabled={saving || errors.length > 0} title={errors.length > 0 ? tr("Исправьте ошибки перед сохранением") : undefined}>
            <Save className="mr-1 h-4 w-4" /> {saving ? tr("Сохранение…") : tr("Сохранить")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function FieldGroup({
  label,
  field,
  data,
  setLang,
  placeholder,
}: {
  label: string;
  field: "settlement" | "church" | "region" | "uezd" | "historicalName" | "aliases" | "discrepancyNote";
  data: FeatureData;
  setLang: (f: any, l: "ru" | "en" | "ka", v: string) => void;
  placeholder?: string;
}) {
  const cur = (data as any)[field] ?? { ru: "", en: "", ka: "" };
  return (
    <div>
      <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{label}</div>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        {(["ru", "en", "ka"] as const).map((l) => (
          <div key={l}>
            <label className="mb-1 block text-[10px] uppercase text-muted-foreground">{l}</label>
            <Input
              value={cur[l] ?? ""}
              onChange={(e) => setLang(field, l, e.target.value)}
              placeholder={placeholder}
            />
          </div>
        ))}
      </div>
    </div>
  );
}

function exportPublishedGeoJSON(
  base: FC | null,
  overrides: FeatureOverride[],
  scope: "published" | "all",
) {
  if (!base) return;
  const filtered = scope === "published" ? overrides.filter((o) => o.published) : overrides;
  const merged = applyOverrides(base, filtered);
  const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
  const filename = `parishes-${scope}-${stamp}.geojson`;
  const blob = new Blob([JSON.stringify(merged, null, 2)], {
    type: "application/geo+json",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
