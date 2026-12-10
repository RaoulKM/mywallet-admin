"use client";

import QRCode from "qrcode";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AuthLayout } from "@/components/AuthLayout";
import { LogoLoader } from "@/components/brand";
import { Alert, Button, DigitsInput, TextInput } from "@/components/ui";
import { useI18n } from "@/i18n/I18nProvider";
import { api, ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type { Admin } from "@/lib/types";

interface LoginAnswer {
  two_factor_required?: boolean;
  two_factor_setup_required?: boolean;
  challenge: string;
  secret?: string;
  otpauth_url?: string;
}

export default function LoginPage() {
  const { t, errorMessage } = useI18n();
  const { admin, signIn } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [step, setStep] = useState<LoginAnswer | null>(null);
  const [qr, setQr] = useState("");
  const [code, setCode] = useState("");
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
  }, [t]);

  useEffect(() => {
    if (step?.otpauth_url) QRCode.toDataURL(step.otpauth_url, { margin: 1, width: 220, color: { dark: "#062F1E" } }).then(setQr);
  }, [step]);

  async function login(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      setStep(await api.post<LoginAnswer>("/admin/auth/login", { email, password }));
      setCode("");
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function verify(value = code) {
    if (!step || value.length !== 6) return;
    setBusy(true);
    setError("");
    try {
      const res = await api.post<{ token: string; admin: Admin }>("/admin/auth/two-factor", { challenge: step.challenge, code: value });
      setEntering(true);
      signIn(res.token, res.admin);
      setTimeout(() => router.replace("/overview"), 800);
    } catch (err) {
      if (err instanceof ApiError && err.code === "CHALLENGE_EXPIRED") setStep(null);
      setError(errorMessage(err));
      setCode("");
      setBusy(false);
    }
  }

  if (entering) return <LogoLoader />;

  if (step) {
    const setup = !!step.two_factor_setup_required;
    return (
      <AuthLayout title={setup ? t("auth.setupTitle") : t("auth.twoFactorTitle")} subtitle={setup ? t("auth.setupText") : t("auth.twoFactorText")}>
        <form
          className="flex flex-col gap-5"
          onSubmit={(e) => {
            e.preventDefault();
            verify();
          }}
        >
          {setup && (
            <div className="flex flex-col items-center gap-3 rounded-2xl border border-line p-5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {qr && <img src={qr} alt="QR code" width={220} height={220} />}
              <span className="text-[13px] text-muted">{t("auth.setupKey")}</span>
              <code className="rounded-lg bg-field px-3 py-2 font-mono text-[13px] break-all">{step.secret}</code>
            </div>
          )}
          <DigitsInput length={6} value={code} onChange={setCode} label={t("auth.code")} autoFocus error={!!error} onComplete={verify} />
          {error && <Alert>{error}</Alert>}
          <Button type="submit" loading={busy} disabled={code.length !== 6}>
            {t("auth.verify")}
          </Button>
          <Button type="button" variant="ghost" onClick={() => setStep(null)}>
            {t("auth.restart")}
          </Button>
        </form>
      </AuthLayout>
    );
  }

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
        {error && <Alert>{error}</Alert>}
        <Button type="submit" loading={busy} className="mt-2">
          {t("auth.login")}
        </Button>
      </form>
    </AuthLayout>
  );
}
