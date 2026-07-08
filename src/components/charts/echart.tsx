"use client";

import ReactECharts from "echarts-for-react";
import type { EChartsOption } from "echarts";

export function EChart({ option, height = 280, className }: { option: EChartsOption; height?: number; className?: string }) {
  return (
    <ReactECharts
      option={{
        textStyle: { fontFamily: "var(--font-inter), sans-serif", color: "#BDBDBD" },
        ...option,
      }}
      style={{ height, width: "100%" }}
      className={className}
      opts={{ renderer: "svg" }}
      notMerge
    />
  );
}
