// Language of the admin area. Texts stay in Russian in the code and are looked
// up by that Russian string in /data/admin-i18n/<lang>.json (loaded on demand).
import { useEffect, useSyncExternalStore } from "react";
import type { Lang } from "@/lib/i18n";

type Dict = Record<string, string>;
export const ADMIN_LANGS: Lang[] = ["ru", "en", "ka", "hy"];
const STORAGE_KEY = "admin_lang";

let lang: Lang = "ru";
let dict: Dict | null = null;
let snapshot = "ru:0";
let version = 0;
let started = false;
const listeners = new Set<() => void>();
const cache: Partial<Record<Lang, Promise<Dict | null>>> = {};

function emit() {
  version += 1;
  snapshot = `${lang}:${version}`;
  listeners.forEach((l) => l());
}

function load(l: Lang): Promise<Dict | null> {
  cache[l] ??= fetch(`/data/admin-i18n/${l}.json`)
    .then((r) => (r.ok ? (r.json() as Promise<Dict>) : null))
    .catch(() => null);
  return cache[l]!;
}

/** Translates a Russian admin text; `{0}`, `{1}`… are replaced with `args`. */
export function tr(text: string, args?: unknown[]): string {
  let out = text;
  if (dict) {
    const core = text.trim();
    const found = dict[core];
    if (found) {
      const start = text.indexOf(core);
      out = text.slice(0, start) + found + text.slice(start + core.length);
    }
  }
  return args ? out.replace(/\{(\d+)\}/g, (_, i: string) => String(args[Number(i)] ?? "")) : out;
}

/** Language in use right now (for code outside React rendering hooks). */
export function getAdminLang(): Lang {
  return lang;
}

export function setAdminLang(next: Lang) {
  lang = next;
  try { window.localStorage.setItem(STORAGE_KEY, next); } catch { /* private mode */ }
  if (next === "ru") { dict = null; emit(); return; }
  void load(next).then((d) => {
    if (lang !== next) return;
    dict = d;
    emit();
  });
}

/** Current admin language; re-renders the caller when it or its texts change. */
export function useAdminLang(): { lang: Lang; key: string } {
  const key = useSyncExternalStore(
    (cb) => { listeners.add(cb); return () => { listeners.delete(cb); }; },
    () => snapshot,
    () => "ru:0",
  );
  useEffect(() => {
    if (started) return;
    started = true;
    let saved: string | null = null;
    try { saved = window.localStorage.getItem(STORAGE_KEY); } catch { /* private mode */ }
    if (saved && saved !== "ru" && (ADMIN_LANGS as string[]).includes(saved)) setAdminLang(saved as Lang);
  }, []);
  return { lang: key.split(":")[0] as Lang, key };
}
