"use client";

import { useMemo, useState } from "react";
import { Eye, EyeOff, ShieldAlert, ShieldCheck, ShieldQuestion, Save } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ProgressBar } from "@/components/ui/progress-bar";
import { ScoreGauge } from "@/components/charts/score-gauge";
import { CrackTimeChart } from "@/components/charts/crack-time-chart";
import { analyzePasswordStrength } from "@/lib/security/strength-engine";
import { formatNumber } from "@/lib/utils";
import { useAuth } from "@/components/providers/auth-provider";

const severityIcon = {
  critical: <ShieldAlert size={15} className="text-[#EF4444]" />,
  warning: <ShieldQuestion size={15} className="text-[#F59E0B]" />,
  info: <ShieldQuestion size={15} className="text-[#00C2A8]" />,
  positive: <ShieldCheck size={15} className="text-[#16C784]" />,
};

const severityTone = {
  critical: "critical",
  warning: "warning",
  info: "info",
  positive: "success",
} as const;

export default function StrengthPage() {
  const { user } = useAuth();
  const [password, setPassword] = useState("");
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [visible, setVisible] = useState(false);
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved">("idle");

  const report = useMemo(
    () => analyzePasswordStrength(password, { email, username }),
    [password, email, username],
  );

  const handleSave = async () => {
    setSaveState("saving");
    try {
      await fetch("/api/strength/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password, email, username }),
      });
      setSaveState("saved");
      setTimeout(() => setSaveState("idle"), 2000);
    } catch {
      setSaveState("idle");
    }
  };

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        eyebrow="Module 01"
        title="Password Strength Engine"
        description="A zxcvbn-powered pattern analysis engine layered with dictionary, keyboard, leetspeak, date, phone and PII checks. Everything runs client-side — your password never leaves the browser unless you explicitly save an audit."
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardHeader>
            <div>
              <CardTitle>Analyze a password</CardTitle>
              <CardDescription>Optionally add email/username to detect personal-info inclusion.</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="pw">Password</Label>
              <div className="relative">
                <Input
                  id="pw"
                  type={visible ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Type a password to analyze…"
                  className="mono pr-10"
                  autoComplete="off"
                  spellCheck={false}
                />
                <button
                  type="button"
                  onClick={() => setVisible((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#808080] hover:text-[#F5F5F5]"
                  aria-label="Toggle password visibility"
                >
                  {visible ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label htmlFor="email">Email (optional)</Label>
                <Input id="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@company.com" />
              </div>
              <div>
                <Label htmlFor="username">Username (optional)</Label>
                <Input id="username" value={username} onChange={(e) => setUsername(e.target.value)} placeholder="jdoe" />
              </div>
            </div>

            <div className="flex items-center justify-between pt-2">
              <div className="flex items-center gap-2 text-xs text-[#808080]">
                <span className="mono">{password.length}</span> characters ·{" "}
                <span className="mono">{report.charset.poolSize}</span> charset pool
              </div>
              {user && (
                <Button size="sm" variant="secondary" onClick={handleSave} disabled={!password || saveState === "saving"}>
                  <Save size={14} /> {saveState === "saved" ? "Saved to history" : saveState === "saving" ? "Saving…" : "Save to audit history"}
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardContent className="flex flex-col items-center justify-center py-6">
            <ScoreGauge score={report.score} color={report.color} />
            <Badge tone={severityTone[report.color === "critical" ? "critical" : report.color === "warning" ? "warning" : report.color === "info" ? "info" : "positive"]} className="mt-1">
              {report.label}
            </Badge>
            <div className="mt-5 grid w-full grid-cols-2 gap-3 text-center">
              <div className="rounded-lg border border-[#2A2A2A] bg-[#1C1C1C] p-3">
                <p className="mono text-lg font-semibold text-[#F5F5F5]">{report.entropyBits.toFixed(1)}</p>
                <p className="text-[10px] uppercase tracking-wide text-[#808080]">pool entropy (bits)</p>
              </div>
              <div className="rounded-lg border border-[#2A2A2A] bg-[#1C1C1C] p-3">
                <p className="mono text-lg font-semibold text-[#F5F5F5]">{report.effectiveEntropyBits.toFixed(1)}</p>
                <p className="text-[10px] uppercase tracking-wide text-[#808080]">effective entropy (bits)</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle>Detected weaknesses & strengths</CardTitle>
          </CardHeader>
          <CardContent>
            {report.weaknesses.length === 0 ? (
              <p className="py-8 text-center text-sm text-[#808080]">Start typing to see a full breakdown.</p>
            ) : (
              <ul className="space-y-2.5">
                {report.weaknesses.map((w) => (
                  <li key={w.id} className="flex items-start gap-3 rounded-lg border border-[#2A2A2A] bg-[#1C1C1C] p-3">
                    <span className="mt-0.5">{severityIcon[w.severity]}</span>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#F5F5F5]">{w.title}</p>
                      <p className="mt-0.5 text-xs leading-relaxed text-[#BDBDBD]">{w.detail}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            {report.suggestions.length > 0 && password.length > 0 && (
              <div className="mt-4 rounded-lg border border-[#D4FF3F]/20 bg-[#D4FF3F]/5 p-3">
                <p className="text-xs font-medium text-[#D4FF3F]">Suggestions</p>
                <ul className="mt-1.5 space-y-1 text-xs text-[#BDBDBD]">
                  {report.suggestions.map((s, i) => (
                    <li key={i}>• {s}</li>
                  ))}
                </ul>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Character composition</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {[
              { label: "Lowercase", active: report.charset.lower },
              { label: "Uppercase", active: report.charset.upper },
              { label: "Digits", active: report.charset.digits },
              { label: "Symbols", active: report.charset.symbols },
              { label: "Unicode", active: report.charset.unicode },
            ].map((c) => (
              <div key={c.label} className="flex items-center justify-between text-sm">
                <span className="text-[#BDBDBD]">{c.label}</span>
                <Badge tone={c.active ? "success" : "neutral"}>{c.active ? "Present" : "Absent"}</Badge>
              </div>
            ))}
            <div className="pt-2">
              <p className="mb-1 text-xs text-[#808080]">Overall score</p>
              <ProgressBar value={report.score} color={report.color} />
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="mt-6">
        <CardHeader>
          <CardTitle>Estimated crack time by attack scenario</CardTitle>
          <CardDescription>
            Based on {formatNumber(report.guesses)} estimated guesses required (effective entropy, not theoretical maximum).
          </CardDescription>
        </CardHeader>
        <CardContent>
          <CrackTimeChart estimates={report.crackTimes} />
        </CardContent>
      </Card>
    </div>
  );
}
