import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const region = request.nextUrl.searchParams.get("region");

  const records = await prisma.salesRecord.findMany({
    where: region ? { region } : undefined,
    orderBy: [{ region: "asc" }, { month: "asc" }],
  });

  return NextResponse.json(records);
}
