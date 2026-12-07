import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

const round2 = (n: number) => Math.round(n * 100) / 100;

const usd = (n: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(
    n,
  );

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

function monthLabel(month: string): string {
  const [year, m] = month.split("-");
  const name = MONTH_NAMES[Number(m) - 1];
  return name ? `${name} ${year}` : month;
}

export async function GET(request: NextRequest) {
  const region = request.nextUrl.searchParams.get("region");
  const where = region ? { region } : undefined;

  const [byRegion, byMonth] = await Promise.all([
    prisma.salesRecord.groupBy({
      by: ["region"],
      where,
      _sum: { sales: true, target: true },
    }),
    prisma.salesRecord.groupBy({
      by: ["month"],
      where,
      _sum: { sales: true },
      orderBy: { _sum: { sales: "desc" } },
      take: 1,
    }),
  ]);

  if (byRegion.length === 0 || byMonth.length === 0) {
    const empty = { message: "No sales data available yet." };
    return NextResponse.json({
      highlight: { type: "highlight", ...empty },
      risk: { type: "risk", ...empty },
      trend: { type: "trend", ...empty },
    });
  }

  const regions = byRegion.map((r) => {
    const totalSales = round2(r._sum.sales ?? 0);
    const totalTarget = round2(r._sum.target ?? 0);
    return {
      region: r.region,
      totalSales,
      totalTarget,
      completionRate:
        totalTarget > 0 ? round2((totalSales / totalTarget) * 100) : null,
      shortfall: round2(Math.max(0, totalTarget - totalSales)),
    };
  });

  // Highlight: best region by total sales.
  const best = regions.reduce((a, b) => (b.totalSales > a.totalSales ? b : a));

  // Risk: weakest region = lowest target completion, with its shortfall.
  const weakest = regions.reduce((a, b) =>
    (b.completionRate ?? Infinity) < (a.completionRate ?? Infinity) ? b : a,
  );

  // Trend: best month by total sales.
  const bestMonth = {
    month: byMonth[0].month,
    totalSales: round2(byMonth[0]._sum.sales ?? 0),
  };

  return NextResponse.json({
    highlight: {
      type: "highlight",
      region: best.region,
      totalSales: best.totalSales,
      message: `${best.region} is the top-performing region with ${usd(best.totalSales)} in total sales.`,
    },
    risk: {
      type: "risk",
      region: weakest.region,
      shortfall: weakest.shortfall,
      completionRate: weakest.completionRate,
      message:
        weakest.shortfall > 0
          ? `${weakest.region} is the weakest region, running ${usd(weakest.shortfall)} below target (${weakest.completionRate}% completion).`
          : `${weakest.region} has the lowest target completion at ${weakest.completionRate}% but is not below target.`,
    },
    trend: {
      type: "trend",
      month: bestMonth.month,
      totalSales: bestMonth.totalSales,
      message: `${monthLabel(bestMonth.month)} was the best month with ${usd(bestMonth.totalSales)} in total sales.`,
    },
  });
}
