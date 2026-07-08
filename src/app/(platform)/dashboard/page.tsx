"use client";

import type { ComponentType } from "react";
import { useQuery } from "@tanstack/react-query";
import { Activity, ShieldCheck, Vault, FileSearch } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { AuthGate } from "@/components/layout/auth-gate";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ScoreGauge } from "@/components/charts/score-gauge";
import { EChart } from "@/components/charts/echart";
import { Skeleton } from "@/components/ui/skeleton";

interface DashboardSummary {
  overallScore: number;
  vault: {
    totalItems: number;
    avgScore: number;
    weakItems: number;
    strongItems: number;
    reusedPasswordCount: number;
    scoreBuckets: { bucket: string; count: number }[];
  };
  audits: Array<{ id: string; fileName: string | null; policy: string; avgScore: number; totalCount: number; createdAt: string }>;
  breaches: Array<{ id: string; queryType: string; maskedQuery: string; pwnedCount: number; breachCount: number; riskLevel: string; createdAt: string }>;
  activity: Array<{ id: string; type: string; message: string; createdAt: string }>;
}

async function fetchSummary(): Promise<DashboardSummary> {
  const res = await fetch("/api/dashboard/summary", { cache: "no-store" });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error ?? "Failed to load dashboard");
  return data;
}

export default function DashboardPage() {
  const { data, isLoading, error } = useQuery({ queryKey: ["dashboard", "summary"], queryFn: fetchSummary });

  return (
    <AuthGate>
      <div className="mx-auto max-w-6xl">
        <PageHeader
          eyebrow="Overview"
          title="Security Dashboard"
          description="Your personal security posture across vault entries, policy audits, breach checks, and recent activity."
        />

        {error && (
          <p className="mb-6 rounded-lg bg-[#EF4444]/10 px-3 py-2 text-sm text-[#EF4444]">{(error as Error).message}</p>
        )}

        {isLoading ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-28 rounded-xl" />
            ))}
          </div>
        ) : data ? (
          <>
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
              <Card className="lg:col-span-1">
                <CardContent className="flex flex-col items-center py-6">
                  <ScoreGauge
                    score={data.overallScore}
                    color={data.overallScore >= 80 ? "success" : data.overallScore >= 60 ? "info" : data.overallScore >= 40 ? "warning" : "critical"}
                  />
                  <p className="mt-2 text-sm font-medium text-[#F5F5F5]">Overall security score</p>
                </CardContent>
              </Card>

              <div className="grid grid-cols-2 gap-4 lg:col-span-2">
                <StatCard icon={Vault} label="Vault items" value={data.vault.totalItems} />
                <StatCard icon={ShieldCheck} label="Avg strength" value={`${data.vault.avgScore}/100`} />
                <StatCard icon={FileSearch} label="Policy audits" value={data.audits.length} />
                <StatCard icon={Activity} label="Breach checks" value={data.breaches.length} />
              </div>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle>Vault strength distribution</CardTitle>
                  <CardDescription>
                    {data.vault.weakItems} weak · {data.vault.strongItems} strong · {data.vault.reusedPasswordCount} reused passwords
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <EChart
                    height={220}
                    option={{
                      grid: { left: 16, right: 16, top: 20, bottom: 30, containLabel: true },
                      xAxis: { type: "category", data: data.vault.scoreBuckets.map((b) => b.bucket), axisLabel: { color: "#808080" }, axisLine: { lineStyle: { color: "#2A2A2A" } } },
                      yAxis: { type: "value", axisLabel: { color: "#808080" }, splitLine: { lineStyle: { color: "#1C1C1C" } } },
                      series: [{ type: "bar", data: data.vault.scoreBuckets.map((b) => b.count), itemStyle: { color: "#D4FF3F", borderRadius: [4, 4, 0, 0] } }],
                    }}
                  />
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Recent activity</CardTitle>
                </CardHeader>
                <CardContent>
                  {data.activity.length === 0 ? (
                    <p className="py-8 text-center text-sm text-[#808080]">No activity yet. Use the vault or run an audit to get started.</p>
                  ) : (
                    <ul className="space-y-2">
                      {data.activity.map((event) => (
                        <li key={event.id} className="flex items-start justify-between gap-3 rounded-lg border border-[#2A2A2A] bg-[#1C1C1C] px-3 py-2.5">
                          <span className="text-sm text-[#F5F5F5]">{event.message}</span>
                          <span className="shrink-0 text-[10px] text-[#808080]">{new Date(event.createdAt).toLocaleDateString()}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </CardContent>
              </Card>
            </div>

            {data.audits.length > 0 && (
              <Card className="mt-6">
                <CardHeader>
                  <CardTitle>Recent policy audits</CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2">
                    {data.audits.slice(0, 5).map((audit) => (
                      <li key={audit.id} className="flex items-center justify-between rounded-lg border border-[#2A2A2A] bg-[#1C1C1C] px-3 py-2.5">
                        <div>
                          <p className="text-sm font-medium text-[#F5F5F5]">{audit.fileName ?? "Untitled audit"}</p>
                          <p className="text-xs text-[#808080]">{audit.totalCount} passwords · {audit.policy.toUpperCase()}</p>
                        </div>
                        <Badge tone={audit.avgScore >= 70 ? "success" : audit.avgScore >= 40 ? "warning" : "critical"}>{audit.avgScore}/100</Badge>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            )}
          </>
        ) : null}
      </div>
    </AuthGate>
  );
}

function StatCard({ icon: Icon, label, value }: { icon: ComponentType<{ size?: number; className?: string }>; label: string; value: string | number }) {
  return (
    <Card>
      <CardContent className="flex items-center gap-3 py-4">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#1C1C1C] text-[#D4FF3F]">
          <Icon size={18} />
        </div>
        <div>
          <p className="text-xs text-[#808080]">{label}</p>
          <p className="text-lg font-semibold text-[#F5F5F5]">{value}</p>
        </div>
      </CardContent>
    </Card>
  );
}
