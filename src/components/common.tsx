"use client";

import type { ReactNode } from "react";
import { useI18n } from "@/i18n/I18nProvider";
import { Alert, Button, cx } from "./ui";
import { Dropdown } from "./Dropdown";
import { IconSearch } from "./icons";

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
    <div className={cx("flex min-w-0 flex-col gap-1.5 rounded-[20px] p-5", dark ? "wm-dark text-white" : "border border-line bg-surface")} title={title}>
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

/** One shimmering placeholder block. */
export function Skel({ className, style }: { className?: string; style?: React.CSSProperties }) {
  return <span aria-hidden="true" className={cx("mw-skel", className)} style={style} />;
}

/**
 * Page-shaped placeholders while data loads, so the layout stays put instead of a spinner.
 * overview = dashboard; form = settings card; detail = drawer / detail panel.
 */
export function Loading({ variant = "detail" }: { variant?: "overview" | "form" | "detail" }) {
  const { t } = useI18n();
  const body =
    variant === "overview" ? (
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-2">
          <Skel className="h-8 w-56" />
          <Skel className="h-4 w-80 max-w-full" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className={cx("flex flex-col gap-3 rounded-[20px] p-5", i === 0 ? "bg-forest" : "border border-line bg-surface")}>
              <Skel className={cx("h-3.5 w-24", i === 0 && "!bg-white/10")} />
              <Skel className={cx("h-8 w-36", i === 0 && "!bg-white/10")} />
              <Skel className={cx("h-3 w-28", i === 0 && "!bg-white/10")} />
            </div>
          ))}
        </div>
        <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <div className="flex flex-col gap-4 rounded-[20px] border border-line bg-surface p-5">
            <Skel className="h-4 w-40" />
            <div className="flex h-44 items-end gap-2">
              {[40, 65, 30, 80, 55, 90, 45, 70, 35, 60, 75, 50, 85, 40].map((h, i) => (
                <Skel key={i} className="flex-1 rounded-md" style={{ height: `${h}%` }} />
              ))}
            </div>
          </div>
          <div className="flex flex-col gap-3 rounded-[20px] border border-line bg-surface p-5">
            <Skel className="h-4 w-32" />
            {[0, 1, 2, 3].map((i) => (
              <Skel key={i} className="h-11 w-full rounded-xl" />
            ))}
          </div>
        </div>
        <SkelTable rows={5} cols={5} />
      </div>
    ) : variant === "form" ? (
      <div className="flex flex-col gap-5 rounded-[20px] border border-line bg-surface p-6">
        <Skel className="h-5 w-48" />
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="flex flex-col gap-2 border-t border-line pt-4 sm:flex-row sm:items-center sm:justify-between">
            <span className="flex flex-col gap-2">
              <Skel className="h-4 w-44" />
              <Skel className="h-3 w-64 max-w-full" />
            </span>
            <Skel className="h-11 w-full rounded-xl sm:w-48" />
          </div>
        ))}
      </div>
    ) : (
      <div className="flex flex-col gap-5">
        <div className="flex items-center gap-3">
          <Skel className="h-12 w-12 rounded-2xl" />
          <span className="flex flex-1 flex-col gap-2">
            <Skel className="h-4 w-2/3" />
            <Skel className="h-3 w-1/3" />
          </span>
        </div>
        <div className="flex flex-col gap-3.5 rounded-[18px] border border-line p-4">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <span key={i} className="flex justify-between gap-4">
              <Skel className="h-3.5 w-24" />
              <Skel className="h-3.5 w-32" />
            </span>
          ))}
        </div>
        <Skel className="h-24 w-full rounded-[18px]" />
      </div>
    );
  return (
    <div role="status" aria-live="polite" aria-busy="true">
      <span className="sr-only">{t("common.loading")}</span>
      {body}
    </div>
  );
}

/** Table-shaped placeholder (header + rows), also used by DataTable on first load. */
export function SkelTable({ rows = 6, cols = 5 }: { rows?: number; cols?: number }) {
  return (
    <div className="overflow-hidden rounded-[20px] border border-line bg-surface" aria-hidden="true">
      <div className="flex gap-6 border-b border-line bg-field/60 px-4 py-3.5">
        {Array.from({ length: cols }).map((_, i) => (
          <Skel key={i} className="h-3 flex-1 !bg-line" />
        ))}
      </div>
      {Array.from({ length: rows }).map((_, r) => (
        <div key={r} className="flex items-center gap-6 border-b border-line px-4 py-4 last:border-0" style={{ opacity: 1 - r * 0.1 }}>
          {Array.from({ length: cols }).map((_, c) => (
            <Skel key={c} className={cx("h-3.5 flex-1", c === 0 && "max-w-[140px]", c === cols - 2 && "h-6 max-w-[90px] rounded-full")} />
          ))}
        </div>
      ))}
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
    <span className="relative flex w-full items-center">
      <IconSearch size={17} className="pointer-events-none absolute left-3.5 text-muted" />
      <input
        type="search"
        aria-label={t("common.search")}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-10 w-full rounded-full border border-line bg-surface pr-4 pl-10 text-[14px] transition-colors focus:border-brand focus:outline-none"
      />
    </span>
  );
}

const pill = (active: boolean) =>
  cx(
    "relative inline-flex h-10 max-w-full items-center gap-1.5 rounded-full border pl-3.5 text-[13.5px] whitespace-nowrap transition-colors focus-within:border-brand",
    active ? "border-brand/40 bg-brand-soft text-brand" : "border-line bg-surface text-ink hover:border-brand/40",
  );

/** Compact filter pill: "Statut : Tous ▾", with the MyWallet-styled list. */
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
  return <Dropdown variant="pill" label={label} prefix={`${label} :`} value={value} onChange={onChange} options={options} />;
}

/** Compact date pill: "Du jj/mm/aaaa". */
export function DateField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className={cx(pill(!!value), "pr-2")}>
      <span className={cx("shrink-0 font-medium", value ? "text-brand/80" : "text-muted")}>{label}</span>
      <input
        type="date"
        value={value}
        aria-label={label}
        onChange={(e) => onChange(e.target.value)}
        className="w-[128px] cursor-pointer bg-transparent font-semibold focus:outline-none"
      />
    </label>
  );
}
