"use client";

import Image from "next/image";
import { useI18n } from "@/i18n/I18nProvider";
import type { Locale } from "@/lib/types";
import { IconShield } from "./icons";
import { cx } from "./ui";

export function LogoMark({ size = 46, className }: { size?: number; className?: string }) {
  return (
    <span className={cx("flex shrink-0 items-center justify-center bg-surface", className)} style={{ width: size, height: size, borderRadius: size * 0.3 }}>
      <Image src="/logo-mark.png" alt="MyWallet" width={640} height={355} style={{ width: size * 0.82, height: "auto" }} priority />
    </span>
  );
}

export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cx("font-display font-extrabold tracking-tight", className)}>
      <span>My</span>
      <span className="text-gold">Wallet</span>
    </span>
  );
}

/** Full-screen loader built on the logo, as in the mockup. */
export function LogoLoader({ label }: { label?: string }) {
  const { t } = useI18n();
  return (
    <div className="wm-dark fixed inset-0 z-50 flex flex-col items-center justify-center gap-7 text-white" role="status" aria-live="polite">
      <div className="relative h-44 w-44">
        <svg className="mw-spin absolute inset-0" width="176" height="176" viewBox="0 0 176 176" aria-hidden="true">
          <circle cx="88" cy="88" r="82" fill="none" stroke="rgba(255,255,255,.1)" strokeWidth="4" />
          <path d="M88 6a82 82 0 0 1 82 82" fill="none" stroke="#E9B526" strokeWidth="4" strokeLinecap="round" />
        </svg>
        <span className="mw-breath absolute inset-4 flex items-center justify-center">
          <Image
            src="/logo-mark.png"
            alt=""
            width={640}
            height={355}
            className="drop-shadow-[0_10px_24px_rgba(0,0,0,.45)]"
            style={{ width: 124, height: "auto" }}
            priority
          />
        </span>
      </div>
      <div className="flex flex-col items-center gap-2.5">
        <Wordmark className="text-[26px] text-white" />
        <span className="flex items-center gap-1 text-[14px] text-mist">
          {label ?? t("common.securing")}
          <span className="mw-d1">.</span>
          <span className="mw-d2">.</span>
          <span className="mw-d3">.</span>
        </span>
      </div>
      <span className="h-1 w-40 overflow-hidden rounded-full bg-white/10">
        <span className="mw-bar block h-full w-2/5 rounded-full bg-gold" />
      </span>
      <span className="absolute bottom-7 flex items-center gap-1.5 text-[12px] text-mist">
        <IconShield size={15} className="text-gold" />
        {t("common.secureFooter")}
      </span>
    </div>
  );
}

export function LangSwitch({ dark }: { dark?: boolean }) {
  const { locale, setLocale, t } = useI18n();
  const opts: Locale[] = ["en", "fr"];
  return (
    <div role="radiogroup" aria-label={t("common.language")} className={cx("inline-flex rounded-full p-1", dark ? "bg-white/10" : "bg-field")}>
      {opts.map((l) => (
        <button
          key={l}
          role="radio"
          aria-checked={locale === l}
          onClick={() => setLocale(l)}
          className={cx(
            "h-8 min-w-11 rounded-full px-3 text-[13px] font-bold uppercase transition-colors",
            locale === l ? (dark ? "bg-gold text-forest" : "bg-forest text-white") : dark ? "text-white/80 hover:text-white" : "text-muted hover:text-ink",
          )}
        >
          {l}
        </button>
      ))}
    </div>
  );
}
