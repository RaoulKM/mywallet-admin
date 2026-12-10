"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { LogoLoader } from "@/components/brand";
import { useAuth } from "@/lib/auth";

export default function Index() {
  const { admin, ready } = useAuth();
  const router = useRouter();
  useEffect(() => {
    if (ready) router.replace(admin ? "/overview" : "/login");
  }, [ready, admin, router]);
  return <LogoLoader />;
}
