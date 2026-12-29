import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import type { Lang } from "@/lib/i18n";
import { ARCHIVES_OVERVIEW } from "@/lib/i18n-archives";
import { archiveName, HOME_ARCHIVE, isRecordsArchive, type ArchiveInfo } from "@/lib/archives";
import { loadRecordStats } from "@/lib/archiveRecords";

/** Lists every published archive with its record count, so a new archive needs rows only. */
export function ArchivesOverview({ lang }: { lang: Lang }) {
  const T = ARCHIVES_OVERVIEW[lang];
  const [archives, setArchives] = useState<ArchiveInfo[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({});

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const [arch, stats] = await Promise.all([
        supabase.from("archives").select("*").order("sort_order"),
        loadRecordStats().catch(() => []),
      ]);
      if (cancelled) return;
      setArchives((arch.data ?? []) as ArchiveInfo[]);
      setCounts(Object.fromEntries(stats.map((s) => [s.archive_id, s.records])));
    })();
    return () => { cancelled = true; };
  }, []);

  const linkClass = "text-primary underline-offset-2 hover:underline";
  return (
    <section className="mt-12 rounded-2xl border border-border bg-card p-6">
      <h2 className="font-serif text-lg font-semibold">{T.title}</h2>
      <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{T.intro}</p>
      {archives.length > 0 && (
        <ul className="mt-4 divide-y divide-border text-sm" data-testid="archives-overview">
          {archives.map((a) => {
            const records = counts[a.id] ?? 0;
            return (
              <li key={a.id} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-2">
                <span className="min-w-0 font-medium">{archiveName(a, lang)}</span>
                <span className="flex flex-wrap items-baseline gap-x-3 text-xs text-muted-foreground">
                  {a.id === HOME_ARCHIVE && <span>{T.home}</span>}
                  {records > 0 && <span>{T.records}{lang === "hy" ? "՝ " : ": "}{records.toLocaleString("ru-RU")}</span>}
                  {isRecordsArchive(a) ? (
                    <Link to="/catalog" search={{ lang, a: a.id }} className={linkClass}>{T.inCatalog}</Link>
                  ) : (
                    <Link to="/map" search={{ lang, archives: a.id }} className={linkClass}>{T.onMap}</Link>
                  )}
                </span>
              </li>
            );
          })}
        </ul>
      )}
      <p className="mt-4 text-xs leading-relaxed text-muted-foreground">{T.note}</p>
    </section>
  );
}
