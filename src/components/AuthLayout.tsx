"use client";

import type { ReactNode } from "react";
import { useI18n } from "@/i18n/I18nProvider";
import { IconShield } from "./icons";
import { LangSwitch, LogoMark, Wordmark } from "./brand";
import { AdminHero } from "./Illustrations";

export function AuthLayout({ title, subtitle, children }: { title: string; subtitle?: ReactNode; children: ReactNode }) {
  const { t } = useI18n();
  return (
    <div className="wm-dark flex min-h-dvh flex-col lg:flex-row">
      <div className="flex flex-col gap-5 px-6 pt-6 pb-8 text-white lg:sticky lg:top-0 lg:h-dvh lg:w-[46%] lg:justify-between lg:gap-8 lg:px-12 lg:py-10 xl:px-16">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-3">
            <LogoMark size={44} />
            <span className="flex flex-col leading-tight">
              <Wordmark className="text-[20px] text-white" />
              <span className="text-[12px] text-mist">{t("common.backoffice")}</span>
            </span>
          </span>
          <LangSwitch dark />
        </div>
        <div className="flex flex-col gap-2 pt-3 lg:hidden">
          <h1 className="text-[27px] font-extrabold leading-tight tracking-tight">{title}</h1>
          {subtitle && <p className="text-[14.5px] text-mist">{subtitle}</p>}
        </div>
        <div className="hidden flex-col gap-8 lg:flex">
          <AdminHero className="[@media(max-height:760px)]:hidden" />
          <div className="flex max-w-md flex-col gap-3">
            <p className="font-display text-[32px] leading-tight font-extrabold xl:text-[36px]">{t("auth.heroTitle")}</p>
            <span className="h-1 w-16 rounded-full bg-gold" />
          </div>
        </div>
        <span className="hidden items-center gap-2 text-[13px] text-mist lg:flex">
          <IconShield size={16} className="text-gold" />
          {t("common.secureFooter")}
        </span>
      </div>
      <div className="flex flex-1 flex-col rounded-t-[28px] bg-surface lg:items-center lg:justify-center lg:rounded-none lg:rounded-l-[36px]">
        <div className="flex w-full max-w-[440px] flex-1 flex-col gap-6 px-5 pt-7 pb-8 lg:flex-none lg:px-0 lg:py-12">
          <div className="hidden flex-col gap-2 lg:flex">
            <h2 className="text-[28px] font-extrabold tracking-tight">{title}</h2>
            {subtitle && <p className="text-[15px] text-muted">{subtitle}</p>}
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}
