"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AuthLayout } from "@/components/AuthLayout";
import { Alert, Button, TextInput } from "@/components/ui";
import { useI18n } from "@/i18n/I18nProvider";
import { api, ApiError } from "@/lib/api";

/** Opened from the e-mailed link: /reset-password?token=…&email=… */
export default function ResetPasswordPage() {
  const { t, errorMessage } = useI18n();
  const router = useRouter();
  const [token, setToken] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [fields, setFields] = useState<Record<string, string[]>>({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setToken(q.get("token") ?? "");
    setEmail(q.get("email") ?? "");
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setFields({});
    if (password !== confirm) return setError(t("auth.passwordMismatch"));
    setBusy(true);
    try {
      await api.post("/admin/auth/password/reset", { email, token, password, password_confirmation: confirm });
      router.replace("/login?reset=1");
    } catch (err) {
      if (err instanceof ApiError) setFields(err.fields);
      setError(errorMessage(err));
      setBusy(false);
    }
  }

  return (
    <AuthLayout title={t("auth.resetTitle")} subtitle={t("auth.resetText")}>
      <form onSubmit={submit} className="flex flex-col gap-4">
        <TextInput label={t("auth.email")} type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <TextInput
          label={t("auth.newPassword")}
          type="password"
          autoComplete="new-password"
          minLength={10}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={fields.password?.[0]}
          required
          autoFocus
        />
        <TextInput label={t("auth.passwordConfirm")} type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} required />
        {error && <Alert>{error}</Alert>}
        <Button type="submit" loading={busy} disabled={!token}>
          {t("auth.resetSave")}
        </Button>
        <Link href="/forgot-password" className="self-center text-[14px] font-semibold text-muted hover:text-ink">
          {t("auth.forgot")}
        </Link>
      </form>
    </AuthLayout>
  );
}
