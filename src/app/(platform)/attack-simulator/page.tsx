"use client";

import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Boxes, Loader2 } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { EChart } from "@/components/charts/echart";
import type { AttackResult } from "@/lib/attack-sim/simulator";

interface AttackSimResponse {
  results: AttackResult[];
  fastestSuccessful: AttackResult | null;
  zxcvbnScore: number;
}

export default function AttackSimulatorPage() {
  const [password, setPassword] = useState("password123");

  const mutation = useMutation({
    mutationFn: async (value: string) => {
      const res = await fetch("/api/attack-sim/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: value }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Simulation failed");
      return data as AttackSimResponse;
    },
  });

  const results = mutation.data?.results ?? [];

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        eyebrow="Module 06"
        title="Attack Simulator"
        description="Educational offline attack simulations — dictionary, rainbow table, mask, hybrid, and brute-force scenarios against a password. Illustrative only; never targets real systems."
        actions={
          <Button onClick={() => mutation.mutate(password)} disabled={!password || mutation.isPending}>
            {mutation.isPending ? <Loader2 size={15} className="animate-spin" /> : <Boxes size={15} />}
            Run simulations
          </Button>
        }
      />

      <Card>
        <CardHeader>
          <CardTitle>Target password</CardTitle>
          <CardDescription>Simulations run server-side against a curated corpus and representative GPU hash rates.</CardDescription>
        </CardHeader>
        <CardContent>
          <Label htmlFor="sim-pw">Password</Label>
          <Input id="sim-pw" className="mono mt-1" value={password} onChange={(e) => setPassword(e.target.value)} spellCheck={false} autoComplete="off" />
        </CardContent>
      </Card>

      {mutation.error && (
        <p className="mt-4 rounded-lg bg-[#EF4444]/10 px-3 py-2 text-sm text-[#EF4444]">{(mutation.error as Error).message}</p>
      )}

      {mutation.data && (
        <>
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Card>
              <CardContent className="py-4 text-center">
                <p className="text-2xl font-semibold text-[#F5F5F5]">{mutation.data.zxcvbnScore}/4</p>
                <p className="text-xs text-[#808080]">zxcvbn score</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="py-4 text-center">
                <p className="text-2xl font-semibold text-[#F5F5F5]">{results.filter((r) => r.recovered).length}/{results.length}</p>
                <p className="text-xs text-[#808080]">Attacks succeeded</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="py-4 text-center">
                <p className="text-sm font-semibold text-[#F5F5F5]">{mutation.data.fastestSuccessful?.label ?? "None"}</p>
                <p className="text-xs text-[#808080]">Fastest successful attack</p>
              </CardContent>
            </Card>
          </div>

          {results.length > 0 && (
            <Card className="mt-6">
              <CardHeader>
                <CardTitle>Time to recovery by attack type</CardTitle>
              </CardHeader>
              <CardContent>
                <EChart
                  height={280}
                  option={{
                    grid: { left: 16, right: 24, top: 20, bottom: 30, containLabel: true },
                    xAxis: { type: "category", data: results.map((r) => r.label), axisLabel: { color: "#808080", rotate: 15 }, axisLine: { lineStyle: { color: "#2A2A2A" } } },
                    yAxis: { type: "log", name: "seconds", axisLabel: { color: "#808080" }, splitLine: { lineStyle: { color: "#1C1C1C" } } },
                    series: [{
                      type: "bar",
                      data: results.map((r) => ({ value: Math.max(r.seconds, 0.001), itemStyle: { color: r.recovered ? "#EF4444" : "#D4FF3F", borderRadius: [4, 4, 0, 0] } })),
                    }],
                  }}
                />
              </CardContent>
            </Card>
          )}

          <div className="mt-6 grid grid-cols-1 gap-4">
            {results.map((result) => (
              <Card key={result.id}>
                <CardContent className="py-4">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-semibold text-[#F5F5F5]">{result.label}</p>
                        <Badge tone={result.recovered ? "critical" : "success"}>{result.recovered ? "Recovered" : "Resisted"}</Badge>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-[#BDBDBD]">{result.description}</p>
                      <p className="mt-2 text-xs text-[#808080]">{result.notes}</p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="mono text-sm font-medium text-[#F5F5F5]">{result.humanizedTime}</p>
                      <p className="text-[10px] text-[#808080]">{result.attempts.toLocaleString()} attempts</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
