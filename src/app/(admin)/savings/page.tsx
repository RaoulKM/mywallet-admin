"use client";

import { useState } from "react";
import { LoadError, Mono, SearchInput, Select, Title } from "@/components/common";
import { DataTable, Drawer, FilterBar, Pager, Section, type Column } from "@/components/table";
import { Row, StatusBadge } from "@/components/ui";
import { useI18n } from "@/i18n/I18nProvider";
import { date, dateTime, fullName, money, n, phone } from "@/lib/format";
import type { SavingsRow } from "@/lib/types";
import { useApi } from "@/lib/useApi";
import { useDebounced, usePaged } from "@/lib/usePaged";

export default function SavingsPage() {
  const { t, locale } = useI18n();
  const [q, setQ] = useState("");
  const [type, setType] = useState("");
  const [status, setStatus] = useState("");
  const dq = useDebounced(q);
  const list = usePaged<SavingsRow>("/admin/savings", { q: dq, type, status });
  const [openId, setOpenId] = useState<number | null>(null);

  const columns: Column<SavingsRow>[] = [
    { key: "name", label: t("savings.name"), render: (s) => <span className="font-semibold">{s.name}</span> },
    {
      key: "owner",
      label: t("savings.owner"),
      render: (s) => (
        <span className="flex flex-col">
          <span>{fullName(s.user)}</span>
          <span className="text-[12.5px] text-muted">{phone(s.user?.phone)}</span>
        </span>
      ),
    },
    {
      key: "type",
      label: t("savings.type"),
      render: (s) => (
        <span className={s.type === "bloquee" ? "font-semibold text-gold-ink" : "font-semibold text-brand"}>
          {s.type === "bloquee" ? t("savings.bloquee") : t("savings.libre")}
        </span>
      ),
    },
    {
      key: "balance",
      label: t("savings.balance"),
      align: "right",
      render: (s) => <span className="num font-semibold whitespace-nowrap">{money(n(s.balance), locale, s.currency)}</span>,
    },
    {
      key: "goal",
      label: t("savings.goal"),
      align: "right",
      render: (s) => <span className="num whitespace-nowrap text-muted">{s.goal_amount ? money(n(s.goal_amount), locale, s.currency) : "—"}</span>,
    },
    {
      key: "unlock",
      label: t("savings.unlock"),
      render: (s) => <span className="whitespace-nowrap text-muted">{s.unlock_date ? date(s.unlock_date, locale) : "—"}</span>,
    },
    { key: "status", label: t("common.status"), render: (s) => <StatusBadge status={s.status} /> },
  ];

  return (
    <div className="flex flex-col gap-5">
      <Title title={t("savings.title")} subtitle={t("savings.subtitle")} />
      <FilterBar>
        <SearchInput value={q} onChange={setQ} placeholder={t("savings.searchPlaceholder")} />
        <Select
          label={t("savings.type")}
          value={type}
          onChange={setType}
          options={[
            { value: "", label: t("common.all") },
            { value: "libre", label: t("savings.libre") },
            { value: "bloquee", label: t("savings.bloquee") },
          ]}
        />
        <Select
          label={t("common.status")}
          value={status}
          onChange={setStatus}
          options={[
            { value: "", label: t("common.all") },
            { value: "active", label: t("status.active") },
            { value: "closed", label: t("status.closed") },
          ]}
        />
      </FilterBar>
      {list.error && !list.data ? (
        <LoadError error={list.error} onRetry={list.reload} />
      ) : (
        <>
          <DataTable columns={columns} rows={list.rows} rowKey={(s) => s.id} onRowClick={(s) => setOpenId(s.id)} loading={list.loading} />
          <Pager page={list.page} last={list.last} total={list.total} onPage={list.load} />
        </>
      )}
      {openId !== null && <SavingsDrawer id={openId} onClose={() => setOpenId(null)} />}
    </div>
  );
}

function SavingsDrawer({ id, onClose }: { id: number; onClose: () => void }) {
  const { t, locale } = useI18n();
  const { data: s, error, reload } = useApi<SavingsRow>(`/admin/savings/${id}`);
  return (
    <Drawer open onClose={onClose} title={s?.name ?? t("savings.name")}>
      {error && !s ? <LoadError error={error} onRetry={reload} /> : null}
      {!s && !error && <p className="text-muted">{t("common.loading")}</p>}
      {s && (
        <div className="flex flex-col divide-y divide-line">
          <Section title={t("common.details")}>
            <Row label={t("common.status")}>
              <StatusBadge status={s.status} />
            </Row>
            <Row label={t("savings.owner")}>
              {fullName(s.user)} · {phone(s.user?.phone)}
            </Row>
            <Row label={t("savings.type")}>{s.type === "bloquee" ? t("savings.bloquee") : t("savings.libre")}</Row>
            <Row label={t("savings.balance")}>{money(n(s.balance), locale, s.currency)}</Row>
            <Row label={t("savings.goal")}>{s.goal_amount ? money(n(s.goal_amount), locale, s.currency) : "—"}</Row>
            <Row label={t("savings.unlock")}>{s.unlock_date ? date(s.unlock_date, locale) : "—"}</Row>
            <Row label={t("savings.autoDeposit")}>
              {s.auto_deposit_enabled
                ? t("savings.autoOn", { amount: money(n(s.auto_deposit_amount), locale, s.currency), day: s.auto_deposit_day ?? "" })
                : t("common.no")}
            </Row>
            <Row label={t("common.created")}>{dateTime(s.created_at, locale)}</Row>
          </Section>
          <Section title={t("savings.transactions")}>
            {!s.transactions?.length && <p className="text-[14px] text-muted">{t("common.empty")}</p>}
            {s.transactions?.map((tx) => (
              <Row
                key={tx.id}
                label={
                  <span className="flex flex-col">
                    <Mono>{tx.reference}</Mono>
                    <span className="text-[12px]">
                      {tx.type === "deposit" ? t("nav.deposits") : t("nav.withdrawals")}
                      {tx.is_auto ? ` · ${t("ops.auto")}` : ""} · {dateTime(tx.created_at, locale)}
                    </span>
                  </span>
                }
              >
                <span className="flex flex-col items-end gap-1">
                  <span className="num">
                    {tx.type === "deposit" ? "+" : "−"}
                    {money(n(tx.amount), locale, tx.currency)}
                  </span>
                  <StatusBadge status={tx.status} />
                </span>
              </Row>
            ))}
          </Section>
        </div>
      )}
    </Drawer>
  );
}
