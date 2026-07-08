"use client";

import { EChart } from "./echart";
import type { CrackEstimate } from "@/lib/security/crack-times";

export function CrackTimeChart({ estimates }: { estimates: CrackEstimate[] }) {
  const data = estimates.map((e) => Math.max(e.seconds, 0.001));
  return (
    <EChart
      height={280}
      option={{
        grid: { left: 12, right: 24, top: 20, bottom: 12, containLabel: true },
        xAxis: {
          type: "log",
          axisLabel: { color: "#808080", fontSize: 10 },
          splitLine: { lineStyle: { color: "#1C1C1C" } },
        },
        yAxis: {
          type: "category",
          data: estimates.map((e) => e.label),
          axisLabel: { color: "#BDBDBD", fontSize: 11, width: 200, overflow: "truncate" },
          axisLine: { lineStyle: { color: "#2A2A2A" } },
        },
        tooltip: {
          trigger: "axis",
          axisPointer: { type: "shadow" },
          backgroundColor: "#151515",
          borderColor: "#2A2A2A",
          textStyle: { color: "#F5F5F5", fontSize: 12 },
          formatter: (params: unknown) => {
            const p = (params as { dataIndex: number }[])[0];
            return `${estimates[p.dataIndex].label}<br/><b>${estimates[p.dataIndex].humanized}</b>`;
          },
        },
        series: [
          {
            type: "bar",
            data,
            barWidth: 16,
            itemStyle: { color: "#D4FF3F", borderRadius: [0, 4, 4, 0] },
          },
        ],
      }}
    />
  );
}
