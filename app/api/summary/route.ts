import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

const round2 = (n: number) => Math.round(n * 100) / 100;

export async function GET(request: NextRequest) {
  const region = request.nextUrl.searchParams.get("region");
  const where = region ? { region } : undefined;

  const [totals, monthly] = await Promise.all([
    prisma.salesRecord.aggregate({
      where,
      _sum: { sales: true, target: true, newCustomers: true },
    }),
    prisma.salesRecord.groupBy({
      by: ["month"],
      where,
      _sum: { sales: true },
      orderBy: { month: "asc" },
    }),
  ]);

  const totalSales = round2(totals._sum.sales ?? 0);
  const totalTarget = totals._sum.target ?? 0;
  const totalNewCustomers = totals._sum.newCustomers ?? 0;

  const targetCompletionRate =
    totalTarget > 0 ? round2((totalSales / totalTarget) * 100) : null;

  // Growth of the most recent month vs. the one before it.
  let monthOverMonthGrowth: number | null = null;
  if (monthly.length >= 2) {
    const prev = monthly[monthly.length - 2]._sum.sales ?? 0;
    const last = monthly[monthly.length - 1]._sum.sales ?? 0;
    if (prev > 0) monthOverMonthGrowth = round2(((last - prev) / prev) * 100);
  }

  return NextResponse.json({
    region: region ?? null,
    totalSales,
    targetCompletionRate,
    totalNewCustomers,
    monthOverMonthGrowth,
  });
}
