"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { LoadError, Loading, Title } from "@/components/common";
import { IconAlert, IconCalendar, IconChart, IconCheck, IconDown, IconHourglass, IconRefund, IconShield, IconTrend, IconUser } from "@/components/icons";
import { DataTable, type Column } from "@/components/table";
import { ButtonLink, Card, cx, StatusBadge } from "@/components/ui";
import { Dropdown } from "@/components/Dropdown";
import { useI18n } from "@/i18n/I18nProvider";
import { amountOnly, compact, date, fullName, money, n, phone } from "@/lib/format";
import type { Overview, Paginated, TransferRow } from "@/lib/types";
import { useApi } from "@/lib/useApi";

type Period = "7d" | "30d" | "month";

function initialsOf(name?: string | null) {
  const p = (name ?? "?").trim().split(/\s+/);
  return ((p[0]?.[0] ?? "") + (p[1]?.[0] ?? "")).toUpperCase() || "?";
}

function Change({ value, label }: { value: number | null | undefined; label?: string }) {
  if (value === null || value === undefined) return label ? <span className="text-[12px] text-muted">{label}</span> : null;
  const up = value >= 0;
  return (
    <span className={cx("flex items-center gap-1 text-[12px]", up ? "text-brand" : "text-danger")}>
      <IconTrend size={13} className={up ? undefined : "rotate-180 -scale-x-100"} />
      {up ? "+" : ""}
      {value.toLocaleString()} %{label ? <span className="text-muted"> {label}</span> : null}
    </span>
  );
}

function KpiCard({ label, value, unit, foot, children }: { label: string; value?: string; unit?: string; foot?: ReactNode; children?: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-2 rounded-[20px] border border-line bg-surface p-5">
      <span className="text-[13px] text-muted">{label}</span>
      {children ?? (
        <span className="num flex items-baseline gap-1.5 text-[28px] font-semibold whitespace-nowrap">
          {value}
          {unit && <span className="text-[13px] font-medium text-muted">{unit}</span>}
        </span>
      )}
      {foot}
    </div>
  );
}

/** Half-ring gauge (MoMo success rate). */
function Gauge({ value }: { value: number | null }) {
  const pct = Math.max(0, Math.min(100, value ?? 0));
  const len = Math.PI * 34;
  return (
    <svg viewBox="0 0 80 46" className="h-[46px] w-[80px] shrink-0" aria-hidden="true">
      <path d="M6 40 A34 34 0 0 1 74 40" fill="none" stroke="currentColor" strokeOpacity=".12" strokeWidth="9" strokeLinecap="round" />
      <path
        d="M6 40 A34 34 0 0 1 74 40"
        fill="none"
        stroke="#B6F24A"
        strokeWidth="9"
        strokeLinecap="round"
        strokeDasharray={`${(pct / 100) * len} ${len}`}
      />
    </svg>
  );
}

/** Donut of savings held: locked vs free. */
function Donut({ a, b, center, sub }: { a: number; b: number; center: string; sub: string }) {
  const total = a + b;
  const r = 52;
  const c = 2 * Math.PI * r;
  const la = total ? (a / total) * c : 0;
  return (
    <div className="relative h-[150px] w-[150px] shrink-0">
      <svg viewBox="0 0 140 140" className="h-full w-full -rotate-90" aria-hidden="true">
        <circle cx="70" cy="70" r={r} fill="none" stroke="currentColor" strokeOpacity=".08" strokeWidth="20" />
        {total > 0 && (
          <>
            <circle cx="70" cy="70" r={r} fill="none" stroke="#B6F24A" strokeWidth="20" strokeDasharray={`${la} ${c}`} />
            <circle cx="70" cy="70" r={r} fill="none" stroke="#2F7D55" strokeWidth="20" strokeDasharray={`${c - la} ${c}`} strokeDashoffset={-la} />
          </>
        )}
      </svg>
      <span className="absolute inset-0 flex flex-col items-center justify-center leading-tight">
        <span className="num text-[22px] font-semibold">{center}</span>
        <span className="text-[12px] text-muted">{sub}</span>
      </span>
    </div>
  );
}

/** Area chart of the daily successful volume. */
function AreaChart({ points }: { points: number[] }) {
  const w = 400;
  const h = 120;
  const max = Math.max(1, ...points);
  const step = points.length > 1 ? w / (points.length - 1) : w;
  const xy = points.map((v, i) => [points.length > 1 ? i * step : w / 2, h - 6 - (v / max) * (h - 16)]);
  const line = xy.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join(" ");
  const area = points.length > 1 ? `${line} L${w} ${h} L0 ${h} Z` : "";
  return (
    <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" className="h-[140px] w-full" aria-hidden="true">
      <defs>
        <linearGradient id="mw-area" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#B6F24A" stopOpacity=".45" />
          <stop offset="1" stopColor="#B6F24A" stopOpacity="0" />
        </linearGradient>
      </defs>
      {area && <path d={area} fill="url(#mw-area)" />}
      {points.length > 1 ? (
        <path d={line} fill="none" stroke="#B6F24A" strokeWidth="2.2" vectorEffect="non-scaling-stroke" />
      ) : (
        xy.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="4" fill="#B6F24A" />)
      )}
    </svg>
  );
}

function ago(iso: string | null | undefined, locale: string) {
  if (!iso) return "";
  const d = new Date(iso.includes("T") ? iso : iso.replace(" ", "T"));
  const mins = Math.round((Date.now() - d.getTime()) / 60000);
  const rtf = new Intl.RelativeTimeFormat(locale === "fr" ? "fr" : "en", { numeric: "auto" });
  if (Math.abs(mins) < 60) return rtf.format(-Math.max(0, mins), "minute");
  if (Math.abs(mins) < 60 * 24) return rtf.format(-Math.round(mins / 60), "hour");
  return rtf.format(-Math.round(mins / 1440), "day");
}

export default function OverviewPage() {
  const { t, locale } = useI18n();
  const [period, setPeriod] = useState<Period>("30d");
  const { data, error, loading, reload } = useApi<Overview>(`/admin/overview?period=${period}`);
  const recent = useApi<Paginated<TransferRow>>("/admin/transfers?per_page=6");
  const router = useRouter();

  if (loading && !data) return <Loading variant="overview" />;
  if (error && !data) return <LoadError error={error} onRetry={reload} />;
  if (!data) return null;
  const cur = data.currency;
  const a = (v: number) => amountOnly(v, locale);
  const split = data.savings_split ?? { bloquee: data.savings.total_balance, libre: 0, goal_reached: 0, closed: 0 };
  const dayCount = period === "7d" ? 7 : period === "month" ? new Date().getDate() : 30;
  const daily = data.transfers.daily.map((d) => n(d.volume));
  const hasDaily = data.transfers.daily.some((d) => n(d.count) > 0);
  const avg = daily.reduce((s, v) => s + v, 0) / Math.max(1, dayCount);

  const recentColumns: Column<TransferRow>[] = [
    {
      key: "sender",
      label: t("overview.sender"),
      render: (r) => {
        const name = fullName(r.sender) || r.sender_msisdn;
        return (
          <span className="flex items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-field text-[11.5px] font-semibold text-brand">{initialsOf(name)}</span>
            <span className="flex min-w-0 flex-col leading-tight">
              <span className="truncate font-medium">{name}</span>
              <span className="text-[12px] text-muted">{phone(r.sender_msisdn)}</span>
            </span>
          </span>
        );
      },
    },
    { key: "status", label: t("common.status"), render: (r) => <StatusBadge status={r.status} /> },
    {
      key: "amount",
      label: t("common.amount"),
      align: "right",
      render: (r) => <span className="num font-medium">{money(n(r.amount), locale, r.currency)}</span>,
    },
    {
      key: "time",
      label: t("overview.time"),
      align: "right",
      render: (r) => <span className="text-muted">{date(r.created_at, locale, { hour: "2-digit", minute: "2-digit" })}</span>,
    },
  ];

  const feed = data.feed;
  const notifs: { icon: ReactNode; text: string; sub?: string; href: string; tone?: "danger" }[] = [];
  if (data.alerts.refunds_failed) notifs.push({ icon: <IconAlert size={16} />, text: t("overview.nRefundsFailed", { n: data.alerts.refunds_failed }), href: "/refunds?status=failed", tone: "danger" });
  if (data.alerts.momo_pending_over_10min)
    notifs.push({ icon: <IconAlert size={16} />, text: t("overview.nMomoStuck", { n: data.alerts.momo_pending_over_10min }), href: "/momo", tone: "danger" });
  if (data.alerts.transfers_in_progress)
    notifs.push({ icon: <IconHourglass size={16} />, text: t("overview.nInProgress", { n: data.alerts.transfers_in_progress }), href: "/transfers?status=collected,disbursing" });
  if (feed?.new_users_today) notifs.push({ icon: <IconUser size={16} />, text: t("overview.nNewUsers", { n: feed.new_users_today }), sub: ago(feed.last_signup_at, locale), href: "/users" });
  if (feed?.pending_payments) notifs.push({ icon: <IconHourglass size={16} />, text: t("overview.nPending", { n: feed.pending_payments }), href: "/momo" });
  if (feed?.refunds_done) notifs.push({ icon: <IconRefund size={16} />, text: t("overview.nRefunds", { n: feed.refunds_done }), href: "/refunds" });
  if (feed?.last_admin_login)
    notifs.push({ icon: <IconShield size={16} />, text: t("overview.lastLogin", { name: feed.last_admin_login.name }), sub: ago(feed.last_admin_login.last_login_at, locale), href: "/audit" });

  const periodLabel = t(`overview.periods.${period}`);
  const splitTotal = n(split.bloquee) + n(split.libre);
  const activePots = n(split.bloquee_count ?? 0) + n(split.libre_count ?? 0) || n(data.savings.accounts);

  return (
    <div className="grid gap-6 min-[1380px]:grid-cols-[minmax(0,1fr)_300px]">
      <div className="flex min-w-0 flex-col gap-5">
        <Title
          title={t("overview.title")}
          subtitle={`${date(new Date().toISOString(), locale, { weekday: "long", day: "numeric", month: "long", year: "numeric" })} · ${periodLabel}`}
          action={
            <div className="flex flex-wrap items-center gap-2.5">
              <Dropdown
                value={period}
                onChange={(v) => setPeriod(v as Period)}
                options={(["7d", "30d", "month"] as Period[]).map((p) => ({ value: p, label: t(`overview.periods.${p}`) }))}
                label={t("overview.periods." + period)}
                prefix={<IconCalendar size={16} />}
                variant="pill"
              />
              <ButtonLink href="/reports" variant="gold" className="h-11 px-4">
                <IconDown size={18} />
                {t("overview.exportReport")}
              </ButtonLink>
            </div>
          }
        />

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 min-[1700px]:grid-cols-4 xl:grid-cols-4">
          <KpiCard
            label={t("overview.volume").replace(/\s*\(30 ?[jd]\)/, "")}
            value={compact(data.transfers.volume_30d, locale)}
            unit={cur}
            foot={<Change value={data.changes?.volume} label={t("overview.vsPrev")} />}
          />
          <KpiCard
            label={t("overview.savingsHeld")}
            value={compact(data.savings.total_balance, locale)}
            unit={cur}
            foot={<Change value={data.changes?.savings} label={t("overview.vsPrev")} />}
          />
          <KpiCard
            label={t("overview.activeUsers")}
            value={a(data.users.active)}
            foot={
              <span className="flex items-center gap-1 text-[12px] text-brand">
                <IconTrend size={13} />
                {t("overview.newThisPeriod", { n: a(data.users.new_30d) })}
              </span>
            }
          />
          <KpiCard label={t("overview.momoRate")}>
            <span className="flex items-center justify-between gap-2">
              <span className="num text-[28px] font-semibold">
                {data.momo?.success_rate === null || data.momo?.success_rate === undefined ? "—" : `${data.momo.success_rate.toLocaleString(locale)} %`}
              </span>
              <Gauge value={data.momo?.success_rate ?? null} />
            </span>
            <span className="text-[12px] text-muted">{t("overview.momoTarget", { t: data.momo?.target ?? 98, p: data.momo?.pending ?? 0 })}</span>
          </KpiCard>
        </div>

        <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
          <Card className="flex flex-col gap-5 p-5">
            <h2 className="text-[16px] font-semibold">{t("overview.split")}</h2>
            <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-center">
              <Donut a={split.bloquee} b={split.libre} center={a(data.savings.accounts)} sub={t("overview.pots")} />
              <dl className="grid flex-1 grid-cols-2 gap-x-6 gap-y-4">
                {[
                  ["#B6F24A", t("overview.locked"), `${compact(split.bloquee, locale)}`],
                  ["#2F7D55", t("overview.free"), `${compact(split.libre, locale)}`],
                  ["#7FA36A", t("overview.goalReached"), a(split.goal_reached)],
                  ["#3A423D", t("overview.closed"), a(split.closed)],
                ].map(([c, l, v]) => (
                  <div key={l} className="flex flex-col gap-0.5">
                    <dt className="flex items-center gap-1.5 whitespace-nowrap text-[12px] text-muted">
                      <span className="h-2 w-2 rounded-full" style={{ background: c }} />
                      {l}
                    </dt>
                    <dd className="num text-[17px] font-semibold">{v}</dd>
                  </div>
                ))}
              </dl>
            </div>
            <div className="mt-auto flex flex-col gap-4 border-t border-line pt-5">
              {[
                ["#B6F24A", t("overview.locked"), split.bloquee, split.bloquee_count],
                ["#2F7D55", t("overview.free"), split.libre, split.libre_count],
              ].map(([c, l, v, k]) => {
                const pct = splitTotal > 0 ? Math.round((Number(v) / splitTotal) * 100) : 0;
                return (
                  <div key={String(l)} className="flex flex-col gap-1.5">
                    <div className="flex items-baseline justify-between gap-3 text-[13px]">
                      <span>
                        {String(l)}
                        {k !== undefined && k !== null && <span className="text-muted"> · {Number(k) === 1 ? t("overview.potOne") : t("overview.potsN", { n: a(Number(k)) })}</span>}
                      </span>
                      <span className="num font-medium">
                        {compact(Number(v), locale)} {cur} <span className="text-muted">· {pct} %</span>
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-field">
                      <div className="h-full rounded-full" style={{ width: `${Math.max(pct, v ? 2 : 0)}%`, background: String(c) }} />
                    </div>
                  </div>
                );
              })}
              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-0.5 rounded-2xl bg-field px-4 py-3">
                  <span className="text-[12px] text-muted">{t("overview.totalSaved")}</span>
                  <span className="num text-[17px] font-semibold">{compact(splitTotal, locale)} <span className="text-[12px] font-medium text-muted">{cur}</span></span>
                </div>
                <div className="flex flex-col gap-0.5 rounded-2xl bg-field px-4 py-3">
                  <span className="text-[12px] text-muted">{t("overview.avgPot")}</span>
                  <span className="num text-[17px] font-semibold">{compact(activePots > 0 ? splitTotal / activePots : 0, locale)} <span className="text-[12px] font-medium text-muted">{cur}</span></span>
                </div>
              </div>
            </div>
          </Card>

          <div className="grid grid-cols-2 gap-3 xl:grid-rows-[auto_1fr]">
            <Card className="flex flex-col gap-1.5 p-4">
              <span className="mb-1 flex h-9 w-9 items-center justify-center rounded-xl bg-brand text-forest">
                <IconUser size={17} />
              </span>
              <span className="text-[12.5px] text-muted">{t("overview.signups")}</span>
              <span className="flex items-baseline gap-1.5">
                <span className="num text-[22px] font-semibold">{a(data.signups_7d?.count ?? 0)}</span>
                <Change value={data.signups_7d?.change} />
              </span>
              <span className="text-[12px] text-muted">{t("overview.last7")}</span>
            </Card>
            <Card className="flex flex-col gap-1.5 p-4">
              <span className="mb-1 flex h-9 w-9 items-center justify-center rounded-xl bg-brand text-forest">
                <IconChart size={17} />
              </span>
              <span className="text-[12.5px] text-muted">{t("overview.feesCollected")}</span>
              <span className="flex items-baseline gap-1.5">
                <span className="num text-[22px] font-semibold">{compact(data.transfers.fees_30d, locale)}</span>
                <Change value={data.changes?.fees} />
              </span>
              <span className="text-[12px] text-muted">{periodLabel}</span>
            </Card>
            <Card className="col-span-2 flex flex-col gap-1 p-4">
              <div className="flex items-center justify-between">
                <h2 className="text-[14.5px] font-semibold">{t("overview.dailyVolume")}</h2>
                <span className="text-[12px] text-muted">{t("overview.days", { n: dayCount })}</span>
              </div>
              <span className="text-[13px] text-muted">{t("overview.perDay", { v: compact(avg, locale), c: cur })}</span>
              {!hasDaily ? <p className="py-8 text-center text-[13px] text-muted">{t("overview.noDaily")}</p> : <AreaChart points={daily} />}
            </Card>
          </div>
        </div>

        <Card className="flex min-w-0 flex-col gap-4 p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-[16px] font-semibold">{t("overview.lastTransfers")}</h2>
            <Link href="/transfers" className="text-[14px] font-medium text-brand hover:underline">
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

      {/* Right column: notifications, activity, admins online (v2 mockup) */}
      <aside className="flex flex-col gap-6 rounded-[22px] border border-line bg-surface p-5" id="notifications">
        <section className="flex flex-col gap-3">
          <h2 className="text-[15px] font-semibold">{t("overview.notifications")}</h2>
          {notifs.length === 0 ? (
            <p className="flex items-center gap-2 text-[13px] text-muted">
              <IconCheck size={16} className="text-brand" />
              {t("overview.nothingNew")}
            </p>
          ) : (
            notifs.slice(0, 5).map((x) => (
              <Link key={x.text} href={x.href} className="flex items-start gap-3 rounded-xl p-1 hover:bg-white/4">
                <span className={cx("flex h-9 w-9 shrink-0 items-center justify-center rounded-xl", x.tone === "danger" ? "bg-danger-soft text-danger" : "bg-brand/15 text-brand")}>
                  {x.icon}
                </span>
                <span className="flex flex-col leading-tight">
                  <span className="text-[13px]">{x.text}</span>
                  {x.sub && <span className="mt-0.5 text-[11.5px] text-muted">{x.sub}</span>}
                </span>
              </Link>
            ))
          )}
        </section>
        <section className="flex flex-col gap-3 border-t border-line pt-5">
          <h2 className="text-[15px] font-semibold">{t("overview.activity")}</h2>
          {(data.activity ?? []).length === 0 ? (
            <p className="text-[13px] text-muted">{t("overview.noActivity")}</p>
          ) : (
            (data.activity ?? []).map((x) => (
              <Link key={x.id} href="/audit" className="flex items-start gap-3 rounded-xl p-1 hover:bg-white/4">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-field text-[11px] font-semibold text-brand">{initialsOf(x.admin?.name)}</span>
                <span className="flex flex-col leading-tight">
                  <span className="text-[13px]">{t(`overview.actions.${x.action}`) === `overview.actions.${x.action}` ? x.action : t(`overview.actions.${x.action}`)}</span>
                  <span className="mt-0.5 text-[11.5px] text-muted">
                    {x.admin?.name ? `${x.admin.name} · ` : ""}
                    {ago(x.created_at, locale)}
                  </span>
                </span>
              </Link>
            ))
          )}
        </section>
        <section className="flex flex-col gap-2 border-t border-line pt-5">
          <h2 className="mb-1 text-[15px] font-semibold">{t("overview.adminsOnline")}</h2>
          {(data.admins_online ?? []).map((ad) => (
            <a
              key={ad.id}
              href={`mailto:${ad.email}`}
              className={cx("flex items-center gap-3 rounded-xl px-2.5 py-2", ad.online ? "bg-brand text-forest" : "hover:bg-white/4")}
            >
              <span className={cx("flex h-8 w-8 items-center justify-center rounded-full text-[11px] font-semibold", ad.online ? "bg-forest text-brand" : "bg-field text-brand")}>
                {initialsOf(ad.name)}
              </span>
              <span className="flex min-w-0 flex-1 flex-col leading-tight">
                <span className="truncate text-[13.5px] font-medium">{ad.name}</span>
                <span className={cx("text-[11px]", ad.online ? "text-forest/70" : "text-muted")}>{ad.online ? t("overview.online") : t("overview.offline")}</span>
              </span>
            </a>
          ))}
        </section>
      </aside>
    </div>
  );
}
