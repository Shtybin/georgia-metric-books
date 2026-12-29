// Translations of the Russian texts that come with other archives' register
// descriptions (church names, notes, territories, place names, collections).
// They live in the database next to the records, so their visibility follows
// the archive's publication status; an unknown text stays as written.
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { Lang } from "@/lib/i18n";

export type TextKind = "church" | "note" | "area" | "settlement" | "collection";
export type TextDict = Map<string, string>;
type OtherLang = Exclude<Lang, "ru">;

const PAGE = 1000;
const key = (kind: TextKind, ru: string) => `${kind}\u0001${ru}`;
const cache = new Map<OtherLang, Promise<TextDict>>();

async function fetchDict(lang: OtherLang): Promise<TextDict> {
  const dict: TextDict = new Map();
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase
      .from("archive_text_i18n")
      .select(`kind,ru,${lang}`)
      .order("kind").order("ru")
      .range(from, from + PAGE - 1);
    if (error) throw error;
    const rows = (data ?? []) as unknown as Record<string, string>[];
    for (const r of rows) {
      const v = r[lang];
      if (v) dict.set(key(r["kind"] as TextKind, r["ru"] ?? ""), v);
    }
    if (rows.length < PAGE) break;
  }
  return dict;
}

export function loadRecordTexts(lang: Lang): Promise<TextDict | null> {
  if (lang === "ru") return Promise.resolve(null);
  let p = cache.get(lang);
  if (!p) {
    p = fetchDict(lang);
    cache.set(lang, p);
    // A failed load is retried on the next request instead of being remembered.
    p.catch(() => cache.delete(lang));
  }
  return p.catch(() => null);
}

export function useRecordTexts(lang: Lang): TextDict | null {
  const [state, setState] = useState<{ lang: Lang; dict: TextDict | null }>({ lang, dict: null });
  useEffect(() => {
    if (lang === "ru") return;
    let alive = true;
    void loadRecordTexts(lang).then((d) => { if (alive) setState({ lang, dict: d }); });
    return () => { alive = false; };
  }, [lang]);
  return lang !== "ru" && state.lang === lang ? state.dict : null;
}

/**
 * Text in the reader's language; the Russian original when no translation is known.
 * A place card joins up to three church names with "; " and may end with "(+N)":
 * each name is translated on its own, and an unknown one stays Russian.
 */
export function trText(dict: TextDict | null, kind: TextKind, ru: string): string {
  if (!dict || !ru) return ru;
  const direct = dict.get(key(kind, ru));
  if (direct) return direct;
  if (kind !== "church") return ru;
  const tail = /^(.*?)(\s*\(\+\d+\))$/.exec(ru);
  const body = tail ? tail[1]! : ru;
  const parts = body.split("; ");
  if (parts.length < 2 && !tail) return ru;
  return parts.map((p) => dict.get(key(kind, p.trim())) ?? p).join("; ") + (tail ? tail[2]! : "");
}

/** Sets the church name of an other-archive map feature (or list item) for the active language. */
export function withRecordTexts<T extends Record<string, any>>(props: T, dict: TextDict, lang: Lang): T {
  const church = props["church"] as Record<string, string> | undefined;
  if (!church?.["ru"]) return props;
  const t = trText(dict, "church", church["ru"]);
  return t === church["ru"] ? props : { ...props, church: { ...church, [lang]: t } };
}
