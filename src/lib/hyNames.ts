// Armenian renderings of place, church, region and uezd names, keyed by the
// Russian source string. Loaded only while the Armenian interface is active.
import { useEffect, useState } from "react";
import type { Lang } from "@/lib/i18n";

export type NameKind = "settlement" | "church" | "region" | "uezd";
export type HyDict = Record<NameKind, Record<string, string>>;

const KINDS: NameKind[] = ["settlement", "church", "region", "uezd"];
const ARMENIAN = /[\u0531-\u0587]/;
let cached: Promise<HyDict | null> | null = null;

function load(): Promise<HyDict | null> {
  cached ??= fetch("/data/hy-names.json")
    .then((r) => (r.ok ? (r.json() as Promise<HyDict>) : null))
    .catch(() => null);
  return cached;
}

export function useHyNames(lang: Lang): HyDict | null {
  const [dict, setDict] = useState<HyDict | null>(null);
  useEffect(() => {
    if (lang !== "hy") return;
    let alive = true;
    void load().then((d) => { if (alive) setDict(d); });
    return () => { alive = false; };
  }, [lang]);
  return lang === "hy" ? dict : null;
}

/** Armenian form of a Russian name; "" when unknown (callers fall back to English). */
export function hyOf(dict: HyDict, kind: NameKind, ru: unknown): string {
  const v = typeof ru === "string" ? ru.trim() : "";
  if (!v) return "";
  const table = dict[kind];
  const direct = table[v];
  if (direct) return direct;
  // Merged cards join several names: translate only when every part is known,
  // so a card never mixes Armenian with untranslated fragments.
  for (const sep of [" | ", "|", "; ", " / ", ", "]) {
    const parts = v.split(sep).map((p) => p.trim()).filter(Boolean);
    if (parts.length < 2) continue;
    const out = parts.map((p) => hyOf(dict, kind, p));
    return out.every(Boolean) ? out.join(sep === "|" ? " | " : sep) : "";
  }
  // "Ахути (II)", "Квалони I": the numeral of a same-named parish stays as written.
  const numbered = /^(.*?)\s*(\(?\b[IVX]+\b\)?)$/.exec(v);
  if (numbered?.[1]) {
    const base = hyOf(dict, kind, numbered[1]);
    return base ? `${base} ${numbered[2]}` : "";
  }
  return "";
}

type Localised = Record<string, unknown>;

/** Adds `hy` to the localised name fields of a map feature's properties (or of an unlocated item). */
export function withHyNames<T extends Record<string, any>>(props: T, dict: HyDict): T {
  const out: Record<string, any> = { ...props };
  for (const kind of KINDS) {
    const cur = props[kind] as Localised | undefined;
    if (!cur || typeof cur !== "object" || cur["hy"]) continue;
    // Other archives label regions and uezds with a suffix; the dictionary is keyed by the source value.
    const place = props["place"] as Record<string, unknown> | undefined;
    const source = place && kind === "region" ? place["region_ru"] : place && kind === "uezd" ? place["uezd_ru"] : cur["ru"];
    let hy = hyOf(dict, kind, source) || hyOf(dict, kind, cur["ru"]);
    // Other archives: an Armenian-script alias from the source index beats a transliteration.
    if (kind === "settlement" && typeof place?.["aliases"] === "string") {
      const alias = (place["aliases"] as string).split("|").map((a) => a.trim()).find((a) => ARMENIAN.test(a));
      if (alias) hy = alias;
    }
    if (hy) out[kind] = { ...cur, hy };
  }
  if (Array.isArray(props["members"])) {
    out["members"] = (props["members"] as Record<string, any>[]).map((m) => withHyNames(m, dict));
  }
  return out as T;
}
