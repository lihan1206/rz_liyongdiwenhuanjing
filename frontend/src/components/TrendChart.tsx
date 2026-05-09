import { useEffect, useRef } from "react";
import * as echarts from "echarts";
import type { Reading } from "../types";

type Props = {
  readings: Reading[];
  targetTemperature: number;
};

export function TrendChart({ readings, targetTemperature }: Props) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const chartRef = useRef<echarts.ECharts | null>(null);

  useEffect(() => {
    if (!containerRef.current) {
      return;
    }

    chartRef.current ??= echarts.init(containerRef.current);

    const labels = readings.map((item) =>
      new Date(item.created_at).toLocaleTimeString("zh-CN", {
        hour: "2-digit",
        minute: "2-digit",
      }),
    );

    chartRef.current.setOption({
      animation: true,
      grid: { left: 42, right: 24, top: 40, bottom: 36 },
      tooltip: { trigger: "axis" },
      legend: { top: 8, textStyle: { color: "#33506a" } },
      xAxis: {
        type: "category",
        data: labels,
        axisLine: { lineStyle: { color: "rgba(122, 146, 178, 0.35)" } },
        axisLabel: { color: "rgba(51, 80, 106, 0.78)" },
      },
      yAxis: {
        type: "value",
        axisLabel: { color: "rgba(51, 80, 106, 0.78)" },
        splitLine: { lineStyle: { color: "rgba(122, 146, 178, 0.18)" } },
      },
      series: [
        {
          name: "舱内温度",
          type: "line",
          smooth: true,
          data: readings.map((item) => item.cabinet_temperature),
          symbolSize: 8,
          lineStyle: { width: 3, color: "#8bd3ff" },
          areaStyle: {
            color: "rgba(139, 211, 255, 0.08)",
          },
        },
        {
          name: "环境温度",
          type: "line",
          smooth: true,
          data: readings.map((item) => item.ambient_temperature),
          symbolSize: 7,
          lineStyle: { width: 2, color: "#f59e0b" },
        },
        {
          name: "目标温度",
          type: "line",
          data: labels.map(() => targetTemperature),
          symbol: "none",
          lineStyle: { type: "dashed", width: 2, color: "#a7b4c2" },
        },
      ],
    });
  }, [readings, targetTemperature]);

  useEffect(() => {
    const onResize = () => chartRef.current?.resize();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  return <div ref={containerRef} className="trend-chart" />;
}
