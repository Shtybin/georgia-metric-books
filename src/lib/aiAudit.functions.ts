import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

import parishesRaw from "../../public/data/parishes.geojson?raw";
import catalogRaw from "../../public/data/niag-catalog.json?raw";

const parishes = JSON.parse(parishesRaw) as GeoJSON.FeatureCollection<
  GeoJSON.Point,
  Record<string, any>
>;

interface CatalogEntry {
  s: string; // settlement_name_en
  c: string; // church_name_en
  y: string; // years_range
  m: string; // missing years
  ref: string;
}
interface CatalogShape {
  source: string;
  byDistrict: Record<string, CatalogEntry[]>;
}
const catalog = JSON.parse(catalogRaw) as CatalogShape;
const catalogIndex = catalog.byDistrict ?? {};

// ---- Pricing (USD per 1M tokens) ---------------------------------------
const PRICING: Record<string, { in: number; out: number }> = {
  "google/gemini-2.5-flash-lite": { in: 0.1, out: 0.4 },
  "google/gemini-2.5-flash": { in: 0.3, out: 2.5 },
  "google/gemini-2.5-pro": { in: 1.25, out: 10 },
  "google/gemini-3-flash-preview": { in: 0.3, out: 2.5 },
  "openai/gpt-5": { in: 2.5, out: 10 },
  "openai/gpt-5-mini": { in: 0.25, out: 2 },
};
function priceUsd(model: string, tIn: number, tOut: number) {
  const p = PRICING[model] ?? PRICING["google/gemini-2.5-flash-lite"];
  return (tIn * p.in + tOut * p.out) / 1_000_000;
}

// ---- PDF context lookup (Phase 2 grounding) ----------------------------
// Pulls short excerpts from `pdf_text_chunks` whose decade overlaps the
// card's year range and whose content mentions the settlement.
async function pickPdfContext(
  settlementEn: string | undefined,
  settlementRu: string | undefined,
  startYear: number | null,
  endYear: number | null,
): Promise<{ text: string; sources: string[] }> {
  const s = (settlementEn ?? "").trim();
  const sr = (settlementRu ?? "").trim();
  if (!s && !sr) return { text: "", sources: [] };
  if (startYear == null || startYear > 1870) return { text: "", sources: [] };
  const lo = Math.max(1819, Math.min(startYear, 1870));
  const hi = Math.min(1870, Math.max(endYear ?? startYear, 1819));
  const needle = (s || sr).replace(/[%_\\]/g, "");
  if (needle.length < 3) return { text: "", sources: [] };
  try {
    const { data } = await supabaseAdmin
      .from("pdf_text_chunks")
      .select("source_name, page_from, page_to, content")
      .lte("decade_start", hi)
      .gte("decade_end", lo)
      .ilike("content", `%${needle}%`)
      .limit(3);
    if (!data || data.length === 0) return { text: "", sources: [] };
    const excerpts: string[] = [];
    const sources: string[] = [];
    for (const row of data as any[]) {
      const idx = (row.content as string).toLowerCase().indexOf(needle.toLowerCase());
      const start = Math.max(0, idx - 300);
      const end = Math.min((row.content as string).length, idx + 800);
      excerpts.push(
        `[${row.source_name} стр.${row.page_from}-${row.page_to}]\n…${(row.content as string).slice(start, end)}…`,
      );
      sources.push(`${row.source_name}#p${row.page_from}`);
    }
    return { text: excerpts.join("\n\n"), sources };
  } catch {
    return { text: "", sources: [] };
  }
}

import { GENERIC_REGIONS, deriveFindings } from "./aiAuditFindings";


// Normalize an uezd/region label to the same key used in catalog.byDistrict
function normDistrict(uezd: string | undefined | null): string {
  if (!uezd) return "";
  return uezd.trim().toLowerCase();
}

// Russian → English transliteration of uezd labels seen in feature props,
// because catalog is keyed by English forms ("kutaisskiy uezd", "imeretiya")
const RU_TO_EN: Array<[RegExp, string]> = [
  [/кутаис\w*\s*уезд/, "kutaisskiy uezd"],
  [/гори\w*\s*уезд/, "goriyskiy uezd"],
  [/телав\w*\s*уезд/, "telavskiy uezd"],
  [/тифлис\w*\s*уезд|тбилис\w*\s*уезд/, "tbilisskiy uezd"],
  [/душет\w*\s*уезд/, "dushetskiy uezd"],
  [/ахалцих\w*\s*уезд/, "akhaltsikhskiy uezd"],
  [/шорапан\w*\s*уезд/, "shorapanskiy uezd"],
  [/рачин\w*\s*уезд/, "rachinskiy uezd"],
  [/озургет\w*\s*уезд/, "ozurgetskiy uezd"],
  [/сенакс\w*\s*уезд/, "senakskiy uezd"],
  [/зугдид\w*\s*уезд/, "zugdidskiy uezd"],
  [/имерет/, "imeretiya"],
  [/гури/, "guriya"],
  [/мегрел/, "megreliya"],
  [/абхаз/, "abkhaziya"],
  [/осети/, "osetiya"],
  [/кахети/, "kakhetiya"],
];
function ruToEnDistrict(u: string): string {
  const k = u.toLowerCase();
  for (const [re, en] of RU_TO_EN) if (re.test(k)) return en;
  return k;
}

function pickCatalogContext(
  uezd: string | undefined,
  startYear: number | null,
  endYear: number | null,
): { entries: CatalogEntry[]; text: string } {
  const enKey = ruToEnDistrict(uezd ?? "");
  const list = catalogIndex[enKey] ?? [];
  const start = startYear ?? 1800;
  const end = endYear ?? 1900;
  const filtered = list.filter((e) => {
    if (!e.y) return true;
    const m = e.y.match(/(\d{4})/g);
    if (!m) return true;
    const ys = m.map(Number);
    const lo = Math.min(...ys);
    const hi = Math.max(...ys);
    return hi >= start - 2 && lo <= end + 2;
  });
  let acc = `Уезд (нормализован): ${enKey || "—"}\n`;
  const out: CatalogEntry[] = [];
  for (const e of filtered) {
    const block = `- ${e.s || "—"} | ${e.c || "—"} | годы ${e.y || "?"}${e.m ? " | пропуски " + e.m : ""}\n`;
    if (acc.length + block.length > 12000) break;
    acc += block;
    out.push(e);
  }
  return { entries: out, text: acc };
}


// ---- Schemas -----------------------------------------------------------
const startSchema = z.object({
  budgetUsd: z.number().min(0.1).max(1000).default(100),
  model: z.string().default("google/gemini-2.5-flash-lite"),
  scope: z.string().default("all"), // "all" | "uezd:<key>" | "ids:1,2,3"
  notes: z.string().max(500).optional(),
});

const batchSchema = z.object({
  runId: z.string().uuid(),
  size: z.number().min(1).max(20).default(5),
});

const reviewSchema = z.object({
  id: z.string().uuid(),
  decision: z.enum(["approved", "rejected"]),
  note: z.string().max(500).optional(),
});

// ---- assert helpers ----------------------------------------------------
async function assertEditor(userId: string) {
  const { data, error } = await supabaseAdmin.rpc("has_min_role", {
    _user_id: userId,
    _min_role: "editor",
  });
  if (error || data !== true) {
    throw new Error("Forbidden: editor role required");
  }
}

// ---- featureId selection -----------------------------------------------
function selectFeatureIds(scope: string): number[] {
  if (scope.startsWith("ids:")) {
    return scope
      .slice(4)
      .split(",")
      .map((s) => parseInt(s.trim(), 10))
      .filter((n) => Number.isFinite(n));
  }
  if (scope.startsWith("uezd:")) {
    const key = scope.slice(5).toLowerCase();
    return parishes.features
      .filter((f) => {
        const u = (f.properties.uezd?.ru || f.properties.uezd?.en || "")
          .toLowerCase();
        return u.includes(key);
      })
      .map((f) => f.id as number)
      .filter((n) => Number.isFinite(n));
  }
  return parishes.features
    .map((f) => f.id as number)
    .filter((n) => Number.isFinite(n));
}

// ---- AI call -----------------------------------------------------------
const TOOL_SCHEMA = {
  type: "object",
  properties: {
    settlement_ok: { type: "boolean" },
    settlement_correction: { type: "string" },
    uezd_ok: { type: "boolean" },
    uezd_correction: { type: "string" },
    church_ok: { type: "boolean" },
    church_corrections: {
      type: "array",
      items: { type: "string" },
    },
    years_ok: { type: "boolean" },
    years_correction: {
      type: "object",
      description:
        "ТОЛЬКО для РАСШИРЕНИЯ диапазона. yearsRaw — объект {ru,en,ka} с одинаковой строкой 'YYYY-YYYY' во всех языках. startYear/endYear — целые числа, расширяющие текущий диапазон. НИКОГДА не сокращай.",
      properties: {
        yearsRaw: {
          type: "object",
          properties: {
            ru: { type: "string" },
            en: { type: "string" },
            ka: { type: "string" },
          },
          required: ["ru", "en", "ka"],
        },
        startYear: { type: "integer" },
        endYear: { type: "integer" },
      },
      required: ["yearsRaw"],
    },
    missing_years_ok: { type: "boolean" },
    missing_years_correction: { type: "string" },
    confidence: { type: "number", minimum: 0, maximum: 1 },
    rationale: { type: "string" },
    sources: {
      type: "array",
      items: { type: "string" },
      description: "Цитаты из каталога / URL архива",
    },
  },
  required: ["confidence", "rationale"],
  additionalProperties: false,
} as const;

const SYSTEM_PROMPT = `Ты — модератор грузинского архивного атласа метрических книг (НИАГ Ф.489 оп.6).
По карточке точки проверь название селения, уезда/района, церквей, диапазона годов и пропущенных лет.

ИЕРАРХИЯ ИСТОЧНИКОВ (используй СТРОГО в этом порядке приоритета):
1. ОФИЦИАЛЬНЫЙ САЙТ АРХИВА (archival-services.gov.ge/saeklesio/ и связанные external_sources URL карточки) — ПЕРВИЧНЫЙ источник истины. Структура сайта: СПРАВА — вкладки УЕЗДОВ (данные ДО 1871 года), СЛЕВА — вкладки РАЙОНОВ (данные ПОСЛЕ 1871 года). Если карточка относится к периоду ≤1870 — ищи селение/церковь в правой колонке (уезд); если ≥1871 — в левой (район). При наличии URL архива в external_sources считай его авторитетным; цитируй его в sources.
2. ФРАГМЕНТЫ PDF метрических книг (если приложены) — вторичный источник, дополняет сайт. Используется когда сайт не подтверждает или не упомянут.
3. КАТАЛОГ НИАГ из контекста — третичный fallback (агрегированная выборка, может быть неполной).

Если ни один из трёх источников не подтверждает данные карточки — пиши confidence < 0.3 и оставляй *_ok=true. Никогда не выдумывай факты. Если уезд относится к общим регионам (Имеретия, Гурия, Абхазия, Мегрелия, Сванетия, Кахетия, Картли) и подробного уезда нет — не предлагай уточнений по уезду.

ОСОБЫЕ ПРАВИЛА ПО ГОДАМ (КРИТИЧНО):
1. Каталог НИАГ Ф.489 оп.6 и PDF покрывают ТОЛЬКО 1819–1870. Для лет ≥1871 опирайся ИСКЛЮЧИТЕЛЬНО на сайт архива (левая колонка районов). Если карточка содержит данные после 1870 года (напр. 1846–1916), и сайт архива их подтверждает — years_ok=true. ОТСУТСТВИЕ поздних лет в каталоге/PDF НЕ ошибка.
2. НИКОГДА не предлагай сокращать диапазон. Если источники подтверждают диапазон карточки — years_ok=true.
3. years_correction разрешён ТОЛЬКО если авторитетный источник (сайт > PDF > каталог) содержит даты ВНЕ карточного диапазона (требуется расширение startYear↓ или endYear↑). yearsRaw — объект {ru,en,ka} с одинаковой строкой "YYYY-YYYY" во всех языках. Обязательно укажи новые startYear ≤ endYear.
4. Не ломай формат: yearsRaw всегда трёхъязычный объект, startYear/endYear — целые числа.

Возвращай результат строго через инструмент propose_corrections. В поле sources перечисляй ИСТОЧНИКИ в порядке использования (URL сайта → PDF страница → цитата каталога).`;

async function callGateway(model: string, system: string, user: string) {
  const apiKey = process.env.LOVABLE_API_KEY;
  if (!apiKey) throw new Error("LOVABLE_API_KEY missing");
  const res = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
      tools: [
        {
          type: "function",
          function: {
            name: "propose_corrections",
            description: "Вернуть проверенные правки.",
            parameters: TOOL_SCHEMA,
          },
        },
      ],
      tool_choice: {
        type: "function",
        function: { name: "propose_corrections" },
      },
    }),
  });
  if (res.status === 429) throw new Error("rate_limited");
  if (res.status === 402) throw new Error("ai_credits_exhausted");
  if (!res.ok) {
    const t = await res.text();
    throw new Error(`AI gateway ${res.status}: ${t.slice(0, 200)}`);
  }
  const json = (await res.json()) as any;
  const call = json.choices?.[0]?.message?.tool_calls?.[0];
  let parsed: any = {};
  try {
    parsed = JSON.parse(call?.function?.arguments ?? "{}");
  } catch {
    parsed = {};
  }
  const usage = json.usage ?? { prompt_tokens: 0, completion_tokens: 0 };
  return {
    parsed,
    tokensIn: usage.prompt_tokens ?? 0,
    tokensOut: usage.completion_tokens ?? 0,
  };
}

// ---- Findings derivation (pure, see aiAuditFindings.ts for tests) ------
// Re-exported here so existing call sites (`deriveFindings(card, ai)` below)
// keep working unchanged.

// ---- Server functions --------------------------------------------------
export const startAuditRun = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => startSchema.parse(d))
  .handler(async ({ data, context }) => {
    const userId = (context as any).userId as string;
    await assertEditor(userId);
    const ids = selectFeatureIds(data.scope);
    const { data: row, error } = await supabaseAdmin
      .from("ai_audit_runs")
      .insert({
        model: data.model,
        budget_usd: data.budgetUsd,
        scope: data.scope,
        notes: data.notes ?? null,
        points_total: ids.length,
        points_done: 0,
        created_by: userId,
        status: "running",
      })
      .select("id")
      .single();
    if (error) throw new Error(error.message);
    return { runId: row!.id as string, total: ids.length };
  });

export const cancelAuditRun = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ runId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const userId = (context as any).userId as string;
    await assertEditor(userId);
    const now = new Date().toISOString();
    const { error } = await supabaseAdmin
      .from("ai_audit_runs")
      .update({ status: "cancelled", finished_at: now, updated_at: now })
      .eq("id", data.runId)
      .in("status", ["running", "paused"]);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const processNextBatch = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => batchSchema.parse(d))
  .handler(async ({ data, context }) => {
    const userId = (context as any).userId as string;
    await assertEditor(userId);

    const { data: run, error: runErr } = await supabaseAdmin
      .from("ai_audit_runs")
      .select("*")
      .eq("id", data.runId)
      .single();
    if (runErr || !run) throw new Error(runErr?.message ?? "run not found");
    if (run.status !== "running") {
      return { status: run.status, processed: 0, spentUsd: Number(run.spent_usd), pointsDone: run.points_done, pointsTotal: run.points_total };
    }
    if (Number(run.spent_usd) >= Number(run.budget_usd)) {
      const now = new Date().toISOString();
      await supabaseAdmin
        .from("ai_audit_runs")
        .update({ status: "budget_exhausted", finished_at: now, updated_at: now })
        .eq("id", run.id);
      return { status: "budget_exhausted", processed: 0, spentUsd: Number(run.spent_usd), pointsDone: run.points_done, pointsTotal: run.points_total };
    }

    const ids = selectFeatureIds(run.scope as string);
    const slice = ids.slice(run.points_done, run.points_done + data.size);
    if (slice.length === 0) {
      await supabaseAdmin
        .from("ai_audit_runs")
        .update({ status: "done", finished_at: new Date().toISOString() })
        .eq("id", run.id);
      return { status: "done", processed: 0, spentUsd: Number(run.spent_usd), pointsDone: run.points_done, pointsTotal: run.points_total };
    }

    const runRow = run; // non-null capture for async closures
    let spent = Number(runRow.spent_usd);
    const budget = Number(run.budget_usd);
    const findingsToInsert: any[] = [];
    const DEADLINE_MS = 45_000; // keep under edge ~60s timeout
    const startedAt = Date.now();
    let budgetHit = false;

    async function processOne(featureId: number) {
      const feat = parishes.features.find((f) => f.id === featureId);
      if (!feat) return;
      const p = feat.properties;
      const card = {
        feature_id: featureId,
        settlement: p.settlement,
        church: p.church,
        region: p.region,
        uezd: p.uezd,
        yearsRaw: p.yearsRaw,
        missingRaw: p.missingRaw,
        startYear: p.startYear,
        endYear: p.endYear,
      };
      const ctx = pickCatalogContext(
        card.uezd?.ru || card.uezd?.en || card.region?.ru,
        card.startYear,
        card.endYear,
      );
      const coverageNote =
        card.startYear != null && card.startYear > 1870
          ? "\n\nВНИМАНИЕ: карточка целиком вне покрытия каталога НИАГ Ф.489 оп.6 (1819–1870). Сравнение по годам недоступно — оставь years_ok=true."
          : card.endYear != null && card.endYear > 1870
            ? "\n\nВНИМАНИЕ: часть диапазона карточки выходит за пределы каталога НИАГ Ф.489 оп.6 (1819–1870). Отсутствие поздних лет в каталоге НЕ ошибка."
            : "";
      // Phase 2: ground against PDF excerpts when card falls within 1819–1870
      const pdf = await pickPdfContext(
        card.settlement?.en,
        card.settlement?.ru,
        card.startYear,
        card.endYear,
      );
      const pdfBlock = pdf.text
        ? `\n\nФРАГМЕНТЫ ИЗ PDF МЕТРИЧЕСКИХ КНИГ (вторичный источник, латинская транслитерация грузинского):\n${pdf.text}\n\nПодсказки транслитерации: "Tbilisi", "mcxeTa", "ekl." = церковь, "RvTismSoblis" = Богородицы, "wm." = святой.`
        : "";

      // Priority-1 source: per-feature archive URLs from external_sources
      const { data: srcRows } = await supabaseAdmin
        .from("external_sources")
        .select("url, title, provider")
        .eq("feature_id", featureId)
        .limit(8);
      const archiveBlock = (srcRows && srcRows.length)
        ? `\n\nССЫЛКИ НА САЙТ АРХИВА (ПРИОРИТЕТ #1 — проверь именно эти страницы; справа — уезды до 1871, слева — районы с 1871):\n${(srcRows as any[]).map((s) => `- ${s.url}${s.title ? "  // " + s.title : ""}${s.provider ? "  [" + s.provider + "]" : ""}`).join("\n")}`
        : `\n\nССЫЛКИ НА САЙТ АРХИВА: (в external_sources карточки ссылок нет — отметь это в rationale и опускайся к PDF/каталогу)`;

      const periodHint = (card.endYear ?? 0) >= 1871
        ? "\nПЕРИОД КАРТОЧКИ затрагивает ≥1871 — на сайте архива ищи СЛЕВА во вкладке РАЙОНА."
        : (card.startYear ?? 9999) <= 1870
          ? "\nПЕРИОД КАРТОЧКИ ≤1870 — на сайте архива ищи СПРАВА во вкладке УЕЗДА."
          : "";

      const userMsg = `КАРТОЧКА:\n${JSON.stringify(card, null, 2)}${archiveBlock}${periodHint}${pdfBlock}\n\nКАТАЛОГ НИАГ (третичный fallback, ${ctx.entries.length} записей):\n${ctx.text || "(нет совпадений по уезду/годам)"}${coverageNote}`;
      try {
        let r = await callGateway(runRow.model as string, SYSTEM_PROMPT, userMsg);
        let ai = r.parsed;
        let cost = priceUsd(runRow.model as string, r.tokensIn, r.tokensOut);
        spent += cost;
        let tokIn = r.tokensIn;
        let tokOut = r.tokensOut;
        let escalated = false;

        // Phase 2: Reviewer escalation to GPT-5 when confidence is low or
        // any *_ok flag is false (potential correction). Skips if budget tight.
        const conf0 = Number(ai.confidence ?? 0);
        const hasFlag = ai && (ai.settlement_ok === false || ai.uezd_ok === false || ai.church_ok === false || ai.years_ok === false || ai.missing_years_ok === false);
        const isPro = (runRow.model as string) === "google/gemini-2.5-pro";
        if (isPro && (conf0 < 0.5 || hasFlag) && spent < budget * 0.9) {
          try {
            const reviewerMsg = `ПЕРВИЧНЫЙ АНАЛИЗ (Gemini 2.5 Pro):\n${JSON.stringify(ai, null, 2)}\n\n---\n\n${userMsg}\n\nПроверь и при необходимости скорректируй. Верни итог через инструмент.`;
            const rev = await callGateway("openai/gpt-5", SYSTEM_PROMPT, reviewerMsg);
            ai = rev.parsed;
            const revCost = priceUsd("openai/gpt-5", rev.tokensIn, rev.tokensOut);
            cost += revCost;
            spent += revCost;
            tokIn += rev.tokensIn;
            tokOut += rev.tokensOut;
            escalated = true;
          } catch (e: any) {
            if (e?.message === "ai_credits_exhausted") { budgetHit = true; }
          }
        }

        const rows = deriveFindings(card, ai);
        const conf = Number(ai.confidence ?? 0);
        const baseSources: string[] = Array.isArray(ai.sources) ? ai.sources.slice(0, 10) : [];
        const sources = [...baseSources, ...pdf.sources, ...(escalated ? ["reviewer:openai/gpt-5"] : [])];
        if (rows.length === 0) {
          findingsToInsert.push({
            run_id: runRow.id, feature_id: featureId, kind: "other", severity: "info",
            confidence: conf, current: card, proposed: {},
            rationale: (ai.rationale ?? "ОК — расхождений не найдено") + (escalated ? " [reviewer:gpt-5]" : ""),
            sources, tokens_in: tokIn, tokens_out: tokOut, cost_usd: cost, status: "approved",
          });
        } else {
          for (const row of rows) {
            findingsToInsert.push({
              run_id: runRow.id, feature_id: featureId, kind: row.kind, severity: row.severity,
              confidence: conf, current: row.current, proposed: row.proposed,
              rationale: (row.rationale || ai.rationale || "") + (escalated ? " [reviewer:gpt-5]" : ""),
              sources, tokens_in: tokIn, tokens_out: tokOut, cost_usd: cost, status: "pending",
            });
          }
        }
      } catch (e: any) {
        if (e?.message === "ai_credits_exhausted") { budgetHit = true; return; }
        findingsToInsert.push({
          run_id: runRow.id, feature_id: featureId, kind: "other", severity: "error",
          confidence: 0, current: card, proposed: {},
          rationale: `Ошибка вызова AI: ${e?.message ?? String(e)}`,
          sources: [], tokens_in: 0, tokens_out: 0, cost_usd: 0, status: "rejected",
        });
      }
    }

    // Process the batch with limited concurrency; stop early on deadline/budget
    // so the HTTP response always returns before the edge proxy times out.
    const CONCURRENCY = 3;
    let cursor = 0;
    let processed = 0;
    async function worker() {
      while (cursor < slice.length) {
        if (budgetHit || spent >= budget) break;
        if (Date.now() - startedAt > DEADLINE_MS) break;
        const idx = cursor++;
        await processOne(slice[idx]);
        processed += 1;
      }
    }
    await Promise.all(
      Array.from({ length: Math.min(CONCURRENCY, slice.length) }, () => worker()),
    );

    if (budgetHit) {
      const now = new Date().toISOString();
      await supabaseAdmin
        .from("ai_audit_runs")
        .update({ status: "budget_exhausted", finished_at: now, updated_at: now })
        .eq("id", runRow.id);
    }

    if (findingsToInsert.length) {
      const { error: insErr } = await supabaseAdmin
        .from("ai_audit_findings")
        .insert(findingsToInsert);
      if (insErr) console.error("findings insert", insErr);
    }

    const newDone = runRow.points_done + processed;
    const finished = newDone >= runRow.points_total || spent >= budget;
    const nextStatus = spent >= budget ? "budget_exhausted" : finished ? "done" : "running";

    // Respect external cancellation: re-read current status and skip status
    // overwrite if the run is no longer "running" (e.g. user clicked Stop).
    const { data: latest } = await supabaseAdmin
      .from("ai_audit_runs")
      .select("status")
      .eq("id", runRow.id)
      .single();
    const currentStatus = (latest?.status as string) ?? "running";
    const wasCancelled = currentStatus !== "running";

    const updatePayload: {
      points_done: number;
      spent_usd: number;
      updated_at: string;
      status?: "budget_exhausted" | "cancelled" | "done" | "failed" | "paused" | "running";
      finished_at?: string | null;
    } = { points_done: newDone, spent_usd: spent, updated_at: new Date().toISOString() };
    if (!wasCancelled) {
      updatePayload.status = nextStatus;
      updatePayload.finished_at = finished ? new Date().toISOString() : null;
    }
    await supabaseAdmin
      .from("ai_audit_runs")
      .update(updatePayload)
      .eq("id", runRow.id);


    return {
      status: wasCancelled ? currentStatus : nextStatus,
      processed,
      spentUsd: spent,
      pointsDone: newDone,
      pointsTotal: runRow.points_total,
    };
  });


export const getRunStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ runId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    const userId = (context as any).userId as string;
    await assertEditor(userId);
    const { data: row, error } = await supabaseAdmin
      .from("ai_audit_runs")
      .select("*")
      .eq("id", data.runId)
      .single();
    if (error) throw new Error(error.message);
    return row;
  });

// Soft-pause длительно неактивных running-прогонов вместо отмены.
// Прогон НИКОГДА не отменяется автоматически — только переводится в paused,
// чтобы пользователь мог продолжить ровно с того же места (points_done сохраняется).
// Порог намеренно большой (30 минут) и используется heartbeat_at,
// а не updated_at, чтобы не реагировать на короткие провалы тиков.
const STALE_RUN_MS = 30 * 60 * 1000;
async function reapStaleRuns() {
  const cutoff = new Date(Date.now() - STALE_RUN_MS).toISOString();
  const now = new Date().toISOString();
  await supabaseAdmin
    .from("ai_audit_runs")
    .update({ status: "paused", paused_at: now, updated_at: now })
    .eq("status", "running")
    .lt("heartbeat_at", cutoff);
}


export const listAuditRuns = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(() => ({}))
  .handler(async ({ context }) => {
    const userId = (context as any).userId as string;
    await assertEditor(userId);
    await reapStaleRuns();
    const { data, error } = await supabaseAdmin
      .from("ai_audit_runs")
      .select("*")
      .order("started_at", { ascending: false })
      .limit(20);
    if (error) throw new Error(error.message);
    return data ?? [];
  });


export const listFindings = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({
        runId: z.string().uuid(),
        status: z.enum(["pending", "approved", "rejected", "applied", "all"]).default("pending"),
        limit: z.number().min(1).max(500).default(200),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const userId = (context as any).userId as string;
    await assertEditor(userId);
    let q = supabaseAdmin
      .from("ai_audit_findings")
      .select("*")
      .eq("run_id", data.runId)
      .order("severity", { ascending: false })
      .order("confidence", { ascending: false })
      .limit(data.limit);
    if (data.status !== "all") q = q.eq("status", data.status);
    const { data: rows, error } = await q;
    if (error) throw new Error(error.message);
    return rows ?? [];
  });

export const reviewFinding = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => reviewSchema.parse(d))
  .handler(async ({ data, context }) => {
    const userId = (context as any).userId as string;
    await assertEditor(userId);

    // Claim the finding atomically: only a pending one can be reviewed, so a
    // repeated or parallel approval cannot apply the same change twice.
    const { data: finding, error: getErr } = await supabaseAdmin
      .from("ai_audit_findings")
      .update({ status: data.decision, reviewed_by: userId, reviewed_at: new Date().toISOString() })
      .eq("id", data.id)
      .eq("status", "pending")
      .select("*")
      .maybeSingle();
    if (getErr) throw new Error(getErr.message);
    if (!finding) throw new Error("Finding not found or already reviewed");

    let newStatus: "approved" | "rejected" | "applied" = data.decision;

    if (data.decision === "approved") {
      // Apply to existing moderation surfaces depending on kind.
      const proposed = (finding.proposed ?? {}) as Record<string, any>;
      const current = (finding.current ?? {}) as Record<string, any>;
      try {
        if (finding.kind === "geolocate" && proposed.coord_suggestion_id) {
          const { error } = await supabaseAdmin.from("coord_suggestions")
            .update({ status: "approved", notes: `AI-оркестрация одобрила: ${finding.rationale ?? ""}`.slice(0, 2000) })
            .eq("id", proposed.coord_suggestion_id);
          if (error) throw new Error(error.message);
          newStatus = "applied";
        } else if (finding.kind === "missing_years" && proposed.missingRaw != null && finding.feature_id != null) {
          await supabaseAdmin.from("missing_years_suggestions").insert({
            feature_id: finding.feature_id,
            current_missing: String(current.missingRaw ?? ""),
            proposed_missing: String(proposed.missingRaw ?? ""),
            settlement_snapshot: current,
            note: `AI-аудит: ${finding.rationale ?? ""}`.slice(0, 1000),
            created_by: userId,
          });
          newStatus = "applied";
        } else if (finding.kind === "uezd") {
          await supabaseAdmin.from("uezd_corrections").insert({
            feature_id: finding.feature_id,
            current_uezd: current,
            proposed_uezd: proposed,
            settlement_snapshot: {},
            region_snapshot: {},
            note: `AI-аудит: ${finding.rationale ?? ""}`.slice(0, 1000),
            created_by: userId,
          });
          newStatus = "applied";
        } else if ((proposed as any)?.edit_patch && finding.feature_id != null) {
          // Deep-check (screening + Gemini) correction: merge name/coords into the
          // latest published card and publish it as a full "edit" override.
          const { data: prev } = await supabaseAdmin
            .from("feature_overrides")
            .select("data")
            .eq("feature_id", finding.feature_id)
            .eq("action", "edit")
            .eq("published", true)
            .order("updated_at", { ascending: false })
            .limit(1)
            .maybeSingle();
          const base = ((prev?.data as any) ?? (proposed as any).base) || {};
          const merged = { ...base, ...(proposed as any).edit_patch };
          const { error: applyError } = await supabaseAdmin.from("feature_overrides").insert({
            feature_id: finding.feature_id,
            action: "edit",
            data: merged,
            published: true,
            notes: `AI-проверка #${finding.id.slice(0, 8)}: ${finding.rationale ?? ""}`.slice(0, 1000),
            created_by: userId,
          });
          if (applyError) throw new Error(applyError.message);
          newStatus = "applied";
        } else if (["settlement", "church", "years"].includes(finding.kind)) {
          await supabaseAdmin.from("feature_overrides").insert({
            feature_id: finding.feature_id,
            action: "patch",
            data: { ai_audit: { kind: finding.kind, proposed } },
            published: false,
            notes: `AI-аудит #${finding.id.slice(0, 8)} ${finding.kind}: ${finding.rationale ?? ""}`.slice(0, 1000),
            created_by: userId,
          });
          newStatus = "applied";
        } else if (finding.kind === "geolocate") {
          // Promote the linked coord_suggestion to 'approved' so the standard
          // Suggestions workflow can place the point on the map.
          const suggestionId = (proposed as any)?.coord_suggestion_id;
          if (suggestionId) {
            await supabaseAdmin
              .from("coord_suggestions")
              .update({ status: "approved", notes: `AI-оркестрация одобрила: ${finding.rationale ?? ""}`.slice(0, 2000) })
              .eq("id", suggestionId);
            newStatus = "applied";
          }
        }
      } catch (e: any) {
        console.error("apply finding failed", e);
        // Release the claim so the finding can be reviewed again.
        await supabaseAdmin
          .from("ai_audit_findings")
          .update({ status: "pending", reviewed_by: null, reviewed_at: null })
          .eq("id", data.id);
        throw e;
      }
    }


    const { error: updErr } = await supabaseAdmin
      .from("ai_audit_findings")
      .update({
        status: newStatus,
        review_note: data.note ?? null,
        reviewed_by: userId,
        reviewed_at: new Date().toISOString(),
      })
      .eq("id", data.id);
    if (updErr) throw new Error(updErr.message);
    return { ok: true, status: newStatus };
  });

// ============================================================
// Phase 2 — Merge "Селения без координат" with map points
// ============================================================
import unlocatedRaw from "../../public/data/unlocated.json?raw";

interface UnlocatedEntry {
  settlement: { en: string; ru: string; ka: string };
  church: { en: string; ru: string; ka: string };
  region: { en: string; ru: string; ka: string };
  uezd: { en: string; ru: string; ka: string };
  years: string;
  startYear: number;
  endYear: number;
  count: number;
}
const unlocated = JSON.parse(unlocatedRaw) as UnlocatedEntry[];

function norm(s: string): string {
  return (s || "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-zа-яёა-ჰ0-9\s]/giu, "")
    .replace(/\s+/g, " ")
    .trim();
}
function tokenSim(a: string, b: string): number {
  const A = new Set(norm(a).split(" ").filter(Boolean));
  const B = new Set(norm(b).split(" ").filter(Boolean));
  if (!A.size || !B.size) return 0;
  let inter = 0;
  for (const t of A) if (B.has(t)) inter += 1;
  return inter / Math.max(A.size, B.size);
}
function bestNameMatch(u: UnlocatedEntry, props: any): number {
  // pick best across en/ru/ka
  const langs = ["en", "ru", "ka"] as const;
  let best = 0;
  for (const l of langs) {
    const s = tokenSim(u.settlement?.[l] ?? "", props.settlement?.[l] ?? "");
    if (s > best) best = s;
  }
  return best;
}

export const findUnlocatedMatches = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({
        minScore: z.number().min(0).max(1).default(0.7),
        limit: z.number().min(1).max(2000).default(500),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const userId = (context as any).userId as string;
    await assertEditor(userId);

    type Match = {
      unlocatedIndex: number;
      featureId: number;
      score: number;
      settlement: string;
      region: string;
      church: string;
      years: string;
      featureSettlement: string;
      featureRegion: string;
      featureUezd: string;
      isGenericRegion: boolean;
    };
    const matches: Match[] = [];

    for (let i = 0; i < unlocated.length; i += 1) {
      const u = unlocated[i];
      const uRegion = norm(u.region?.ru || u.region?.en || "");
      const uUezd = norm(u.uezd?.ru || u.uezd?.en || "");
      const isGeneric =
        GENERIC_REGIONS.has(uRegion) || GENERIC_REGIONS.has(uUezd);

      let best: Match | null = null;
      for (const f of parishes.features) {
        const p = f.properties as any;
        const score = bestNameMatch(u, p);
        if (score < data.minScore) continue;

        // region/uezd guard: only merge when region or uezd aligns
        const fRegion = norm(p.region?.ru || p.region?.en || "");
        const fUezd = norm(p.uezd?.ru || p.uezd?.en || "");
        const regionAligned =
          (uRegion && (uRegion === fRegion || uRegion === fUezd)) ||
          (uUezd && (uUezd === fRegion || uUezd === fUezd));
        if (!regionAligned && !isGeneric) continue;

        // church similarity bumps confidence (not required)
        const churchSim =
          (["en", "ru", "ka"] as const).reduce(
            (m, l) =>
              Math.max(
                m,
                tokenSim(u.church?.[l] ?? "", p.church?.[l] ?? ""),
              ),
            0,
          );
        const combined = score * 0.7 + churchSim * 0.3;

        if (!best || combined > best.score) {
          best = {
            unlocatedIndex: i,
            featureId: Number(f.id),
            score: Number(combined.toFixed(3)),
            settlement: u.settlement?.ru || u.settlement?.en || "",
            region: u.region?.ru || u.region?.en || "",
            church: u.church?.ru || u.church?.en || "",
            years: u.years,
            featureSettlement:
              p.settlement?.ru || p.settlement?.en || "",
            featureRegion: p.region?.ru || p.region?.en || "",
            featureUezd: p.uezd?.ru || p.uezd?.en || "",
            isGenericRegion: isGeneric,
          };
        }
      }
      if (best) matches.push(best);
      if (matches.length >= data.limit) break;
    }

    matches.sort((a, b) => b.score - a.score);
    return {
      total: matches.length,
      genericRegionSkipped: matches.filter((m) => m.isGenericRegion).length,
      matches,
    };
  });

export const applyUnlocatedMerge = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({
        featureId: z.number().int(),
        unlocatedIndex: z.number().int(),
        note: z.string().max(500).optional(),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    const userId = (context as any).userId as string;
    await assertEditor(userId);
    const u = unlocated[data.unlocatedIndex];
    if (!u) throw new Error("unlocated entry not found");
    const { error } = await supabaseAdmin.from("feature_overrides").insert({
      feature_id: data.featureId,
      action: "merge_unlocated",
      data: { unlocated: u, unlocatedIndex: data.unlocatedIndex } as any,
      published: false,
      notes: (data.note ?? `AI-аудит Этап 2: слияние "${u.settlement?.ru || u.settlement?.en}" из списка без координат`).slice(0, 1000),
      created_by: userId,
    });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

