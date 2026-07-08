"use client";

import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Loader2, Radar, Mail, KeyRound } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { PasswordBreachResult, AccountBreachResult } from "@/lib/breach/hibp";

type Tab = "password" | "account";

const riskTone = {
  critical: "critical",
  high: "critical",
  medium: "warning",
  low: "info",
  none: "success",
  unknown: "neutral",
} as const;

export default function BreachIntelligencePage() {
  const [tab, setTab] = useState<Tab>("password");
  const [password, setPassword] = useState("");
  const [email, setEmail] = useState("");

  const passwordMutation = useMutation({
    mutationFn: async (value: string) => {
      const res = await fetch("/api/breach/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: value }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Breach check failed");
      return data.result as PasswordBreachResult;
    },
  });

  const accountMutation = useMutation({
    mutationFn: async (value: string) => {
      const res = await fetch("/api/breach/account", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: value }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Account breach check failed");
      return data.result as AccountBreachResult;
    },
  });

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        eyebrow="Module 05"
        title="Breach Intelligence"
        description="Query Have I Been Pwned using k-anonymity for passwords (only the first 5 SHA-1 hex chars leave the server) and live account breach data when HIBP_API_KEY is configured."
      />

      <div className="mb-6 flex gap-2">
        <Button variant={tab === "password" ? "primary" : "secondary"} size="sm" onClick={() => setTab("password")}>
          <KeyRound size={14} /> Password check
        </Button>
        <Button variant={tab === "account" ? "primary" : "secondary"} size="sm" onClick={() => setTab("account")}>
          <Mail size={14} /> Account check
        </Button>
      </div>

      {tab === "password" ? (
        <Card>
          <CardHeader>
            <CardTitle>Password breach lookup</CardTitle>
            <CardDescription>Checks against 850M+ known compromised passwords via HIBP Pwned Passwords range API.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="breach-pw">Password</Label>
              <Input id="breach-pw" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Enter password to check…" autoComplete="off" />
            </div>
            <Button onClick={() => passwordMutation.mutate(password)} disabled={!password || passwordMutation.isPending}>
              {passwordMutation.isPending ? <Loader2 size={15} className="animate-spin" /> : <Radar size={15} />}
              Check breach exposure
            </Button>

            {passwordMutation.error && (
              <p className="rounded-lg bg-[#EF4444]/10 px-3 py-2 text-sm text-[#EF4444]">{(passwordMutation.error as Error).message}</p>
            )}

            {passwordMutation.data && (
              <div className="rounded-lg border border-[#2A2A2A] bg-[#1C1C1C] p-4">
                <div className="flex items-center gap-2">
                  <Badge tone={riskTone[passwordMutation.data.riskLevel]}>{passwordMutation.data.riskLevel}</Badge>
                  {passwordMutation.data.pwned ? (
                    <p className="text-sm text-[#EF4444]">Found in {passwordMutation.data.count.toLocaleString()} breach records</p>
                  ) : (
                    <p className="text-sm text-[#16C784]">Not found in known breach corpus</p>
                  )}
                </div>
                <p className="mt-2 text-xs text-[#808080]">Hash prefix sent: {passwordMutation.data.hashPrefix}… (k-anonymity)</p>
              </div>
            )}
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Account breach lookup</CardTitle>
            <CardDescription>Requires HIBP_API_KEY. Returns verified breach records associated with an email address.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="breach-email">Email address</Label>
              <Input id="breach-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@company.com" />
            </div>
            <Button onClick={() => accountMutation.mutate(email)} disabled={!email || accountMutation.isPending}>
              {accountMutation.isPending ? <Loader2 size={15} className="animate-spin" /> : <Radar size={15} />}
              Check account breaches
            </Button>

            {accountMutation.error && (
              <p className="rounded-lg bg-[#EF4444]/10 px-3 py-2 text-sm text-[#EF4444]">{(accountMutation.error as Error).message}</p>
            )}

            {accountMutation.data && (
              <div className="space-y-3">
                {!accountMutation.data.available ? (
                  <p className="rounded-lg border border-[#F59E0B]/30 bg-[#F59E0B]/10 px-3 py-2 text-sm text-[#F59E0B]">{accountMutation.data.reason}</p>
                ) : accountMutation.data.breachCount === 0 ? (
                  <p className="rounded-lg border border-[#16C784]/30 bg-[#16C784]/10 px-3 py-2 text-sm text-[#16C784]">No breaches found for this email.</p>
                ) : (
                  <>
                    <p className="text-sm text-[#F5F5F5]">
                      Found in <span className="font-semibold text-[#EF4444]">{accountMutation.data.breachCount}</span> breach{accountMutation.data.breachCount !== 1 ? "es" : ""}
                    </p>
                    <ul className="space-y-2">
                      {accountMutation.data.breaches.map((b) => (
                        <li key={b.name} className="rounded-lg border border-[#2A2A2A] bg-[#1C1C1C] p-3">
                          <div className="flex items-center justify-between">
                            <p className="text-sm font-medium text-[#F5F5F5]">{b.title}</p>
                            <Badge tone={b.isSensitive ? "critical" : "warning"}>{b.breachDate}</Badge>
                          </div>
                          <p className="mt-1 text-xs text-[#808080]">{b.domain} · {b.pwnCount.toLocaleString()} accounts</p>
                          <p className="mt-1 text-xs text-[#BDBDBD]">{b.dataClasses.join(", ")}</p>
                        </li>
                      ))}
                    </ul>
                  </>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
