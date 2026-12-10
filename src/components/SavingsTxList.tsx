"use client";

import { useEffect, useState } from "react";
import { LoadError, Mono, Select, Title } from "./common";
import { DataTable, FilterBar, Pager, type Column } from "./table";
import { StatusBadge } from "./ui";
import { useI18n } from "@/i18n/I18nProvider";
import { dateTime, fullName, money, n, phone, queryParam } from "@/lib/format";
import type { SavingsTxRow } from "@/lib/types";
import { usePaged } from "@/lib/usePaged";

/** Deposits and withdrawals lists (same columns). */
export function SavingsTxList({ kind }: { kind: "deposits" | "withdrawals" }) {
  const { t, locale } = useI18n();
  const [status, setStatus] = useState("");
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setStatus(queryParam("status"));
  }, []);
  const list = usePaged<SavingsTxRow>(`/admin/${kind}`, { status });

  const columns: Column<SavingsTxRow>[] = [
    { key: "ref", label: t("common.reference"), render: (r) => <Mono>{r.reference}</Mono> },
    {
      key: "client",
      label: t("common.client"),
      render: (r) => (
        <span className="flex flex-col">
          <span>{fullName(r.user)}</span>
          <span className="text-[12.5px] text-muted">{phone(r.msisdn)}</span>
        </span>
      ),
    },
    {
      key: "pot",
      label: t("ops.pot"),
      render: (r) => (
        <span>
          {r.savings_account?.name ?? "—"}
          {r.is_auto ? <span className="text-muted"> · {t("ops.auto")}</span> : null}
        </span>
      ),
    },
    {
      key: "amount",
      label: t("common.amount"),
      align: "right",
      render: (r) => <span className="num font-semibold whitespace-nowrap">{money(n(r.amount), locale, r.currency)}</span>,
    },
    {
      key: "status",
      label: t("common.status"),
      render: (r) => (
        <span className="flex flex-col items-start gap-1">
          <StatusBadge status={r.status} />
          {r.failure_reason && <span className="text-[12px] text-danger">{r.failure_reason}</span>}
        </span>
      ),
    },
    { key: "date", label: t("common.date"), render: (r) => <span className="whitespace-nowrap text-muted">{dateTime(r.created_at, locale)}</span> },
  ];

  return (
    <div className="flex flex-col gap-5">
      <Title
        title={kind === "deposits" ? t("ops.depositsTitle") : t("ops.withdrawalsTitle")}
        subtitle={kind === "deposits" ? t("ops.depositsSubtitle") : t("ops.withdrawalsSubtitle")}
      />
      <FilterBar>
        <Select
          label={t("common.status")}
          value={status}
          onChange={setStatus}
          options={[
            { value: "", label: t("common.all") },
            ...["pending", "successful", "failed", "expired"].map((s) => ({ value: s, label: t(`status.${s}`) })),
          ]}
        />
      </FilterBar>
      {list.error && !list.data ? (
        <LoadError error={list.error} onRetry={list.reload} />
      ) : (
        <>
          <DataTable columns={columns} rows={list.rows} rowKey={(r) => r.id} loading={list.loading} />
          <Pager page={list.page} last={list.last} total={list.total} onPage={list.load} />
        </>
      )}
    </div>
  );
}
