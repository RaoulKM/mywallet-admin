"use client";

import { useEffect, useState } from "react";
import { DateField, LoadError, Mono, SearchInput, Select, Title } from "@/components/common";
import { MoMoOpCard } from "@/components/MoMoOps";
import { DataTable, Drawer, FilterBar, Pager, Section, type Column } from "@/components/table";
import { Alert, Button, Modal, Row, StatusBadge, TextInput } from "@/components/ui";
import { useI18n } from "@/i18n/I18nProvider";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { dateTime, fullName, money, n, phone, queryParam } from "@/lib/format";
import type { TransferRow } from "@/lib/types";
import { useApi } from "@/lib/useApi";
import { useDebounced, usePaged } from "@/lib/usePaged";

const STATUSES = ["pending", "collected", "disbursing", "successful", "failed", "expired", "refund_pending", "refunded", "refund_failed"];

export default function TransfersPage() {
  const { t, locale } = useI18n();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [openRef, setOpenRef] = useState<string | null>(null);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setStatus(queryParam("status"));
    const ref = queryParam("ref");
    if (ref) {
      setQ(ref);
      setOpenRef(ref);
    }
  }, []);
  const dq = useDebounced(q);
  const list = usePaged<TransferRow>("/admin/transfers", { q: dq, status, from, to });

  const columns: Column<TransferRow>[] = [
    { key: "ref", label: t("common.reference"), render: (r) => <Mono>{r.reference}</Mono> },
    {
      key: "sender",
      label: t("transfers.sender"),
      render: (r) => (
        <span className="flex flex-col">
          <span>{fullName(r.sender) || "—"}</span>
          <span className="text-[12.5px] text-muted">{phone(r.sender_msisdn)}</span>
        </span>
      ),
    },
    {
      key: "recipient",
      label: t("transfers.recipient"),
      render: (r) => (
        <span className="flex flex-col">
          <span>{fullName(r.recipient) || r.recipient_name || "—"}</span>
          <span className="text-[12.5px] text-muted">{phone(r.recipient_msisdn)}</span>
        </span>
      ),
    },
    {
      key: "amount",
      label: t("common.amount"),
      align: "right",
      render: (r) => <span className="num font-semibold whitespace-nowrap">{money(n(r.amount), locale, r.currency)}</span>,
    },
    { key: "status", label: t("common.status"), render: (r) => <StatusBadge status={r.status} /> },
    { key: "date", label: t("common.date"), render: (r) => <span className="whitespace-nowrap text-muted">{dateTime(r.created_at, locale)}</span> },
  ];

  const statusOptions = [{ value: "", label: t("common.all") }, ...STATUSES.map((s) => ({ value: s, label: t(`status.${s}`) }))];
  if (status && !STATUSES.includes(status))
    statusOptions.push({
      value: status,
      label: status
        .split(",")
        .map((s) => t(`status.${s}`))
        .join(" + "),
    });

  return (
    <div className="flex flex-col gap-5">
      <Title title={t("transfers.title")} subtitle={t("transfers.subtitle")} />
      <FilterBar>
        <SearchInput value={q} onChange={setQ} placeholder={t("transfers.searchPlaceholder")} />
        <Select label={t("common.status")} value={status} onChange={setStatus} options={statusOptions} />
        <DateField label={t("common.from")} value={from} onChange={setFrom} />
        <DateField label={t("common.to")} value={to} onChange={setTo} />
      </FilterBar>
      {list.error && !list.data ? (
        <LoadError error={list.error} onRetry={list.reload} />
      ) : (
        <>
          <DataTable columns={columns} rows={list.rows} rowKey={(r) => r.id} onRowClick={(r) => setOpenRef(r.reference)} loading={list.loading} />
          <Pager page={list.page} last={list.last} total={list.total} onPage={list.load} />
        </>
      )}
      {openRef && <TransferDrawer reference={openRef} onClose={() => setOpenRef(null)} onChanged={list.reload} />}
    </div>
  );
}

function TransferDrawer({ reference, onClose, onChanged }: { reference: string; onClose: () => void; onChanged: () => void }) {
  const { t, locale, errorMessage } = useI18n();
  const { admin } = useAuth();
  const { data: tr, error, reload } = useApi<TransferRow>(`/admin/transfers/${reference}`);
  const [confirm, setConfirm] = useState<"retry" | "refund" | null>(null);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: "success" | "error"; text: string } | null>(null);
  const canAct = admin?.role !== "support";

  async function run(kind: "retry" | "refund") {
    setBusy(true);
    setMsg(null);
    try {
      await api.post(`/admin/transfers/${reference}/${kind}`, kind === "refund" ? { reason } : {});
      setMsg({ kind: "success", text: kind === "retry" ? t("transfers.retried") : t("transfers.refundStarted") });
      setConfirm(null);
      setReason("");
      reload();
      onChanged();
    } catch (e) {
      setMsg({ kind: "error", text: errorMessage(e) });
      setConfirm(null);
    } finally {
      setBusy(false);
    }
  }

  const retryable = tr && ["collected", "refund_failed"].includes(tr.status);
  const refundable = tr && ["collected", "disbursing", "refund_failed"].includes(tr.status);

  return (
    <Drawer
      open
      onClose={onClose}
      title={t("transfers.detail", { ref: reference })}
      footer={
        canAct && tr && (retryable || refundable) ? (
          <>
            {retryable && <Button onClick={() => setConfirm("retry")}>{t("transfers.retry")}</Button>}
            {refundable && (
              <Button variant="secondary" onClick={() => setConfirm("refund")}>
                {t("transfers.refund")}
              </Button>
            )}
          </>
        ) : undefined
      }
    >
      {error && !tr ? <LoadError error={error} onRetry={reload} /> : null}
      {!tr && !error && <p className="text-muted">{t("common.loading")}</p>}
      {msg && <Alert kind={msg.kind}>{msg.text}</Alert>}
      {tr && (
        <div className="flex flex-col divide-y divide-line">
          <Section title={t("common.details")}>
            <Row label={t("common.status")}>
              <StatusBadge status={tr.status} />
            </Row>
            <Row label={t("transfers.sender")}>
              {fullName(tr.sender)} · {phone(tr.sender_msisdn)}
            </Row>
            <Row label={t("transfers.recipient")}>
              {fullName(tr.recipient) || tr.recipient_name || "—"} · {phone(tr.recipient_msisdn)}
            </Row>
            <Row label={t("common.amount")}>{money(n(tr.amount), locale, tr.currency)}</Row>
            <Row label={t("common.fee")}>{money(n(tr.fee), locale, tr.currency)}</Row>
            {tr.note && <Row label={t("transfers.note")}>{tr.note}</Row>}
            <Row label={t("transfers.attempts")}>{tr.disbursement_attempts}</Row>
            {tr.failure_reason && <Row label={t("ops.failure")}>{tr.failure_reason}</Row>}
            <Row label={t("common.created")}>{dateTime(tr.created_at, locale)}</Row>
            {tr.collected_at && <Row label={t("transfers.collectedAt")}>{dateTime(tr.collected_at, locale)}</Row>}
            {tr.completed_at && <Row label={t("common.completed")}>{dateTime(tr.completed_at, locale)}</Row>}
          </Section>
          <Section title={t("transfers.momoOps")}>
            <div className="flex flex-col gap-2">
              {(tr.momo_operations ?? []).map((op) => (
                <MoMoOpCard key={op.id} op={op} />
              ))}
            </div>
          </Section>
          {!!tr.refunds?.length && (
            <Section title={t("transfers.refunds")}>
              {tr.refunds.map((r) => (
                <div key={r.id} className="flex flex-col gap-2 py-1">
                  <Row label={<Mono>{r.reference}</Mono>}>
                    {money(n(r.amount), locale, r.currency)} <StatusBadge status={r.status} />
                  </Row>
                  {(r.momo_operations ?? []).map((op) => (
                    <MoMoOpCard key={op.id} op={op} />
                  ))}
                </div>
              ))}
            </Section>
          )}
        </div>
      )}

      <Modal open={confirm === "retry"} onClose={() => setConfirm(null)} title={t("transfers.retry")}>
        <div className="flex flex-col gap-4">
          <p className="text-[14.5px]">{t("transfers.retryText")}</p>
          <div className="grid grid-cols-2 gap-2.5">
            <Button variant="secondary" onClick={() => setConfirm(null)}>
              {t("common.cancel")}
            </Button>
            <Button loading={busy} onClick={() => run("retry")}>
              {t("common.confirm")}
            </Button>
          </div>
        </div>
      </Modal>
      <Modal open={confirm === "refund"} onClose={() => setConfirm(null)} title={t("transfers.refund")}>
        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            run("refund");
          }}
        >
          <p className="text-[14.5px]">{t("transfers.refundText")}</p>
          <TextInput label={t("common.reason")} value={reason} onChange={(e) => setReason(e.target.value)} required maxLength={255} autoFocus />
          <Button type="submit" loading={busy}>
            {t("common.confirm")}
          </Button>
        </form>
      </Modal>
    </Drawer>
  );
}
