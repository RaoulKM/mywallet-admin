"use client";

import Link from "next/link";
import { useState } from "react";
import { AuthLayout } from "@/components/AuthLayout";
import { Alert, Button, TextInput } from "@/components/ui";
import { useI18n } from "@/i18n/I18nProvider";
import { api } from "@/lib/api";

export default function ForgotPasswordPage() {
  const { t, errorMessage } = useI18n();
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [devUrl, setDevUrl] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await api.post<{ message: string; dev_url?: string }>("/admin/auth/password/forgot", { email });
      setSent(true);
      // in dev the API returns the link; keep only its path+query so it opens in this app
      if (res.dev_url) {
        const u = new URL(res.dev_url);
        setDevUrl(u.pathname + u.search);
      }
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout title={t("auth.forgotTitle")} subtitle={t("auth.forgotText")}>
      {sent ? (
        <div className="flex flex-col gap-4">
          <Alert kind="success">{t("auth.linkSent")}</Alert>
          {devUrl && (
            <Link href={devUrl} className="text-[14px] font-semibold text-brand underline">
              {t("auth.devLink")}
            </Link>
          )}
          <Link href="/login" className="text-[14px] font-semibold text-muted hover:text-ink">
            {t("auth.backToLogin")}
          </Link>
        </div>
      ) : (
        <form onSubmit={submit} className="flex flex-col gap-4">
          <TextInput label={t("auth.email")} type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required autoFocus />
          {error && <Alert>{error}</Alert>}
          <Button type="submit" loading={busy}>
            {t("auth.sendLink")}
          </Button>
          <Link href="/login" className="self-center text-[14px] font-semibold text-muted hover:text-ink">
            {t("auth.backToLogin")}
          </Link>
        </form>
      )}
    </AuthLayout>
  );
}
