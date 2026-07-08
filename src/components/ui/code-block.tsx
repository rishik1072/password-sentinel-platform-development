"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { cn } from "@/lib/utils";

export function CodeBlock({ value, className, wrap = true }: { value: string; className?: string; wrap?: boolean }) {
  const [copied, setCopied] = useState(false);

  const onCopy = async () => {
    await navigator.clipboard.writeText(value);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div
      className={cn(
        "group relative flex items-center justify-between gap-3 rounded-lg border border-[#2A2A2A] bg-[#0d0d0d] px-3 py-2.5",
        className,
      )}
    >
      <code className={cn("mono text-xs text-[#D4FF3F]", wrap ? "break-all" : "truncate")}>{value}</code>
      <button
        onClick={onCopy}
        aria-label="Copy to clipboard"
        className="shrink-0 rounded-md p-1.5 text-[#808080] transition-colors hover:bg-[#1C1C1C] hover:text-[#F5F5F5]"
      >
        {copied ? <Check size={14} className="text-[#16C784]" /> : <Copy size={14} />}
      </button>
    </div>
  );
}
