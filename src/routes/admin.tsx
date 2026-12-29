import { tr } from "@/lib/adminI18n";
import { useAdminLang } from "@/lib/adminI18n";
import { AdminLangSwitch } from "@/components/admin/AdminLangSwitch";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { AdminMiniMap } from "@/components/map/AdminMiniMap";
import { OsmLeafletDialog } from "@/components/map/OsmLeafletDialog";
import { FeatureCardsEditor } from "@/components/admin/FeatureCardsEditor";
import { MissingYearsSuggestionsModeration } from "@/components/admin/MissingYearsSuggestionsModeration";
import { FeatureOverrideHistory } from "@/components/admin/FeatureOverrideHistory";
import { AiOrchestrationPanel } from "@/components/admin/AiOrchestrationPanel";
import { DataQualitySummary } from "@/components/admin/DataQualitySummary";
import { ExternalSourcesPanel } from "@/components/admin/ExternalSourcesPanel";
import { TbilisiCoordEditorPanel } from "@/components/admin/TbilisiCoordEditorPanel";
import { UsersAdminPanel } from "@/components/admin/UsersAdminPanel";
import { ConfessionAuditPanel } from "@/components/admin/ConfessionAuditPanel";
import { ArchivesAdminPanel } from "@/components/admin/ArchivesAdminPanel";
import { Check, X, LogOut, ExternalLink, MessageSquare, Trash2, History, Activity, ChevronDown, ChevronRight, RefreshCw, Map as MapIcon, FileEdit, Flag, ScrollText, Sparkles, BarChart3, BookOpen, MapPin, Users, Church, Bot } from "lucide-react";



interface OsmActionProps {
  lat: number;
  lon: number;
  zoom?: number | null;
  title?: string;
}

function OsmAction({ lat, lon, zoom, title }: OsmActionProps) {
  const accessibleLabel = title
    ? tr("Открыть карту OpenStreetMap для {0} ({1}, {2})", [title, lat.toFixed(5), lon.toFixed(5)])
    : tr("Открыть карту OpenStreetMap для координат {0}, {1}", [lat.toFixed(5), lon.toFixed(5)]);
  return (
    <OsmLeafletDialog
      lat={lat}
      lon={lon}
      zoom={zoom}
      title={title}
      trigger={
        <button
          type="button"
          aria-label={accessibleLabel}
          className="inline-flex items-center gap-0.5 rounded-sm text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        >
          <MapIcon aria-hidden="true" className="h-3 w-3" /> OSM
        </button>
      }
    />
  );
}

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Admin — Caucasus Parish Registers Atlas" },
      { name: "description", content: "Moderation dashboard for the Caucasus Parish Registers Atlas: review user reports, coordinate suggestions, and content edits." },
      { property: "og:title", content: "Admin — Caucasus Parish Registers Atlas" },
      { property: "og:description", content: "Moderation dashboard for the Caucasus Parish Registers Atlas." },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: AdminPage,
});

interface ProblemReport {
  id: string;
  created_at: string;
  message: string;
  contact: string | null;
  page_url: string | null;
  lang: string | null;
  user_agent: string | null;
  status: "new" | "in_progress" | "resolved";
  lat: number | null;
  lon: number | null;
  zoom: number | null;
  admin_notes: string | null;
}

interface ReportHistoryEntry {
  id: string;
  changed_at: string;
  changed_by: string | null;
  old_status: "new" | "in_progress" | "resolved" | null;
  new_status: "new" | "in_progress" | "resolved";
  note: string | null;
}

interface Suggestion {
  id: string;
  settlement_ru: string;
  settlement_en: string;
  uezd_ru: string;
  uezd_en: string;
  region_ru: string;
  region_en: string;
  church_ru: string;
  years: string;
  lat: number;
  lon: number;
  status: "pending" | "approved" | "rejected";
  created_at: string;
}

interface Diagnostics {
  checkedAt: string;
  sessionPresent: boolean;
  userId: string | null;
  email: string | null;
  expiresAt: string | null;
  provider: string | null;
  rpcOk: boolean;
  rpcResult: unknown;
  rpcError: string | null;
}

function AdminPage() {
  const { lang: uiLang, key: uiKey } = useAdminLang();
  const navigate = useNavigate();
  const [checking, setChecking] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [myRole, setMyRole] = useState<"admin" | "editor" | "contributor" | null>(null);
  const [email, setEmail] = useState<string | null>(null);
  const [diagnostics, setDiagnostics] = useState<Diagnostics | null>(null);
  const [diagOpen, setDiagOpen] = useState(false);
  const [tab, setTab] = useState<"coords" | "ai_orchestration" | "reports" | "cards" | "uezd" | "log" | "quality" | "sources" | "tbilisi_edit" | "users" | "confessions" | "archives">("coords");
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);

  const [filter, setFilter] = useState<"pending" | "approved" | "rejected" | "all">("pending");
  const [items, setItems] = useState<Suggestion[]>([]);
  const [loading, setLoading] = useState(false);
  const [reportFilter, setReportFilter] = useState<"new" | "in_progress" | "resolved" | "all">("new");
  const [reports, setReports] = useState<ProblemReport[]>([]);
  const [reportsLoading, setReportsLoading] = useState(false);
  const [reportSearch, setReportSearch] = useState("");
  const [reportSearchDebounced, setReportSearchDebounced] = useState("");
  const [reportsHasMore, setReportsHasMore] = useState(false);
  const [reportsTotal, setReportsTotal] = useState<number | null>(null);
  const [reportsLoadingMore, setReportsLoadingMore] = useState(false);
  const REPORTS_PAGE = 25;
  const [notesDraft, setNotesDraft] = useState<Record<string, string>>({});
  const [notesSaving, setNotesSaving] = useState<Record<string, boolean>>({});
  const [historyOpen, setHistoryOpen] = useState<Record<string, boolean>>({});
  const [historyData, setHistoryData] = useState<Record<string, ReportHistoryEntry[]>>({});
  const [historyLoading, setHistoryLoading] = useState<Record<string, boolean>>({});

  async function runDiagnostics(): Promise<{ admin: boolean; email: string | null }> {
    // getUser() validates the JWT against the auth server; getSession() only
    // reads localStorage. Use getSession() afterwards for telemetry-only
    // fields like expires_at / provider.
    const { data: { user } } = await supabase.auth.getUser();
    const { data: sess } = await supabase.auth.getSession();
    const session = sess.session;
    let rpcOk = false;
    let rpcResult: unknown = null;
    let rpcError: string | null = null;
    let admin = false;
    if (user) {
      const { data, error } = await supabase.rpc("has_role", {
        _user_id: user.id,
        _role: "admin",
      });
      rpcResult = data;
      rpcOk = !error;
      rpcError = error?.message ?? null;
      admin = !error && data === true;
    }
    setDiagnostics({
      checkedAt: new Date().toISOString(),
      sessionPresent: !!user,
      userId: user?.id ?? null,
      email: user?.email ?? null,
      expiresAt: session?.expires_at ? new Date(session.expires_at * 1000).toISOString() : null,
      provider: (session?.user.app_metadata?.provider as string) ?? null,
      rpcOk,
      rpcResult,
      rpcError,
    });
    return { admin, email: user?.email ?? null };
  }

  useEffect(() => {
    let mounted = true;
    (async () => {
      // Server-validated user check (vs getSession which only reads storage)
      const { data: { user }, error: userErr } = await supabase.auth.getUser();
      if (userErr || !user) {
        navigate({ to: "/login" });
        return;
      }
      const { admin, email: e } = await runDiagnostics();
      // Determine highest role (admin/editor/contributor) directly
      const { data: roleRows } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", user.id);
      const roles = (roleRows ?? []).map((r: any) => r.role as string);
      const best = roles.includes("admin")
        ? "admin"
        : roles.includes("editor")
          ? "editor"
          : roles.includes("contributor")
            ? "contributor"
            : null;
      if (!mounted) return;
      setEmail(e);
      setCurrentUserId(user.id);
      setIsAdmin(admin);
      setMyRole(best as any);
      setChecking(false);

    })();
    return () => {
      mounted = false;
    };
  }, [navigate]);

  async function load() {
    setLoading(true);
    let q = supabase
      .from("coord_suggestions")
      .select(
        "id, settlement_ru, settlement_en, uezd_ru, uezd_en, region_ru, region_en, church_ru, years, lat, lon, status, created_at",
      )
      .order("created_at", { ascending: false })
      .limit(500);
    if (filter !== "all") q = q.eq("status", filter);
    const { data, error } = await q;
    if (error) console.error(error);
    setItems((data as Suggestion[]) || []);
    setLoading(false);
  }

  function escapeForOr(s: string) {
    // Postgrest .or() uses commas/parens as separators; also escape % and _
    return s.replace(/[(),%_*]/g, " ").trim();
  }

  async function loadReports(opts: { append?: boolean; offset?: number } = {}) {
    const offset = opts.offset ?? 0;
    if (opts.append) setReportsLoadingMore(true);
    else setReportsLoading(true);
    let q = supabase
      .from("problem_reports")
      .select("id, created_at, message, contact, page_url, lang, user_agent, status, lat, lon, zoom, admin_notes", { count: "exact" })
      .order("created_at", { ascending: false })
      .range(offset, offset + REPORTS_PAGE - 1);
    if (reportFilter !== "all") q = q.eq("status", reportFilter);
    const term = escapeForOr(reportSearchDebounced);
    if (term) {
      const pat = `%${term}%`;
      q = q.or(`message.ilike.${pat},contact.ilike.${pat}`);
    }
    const { data, error, count } = await q;
    if (error) console.error(error);
    const rows = (data as ProblemReport[]) || [];
    setReports((prev) => (opts.append ? [...prev, ...rows] : rows));
    setReportsTotal(count ?? null);
    setReportsHasMore(rows.length === REPORTS_PAGE && (count == null || offset + rows.length < count));
    if (opts.append) setReportsLoadingMore(false);
    else setReportsLoading(false);
  }

  // Debounce search input
  useEffect(() => {
    const t = setTimeout(() => setReportSearchDebounced(reportSearch.trim()), 300);
    return () => clearTimeout(t);
  }, [reportSearch]);

  useEffect(() => {
    if (myRole && tab === "coords") load();
    if (myRole && tab === "reports") loadReports();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [myRole, tab, filter, reportFilter, reportSearchDebounced]);

  async function setReportStatus(id: string, status: ProblemReport["status"]) {
    const { data: { user } } = await supabase.auth.getUser();
    const reviewer = user?.id ?? null;
    const { error } = await supabase
      .from("problem_reports")
      .update({ status, reviewed_at: new Date().toISOString(), reviewed_by: reviewer })
      .eq("id", id);
    if (error) { alert(error.message); return; }
    setReports((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)));
    // If history panel is open, refresh it
    if (historyOpen[id]) loadHistory(id);
  }

  async function saveNotes(id: string) {
    const value = (notesDraft[id] ?? "").slice(0, 4000);
    setNotesSaving((s) => ({ ...s, [id]: true }));
    const { error } = await supabase
      .from("problem_reports")
      .update({ admin_notes: value || null })
      .eq("id", id);
    setNotesSaving((s) => ({ ...s, [id]: false }));
    if (error) { alert(error.message); return; }
    setReports((prev) => prev.map((r) => (r.id === id ? { ...r, admin_notes: value || null } : r)));
    setNotesDraft((d) => {
      const next = { ...d };
      delete next[id];
      return next;
    });
  }

  async function loadHistory(id: string) {
    setHistoryLoading((s) => ({ ...s, [id]: true }));
    const { data, error } = await supabase
      .from("problem_report_history")
      .select("id, changed_at, changed_by, old_status, new_status, note")
      .eq("report_id", id)
      .order("changed_at", { ascending: false });
    setHistoryLoading((s) => ({ ...s, [id]: false }));
    if (error) { console.error(error); return; }
    setHistoryData((h) => ({ ...h, [id]: (data as ReportHistoryEntry[]) || [] }));
  }

  function toggleHistory(id: string) {
    const willOpen = !historyOpen[id];
    setHistoryOpen((s) => ({ ...s, [id]: willOpen }));
    if (willOpen && !historyData[id]) loadHistory(id);
  }

  async function deleteReport(id: string) {
    if (!confirm(tr("Удалить сообщение?"))) return;
    const { error } = await supabase.from("problem_reports").delete().eq("id", id);
    if (error) { alert(error.message); return; }
    setReports((prev) => prev.filter((r) => r.id !== id));
    setReportsTotal((t) => (t != null ? Math.max(0, t - 1) : t));
  }

  async function setStatus(id: string, status: "approved" | "rejected") {
    const { error } = await supabase
      .from("coord_suggestions")
      .update({ status, reviewed_at: new Date().toISOString() })
      .eq("id", id);
    if (error) {
      alert(error.message);
      return;
    }
    setItems((prev) => prev.filter((x) => x.id !== id));
  }

  async function logout() {
    await supabase.auth.signOut();
    navigate({ to: "/login" });
  }

  if (checking) {
    return <main className="flex min-h-screen items-center justify-center text-sm text-muted-foreground">{tr("Проверка доступа…")}</main>;
  }

  const diagPanel = (
    <DiagnosticsPanel
      open={diagOpen}
      onToggle={() => setDiagOpen((v) => !v)}
      isAdmin={isAdmin}
      diagnostics={diagnostics}
      onRefresh={async () => {
        const { admin } = await runDiagnostics();
        setIsAdmin(admin);
      }}
    />
  );

  if (!myRole) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background px-4 text-center">
        <h1 className="font-serif text-2xl">{tr("Доступ запрещён")}</h1>
        <p className="text-sm text-muted-foreground">
          {tr("Учётной записи")} <span className="font-mono">{email}</span> {tr("не назначена роль.")}
        </p>
        <AdminLangSwitch />
        <div className="flex gap-2">
          <Button onClick={logout} variant="outline" size="sm">
            <LogOut className="mr-1 h-4 w-4" /> {tr("Выйти")}
          </Button>
          <Link to="/map" search={{ lang: uiLang }}>
            <Button size="sm" variant="ghost">{tr("На карту")}</Button>
          </Link>
        </div>
        <div className="w-full max-w-xl text-left">{diagPanel}</div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-background">
      <header className="border-b border-border bg-card/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-3">
          <div>
            <h1 className="font-serif text-lg font-semibold">
              {tab === "coords" ? tr("Модерация координат") : tab === "ai_orchestration" ? tr("AI-оркестрация") : tab === "reports" ? tr("Сообщения от пользователей") : tab === "uezd" ? tr("Корректировки уездов") : tab === "log" ? tr("Журнал правок") : tab === "quality" ? tr("Качество данных") : tab === "sources" ? tr("Внешние источники (FamilySearch и др.)") : tab === "tbilisi_edit" ? tr("Точки церквей Тбилиси (старые карты)") : tab === "users" ? tr("Пользователи и доступ") : tab === "confessions" ? tr("Конфессии: аудит классификации") : tab === "archives" ? tr("Архивы: публикация, импорт, сверка") : tr("Карточки и точки на карте")}
            </h1>
            <p className="text-xs text-muted-foreground">{email} · <span className="font-medium">{myRole}</span></p>
          </div>
          <div className="flex flex-wrap items-center justify-end gap-2">
            <AdminLangSwitch />
            <Link to="/map" search={{ lang: uiLang }}>
              <Button variant="outline" size="sm">{tr("На карту")}</Button>
            </Link>
            <Button onClick={logout} variant="ghost" size="sm">
              <LogOut className="mr-1 h-4 w-4" /> {tr("Выйти")}
            </Button>
          </div>
        </div>
        <div className="mx-auto max-w-6xl px-4 pb-3">{diagPanel}</div>
        <div className="mx-auto flex max-w-6xl flex-wrap gap-x-1 border-b border-border/60 px-4 text-xs">
          {(["coords", "ai_orchestration", "tbilisi_edit", "reports", "cards", "uezd", "log", "quality", "confessions", "sources", "archives", "users"] as const).filter((k) => k !== "users" || isAdmin).map((k) => (
            <button
              key={k}
              onClick={() => setTab(k)}
              className={
                "border-b-2 px-3 py-2 transition-colors " +
                (tab === k
                  ? "border-primary font-medium text-foreground"
                  : "border-transparent text-muted-foreground hover:text-foreground")
              }
            >
              {k === "archives" ? tr("Архивы") : k === "coords" ? tr("Координаты") : k === "ai_orchestration" ? (
                <span className="inline-flex items-center gap-1">
                  <Bot className="h-3.5 w-3.5" /> {tr("AI-оркестрация")}
                </span>
              ) : k === "tbilisi_edit" ? (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5" /> {tr("Тбилиси")}
                </span>
              ) : k === "reports" ? (
                <span className="inline-flex items-center gap-1">
                  <MessageSquare className="h-3.5 w-3.5" /> {tr("Сообщения")}
                </span>

              ) : k === "cards" ? (
                <span className="inline-flex items-center gap-1">
                  <FileEdit className="h-3.5 w-3.5" /> {tr("Карточки")}
                </span>
              ) : k === "uezd" ? (
                <span className="inline-flex items-center gap-1">
                  <Flag className="h-3.5 w-3.5" /> {tr("Уезды")}
                </span>
              ) : k === "quality" ? (
                <span className="inline-flex items-center gap-1">
                  <BarChart3 className="h-3.5 w-3.5" /> {tr("Качество")}
                </span>
              ) : k === "sources" ? (
                <span className="inline-flex items-center gap-1">
                  <BookOpen className="h-3.5 w-3.5" /> {tr("Источники")}
                </span>
              ) : k === "confessions" ? (
                <span className="inline-flex items-center gap-1">
                  <Church className="h-3.5 w-3.5" /> {tr("Конфессии")}
                </span>
              ) : k === "users" ? (
                <span className="inline-flex items-center gap-1">
                  <Users className="h-3.5 w-3.5" /> {tr("Пользователи")}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1">
                  <ScrollText className="h-3.5 w-3.5" /> {tr("Журнал")}
                </span>
              )}
            </button>
          ))}
        </div>
        {tab !== "cards" && tab !== "uezd" && tab !== "log" && tab !== "ai_orchestration" && tab !== "quality" && tab !== "sources" && tab !== "tbilisi_edit" && tab !== "users" && tab !== "confessions" && tab !== "archives" && <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-1 px-4 py-2 text-xs">
          {tab === "coords"
            ? (["pending", "approved", "rejected", "all"] as const).map((s) => (
                <button
                  key={s}
                  onClick={() => setFilter(s)}
                  className={
                    "rounded-md px-3 py-1 transition-colors " +
                    (filter === s ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:bg-accent")
                  }
                >
                  {s === "pending" ? tr("Ожидают") : s === "approved" ? tr("Одобрены") : s === "rejected" ? tr("Отклонены") : tr("Все")}
                </button>
              ))
            : (
              <>
                {(["new", "in_progress", "resolved", "all"] as const).map((s) => (
                  <button
                    key={s}
                    onClick={() => setReportFilter(s)}
                    className={
                      "rounded-md px-3 py-1 transition-colors " +
                      (reportFilter === s ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:bg-accent")
                    }
                  >
                    {s === "new" ? tr("Новые") : s === "in_progress" ? tr("В работе") : s === "resolved" ? tr("Решено") : tr("Все")}
                  </button>
                ))}
                <div className="ml-auto flex items-center gap-2">
                  <input
                    type="search"
                    value={reportSearch}
                    onChange={(e) => setReportSearch(e.target.value)}
                    placeholder={tr("Поиск по тексту или контакту…")}
                    className="w-56 rounded-md border border-border bg-background px-2 py-1 text-xs focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                  {reportsTotal != null && (
                    <span className="text-muted-foreground tabular-nums">
                      {reports.length} / {reportsTotal}
                    </span>
                  )}
                </div>
              </>
            )}
        </div>}
      </header>

      <div key={uiKey}>
      {tab === "quality" ? (
        <section className="mx-auto max-w-6xl px-4 py-4">
          <DataQualitySummary />
        </section>
      ) : tab === "sources" ? (
        <ExternalSourcesPanel />
      ) : tab === "cards" ? (
        <FeatureCardsEditor />
      ) : tab === "uezd" ? (
        <MissingYearsSuggestionsModeration />
      ) : tab === "log" ? (
        <FeatureOverrideHistory currentUserId={currentUserId} />
      ) : tab === "ai_orchestration" ? (
        <AiOrchestrationPanel />
      ) : tab === "tbilisi_edit" ? (
        <TbilisiCoordEditorPanel />
      ) : tab === "confessions" ? (
        <ConfessionAuditPanel />
      ) : tab === "archives" ? (
        <ArchivesAdminPanel isAdmin={isAdmin} />
      ) : tab === "users" && isAdmin && currentUserId ? (
        <section className="mx-auto max-w-6xl px-4 py-4">
          <UsersAdminPanel currentUserId={currentUserId} />
        </section>
      ) : tab === "coords" ? (

        <section className="mx-auto max-w-6xl px-4 py-4">
          {loading ? (
            <p className="text-sm text-muted-foreground">{tr("Загрузка…")}</p>
          ) : items.length === 0 ? (
            <p className="text-sm text-muted-foreground">{tr("Записей нет.")}</p>
          ) : (
            <ul className="space-y-2">
              {items.map((it) => (
                <li key={it.id} className="rounded-xl border border-border bg-card p-3 shadow-sm">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="font-medium">
                        {it.settlement_ru || it.settlement_en || "—"}
                        <span className="ml-2 text-xs text-muted-foreground">
                          {[it.uezd_ru || it.uezd_en, it.region_ru || it.region_en].filter(Boolean).join(" · ")}
                        </span>
                      </div>
                      {it.church_ru && (
                        <div className="text-xs italic text-muted-foreground">{it.church_ru.replace(/\|/g, " · ")}</div>
                      )}
                      <div className="mt-1 flex flex-wrap gap-x-3 text-xs tabular-nums text-muted-foreground">
                        <span>lat {it.lat.toFixed(4)}, lon {it.lon.toFixed(4)}</span>
                        {it.years && <span>{it.years}</span>}
                        <span>{new Date(it.created_at).toLocaleString("ru-RU")}</span>
                        <OsmAction
                          lat={it.lat}
                          lon={it.lon}
                          title={it.settlement_ru || it.settlement_en || undefined}
                        />
                      </div>
                    </div>
                    {it.status === "pending" && (
                      <div className="flex shrink-0 gap-1">
                        <Button size="sm" onClick={() => setStatus(it.id, "approved")}>
                          <Check className="mr-1 h-3.5 w-3.5" /> {tr("Одобрить")}
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => setStatus(it.id, "rejected")}>
                          <X className="mr-1 h-3.5 w-3.5" /> {tr("Отклонить")}
                        </Button>
                      </div>
                    )}
                    {it.status !== "pending" && (
                      <span className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">
                        {it.status === "approved" ? tr("одобрено") : tr("отклонено")}
                      </span>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      ) : (
        <section className="mx-auto max-w-6xl px-4 py-4">
          {reportsLoading ? (
            <p className="text-sm text-muted-foreground">{tr("Загрузка…")}</p>
          ) : reports.length === 0 ? (
            <p className="text-sm text-muted-foreground">{tr("Сообщений нет.")}</p>
          ) : (
            <ul className="space-y-2">
              {reports.map((r) => (
                <li key={r.id} className="rounded-xl border border-border bg-card p-3 shadow-sm">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="whitespace-pre-wrap break-words text-sm">{r.message}</p>
                      <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
                        <span>{new Date(r.created_at).toLocaleString("ru-RU")}</span>
                        {r.contact && <span className="font-medium text-foreground">{r.contact}</span>}
                        {r.lang && <span className="uppercase">{r.lang}</span>}
                        {r.page_url && (
                          <a
                            href={r.page_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-0.5 text-primary hover:underline"
                          >
                            {tr("страница")} <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                        <span className={
                          "rounded-full px-2 py-0.5 " +
                          (r.status === "new"
                            ? "bg-primary/15 text-primary"
                            : r.status === "in_progress"
                            ? "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                            : "bg-muted")
                        }>
                          {r.status === "new" ? tr("новое") : r.status === "in_progress" ? tr("в работе") : tr("решено")}
                        </span>
                      </div>
                      {r.user_agent && (
                        <p className="mt-1 truncate text-[10px] text-muted-foreground/70" title={r.user_agent}>
                          {r.user_agent}
                        </p>
                      )}
                      {r.lat != null && r.lon != null && (
                        <div className="mt-2 w-full max-w-sm">
                          <div className="overflow-hidden rounded-md border border-border">
                            <AdminMiniMap lat={r.lat} lon={r.lon} zoom={r.zoom} className="h-40 w-full" />
                          </div>
                          <div className="mt-1 flex items-center justify-between text-[10px] tabular-nums text-muted-foreground">
                            <span>
                              {r.lat.toFixed(5)}, {r.lon.toFixed(5)}
                              {r.zoom != null && <> · z{r.zoom.toFixed(1)}</>}
                            </span>
                            <OsmAction lat={r.lat} lon={r.lon} zoom={r.zoom} />
                          </div>
                        </div>
                      )}
                    </div>
                    <div className="flex shrink-0 flex-wrap gap-1">
                      {r.status !== "in_progress" && (
                        <Button size="sm" variant="outline" onClick={() => setReportStatus(r.id, "in_progress")}>
                          {tr("В работу")}
                        </Button>
                      )}
                      {r.status !== "resolved" && (
                        <Button size="sm" onClick={() => setReportStatus(r.id, "resolved")}>
                          <Check className="mr-1 h-3.5 w-3.5" /> {tr("Решено")}
                        </Button>
                      )}
                      <Button size="sm" variant="ghost" onClick={() => deleteReport(r.id)} aria-label={tr("Удалить")}>
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>

                  <div className="mt-3 border-t border-border pt-3">
                    <label className="mb-1 block text-xs font-medium text-muted-foreground">
                      {tr("Заметки модератора")}
                    </label>
                    <textarea
                      value={notesDraft[r.id] ?? r.admin_notes ?? ""}
                      onChange={(e) =>
                        setNotesDraft((d) => ({ ...d, [r.id]: e.target.value.slice(0, 4000) }))
                      }
                      rows={2}
                      maxLength={4000}
                      placeholder={tr("Внутренние заметки видны только администраторам…")}
                      className="w-full rounded-md border border-border bg-background p-2 text-xs focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                    <div className="mt-1 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => toggleHistory(r.id)}
                        className="inline-flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground"
                      >
                        <History className="h-3 w-3" />
                        {historyOpen[r.id] ? tr("Скрыть историю") : tr("История изменений")}
                      </button>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={
                          notesSaving[r.id] ||
                          notesDraft[r.id] === undefined ||
                          (notesDraft[r.id] ?? "") === (r.admin_notes ?? "")
                        }
                        onClick={() => saveNotes(r.id)}
                      >
                        {notesSaving[r.id] ? tr("Сохранение…") : tr("Сохранить заметки")}
                      </Button>
                    </div>

                    {historyOpen[r.id] && (
                      <div className="mt-2 rounded-md bg-muted/40 p-2">
                        {historyLoading[r.id] ? (
                          <p className="text-[11px] text-muted-foreground">{tr("Загрузка истории…")}</p>
                        ) : (historyData[r.id]?.length ?? 0) === 0 ? (
                          <p className="text-[11px] text-muted-foreground">{tr("История пуста.")}</p>
                        ) : (
                          <ol className="space-y-1 text-[11px]">
                            {historyData[r.id].map((h) => {
                              const label = (s: ReportHistoryEntry["new_status"] | null) =>
                                s === "new" ? tr("новое") : s === "in_progress" ? tr("в работе") : s === "resolved" ? tr("решено") : "—";
                              return (
                                <li key={h.id} className="flex flex-wrap items-baseline gap-x-2">
                                  <span className="tabular-nums text-muted-foreground">
                                    {new Date(h.changed_at).toLocaleString("ru-RU")}
                                  </span>
                                  <span>
                                    {h.old_status ? (
                                      <>
                                        <span className="text-muted-foreground">{label(h.old_status)}</span>
                                        {" → "}
                                      </>
                                    ) : (
                                      <span className="text-muted-foreground">{tr("создано ·")} </span>
                                    )}
                                    <span className="font-medium">{label(h.new_status)}</span>
                                  </span>
                                  {h.note && <span className="text-muted-foreground">«{h.note}»</span>}
                                </li>
                              );
                            })}
                          </ol>
                        )}
                      </div>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
          {!reportsLoading && reportsHasMore && (
            <div className="mt-3 flex justify-center">
              <Button
                size="sm"
                variant="outline"
                disabled={reportsLoadingMore}
                onClick={() => loadReports({ append: true, offset: reports.length })}
              >
                {reportsLoadingMore ? tr("Загрузка…") : tr("Показать ещё")}
              </Button>
            </div>
          )}
        </section>
      )}
      </div>
    </main>
  );
}

function DiagnosticsPanel({
  open,
  onToggle,
  isAdmin,
  diagnostics,
  onRefresh,
}: {
  open: boolean;
  onToggle: () => void;
  isAdmin: boolean;
  diagnostics: Diagnostics | null;
  onRefresh: () => void | Promise<void>;
}) {
  const [refreshing, setRefreshing] = useState(false);
  const sessionOk = !!diagnostics?.sessionPresent;
  const expiresInMs = diagnostics?.expiresAt
    ? new Date(diagnostics.expiresAt).getTime() - Date.now()
    : null;
  const expiresLabel =
    expiresInMs == null
      ? "—"
      : expiresInMs <= 0
        ? tr("истекла")
        : tr("через {0} мин", [Math.round(expiresInMs / 60000)]);

  return (
    <div className="rounded-lg border border-border bg-muted/30 text-xs">
      <button
        type="button"
        onClick={onToggle}
        className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left"
      >
        <span className="flex items-center gap-2">
          <Activity className="h-3.5 w-3.5 text-muted-foreground" />
          <span className="font-medium">{tr("Диагностика")}</span>
          <Badge ok={sessionOk} label={sessionOk ? tr("сессия") : tr("нет сессии")} />
          <Badge ok={isAdmin} label={isAdmin ? "admin" : tr("не admin")} />
        </span>
        {open ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
      </button>
      {open && (
        <div className="space-y-2 border-t border-border/60 px-3 py-2">
          <dl className="grid grid-cols-[140px_1fr] gap-x-3 gap-y-1 font-mono text-[11px]">
            <dt className="text-muted-foreground">email</dt>
            <dd className="break-all">{diagnostics?.email ?? "—"}</dd>
            <dt className="text-muted-foreground">user id</dt>
            <dd className="break-all">{diagnostics?.userId ?? "—"}</dd>
            <dt className="text-muted-foreground">{tr("провайдер")}</dt>
            <dd>{diagnostics?.provider ?? "—"}</dd>
            <dt className="text-muted-foreground">{tr("истекает")}</dt>
            <dd>
              {diagnostics?.expiresAt ?? "—"}
              <span className="ml-1 text-muted-foreground">({expiresLabel})</span>
            </dd>
            <dt className="text-muted-foreground">has_role rpc</dt>
            <dd>
              {diagnostics?.rpcOk ? "ok" : tr("ошибка")} → {String(diagnostics?.rpcResult ?? "null")}
              {diagnostics?.rpcError && (
                <span className="ml-1 text-destructive">({diagnostics.rpcError})</span>
              )}
            </dd>
            <dt className="text-muted-foreground">{tr("проверено")}</dt>
            <dd>{diagnostics?.checkedAt ?? "—"}</dd>
          </dl>
          <div className="flex justify-end">
            <Button
              size="sm"
              variant="outline"
              disabled={refreshing}
              onClick={async () => {
                setRefreshing(true);
                try {
                  await onRefresh();
                } finally {
                  setRefreshing(false);
                }
              }}
            >
              <RefreshCw className={"mr-1 h-3.5 w-3.5 " + (refreshing ? "animate-spin" : "")} />
              {tr("Обновить")}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

function Badge({ ok, label }: { ok: boolean; label: string }) {
  return (
    <span
      className={
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium " +
        (ok
          ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
          : "bg-destructive/10 text-destructive")
      }
    >
      <span className={"h-1.5 w-1.5 rounded-full " + (ok ? "bg-emerald-500" : "bg-destructive")} />
      {label}
    </span>
  );
}

