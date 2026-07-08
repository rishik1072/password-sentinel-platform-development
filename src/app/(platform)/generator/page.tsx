"use client";

import { useMemo, useState } from "react";
import { Copy, RefreshCw, Wand2 } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  DEFAULT_GENERATOR_OPTIONS,
  generatePassword,
  POLICY_TEMPLATES,
  type GeneratorMode,
  type GeneratorOptions,
} from "@/lib/generator/generator";
import { analyzePasswordStrength } from "@/lib/security/strength-engine";

const MODES: { id: GeneratorMode; label: string }[] = [
  { id: "random", label: "Random" },
  { id: "pronounceable", label: "Pronounceable" },
  { id: "memorable", label: "Memorable" },
  { id: "diceware", label: "Diceware" },
  { id: "passphrase", label: "Passphrase" },
  { id: "pin", label: "PIN" },
];

export default function GeneratorPage() {
  const [opts, setOpts] = useState<GeneratorOptions>(DEFAULT_GENERATOR_OPTIONS);
  const [generated, setGenerated] = useState(() => generatePassword(DEFAULT_GENERATOR_OPTIONS));
  const [copied, setCopied] = useState(false);

  const report = useMemo(() => analyzePasswordStrength(generated.value), [generated.value]);

  const regenerate = () => setGenerated(generatePassword(opts));

  const copy = async () => {
    await navigator.clipboard.writeText(generated.value);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        eyebrow="Module 11"
        title="Password Generator"
        description="Cryptographically secure password generation with random, pronounceable, diceware, passphrase, and PIN modes. Runs entirely in your browser."
        actions={
          <Button onClick={regenerate}>
            <RefreshCw size={15} /> Regenerate
          </Button>
        }
      />

      <Card className="mb-6">
        <CardContent className="py-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="mono break-all text-lg font-medium text-[#F5F5F5]">{generated.value}</p>
            <div className="flex shrink-0 gap-2">
              <Button variant="secondary" size="sm" onClick={copy}>
                <Copy size={14} /> {copied ? "Copied!" : "Copy"}
              </Button>
              <Badge tone={report.score >= 70 ? "success" : report.score >= 40 ? "warning" : "critical"}>{report.score}/100</Badge>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle>Mode & options</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {MODES.map((m) => (
                <Button key={m.id} size="sm" variant={opts.mode === m.id ? "primary" : "secondary"} onClick={() => setOpts({ ...opts, mode: m.id })}>
                  {m.label}
                </Button>
              ))}
            </div>

            <div>
              <Label htmlFor="gen-len">{opts.mode === "pin" ? "Digits" : opts.mode === "diceware" || opts.mode === "passphrase" ? "Word count" : "Length"}</Label>
              <Input
                id="gen-len"
                type="number"
                min={4}
                max={64}
                value={opts.length}
                onChange={(e) => setOpts({ ...opts, length: Number(e.target.value) })}
              />
            </div>

            {opts.mode === "random" && (
              <div className="space-y-2">
                {(["useUpper", "useLower", "useDigits", "useSymbols", "excludeAmbiguous"] as const).map((key) => (
                  <label key={key} className="flex items-center gap-2 text-sm text-[#BDBDBD]">
                    <input type="checkbox" checked={opts[key]} onChange={(e) => setOpts({ ...opts, [key]: e.target.checked })} className="accent-[#D4FF3F]" />
                    {key === "useUpper" && "Uppercase"}
                    {key === "useLower" && "Lowercase"}
                    {key === "useDigits" && "Digits"}
                    {key === "useSymbols" && "Symbols"}
                    {key === "excludeAmbiguous" && "Exclude ambiguous (il1LoO0)"}
                  </label>
                ))}
              </div>
            )}

            <div>
              <p className="mb-2 text-xs font-medium uppercase tracking-wide text-[#808080]">Policy templates</p>
              <div className="flex flex-wrap gap-2">
                {Object.keys(POLICY_TEMPLATES).map((key) => (
                  <Button
                    key={key}
                    size="sm"
                    variant="outline"
                    onClick={() => setOpts({ ...DEFAULT_GENERATOR_OPTIONS, ...POLICY_TEMPLATES[key] })}
                  >
                    {key}
                  </Button>
                ))}
              </div>
            </div>

            <Button className="w-full" onClick={regenerate}>
              <Wand2 size={15} /> Generate
            </Button>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Strength preview</CardTitle>
            <CardDescription>{report.label} — {report.effectiveEntropyBits.toFixed(1)} bits effective entropy</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2">
              {report.weaknesses.slice(0, 6).map((w) => (
                <li key={w.id} className="rounded-lg border border-[#2A2A2A] bg-[#1C1C1C] px-3 py-2 text-xs text-[#BDBDBD]">
                  <span className="font-medium text-[#F5F5F5]">{w.title}</span> — {w.detail}
                </li>
              ))}
              {report.weaknesses.length === 0 && (
                <li className="text-sm text-[#16C784]">No weaknesses detected for this generated password.</li>
              )}
            </ul>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
