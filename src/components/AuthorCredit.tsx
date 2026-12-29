import { Link } from "@tanstack/react-router";
import { ExternalLink, Home } from "lucide-react";
import type { Lang } from "@/lib/i18n";

const AUTHOR_RU = "Виталий Штыбин";
const AUTHOR_EN = "Vitalii Shtybin";
const AUTHOR_KA = "ვიტალი შტიბინი";
const AUTHOR_HY = "Վիտալի Շտիբին";
const SITE = "datatells.info";
const SITE_URL = "https://datatells.info";
const YEAR = "2025";

export function authorName(lang: Lang) {
  return lang === "hy" ? AUTHOR_HY : lang === "en" ? AUTHOR_EN : lang === "ka" ? AUTHOR_KA : AUTHOR_RU;
}

export function copyrightLine(lang: Lang) {
  const rights =
    lang === "hy" ? "Բոլոր իրավունքները պաշտպանված են" : lang === "en"
      ? "All rights reserved"
      : lang === "ka"
      ? "ყველა უფლება დაცულია"
      : "Все права защищены";
  return `© ${YEAR} ${authorName(lang)} · ${rights} · ${SITE}`;
}

/** Compact attribution overlay shown on top of every map.
 *  Default placement: bottom-center, only on sm+ (tablet and desktop).
 *  On mobile, render with `inline` and place it inside the bottom action row.
 *  Text length adapts: full on desktop (lg+), shortened on tablet (sm/md),
 *  and even shorter when `inline` (mobile next to the docs button). */
export function MapAuthorBadge({
  lang,
  inline = false,
}: {
  lang: Lang;
  inline?: boolean;
}) {
  const title = `${authorName(lang)} · ${SITE_URL}`;
  if (inline) {
    // Mobile: ultra-compact, just © + year. Sits beside other action pills.
    return (
      <a
        href={SITE_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="pointer-events-auto inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-border bg-card/95 px-2 py-1 text-[10px] font-medium text-foreground shadow-md backdrop-blur transition-colors hover:bg-accent"
        title={title}
        aria-label={`© ${YEAR} ${authorName(lang)}`}
      >
        © {YEAR}
      </a>
    );
  }
  // Tablet/desktop: bottom-center, hidden on mobile (mobile uses inline variant).
  return (
    <a
      href={SITE_URL}
      target="_blank"
      rel="noopener noreferrer"
      className="pointer-events-auto absolute bottom-8 left-1/2 z-[10] hidden -translate-x-1/2 items-center gap-1.5 whitespace-nowrap rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground shadow-lg transition-colors hover:bg-accent sm:inline-flex"
      title={title}
    >
      {/* Tablet (sm to lg): year + full name only */}
      <span className="lg:hidden">© {YEAR} {authorName(lang)}</span>
      {/* Desktop (lg+): full attribution with site */}
      <span className="hidden lg:inline">© {YEAR} {authorName(lang)} · {SITE}</span>
      <ExternalLink className="h-3 w-3 opacity-70" />
    </a>
  );
}

/** Small icon-only "back to landing" button — inline, drop into existing map top bars. */
export function MapHomeButton({ lang }: { lang: Lang }) {
  const label =
    lang === "hy" ? "Գլխավոր" : lang === "en" ? "Home" : lang === "ka" ? "მთავარზე" : "На главную";
  return (
    <Link
      to="/"
      search={{ lang }}
      className="pointer-events-auto inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border bg-card/95 text-foreground shadow-lg backdrop-blur transition-colors hover:bg-accent"
      title={label}
      aria-label={label}
    >
      <Home className="h-3.5 w-3.5" />
    </Link>
  );
}

/** Hero block on the landing page: author + CTA to datatells.info. */
export function AuthorHero({ lang }: { lang: Lang }) {
  const tagline =
    lang === "hy" ? "Անկախ հետազոտող · datatells.info-ի հեղինակ" : lang === "en"
      ? "Independent researcher · author at datatells.info"
      : lang === "ka"
      ? "დამოუკიდებელი მკვლევარი · ავტორი datatells.info-ზე"
      : "Независимый исследователь · автор datatells.info";
  const cta =
    lang === "hy" ? "Հեղինակի այլ նախագծերն ու հոդվածները →" : lang === "en"
      ? "Other projects and articles by the author →"
      : lang === "ka"
      ? "ავტორის სხვა პროექტები და სტატიები →"
      : "Другие проекты и статьи автора →";
  const rights =
    lang === "hy" ? "Այս քարտեզը և կից նյութերը հեղինակային աշխատանք են և պաշտպանված են հեղինակային իրավունքով։" : lang === "en"
      ? "This map and its accompanying materials are an original work, protected by copyright."
      : lang === "ka"
      ? "ეს რუკა და თანმხლები მასალები ავტორის ნაშრომია და დაცულია საავტორო უფლებებით."
      : "Карты и сопроводительные материалы — авторский проект, защищён авторским правом.";
  return (
    <section className="mt-10 rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-serif text-xs uppercase tracking-[0.18em] text-muted-foreground">
            {lang === "hy" ? "Հեղինակ" : lang === "en" ? "Author" : lang === "ka" ? "ავტორი" : "Автор проекта"}
          </p>
          <h3 className="mt-1 font-serif text-xl font-semibold sm:text-2xl">
            {authorName(lang)}
          </h3>
          <p className="mt-1 text-sm text-muted-foreground">{tagline}</p>
          <p className="mt-2 max-w-xl text-xs leading-relaxed text-muted-foreground">
            {rights}
          </p>
        </div>
        <a
          href={SITE_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground shadow-sm transition-transform hover:-translate-y-0.5"
        >
          {cta}
        </a>
      </div>
    </section>
  );
}

/** Page footer with copyright. */
export function CopyrightFooter({ lang }: { lang: Lang }) {
  const adminLabel =
    lang === "hy" ? "Ադմին" : lang === "en" ? "Admin" : lang === "ka" ? "ადმინი" : "Админ";
  return (
    <footer className="mt-16 border-t border-border pt-6 text-xs text-muted-foreground">
      <p>
        {copyrightLine(lang)} ·{" "}
        <a
          href={SITE_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="text-primary underline-offset-2 hover:underline"
        >
          {SITE}
        </a>
        {" · "}
        <Link
          to="/login"
          className="text-muted-foreground/70 underline-offset-2 hover:text-foreground hover:underline"
        >
          {adminLabel}
        </Link>
      </p>
    </footer>
  );
}

