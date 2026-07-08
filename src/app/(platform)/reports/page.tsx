"use client";

import { useQuery } from "@tanstack/react-query";
import { Download, FileText, Loader2 } from "lucide-react";
import Papa from "papaparse";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { PageHeader } from "@/components/layout/page-header";
import { AuthGate } from "@/components/layout/auth-gate";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface AuditRun {
  id: string;
  fileName: string | null;
  policy: string;
  totalCount: number;
  weakCount: number;
  reusedCount: number;
  compromisedCount: number;
  avgScore: number;
  createdAt: string;
}

export default function ReportsPage() {
  return (
    <AuthGate>
      <ReportsContent />
    </AuthGate>
  );
}

function ReportsContent() {
  const { data: audits, isLoading, error } = useQuery({
    queryKey: ["policy", "audits"],
    queryFn: async () => {
      const res = await fetch("/api/policy/audit");
      const data = await res.json();
      return data.audits as AuditRun[];
    },
  });

  const exportJson = () => {
    if (!audits?.length) return;
    const blob = new Blob([JSON.stringify(audits, null, 2)], { type: "application/json" });
    downloadBlob(blob, "password-sentinel-audits.json");
  };

  const exportCsv = () => {
    if (!audits?.length) return;
    const csv = Papa.unparse(
      audits.map((a) => ({
        id: a.id,
        fileName: a.fileName ?? "",
        policy: a.policy,
        totalCount: a.totalCount,
        weakCount: a.weakCount,
        reusedCount: a.reusedCount,
        compromisedCount: a.compromisedCount,
        avgScore: a.avgScore,
        createdAt: a.createdAt,
      })),
    );
    downloadBlob(new Blob([csv], { type: "text/csv" }), "password-sentinel-audits.csv");
  };

  const exportPdf = () => {
    if (!audits?.length) return;
    const doc = new jsPDF();
    doc.setFontSize(16);
    doc.text("Password Sentinel — Audit Report", 14, 20);
    doc.setFontSize(10);
    doc.text(`Generated ${new Date().toLocaleString()}`, 14, 28);

    autoTable(doc, {
      startY: 34,
      head: [["File", "Policy", "Total", "Weak", "Reused", "Avg Score", "Date"]],
      body: audits.map((a) => [
        a.fileName ?? "Untitled",
        a.policy.toUpperCase(),
        String(a.totalCount),
        String(a.weakCount),
        String(a.reusedCount),
        `${a.avgScore}/100`,
        new Date(a.createdAt).toLocaleDateString(),
      ]),
      styles: { fontSize: 8 },
      headStyles: { fillColor: [9, 9, 9] },
    });

    doc.save("password-sentinel-audits.pdf");
  };

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        eyebrow="Module 12"
        title="Reports"
        description="Export your policy audit history as PDF, CSV, or JSON. Dashboard and vault reports are available from the dashboard module."
        actions={
          audits && audits.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="secondary" onClick={exportPdf}>
                <Download size={14} /> PDF
              </Button>
              <Button size="sm" variant="secondary" onClick={exportCsv}>
                <Download size={14} /> CSV
              </Button>
              <Button size="sm" variant="secondary" onClick={exportJson}>
                <Download size={14} /> JSON
              </Button>
            </div>
          ) : undefined
        }
      />

      <Card>
        <CardHeader>
          <CardTitle>Policy audit history</CardTitle>
          <CardDescription>Signed-in users can export saved audit runs from the Policy Auditor module.</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center gap-2 py-12 text-sm text-[#808080]">
              <Loader2 size={16} className="animate-spin" /> Loading reports…
            </div>
          ) : error ? (
            <p className="rounded-lg bg-[#EF4444]/10 px-3 py-2 text-sm text-[#EF4444]">{(error as Error).message}</p>
          ) : !audits?.length ? (
            <div className="py-12 text-center">
              <FileText size={32} className="mx-auto mb-3 text-[#808080]" />
              <p className="text-sm text-[#808080]">No audit history yet. Run a policy audit while signed in to generate reports.</p>
            </div>
          ) : (
            <ul className="space-y-2">
              {audits.map((audit) => (
                <li key={audit.id} className="flex items-center justify-between rounded-lg border border-[#2A2A2A] bg-[#1C1C1C] px-4 py-3">
                  <div>
                    <p className="text-sm font-medium text-[#F5F5F5]">{audit.fileName ?? "Untitled audit"}</p>
                    <p className="text-xs text-[#808080]">
                      {audit.totalCount} passwords · {audit.weakCount} weak · {new Date(audit.createdAt).toLocaleString()}
                    </p>
                  </div>
                  <Badge tone={audit.avgScore >= 70 ? "success" : audit.avgScore >= 40 ? "warning" : "critical"}>
                    {audit.avgScore}/100
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
