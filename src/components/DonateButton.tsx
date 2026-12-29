import { useState } from "react";
import { Heart, Copy, Check, ExternalLink, AlertTriangle, Maximize2, Download } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { DONATE, validateDonate } from "@/lib/donate";
import type { Lang } from "@/lib/i18n";

const L = {
  ru: {
    btn: "Поддержать",
    btnHero: "Поддержать проект",
    title: "Поддержать проект",
    lead: "Все способы анонимны — мы не получаем ваших платёжных данных.",
    world: "🌍 Из любой страны",
    worldHint: "Карта Visa / Mastercard, Apple Pay, Google Pay",
    worldCta: "Поддержать в USD/EUR",
    ru: "🇷🇺 Из России",
    ruHint: "Карты МИР / Visa / MC, СБП — через CloudTips",
    ruCta: "Поддержать рублями",
    crypto: "₮ Криптовалютой",
    cryptoHint: "USDT в сети TRON (TRC-20). Не отправляйте через другие сети!",
    copy: "Скопировать адрес",
    copied: "Адрес скопирован",
    thanks: "Спасибо за вашу поддержку — это помогает развивать проект.",
    warnTitle: "Способ оплаты временно недоступен",
    warnTron: "TRON-адрес настроен неверно. Не отправляйте средства!",
    warnUrl: "Ссылка ещё не настроена.",
    invalidCopy: "Некорректный адрес — копирование отключено",
    zoomQr: "Увеличить QR",
    downloadQr: "Скачать QR",
    qrDownloaded: "QR-код сохранён",
    qrDownloadError: "Не удалось скачать QR",
  },
  en: {
    btn: "Support",
    btnHero: "Support the project",
    title: "Support the project",
    lead: "All methods are anonymous — we never see your payment details.",
    world: "🌍 Worldwide",
    worldHint: "Visa / Mastercard, Apple Pay, Google Pay",
    worldCta: "Donate in USD / EUR",
    ru: "🇷🇺 From Russia",
    ruHint: "MIR / Visa / MC cards, SBP — via CloudTips",
    ruCta: "Donate in RUB",
    crypto: "₮ Crypto",
    cryptoHint: "USDT on TRON network (TRC-20). Do not send via other networks!",
    copy: "Copy address",
    copied: "Address copied",
    thanks: "Thank you — your support helps grow the project.",
    warnTitle: "Payment method temporarily unavailable",
    warnTron: "TRON address is invalid. Do not send funds!",
    warnUrl: "Link is not configured yet.",
    invalidCopy: "Invalid address — copy disabled",
    zoomQr: "Enlarge QR",
    downloadQr: "Download QR",
    qrDownloaded: "QR code saved",
    qrDownloadError: "Failed to download QR",
  },
  hy: {
    btn: "Աջակցել",
    btnHero: "Աջակցել նախագծին",
    title: "Աջակցել նախագծին",
    lead: "Բոլոր եղանակներն անանուն են․ մենք չենք ստանում ձեր վճարային տվյալները։",
    world: "🌍 Ցանկացած երկրից",
    worldHint: "Visa / Mastercard քարտ, Apple Pay, Google Pay",
    worldCta: "Աջակցել USD/EUR-ով",
    ru: "🇷🇺 Ռուսաստանից",
    ruHint: "МИР / Visa / MC քարտեր, СБП — CloudTips-ի միջոցով",
    ruCta: "Աջակցել ռուբլով",
    crypto: "₮ Կրիպտոարժույթով",
    cryptoHint: "USDT՝ TRON ցանցով (TRC-20)։ Մի՛ ուղարկեք այլ ցանցերով։",
    copy: "Պատճենել հասցեն",
    copied: "Հասցեն պատճենված է",
    thanks: "Շնորհակալություն․ ձեր աջակցությունն օգնում է զարգացնել նախագիծը։",
    warnTitle: "Վճարման եղանակը ժամանակավորապես անհասանելի է",
    warnTron: "TRON-ի հասցեն սխալ է կարգավորված։ Մի՛ ուղարկեք միջոցներ։",
    warnUrl: "Հղումը դեռ կարգավորված չէ։",
    invalidCopy: "Անվավեր հասցե — պատճենումն անջատված է",
    zoomQr: "Մեծացնել QR կոդը",
    downloadQr: "Ներբեռնել QR կոդը",
    qrDownloaded: "QR կոդը պահպանված է",
    qrDownloadError: "Չհաջողվեց ներբեռնել QR կոդը",
  },
  ka: {
    btn: "მხარდაჭერა",
    btnHero: "მხარი დაუჭირეთ პროექტს",
    title: "მხარი დაუჭირეთ პროექტს",
    lead: "ყველა მეთოდი ანონიმურია — ჩვენ არ ვხედავთ თქვენს გადახდის მონაცემებს.",
    world: "🌍 მსოფლიო",
    worldHint: "Visa / Mastercard, Apple Pay, Google Pay",
    worldCta: "შემოწირულობა USD / EUR",
    ru: "🇷🇺 რუსეთიდან",
    ruHint: "MIR / Visa / MC ბარათები, SBP — CloudTips-ის გავლით",
    ruCta: "შემოწირულობა რუბლში",
    crypto: "₮ კრიპტო",
    cryptoHint: "USDT TRON ქსელში (TRC-20). არ გააგზავნოთ სხვა ქსელით!",
    copy: "მისამართის კოპირება",
    copied: "მისამართი დაკოპირდა",
    zoomQr: "QR-ის გადიდება",
    downloadQr: "QR-ის ჩამოტვირთვა",
    qrDownloaded: "QR კოდი შენახულია",
    qrDownloadError: "QR-ის ჩამოტვირთვა ვერ მოხერხდა",
    thanks: "გმადლობთ მხარდაჭერისთვის — ეს ეხმარება პროექტს განვითარებაში.",
    warnTitle: "გადახდის მეთოდი დროებით მიუწვდომელია",
    warnTron: "TRON მისამართი არასწორია. ნუ გააგზავნით სახსრებს!",
    warnUrl: "ბმული ჯერ არ არის კონფიგურირებული.",
    invalidCopy: "არასწორი მისამართი — კოპირება გათიშულია",
  },
} as const;

type Variant = "hero" | "compact" | "icon" | "inline";

interface Props {
  lang: Lang;
  variant?: Variant;
  className?: string;
}

export function DonateButton({ lang, variant = "compact", className }: Props) {
  const [open, setOpen] = useState(false);
  const t = L[lang];

  const baseTrigger = (() => {
    switch (variant) {
      case "hero":
        return (
          <button
            onClick={() => setOpen(true)}
            className={cn(
              "inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-500 to-rose-500 px-5 py-3 text-sm font-medium text-white shadow-lg transition-transform hover:-translate-y-0.5",
              className,
            )}
          >
            <Heart className="h-4 w-4 fill-current" />
            {t.btnHero}
          </button>
        );
      case "icon":
        return (
          <button
            onClick={() => setOpen(true)}
            title={t.btn}
            aria-label={t.btn}
            className={cn(
              "pointer-events-auto inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-rose-300/60 bg-gradient-to-br from-amber-100 to-rose-100 text-rose-600 shadow-lg backdrop-blur transition-colors hover:from-amber-200 hover:to-rose-200 dark:border-rose-500/40 dark:from-amber-900/40 dark:to-rose-900/40 dark:text-rose-200",
              className,
            )}
          >
            <Heart className="h-3.5 w-3.5 fill-current" />
          </button>
        );
      case "inline":
        // Mobile pill — matches the other tiny pills in the bottom row.
        return (
          <button
            onClick={() => setOpen(true)}
            className={cn(
              "pointer-events-auto inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-rose-300/70 bg-gradient-to-r from-amber-100 to-rose-100 px-2.5 py-1 text-[11px] font-medium text-rose-700 shadow-md backdrop-blur hover:from-amber-200 hover:to-rose-200 dark:border-rose-500/40 dark:from-amber-900/40 dark:to-rose-900/40 dark:text-rose-100",
              className,
            )}
            aria-label={t.btn}
          >
            <Heart className="h-3 w-3 fill-current" />
            {t.btn}
          </button>
        );
      case "compact":
      default:
        return (
          <button
            onClick={() => setOpen(true)}
            className={cn(
              "pointer-events-auto inline-flex h-8 items-center gap-1.5 rounded-lg border border-rose-300/70 bg-gradient-to-r from-amber-100 to-rose-100 px-2.5 text-xs font-medium text-rose-700 shadow-lg backdrop-blur transition-colors hover:from-amber-200 hover:to-rose-200 dark:border-rose-500/40 dark:from-amber-900/40 dark:to-rose-900/40 dark:text-rose-100",
              className,
            )}
            title={t.btn}
          >
            <Heart className="h-3.5 w-3.5 fill-current" />
            <span className="hidden sm:inline">{t.btn}</span>
          </button>
        );
    }
  })();

  return (
    <>
      {baseTrigger}
      <DonateDialog open={open} onOpenChange={setOpen} lang={lang} />
    </>
  );
}

function DonateDialog({
  open,
  onOpenChange,
  lang,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  lang: Lang;
}) {
  const t = L[lang];
  const [copied, setCopied] = useState(false);
  const [qrOpen, setQrOpen] = useState(false);
  const v = validateDonate();

  const handleCopy = async () => {
    if (!v.tronOk) {
      toast.error(t.invalidCopy);
      return;
    }
    try {
      await navigator.clipboard.writeText(DONATE.tronAddress);
      setCopied(true);
      toast.success(t.copied);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Clipboard error");
    }
  };

  const qrSrc = (size: number) =>
    `https://api.qrserver.com/v1/create-qr-code/?size=${size}x${size}&margin=4&data=${encodeURIComponent(
      DONATE.tronAddress,
    )}`;

  const qrUrl = v.tronOk ? qrSrc(180) : null;
  const qrUrlLarge = v.tronOk ? qrSrc(600) : null;

  const handleDownload = async () => {
    if (!qrUrlLarge) return;
    try {
      const res = await fetch(qrUrlLarge);
      if (!res.ok) throw new Error("network");
      const blob = await res.blob();
      const objUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = objUrl;
      a.download = `usdt-trc20-${DONATE.tronAddress}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(objUrl), 1000);
      toast.success(t.qrDownloaded);
    } catch {
      toast.error(t.qrDownloadError);
    }
  };


  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 font-serif text-xl">
            <Heart className="h-5 w-5 fill-rose-500 text-rose-500" />
            {t.title}
          </DialogTitle>
          <DialogDescription className="text-sm">{t.lead}</DialogDescription>
        </DialogHeader>

        <div className="mt-2 space-y-3">
          {v.issues.length > 0 && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-amber-400/60 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-500/40 dark:bg-amber-900/20 dark:text-amber-100"
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <div className="space-y-0.5">
                <p className="font-medium">{t.warnTitle}</p>
                <ul className="list-disc space-y-0.5 pl-4">
                  {v.issues.map((msg) => (
                    <li key={msg}>{msg}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {/* Worldwide — Buy Me a Coffee / Ko-fi */}
          <DonateLinkCard
            href={DONATE.bmcUrl}
            enabled={v.bmcOk}
            title={t.world}
            hint={t.worldHint}
            cta={t.worldCta}
            warn={t.warnUrl}
          />

          {/* Russia — CloudTips */}
          <DonateLinkCard
            href={DONATE.cloudtipsUrl}
            enabled={v.cloudtipsOk}
            title={t.ru}
            hint={t.ruHint}
            cta={t.ruCta}
            warn={t.warnUrl}
          />

          {/* Crypto — USDT TRC-20 */}
          <div className="rounded-xl border border-border bg-card p-4">
            <p className="font-medium">{t.crypto}</p>
            <p className="mt-0.5 text-xs text-muted-foreground">{t.cryptoHint}</p>
            {!v.tronOk && (
              <p className="mt-2 flex items-start gap-1.5 rounded-md border border-amber-400/60 bg-amber-50 px-2 py-1.5 text-[11px] text-amber-900 dark:border-amber-500/40 dark:bg-amber-900/20 dark:text-amber-100">
                <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0" />
                {t.warnTron}
              </p>
            )}
            <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center">
              {qrUrl && (
                <div className="flex flex-col items-center gap-1.5 self-center sm:self-auto">
                  <button
                    type="button"
                    onClick={() => setQrOpen(true)}
                    title={t.zoomQr}
                    aria-label={t.zoomQr}
                    className="group relative rounded-md border border-border bg-white p-1 transition-shadow hover:shadow-md focus:outline-none focus:ring-2 focus:ring-primary"
                  >
                    <img
                      src={qrUrl}
                      alt="USDT TRC-20 QR"
                      width={120}
                      height={120}
                      loading="lazy"
                    />
                    <span className="pointer-events-none absolute inset-0 flex items-center justify-center rounded-md bg-black/0 transition-colors group-hover:bg-black/30">
                      <Maximize2 className="h-5 w-5 text-white opacity-0 transition-opacity group-hover:opacity-100" />
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDownload}
                    className="inline-flex items-center gap-1 rounded-md border border-border bg-background px-2 py-1 text-[11px] font-medium hover:bg-accent"
                  >
                    <Download className="h-3 w-3" />
                    {t.downloadQr}
                  </button>
                </div>
              )}
              <div className="min-w-0 flex-1">
                <code
                  className={cn(
                    "block break-all rounded-md bg-muted px-2 py-1.5 font-mono text-[11px] leading-snug",
                    !v.tronOk && "text-muted-foreground line-through opacity-70",
                  )}
                >
                  {DONATE.tronAddress}
                </code>
                <button
                  onClick={handleCopy}
                  disabled={!v.tronOk}
                  className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs font-medium hover:bg-accent disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {copied ? (
                    <Check className="h-3.5 w-3.5 text-green-600" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  {copied ? t.copied : t.copy}
                </button>
              </div>
            </div>
          </div>

          <p className="pt-1 text-center text-xs text-muted-foreground">{t.thanks}</p>
        </div>
      </DialogContent>

      {qrUrlLarge && (
        <Dialog open={qrOpen} onOpenChange={setQrOpen}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle className="font-serif text-lg">USDT · TRON (TRC-20)</DialogTitle>
              <DialogDescription className="text-xs">{t.cryptoHint}</DialogDescription>
            </DialogHeader>
            <div className="flex flex-col items-center gap-3">
              <img
                src={qrUrlLarge}
                alt="USDT TRC-20 QR (large)"
                width={360}
                height={360}
                className="rounded-md border border-border bg-white p-2"
              />
              <code className="block max-w-full break-all rounded-md bg-muted px-2 py-1.5 text-center font-mono text-[11px] leading-snug">
                {DONATE.tronAddress}
              </code>
              <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-medium hover:bg-accent"
                >
                  {copied ? <Check className="h-3.5 w-3.5 text-green-600" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? t.copied : t.copy}
                </button>
                <button
                  type="button"
                  onClick={handleDownload}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground hover:opacity-90"
                >
                  <Download className="h-3.5 w-3.5" />
                  {t.downloadQr}
                </button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </Dialog>
  );
}

function DonateLinkCard({
  href,
  enabled,
  title,
  hint,
  cta,
  warn,
}: {
  href: string;
  enabled: boolean;
  title: string;
  hint: string;
  cta: string;
  warn: string;
}) {
  const inner = (
    <>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-medium">{title}</p>
          <p className="mt-0.5 text-xs text-muted-foreground">{enabled ? hint : warn}</p>
        </div>
        {enabled ? (
          <ExternalLink className="mt-1 h-4 w-4 shrink-0 text-muted-foreground" />
        ) : (
          <AlertTriangle className="mt-1 h-4 w-4 shrink-0 text-amber-600" />
        )}
      </div>
      <div
        className={cn(
          "mt-3 inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-medium",
          enabled
            ? "bg-primary text-primary-foreground"
            : "bg-muted text-muted-foreground",
        )}
      >
        {cta}
      </div>
    </>
  );

  if (!enabled) {
    return (
      <div
        aria-disabled
        className="block cursor-not-allowed rounded-xl border border-dashed border-border bg-card p-4 opacity-70"
      >
        {inner}
      </div>
    );
  }

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="block rounded-xl border border-border bg-card p-4 transition-colors hover:bg-accent"
    >
      {inner}
    </a>
  );
}
