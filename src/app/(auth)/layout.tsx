"use client";

import { LogoLoader } from "@/components/brand";
import { useAuth } from "@/lib/auth";

export default function AuthGroupLayout({ children }: { children: React.ReactNode }) {
  const { ready } = useAuth();
  if (!ready) return <LogoLoader />;
  return <>{children}</>;
}
