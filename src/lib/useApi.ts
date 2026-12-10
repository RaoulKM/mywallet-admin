"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "./api";
import { useI18n } from "@/i18n/I18nProvider";

/** GET a resource; reloads when the path or the language changes (labels come translated from the API). */
export function useApi<T>(path: string | null) {
  const { locale } = useI18n();
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [loading, setLoading] = useState(!!path);

  const load = useCallback(async () => {
    if (!path) return;
    setLoading(true);
    try {
      setData(await api.get<T>(path));
      setError(null);
    } catch (e) {
      setError(e);
    } finally {
      setLoading(false);
    }
  }, [path]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load, locale]);

  return { data, error, loading, reload: load, setData };
}

/** Calls fn every `ms` while `active` is true. */
export function usePolling(fn: () => void, active: boolean, ms = 3000) {
  useEffect(() => {
    if (!active) return;
    const id = setInterval(fn, ms);
    return () => clearInterval(id);
  }, [fn, active, ms]);
}
