import { ADMIN_LANGS, setAdminLang, useAdminLang } from "@/lib/adminI18n";

const LABEL: Record<string, string> = { ru: "RU", en: "EN", ka: "ქარ", hy: "Հայ" };

/** Interface-language buttons for the admin area, sign-in and invitation pages. */
export function AdminLangSwitch() {
  const { lang } = useAdminLang();
  return (
    <div role="group" aria-label="Language" className="inline-flex overflow-hidden rounded-md border border-border text-xs">
      {ADMIN_LANGS.map((l) => (
        <button
          key={l}
          type="button"
          onClick={() => setAdminLang(l)}
          aria-pressed={lang === l}
          className={
            "px-2 py-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring " +
            (lang === l ? "bg-primary text-primary-foreground" : "bg-background text-muted-foreground hover:bg-accent")
          }
        >
          {LABEL[l]}
        </button>
      ))}
    </div>
  );
}
