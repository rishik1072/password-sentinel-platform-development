"use client";

import { useMemo, useState } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { analyzePasswordStrength } from "@/lib/security/strength-engine";
import { analyzeCharset } from "@/lib/security/patterns";
import { CrackTimeChart } from "@/components/charts/crack-time-chart";
import { EChart } from "@/components/charts/echart";
import { formatNumber } from "@/lib/utils";

export default function EntropyPage() {
  const [password, setPassword] = useState("Tr0ub4dor&3Correct");
  const report = useMemo(() => analyzePasswordStrength(password), [password]);
  const charset = useMemo(() => analyzeCharset(password), [password]);

  const growthData = useMemo(() => {
    const lengths = Array.from({ length: 17 }, (_, i) => 6 + i);
    return lengths.map((len) => ({ len, bits: len * Math.log2(Math.max(charset.poolSize, 2)) }));
  }, [charset.poolSize]);

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        eyebrow="Module 02"
        title="Password Entropy Calculator"
        description="Entropy measures unpredictability in bits — each extra bit doubles the guesses an attacker needs. We show both theoretical pool entropy (charset^length) and effective entropy (accounting for real-world patterns)."
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle>Input</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="pw">Password</Label>
              <Input id="pw" className="mono" value={password} onChange={(e) => setPassword(e.target.value)} spellCheck={false} />
            </div>
            <div className="space-y-2 text-sm">
              <Row label="Length" value={`${password.length} chars`} />
              <Row label="Charset pool" value={`${charset.poolSize} symbols`} />
              <Row label="Pool entropy" value={`${report.entropyBits.toFixed(1)} bits`} />
              <Row label="Effective entropy" value={`${report.effectiveEntropyBits.toFixed(1)} bits`} />
              <Row label="Estimated guesses" value={formatNumber(report.guesses)} />
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Entropy: theoretical vs. effective</CardTitle>
            <CardDescription>
              The gap between these two bars is exactly what dictionary words, patterns and PII inclusion cost you —
              real attackers use guess-optimized cracking, not blind brute force.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <EChart
              height={220}
              option={{
                grid: { left: 16, right: 24, top: 20, bottom: 30, containLabel: true },
                xAxis: { type: "value", axisLabel: { color: "#808080" }, splitLine: { lineStyle: { color: "#1C1C1C" } } },
                yAxis: {
                  type: "category",
                  data: ["Effective entropy", "Theoretical pool entropy"],
                  axisLabel: { color: "#BDBDBD" },
                  axisLine: { lineStyle: { color: "#2A2A2A" } },
                },
                series: [
                  {
                    type: "bar",
                    barWidth: 28,
                    data: [
                      { value: Number(report.effectiveEntropyBits.toFixed(1)), itemStyle: { color: "#D4FF3F", borderRadius: [0, 4, 4, 0] } },
                      { value: Number(report.entropyBits.toFixed(1)), itemStyle: { color: "#2A2A2A", borderRadius: [0, 4, 4, 0] } },
                    ],
                  },
                ],
              }}
            />
          </CardContent>
        </Card>
      </div>

      <Card className="mt-6">
        <CardHeader>
          <CardTitle>Entropy growth by length</CardTitle>
          <CardDescription>Using the current password&apos;s detected charset pool of {charset.poolSize} symbols.</CardDescription>
        </CardHeader>
        <CardContent>
          <EChart
            height={280}
            option={{
              grid: { left: 16, right: 24, top: 20, bottom: 30, containLabel: true },
              xAxis: {
                type: "category",
                data: growthData.map((d) => d.len),
                name: "length",
                nameTextStyle: { color: "#808080" },
                axisLabel: { color: "#808080" },
                axisLine: { lineStyle: { color: "#2A2A2A" } },
              },
              yAxis: { type: "value", name: "bits", nameTextStyle: { color: "#808080" }, axisLabel: { color: "#808080" }, splitLine: { lineStyle: { color: "#1C1C1C" } } },
              series: [
                {
                  type: "line",
                  smooth: true,
                  symbol: "circle",
                  symbolSize: 6,
                  lineStyle: { color: "#00C2A8", width: 2 },
                  itemStyle: { color: "#00C2A8" },
                  areaStyle: { color: "rgba(0,194,168,0.08)" },
                  data: growthData.map((d) => Number(d.bits.toFixed(1))),
                  markLine: {
                    silent: true,
                    symbol: "none",
                    lineStyle: { color: "#F59E0B", type: "dashed" },
                    data: [{ yAxis: 80, label: { formatter: "Strong (80 bits)", color: "#F59E0B" } }],
                  },
                },
              ],
            }}
          />
        </CardContent>
      </Card>

      <Card className="mt-6">
        <CardHeader>
          <CardTitle>Cracking estimate by attack scenario</CardTitle>
          <CardDescription>Computed from effective entropy across five realistic adversary capability tiers.</CardDescription>
        </CardHeader>
        <CardContent>
          <CrackTimeChart estimates={report.crackTimes} />
        </CardContent>
      </Card>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between rounded-lg border border-[#2A2A2A] bg-[#1C1C1C] px-3 py-2">
      <span className="text-xs text-[#808080]">{label}</span>
      <span className="mono text-xs font-medium text-[#F5F5F5]">{value}</span>
    </div>
  );
}
