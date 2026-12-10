import type { Locale } from "./types";

const tag = (l: Locale) => (l === "fr" ? "fr-FR" : "en-GB");

export function money(value: number, locale: Locale, currency = "XAF") {
  const n = new Intl.NumberFormat(tag(locale), { maximumFractionDigits: 0 }).format(Math.round(value));
  // Intl uses narrow no-break spaces in French; keep a regular no-break space for a cleaner look.
  return `${n.replace(/ /g, " ")} ${currency}`;
}

export function amountOnly(value: number, locale: Locale) {
  return new Intl.NumberFormat(tag(locale), { maximumFractionDigits: 0 }).format(Math.round(value)).replace(/ /g, " ");
}

/** 184 500 000 → "184.5 M" (en) / "184,5 M" (fr). */
export function compact(value: number, locale: Locale) {
  return new Intl.NumberFormat(tag(locale), { notation: "compact", maximumFractionDigits: 1 }).format(value).replace(/ /g, " ");
}

export function date(value: string | null | undefined, locale: Locale, opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", year: "numeric" }) {
  if (!value) return "";
  return new Intl.DateTimeFormat(tag(locale), { timeZone: "Africa/Douala", ...opts }).format(new Date(value));
}

export function dateTime(value: string | null | undefined, locale: Locale) {
  return date(value, locale, { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

/** 237677123456 → +237 6 77 12 34 56 */
export function phone(msisdn: string | null | undefined) {
  if (!msisdn) return "";
  const d = msisdn.replace(/\D/g, "");
  const local = d.startsWith("237") ? d.slice(3) : d;
  if (local.length !== 9) return msisdn;
  return `+237 ${local[0]} ${local.slice(1, 3)} ${local.slice(3, 5)} ${local.slice(5, 7)} ${local.slice(7)}`;
}

/** Keeps the 9 local digits typed by the user and returns 237XXXXXXXXX for the API. */
export function toMsisdn(input: string) {
  let d = input.replace(/\D/g, "");
  if (d.startsWith("237") && d.length > 9) d = d.slice(3);
  return `237${d}`;
}

export function formatLocalPhone(input: string) {
  const d = input.replace(/\D/g, "").slice(0, 9);
  return [d.slice(0, 1), d.slice(1, 3), d.slice(3, 5), d.slice(5, 7), d.slice(7, 9)].filter(Boolean).join(" ");
}

export function initials(first?: string | null, last?: string | null) {
  return `${(first ?? "").charAt(0)}${(last ?? "").charAt(0)}`.toUpperCase() || "MW";
}

export function todayIso(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().slice(0, 10);
}

export function n(v: string | number | null | undefined) {
  return v === null || v === undefined || v === "" ? 0 : Number(v);
}

export function fullName(u?: { first_name: string; last_name: string } | null) {
  return u ? `${u.first_name} ${u.last_name}` : "";
}

/** Reads ?key= from the address bar (client only; avoids a Suspense boundary for useSearchParams). */
export function queryParam(key: string) {
  if (typeof window === "undefined") return "";
  return new URLSearchParams(window.location.search).get(key) ?? "";
}
