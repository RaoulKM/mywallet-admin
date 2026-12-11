"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode } from "react";
import { useI18n } from "@/i18n/I18nProvider";
import { formatLocalPhone } from "@/lib/format";
import { IconAlert, IconBack, IconCheck, IconEye, IconEyeOff, IconX } from "./icons";

export function cx(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(" ");
}

type Variant = "primary" | "secondary" | "gold" | "ghost" | "danger";

const variants: Record<Variant, string> = {
  primary: "bg-brand text-forest hover:bg-[#c9f76e] disabled:bg-brand/40",
  secondary: "bg-surface text-ink border-[1.5px] border-line hover:border-brand/40",
  gold: "bg-gold text-forest hover:bg-[#c8f06a]",
  ghost: "bg-transparent text-brand hover:bg-brand-soft",
  danger: "bg-surface text-danger border-[1.5px] border-danger/30 hover:bg-danger-soft",
};

export function Button({
  variant = "primary",
  loading,
  className,
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; loading?: boolean }) {
  return (
    <button
      {...rest}
      disabled={rest.disabled || loading}
      className={cx(
        "inline-flex h-[52px] items-center justify-center gap-2 rounded-2xl px-5 text-[15px] font-bold transition-colors disabled:cursor-not-allowed",
        variants[variant],
        className,
      )}
    >
      {loading && <Spinner className="h-5 w-5" />}
      {children}
    </button>
  );
}

export function ButtonLink({ href, variant = "primary", className, children }: { href: string; variant?: Variant; className?: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className={cx(
        "inline-flex h-[52px] items-center justify-center gap-2 rounded-2xl px-5 text-[15px] font-bold transition-colors",
        variants[variant],
        className,
      )}
    >
      {children}
    </Link>
  );
}

export function Spinner({ className }: { className?: string }) {
  return (
    <svg className={cx("mw-spin", className ?? "h-5 w-5")} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.25" strokeWidth="3" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function Field({ label, hint, error, children, htmlFor }: { label: string; hint?: ReactNode; error?: string; children: ReactNode; htmlFor?: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <label htmlFor={htmlFor} className="text-[13px] font-semibold text-muted">
        {label}
      </label>
      {children}
      {error ? <span className="text-[13px] font-medium text-danger">{error}</span> : hint ? <span className="text-[12.5px] text-muted">{hint}</span> : null}
    </div>
  );
}

export const inputClass =
  "h-[52px] w-full rounded-2xl border-[1.5px] border-line bg-field px-4 text-[16px] font-semibold text-ink placeholder:font-normal placeholder:text-muted/70 focus:border-brand focus:bg-surface focus:outline-none";

export function TextInput({
  label,
  hint,
  error,
  className,
  ...rest
}: InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: ReactNode; error?: string }) {
  const id = useId();
  const [show, setShow] = useState(false);
  const isPassword = rest.type === "password";
  return (
    <Field label={label} hint={hint} error={error} htmlFor={id}>
      {isPassword ? (
        <div className="relative">
          <input
            id={id}
            {...rest}
            type={show ? "text" : "password"}
            className={cx(inputClass, "pr-14", error && "border-danger", className)}
            aria-invalid={!!error}
          />
          <RevealButton shown={show} onToggle={() => setShow((v) => !v)} className="absolute right-1.5 top-1/2 -translate-y-1/2" />
        </div>
      ) : (
        <input id={id} {...rest} className={cx(inputClass, error && "border-danger", className)} aria-invalid={!!error} />
      )}
    </Field>
  );
}

/** Eye button that shows or hides a password or secret code. */
export function RevealButton({ shown, onToggle, className }: { shown: boolean; onToggle: () => void; className?: string }) {
  const { t } = useI18n();
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onToggle();
      }}
      aria-label={shown ? t("common.hide") : t("common.show")}
      aria-pressed={shown}
      title={shown ? t("common.hide") : t("common.show")}
      className={cx("flex h-10 w-10 items-center justify-center rounded-xl text-muted transition-colors hover:bg-brand-soft hover:text-brand", className)}
    >
      {shown ? <IconEyeOff size={19} /> : <IconEye size={19} />}
    </button>
  );
}

export function PhoneInput({
  label,
  value,
  onChange,
  error,
  autoFocus,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  error?: string;
  autoFocus?: boolean;
}) {
  const id = useId();
  const { t } = useI18n();
  return (
    <Field label={label} error={error} htmlFor={id}>
      <div
        className={cx(
          "flex h-[52px] items-center gap-3 rounded-2xl border-[1.5px] border-line bg-field px-4 focus-within:border-brand focus-within:bg-surface",
          error && "border-danger",
        )}
      >
        <span className="text-[15px] font-semibold text-muted">+237</span>
        <span className="h-6 w-px bg-line" />
        <input
          id={id}
          autoFocus={autoFocus}
          inputMode="tel"
          autoComplete="tel-national"
          placeholder={t("auth.phonePlaceholder")}
          value={formatLocalPhone(value)}
          onChange={(e) => onChange(e.target.value.replace(/\D/g, "").slice(0, 9))}
          className="min-w-0 flex-1 bg-transparent text-[16px] font-semibold tracking-wide outline-none focus-visible:outline-none"
          aria-invalid={!!error}
        />
      </div>
    </Field>
  );
}

export function AmountInput({
  label,
  value,
  onChange,
  hint,
  error,
  autoFocus,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  hint?: ReactNode;
  error?: string;
  autoFocus?: boolean;
}) {
  const id = useId();
  const { t, locale } = useI18n();
  const shown = value ? new Intl.NumberFormat(locale === "fr" ? "fr-FR" : "en-GB").format(Number(value)).replace(/\u202f/g, "\u00a0") : "";
  return (
    <Field label={label} hint={hint} error={error} htmlFor={id}>
      <div
        className={cx(
          "flex h-[64px] items-center gap-3 rounded-2xl border-[1.5px] border-line bg-field px-4 focus-within:border-brand focus-within:bg-surface",
          error && "border-danger",
        )}
      >
        <input
          id={id}
          autoFocus={autoFocus}
          inputMode="numeric"
          placeholder="0"
          value={shown}
          onChange={(e) => onChange(e.target.value.replace(/\D/g, "").slice(0, 9))}
          className="num min-w-0 flex-1 bg-transparent text-[28px] font-extrabold outline-none focus-visible:outline-none"
          aria-invalid={!!error}
        />
        <span className="text-[15px] font-bold text-gold-ink">{t("common.currency")}</span>
      </div>
    </Field>
  );
}

/** Row of digit boxes, used for the SMS code and the secret code. */
export function DigitsInput({
  length,
  value,
  onChange,
  secret,
  label,
  autoFocus,
  onComplete,
  error,
}: {
  length: number;
  value: string;
  onChange: (v: string) => void;
  secret?: boolean;
  label: string;
  autoFocus?: boolean;
  onComplete?: (v: string) => void;
  error?: boolean;
}) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (autoFocus) ref.current?.focus();
  }, [autoFocus]);
  return (
    <div className="relative" onClick={() => ref.current?.focus()}>
      <input
        ref={ref}
        aria-label={label}
        inputMode="numeric"
        autoComplete={secret ? "off" : "one-time-code"}
        maxLength={length}
        value={value}
        onChange={(e) => {
          const v = e.target.value.replace(/\D/g, "").slice(0, length);
          onChange(v);
          if (v.length === length) onComplete?.(v);
        }}
        className="peer absolute inset-0 h-full w-full cursor-text opacity-0"
      />
      <div className="flex justify-center gap-2.5" aria-hidden="true">
        {Array.from({ length }).map((_, i) => {
          const ch = value[i];
          const active = i === Math.min(value.length, length - 1);
          return (
            <span
              key={i}
              className={cx(
                "flex h-14 w-12 items-center justify-center rounded-2xl border-[1.5px] bg-field text-[22px] font-extrabold transition-colors",
                error ? "border-danger" : ch ? "border-brand bg-surface" : "border-line",
                active && "peer-focus:border-brand peer-focus:bg-surface",
              )}
            >
              {ch ? secret ? <span className="h-3 w-3 rounded-full bg-ink" /> : ch : ""}
            </span>
          );
        })}
      </div>
    </div>
  );
}

/** Secret code field: 4 to 6 digits, masked. */
export function PinField({
  label,
  value,
  onChange,
  autoFocus,
  error,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  autoFocus?: boolean;
  error?: boolean;
}) {
  const id = useId();
  return (
    <Field label={label} htmlFor={id}>
      <input
        id={id}
        type="password"
        inputMode="numeric"
        autoComplete="current-password"
        autoFocus={autoFocus}
        maxLength={6}
        value={value}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, "").slice(0, 6))}
        className={cx(inputClass, "text-[22px] tracking-[0.45em]", error && "border-danger")}
        aria-invalid={error}
      />
    </Field>
  );
}

export function Alert({ kind = "error", children }: { kind?: "error" | "info" | "success" | "warning"; children: ReactNode }) {
  const styles = {
    error: "bg-danger-soft text-danger",
    info: "bg-info-soft text-info",
    success: "bg-brand-soft text-brand",
    warning: "bg-gold-soft text-gold-ink",
  }[kind];
  return (
    <div role={kind === "error" ? "alert" : "status"} className={cx("flex items-start gap-2.5 rounded-2xl px-4 py-3 text-[14px] font-medium", styles)}>
      {kind === "success" ? <IconCheck size={18} className="mt-0.5 shrink-0" /> : <IconAlert size={18} className="mt-0.5 shrink-0" />}
      <span>{children}</span>
    </div>
  );
}

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cx("rounded-[20px] border border-line bg-surface", className)}>{children}</div>;
}

const statusStyle: Record<string, string> = {
  successful: "bg-brand-soft text-brand",
  pending: "bg-gold-soft text-gold-ink",
  collected: "bg-gold-soft text-gold-ink",
  disbursing: "bg-gold-soft text-gold-ink",
  refund_pending: "bg-info-soft text-info",
  refunded: "bg-info-soft text-info",
  refund_failed: "bg-danger-soft text-danger",
  failed: "bg-danger-soft text-danger",
  expired: "bg-field text-muted",
  processing: "bg-info-soft text-info",
  active: "bg-brand-soft text-brand",
  suspended: "bg-danger-soft text-danger",
  closed: "bg-field text-muted",
  invited: "bg-gold-soft text-gold-ink",
  disabled: "bg-field text-muted",
  SUCCESSFUL: "bg-brand-soft text-brand",
  FAILED: "bg-danger-soft text-danger",
  PENDING: "bg-gold-soft text-gold-ink",
  CREATED: "bg-gold-soft text-gold-ink",
  EXPIRED: "bg-field text-muted",
  TIMEOUT: "bg-field text-muted",
};

export function StatusBadge({ status }: { status: string }) {
  const { t } = useI18n();
  return (
    <span className={cx("inline-flex items-center rounded-full px-2.5 py-1 text-[12px] font-bold", statusStyle[status] ?? "bg-field text-muted")}>
      {t(`status.${status}`)}
    </span>
  );
}

export function PageHeader({ title, subtitle, back, action }: { title: string; subtitle?: string; back?: string; action?: ReactNode }) {
  const { t } = useI18n();
  return (
    <div className="flex items-start justify-between gap-4">
      <div className="flex items-start gap-3">
        {back && (
          <Link
            href={back}
            aria-label={t("common.back")}
            className="mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-line bg-surface text-ink hover:border-brand/40"
          >
            <IconBack size={20} />
          </Link>
        )}
        <div className="flex flex-col gap-1">
          <h1 className="text-[26px] font-extrabold tracking-tight">{title}</h1>
          {subtitle && <p className="text-[14.5px] text-muted">{subtitle}</p>}
        </div>
      </div>
      {action}
    </div>
  );
}

export function Modal({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const { t } = useI18n();
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-forest/60 p-0 sm:items-center sm:p-6" onMouseDown={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="max-h-[92vh] w-full overflow-y-auto rounded-t-[28px] bg-surface p-6 shadow-2xl sm:max-w-[440px] sm:rounded-[28px]"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="mb-5 flex items-center justify-between gap-4">
          <h2 className="text-[20px] font-extrabold">{title}</h2>
          <button
            onClick={onClose}
            aria-label={t("common.close")}
            className="flex h-10 w-10 items-center justify-center rounded-xl bg-field text-ink hover:bg-line"
          >
            <IconX size={18} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  label: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={cx(
            "h-10 rounded-full px-4 text-[14px] font-semibold transition-colors",
            value === o.value ? "bg-forest text-white" : "border border-line bg-surface text-ink hover:border-brand/40",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Toggle({ checked, onChange, label, description }: { checked: boolean; onChange: (v: boolean) => void; label: string; description?: string }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4">
      <span className="flex flex-col">
        <span className="text-[15px] font-semibold">{label}</span>
        {description && <span className="text-[13px] text-muted">{description}</span>}
      </span>
      <input type="checkbox" className="peer sr-only" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="relative h-7 w-12 shrink-0 rounded-full bg-line transition-colors peer-checked:bg-brand peer-focus-visible:outline-2 peer-focus-visible:outline-brand after:absolute after:left-1 after:top-1 after:h-5 after:w-5 after:rounded-full after:bg-surface after:shadow after:transition-transform peer-checked:after:translate-x-5" />
    </label>
  );
}

export function Row({ label, children }: { label: ReactNode; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 py-2.5 text-[14.5px]">
      <span className="text-muted">{label}</span>
      <span className="text-right font-semibold">{children}</span>
    </div>
  );
}

export function EmptyState({ icon, title, text, action }: { icon: ReactNode; title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-[20px] border border-dashed border-line px-6 py-10 text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-soft text-brand">{icon}</span>
      <span className="text-[16px] font-bold">{title}</span>
      {text && <span className="max-w-sm text-[14px] text-muted">{text}</span>}
      {action}
    </div>
  );
}
