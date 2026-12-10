"use client";

import Link from "next/link";
import { Kpi, LoadError, Loading, Mono, Title } from "@/components/common";
import { IconAlert, IconCheck, IconDown, IconRefund, IconRepeat, IconSafe, IconSend, IconUser } from "@/components/icons";
import { DataTable, type Column } from "@/components/table";
import { ButtonLink, Card, cx, StatusBadge } from "@/components/ui";
import { useI18n } from "@/i18n/I18nProvider";
import { amountOnly, compact, date, dateTime, fullName, money, n } from "@/lib/format";
import type { Overview, Paginated, TransferRow } from "@/lib/types";
import { useApi } from "@/lib/useApi";
import { useRouter } from "next/navigation";

export default function OverviewPage() {
  const { t, locale } = useI18n();
  const { data, error, loading, reload } = useApi<Overview>("/admin/overview");
  const recent = useApi<Paginated<TransferRow>>("/admin/transfers?per_page=6");
  const router = useRouter();

  if (loading && !data) return <Loading variant="overview" />;
  if (error && !data) return <LoadError error={error} onRetry={reload} />;
  if (!data) return null;
  const cur = data.currency;
  const a = (v: number) => amountOnly(v, locale);
  const max = Math.max(1, ...data.transfers.daily.map((d) => n(d.volume)));

  const recentColumns: Column<TransferRow>[] = [
    { key: "ref", label: t("common.reference"), render: (r) => <Mono>{r.reference}</Mono> },
    {
      key: "route",
      label: t("overview.route"),
      render: (r) => (
        <span>
          {fullName(r.sender) || r.sender_msisdn} → {fullName(r.recipient) || r.recipient_name || r.recipient_msisdn}
        </span>
      ),
    },
    {
      key: "amount",
      label: t("common.amount"),
      align: "right",
      render: (r) => <span className="num font-semibold">{money(n(r.amount), locale, r.currency)}</span>,
    },
    { key: "status", label: t("common.status"), render: (r) => <StatusBadge status={r.status} /> },
    { key: "date", label: t("common.date"), render: (r) => <span className="text-muted">{dateTime(r.created_at, locale)}</span> },
  ];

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
        action={
          <ButtonLink href="/reports" variant="gold" className="h-11 px-4">
            <IconDown size={18} />
            {t("overview.exportReport")}
          </ButtonLink>
        }
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        <Kpi
          tone="dark"
          icon={<IconRepeat size={18} />}
          label={t("overview.volume")}
          value={compact(data.transfers.volume_30d, locale)}
          unit={cur}
          title={`${a(data.transfers.volume_30d)} ${cur}`}
          hint={`${t("overview.fees")} : ${compact(data.transfers.fees_30d, locale)} ${cur}`}
        />
        <Kpi
          icon={<IconSafe size={18} />}
          label={t("overview.savingsBalance")}
          value={compact(data.savings.total_balance, locale)}
          unit={cur}
          title={`${a(data.savings.total_balance)} ${cur}`}
          hint={t("overview.savingsSplit", { n: a(data.savings.accounts), libre: a(data.savings.libre), bloquee: a(data.savings.bloquee) })}
        />
        <Kpi
          icon={<IconSend size={18} />}
          label={t("overview.transfers")}
          value={a(data.transfers.count_30d)}
          hint={
            data.transfers.success_rate_30d === null
              ? t("overview.noRate")
              : t("overview.successRate", { rate: data.transfers.success_rate_30d.toLocaleString(locale) })
          }
        />
        <Kpi
          icon={<IconUser size={18} />}
          label={t("overview.users")}
          value={a(data.users.active)}
          hint={t("overview.newUsers", { n: a(data.users.new_30d), s: a(data.users.suspended) })}
        />
        <Kpi
          tone={data.alerts.refunds_failed > 0 ? "danger" : "default"}
          icon={<IconRefund size={18} />}
          label={t("overview.refundsKpi")}
          value={a(data.alerts.refunds_pending + data.alerts.refunds_failed)}
          hint={data.alerts.refunds_failed > 0 ? t("overview.refundsHint", { n: data.alerts.refunds_failed }) : t("overview.refundsNone")}
        />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        <Card className="flex flex-col gap-4 p-5">
          <h2 className="text-[16px] font-bold">{t("overview.daily")}</h2>
          {data.transfers.daily.length === 0 ? (
            <p className="py-10 text-center text-[14px] text-muted">{t("overview.noDaily")}</p>
          ) : (
            <div className="flex h-56 items-end gap-[3px] sm:gap-1.5" role="list">
              {data.transfers.daily.map((d, i, all) => {
                const v = n(d.volume);
                return (
                  <div
                    key={d.day}
                    role="listitem"
                    className="group flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1.5"
                    title={`${date(d.day, locale)} · ${d.count} · ${a(v)} ${cur}`}
                  >
                    <span className="num hidden text-[10.5px] font-bold whitespace-nowrap text-muted group-hover:block">{a(v)}</span>
                    <span
                      className="w-full max-w-9 rounded-t-md bg-brand transition-colors group-hover:bg-gold"
                      style={{ height: `${Math.max(4, (v / max) * 100)}%` }}
                    />
                    <span
                      className={cx(
                        "h-4 text-[10.5px] text-muted",
                        (all.length - 1 - i) % 3 !== 0 && "invisible sm:visible",
                        (all.length - 1 - i) % 2 !== 0 && "sm:invisible lg:visible",
                      )}
                    >
                      {date(d.day, locale, { day: "numeric" })}
                    </span>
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

      <Card className="flex min-w-0 flex-col gap-4 p-5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-[16px] font-bold">{t("overview.recent")}</h2>
          <Link href="/transfers" className="text-[14px] font-bold text-brand hover:underline">
            {t("overview.seeAll")}
          </Link>
        </div>
        <DataTable
          columns={recentColumns}
          rows={recent.data?.data ?? []}
          rowKey={(r) => r.reference}
          loading={recent.loading && !recent.data}
          onRowClick={(r) => router.push(`/transfers?ref=${encodeURIComponent(r.reference)}`)}
        />
      </Card>
    </div>
  );
}
