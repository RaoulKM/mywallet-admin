"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { LoadError, Loading, Title } from "@/components/common";
import { IconChart, IconCheck, IconCopy, IconDevice, IconFile, IconGlobe, IconLock, IconRepeat, IconSafe, IconSettings, IconShield, IconUser } from "@/components/icons";
import { DataTable, type Column } from "@/components/table";
import { Dropdown } from "@/components/Dropdown";
import { Alert, Button, Card, cx, Field, Modal, StatusBadge, TextInput } from "@/components/ui";
import { useI18n } from "@/i18n/I18nProvider";
import { api, ApiError, deviceStore } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { amountOnly, dateTime } from "@/lib/format";
import type { Admin, AuditRow } from "@/lib/types";
import { useApi } from "@/lib/useApi";

interface SettingsAnswer {
  settings: Record<string, number | string>;
  currency: string;
}

type Unit = "currency" | "percent" | "minutes" | "attempts";
interface FieldMeta {
  key: string;
  unit: Unit;
  min: number;
  max?: number;
  step?: number;
}

const SECTIONS = ["general", "limits", "fees", "momo", "security", "team", "legal"] as const;
type Section = (typeof SECTIONS)[number];

const SECTION_ICON: Record<Section, (p: { size?: number }) => ReactNode> = {
  general: IconSettings,
  limits: IconSafe,
  fees: IconChart,
  momo: IconRepeat,
  security: IconShield,
  team: IconUser,
  legal: IconFile,
};

const FIELDS: Record<"limits" | "fees" | "momo", FieldMeta[]> = {
  limits: [
    { key: "limits.deposit_min", unit: "currency", min: 1 },
    { key: "limits.withdrawal_max", unit: "currency", min: 1 },
    { key: "limits.transfer_min", unit: "currency", min: 1 },
    { key: "limits.transfer_max", unit: "currency", min: 1 },
    { key: "limits.transfer_daily", unit: "currency", min: 1 },
  ],
  fees: [
    { key: "fees.transfer_percent", unit: "percent", min: 0, max: 20, step: 0.01 },
    { key: "fees.transfer_fixed", unit: "currency", min: 0 },
  ],
  momo: [
    { key: "momo.poll_timeout_minutes", unit: "minutes", min: 2, max: 60, step: 1 },
    { key: "momo.max_disbursement_attempts", unit: "attempts", min: 1, max: 10, step: 1 },
    { key: "momo.max_refund_attempts", unit: "attempts", min: 1, max: 10, step: 1 },
  ],
};
const ALL_FIELDS = [...FIELDS.limits, ...FIELDS.fees, ...FIELDS.momo];

/** Public site where the legal documents are published. */
const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://mywallet-frontend-inky.vercel.app").replace(/\/$/, "");
const LEGAL_DOCS = ["cgu", "epargne", "transferts", "tarifs", "confidentialite", "cookies", "lbc-ft", "reclamations", "securite", "mentions-legales", "charte-administrateurs"];

/** {"limits.deposit_min": 100} → {limits: {deposit_min: 100}} (the API validates nested keys). */
function nest(flat: Record<string, number>) {
  const out: Record<string, Record<string, number>> = {};
  for (const [k, v] of Object.entries(flat)) {
    const [group, key] = k.split(".");
    (out[group] ??= {})[key] = v;
  }
  return out;
}

function sectionFromHash(): Section {
  if (typeof window === "undefined") return "general";
  const h = window.location.hash.replace("#", "") as Section;
  return SECTIONS.includes(h) ? h : "general";
}

export default function SettingsPage() {
  const { t, errorMessage } = useI18n();
  const { isSuper } = useAuth();
  const { data, error, loading, reload, setData } = useApi<SettingsAnswer>("/admin/settings");
  const [section, setSection] = useState<Section>("general");
  const [values, setValues] = useState<Record<string, string>>({});
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: "success" | "error"; text: string } | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [historyKey, setHistoryKey] = useState(0);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSection(sectionFromHash());
    const onHash = () => setSection(sectionFromHash());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (data) setValues(Object.fromEntries(Object.entries(data.settings).map(([k, v]) => [k, String(v)])));
  }, [data]);

  const changed = data ? ALL_FIELDS.map((f) => f.key).filter((k) => values[k] !== undefined && String(data.settings[k]) !== values[k]) : [];

  /** Checks done before sending, so the admin sees the problem next to the field. */
  const localErrors = useMemo(() => {
    const e: Record<string, string> = {};
    for (const f of ALL_FIELDS) {
      const raw = values[f.key];
      if (raw === undefined) continue;
      const v = Number(raw);
      if (raw.trim() === "" || Number.isNaN(v)) e[f.key] = t("settings.err.number");
      else if (v < f.min || (f.max !== undefined && v > f.max)) e[f.key] = f.max !== undefined ? t("settings.err.between", { min: f.min, max: f.max }) : t("settings.err.min", { min: f.min });
      else if (f.step === 1 && !Number.isInteger(v)) e[f.key] = t("settings.err.integer");
    }
    const num = (k: string) => Number(values[k]);
    if (!e["limits.transfer_max"] && num("limits.transfer_max") < num("limits.transfer_min")) e["limits.transfer_max"] = t("settings.err.maxBelowMin");
    if (!e["limits.transfer_daily"] && num("limits.transfer_daily") < num("limits.transfer_max")) e["limits.transfer_daily"] = t("settings.err.dailyBelowMax");
    return e;
  }, [values, t]);
  const blocking = changed.some((k) => localErrors[k]) || Object.keys(localErrors).some((k) => k.startsWith("limits.") && changed.some((c) => c.startsWith("limits.")));

  function go(s: Section) {
    setSection(s);
    history.replaceState(null, "", `#${s}`);
  }

  function reset() {
    if (data) setValues(Object.fromEntries(Object.entries(data.settings).map(([k, v]) => [k, String(v)])));
    setFieldErrors({});
  }

  async function save() {
    setBusy(true);
    setMsg(null);
    try {
      const flat = Object.fromEntries(changed.map((k) => [k, Number(values[k])]));
      const res = await api.put<SettingsAnswer>("/admin/settings", nest(flat));
      setData({ ...data!, ...res });
      setFieldErrors({});
      setMsg({ kind: "success", text: t("settings.saved") });
      setHistoryKey((k) => k + 1);
    } catch (e) {
      if (e instanceof ApiError) setFieldErrors(e.fields);
      setMsg({ kind: "error", text: errorMessage(e) });
    } finally {
      setBusy(false);
      setConfirm(false);
    }
  }

  const unitLabel = (u: Unit) => (u === "currency" ? (data?.currency ?? "XAF") : t(`settings.units.${u}`));
  const changedIn = (s: Section) => (s === "limits" || s === "fees" || s === "momo" ? FIELDS[s].filter((f) => changed.includes(f.key)).length : 0);

  function fieldsCard(group: "limits" | "fees" | "momo") {
    return (
      <Card className="divide-y divide-line">
        {FIELDS[group].map((f) => (
          <SettingRow
            key={f.key}
            meta={f}
            label={t(`settings.keys.${f.key}`)}
            hint={t(`settings.hints.${f.key}`)}
            unit={unitLabel(f.unit)}
            value={values[f.key] ?? ""}
            initial={data ? String(data.settings[f.key] ?? "") : ""}
            disabled={!isSuper}
            error={(changed.includes(f.key) || f.key.startsWith("limits.") ? localErrors[f.key] : undefined) ?? fieldErrors[f.key]?.[0]}
            onChange={(v) => setValues((s) => ({ ...s, [f.key]: v }))}
          />
        ))}
      </Card>
    );
  }

  return (
    <div className="flex flex-col gap-6 pb-24">
      <Title title={t("settings.title")} subtitle={t("settings.subtitle")} />

      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[232px_minmax(0,1fr)]">
        {/* Section navigation */}
        <nav aria-label={t("settings.title")} className="min-w-0 lg:sticky lg:top-6 lg:self-start">
          <ul className="flex gap-1.5 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible lg:pb-0">
            {SECTIONS.map((s) => {
              const Icon = SECTION_ICON[s];
              const n = changedIn(s);
              return (
                <li key={s} className="shrink-0">
                  <button
                    onClick={() => go(s)}
                    aria-current={section === s ? "page" : undefined}
                    className={cx(
                      "flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-[14.5px] font-semibold transition-colors",
                      section === s ? "bg-forest text-white" : "text-ink hover:bg-brand-soft",
                    )}
                  >
                    <Icon size={18} />
                    <span className="whitespace-nowrap">{t(`settings.nav.${s}`)}</span>
                    {n > 0 && <span className="ml-auto rounded-full bg-gold px-2 text-[11.5px] font-bold text-forest">{n}</span>}
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="flex min-w-0 flex-col gap-5">
          <SectionHead title={t(`settings.nav.${section}`)} text={t(`settings.intro.${section}`)} />
          {msg && <Alert kind={msg.kind}>{msg.text}</Alert>}

          {["limits", "fees", "momo", "general"].includes(section) && loading && !data ? (
            <Loading variant="form" />
          ) : ["limits", "fees", "momo", "general"].includes(section) && error && !data ? (
            <LoadError error={error} onRetry={reload} />
          ) : null}

          {section === "general" && data && <General currency={data.currency} />}

          {(section === "limits" || section === "fees" || section === "momo") && data && (
            <>
              {!isSuper && <Alert kind="info">{t("settings.superOnly")}</Alert>}
              {fieldsCard(section)}
              {section === "fees" && <FeePreview percent={Number(values["fees.transfer_percent"])} fixed={Number(values["fees.transfer_fixed"])} currency={data.currency} />}
              {section === "momo" && <Alert kind="warning">{t("settings.momoWarning")}</Alert>}
              <History key={historyKey} />
            </>
          )}

          {section === "security" && (
            <>
              <SecurityOverview />
              <MyPassword />
            </>
          )}
          {section === "team" && <Admins />}
          {section === "legal" && <Legal />}
        </div>
      </div>

      {/* Save bar: visible as soon as something changed, whatever the section. */}
      {isSuper && changed.length > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 backdrop-blur lg:left-[240px] xl:left-[256px]">
          <div className="mx-auto flex max-w-[1180px] flex-wrap items-center justify-between gap-3 px-5 py-3.5">
            <span className="flex items-center gap-2 text-[14px] font-semibold">
              <span className="h-2.5 w-2.5 rounded-full bg-gold" />
              {t("settings.unsaved", { n: changed.length })}
            </span>
            <div className="flex gap-2.5">
              <Button variant="secondary" className="h-11 rounded-xl" onClick={reset}>
                {t("settings.discard")}
              </Button>
              <Button className="h-11 rounded-xl" disabled={blocking} onClick={() => setConfirm(true)}>
                {t("settings.review")}
              </Button>
            </div>
          </div>
        </div>
      )}

      <Modal open={confirm} onClose={() => setConfirm(false)} title={t("settings.confirmTitle")}>
        <div className="flex flex-col gap-4">
          <p className="text-[14.5px] text-muted">{t("settings.confirmText")}</p>
          <ul className="flex flex-col divide-y divide-line rounded-2xl border border-line text-[14px]">
            {changed.map((k) => {
              const f = ALL_FIELDS.find((x) => x.key === k)!;
              return (
                <li key={k} className="flex items-center justify-between gap-3 px-4 py-3">
                  <span>{t(`settings.keys.${k}`)}</span>
                  <span className="num whitespace-nowrap font-semibold">
                    <span className="text-muted line-through">{String(data?.settings[k])}</span> → {values[k]} <span className="text-[12px] text-muted">{unitLabel(f.unit)}</span>
                  </span>
                </li>
              );
            })}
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
    </div>
  );
}

function SectionHead({ title, text }: { title: string; text: string }) {
  return (
    <div className="flex flex-col gap-1 border-b border-line pb-4">
      <h2 className="text-[22px] font-bold">{title}</h2>
      <p className="max-w-2xl text-[14px] text-muted">{text}</p>
    </div>
  );
}

function SettingRow({
  meta,
  label,
  hint,
  unit,
  value,
  initial,
  disabled,
  error,
  onChange,
}: {
  meta: FieldMeta;
  label: string;
  hint: string;
  unit: string;
  value: string;
  initial: string;
  disabled: boolean;
  error?: string;
  onChange: (v: string) => void;
}) {
  const { t } = useI18n();
  const id = `f-${meta.key}`;
  const dirty = value !== initial;
  return (
    <div className="grid gap-3 px-5 py-4.5 sm:grid-cols-[minmax(0,1fr)_240px] sm:items-start sm:gap-6">
      <div className="flex flex-col gap-1">
        <label htmlFor={id} className="flex items-center gap-2 text-[15px] font-semibold">
          {label}
          {dirty && <span className="rounded-full bg-gold-soft px-2 py-0.5 text-[11px] font-bold text-gold-ink">{t("settings.modified")}</span>}
        </label>
        <p className="text-[13px] leading-relaxed text-muted">{hint}</p>
      </div>
      <div className="flex flex-col gap-1.5">
        <div className={cx("flex h-11 items-center overflow-hidden rounded-xl border-[1.5px] bg-field focus-within:border-brand focus-within:bg-surface", error ? "border-danger" : "border-line", disabled && "opacity-70")}>
          <input
            id={id}
            type="number"
            inputMode="decimal"
            min={meta.min}
            max={meta.max}
            step={meta.step ?? "any"}
            value={value}
            disabled={disabled}
            onChange={(e) => onChange(e.target.value)}
            aria-invalid={!!error}
            className="num h-full min-w-0 flex-1 bg-transparent px-3.5 text-right text-[15px] font-semibold focus:outline-none"
          />
          <span className="flex h-full items-center border-l border-line bg-surface px-3 text-[12.5px] font-bold text-muted">{unit}</span>
        </div>
        {error ? <span className="text-[12.5px] font-medium text-danger">{error}</span> : dirty ? <span className="text-[12.5px] text-muted">{t("settings.was", { v: initial })}</span> : null}
      </div>
    </div>
  );
}

function General({ currency }: { currency: string }) {
  const { t } = useI18n();
  const { admin } = useAuth();
  const rows: [ReactNode, string, ReactNode][] = [
    [<IconGlobe key="i" size={18} />, t("settings.general.currency"), <span key="v" className="num">{currency} · {t("settings.general.currencyName")}</span>],
    [<IconSettings key="i" size={18} />, t("settings.general.timezone"), "Africa/Douala (UTC+01:00)"],
    [<IconGlobe key="i" size={18} />, t("settings.general.languages"), t("settings.general.languagesValue")],
    [<IconUser key="i" size={18} />, t("settings.general.myRole"), admin ? t(`roles.${admin.role}`) : "—"],
  ];
  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
      <Card className="divide-y divide-line">
        {rows.map(([icon, label, value]) => (
          <div key={label} className="flex items-center gap-3.5 px-5 py-4">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand">{icon}</span>
            <span className="flex-1 text-[14.5px] text-muted">{label}</span>
            <span className="text-right text-[14.5px] font-semibold">{value}</span>
          </div>
        ))}
      </Card>
      <div className="wm-dark flex flex-col gap-3 rounded-[20px] p-5 text-white">
        <span className="text-[12px] font-bold tracking-[0.14em] text-gold uppercase">{t("settings.general.auditTitle")}</span>
        <p className="text-[14px] leading-relaxed text-white/80">{t("settings.general.auditText")}</p>
        <a href="/audit" className="mt-auto text-[14px] font-bold text-gold hover:underline">
          {t("settings.general.auditLink")} →
        </a>
      </div>
    </div>
  );
}

function FeePreview({ percent, fixed, currency }: { percent: number; fixed: number; currency: string }) {
  const { t, locale } = useI18n();
  const ok = Number.isFinite(percent) && Number.isFinite(fixed);
  const samples = [1000, 10000, 50000, 250000];
  return (
    <Card className="overflow-hidden">
      <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3.5">
        <h3 className="text-[15px] font-bold">{t("settings.preview.title")}</h3>
        <span className="text-[12.5px] text-muted">{t("settings.preview.formula")}</span>
      </div>
      <table className="w-full text-[14px]">
        <thead>
          <tr className="text-left text-[12px] tracking-wide text-muted uppercase">
            <th className="px-5 py-2.5 font-semibold">{t("settings.preview.amount")}</th>
            <th className="px-5 py-2.5 text-right font-semibold">{t("settings.preview.fee")}</th>
            <th className="px-5 py-2.5 text-right font-semibold">{t("settings.preview.total")}</th>
          </tr>
        </thead>
        <tbody>
          {samples.map((a) => {
            const fee = ok ? Math.round((a * percent) / 100 + fixed) : 0;
            return (
              <tr key={a} className="border-t border-line">
                <td className="num px-5 py-2.5 font-semibold">{amountOnly(a, locale)} {currency}</td>
                <td className="num px-5 py-2.5 text-right">{ok ? `${amountOnly(fee, locale)} ${currency}` : "—"}</td>
                <td className="num px-5 py-2.5 text-right font-semibold">{ok ? `${amountOnly(a + fee, locale)} ${currency}` : "—"}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="border-t border-line bg-field px-5 py-3 text-[12.5px] text-muted">{t("settings.preview.note")}</p>
    </Card>
  );
}

/** Last settings changes, from the audit trail. */
function History() {
  const { t, locale } = useI18n();
  const fmt = (v: unknown) => (v === undefined || v === null ? "—" : Number.isFinite(Number(v)) ? new Intl.NumberFormat(locale === "fr" ? "fr-FR" : "en-GB", { maximumFractionDigits: 2 }).format(Number(v)) : String(v));
  const { data } = useApi<{ data: AuditRow[] }>("/admin/audit?action=settings.update&per_page=5");
  const rows = data?.data ?? [];
  return (
    <section className="flex flex-col gap-3">
      <h3 className="text-[15px] font-bold">{t("settings.history.title")}</h3>
      <Card className="divide-y divide-line">
        {!data ? (
          <p className="px-5 py-4 text-[13.5px] text-muted">…</p>
        ) : rows.length === 0 ? (
          <p className="px-5 py-4 text-[13.5px] text-muted">{t("settings.history.empty")}</p>
        ) : (
          rows.map((r) => {
            const d = (r.data ?? {}) as { before?: Record<string, unknown>; after?: Record<string, unknown> };
            const keys = Object.keys(d.after ?? {}).filter((k) => String(d.before?.[k]) !== String(d.after?.[k]));
            return (
              <div key={r.id} className="flex flex-col gap-1.5 px-5 py-3.5 sm:flex-row sm:items-start sm:gap-5">
                <span className="w-44 shrink-0 text-[13px] text-muted">
                  {dateTime(r.created_at, locale)}
                  <br />
                  <span className="font-semibold text-ink">{r.admin?.name ?? "—"}</span>
                </span>
                <ul className="flex flex-1 flex-col gap-1 text-[13.5px]">
                  {keys.map((k) => (
                    <li key={k} className="flex flex-wrap justify-between gap-2">
                      <span>{t(`settings.keys.${k}`)}</span>
                      <span className="num font-semibold">
                        <span className="text-muted">{fmt(d.before?.[k])}</span> → {fmt(d.after?.[k])}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })
        )}
      </Card>
    </section>
  );
}

function SecurityOverview() {
  const { t } = useI18n();
  const [trusted, setTrusted] = useState(false);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setTrusted(!!deviceStore.get());
  }, []);
  const items: [ReactNode, string, string, ReactNode?, boolean?][] = [
    [<IconLock key="i" size={18} />, t("settings.security.codeTitle"), t("settings.security.codeText")],
    [
      <IconDevice key="i" size={18} />,
      t("settings.security.deviceTitle"),
      trusted ? t("settings.security.deviceTrusted") : t("settings.security.deviceNotTrusted"),
      trusted ? (
        <Button
          key="b"
          variant="secondary"
          className="h-10 rounded-xl px-4 text-[13.5px]"
          onClick={() => {
            deviceStore.clear();
            setTrusted(false);
          }}
        >
          {t("settings.security.forget")}
        </Button>
      ) : undefined,
      trusted,
    ],
    [<IconShield key="i" size={18} />, t("settings.security.sessionTitle"), t("settings.security.sessionText")],
  ];
  return (
    <Card className="divide-y divide-line">
      {items.map(([icon, title, text, action, ok = true]) => (
        <div key={title} className="flex flex-wrap items-center gap-4 px-5 py-4">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand">{icon}</span>
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="flex items-center gap-2 text-[15px] font-semibold">
              {title}
              {ok && <IconCheck size={15} className="text-brand" />}
            </span>
            <span className="text-[13px] text-muted">{text}</span>
          </span>
          {action}
        </div>
      ))}
    </Card>
  );
}

function Legal() {
  const { t } = useI18n();
  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-3 md:grid-cols-2">
        {LEGAL_DOCS.map((slug) => (
          <a
            key={slug}
            href={`${SITE_URL}/legal/${slug}`}
            target="_blank"
            rel="noreferrer"
            className="group flex items-start gap-3.5 rounded-[18px] border border-line bg-surface p-4 transition-colors hover:border-brand/50"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand">
              <IconFile size={18} />
            </span>
            <span className="flex min-w-0 flex-col">
              <span className="text-[14.5px] font-semibold group-hover:text-brand">{t(`settings.legal.docs.${slug}`)}</span>
              <span className="text-[12.5px] text-muted">{t(`settings.legal.audience.${slug === "charte-administrateurs" ? "admins" : "public"}`)}</span>
            </span>
          </a>
        ))}
      </div>
      <Alert kind="warning">{t("settings.legal.placeholders")}</Alert>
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

  const [resetSent, setResetSent] = useState<number | null>(null);
  async function sendReset(a: Admin) {
    setError("");
    try {
      await api.post(`/admin/admins/${a.id}/send-password-reset`);
      setResetSent(a.id);
    } catch (err) {
      setError(errorMessage(err));
    }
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
          <span className="flex flex-wrap gap-3">
            {a.status === "active" && (
              <button onClick={() => sendReset(a)} className="text-[13px] font-bold text-brand hover:underline">
                {resetSent === a.id ? t("settings.resetSent") : t("settings.sendReset")}
              </button>
            )}
            <button onClick={() => setToDisable(a)} className="text-[13px] font-bold text-danger hover:underline">
              {t("settings.disable")}
            </button>
          </span>
        ) : null,
    },
  ];

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-[16px] font-bold">{t("settings.admins")}</h3>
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
              <Dropdown
                id="role"
                label={t("settings.role")}
                value={role}
                onChange={(v) => setRole(v as Admin["role"])}
                options={[
                  { value: "admin", label: t("roles.admin") },
                  { value: "support", label: t("roles.support") },
                  { value: "super_admin", label: t("roles.super_admin") },
                ]}
              />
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

/** Change my own password (other devices are signed out). */
function MyPassword() {
  const { t, errorMessage } = useI18n();
  const [current, setCurrent] = useState("");
  const [pwd, setPwd] = useState("");
  const [confirm, setConfirm] = useState("");
  const [fields, setFields] = useState<Record<string, string[]>>({});
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setFields({});
    setDone(false);
    if (pwd !== confirm) return setError(t("auth.passwordMismatch"));
    setBusy(true);
    try {
      await api.put("/admin/auth/password", { current_password: current, password: pwd, password_confirmation: confirm });
      setDone(true);
      setCurrent("");
      setPwd("");
      setConfirm("");
    } catch (err) {
      if (err instanceof ApiError) setFields(err.fields);
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="flex flex-col gap-3">
      <h3 className="text-[16px] font-bold">{t("settings.myPassword")}</h3>
      <Card className="max-w-xl p-6">
        <form onSubmit={submit} className="flex flex-col gap-4">
          <TextInput label={t("settings.currentPassword")} type="password" autoComplete="current-password" value={current} onChange={(e) => setCurrent(e.target.value)} required />
          <TextInput
            label={t("auth.newPassword")}
            type="password"
            autoComplete="new-password"
            minLength={10}
            value={pwd}
            onChange={(e) => setPwd(e.target.value)}
            error={fields.password?.[0]}
            required
          />
          <TextInput label={t("auth.passwordConfirm")} type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} required />
          {error && <Alert>{error}</Alert>}
          {done && <Alert kind="success">{t("settings.passwordChanged")}</Alert>}
          <Button type="submit" loading={busy} className="self-start">
            {t("settings.changePassword")}
          </Button>
        </form>
      </Card>
    </section>
  );
}
