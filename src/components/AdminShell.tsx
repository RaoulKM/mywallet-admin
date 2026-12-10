"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { useI18n } from "@/i18n/I18nProvider";
import { useAuth } from "@/lib/auth";
import {
  IconChart,
  IconDown,
  IconHome,
  IconList,
  IconLogout,
  IconMenu,
  IconRefund,
  IconSafe,
  IconSend,
  IconSettings,
  IconShield,
  IconUp,
  IconUser,
  IconX,
} from "./icons";
import { LangSwitch, LogoMark, Wordmark } from "./brand";
import { cx } from "./ui";

const NAV = [
  { href: "/overview", key: "nav.overview", Icon: IconHome },
  { href: "/users", key: "nav.users", Icon: IconUser },
  { href: "/savings", key: "nav.savings", Icon: IconSafe },
  { href: "/deposits", key: "nav.deposits", Icon: IconUp },
  { href: "/withdrawals", key: "nav.withdrawals", Icon: IconDown },
  { href: "/transfers", key: "nav.transfers", Icon: IconSend },
  { href: "/refunds", key: "nav.refunds", Icon: IconRefund },
  { href: "/momo", key: "nav.momo", Icon: IconList },
  { href: "/audit", key: "nav.audit", Icon: IconShield },
  { href: "/reports", key: "nav.reports", Icon: IconChart },
  { href: "/settings", key: "nav.settings", Icon: IconSettings },
];

export function AdminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { t } = useI18n();
  const { admin, signOut } = useAuth();
  const [open, setOpen] = useState(false);
  const active = (href: string) => pathname === href || pathname.startsWith(href + "/");

  const sidebar = (
    <div className="flex h-full flex-col justify-between gap-6 px-4 py-6">
      <div className="flex flex-col gap-7">
        <Link href="/overview" className="flex items-center gap-3 px-2">
          <LogoMark size={42} />
          <span className="flex flex-col leading-tight">
            <Wordmark className="text-[19px] text-white" />
            <span className="text-[12px] text-mist">{t("common.backoffice")}</span>
          </span>
        </Link>
        <nav className="flex flex-col gap-0.5">
          {NAV.map(({ href, key, Icon }) => (
            <Link
              key={href}
              href={href}
              onClick={() => setOpen(false)}
              aria-current={active(href) ? "page" : undefined}
              className={cx(
                "flex h-11 items-center gap-3 rounded-xl px-3.5 text-[14.5px] font-semibold transition-colors",
                active(href) ? "bg-white text-forest" : "text-white/80 hover:bg-white/10 hover:text-white",
              )}
            >
              <Icon size={19} className={active(href) ? "text-brand" : undefined} />
              {t(key)}
            </Link>
          ))}
        </nav>
      </div>
      <div className="flex flex-col gap-3">
        <LangSwitch dark />
        <div className="flex items-center gap-3 rounded-2xl bg-white/8 p-3 text-white">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gold text-[14px] font-extrabold text-forest">
            {(admin?.name ?? "A").slice(0, 2).toUpperCase()}
          </span>
          <div className="flex min-w-0 flex-1 flex-col">
            <span className="truncate text-[14px] font-bold">{admin?.name}</span>
            <span className="truncate text-[12px] text-mist">{admin ? t(`roles.${admin.role}`) : ""}</span>
          </div>
          <button
            onClick={() => signOut()}
            aria-label={t("common.logout")}
            title={t("common.logout")}
            className="flex h-10 w-10 items-center justify-center rounded-xl text-white/80 hover:bg-white/10 hover:text-white"
          >
            <IconLogout size={19} />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-dvh bg-[#F7F9F7] lg:flex">
      <aside className="wm-dark sticky top-0 hidden h-dvh w-[240px] shrink-0 xl:w-[256px] overflow-y-auto lg:block">{sidebar}</aside>

      {/* Mobile top bar + slide-in menu */}
      <header className="wm-dark sticky top-0 z-30 flex items-center justify-between px-4 py-3 text-white lg:hidden">
        <Link href="/overview" className="flex items-center gap-2.5">
          <LogoMark size={36} />
          <Wordmark className="text-[17px] text-white" />
        </Link>
        <button onClick={() => setOpen(true)} aria-label="Menu" className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10">
          <IconMenu size={20} />
        </button>
      </header>
      {open && (
        <div className="fixed inset-0 z-50 bg-forest/60 lg:hidden" onClick={() => setOpen(false)}>
          <aside className="wm-dark relative h-full w-[280px] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <button
              onClick={() => setOpen(false)}
              aria-label={t("common.close")}
              className="absolute top-5 right-4 flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-white"
            >
              <IconX size={18} />
            </button>
            {sidebar}
          </aside>
        </div>
      )}

      <main className="mx-auto w-full max-w-[1400px] min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8 2xl:px-10">{children}</main>
    </div>
  );
}
