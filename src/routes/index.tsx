import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, MapPin, Layers, Globe2, Landmark, BookOpen, Download } from "lucide-react";
import { useEffect, useMemo } from "react";
import { z } from "zod";
import { zodValidator, fallback } from "@tanstack/zod-adapter";
import { t, type Lang, STRINGS } from "@/lib/i18n";
import { AuthorHero, CopyrightFooter, authorName } from "@/components/AuthorCredit";
import { DonateButton } from "@/components/DonateButton";
import { NAA_SOURCES, NAA_SOURCE_LINKS } from "@/lib/i18n-archives";
import { ArchivesOverview } from "@/components/ArchivesOverview";

const searchSchema = z.object({
  lang: fallback(z.enum(["ru", "en", "ka", "hy"]), "ru").default("ru"),
});

export const Route = createFileRoute("/")({
  validateSearch: zodValidator(searchSchema),
  head: ({ match }) => {
    const lang = ((match.search as any)?.lang ?? "ru") as Lang;
    const L = STRINGS[lang].landing;
    const author = authorName(lang);
    return {
      meta: [
        { title: L.metaTitle },
        { name: "description", content: L.metaDesc },
        { name: "author", content: author },
        { property: "og:title", content: L.metaTitle },
        { property: "og:description", content: L.metaDesc },
        { property: "og:type", content: "website" },
      ],
      scripts: [
        {
          type: "application/ld+json",
          children: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "CreativeWork",
            name: L.metaTitle,
            description: L.metaDesc,
            author: { "@type": "Person", name: author, url: "https://datatells.info" },
            copyrightHolder: { "@type": "Person", name: author, url: "https://datatells.info" },
            copyrightYear: 2025,
            url: "https://metrics.datatells.info",
          }),
        },
      ],
    };
  },
  component: Index,
});

function Index() {
  const { lang } = Route.useSearch();
  const navigate = useNavigate({ from: "/" });
  const T = t(lang as Lang);
  const L = T.landing;

  // Auto-detect browser language on first visit (when ?lang= is absent from
  // the URL). Defaults to "ru" if the system language isn't ru/en/ka.
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    if (params.has("lang")) return; // user (or our redirect) already set it
    const raw = (navigator.language || "ru").toLowerCase();
    const base = raw.split("-")[0];
    const detected: Lang =
      base === "en" ? "en" : base === "ka" ? "ka" : base === "hy" ? "hy" : "ru";
    if (detected !== lang) {
      navigate({ search: { lang: detected }, replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const features = useMemo(
    () => [
      { i: MapPin, t: L.feat1Title, d: L.feat1Desc },
      { i: Layers, t: L.feat2Title, d: L.feat2Desc },
      { i: Globe2, t: L.feat3Title, d: L.feat3Desc },
    ],
    [L],
  );

  return (
    <main className="min-h-screen bg-background text-foreground">
      <div className="mx-auto max-w-5xl px-6 py-16 sm:py-24">
        <div className="flex gap-2 text-xs">
          {(["ru", "en", "ka", "hy"] as const).map((l) => (
            <Link
              key={l}
              to="/"
              search={{ lang: l }}
              className={
                "rounded-full border px-2.5 py-1 uppercase tracking-wide " +
                (lang === l
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border text-muted-foreground hover:bg-accent")
              }
            >
              {l === "ka" ? "ქარ" : l === "hy" ? "Հայ" : l}
            </Link>
          ))}
        </div>
        <p className="mt-6 font-serif text-sm uppercase tracking-[0.2em] text-muted-foreground">
          {L.eyebrow}
        </p>
        <h1 className="mt-3 font-serif text-4xl font-semibold leading-tight sm:text-6xl">
          {L.h1}
          {L.years && <span className="block text-muted-foreground">{L.years}</span>}
        </h1>
        <p className="mt-6 max-w-2xl text-lg text-muted-foreground">{L.lead}</p>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            to="/map"
            search={{ lang: "ru" }}
            className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-medium text-primary-foreground shadow-lg transition-transform hover:-translate-y-0.5"
          >
            {L.ctaRu} <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            to="/map"
            search={{ lang: "en" }}
            className="inline-flex items-center gap-2 rounded-xl border border-border bg-card px-5 py-3 text-sm font-medium hover:bg-accent"
          >
            {L.ctaEn} <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            to="/map"
            search={{ lang: "ka" }}
            className="inline-flex items-center gap-2 rounded-xl border border-border bg-card px-5 py-3 text-sm font-medium hover:bg-accent"
          >
            {L.ctaKa} <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            to="/map"
            search={{ lang: "hy" }}
            className="inline-flex items-center gap-2 rounded-xl border border-border bg-card px-5 py-3 text-sm font-medium hover:bg-accent"
          >
            Հայերեն տարբերակ <ArrowRight className="h-4 w-4" />
          </Link>
          <DonateButton lang={lang as Lang} variant="hero" />
        </div>

        <AuthorHero lang={lang as Lang} />

        {/* Prominent guide CTA */}
        <section className="mt-10">
          <div className="relative overflow-hidden rounded-2xl border-2 border-primary/40 bg-gradient-to-br from-primary/10 via-card to-card p-6 shadow-md sm:p-7">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
                  <BookOpen className="h-6 w-6" />
                </div>
                <div>
                  <p className="font-serif text-xs uppercase tracking-[0.18em] text-primary">
                    {lang === "hy" ? "Սկսեք այստեղից" : lang === "en" ? "Start here" : lang === "ka" ? "დაიწყეთ აქედან" : "Начните отсюда"}
                  </p>
                  <h3 className="mt-1 font-serif text-xl font-semibold sm:text-2xl">
                    {lang === "hy" ? "Քարտեզի օգտագործման ուղեցույց" : lang === "en"
                      ? "User guide for the map"
                      : lang === "ka"
                      ? "რუკის სახელმძღვანელო"
                      : "Инструкция к карте"}
                  </h3>
                  <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-muted-foreground">
                    {lang === "hy" ? "Բոլոր հնարավորությունները, շերտերը, «Առաջ / Հետո» ռեժիմը և արխիվային բնօրինակ փաստաթղթերը գտնելու եղանակը՝ մեկ կարճ ուղեցույցում։" : lang === "en"
                      ? "All features, layers, the “Before / After” mode and where to find the original archive documents — in one short guide."
                      : lang === "ka"
                      ? "ყველა ფუნქცია, ფენა, „მდე/შემდეგ“ რეჟიმი და სად ვეძებოთ არქივის ორიგინალი დოკუმენტები — ერთ მოკლე სახელმძღვანელოში."
                      : "Все функции, слои, режим «До/После» и где искать оригиналы архивных документов — в одной короткой инструкции."}
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 flex-wrap gap-2 sm:flex-col sm:items-end">
                <Link
                  to="/guide"
                  search={{ lang }}
                  className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground shadow-sm transition-transform hover:-translate-y-0.5"
                >
                  <BookOpen className="h-4 w-4" />
                  {lang === "hy" ? "Բացել ուղեցույցը" : lang === "en" ? "Open guide" : lang === "ka" ? "გახსნა" : "Открыть инструкцию"}
                </Link>
                <a
                  href="/docs/map-guide-ru.md"
                  download
                  className="inline-flex items-center gap-2 rounded-xl border border-border bg-card px-4 py-2.5 text-sm font-medium hover:bg-accent"
                >
                  <Download className="h-4 w-4" />
                  {lang === "hy" ? "Ներբեռնել .md" : lang === "en" ? "Download .md" : lang === "ka" ? "ჩამოტვირთვა .md" : "Скачать .md"}
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* Tbilisi map CTA */}
        <section className="mt-6">
          <Link
            to="/tbilisi"
            search={{ lang }}
            className="group relative flex items-center gap-4 overflow-hidden rounded-2xl border-2 border-primary/30 bg-gradient-to-br from-card via-card to-primary/10 p-5 shadow-md transition-transform hover:-translate-y-0.5 sm:p-6"
          >
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary">
              <Landmark className="h-6 w-6" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="font-serif text-xs uppercase tracking-[0.18em] text-primary">
                {lang === "hy" ? "Քաղաքը մանրամասն" : lang === "en" ? "City focus" : lang === "ka" ? "ქალაქის ფოკუსი" : "Фокус города"}
              </p>
              <h3 className="mt-1 font-serif text-xl font-semibold sm:text-2xl">
                {lang === "hy" ? "Թբիլիսիի եկեղեցիների քարտեզ" : lang === "en"
                  ? "Map of Tbilisi churches"
                  : lang === "ka"
                  ? "თბილისის ეკლესიების რუკა"
                  : "Карта церквей Тбилиси"}
              </h3>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                {lang === "hy" ? "Բոլոր դավանանքների 108 ծուխ՝ ուղղափառ, հայկական, կաթոլիկ, լյութերական, հրեական, մոլոկան և այլն՝ չափաբերական մատյանների տարիներով, Վրաստանի ազգային պատմական արխիվի գրառումների հղումներով և որոնման ուղեցույցով։ Եկեղեցիների կետերը կարելի է դիտել Թիֆլիսի 1898 և 1904 թվականների հին քարտեզների վրա։" : lang === "en"
                  ? "108 parishes of all confessions — Orthodox, Armenian, Catholic, Lutheran, Jewish, Molokan and more — with parish-register years, links to records in the National Historical Archive of Georgia and a search guide. Church points can be viewed on the old maps of Tiflis from 1898 and 1904."
                  : lang === "ka"
                  ? "108 სამრევლო ყველა კონფესიის — მართლმადიდებლური, სომხური, კათოლიკური, ლუთერანული, იუდაური, მოლოკანური და სხვა — მეტრიკული წიგნების წლებით, საქართველოს ეროვნული ისტორიული არქივის ჩანაწერების ბმულებითა და ძიების ინსტრუქციით. ეკლესიების წერტილების ნახვა შესაძლებელია თბილისის 1898 და 1904 წლების ძველ რუკებზე."
                  : "108 приходов всех конфессий — православных, армянских, католических, лютеранских, иудейских, молоканских и других — с годами метрических книг, ссылками на записи в Национальном историческом архиве Грузии и инструкцией к поиску. Доступен просмотр точек церквей на старых картах Тифлиса 1898 и 1904 годов."}
              </p>
            </div>
            <ArrowRight className="hidden h-5 w-5 shrink-0 text-primary transition-transform group-hover:translate-x-1 sm:block" />
          </Link>
        </section>


        {/* Section: data source */}
        <section className="mt-16">
          <h2 className="font-serif text-lg font-semibold">{L.archiveTitle}</h2>
          <div className="mt-4 flex gap-4 rounded-2xl border border-border bg-card p-6">
            <div className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary sm:flex">
              <Landmark className="h-5 w-5" />
            </div>
            <p className="text-sm leading-relaxed text-muted-foreground">
              {L.archiveBody}
            </p>
          </div>
        </section>

        <ArchivesOverview lang={lang as Lang} />

        {/* Section: map features (short highlights) */}
        <section className="mt-16">
          <h2 className="font-serif text-lg font-semibold">{L.featuresEyebrow}</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{L.featuresHint}</p>
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            {features.map(({ i: Icon, t: title, d }) => (
              <div key={title} className="rounded-2xl border border-border bg-card p-6">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 font-serif text-base font-semibold">{title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{d}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Section: all map features (full reference) */}
        <section className="mt-12">
          <h2 className="font-serif text-lg font-semibold">{L.allFeaturesTitle}</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{L.allFeaturesHint}</p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {L.allFeatures.map((f) => (
              <div key={f.title} className="rounded-xl border border-border bg-card p-4">
                <h3 className="font-serif text-sm font-semibold">{f.title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{f.desc}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-12 rounded-2xl border border-border bg-card p-6">
          <h2 className="font-serif text-lg font-semibold">{NAA_SOURCES[lang as Lang].title}</h2>
          <p className="mt-1 text-xs text-muted-foreground">{NAA_SOURCES[lang as Lang].names}</p>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{NAA_SOURCES[lang as Lang].body}</p>
          <ul className="mt-3 space-y-1 text-sm">
            {NAA_SOURCE_LINKS.map((s) => (
              <li key={s.url}>
                <a href={s.url} target="_blank" rel="noreferrer" className="text-primary underline-offset-2 hover:underline">{s.label}</a>
              </li>
            ))}
          </ul>
        </section>

        <CopyrightFooter lang={lang as Lang} />
      </div>
    </main>
  );
}
