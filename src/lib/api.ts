import type { Locale } from "./types";

const BASE = "/api/v1";
const TOKEN_KEY = "mw_admin_token";
const LOCALE_KEY = "mw_admin_locale";

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public fields: Record<string, string[]> = {},
  ) {
    super(message);
  }
}

export const tokenStore = {
  get: () => (typeof window === "undefined" ? null : localStorage.getItem(TOKEN_KEY)),
  set: (t: string) => localStorage.setItem(TOKEN_KEY, t),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

/** Remembers a device trusted for 30 days after an e-mail verification. */
export const deviceStore = {
  get: () => (typeof window === "undefined" ? null : localStorage.getItem("mw_admin_device")),
  set: (v: string) => localStorage.setItem("mw_admin_device", v),
  clear: () => localStorage.removeItem("mw_admin_device"),
};

/** Sign-in step waiting for the e-mailed code (kept for the /verify page). */
export interface PendingVerification {
  challenge: string;
  email_hint: string;
  expires_in: number;
  dev_code?: string;
}
export const pendingStore = {
  get: (): PendingVerification | null => {
    if (typeof window === "undefined") return null;
    const v = sessionStorage.getItem("mw_admin_pending");
    return v ? (JSON.parse(v) as PendingVerification) : null;
  },
  set: (v: PendingVerification) => sessionStorage.setItem("mw_admin_pending", JSON.stringify(v)),
  clear: () => sessionStorage.removeItem("mw_admin_pending"),
};

export const localeStore = {
  get: (): Locale => {
    if (typeof window === "undefined") return "en";
    const v = localStorage.getItem(LOCALE_KEY);
    return v === "fr" ? "fr" : "en";
  },
  set: (l: Locale) => localStorage.setItem(LOCALE_KEY, l),
};

let onUnauthorized: (() => void) | null = null;
export function setUnauthorizedHandler(fn: (() => void) | null) {
  onUnauthorized = fn;
}

function headers(json: boolean): HeadersInit {
  const h: Record<string, string> = { Accept: "application/json", "X-Locale": localeStore.get() };
  if (json) h["Content-Type"] = "application/json";
  const token = tokenStore.get();
  if (token) h.Authorization = `Bearer ${token}`;
  const device = deviceStore.get();
  if (device) h["X-Admin-Device"] = device;
  return h;
}

/** Reads both the new envelope {success:false, error:{code,message,details}} and the older {code,message} / Laravel {message, errors}. */
async function toError(res: Response): Promise<ApiError> {
  let body: unknown = null;
  try {
    body = await res.json();
  } catch {
    /* empty */
  }
  const b = (body ?? {}) as Record<string, unknown>;
  const e = (b.error && typeof b.error === "object" ? b.error : b) as Record<string, unknown>;
  const details = (e.details ?? {}) as Record<string, unknown>;
  const fields = (details.fields ?? b.errors ?? {}) as Record<string, string[]>;
  const code = (e.code as string) ?? (res.status === 422 ? "VALIDATION_ERROR" : `HTTP_${res.status}`);
  return new ApiError(res.status, code, (e.message as string) ?? res.statusText, fields);
}

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const isForm = typeof FormData !== "undefined" && body instanceof FormData;
  let res: Response;
  try {
    res = await fetch(BASE + path, {
      method,
      headers: headers(!isForm && body !== undefined),
      body: body === undefined ? undefined : isForm ? (body as FormData) : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, "NETWORK", "network");
  }
  if (!res.ok) {
    const err = await toError(res);
    if (res.status === 401 && tokenStore.get() && !path.startsWith("/admin/auth/login") && !path.startsWith("/admin/auth/verify")) onUnauthorized?.();
    throw err;
  }
  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

export const api = {
  get: <T>(path: string) => request<T>("GET", path),
  post: <T>(path: string, body?: unknown) => request<T>("POST", path, body ?? {}),
  patch: <T>(path: string, body: unknown) => request<T>("PATCH", path, body),
  put: <T>(path: string, body: unknown) => request<T>("PUT", path, body),
  del: <T>(path: string) => request<T>("DELETE", path),
};

/** Downloads a file (receipt, statement) with the auth header and saves it in the browser. */
export async function download(path: string, fallbackName: string) {
  let res: Response;
  try {
    res = await fetch(BASE + path, { headers: headers(false) });
  } catch {
    throw new ApiError(0, "NETWORK", "network");
  }
  if (!res.ok) throw await toError(res);
  const blob = await res.blob();
  const cd = res.headers.get("Content-Disposition") ?? "";
  const match = /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(cd);
  const name = match ? decodeURIComponent(match[1]) : fallbackName;
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function qs(params: Record<string, string | number | undefined | null>) {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null && v !== "") p.set(k, String(v));
  const s = p.toString();
  return s ? `?${s}` : "";
}
