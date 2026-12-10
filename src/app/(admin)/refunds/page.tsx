"use client";

import { useEffect, useState } from "react";
import { LoadError, Mono, Select, Title } from "@/components/common";
import { DataTable, FilterBar, Pager, type Column } from "@/components/table";
import { Alert, Button, StatusBadge } from "@/components/ui";
import { useI18n } from "@/i18n/I18nProvider";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { dateTime, fullName, money, n, phone, queryParam } from "@/lib/format";
import type { RefundRow } from "@/lib/types";
import { usePaged } from "@/lib/usePaged";

export default function RefundsPage() {
  const { t, locale, errorMessage } = useI18n();
  const { admin } = useAuth();
  const [status, setStatus] = useState("");
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setStatus(queryParam("status"));
  }, []);
  const list = usePaged<RefundRow>("/admin/refunds", { status });
  const [busy, setBusy] = useState("");
  const [msg, setMsg] = useState<{ kind: "success" | "error"; text: string } | null>(null);

  async function retry(ref: string) {
    setBusy(ref);
    setMsg(null);
    try {
      await api.post(`/admin/refunds/${ref}/retry`);
      setMsg({ kind: "success", text: t("refunds.retried") });
      list.reload();
    } catch (e) {
      setMsg({ kind: "error", text: errorMessage(e) });
    } finally {
      setBusy("");
    }
  }

  const columns: Column<RefundRow>[] = [
    { key: "ref", label: t("common.reference"), render: (r) => <Mono>{r.reference}</Mono> },
    { key: "transfer", label: t("refunds.transfer"), render: (r) => <Mono>{r.transfer?.reference ?? "—"}</Mono> },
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
      key: "amount",
      label: t("common.amount"),
      align: "right",
      render: (r) => <span className="num font-semibold whitespace-nowrap">{money(n(r.amount), locale, r.currency)}</span>,
    },
    { key: "attempts", label: t("refunds.attempts"), align: "right", render: (r) => <span className="num">{r.attempts}</span> },
    {
      key: "status",
      label: t("common.status"),
      render: (r) => (
        <span className="flex flex-col items-start gap-1">
          <StatusBadge status={r.status} />
          {r.reason && <span className="text-[12px] text-muted">{r.reason}</span>}
        </span>
      ),
    },
    { key: "date", label: t("common.date"), render: (r) => <span className="whitespace-nowrap text-muted">{dateTime(r.created_at, locale)}</span> },
    {
      key: "actions",
      label: t("common.actions"),
      render: (r) =>
        r.status === "failed" && admin?.role !== "support" ? (
          <Button className="h-9 rounded-xl px-3 text-[13px]" loading={busy === r.reference} onClick={() => retry(r.reference)}>
            {t("refunds.retry")}
          </Button>
        ) : null,
    },
  ];

  return (
    <div className="flex flex-col gap-5">
      <Title title={t("refunds.title")} subtitle={t("refunds.subtitle")} />
      <FilterBar>
        <Select
          label={t("common.status")}
          value={status}
          onChange={setStatus}
          options={[
            { value: "", label: t("common.all") },
            ...["pending", "processing", "successful", "failed"].map((s) => ({ value: s, label: t(`status.${s}`) })),
          ]}
        />
      </FilterBar>
      {msg && <Alert kind={msg.kind}>{msg.text}</Alert>}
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
