"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ShieldHalf } from "lucide-react";
import { useState } from "react";
import { loginSchema, type LoginInput } from "@/lib/validation/auth";
import { AUTH_UNAVAILABLE_CODE, AUTH_UNAVAILABLE_MESSAGE } from "@/lib/auth/messages";
import { Input, Label } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/components/providers/auth-provider";
import { AuthUnavailableNotice } from "@/components/auth/auth-unavailable-notice";

export default function LoginPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { authAvailable, authStatusLoading } = useAuth();
  const [serverError, setServerError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginInput>({ resolver: zodResolver(loginSchema) });

  const authDisabled = !authStatusLoading && !authAvailable;
  const showUnavailableNotice = authDisabled;

  const mutation = useMutation({
    mutationFn: async (input: LoginInput) => {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.code === AUTH_UNAVAILABLE_CODE) {
          throw new Error(AUTH_UNAVAILABLE_MESSAGE);
        }
        throw new Error(data.error ?? "Unable to sign in");
      }
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["auth", "me"] });
      router.push("/dashboard");
    },
    onError: (err: Error) => setServerError(err.message),
  });

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#090909] bg-grid px-4">
      <div className="w-full max-w-sm">
        <Link href="/" className="mb-8 flex items-center justify-center gap-2">
          <ShieldHalf size={22} className="text-[#D4FF3F]" />
          <span className="text-sm font-semibold">Password Sentinel</span>
        </Link>
        <div className="rounded-xl border border-[#2A2A2A] bg-[#151515] p-7">
          <h1 className="text-xl font-semibold text-[#F5F5F5]">Sign in</h1>
          <p className="mt-1 text-sm text-[#BDBDBD]">Access your dashboard, vault and audit history.</p>

          {showUnavailableNotice && <AuthUnavailableNotice className="mt-4" />}

          <form
            className="mt-6 space-y-4"
            onSubmit={handleSubmit((data) => {
              setServerError(null);
              mutation.mutate(data);
            })}
          >
            <div>
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" placeholder="you@company.com" disabled={authDisabled} {...register("email")} />
              {errors.email && <p className="mt-1 text-xs text-[#EF4444]">{errors.email.message}</p>}
            </div>
            <div>
              <Label htmlFor="password">Password</Label>
              <Input id="password" type="password" placeholder="••••••••••••" disabled={authDisabled} {...register("password")} />
              {errors.password && <p className="mt-1 text-xs text-[#EF4444]">{errors.password.message}</p>}
            </div>
            {serverError && !authDisabled && (
              <p className="rounded-lg bg-[#EF4444]/10 px-3 py-2 text-xs text-[#EF4444]">{serverError}</p>
            )}
            <Button type="submit" className="w-full" disabled={authDisabled || mutation.isPending}>
              {mutation.isPending ? "Signing in…" : "Sign in"}
            </Button>
          </form>
        </div>
        <p className="mt-5 text-center text-sm text-[#808080]">
          Don&apos;t have an account?{" "}
          <Link href="/register" className="text-[#D4FF3F] hover:underline">
            Create one
          </Link>
        </p>
      </div>
    </div>
  );
}
