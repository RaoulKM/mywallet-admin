"use client";

import Image from "next/image";
import { useI18n } from "@/i18n/I18nProvider";
import { IconCheck, IconRefund, IconUser } from "./icons";
import { cx } from "./ui";

/** Brand illustration for the back-office sign-in: a dashboard window with floating alerts. */
export function AdminHero({ className }: { className?: string }) {
  const { t, locale } = useI18n();
  const nf = (n: number) => new Intl.NumberFormat(locale === "fr" ? "fr-FR" : "en-GB").format(n);
  const bars = [38, 52, 44, 66, 58, 74, 62, 88, 70, 80, 92, 76];
  return (
    <div className={cx("relative mx-auto h-[340px] w-full max-w-[460px] select-none", className)} aria-hidden="true">
      <span className="absolute left-1/2 top-1/2 h-[320px] w-[320px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/10" />
      {/* window */}
      <div className="mw-float absolute left-1/2 top-1/2 flex w-[340px] -translate-x-1/2 -translate-y-1/2 flex-col gap-3 rounded-[22px] bg-surface p-4 shadow-[0_30px_60px_rgba(0,0,0,.45)]">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-1.5">
            <Image src="/logo-mark.png" alt="" width={640} height={355} style={{ width: 30, height: "auto" }} />
            <span className="text-[11px] font-extrabold text-ink">
              My<span className="text-gold-ink">Wallet</span>
            </span>
          </span>
          <span className="flex gap-1">
            <span className="h-2 w-2 rounded-full bg-line" />
            <span className="h-2 w-2 rounded-full bg-line" />
            <span className="h-2 w-2 rounded-full bg-gold" />
          </span>
        </div>
        <div className="grid grid-cols-3 gap-2">
          {[
            { l: t("art.volume"), v: nf(4250000), dark: true },
            { l: t("art.transfers"), v: nf(1248) },
            { l: t("art.success"), v: "98.6%" },
          ].map((k) => (
            <span key={k.l} className={cx("flex flex-col gap-0.5 rounded-xl px-2.5 py-2", k.dark ? "bg-forest text-white" : "bg-field text-ink")}>
              <span className={cx("truncate text-[8.5px]", k.dark ? "text-mist" : "text-muted")}>{k.l}</span>
              <span className="num truncate text-[12.5px] font-extrabold">{k.v}</span>
            </span>
          ))}
        </div>
        <div className="flex h-[96px] items-end gap-1.5 rounded-xl border border-line px-2.5 pb-2 pt-3">
          {bars.map((h, i) => (
            <span key={i} className={cx("flex-1 rounded-t-[4px]", i === bars.length - 2 ? "bg-gold" : "bg-brand/80")} style={{ height: `${h}%` }} />
          ))}
        </div>
        <div className="flex flex-col gap-1.5">
          {[72, 58, 64].map((w, i) => (
            <span key={i} className="flex items-center gap-2">
              <span className="h-5 w-5 shrink-0 rounded-md bg-brand-soft" />
              <span className="h-1.5 rounded-full bg-line" style={{ width: `${w}%` }} />
              <span className={cx("ml-auto h-3.5 w-10 rounded-full", i === 1 ? "bg-gold-soft" : "bg-brand-soft")} />
            </span>
          ))}
        </div>
      </div>
      <div className="mw-float-slow absolute -left-2 top-4 flex items-center gap-2.5 rounded-2xl bg-surface px-3.5 py-2.5 shadow-[0_16px_34px_rgba(0,0,0,.3)]">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gold-soft text-gold-ink">
          <IconRefund size={18} />
        </span>
        <span className="flex flex-col">
          <span className="text-[12px] font-bold text-ink">{t("art.refund")}</span>
          <span className="text-[10.5px] text-muted">{t("art.refundSub")}</span>
        </span>
      </div>
      <div className="mw-float absolute -right-2 bottom-2 flex items-center gap-2.5 rounded-2xl bg-surface px-3.5 py-2.5 shadow-[0_16px_34px_rgba(0,0,0,.3)]">
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand text-forest">
          <IconCheck size={18} />
        </span>
        <span className="flex flex-col">
          <span className="text-[12px] font-bold text-ink">{t("art.delivered")}</span>
          <span className="text-[10.5px] text-muted">{t("art.deliveredSub")}</span>
        </span>
      </div>
      <span className="mw-float-slow absolute right-6 top-0 flex items-center gap-1.5 rounded-full bg-gold px-3 py-1.5 text-[11px] font-bold text-forest shadow-lg">
        <IconUser size={13} /> {nf(12480)} · {t("art.users")}
      </span>
    </div>
  );
}
