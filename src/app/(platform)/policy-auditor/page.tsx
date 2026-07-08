"use client";

import { useRef, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { ClipboardCheck, Loader2, Upload } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { EChart } from "@/components/charts/echart";
import type { AuditReport } from "@/lib/policy/auditor";

type PolicyId = "nist" | "owasp" | "enterprise";

export default function PolicyAuditorPage() {
  const [policy, setPolicy] = useState<PolicyId>("nist");
  const [fileName, setFileName] = useState("");
  const [content, setContent] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const historyQuery = useQuery({
    queryKey: ["policy", "audits"],
    queryFn: async () => {
      const res = await fetch("/api/policy/audit");
      const data = await res.json();
      return data.audits as Array<{ id: string; fileName: string | null; policy: string; avgScore: number; totalCount: number; createdAt: string }>;
    },
  });

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/policy/audit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fileName, content, policy }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Audit failed");
      return data.report as AuditReport;
    },
    onSuccess: () => historyQuery.refetch(),
  });

  const handleFile = async (file: File) => {
    setFileName(file.name);
    setContent(await file.text());
  };

  const report = mutation.data;

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        eyebrow="Module 07"
        title="Policy Auditor"
        description="Bulk-audit password lists against NIST SP 800-63B, OWASP ASVS, or an enterprise baseline. Supports CSV, JSON, and plain-text uploads."
        actions={
          <Button onClick={() => mutation.mutate()} disabled={!content || mutation.isPending}>
            {mutation.isPending ? <Loader2 size={15} className="animate-spin" /> : <ClipboardCheck size={15} />}
            Run audit
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle>Upload & policy</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {(["nist", "owasp", "enterprise"] as const).map((p) => (
                <Button key={p} size="sm" variant={policy === p ? "primary" : "secondary"} onClick={() => setPolicy(p)}>
                  {p.toUpperCase()}
                </Button>
              ))}
            </div>
            <input
              ref={fileRef}
              type="file"
              accept=".csv,.json,.txt"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleFile(file);
              }}
            />
            <Button variant="outline" className="w-full" onClick={() => fileRef.current?.click()}>
              <Upload size={15} /> {fileName || "Choose file (CSV / JSON / TXT)"}
            </Button>
            {fileName && <p className="text-xs text-[#808080]">{fileName} loaded</p>}
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Audit results</CardTitle>
            <CardDescription>{report ? `${report.policy.name} — ${report.totalCount} passwords analyzed` : "Upload a file and run an audit to see results."}</CardDescription>
          </CardHeader>
          <CardContent>
            {mutation.error && (
              <p className="mb-4 rounded-lg bg-[#EF4444]/10 px-3 py-2 text-sm text-[#EF4444]">{(mutation.error as Error).message}</p>
            )}

            {report ? (
              <>
                <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <Metric label="Compliant" value={report.compliantCount} tone="success" />
                  <Metric label="Weak" value={report.weakCount} tone="critical" />
                  <Metric label="Reused" value={report.reusedCount} tone="warning" />
                  <Metric label="Avg score" value={`${report.avgScore}/100`} tone="info" />
                </div>

                <EChart
                  height={200}
                  option={{
                    grid: { left: 16, right: 16, top: 20, bottom: 30, containLabel: true },
                    xAxis: { type: "category", data: report.scoreDistribution.map((b) => b.bucket), axisLabel: { color: "#808080" }, axisLine: { lineStyle: { color: "#2A2A2A" } } },
                    yAxis: { type: "value", axisLabel: { color: "#808080" }, splitLine: { lineStyle: { color: "#1C1C1C" } } },
                    series: [{ type: "bar", data: report.scoreDistribution.map((b) => b.count), itemStyle: { color: "#00C2A8", borderRadius: [4, 4, 0, 0] } }],
                  }}
                />

                <div className="mt-6 max-h-80 overflow-y-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-[#2A2A2A] text-[#808080]">
                        <th className="py-2 pr-3">#</th>
                        <th className="py-2 pr-3">Masked</th>
                        <th className="py-2 pr-3">Score</th>
                        <th className="py-2">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {report.entries.slice(0, 50).map((entry) => (
                        <tr key={entry.index} className="border-b border-[#2A2A2A]/50">
                          <td className="py-2 pr-3 text-[#808080]">{entry.index + 1}</td>
                          <td className="mono py-2 pr-3">{entry.masked}</td>
                          <td className="py-2 pr-3">{entry.score}</td>
                          <td className="py-2">
                            <Badge tone={entry.compliant ? "success" : "critical"}>{entry.compliant ? "Compliant" : "Failed"}</Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {report.entries.length > 50 && (
                    <p className="mt-2 text-center text-xs text-[#808080]">Showing first 50 of {report.entries.length} entries</p>
                  )}
                </div>
              </>
            ) : (
              <p className="py-12 text-center text-sm text-[#808080]">No audit results yet.</p>
            )}
          </CardContent>
        </Card>
      </div>

      {historyQuery.data && historyQuery.data.length > 0 && (
        <Card className="mt-6">
          <CardHeader>
            <CardTitle>Audit history</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2">
              {historyQuery.data.map((audit) => (
                <li key={audit.id} className="flex items-center justify-between rounded-lg border border-[#2A2A2A] bg-[#1C1C1C] px-3 py-2.5">
                  <div>
                    <p className="text-sm text-[#F5F5F5]">{audit.fileName ?? "Untitled"}</p>
                    <p className="text-xs text-[#808080]">{audit.totalCount} passwords · {new Date(audit.createdAt).toLocaleString()}</p>
                  </div>
                  <Badge tone={audit.avgScore >= 70 ? "success" : "warning"}>{audit.avgScore}/100</Badge>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function Metric({ label, value, tone }: { label: string; value: string | number; tone: "success" | "critical" | "warning" | "info" }) {
  return (
    <div className="rounded-lg border border-[#2A2A2A] bg-[#1C1C1C] p-3 text-center">
      <p className="text-lg font-semibold text-[#F5F5F5]">{value}</p>
      <Badge tone={tone} className="mt-1">{label}</Badge>
    </div>
  );
}
