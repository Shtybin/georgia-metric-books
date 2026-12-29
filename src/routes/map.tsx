import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { z } from "zod";
import { zodValidator, fallback } from "@tanstack/zod-adapter";
import { MapView } from "@/components/map/MapView";
import { STRINGS, type Lang } from "@/lib/i18n";

const searchSchema = z.object({
  lang: fallback(z.enum(["ru", "en", "ka", "hy"]), "ru").default("ru"),
  archives: fallback(z.string(), "").optional(),
  place: fallback(z.string(), "").optional(),
});

export const Route = createFileRoute("/map")({
  validateSearch: zodValidator(searchSchema),
  head: ({ match }) => {
    const lang = ((match.search as any)?.lang ?? "ru") as Lang;
    const L = STRINGS[lang].landing;
    const url = `https://metrics.datatells.info/map?lang=${lang}`;
    const image = "https://metrics.datatells.info/og-map.jpg";
    return {
      meta: [
        { title: L.metaTitle },
        { name: "description", content: L.metaDesc },
        { property: "og:title", content: L.metaTitle },
        { property: "og:description", content: L.metaDesc },
        { property: "og:type", content: "website" },
        { property: "og:url", content: url },
        { property: "og:image", content: image },
        { property: "og:image:width", content: "1200" },
        { property: "og:image:height", content: "630" },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:title", content: L.metaTitle },
        { name: "twitter:description", content: L.metaDesc },
        { name: "twitter:image", content: image },
      ],
      links: [
        { rel: "canonical", href: url },
        { rel: "alternate", hrefLang: "ru", href: "https://metrics.datatells.info/map?lang=ru" },
        { rel: "alternate", hrefLang: "en", href: "https://metrics.datatells.info/map?lang=en" },
        { rel: "alternate", hrefLang: "ka", href: "https://metrics.datatells.info/map?lang=ka" },
        { rel: "alternate", hrefLang: "hy", href: "https://metrics.datatells.info/map?lang=hy" },
        { rel: "alternate", hrefLang: "x-default", href: "https://metrics.datatells.info/map" },
      ],
    };
  },
  component: MapPage,
});

function MapPage() {
  const { lang, archives, place } = Route.useSearch();
  const navigate = useNavigate({ from: "/map" });

  return (
    <main className="h-dvh w-screen overflow-hidden bg-background">
      <MapView
        lang={lang as Lang}
        archivesParam={archives || undefined}
        focusPlace={place || undefined}
        onArchivesChange={(v) => navigate({ search: (p: any) => { const { archives: _a, ...rest } = p; return v ? { ...rest, archives: v } : rest; }, replace: true })}
        onLangChange={(l) => navigate({ search: (p: any) => ({ ...p, lang: l }) })}
      />
    </main>
  );
}
