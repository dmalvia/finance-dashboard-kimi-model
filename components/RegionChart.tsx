"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { CHART_INK, SERIES_COLORS, usd, type SalesRow } from "@/lib/sales";

export function RegionChart({ rows }: { rows: SalesRow[] }) {
  // Aggregate to one group per region, ranked by sales.
  const byRegion = new Map<string, { region: string; sales: number; target: number }>();
  for (const r of rows) {
    const acc = byRegion.get(r.region) ?? { region: r.region, sales: 0, target: 0 };
    acc.sales += r.sales;
    acc.target += r.target;
    byRegion.set(r.region, acc);
  }
  const data = [...byRegion.values()].sort((a, b) => b.sales - a.sales);

  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart
        data={data}
        margin={{ top: 8, right: 8, bottom: 0, left: 8 }}
        barGap={2}
      >
        <CartesianGrid stroke={CHART_INK.grid} vertical={false} />
        <XAxis
          dataKey="region"
          tick={{ fill: CHART_INK.muted, fontSize: 12 }}
          axisLine={{ stroke: CHART_INK.baseline }}
          tickLine={false}
        />
        <YAxis
          tickFormatter={(v) => `$${Math.round(Number(v) / 1000)}k`}
          tick={{ fill: CHART_INK.muted, fontSize: 12 }}
          axisLine={false}
          tickLine={false}
          width={48}
        />
        <Tooltip
          cursor={{ fill: "rgba(255,255,255,0.04)" }}
          contentStyle={{
            background: CHART_INK.tooltipBg,
            border: `1px solid ${CHART_INK.grid}`,
            borderRadius: 8,
            fontSize: 13,
          }}
          labelStyle={{ color: CHART_INK.tooltipText }}
          itemStyle={{ color: CHART_INK.tooltipItem }}
          formatter={(value) => usd(Number(value))}
        />
        <Legend wrapperStyle={{ fontSize: 13, color: CHART_INK.tooltipItem }} />
        <Bar
          dataKey="sales"
          name="Sales"
          fill={SERIES_COLORS.sales}
          radius={[4, 4, 0, 0]}
        />
        <Bar
          dataKey="target"
          name="Target"
          fill={SERIES_COLORS.target}
          radius={[4, 4, 0, 0]}
        />
      </BarChart>
    </ResponsiveContainer>
  );
}
