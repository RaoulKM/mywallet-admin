"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AuthLayout } from "@/components/AuthLayout";
import { Alert, Button, TextInput } from "@/components/ui";
import { useI18n } from "@/i18n/I18nProvider";
import { api, ApiError } from "@/lib/api";

/** Opened from the link an administrator receives: /invitation?token=… */
export default function InvitationPage() {
  const { t, errorMessage } = useI18n();
  const router = useRouter();
  const [token, setToken] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [fields, setFields] = useState<Record<string, string[]>>({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setToken(new URLSearchParams(window.location.search).get("token") ?? "");
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (password !== confirm) return setError(t("auth.passwordMismatch"));
    setBusy(true);
    try {
      await api.post("/admin/auth/invitation/accept", { token, name, password, password_confirmation: confirm });
      router.replace("/login?activated=1");
    } catch (err) {
      if (err instanceof ApiError) setFields(err.fields);
      setError(errorMessage(err));
      setBusy(false);
    }
  }

  return (
    <AuthLayout title={t("auth.inviteTitle")} subtitle={t("auth.inviteText")}>
      <form onSubmit={submit} className="flex flex-col gap-4">
        <TextInput label={t("auth.name")} value={name} onChange={(e) => setName(e.target.value)} required autoComplete="name" error={fields.name?.[0]} />
        <TextInput
          label={t("auth.password")}
          type="password"
          minLength={10}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          autoComplete="new-password"
          error={fields.password?.[0]}
        />
        <TextInput
          label={t("auth.passwordConfirm")}
          type="password"
          minLength={10}
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          required
          autoComplete="new-password"
        />
        {error && <Alert>{error}</Alert>}
        <Button type="submit" loading={busy} disabled={!token}>
          {t("auth.activate")}
        </Button>
      </form>
    </AuthLayout>
  );
}
