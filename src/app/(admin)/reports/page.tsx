"use client";

import { useState } from "react";
import { DateField, LoadError, Title } from "@/components/common";
import { IconFile } from "@/components/icons";
import { Alert, Button, Card, Row } from "@/components/ui";
import { useI18n } from "@/i18n/I18nProvider";
import { api, download, qs } from "@/lib/api";
import { amountOnly } from "@/lib/format";

type Report = Record<string, Record<string, number | string>> & { currency?: string };
const MONEY_KEYS = ["volume", "fees", "deposits_volume", "withdrawals_volume", "outstanding_balance_now"];
const EXPORTS = ["users", "transfers", "savings", "withdrawals", "refunds"] as const;

function lastMonth() {
  const d = new Date();
  d.setDate(1);
  d.setMonth(d.getMonth() - 1);
  return d.toISOString().slice(0, 7);
}

export default function ReportsPage() {
  const { t, locale, errorMessage } = useI18n();
  const [month, setMonth] = useState(lastMonth());
  const [report, setReport] = useState<Report | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState("");
  const [dlError, setDlError] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  async function show() {
    setLoading(true);
    setError(null);
    try {
      setReport(await api.get<Report>(`/admin/reports/monthly${qs({ month, format: "json" })}`));
    } catch (e) {
      setError(e);
    } finally {
      setLoading(false);
    }
  }

  async function dl(key: string, path: string, name: string) {
    setBusy(key);
    setDlError("");
    try {
      await download(path, name);
    } catch (e) {
      setDlError(errorMessage(e));
    } finally {
      setBusy("");
    }
  }

  const sections = ["users", "transfers", "savings", "refunds"] as const;

  return (
    <div className="flex flex-col gap-6">
      <Title title={t("reports.title")} subtitle={t("reports.subtitle")} />
      {dlError && <Alert>{dlError}</Alert>}

      <Card className="flex flex-col gap-5 p-5">
        <h2 className="text-[17px] font-bold">{t("reports.monthly")}</h2>
        <div className="flex flex-wrap items-end gap-3">
          <label className="flex flex-col gap-1">
            <span className="text-[12px] font-semibold text-muted">{t("reports.month")}</span>
            <input
              type="month"
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              className="h-11 rounded-xl border-[1.5px] border-line bg-surface px-3 text-[14px] focus:border-brand focus:outline-none"
            />
          </label>
          <Button className="h-11 rounded-xl" loading={loading} onClick={show} disabled={!month}>
            {t("reports.show")}
          </Button>
          <Button
            variant="secondary"
            className="h-11 rounded-xl"
            loading={busy === "pdf"}
            disabled={!month}
            onClick={() => dl("pdf", `/admin/reports/monthly${qs({ month, format: "pdf" })}`, `report-${month}.pdf`)}
          >
            <IconFile size={17} />
            {t("reports.pdf")}
          </Button>
          <Button
            variant="secondary"
            className="h-11 rounded-xl"
            loading={busy === "csv"}
            disabled={!month}
            onClick={() => dl("csv", `/admin/reports/monthly${qs({ month, format: "csv" })}`, `report-${month}.csv`)}
          >
            {t("reports.csv")}
          </Button>
        </div>
        {error ? <LoadError error={error} onRetry={show} /> : null}
        {report && (
          <div className="grid gap-4 md:grid-cols-2">
            {sections.map((s) =>
              report[s] ? (
                <div key={s} className="rounded-2xl border border-line px-4 py-2">
                  <h3 className="pt-2 text-[13px] font-bold tracking-wide text-muted uppercase">{t(`reports.sections.${s}`)}</h3>
                  {Object.entries(report[s]).map(([k, v]) => (
                    <Row key={k} label={t(`reports.keys.${k}`)}>
                      <span className="num">{MONEY_KEYS.includes(k) ? `${amountOnly(Number(v), locale)} ${report.currency ?? ""}` : String(v)}</span>
                    </Row>
                  ))}
                </div>
              ) : null,
            )}
          </div>
        )}
      </Card>

      <Card className="flex flex-col gap-4 p-5">
        <div className="flex flex-col gap-1">
          <h2 className="text-[17px] font-bold">{t("reports.exports")}</h2>
          <p className="text-[14px] text-muted">{t("reports.exportsText")}</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <DateField label={t("common.from")} value={from} onChange={setFrom} />
          <DateField label={t("common.to")} value={to} onChange={setTo} />
        </div>
        <div className="flex flex-wrap gap-2.5">
          {EXPORTS.map((type) => (
            <Button
              key={type}
              variant="secondary"
              className="h-11 rounded-xl"
              loading={busy === type}
              onClick={() => dl(type, `/admin/exports/${type}${qs({ from, to })}`, `mywallet-${type}.csv`)}
            >
              <IconFile size={17} />
              {t(`reports.types.${type}`)}
            </Button>
          ))}
        </div>
      </Card>
    </div>
  );
}
