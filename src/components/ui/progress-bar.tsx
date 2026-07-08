"use client";

import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

const colorMap: Record<string, string> = {
  critical: "#EF4444",
  warning: "#F59E0B",
  info: "#00C2A8",
  success: "#16C784",
};

export function ProgressBar({
  value,
  color = "info",
  className,
  height = 8,
}: {
  value: number;
  color?: "critical" | "warning" | "info" | "success";
  className?: string;
  height?: number;
}) {
  return (
    <div className={cn("w-full rounded-full bg-[#1C1C1C] overflow-hidden", className)} style={{ height }}>
      <motion.div
        initial={{ width: 0 }}
        animate={{ width: `${Math.max(0, Math.min(100, value))}%` }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className="h-full rounded-full"
        style={{ backgroundColor: colorMap[color] }}
      />
    </div>
  );
}
