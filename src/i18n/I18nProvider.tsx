"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import en, { type Dictionary } from "./en";
import fr from "./fr";
import { ApiError, localeStore } from "@/lib/api";
import type { Locale } from "@/lib/types";

const dictionaries: Record<Locale, Dictionary> = { en, fr };

type Vars = Record<string, string | number>;

interface I18nValue {
  locale: Locale;
  setLocale: (l: Locale) => void;
  t: (key: string, vars?: Vars) => string;
  errorMessage: (e: unknown) => string;
}

const I18nContext = createContext<I18nValue | null>(null);

function lookup(dict: Dictionary, key: string): string | undefined {
  // Keys may themselves hold dots (e.g. settings.keys["limits.deposit_min"]): try the longest match at each level.
  const parts = key.split(".");
  let cur: unknown = dict;
  let i = 0;
  while (i < parts.length) {
    if (!cur || typeof cur !== "object") return undefined;
    const obj = cur as Record<string, unknown>;
    let found = false;
    for (let j = parts.length; j > i; j--) {
      const k = parts.slice(i, j).join(".");
      if (k in obj) {
        cur = obj[k];
        i = j;
        found = true;
        break;
      }
    }
    if (!found) return undefined;
  }
  return typeof cur === "string" ? cur : undefined;
}

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>("en");

  useEffect(() => {
    // English is the default; the stored choice wins once the page is in the browser.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLocaleState(localeStore.get());
  }, []);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const setLocale = useCallback((l: Locale) => {
    localeStore.set(l);
    setLocaleState(l);
  }, []);

  const t = useCallback(
    (key: string, vars?: Vars) => {
      const raw = lookup(dictionaries[locale], key) ?? lookup(en, key) ?? key;
      if (!vars) return raw;
      return raw.replace(/\{(\w+)\}/g, (_, k: string) => (k in vars ? String(vars[k]) : `{${k}}`));
    },
    [locale],
  );

  const errorMessage = useCallback(
    (e: unknown) => {
      if (e instanceof ApiError) {
        if (e.code === "NETWORK") return t("common.networkError");
        // The API already answers in the chosen language; our own wording is a fallback for known codes.
        if (e.message && e.message !== "network") return e.message;
        return lookup(dictionaries[locale], `errors.${e.code}`) ?? t("common.unknownError");
      }
      return t("common.unknownError");
    },
    [locale, t],
  );

  const value = useMemo(() => ({ locale, setLocale, t, errorMessage }), [locale, setLocale, t, errorMessage]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n outside I18nProvider");
  return ctx;
}
