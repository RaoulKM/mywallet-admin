"use client";

import { useEffect, useState } from "react";
import { Loading, LoadError, Mono, SearchInput, Select, Title } from "@/components/common";
import { DataTable, Drawer, FilterBar, Pager, Section, type Column } from "@/components/table";
import { Alert, Button, Modal, Row, StatusBadge, TextInput } from "@/components/ui";
import { useI18n } from "@/i18n/I18nProvider";
import { api } from "@/lib/api";
import { date, dateTime, fullName, money, n, phone, queryParam } from "@/lib/format";
import type { AuditRow, SavingsRow, SavingsTxRow, TransferRow, UserRow } from "@/lib/types";
import { useApi } from "@/lib/useApi";
import { useDebounced, usePaged } from "@/lib/usePaged";

interface UserFile {
  user: UserRow;
  savings: SavingsRow[];
  recent_transfers: TransferRow[];
  recent_savings_transactions: SavingsTxRow[];
  audit: AuditRow[];
}

export default function UsersPage() {
  const { t, locale } = useI18n();
  const [q, setQ] = useState("");
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setQ(queryParam("q"));
  }, []);
  const [status, setStatus] = useState("");
  const dq = useDebounced(q);
  const list = usePaged<UserRow>("/admin/users", { q: dq, status });
  const [openId, setOpenId] = useState<number | null>(null);

  const columns: Column<UserRow>[] = [
    {
      key: "name",
      label: t("users.name"),
      render: (u) => (
        <span className="flex flex-col">
          <span className="font-semibold">{fullName(u)}</span>
          <span className="text-[12.5px] text-muted">{u.email ?? ""}</span>
        </span>
      ),
    },
    { key: "phone", label: t("common.phone"), render: (u) => <span className="whitespace-nowrap">{phone(u.phone)}</span> },
    {
      key: "savings",
      label: t("users.savingsTotal"),
      align: "right",
      render: (u) => <span className="num whitespace-nowrap font-semibold">{money(n(u.savings_total), locale)}</span>,
    },
    { key: "transfers", label: t("users.transfersCount"), align: "right", render: (u) => <span className="num">{u.sent_transfers_count ?? 0}</span> },
    { key: "status", label: t("common.status"), render: (u) => <StatusBadge status={u.status} /> },
    { key: "joined", label: t("users.joined"), render: (u) => <span className="whitespace-nowrap text-muted">{date(u.created_at, locale)}</span> },
  ];

  return (
    <div className="flex flex-col gap-5">
      <Title title={t("users.title")} subtitle={t("users.subtitle")} />
      <FilterBar>
        <SearchInput value={q} onChange={setQ} placeholder={t("users.searchPlaceholder")} />
        <Select
          label={t("common.status")}
          value={status}
          onChange={setStatus}
          options={[
            { value: "", label: t("common.all") },
            { value: "active", label: t("status.active") },
            { value: "suspended", label: t("status.suspended") },
            { value: "closed", label: t("status.closed") },
          ]}
        />
      </FilterBar>
      {list.error && !list.data ? (
        <LoadError error={list.error} onRetry={list.reload} />
      ) : (
        <>
          <DataTable columns={columns} rows={list.rows} rowKey={(u) => u.id} onRowClick={(u) => setOpenId(u.id)} loading={list.loading} />
          <Pager page={list.page} last={list.last} total={list.total} onPage={list.load} />
        </>
      )}
      {openId !== null && <UserDrawer id={openId} onClose={() => setOpenId(null)} onChanged={list.reload} />}
    </div>
  );
}

function UserDrawer({ id, onClose, onChanged }: { id: number; onClose: () => void; onChanged: () => void }) {
  const { t, locale, errorMessage } = useI18n();
  const { data, error, loading, reload } = useApi<UserFile>(`/admin/users/${id}`);
  const [suspendOpen, setSuspendOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: "success" | "error"; text: string } | null>(null);
  const u = data?.user;

  async function act(path: string, body: object, ok: string) {
    setBusy(true);
    setMsg(null);
    try {
      await api.post(path, body);
      setMsg({ kind: "success", text: ok });
      setSuspendOpen(false);
      setReason("");
      reload();
      onChanged();
    } catch (e) {
      setMsg({ kind: "error", text: errorMessage(e) });
    } finally {
      setBusy(false);
    }
  }

  return (
    <Drawer
      open
      onClose={onClose}
      title={u ? fullName(u) : t("users.file")}
      footer={
        u &&
        (u.status === "suspended" ? (
          <Button loading={busy} onClick={() => act(`/admin/users/${id}/reactivate`, {}, t("users.reactivated"))}>
            {t("users.reactivate")}
          </Button>
        ) : (
          <Button variant="danger" onClick={() => setSuspendOpen(true)}>
            {t("users.suspend")}
          </Button>
        ))
      }
    >
      {loading && !data && <Loading />}
      {error && !data ? <LoadError error={error} onRetry={reload} /> : null}
      {msg && <Alert kind={msg.kind}>{msg.text}</Alert>}
      {u && data && (
        <div className="flex flex-col divide-y divide-line">
          <Section title={t("users.identity")}>
            <Row label={t("common.status")}>
              <StatusBadge status={u.status} />
            </Row>
            {u.suspension_reason && <Row label={t("users.suspensionReason")}>{u.suspension_reason}</Row>}
            <Row label={t("common.phone")}>{phone(u.phone)}</Row>
            <Row label="Email">{u.email ?? "—"}</Row>
            <Row label={t("users.birthDate")}>{date(u.birth_date, locale)}</Row>
            <Row label={t("users.idDocument")}>{[u.id_document_type, u.id_document_number].filter(Boolean).join(" · ") || "—"}</Row>
            <Row label={t("users.joined")}>{dateTime(u.created_at, locale)}</Row>
            <Row label={t("users.lastLogin")}>{u.last_login_at ? dateTime(u.last_login_at, locale) : "—"}</Row>
          </Section>
          <Section title={t("users.savings")}>
            {data.savings.length === 0 && <p className="text-[14px] text-muted">{t("common.empty")}</p>}
            {data.savings.map((s) => (
              <Row key={s.id} label={`${s.name} · ${s.type === "bloquee" ? t("savings.bloquee") : t("savings.libre")}`}>
                <span className="num">{money(n(s.balance), locale, s.currency)}</span> {s.status !== "active" && <StatusBadge status={s.status} />}
              </Row>
            ))}
          </Section>
          <Section title={t("users.recentTransfers")}>
            {data.recent_transfers.length === 0 && <p className="text-[14px] text-muted">{t("common.empty")}</p>}
            {data.recent_transfers.map((tr) => (
              <Row
                key={tr.id}
                label={
                  <span className="flex flex-col">
                    <Mono>{tr.reference}</Mono>
                    <span className="text-[12px]">
                      → {phone(tr.recipient_msisdn)} · {dateTime(tr.created_at, locale)}
                    </span>
                  </span>
                }
              >
                <span className="flex flex-col items-end gap-1">
                  <span className="num">{money(n(tr.amount), locale, tr.currency)}</span>
                  <StatusBadge status={tr.status} />
                </span>
              </Row>
            ))}
          </Section>
          <Section title={t("users.recentSavingsTx")}>
            {data.recent_savings_transactions.length === 0 && <p className="text-[14px] text-muted">{t("common.empty")}</p>}
            {data.recent_savings_transactions.map((tx) => (
              <Row
                key={tx.id}
                label={
                  <span className="flex flex-col">
                    <Mono>{tx.reference}</Mono>
                    <span className="text-[12px]">
                      {tx.type === "deposit" ? t("nav.deposits") : t("nav.withdrawals")} · {dateTime(tx.created_at, locale)}
                    </span>
                  </span>
                }
              >
                <span className="flex flex-col items-end gap-1">
                  <span className="num">{money(n(tx.amount), locale, tx.currency)}</span>
                  <StatusBadge status={tx.status} />
                </span>
              </Row>
            ))}
          </Section>
          {data.audit.length > 0 && (
            <Section title={t("users.history")}>
              {data.audit.map((a) => (
                <Row key={a.id} label={`${a.admin?.name ?? "—"} · ${dateTime(a.created_at, locale)}`}>
                  <Mono>{a.action}</Mono>
                </Row>
              ))}
            </Section>
          )}
        </div>
      )}

      <Modal open={suspendOpen} onClose={() => setSuspendOpen(false)} title={t("users.suspendTitle")}>
        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            act(`/admin/users/${id}/suspend`, { reason }, t("users.suspended"));
          }}
        >
          <p className="text-[14px] text-muted">{t("users.suspendText")}</p>
          <TextInput label={t("common.reason")} value={reason} onChange={(e) => setReason(e.target.value)} required maxLength={255} autoFocus />
          <Button type="submit" variant="danger" loading={busy}>
            {t("users.suspend")}
          </Button>
        </form>
      </Modal>
    </Drawer>
  );
}
