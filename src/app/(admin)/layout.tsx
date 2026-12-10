"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { AdminShell } from "@/components/AdminShell";
import { LogoLoader } from "@/components/brand";
import { useAuth } from "@/lib/auth";

export default function AdminGroupLayout({ children }: { children: React.ReactNode }) {
  const { admin, ready } = useAuth();
  const router = useRouter();
  useEffect(() => {
    if (ready && !admin) router.replace("/login");
  }, [ready, admin, router]);
  if (!ready || !admin) return <LogoLoader />;
  return <AdminShell>{children}</AdminShell>;
}
