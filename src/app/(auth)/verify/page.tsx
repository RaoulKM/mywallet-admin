"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AuthLayout } from "@/components/AuthLayout";
import { LogoLoader } from "@/components/brand";
import { IconShield } from "@/components/icons";
import { Alert, Button, DigitsInput, Toggle } from "@/components/ui";
import { useI18n } from "@/i18n/I18nProvider";
import { api, ApiError, deviceStore, pendingStore, type PendingVerification } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type { Admin } from "@/lib/types";

const RESEND_DELAY = 60;

/** Verification page: the 6-digit code sent by e-mail after e-mail + password. */
export default function VerifyPage() {
  const { t, errorMessage } = useI18n();
  const { signIn } = useAuth();
  const router = useRouter();
  const [pending, setPending] = useState<PendingVerification | null>(null);
  const [code, setCode] = useState("");
  const [trust, setTrust] = useState(true);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [busy, setBusy] = useState(false);
  const [entering, setEntering] = useState(false);
  const [wait, setWait] = useState(RESEND_DELAY);

  useEffect(() => {
    const p = pendingStore.get();
    if (!p) router.replace("/login");
    // eslint-disable-next-line react-hooks/set-state-in-effect
    else setPending(p);
  }, [router]);

  useEffect(() => {
    if (wait <= 0) return;
    const id = window.setTimeout(() => setWait((w) => w - 1), 1000);
    return () => window.clearTimeout(id);
  }, [wait]);

  async function verify(value = code) {
    if (!pending || value.length !== 6) return;
    setBusy(true);
    setError("");
    try {
      const res = await api.post<{ token: string; admin: Admin; device_token?: string }>("/admin/auth/verify", {
        challenge: pending.challenge,
        code: value,
        trust_device: trust,
      });
      if (res.device_token) deviceStore.set(res.device_token);
      pendingStore.clear();
      setEntering(true);
      signIn(res.token, res.admin);
      setTimeout(() => router.replace("/overview"), 700);
    } catch (err) {
      if (err instanceof ApiError && err.code === "CHALLENGE_EXPIRED") {
        pendingStore.clear();
        router.replace("/login?expired=1");
        return;
      }
      setError(errorMessage(err));
      setCode("");
      setBusy(false);
    }
  }

  async function resend() {
    if (!pending || wait > 0) return;
    setError("");
    try {
      const res = await api.post<{ message: string; dev_code?: string }>("/admin/auth/verify/resend", { challenge: pending.challenge });
      const next = { ...pending, dev_code: res.dev_code };
      pendingStore.set(next);
      setPending(next);
      setInfo(t("auth.resent"));
      setWait(RESEND_DELAY);
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  if (entering || !pending) return <LogoLoader />;

  return (
    <AuthLayout title={t("auth.verifyTitle")} subtitle={t("auth.verifyText", { email: pending.email_hint })}>
      <form
        className="flex flex-col gap-5"
        onSubmit={(e) => {
          e.preventDefault();
          verify();
        }}
      >
        <div className="flex items-center gap-3 rounded-2xl bg-brand-soft px-4 py-3 text-[14px] font-semibold text-brand">
          <IconShield size={20} />
          {pending.email_hint}
        </div>
        {pending.dev_code && <Alert kind="warning">{t("auth.devCode", { code: pending.dev_code })}</Alert>}
        {info && <Alert kind="success">{info}</Alert>}
        <DigitsInput length={6} value={code} onChange={setCode} label={t("auth.code")} autoFocus error={!!error} onComplete={verify} />
        <div className="rounded-2xl border border-line p-4">
          <Toggle checked={trust} onChange={setTrust} label={t("auth.trustDevice")} description={t("auth.trustDeviceHint")} />
        </div>
        {error && <Alert>{error}</Alert>}
        <Button type="submit" loading={busy} disabled={code.length !== 6}>
          {t("auth.verify")}
        </Button>
        <div className="flex items-center justify-between text-[14px] font-semibold">
          <button type="button" onClick={resend} disabled={wait > 0} className="text-brand hover:underline disabled:text-muted disabled:no-underline">
            {wait > 0 ? t("auth.resendIn", { s: wait }) : t("auth.resend")}
          </button>
          <Link
            href="/login"
            onClick={() => pendingStore.clear()}
            className="text-muted hover:text-ink"
          >
            {t("auth.backToLogin")}
          </Link>
        </div>
      </form>
    </AuthLayout>
  );
}
