"use client";

import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  CHART_INK,
  SERIES_COLORS,
  monthLong,
  monthShort,
  usd,
  type SalesRow,
} from "@/lib/sales";

export function TrendChart({ rows }: { rows: SalesRow[] }) {
  // Aggregate to one point per month (sums across regions when unfiltered).
  const byMonth = new Map<string, { month: string; sales: number; target: number }>();
  for (const r of rows) {
    const acc = byMonth.get(r.month) ?? { month: r.month, sales: 0, target: 0 };
    acc.sales += r.sales;
    acc.target += r.target;
    byMonth.set(r.month, acc);
  }
  const data = [...byMonth.values()].sort((a, b) =>
    a.month.localeCompare(b.month),
  );

  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 8 }}>
        <CartesianGrid stroke={CHART_INK.grid} vertical={false} />
        <XAxis
          dataKey="month"
          tickFormatter={(v) => monthShort(String(v))}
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
          cursor={{ stroke: CHART_INK.baseline }}
          contentStyle={{
            background: CHART_INK.tooltipBg,
            border: `1px solid ${CHART_INK.grid}`,
            borderRadius: 8,
            fontSize: 13,
          }}
          labelStyle={{ color: CHART_INK.tooltipText }}
          itemStyle={{ color: CHART_INK.tooltipItem }}
          formatter={(value) => usd(Number(value))}
          labelFormatter={(v) => monthLong(String(v))}
        />
        <Legend wrapperStyle={{ fontSize: 13, color: CHART_INK.tooltipItem }} />
        <Line
          type="monotone"
          dataKey="sales"
          name="Sales"
          stroke={SERIES_COLORS.sales}
          strokeWidth={2}
          dot={{ r: 4, fill: SERIES_COLORS.sales, strokeWidth: 0 }}
          activeDot={{ r: 6 }}
        />
        <Line
          type="monotone"
          dataKey="target"
          name="Target"
          stroke={SERIES_COLORS.target}
          strokeWidth={2}
          strokeDasharray="6 4"
          dot={{ r: 4, fill: SERIES_COLORS.target, strokeWidth: 0 }}
          activeDot={{ r: 6 }}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}
