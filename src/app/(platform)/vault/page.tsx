"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Eye, EyeOff, KeyRound, Loader2, Plus, Trash2 } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { AuthGate } from "@/components/layout/auth-gate";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface VaultItem {
  id: string;
  title: string;
  username: string | null;
  url: string | null;
  password: string;
  strengthScore: number;
  favorite: boolean;
  updatedAt: string;
}

export default function VaultPage() {
  return (
    <AuthGate>
      <VaultContent />
    </AuthGate>
  );
}

function VaultContent() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [visibleIds, setVisibleIds] = useState<Set<string>>(new Set());
  const [form, setForm] = useState({ title: "", username: "", url: "", password: "" });

  const itemsQuery = useQuery({
    queryKey: ["vault", "items"],
    queryFn: async () => {
      const res = await fetch("/api/vault/items", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to load vault");
      return data.items as VaultItem[];
    },
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/vault/items", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, tags: [], favorite: false }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to save item");
      return data.item as VaultItem;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["vault", "items"] });
      setForm({ title: "", username: "", url: "", password: "" });
      setShowForm(false);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/vault/items/${id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to delete item");
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["vault", "items"] }),
  });

  const toggleVisible = (id: string) => {
    setVisibleIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const items = itemsQuery.data ?? [];

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        eyebrow="Module 09"
        title="Vault (Demo)"
        description="AES-256-GCM encrypted credential sandbox. Passwords are encrypted at rest and decrypted only for authenticated sessions."
        actions={
          <Button onClick={() => setShowForm((v) => !v)}>
            <Plus size={15} /> {showForm ? "Cancel" : "Add entry"}
          </Button>
        }
      />

      {showForm && (
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>New vault entry</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="v-title">Title</Label>
              <Input id="v-title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="GitHub" />
            </div>
            <div>
              <Label htmlFor="v-user">Username</Label>
              <Input id="v-user" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} placeholder="jdoe" />
            </div>
            <div>
              <Label htmlFor="v-url">URL</Label>
              <Input id="v-url" value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} placeholder="https://github.com" />
            </div>
            <div>
              <Label htmlFor="v-pw">Password</Label>
              <Input id="v-pw" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} autoComplete="off" />
            </div>
            <div className="sm:col-span-2">
              {createMutation.error && (
                <p className="mb-2 text-xs text-[#EF4444]">{(createMutation.error as Error).message}</p>
              )}
              <Button onClick={() => createMutation.mutate()} disabled={!form.title || !form.password || createMutation.isPending}>
                {createMutation.isPending ? <Loader2 size={15} className="animate-spin" /> : <KeyRound size={15} />}
                Save encrypted
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {itemsQuery.isLoading ? (
        <p className="py-12 text-center text-sm text-[#808080]">Loading vault…</p>
      ) : itemsQuery.error ? (
        <p className="rounded-lg bg-[#EF4444]/10 px-3 py-2 text-sm text-[#EF4444]">{(itemsQuery.error as Error).message}</p>
      ) : items.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-sm text-[#808080]">No vault entries yet. Add your first credential above.</CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {items.map((item) => (
            <Card key={item.id}>
              <CardContent className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-semibold text-[#F5F5F5]">{item.title}</p>
                    <Badge tone={item.strengthScore >= 70 ? "success" : item.strengthScore >= 40 ? "warning" : "critical"}>
                      {item.strengthScore}/100
                    </Badge>
                  </div>
                  {item.username && <p className="text-xs text-[#808080]">{item.username}</p>}
                  {item.url && <p className="truncate text-xs text-[#BDBDBD]">{item.url}</p>}
                  <div className="mt-2 flex items-center gap-2">
                    <span className="mono text-xs text-[#F5F5F5]">
                      {visibleIds.has(item.id) ? item.password : "••••••••••••"}
                    </span>
                    <button type="button" onClick={() => toggleVisible(item.id)} className="text-[#808080] hover:text-[#F5F5F5]" aria-label="Toggle password visibility">
                      {visibleIds.has(item.id) ? <EyeOff size={14} /> : <Eye size={14} />}
                    </button>
                  </div>
                </div>
                <Button variant="ghost" size="icon" onClick={() => deleteMutation.mutate(item.id)} disabled={deleteMutation.isPending} aria-label="Delete entry">
                  <Trash2 size={16} className="text-[#EF4444]" />
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
