"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AuthLayout } from "@/components/AuthLayout";
import { LogoLoader } from "@/components/brand";
import { Alert, Button, TextInput } from "@/components/ui";
import { useI18n } from "@/i18n/I18nProvider";
import { api, pendingStore, type PendingVerification } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type { Admin } from "@/lib/types";

type LoginAnswer = (PendingVerification & { verification_required: true }) | { token: string; admin: Admin };

/** Step 1: e-mail + password. Step 2 (code received by e-mail) happens on /verify. */
export default function LoginPage() {
  const { t, errorMessage } = useI18n();
  const { admin, signIn } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [busy, setBusy] = useState(false);
  const [entering, setEntering] = useState(false);

  useEffect(() => {
    if (admin && !entering) router.replace("/overview");
  }, [admin, entering, router]);

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (q.get("expired")) setInfo(t("common.sessionExpired"));
    else if (q.get("activated")) setInfo(t("auth.inviteDone"));
    else if (q.get("reset")) setInfo(t("auth.resetDone"));
  }, [t]);

  async function login(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await api.post<LoginAnswer>("/admin/auth/login", { email, password });
      if ("token" in res) {
        // trusted device: no code needed
        setEntering(true);
        signIn(res.token, res.admin);
        setTimeout(() => router.replace("/overview"), 700);
        return;
      }
      pendingStore.set({ challenge: res.challenge, email_hint: res.email_hint, expires_in: res.expires_in, dev_code: res.dev_code });
      router.push("/verify");
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  }

  if (entering) return <LogoLoader />;

  return (
    <AuthLayout title={t("auth.title")} subtitle={t("auth.subtitle")}>
      <form onSubmit={login} className="flex flex-col gap-4">
        {info && <Alert kind="info">{info}</Alert>}
        <TextInput label={t("auth.email")} type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required autoFocus />
        <TextInput
          label={t("auth.password")}
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
        <Link href="/forgot-password" className="-mt-1 self-end text-[14px] font-semibold text-brand hover:underline">
          {t("auth.forgot")}
        </Link>
        {error && <Alert>{error}</Alert>}
        <Button type="submit" loading={busy} className="mt-1">
          {t("auth.login")}
        </Button>
      </form>
    </AuthLayout>
  );
}
