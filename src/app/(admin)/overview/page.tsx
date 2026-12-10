"use client";

import Link from "next/link";
import { Kpi, LoadError, Loading, Title } from "@/components/common";
import { IconAlert, IconCheck } from "@/components/icons";
import { Card, cx } from "@/components/ui";
import { useI18n } from "@/i18n/I18nProvider";
import { amountOnly, date, n } from "@/lib/format";
import type { Overview } from "@/lib/types";
import { useApi } from "@/lib/useApi";

export default function OverviewPage() {
  const { t, locale } = useI18n();
  const { data, error, loading, reload } = useApi<Overview>("/admin/overview");

  if (loading && !data) return <Loading />;
  if (error && !data) return <LoadError error={error} onRetry={reload} />;
  if (!data) return null;
  const cur = data.currency;
  const a = (v: number) => amountOnly(v, locale);
  const max = Math.max(1, ...data.transfers.daily.map((d) => n(d.volume)));

  const alerts = [
    { n: data.alerts.transfers_in_progress, label: t("overview.alertInProgress"), href: "/transfers?status=collected,disbursing", danger: false },
    { n: data.alerts.refunds_pending, label: t("overview.alertRefundsPending"), href: "/refunds", danger: false },
    { n: data.alerts.refunds_failed, label: t("overview.alertRefundsFailed"), href: "/refunds?status=failed", danger: true },
    { n: data.alerts.momo_pending_over_10min, label: t("overview.alertMomoStuck"), href: "/momo", danger: true },
  ];

  return (
    <div className="flex flex-col gap-6">
      <Title
        title={t("overview.title")}
        subtitle={`${t("overview.subtitle")} · ${date(new Date().toISOString(), locale, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}`}
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi
          tone="dark"
          label={t("overview.volume")}
          value={a(data.transfers.volume_30d)}
          unit={cur}
          hint={`${t("overview.fees")} : ${a(data.transfers.fees_30d)} ${cur}`}
        />
        <Kpi
          label={t("overview.savingsBalance")}
          value={a(data.savings.total_balance)}
          unit={cur}
          hint={t("overview.savingsSplit", { n: data.savings.accounts, libre: data.savings.libre, bloquee: data.savings.bloquee })}
        />
        <Kpi
          label={t("overview.transfers")}
          value={a(data.transfers.count_30d)}
          hint={
            data.transfers.success_rate_30d === null
              ? t("overview.noRate")
              : t("overview.successRate", { rate: data.transfers.success_rate_30d.toLocaleString(locale) })
          }
        />
        <Kpi label={t("overview.users")} value={a(data.users.active)} hint={t("overview.newUsers", { n: data.users.new_30d, s: data.users.suspended })} />
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.7fr_1fr]">
        <Card className="flex flex-col gap-4 p-5">
          <h2 className="text-[16px] font-bold">{t("overview.daily")}</h2>
          {data.transfers.daily.length === 0 ? (
            <p className="py-10 text-center text-[14px] text-muted">{t("overview.noDaily")}</p>
          ) : (
            <div className="flex h-56 items-end gap-1.5" role="list">
              {data.transfers.daily.map((d) => {
                const v = n(d.volume);
                return (
                  <div
                    key={d.day}
                    role="listitem"
                    className="group flex h-full flex-1 flex-col items-center justify-end gap-1.5"
                    title={`${date(d.day, locale)} · ${d.count} · ${a(v)} ${cur}`}
                  >
                    <span className="num hidden text-[10.5px] font-bold text-muted group-hover:block">{a(v)}</span>
                    <span
                      className="w-full max-w-9 rounded-t-md bg-brand transition-colors group-hover:bg-gold"
                      style={{ height: `${Math.max(4, (v / max) * 100)}%` }}
                    />
                    <span className="text-[10.5px] text-muted">{date(d.day, locale, { day: "numeric" })}</span>
                  </div>
                );
              })}
            </div>
          )}
          <div className="grid grid-cols-2 gap-3 border-t border-line pt-4 text-[14px]">
            <span className="flex flex-col">
              <span className="text-muted">{t("overview.deposits")}</span>
              <span className="num font-bold">
                {a(data.savings.deposits_30d)} {cur}
              </span>
            </span>
            <span className="flex flex-col">
              <span className="text-muted">{t("overview.withdrawals")}</span>
              <span className="num font-bold">
                {a(data.savings.withdrawals_30d)} {cur}
              </span>
            </span>
          </div>
        </Card>

        <Card className="flex flex-col gap-2 p-5">
          <h2 className="mb-1 text-[16px] font-bold">{t("overview.alerts")}</h2>
          {alerts.map((al) => (
            <Link key={al.label} href={al.href} className="flex items-center gap-3 rounded-xl px-2 py-2.5 hover:bg-field">
              <span
                className={cx(
                  "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
                  al.n === 0 ? "bg-brand-soft text-brand" : al.danger ? "bg-danger-soft text-danger" : "bg-gold-soft text-gold-ink",
                )}
              >
                {al.n === 0 ? <IconCheck size={18} /> : <IconAlert size={18} />}
              </span>
              <span className="flex-1 text-[14px] font-semibold">{al.label}</span>
              <span className={cx("num text-[18px] font-extrabold", al.n === 0 && "text-muted")}>{al.n === 0 ? t("overview.allClear") : al.n}</span>
            </Link>
          ))}
        </Card>
      </div>
    </div>
  );
}
