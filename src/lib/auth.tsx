"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { api, setUnauthorizedHandler, tokenStore } from "./api";
import type { Admin } from "./types";

interface AuthValue {
  admin: Admin | null;
  ready: boolean;
  signIn: (token: string, admin: Admin) => void;
  signOut: () => Promise<void>;
  isSuper: boolean;
}

const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [admin, setAdmin] = useState<Admin | null>(null);
  const [ready, setReady] = useState(false);
  const router = useRouter();

  useEffect(() => {
    if (!tokenStore.get()) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setReady(true);
      return;
    }
    api
      .get<Admin>("/admin/auth/me")
      .then(setAdmin)
      .catch(() => tokenStore.clear())
      .finally(() => setReady(true));
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      tokenStore.clear();
      setAdmin(null);
      router.replace("/login?expired=1");
    });
    return () => setUnauthorizedHandler(null);
  }, [router]);

  const signIn = useCallback((token: string, a: Admin) => {
    tokenStore.set(token);
    setAdmin(a);
  }, []);

  const signOut = useCallback(async () => {
    if (tokenStore.get()) await api.post("/admin/auth/logout").catch(() => undefined);
    tokenStore.clear();
    setAdmin(null);
    router.replace("/login");
  }, [router]);

  const value = useMemo(() => ({ admin, ready, signIn, signOut, isSuper: admin?.role === "super_admin" }), [admin, ready, signIn, signOut]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth outside AuthProvider");
  return ctx;
}
