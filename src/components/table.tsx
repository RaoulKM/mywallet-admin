"use client";

import type { ReactNode } from "react";
import { useI18n } from "@/i18n/I18nProvider";
import { IconBack, IconChevron, IconX } from "./icons";
import { cx, Spinner } from "./ui";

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
    <div className="relative overflow-x-auto rounded-[20px] border border-line bg-white">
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
          {!rows.length && !loading && (
            <tr>
              <td colSpan={columns.length} className="px-4 py-12 text-center text-muted">
                {t("common.empty")}
              </td>
            </tr>
          )}
        </tbody>
      </table>
      {loading && (
        <div className="absolute inset-0 flex items-center justify-center bg-white/60" role="status">
          <Spinner className="h-6 w-6 text-brand" />
        </div>
      )}
    </div>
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
          className="flex h-10 items-center gap-1 rounded-xl border border-line bg-white px-3 font-semibold text-ink disabled:opacity-40"
        >
          <IconBack size={16} />
          {t("common.previous")}
        </button>
        <button
          disabled={page >= last}
          onClick={() => onPage(page + 1)}
          className="flex h-10 items-center gap-1 rounded-xl border border-line bg-white px-3 font-semibold text-ink disabled:opacity-40"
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
        className="flex h-full w-full max-w-[620px] flex-col bg-white shadow-2xl"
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

export function FilterBar({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end gap-3 rounded-[20px] border border-line bg-white p-4 [&>*:first-child]:min-w-[220px] [&>*:first-child]:flex-[2]">
      {children}
    </div>
  );
}
