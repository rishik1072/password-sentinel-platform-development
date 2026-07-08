import { cn } from "@/lib/utils";
import type { HTMLAttributes } from "react";

type Tone = "neutral" | "success" | "warning" | "critical" | "info" | "accent";

const toneClasses: Record<Tone, string> = {
  neutral: "bg-[#1C1C1C] text-[#BDBDBD] border-[#2A2A2A]",
  success: "bg-[#16C784]/10 text-[#16C784] border-[#16C784]/30",
  warning: "bg-[#F59E0B]/10 text-[#F59E0B] border-[#F59E0B]/30",
  critical: "bg-[#EF4444]/10 text-[#EF4444] border-[#EF4444]/30",
  info: "bg-[#00C2A8]/10 text-[#00C2A8] border-[#00C2A8]/30",
  accent: "bg-[#D4FF3F]/10 text-[#D4FF3F] border-[#D4FF3F]/30",
};

export function Badge({ className, tone = "neutral", ...props }: HTMLAttributes<HTMLSpanElement> & { tone?: Tone }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium uppercase tracking-wide",
        toneClasses[tone],
        className,
      )}
      {...props}
    />
  );
}
