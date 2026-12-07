import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const REGIONS = [
  { region: "East", base: 58000, customers: 170 },
  { region: "North", base: 50000, customers: 150 },
  { region: "South", base: 43000, customers: 135 },
  { region: "Southwest", base: 36000, customers: 120 },
];

// Q1 dip, steady mid-year, Q4 holiday surge
const SEASONALITY = [
  0.82, 0.85, 0.95, 0.98, 1.0, 1.02, 0.97, 0.96, 1.03, 1.08, 1.15, 1.28,
];

// Deterministic pseudo-random jitter in [0.92, 1.08) so reseeding
// always produces the same numbers.
function jitter(seed: number): number {
  const x = Math.sin(seed) * 10000;
  return 0.92 + (x - Math.floor(x)) * 0.16;
}

const round2 = (v: number) => Math.round(v * 100) / 100;

async function main() {
  // Idempotent: wipe existing rows so reseeding never duplicates.
  await prisma.salesRecord.deleteMany();

  const data = REGIONS.flatMap(({ region, base, customers }, r) =>
    Array.from({ length: 12 }, (_, m) => {
      const month = `2026-${String(m + 1).padStart(2, "0")}`;
      return {
        month,
        region,
        sales: round2(base * SEASONALITY[m] * jitter(m * 31 + r * 7)),
        // Target tracks the seasonal baseline, so jitter decides
        // whether a month beats its target (~50/50 mix).
        target: round2(base * SEASONALITY[m]),
        newCustomers: Math.round(
          customers * SEASONALITY[m] * jitter(m * 13 + r * 29 + 3),
        ),
      };
    }),
  );

  const { count } = await prisma.salesRecord.createMany({ data });
  console.log(
    `Seeded ${count} sales records (${REGIONS.length} regions x 12 months).`,
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
