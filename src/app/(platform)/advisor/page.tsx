"use client";

import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { BotMessageSquare, Loader2, Send } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { suggestedQuickPrompts } from "@/lib/advisor/engine";

interface Message {
  role: "user" | "assistant";
  content: string;
}

export default function AdvisorPage() {
  const [question, setQuestion] = useState("");
  const [password, setPassword] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);

  const mutation = useMutation({
    mutationFn: async (input: { question?: string; password?: string }) => {
      const res = await fetch("/api/advisor/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Advisor request failed");
      return data.answer as string;
    },
    onSuccess: (answer, variables) => {
      const userContent = variables.password
        ? `[Password analysis request]`
        : variables.question ?? "";
      setMessages((prev) => [...prev, { role: "user", content: userContent }, { role: "assistant", content: answer }]);
      setQuestion("");
      setPassword("");
    },
  });

  const prompts = suggestedQuickPrompts().slice(0, 6);

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        eyebrow="Module 08"
        title="AI Security Advisor"
        description="Offline, deterministic security guidance powered by a curated knowledge base. Ask about password hygiene, MFA, breach response, and more — or paste a password for a plain-language strength explanation."
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle>Ask a question</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="advisor-q">Question</Label>
              <Input id="advisor-q" value={question} onChange={(e) => setQuestion(e.target.value)} placeholder="How do passkeys work?" />
            </div>
            <Button
              className="w-full"
              onClick={() => mutation.mutate({ question })}
              disabled={!question || mutation.isPending}
            >
              {mutation.isPending ? <Loader2 size={15} className="animate-spin" /> : <Send size={15} />}
              Ask advisor
            </Button>

            <div className="border-t border-[#2A2A2A] pt-4">
              <Label htmlFor="advisor-pw">Or analyze a password</Label>
              <Input id="advisor-pw" type="password" className="mt-1" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password to explain…" autoComplete="off" />
              <Button
                variant="secondary"
                className="mt-2 w-full"
                onClick={() => mutation.mutate({ password })}
                disabled={!password || mutation.isPending}
              >
                Explain strength
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Conversation</CardTitle>
            <CardDescription>Responses are generated locally from the knowledge base — no external LLM calls.</CardDescription>
          </CardHeader>
          <CardContent>
            {mutation.error && (
              <p className="mb-4 rounded-lg bg-[#EF4444]/10 px-3 py-2 text-sm text-[#EF4444]">{(mutation.error as Error).message}</p>
            )}

            {messages.length === 0 ? (
              <div className="py-12 text-center">
                <BotMessageSquare size={32} className="mx-auto mb-3 text-[#808080]" />
                <p className="text-sm text-[#808080]">Ask a security question or try a quick prompt below.</p>
              </div>
            ) : (
              <ul className="max-h-[420px] space-y-3 overflow-y-auto">
                {messages.map((msg, i) => (
                  <li
                    key={i}
                    className={`rounded-lg px-4 py-3 text-sm leading-relaxed ${
                      msg.role === "user"
                        ? "ml-8 bg-[#1C1C1C] text-[#BDBDBD]"
                        : "mr-8 border border-[#2A2A2A] bg-[#151515] text-[#F5F5F5]"
                    }`}
                  >
                    {msg.content}
                  </li>
                ))}
              </ul>
            )}

            <div className="mt-6 flex flex-wrap gap-2">
              {prompts.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => {
                    setQuestion(prompt);
                    mutation.mutate({ question: prompt });
                  }}
                  className="rounded-full border border-[#2A2A2A] px-3 py-1 text-xs text-[#BDBDBD] transition-colors hover:border-[#D4FF3F]/40 hover:text-[#F5F5F5]"
                >
                  {prompt.length > 48 ? `${prompt.slice(0, 48)}…` : prompt}
                </button>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
