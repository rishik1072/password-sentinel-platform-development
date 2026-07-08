"use client";

import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { FlaskConical, Loader2 } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CodeBlock } from "@/components/ui/code-block";
import type { HashComputeResult } from "@/lib/hashing/hash-lab";
import { HASH_ALGORITHMS } from "@/lib/hashing/algorithms";

const levelTone = {
  insecure: "critical",
  legacy: "warning",
  acceptable: "info",
  recommended: "success",
  best: "accent",
} as const;

export default function HashLabPage() {
  const [input, setInput] = useState("CorrectHorseBatteryStaple!42");

  const mutation = useMutation({
    mutationFn: async (value: string) => {
      const res = await fetch("/api/hash/compute", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ input: value }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Hash computation failed");
      return data.results as HashComputeResult[];
    },
  });

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        eyebrow="Module 03"
        title="Hash Laboratory"
        description="Compute and compare MD5, SHA-1/224/256/384/512, SHA3-256, bcrypt, PBKDF2-SHA256 and Argon2id side by side, with plain-language security guidance for each."
        actions={
          <Button onClick={() => mutation.mutate(input)} disabled={!input || mutation.isPending}>
            {mutation.isPending ? <Loader2 size={15} className="animate-spin" /> : <FlaskConical size={15} />}
            Compute all hashes
          </Button>
        }
      />

      <Card>
        <CardHeader>
          <CardTitle>Input</CardTitle>
          <CardDescription>Runs entirely server-side via WASM implementations — nothing is stored.</CardDescription>
        </CardHeader>
        <CardContent>
          <Label htmlFor="hash-input">Text or password to hash</Label>
          <Input id="hash-input" className="mono" value={input} onChange={(e) => setInput(e.target.value)} spellCheck={false} />
        </CardContent>
      </Card>

      {mutation.error && (
        <p className="mt-4 rounded-lg bg-[#EF4444]/10 px-3 py-2 text-sm text-[#EF4444]">{(mutation.error as Error).message}</p>
      )}

      <div className="mt-6 grid grid-cols-1 gap-4">
        {(mutation.data ?? HASH_ALGORITHMS.map((a) => ({ algorithmId: a.id, name: a.name, hash: "", timeMs: 0, securityLevel: a.securityLevel, description: a.description }))).map(
          (result) => {
            const meta = HASH_ALGORITHMS.find((a) => a.id === result.algorithmId)!;
            return (
              <Card key={result.algorithmId}>
                <CardContent className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex min-w-[220px] items-start gap-3 sm:w-64">
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-semibold text-[#F5F5F5]">{result.name}</p>
                        <Badge tone={levelTone[result.securityLevel as keyof typeof levelTone]}>{result.securityLevel}</Badge>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-[#BDBDBD]">{result.description}</p>
                      <p className="mt-1 text-[10px] uppercase tracking-wide text-[#6b6b6b]">
                        {meta.category === "password-hash" ? "Purpose-built password hash" : "General-purpose digest"} · {meta.outputBits} bits
                        {result.timeMs > 0 && ` · ${result.timeMs.toFixed(2)}ms`}
                      </p>
                    </div>
                  </div>
                  <div className="flex-1">
                    {result.hash ? (
                      <CodeBlock value={result.hash} />
                    ) : (
                      <div className="rounded-lg border border-dashed border-[#2A2A2A] px-3 py-2.5 text-xs text-[#6b6b6b]">
                        Click &quot;Compute all hashes&quot; to generate output
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          },
        )}
      </div>
    </div>
  );
}
