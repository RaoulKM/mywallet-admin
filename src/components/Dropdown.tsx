"use client";

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { IconCheck, IconChevron } from "./icons";
import { cx } from "./ui";

export type DropdownOption = { value: string; label: string; hint?: string };

/**
 * Styled replacement for <select>: the open list matches the MyWallet look
 * (rounded panel, check on the chosen line, keyboard arrows / Enter / Escape).
 * The panel is positioned "fixed", so it is never cut by a modal or a scrolling card.
 */
export function Dropdown({
  value,
  onChange,
  options,
  label,
  id,
  prefix,
  placeholder,
  variant = "field",
  invalid,
}: {
  value: string;
  onChange: (v: string) => void;
  options: DropdownOption[];
  /** Accessible name of the control. */
  label: string;
  id?: string;
  /** Text shown before the value (pill filters: "Statut :"). */
  prefix?: ReactNode;
  placeholder?: string;
  variant?: "field" | "pill";
  invalid?: boolean;
}) {
  const auto = useId();
  const listId = `${id ?? auto}-list`;
  const btn = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [hi, setHi] = useState(0);
  const [pos, setPos] = useState<{ left: number; top?: number; bottom?: number; width: number; maxH: number } | null>(null);
  const current = options.find((o) => o.value === value);

  const place = useCallback(() => {
    const r = btn.current?.getBoundingClientRect();
    if (!r) return;
    const below = window.innerHeight - r.bottom - 12;
    const above = r.top - 12;
    const up = below < 220 && above > below;
    const width = Math.max(r.width, 200);
    const left = Math.min(r.left, window.innerWidth - width - 8);
    setPos(up ? { left, bottom: window.innerHeight - r.top + 6, width, maxH: Math.min(320, above) } : { left, top: r.bottom + 6, width, maxH: Math.min(320, below) });
  }, []);

  useLayoutEffect(() => {
    if (!open) return;
    place();
  }, [open, place]);

  useEffect(() => {
    if (!open) return;
    const close = (e: Event) => {
      const t = e.target as Node;
      if (btn.current?.contains(t) || document.getElementById(listId)?.contains(t)) return;
      setOpen(false);
    };
    const onScroll = (e: Event) => {
      if (document.getElementById(listId)?.contains(e.target as Node)) return;
      place();
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("touchstart", close);
    window.addEventListener("resize", place);
    window.addEventListener("scroll", onScroll, true);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("touchstart", close);
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", onScroll, true);
    };
  }, [open, listId, place]);

  useEffect(() => {
    if (open) document.getElementById(`${listId}-${hi}`)?.scrollIntoView({ block: "nearest" });
  }, [open, hi, listId]);

  function openList() {
    setHi(Math.max(0, options.findIndex((o) => o.value === value)));
    setOpen(true);
  }

  function choose(i: number) {
    const o = options[i];
    if (!o) return;
    onChange(o.value);
    setOpen(false);
    btn.current?.focus();
  }

  function onKey(e: React.KeyboardEvent) {
    if (!open) {
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) {
        e.preventDefault();
        openList();
      }
      return;
    }
    if (e.key === "Escape" || e.key === "Tab") {
      if (e.key === "Escape") e.preventDefault();
      setOpen(false);
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      setHi((h) => Math.min(options.length - 1, h + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHi((h) => Math.max(0, h - 1));
    } else if (e.key === "Home" || e.key === "End") {
      e.preventDefault();
      setHi(e.key === "Home" ? 0 : options.length - 1);
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      choose(hi);
    }
  }

  const active = variant === "pill" && !!value;

  return (
    <>
      <button
        ref={btn}
        id={id}
        type="button"
        role="combobox"
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-activedescendant={open ? `${listId}-${hi}` : undefined}
        aria-invalid={invalid || undefined}
        onClick={() => (open ? setOpen(false) : openList())}
        onKeyDown={onKey}
        className={cx(
          "flex items-center gap-1.5 text-left transition-colors focus:outline-none",
          variant === "pill"
            ? cx(
                "h-10 max-w-full rounded-full border pr-3 pl-3.5 text-[13.5px] whitespace-nowrap focus-visible:border-brand",
                active ? "border-brand/40 bg-brand-soft text-brand" : "border-line bg-surface text-ink hover:border-brand/40",
                open && "border-brand",
              )
            : cx(
                "h-[52px] w-full rounded-2xl border-[1.5px] bg-field px-4 text-[16px] font-semibold text-ink focus-visible:border-brand focus-visible:bg-surface",
                open ? "border-brand bg-surface" : invalid ? "border-danger" : "border-line",
              ),
        )}
      >
        {prefix && <span className={cx("shrink-0 font-medium", active ? "text-brand/80" : "text-muted")}>{prefix}</span>}
        <span className={cx("min-w-0 flex-1 truncate", variant === "pill" && "font-semibold", !current && "font-normal text-muted/80")}>
          {current?.label ?? placeholder ?? ""}
        </span>
        <IconChevron size={variant === "pill" ? 15 : 18} className={cx("shrink-0 opacity-60 transition-transform duration-200", open ? "-rotate-90" : "rotate-90")} />
      </button>

      {open && pos && (
        <ul
          id={listId}
          role="listbox"
          aria-label={label}
          className="mw-menu fixed z-[90] overflow-y-auto rounded-2xl border border-line bg-surface p-1.5 shadow-[0_18px_44px_rgba(0,0,0,.5)]"
          style={{ left: pos.left, top: pos.top, bottom: pos.bottom, minWidth: pos.width, maxHeight: pos.maxH }}
        >
          {options.map((o, i) => {
            const sel = o.value === value;
            return (
              <li
                key={o.value || "__empty"}
                id={`${listId}-${i}`}
                role="option"
                aria-selected={sel}
                onMouseEnter={() => setHi(i)}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => choose(i)}
                className={cx(
                  "flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-[14px] transition-colors",
                  i === hi ? "bg-field" : "",
                  sel ? "font-bold text-brand" : "font-medium text-ink",
                )}
              >
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate">{o.label}</span>
                  {o.hint && <span className="text-[12px] font-normal text-muted">{o.hint}</span>}
                </span>
                <span className={cx("flex h-5 w-5 shrink-0 items-center justify-center rounded-full", sel ? "bg-brand text-forest" : "")}>
                  {sel && <IconCheck size={13} />}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
