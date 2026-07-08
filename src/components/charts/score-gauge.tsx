"use client";

import { EChart } from "./echart";

const COLOR_MAP: Record<string, string> = {
  critical: "#EF4444",
  warning: "#F59E0B",
  info: "#00C2A8",
  success: "#16C784",
};

export function ScoreGauge({ score, color = "info" }: { score: number; color?: "critical" | "warning" | "info" | "success" }) {
  return (
    <EChart
      height={220}
      option={{
        series: [
          {
            type: "gauge",
            startAngle: 210,
            endAngle: -30,
            min: 0,
            max: 100,
            radius: "100%",
            center: ["50%", "58%"],
            progress: { show: true, width: 14, itemStyle: { color: COLOR_MAP[color] } },
            axisLine: { lineStyle: { width: 14, color: [[1, "#1C1C1C"]] } },
            axisTick: { show: false },
            splitLine: { show: false },
            axisLabel: { show: false },
            pointer: { show: false },
            anchor: { show: false },
            detail: {
              valueAnimation: true,
              fontSize: 34,
              fontWeight: 700,
              offsetCenter: [0, "-6%"],
              formatter: "{value}",
              color: "#F5F5F5",
              fontFamily: "var(--font-jetbrains), monospace",
            },
            data: [{ value: score }],
          },
        ],
      }}
    />
  );
}
