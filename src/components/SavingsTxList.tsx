"use client";

import { useEffect, useState } from "react";
import { Loading, LoadError, Mono, Select, Title } from "./common";
import { MoMoOpCard } from "./MoMoOps";
import { DataTable, Drawer, FilterBar, Pager, Section, type Column } from "./table";
import { Row, StatusBadge } from "./ui";
import { useI18n } from "@/i18n/I18nProvider";
import { date, dateTime, fullName, money, n, phone, queryParam } from "@/lib/format";
import type { MoMoOperation, SavingsTxRow } from "@/lib/types";
import { useApi } from "@/lib/useApi";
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
  const [openRef, setOpenRef] = useState<string | null>(null);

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
          <DataTable columns={columns} rows={list.rows} rowKey={(r) => r.id} loading={list.loading} onRowClick={(r) => setOpenRef(r.reference)} />
          <Pager page={list.page} last={list.last} total={list.total} onPage={list.load} />
        </>
      )}
      {openRef && <TxDrawer kind={kind} reference={openRef} onClose={() => setOpenRef(null)} />}
    </div>
  );
}

type TxDetail = SavingsTxRow & {
  failure_message: string | null;
  user?: SavingsTxRow["user"] & { email?: string | null; status?: string };
  savings_account?: { id: number; name: string; type: string; balance?: string; goal_amount?: string | null; unlock_date?: string | null; status?: string };
  momo_operations?: MoMoOperation[];
};

/** Deposit / withdrawal detail: client, pot, amount, status, failure reason, MoMo calls, dates. */
function TxDrawer({ kind, reference, onClose }: { kind: "deposits" | "withdrawals"; reference: string; onClose: () => void }) {
  const { t, locale } = useI18n();
  const { data: tx, error, reload } = useApi<TxDetail>(`/admin/savings-transactions/${encodeURIComponent(reference)}`);
  return (
    <Drawer open onClose={onClose} title={t(kind === "deposits" ? "ops.depositDetail" : "ops.withdrawalDetail", { ref: reference })}>
      {error && !tx ? <LoadError error={error} onRetry={reload} /> : null}
      {!tx && !error && <Loading />}
      {tx && (
        <div className="flex flex-col divide-y divide-line">
          <Section title={t("common.details")}>
            <Row label={t("common.reference")}>
              <Mono>{tx.reference}</Mono>
            </Row>
            <Row label={t("common.status")}>
              <StatusBadge status={tx.status} />
            </Row>
            <Row label={t("common.amount")}>{money(n(tx.amount), locale, tx.currency)}</Row>
            {n(tx.fee) > 0 && <Row label={t("common.fee")}>{money(n(tx.fee), locale, tx.currency)}</Row>}
            <Row label={t("ops.msisdn")}>{phone(tx.msisdn)}</Row>
            {tx.is_auto && <Row label={t("ops.auto")}>✓</Row>}
            {tx.balance_after !== null && <Row label={t("ops.balanceAfter")}>{money(n(tx.balance_after), locale, tx.currency)}</Row>}
            {tx.failure_reason && (
              <Row label={t("ops.failure")}>
                <span className="flex flex-col items-end gap-0.5 text-danger">
                  <Mono>{tx.failure_reason}</Mono>
                  {tx.failure_message && <span className="text-[12.5px]">{tx.failure_message}</span>}
                </span>
              </Row>
            )}
            <Row label={t("common.created")}>{dateTime(tx.created_at, locale)}</Row>
            {tx.completed_at && <Row label={t("common.completed")}>{dateTime(tx.completed_at, locale)}</Row>}
          </Section>
          <Section title={t("common.client")}>
            <Row label={t("users.name")}>{fullName(tx.user) || "—"}</Row>
            <Row label={t("ops.msisdn")}>{phone(tx.user?.phone)}</Row>
            {tx.user?.email && <Row label="E-mail">{tx.user.email}</Row>}
            {tx.user?.status && (
              <Row label={t("common.status")}>
                <StatusBadge status={tx.user.status} />
              </Row>
            )}
          </Section>
          {tx.savings_account && (
            <Section title={t("ops.pot")}>
              <Row label={t("savings.name")}>{tx.savings_account.name}</Row>
              <Row label={t("savings.type")}>{t(`savings.${tx.savings_account.type}`)}</Row>
              {tx.savings_account.balance !== undefined && (
                <Row label={t("savings.balance")}>{money(n(tx.savings_account.balance), locale, tx.currency)}</Row>
              )}
              {tx.savings_account.goal_amount && <Row label={t("savings.goal")}>{money(n(tx.savings_account.goal_amount), locale, tx.currency)}</Row>}
              {tx.savings_account.unlock_date && <Row label={t("savings.unlock")}>{date(tx.savings_account.unlock_date, locale)}</Row>}
            </Section>
          )}
          <Section title={t("transfers.momoOps")}>
            {(tx.momo_operations ?? []).length === 0 ? (
              <p className="text-[13.5px] text-muted">{t("ops.noMomo")}</p>
            ) : (
              <div className="flex flex-col gap-2">
                {(tx.momo_operations ?? []).map((op, i) => (
                  <MoMoOpCard key={op.id} op={op} defaultOpen={i === 0} />
                ))}
              </div>
            )}
          </Section>
        </div>
      )}
    </Drawer>
  );
}
