"use client";

import { Children, isValidElement, useState, type ReactNode } from "react";
import { useI18n } from "@/i18n/I18nProvider";
import { IconBack, IconChevron, IconFilter, IconX } from "./icons";
import { SearchInput, Skel } from "./common";
import { cx } from "./ui";

export interface Column<T> {
  key: string;
  label: string;
  render: (row: T) => ReactNode;
  className?: string;
  align?: "right";
}

export function DataTable<T>({
  columns,
  rows,
  rowKey,
  onRowClick,
  loading,
}: {
  columns: Column<T>[];
  rows: T[];
  rowKey: (r: T) => string | number;
  onRowClick?: (r: T) => void;
  loading?: boolean;
}) {
  const { t } = useI18n();
  return (
    <>
      {/* Phones: one card per row, label above value (no sideways scrolling). */}
      <div className="relative flex flex-col gap-2.5 md:hidden">
        {rows.map((r) => {
          const [first, ...rest] = columns;
          return (
            <div
              key={rowKey(r)}
              onClick={onRowClick ? () => onRowClick(r) : undefined}
              onKeyDown={onRowClick ? (e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), onRowClick(r)) : undefined}
              tabIndex={onRowClick ? 0 : undefined}
              role={onRowClick ? "button" : undefined}
              className={cx(
                "flex flex-col gap-2.5 rounded-[18px] border border-line bg-surface p-4 text-[14px]",
                onRowClick && "cursor-pointer active:bg-field/70",
              )}
            >
              <div className="min-w-0 font-semibold break-words">{first.render(r)}</div>
              <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5">
                {rest.map((c) => (
                  <div key={c.key} className="flex min-w-0 flex-col gap-0.5">
                    <dt className="text-[11.5px] font-semibold tracking-wide text-muted uppercase">{c.label}</dt>
                    <dd className="min-w-0 break-words [overflow-wrap:anywhere]">{c.render(r)}</dd>
                  </div>
                ))}
              </dl>
            </div>
          );
        })}
        {!rows.length && !loading && <div className="rounded-[18px] border border-line bg-surface px-4 py-10 text-center text-muted">{t("common.empty")}</div>}
        {loading && !rows.length && (
          <div className="flex flex-col gap-2.5" role="status" aria-busy="true">
            <span className="sr-only">{t("common.loading")}</span>
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="flex flex-col gap-3 rounded-[18px] border border-line bg-surface p-4" style={{ opacity: 1 - i * 0.15 }}>
                <Skel className="h-4 w-2/3" />
                <div className="grid grid-cols-2 gap-3">
                  <Skel className="h-3 w-3/4" />
                  <Skel className="h-3 w-1/2" />
                  <Skel className="h-3 w-2/3" />
                  <Skel className="h-5 w-20 rounded-full" />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      <div className="relative hidden overflow-x-auto rounded-[20px] border border-line bg-surface md:block">
        <table className="w-full min-w-[720px] border-collapse text-[14px]">
          <thead>
            <tr className="border-b border-line bg-field/60 text-left">
              {columns.map((c) => (
                <th
                  key={c.key}
                  scope="col"
                  className={cx("whitespace-nowrap px-4 py-3 text-[12px] font-bold tracking-wide text-muted uppercase", c.align === "right" && "text-right")}
                >
                  {c.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr
                key={rowKey(r)}
                onClick={onRowClick ? () => onRowClick(r) : undefined}
                onKeyDown={onRowClick ? (e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), onRowClick(r)) : undefined}
                tabIndex={onRowClick ? 0 : undefined}
                className={cx("border-b border-line last:border-0", onRowClick && "cursor-pointer hover:bg-field/70 focus-visible:bg-field/70")}
              >
                {columns.map((c) => (
                  <td key={c.key} className={cx("px-4 py-3 align-middle whitespace-nowrap", c.align === "right" && "text-right", c.className)}>
                    {c.render(r)}
                  </td>
                ))}
              </tr>
            ))}
            {!rows.length &&
              loading &&
              [0, 1, 2, 3, 4, 5].map((i) => (
                <tr key={`sk${i}`} className="border-b border-line last:border-0" style={{ opacity: 1 - i * 0.12 }}>
                  {columns.map((c, j) => (
                    <td key={c.key} className="px-4 py-4">
                      <Skel className={cx("h-3.5", j === 0 ? "w-28" : j === columns.length - 2 ? "h-6 w-20 rounded-full" : "w-24", c.align === "right" && "ml-auto")} />
                    </td>
                  ))}
                </tr>
              ))}
            {!rows.length && !loading && (
              <tr>
                <td colSpan={columns.length} className="px-4 py-12 text-center text-muted">
                  {t("common.empty")}
                </td>
              </tr>
            )}
          </tbody>
        </table>
        {loading && rows.length > 0 && (
          <div className="absolute inset-x-0 top-0 h-0.5 overflow-hidden" role="status" aria-label={t("common.loading")}>
            <span className="mw-bar block h-full w-1/3 bg-gold" />
          </div>
        )}
      </div>
    </>
  );
}

export function Pager({ page, last, total, onPage }: { page: number; last: number; total: number; onPage: (p: number) => void }) {
  const { t } = useI18n();
  if (total === 0) return null;
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 text-[13.5px] text-muted">
      <span>{t("common.pageOf", { page, last, total })}</span>
      <div className="flex gap-2">
        <button
          disabled={page <= 1}
          onClick={() => onPage(page - 1)}
          className="flex h-10 items-center gap-1 rounded-xl border border-line bg-surface px-3 font-semibold text-ink disabled:opacity-40"
        >
          <IconBack size={16} />
          {t("common.previous")}
        </button>
        <button
          disabled={page >= last}
          onClick={() => onPage(page + 1)}
          className="flex h-10 items-center gap-1 rounded-xl border border-line bg-surface px-3 font-semibold text-ink disabled:opacity-40"
        >
          {t("common.next")}
          <IconChevron size={16} />
        </button>
      </div>
    </div>
  );
}

/** Right-hand panel for a record's details (the mockup's drawers). */
export function Drawer({
  open,
  onClose,
  title,
  children,
  footer,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  const { t } = useI18n();
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-forest/50" onMouseDown={onClose} onKeyDown={(e) => e.key === "Escape" && onClose()}>
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="flex h-full w-full max-w-[620px] flex-col bg-surface shadow-2xl"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 border-b border-line px-6 py-5">
          <h2 className="truncate text-[20px] font-extrabold">{title}</h2>
          <button
            onClick={onClose}
            aria-label={t("common.close")}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-field hover:bg-line"
          >
            <IconX size={18} />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>
        {footer && <div className="flex flex-wrap gap-2.5 border-t border-line px-6 py-4">{footer}</div>}
      </aside>
    </div>
  );
}

export function Section({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  return (
    <section className="flex flex-col gap-2 py-3">
      <div className="flex items-center justify-between">
        <h3 className="text-[14px] font-bold tracking-wide text-muted uppercase">{title}</h3>
        {action}
      </div>
      {children}
    </section>
  );
}

export function Json({ value }: { value: unknown }) {
  if (value === null || value === undefined || value === "") return <span className="text-muted">—</span>;
  const text = typeof value === "string" ? value : JSON.stringify(value, null, 2);
  return <pre className="max-h-64 overflow-auto rounded-xl bg-forest p-3 font-mono text-[12px] leading-relaxed text-mist">{text}</pre>;
}

/**
 * Filters on one slim line: search box, then compact pills (status, dates…).
 * On phones the pills fold behind a "Filters" button that shows how many are active.
 */
export function FilterBar({ children }: { children: ReactNode }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const items = Children.toArray(children);
  const hasSearch = isValidElement(items[0]) && items[0].type === SearchInput;
  const search = hasSearch ? items[0] : null;
  const rest = hasSearch ? items.slice(1) : items;
  const active = rest.filter((c) => isValidElement<{ value?: unknown }>(c) && !!c.props.value).length;
  if (!search) {
    return <div className="flex flex-wrap items-center gap-2">{rest}</div>;
  }
  return (
    <div className="flex flex-col gap-2 md:flex-row md:flex-wrap md:items-center">
      <div className="flex items-center gap-2 md:w-[340px] md:flex-none lg:w-[380px]">
        <div className="min-w-0 flex-1">{search}</div>
        {rest.length > 0 && (
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            className={cx(
              "inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-[13.5px] font-semibold transition-colors md:hidden",
              open || active ? "border-brand/40 bg-brand-soft text-brand" : "border-line bg-surface text-ink",
            )}
          >
            <IconFilter size={16} />
            {t("common.filters")}
            {active > 0 && <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-brand px-1 text-[11px] font-bold text-forest">{active}</span>}
          </button>
        )}
      </div>
      <div className={cx("flex-wrap items-center gap-2 md:flex", open ? "flex" : "hidden")}>{rest}</div>
    </div>
  );
}
