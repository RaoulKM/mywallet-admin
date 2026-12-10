"use client";

import { useCallback, useEffect, useState } from "react";
import { api, qs } from "./api";
import type { Paginated } from "./types";
import { useI18n } from "@/i18n/I18nProvider";

/** Loads a Laravel paginated list; reloads when the filters or the language change. */
export function usePaged<T>(path: string, filters: Record<string, string | number | undefined>) {
  const { locale } = useI18n();
  const [page, setPage] = useState(1);
  const [data, setData] = useState<Paginated<T> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const key = JSON.stringify(filters);

  const load = useCallback(
    async (p: number) => {
      setLoading(true);
      try {
        const res = await api.get<Paginated<T>>(path + qs({ ...JSON.parse(key), page: p }));
        setData(res);
        setPage(p);
        setError(null);
      } catch (e) {
        setError(e);
      } finally {
        setLoading(false);
      }
    },
    [path, key],
  );

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load(1);
  }, [load, locale]);

  return { data, rows: data?.data ?? [], page, last: data?.last_page ?? 1, total: data?.total ?? 0, loading, error, load, reload: () => load(page) };
}

/** Delays a typed value (search fields). */
export function useDebounced<T>(value: T, ms = 350) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setV(value), ms);
    return () => clearTimeout(id);
  }, [value, ms]);
  return v;
}
