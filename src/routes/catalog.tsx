import { useRecordTexts, trText } from "@/lib/recordTexts";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { z } from "zod";
import { zodValidator, fallback } from "@tanstack/zod-adapter";
import { ArrowLeft, MapPin, Search } from "lucide-react";
import type { Lang } from "@/lib/i18n";
import { SITE_TITLES, tA } from "@/lib/i18n-archives";
import { tR } from "@/lib/i18n-records";
import { supabase } from "@/integrations/supabase/client";
import { archiveName, type ArchiveInfo } from "@/lib/archives";
import {
  EVENT_ORDER, PAGE_SIZE, loadRecordStats, queryRecords,
  type ArchiveRecord, type EventKey, type RecordFilters, type RecordStats, type YearKind,
} from "@/lib/archiveRecords";
import { RecordItem } from "@/components/map/ArchiveRecordsSection";

// The router parses "1917" or "804" in the URL as numbers: accept them as text.
const opt = () => fallback(z.preprocess((v) => (v == null ? undefined : String(v)), z.string()), "").optional();
const searchSchema = z.object({
  lang: fallback(z.enum(["ru", "en", "ka", "hy"]), "ru").default("ru"),
  q: opt(), y1: opt(), y2: opt(), a: opt(), ev: opt(), lvl: opt(), doc: opt(), col: opt(), dat: opt(), src: opt(), place: opt(),
  p: fallback(z.number(), 0).optional(),
});

const TITLES: Record<Lang, string> = {
  ru: "Каталог записей — Метрические книги Кавказа",
  en: "Record catalogue — Caucasus Parish Registers",
  ka: "ჩანაწერების კატალოგი — კავკასიის მეტრიკული წიგნები",
  hy: "Գրառումների կատալոգ — Կովկասի չափաբերական մատյաններ",
};

export const Route = createFileRoute("/catalog")({
  validateSearch: zodValidator(searchSchema),
  head: ({ match }) => {
    const lang = ((match.search as any)?.lang ?? "ru") as Lang;
    const desc = tR(lang).catalogLead;
    const url = `https://metrics.datatells.info/catalog?lang=${lang}`;
    return {
      meta: [
        { title: TITLES[lang] },
        { name: "description", content: desc },
        { property: "og:title", content: TITLES[lang] },
        { property: "og:description", content: desc },
        { property: "og:type", content: "website" },
        { property: "og:url", content: url },
        { name: "twitter:card", content: "summary" },
      ],
      links: [
        { rel: "canonical", href: url },
        ...(["ru", "en", "ka", "hy"] as const).map((l) => ({ rel: "alternate", hrefLang: l, href: `https://metrics.datatells.info/catalog?lang=${l}` })),
      ],
    };
  },
  component: CatalogPage,
});

const LEVELS = ["case", "parish", "inventory", "group", "fond"];
const DOC_TYPES = ["register", "act_book", "civil_local", "statement", "mixed", "police", "copy", "translation", "marriage_book"];
const DATINGS: YearKind[] = ["described", "within", "warn"];
const year = (s: string | undefined) => (s && /^\d{4}$/.test(s) ? Number(s) : null);
const selectCls = "w-full rounded-md border border-border bg-background px-2 py-1.5 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring";

function CatalogPage() {
  const s = Route.useSearch();
  const lang = s.lang as Lang;
  const R = tR(lang);
  const texts = useRecordTexts(lang);
  const navigate = useNavigate({ from: "/catalog" });
  const [archives, setArchives] = useState<ArchiveInfo[]>([]);
  const [stats, setStats] = useState<RecordStats[]>([]);
  const [collections, setCollections] = useState<string[]>([]);
  const [rows, setRows] = useState<ArchiveRecord[] | null>(null);
  const [total, setTotal] = useState(0);
  const [failed, setFailed] = useState(false);
  const [text, setText] = useState(s.q ?? "");
  // Places that have a marker: only their rows offer the jump to the map.
  const [mapped, setMapped] = useState<Set<string>>(new Set());

  useEffect(() => { setText(s.q ?? ""); }, [s.q]);
  useEffect(() => {
    void supabase.from("archives").select("*").order("sort_order").then(({ data }) => setArchives((data ?? []) as ArchiveInfo[]));
    void loadRecordStats().then(setStats).catch(() => setStats([]));
    void supabase.from("archive_places").select("id").like("place_id", "CP-%").not("lat", "is", null).not("lon", "is", null).limit(1000)
      .then(({ data }) => setMapped(new Set((data ?? []).map((r) => r.id))));
    // Collections are a short fixed list; one row per value is enough to name them.
    void supabase.from("archive_records").select("collection").neq("collection", "").order("collection").limit(1000)
      .then(async ({ data }) => {
        const seen = new Set((data ?? []).map((r) => r.collection));
        // The first page can be filled by one large collection: ask for the rest by exclusion.
        for (let i = 0; i < 20; i++) {
          const { data: more } = await supabase.from("archive_records").select("collection")
            .neq("collection", "").not("collection", "in", `(${[...seen].map((c) => `"${c}"`).join(",")})`).limit(1);
          if (!more?.length) break;
          seen.add(more[0]!.collection);
        }
        setCollections([...seen].sort((a, b) => a.localeCompare(b, "ru")));
      });
  }, []);

  const filters = useMemo<RecordFilters>(() => ({
    q: s.q ?? "", yearFrom: year(s.y1), yearTo: year(s.y2), archive: s.a ?? "", event: (s.ev ?? "") as EventKey | "none" | "",
    level: s.lvl ?? "", documentType: s.doc ?? "", collection: s.col ?? "", yearKind: (s.dat ?? "") as YearKind | "",
    source: (s.src ?? "") as "official" | "secondary" | "", place: s.place ?? "",
  }), [s.q, s.y1, s.y2, s.a, s.ev, s.lvl, s.doc, s.col, s.dat, s.src, s.place]);
  const page = Math.max(0, s.p ?? 0);

  useEffect(() => {
    let alive = true;
    setRows(null); setFailed(false);
    queryRecords(filters, page)
      .then((r) => { if (alive) { setRows(r.rows); setTotal(r.total); } })
      .catch(() => { if (alive) { setRows([]); setTotal(0); setFailed(true); } });
    return () => { alive = false; };
  }, [filters, page]);

  const set = (patch: Record<string, string | number | undefined>) =>
    navigate({
      search: (prev) => {
        const next: Record<string, unknown> = { ...prev, p: undefined, ...patch };
        for (const k of Object.keys(next)) if (next[k] === "" || next[k] == null || (k === "p" && next[k] === 0)) delete next[k];
        return next as typeof prev;
      },
      replace: true,
    });
  const withRecords = archives.filter((a) => stats.some((x) => x.archive_id === a.id));
  const archiveById = useMemo(() => new Map(archives.map((a) => [a.id, a])), [archives]);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const active = Object.entries(s).some(([k, v]) => k !== "lang" && k !== "p" && v);
  const totalCases = stats.reduce((n, x) => n + x.cases, 0);
  const totalRecords = stats.reduce((n, x) => n + x.records, 0);

  return (
    <main className="min-h-dvh bg-background text-foreground">
      <div className="mx-auto max-w-5xl px-4 py-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Link to="/map" search={{ lang }} className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-sm hover:bg-accent">
            <ArrowLeft className="h-4 w-4" /> {R.backToMap}
          </Link>
          <div className="flex gap-1" role="group" aria-label="Language">
            {(["ru", "en", "ka", "hy"] as const).map((l) => (
              <button key={l} type="button" onClick={() => set({ lang: l, p: page })} aria-pressed={l === lang}
                className={"rounded-md border px-2 py-1 text-xs font-medium " + (l === lang ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card hover:bg-accent")}>
                {l === "ru" ? "RU" : l === "en" ? "EN" : l === "ka" ? "ქარ" : "Հայ"}
              </button>
            ))}
          </div>
        </div>
        <p className="mt-5 text-xs font-medium uppercase tracking-wide text-muted-foreground">{SITE_TITLES[lang].title}</p>
        <h1 className="text-2xl font-semibold">{R.catalog}</h1>
        <p className="mt-1 max-w-3xl text-sm text-muted-foreground">{R.catalogLead}</p>
        {totalRecords > 0 && (
          <p className="mt-1 text-xs tabular-nums text-muted-foreground" data-testid="catalog-totals">
            {R.recordsCount(totalRecords)} · {tA(lang).stats.cases}: {totalCases}. {R.casesNote}
          </p>
        )}

        <form className="mt-4 grid grid-cols-[minmax(0,1fr)_auto] gap-2" onSubmit={(e) => { e.preventDefault(); set({ q: text.trim() }); }}>
          <label className="relative block">
            <span className="sr-only">{R.search}</span>
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input value={text} onChange={(e) => setText(e.target.value)} placeholder={R.searchPlaceholder} name="q"
              className="w-full rounded-lg border border-border bg-card py-2 pl-8 pr-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring" />
          </label>
          <button type="submit" className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90">{R.search}</button>
        </form>

        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
          <div className="flex items-end gap-1.5">
            <label className="min-w-0 flex-1 text-xs text-muted-foreground">{R.year} {R.yearFrom}
              <input inputMode="numeric" defaultValue={s.y1 ?? ""} key={`y1${s.y1 ?? ""}`} placeholder="1902" aria-label={`${R.year} ${R.yearFrom}`}
                onBlur={(e) => set({ y1: e.target.value.replace(/\D/g, "").slice(0, 4) })}
                onKeyDown={(e) => { if (e.key === "Enter") (e.target as HTMLInputElement).blur(); }}
                className={selectCls + " tabular-nums"} />
            </label>
            <label className="min-w-0 flex-1 text-xs text-muted-foreground">{R.yearTo}
              <input inputMode="numeric" defaultValue={s.y2 ?? ""} key={`y2${s.y2 ?? ""}`} placeholder="1917" aria-label={`${R.year} ${R.yearTo}`}
                onBlur={(e) => set({ y2: e.target.value.replace(/\D/g, "").slice(0, 4) })}
                onKeyDown={(e) => { if (e.key === "Enter") (e.target as HTMLInputElement).blur(); }}
                className={selectCls + " tabular-nums"} />
            </label>
          </div>
          <label className="text-xs text-muted-foreground">{R.archive}
            <select value={s.a ?? ""} onChange={(e) => set({ a: e.target.value })} className={selectCls}>
              <option value="">{R.allArchives}</option>
              {withRecords.map((a) => <option key={a.id} value={a.id}>{archiveName(a, lang)}</option>)}
            </select>
          </label>
          <label className="text-xs text-muted-foreground">{R.event}
            <select value={s.ev ?? ""} onChange={(e) => set({ ev: e.target.value })} className={selectCls}>
              <option value="">{R.anyEvent}</option>
              {EVENT_ORDER.map((e) => <option key={e} value={e}>{R.eventNames[e]}</option>)}
              <option value="none">{R.eventNone}</option>
            </select>
          </label>
          <label className="text-xs text-muted-foreground">{R.level}
            <select value={s.lvl ?? ""} onChange={(e) => set({ lvl: e.target.value })} className={selectCls}>
              <option value="">{R.anyLevel}</option>
              {LEVELS.map((l) => <option key={l} value={l}>{R.levels[l]}</option>)}
            </select>
          </label>
          <label className="text-xs text-muted-foreground">{R.docType}
            <select value={s.doc ?? ""} onChange={(e) => set({ doc: e.target.value })} className={selectCls}>
              <option value="">{R.anyDoc}</option>
              {DOC_TYPES.map((d) => <option key={d} value={d}>{R.docTypes[d]}</option>)}
            </select>
          </label>
          <label className="text-xs text-muted-foreground">{R.dating}
            <select value={s.dat ?? ""} onChange={(e) => set({ dat: e.target.value })} className={selectCls}>
              <option value="">{R.anyDating}</option>
              {DATINGS.map((d) => <option key={d} value={d}>{R.yearKind[d]}</option>)}
            </select>
          </label>
          <label className="text-xs text-muted-foreground">{R.source}
            <select value={s.src ?? ""} onChange={(e) => set({ src: e.target.value })} className={selectCls}>
              <option value="">{R.anySource}</option>
              <option value="official">{R.official}</option>
              <option value="secondary">{R.secondary}</option>
            </select>
          </label>
          <label className="text-xs text-muted-foreground" title={R.collectionNote}>{R.collection}
            <select value={s.col ?? ""} onChange={(e) => set({ col: e.target.value })} className={selectCls}>
              <option value="">{R.anyCollection}</option>
              {collections.map((c) => <option key={c} value={c}>{trText(texts, "collection", c)}</option>)}
            </select>
          </label>
        </div>
        <p className="mt-1.5 text-[11px] text-muted-foreground">{R.collectionNote}</p>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
          <p className="text-sm font-medium tabular-nums" role="status" data-testid="catalog-count">
            {rows === null ? R.loading : failed ? R.loadError : R.found(total)}
          </p>
          {active && (
            <Link to="/catalog" search={{ lang }} className="rounded-md border border-border bg-card px-2.5 py-1 text-xs hover:bg-accent">{R.reset}</Link>
          )}
        </div>

        {rows && rows.length === 0 && !failed && <p className="mt-6 text-sm text-muted-foreground">{R.noResults}</p>}
        <div className="mt-3 grid gap-2 md:grid-cols-2">
          {(rows ?? []).map((r) => (
            <RecordItemWithMap key={r.id} r={r} lang={lang} archive={archiveById.get(r.archive_id)} label={R.showOnMap} onMap={!!r.place_key && mapped.has(r.place_key)} />
          ))}
        </div>

        {pages > 1 && (
          <nav className="mt-4 flex items-center justify-center gap-3 text-sm" aria-label="Pagination">
            <button type="button" disabled={page <= 0} onClick={() => set({ p: page - 1 })} className="rounded-md border border-border bg-card px-3 py-1.5 disabled:opacity-40">{R.prev}</button>
            <span className="tabular-nums text-muted-foreground">{R.page(page + 1, pages)}</span>
            <button type="button" disabled={page + 1 >= pages} onClick={() => set({ p: page + 1 })} className="rounded-md border border-border bg-card px-3 py-1.5 disabled:opacity-40">{R.next}</button>
          </nav>
        )}
        <p className="mt-6 text-xs leading-snug text-muted-foreground">{R.notVerified} {R.attribution}</p>
      </div>
    </main>
  );
}

function RecordItemWithMap({ r, lang, archive, label, onMap }: { r: ArchiveRecord; lang: Lang; archive: ArchiveInfo | undefined; label: string; onMap: boolean }) {
  return (
    <div className="relative">
      <ul><RecordItem r={r} lang={lang} archive={archive} showPlace /></ul>
      {onMap && r.place_key && (
        <Link to="/map" search={{ lang, place: r.place_key }} title={label} aria-label={label}
          className="absolute right-2 top-2 inline-flex h-6 w-6 items-center justify-center rounded-md border border-border bg-card text-muted-foreground hover:bg-accent hover:text-foreground">
          <MapPin className="h-3.5 w-3.5" />
        </Link>
      )}
    </div>
  );
}
