"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { useAuth } from "@/components/providers/auth-provider";
import { AuthUnavailableNotice } from "@/components/auth/auth-unavailable-notice";
import { Button } from "@/components/ui/button";

export function AuthGate({ children }: { children: ReactNode }) {
  const { user, isLoading, authAvailable, authStatusLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && !user && authAvailable) {
      router.replace("/login");
    }
  }, [user, isLoading, authAvailable, router]);

  if (isLoading || authStatusLoading) {
    return <div className="py-20 text-center text-sm text-[#808080]">Loading session…</div>;
  }

  if (!authAvailable) {
    return (
      <div className="mx-auto max-w-lg py-20 text-center">
        <AuthUnavailableNotice className="text-left" />
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link href="/strength">
            <Button variant="secondary" size="sm">Strength Engine</Button>
          </Link>
          <Link href="/">
            <Button variant="outline" size="sm">Back to home</Button>
          </Link>
        </div>
      </div>
    );
  }

  if (!user) return null;

  return children;
}
