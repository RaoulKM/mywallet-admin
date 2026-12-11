"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useI18n } from "@/i18n/I18nProvider";
import { useAuth } from "@/lib/auth";
import {
  IconBell,
  IconChart,
  IconGlobe,
  IconRepeat,
  IconSearch,
  IconDown,
  IconGrid,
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
import { LogoMark, Wordmark } from "./brand";
import { cx } from "./ui";
import { useApi } from "@/lib/useApi";
import type { Overview } from "@/lib/types";

const SECTIONS = [
  {
    key: "nav.secDash",
    items: [
      { href: "/overview", key: "nav.overview", Icon: IconGrid },
      { href: "/reports", key: "nav.reports", Icon: IconChart },
    ],
  },
  {
    key: "nav.secManage",
    items: [
      { href: "/users", key: "nav.users", Icon: IconUser },
      { href: "/savings", key: "nav.savings", Icon: IconSafe },
      { href: "/deposits", key: "nav.deposits", Icon: IconUp },
      { href: "/transfers", key: "nav.transfers", Icon: IconSend },
      { href: "/withdrawals", key: "nav.withdrawals", Icon: IconDown },
      { href: "/refunds", key: "nav.refunds", Icon: IconRefund },
    ],
  },
  {
    key: "nav.secControl",
    items: [
      { href: "/momo", key: "nav.momo", Icon: IconList },
      { href: "/audit", key: "nav.audit", Icon: IconShield },
    ],
  },
  {
    key: "nav.secSettings",
    items: [{ href: "/settings", key: "nav.settings", Icon: IconSettings }],
  },
];

function initials(name?: string) {
  const parts = (name ?? "A").trim().split(/\s+/);
  return ((parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "")).toUpperCase() || "A";
}

export function AdminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { t, locale, setLocale } = useI18n();
  const { admin, signOut } = useAuth();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const summary = useApi<Overview>("/admin/overview");
  const searchRef = useRef<HTMLInputElement>(null);
  // ⌘K / Ctrl+K focuses the sidebar search, as in the mockup
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  const q = query.trim().toLowerCase();
  const sections = SECTIONS.map((sec) => ({ ...sec, items: sec.items.filter((i) => !q || t(i.key).toLowerCase().includes(q)) })).filter(
    (sec) => sec.items.length > 0,
  );
  const active = (href: string) => pathname === href || pathname.startsWith(href + "/");
  const current = SECTIONS.flatMap((s) => s.items).find((i) => active(i.href));
  const today = new Date().toLocaleDateString(locale === "fr" ? "fr-FR" : "en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

  const sidebar = (
    <div className="flex h-full flex-col justify-between gap-6 px-4 py-5">
      <div className="flex flex-col gap-5">
        <div className="flex items-center gap-3 px-1.5">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand text-[13px] font-semibold text-forest">
            {initials(admin?.name)}
          </span>
          <div className="flex min-w-0 flex-1 flex-col leading-tight">
            <span className="truncate text-[14px] font-medium text-ink">{admin?.name}</span>
            <span className="truncate text-[12px] text-muted">{admin ? t(`roles.${admin.role}`) : ""}</span>
          </div>
        </div>
        <form
          role="search"
          onSubmit={(e) => {
            e.preventDefault();
            const first = sections[0]?.items[0];
            if (q && first) {
              router.push(first.href);
            } else {
              router.push(`/users${query.trim() ? `?q=${encodeURIComponent(query.trim())}` : ""}`);
            }
            setQuery("");
            setOpen(false);
          }}
          className="flex h-10 items-center gap-2 rounded-xl border border-line bg-field/60 px-3 text-muted focus-within:border-brand/60"
        >
          <IconSearch size={16} />
          <input
            ref={searchRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("nav.search")}
            aria-label={t("nav.search")}
            className="min-w-0 flex-1 bg-transparent text-[13.5px] text-ink outline-none placeholder:text-muted"
          />
          <kbd className="rounded-md bg-white/8 px-1.5 py-0.5 text-[10.5px] font-medium text-muted">⌘K</kbd>
        </form>
        <nav className="flex flex-col gap-4">
          {sections.map((sec) => (
            <div key={sec.key} className="flex flex-col gap-0.5">
              <span className="px-3 pb-1.5 text-[11px] font-medium tracking-[0.12em] text-muted uppercase">{t(sec.key)}</span>
              {sec.items.map(({ href, key, Icon }) => (
                <Link
                  key={href}
                  href={href}
                  onClick={() => setOpen(false)}
                  aria-current={active(href) ? "page" : undefined}
                  className={cx(
                    "flex h-10 items-center gap-3 rounded-xl px-3 text-[14px] font-medium transition-colors",
                    active(href) ? "bg-brand text-forest" : "text-mist hover:bg-white/6 hover:text-white",
                  )}
                >
                  <Icon size={18} />
                  {t(key)}
                </Link>
              ))}
            </div>
          ))}
        </nav>
      </div>
      <Link href="/overview" className="flex items-center gap-2.5 px-1.5 opacity-80 hover:opacity-100">
        <LogoMark size={30} />
        <span className="flex flex-col leading-tight">
          <Wordmark className="text-[14px] text-white" />
          <span className="text-[11px] text-muted">{t("common.backoffice")}</span>
        </span>
      </Link>
    </div>
  );

  const topIcon = "flex h-10 w-10 items-center justify-center rounded-xl text-mist transition-colors hover:bg-white/6 hover:text-white";
  const alertCount = summary.data
    ? summary.data.alerts.transfers_in_progress + summary.data.alerts.refunds_failed + summary.data.alerts.momo_pending_over_10min
    : 0;

  return (
    <div className="min-h-dvh bg-ground lg:flex">
      <aside className="sticky top-0 hidden h-dvh w-[248px] shrink-0 overflow-y-auto border-r border-line bg-surface lg:block xl:w-[260px]">{sidebar}</aside>

      {/* Mobile top bar + slide-in menu */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-line bg-surface/95 px-4 py-3 text-white backdrop-blur lg:hidden">
        <Link href="/overview" className="flex items-center gap-2.5">
          <LogoMark size={34} />
          <Wordmark className="text-[16px] text-white" />
        </Link>
        <button onClick={() => setOpen(true)} aria-label="Menu" className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/8">
          <IconMenu size={20} />
        </button>
      </header>
      {open && (
        <div className="fixed inset-0 z-50 bg-black/60 lg:hidden" onClick={() => setOpen(false)}>
          <aside className="relative h-full w-[280px] overflow-y-auto border-r border-line bg-surface" onClick={(e) => e.stopPropagation()}>
            <button
              onClick={() => setOpen(false)}
              aria-label={t("common.close")}
              className="absolute top-5 right-4 flex h-9 w-9 items-center justify-center rounded-xl bg-white/8 text-white"
            >
              <IconX size={18} />
            </button>
            {sidebar}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="hidden h-[64px] items-center justify-between border-b border-line px-8 lg:flex 2xl:px-10">
          <div className="flex items-center gap-2.5 text-[14px]">
            <IconGrid size={17} className="text-muted" />
            <span className="text-muted">{t("common.backoffice")}</span>
            {current && (
              <>
                <span className="text-muted">/</span>
                <span className="text-ink">{t(current.key)}</span>
              </>
            )}
          </div>
          <div className="flex items-center gap-1">
            <span className="mr-3 hidden text-[13px] text-muted first-letter:uppercase 2xl:inline">{today}</span>
            <button type="button" onClick={() => router.refresh()} aria-label={t("nav.refresh")} title={t("nav.refresh")} className={topIcon}>
              <IconRepeat size={18} />
            </button>
            <Link href="/overview#notifications" aria-label={t("nav.notifications")} title={t("nav.notifications")} className={cx(topIcon, "relative")}>
              <IconBell size={18} />
              {alertCount > 0 && <span className="absolute top-2 right-2 h-2 w-2 rounded-full bg-brand ring-2 ring-surface" />}
            </Link>
            <button
              type="button"
              onClick={() => setLocale(locale === "fr" ? "en" : "fr")}
              aria-label={t("common.language")}
              title={locale === "fr" ? "English" : "Français"}
              className="flex h-10 items-center gap-1.5 rounded-xl px-2.5 text-[11.5px] font-semibold text-mist uppercase transition-colors hover:bg-white/6 hover:text-white"
            >
              <IconGlobe size={18} />
              <span>{locale}</span>
            </button>
            <button type="button" onClick={() => signOut()} aria-label={t("common.logout")} title={t("common.logout")} className={topIcon}>
              <IconLogout size={18} />
            </button>
          </div>
        </div>
        <main className="w-full min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-7 2xl:px-10">{children}</main>
      </div>
    </div>
  );
}
