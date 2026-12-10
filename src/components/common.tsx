"use client";

import type { ReactNode } from "react";
import { useI18n } from "@/i18n/I18nProvider";
import { Alert, Button, cx, Spinner } from "./ui";

export function Title({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="flex flex-col gap-1">
        <h1 className="text-[26px] font-extrabold tracking-tight">{title}</h1>
        {subtitle && <p className="text-[14.5px] text-muted">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function Kpi({
  label,
  value,
  unit,
  hint,
  tone = "default",
  icon,
  title,
}: {
  label: string;
  value: string;
  unit?: string;
  hint?: string;
  tone?: "default" | "dark" | "danger";
  icon?: ReactNode;
  title?: string;
}) {
  const dark = tone === "dark";
  return (
    <div className={cx("flex min-w-0 flex-col gap-1.5 rounded-[20px] p-5", dark ? "wm-dark text-white" : "border border-line bg-white")} title={title}>
      <div className="flex items-start justify-between gap-2">
        <span className={cx("text-[13px] font-semibold", dark ? "text-mist" : "text-muted")}>{label}</span>
        {icon && (
          <span
            className={cx(
              "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl",
              dark ? "bg-white/10 text-gold" : tone === "danger" ? "bg-danger-soft text-danger" : "bg-brand-soft text-brand",
            )}
          >
            {icon}
          </span>
        )}
      </div>
      <span className="num flex items-baseline gap-1.5 text-[26px] font-extrabold whitespace-nowrap">
        {value}
        {unit && <span className={cx("text-[13px] font-bold", dark ? "text-gold" : "text-gold-ink")}>{unit}</span>}
      </span>
      {hint && <span className={cx("text-[12.5px]", dark ? "text-mist" : tone === "danger" ? "text-danger" : "text-muted")}>{hint}</span>}
    </div>
  );
}

export function Loading() {
  const { t } = useI18n();
  return (
    <div className="flex items-center justify-center gap-3 py-16 text-muted" role="status">
      <Spinner className="h-6 w-6 text-brand" />
      {t("common.loading")}
    </div>
  );
}

export function LoadError({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  const { t, errorMessage } = useI18n();
  return (
    <div className="flex flex-col items-start gap-3 py-6">
      <Alert>{errorMessage(error)}</Alert>
      <Button variant="secondary" onClick={onRetry}>
        {t("common.retry")}
      </Button>
    </div>
  );
}

export function Mono({ children }: { children: ReactNode }) {
  return <span className="text-[13px] font-bold whitespace-nowrap text-brand">{children}</span>;
}

export function SearchInput({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) {
  const { t } = useI18n();
  return (
    <input
      type="search"
      aria-label={t("common.search")}
      placeholder={placeholder}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="h-11 w-full rounded-xl border-[1.5px] border-line bg-field px-3.5 text-[14px] focus:border-brand focus:bg-white focus:outline-none"
    />
  );
}

export function Select({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
}) {
  return (
    <label className="flex min-w-[170px] flex-1 flex-col gap-1 sm:flex-none">
      <span className="text-[12px] font-semibold text-muted">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-11 rounded-xl border-[1.5px] border-line bg-field px-3 text-[14px] focus:border-brand focus:bg-white focus:outline-none"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export function DateField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="flex min-w-[150px] flex-1 flex-col gap-1 sm:flex-none">
      <span className="text-[12px] font-semibold text-muted">{label}</span>
      <input
        type="date"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-11 rounded-xl border-[1.5px] border-line bg-field px-3 text-[14px] focus:border-brand focus:bg-white focus:outline-none"
      />
    </label>
  );
}
