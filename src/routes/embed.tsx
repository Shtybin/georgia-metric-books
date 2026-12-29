import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { z } from "zod";
import { zodValidator, fallback } from "@tanstack/zod-adapter";
import { MapView } from "@/components/map/MapView";
import type { Lang } from "@/lib/i18n";

const searchSchema = z.object({
  lang: fallback(z.enum(["ru", "en", "ka", "hy"]), "ru").default("ru"),
  archives: fallback(z.string(), "").optional(),
});

export const Route = createFileRoute("/embed")({
  validateSearch: zodValidator(searchSchema),
  head: () => ({
    meta: [
      { title: "Embeddable map — Caucasus Parish Registers Atlas" },
      { name: "description", content: "Lightweight embeddable version of the Caucasus Parish Registers Atlas, designed for inclusion in third-party sites and articles." },
      { property: "og:title", content: "Embeddable map — Caucasus Parish Registers Atlas" },
      { property: "og:description", content: "Embeddable version of the Caucasus Parish Registers interactive historical map." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: EmbedPage,
});

function EmbedPage() {
  const { lang, archives } = Route.useSearch();
  const navigate = useNavigate({ from: "/embed" });

  return (
    <main className="h-dvh w-screen overflow-hidden bg-background">
      <MapView
        embed
        lang={lang as Lang}
        archivesParam={archives || undefined}
        onArchivesChange={(v) => navigate({ search: (p: any) => { const { archives: _a, ...rest } = p; return v ? { ...rest, archives: v } : rest; }, replace: true })}
        onLangChange={(l) => navigate({ search: (p: any) => ({ ...p, lang: l }) })}
      />
    </main>
  );
}
