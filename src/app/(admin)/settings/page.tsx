"use client";

import { useEffect, useState } from "react";
import { LoadError, Loading, Title } from "@/components/common";
import { IconCopy } from "@/components/icons";
import { DataTable, type Column } from "@/components/table";
import { Alert, Button, Card, Field, inputClass, Modal, StatusBadge, TextInput } from "@/components/ui";
import { useI18n } from "@/i18n/I18nProvider";
import { api, ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { dateTime } from "@/lib/format";
import type { Admin } from "@/lib/types";
import { useApi } from "@/lib/useApi";

interface SettingsAnswer {
  settings: Record<string, number | string>;
  currency: string;
  momo_environment: string;
}

const GROUPS: { title: string; keys: string[] }[] = [
  { title: "settings.limits", keys: ["limits.deposit_min", "limits.transfer_min", "limits.transfer_max", "limits.transfer_daily", "limits.withdrawal_max"] },
  { title: "settings.fees", keys: ["fees.transfer_percent", "fees.transfer_fixed"] },
  { title: "settings.momoRules", keys: ["momo.max_disbursement_attempts", "momo.poll_timeout_minutes", "momo.max_refund_attempts"] },
];

/** {"limits.deposit_min": 100} → {limits: {deposit_min: 100}} (the API validates nested keys). */
function nest(flat: Record<string, number>) {
  const out: Record<string, Record<string, number>> = {};
  for (const [k, v] of Object.entries(flat)) {
    const [group, key] = k.split(".");
    (out[group] ??= {})[key] = v;
  }
  return out;
}

export default function SettingsPage() {
  const { t, errorMessage } = useI18n();
  const { isSuper } = useAuth();
  const { data, error, loading, reload, setData } = useApi<SettingsAnswer>("/admin/settings");
  const [values, setValues] = useState<Record<string, string>>({});
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: "success" | "error"; text: string } | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (data) setValues(Object.fromEntries(Object.entries(data.settings).map(([k, v]) => [k, String(v)])));
  }, [data]);

  const changed = data ? Object.keys(values).filter((k) => String(data.settings[k]) !== values[k]) : [];

  async function save() {
    setBusy(true);
    setMsg(null);
    try {
      const flat = Object.fromEntries(changed.map((k) => [k, Number(values[k])]));
      const res = await api.put<SettingsAnswer>("/admin/settings", nest(flat));
      setData(res);
      setFieldErrors({});
      setMsg({ kind: "success", text: t("settings.saved") });
    } catch (e) {
      if (e instanceof ApiError) setFieldErrors(e.fields);
      setMsg({ kind: "error", text: errorMessage(e) });
    } finally {
      setBusy(false);
      setConfirm(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <Title title={t("settings.title")} subtitle={t("settings.subtitle")} />
      {loading && !data ? (
        <Loading />
      ) : error && !data ? (
        <LoadError error={error} onRetry={reload} />
      ) : data ? (
        <>
          <p className="text-[13.5px] text-muted">{t("settings.environment", { env: data.momo_environment, currency: data.currency })}</p>
          {!isSuper && <Alert kind="info">{t("settings.superOnly")}</Alert>}
          {msg && <Alert kind={msg.kind}>{msg.text}</Alert>}
          <div className="grid gap-4 lg:grid-cols-3">
            {GROUPS.map((g) => (
              <Card key={g.title} className="flex flex-col gap-4 p-5">
                <h2 className="text-[16px] font-bold">{t(g.title)}</h2>
                {g.keys.map((k) => (
                  <TextInput
                    key={k}
                    label={t(`settings.keys.${k}`)}
                    type="number"
                    min={0}
                    step="any"
                    value={values[k] ?? ""}
                    disabled={!isSuper}
                    onChange={(e) => setValues((v) => ({ ...v, [k]: e.target.value }))}
                    error={fieldErrors[k]?.[0]}
                    className="h-11 text-[15px] disabled:opacity-70"
                  />
                ))}
              </Card>
            ))}
          </div>
          {isSuper && (
            <div className="flex justify-end">
              <Button disabled={!changed.length} onClick={() => setConfirm(true)}>
                {t("common.save")}
              </Button>
            </div>
          )}
          <Modal open={confirm} onClose={() => setConfirm(false)} title={t("settings.confirmTitle")}>
            <div className="flex flex-col gap-4">
              <p className="text-[14.5px] text-muted">{t("settings.confirmText")}</p>
              <ul className="flex flex-col gap-1.5 text-[14px]">
                {changed.map((k) => (
                  <li key={k} className="flex justify-between gap-3">
                    <span>{t(`settings.keys.${k}`)}</span>
                    <span className="num font-semibold">
                      {String(data.settings[k])} → {values[k]}
                    </span>
                  </li>
                ))}
              </ul>
              <div className="grid grid-cols-2 gap-2.5">
                <Button variant="secondary" onClick={() => setConfirm(false)}>
                  {t("common.cancel")}
                </Button>
                <Button loading={busy} onClick={save}>
                  {t("common.confirm")}
                </Button>
              </div>
            </div>
          </Modal>
        </>
      ) : null}

      <Admins />
    </div>
  );
}

function Admins() {
  const { t, locale, errorMessage } = useI18n();
  const { admin: me, isSuper } = useAuth();
  const { data, reload } = useApi<Admin[]>("/admin/admins");
  const [inviteOpen, setInviteOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [role, setRole] = useState<Admin["role"]>("admin");
  const [link, setLink] = useState("");
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [toDisable, setToDisable] = useState<Admin | null>(null);

  async function invite(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await api.post<{ invitation_token: string }>("/admin/admins/invite", { email, name: name || null, role });
      setLink(`${window.location.origin}/invitation?token=${res.invitation_token}`);
      reload();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function disable() {
    if (!toDisable) return;
    setBusy(true);
    setError("");
    try {
      await api.post(`/admin/admins/${toDisable.id}/disable`);
      setToDisable(null);
      reload();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  function closeInvite() {
    setInviteOpen(false);
    setLink("");
    setEmail("");
    setName("");
    setError("");
    setCopied(false);
  }

  const columns: Column<Admin>[] = [
    {
      key: "name",
      label: t("auth.name"),
      render: (a) => (
        <span className="flex flex-col">
          <span className="font-semibold">{a.name}</span>
          <span className="text-[12.5px] text-muted">{a.email}</span>
        </span>
      ),
    },
    { key: "role", label: t("settings.role"), render: (a) => t(`roles.${a.role}`) },
    { key: "status", label: t("common.status"), render: (a) => <StatusBadge status={a.status ?? "active"} /> },
    { key: "2fa", label: t("settings.twoFactor"), render: (a) => (a.two_factor_confirmed_at ? t("common.yes") : t("common.no")) },
    {
      key: "last",
      label: t("settings.lastLogin"),
      render: (a) => <span className="whitespace-nowrap text-muted">{a.last_login_at ? dateTime(a.last_login_at, locale) : "—"}</span>,
    },
    {
      key: "actions",
      label: t("common.actions"),
      render: (a) =>
        isSuper && a.id !== me?.id && a.status !== "disabled" ? (
          <button onClick={() => setToDisable(a)} className="text-[13px] font-bold text-danger hover:underline">
            {t("settings.disable")}
          </button>
        ) : null,
    },
  ];

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-[20px] font-extrabold">{t("settings.admins")}</h2>
        {isSuper && (
          <Button className="h-11 rounded-xl" onClick={() => setInviteOpen(true)}>
            {t("settings.invite")}
          </Button>
        )}
      </div>
      {error && !inviteOpen && <Alert>{error}</Alert>}
      <DataTable columns={columns} rows={data ?? []} rowKey={(a) => a.id} loading={!data} />

      <Modal open={inviteOpen} onClose={closeInvite} title={t("settings.invite")}>
        {link ? (
          <div className="flex flex-col gap-4">
            <Alert kind="success">{t("settings.invited")}</Alert>
            <code className="rounded-xl bg-field p-3 font-mono text-[12.5px] break-all">{link}</code>
            <Button
              variant="secondary"
              onClick={() => {
                navigator.clipboard.writeText(link);
                setCopied(true);
              }}
            >
              <IconCopy size={17} />
              {copied ? t("settings.copied") : t("settings.copy")}
            </Button>
            <Button onClick={closeInvite}>{t("common.close")}</Button>
          </div>
        ) : (
          <form onSubmit={invite} className="flex flex-col gap-4">
            <p className="text-[14px] text-muted">{t("settings.inviteText")}</p>
            <TextInput label={t("auth.email")} type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoFocus />
            <TextInput label={`${t("auth.name")} (${t("common.optional")})`} value={name} onChange={(e) => setName(e.target.value)} />
            <Field label={t("settings.role")} htmlFor="role">
              <select id="role" value={role} onChange={(e) => setRole(e.target.value as Admin["role"])} className={inputClass}>
                <option value="admin">{t("roles.admin")}</option>
                <option value="support">{t("roles.support")}</option>
                <option value="super_admin">{t("roles.super_admin")}</option>
              </select>
            </Field>
            {error && <Alert>{error}</Alert>}
            <Button type="submit" loading={busy}>
              {t("settings.invite")}
            </Button>
          </form>
        )}
      </Modal>

      <Modal open={!!toDisable} onClose={() => setToDisable(null)} title={t("settings.disable")}>
        <div className="flex flex-col gap-4">
          <p className="text-[14.5px]">{t("settings.disableConfirm", { name: toDisable?.name ?? "" })}</p>
          <div className="grid grid-cols-2 gap-2.5">
            <Button variant="secondary" onClick={() => setToDisable(null)}>
              {t("common.cancel")}
            </Button>
            <Button variant="danger" loading={busy} onClick={disable}>
              {t("settings.disable")}
            </Button>
          </div>
        </div>
      </Modal>
    </section>
  );
}
