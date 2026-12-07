"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { animate, motion, type Variants } from "framer-motion";
import { signOut } from "next-auth/react";
import { TrendChart } from "@/components/TrendChart";
import { RegionChart } from "@/components/RegionChart";
import { InsightsPanel } from "@/components/InsightsPanel";
import { ChatWidget } from "@/components/ChatWidget";
import { useFetch } from "@/lib/useFetch";
import { usd, type SalesRow } from "@/lib/sales";

// WebGL must render client-side only.
const Sales3DChart = dynamic(() => import("@/components/Sales3DChart"), {
  ssr: false,
  loading: () => <Skeleton className="h-full" />,
});

const REGIONS = ["All", "East", "South", "North", "Southwest"];

// KPI cards: fade in + slide up, staggered left to right, replayed whenever
// the summary data reloads (region switch).
const kpiContainer: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.09 } },
};
const kpiItem: Variants = {
  hidden: { opacity: 0, y: 24 },
  show: { opacity: 1, y: 0, transition: { duration: 0.45, ease: "easeOut" } },
};

// 2D charts: gentle fade + scale on region change (keyed remount).
const chartTransition = {
  initial: { opacity: 0, scale: 0.98 },
  animate: { opacity: 1, scale: 1 },
  transition: { duration: 0.4, ease: "easeOut" as const },
};

type Summary = {
  region: string | null;
  totalSales: number;
  targetCompletionRate: number | null;
  totalNewCustomers: number;
  monthOverMonthGrowth: number | null;
};

/** Animates the displayed number to `target` whenever `target` changes.
 *  StrictMode-safe: the throwaway first effect's cleanup can't kill the
 *  visible animation, because the replayed effect restarts from the latest
 *  displayed value (kept in a ref) instead of a stale captured `prev`. */
function useCountUp(target: number, duration = 0.7): number {
  const [display, setDisplay] = useState(0);
  const latest = useRef(0);

  useEffect(() => {
    const controls = animate(latest.current, target, {
      duration,
      ease: "easeOut",
      onUpdate: (v) => {
        latest.current = v;
        setDisplay(v);
      },
    });
    return () => controls.stop();
  }, [target, duration]);

  return display;
}

function KpiCard({
  label,
  value,
  format,
  delta,
  deltaHint,
}: {
  label: string;
  value: number;
  format: (n: number) => string;
  delta?: number;
  deltaHint?: string;
}) {
  const positive = (delta ?? 0) >= 0;
  const animatedValue = useCountUp(value);

  return (
    <motion.div
      variants={kpiItem}
      className="rounded-xl border border-white/10 bg-white/5 p-5 backdrop-blur-md"
    >
      <p className="text-sm text-zinc-400">{label}</p>
      <p className="mt-2 text-3xl font-semibold tracking-tight text-zinc-50 drop-shadow-[0_0_14px_rgba(34,211,238,0.35)]">
        {format(animatedValue)}
      </p>
      {delta !== undefined && (
        <p
          className="mt-2 text-sm font-medium"
          // Status tokens: dark-mode "good" / "critical" from the palette.
          style={{ color: positive ? "#0ca30c" : "#d03b3b" }}
        >
          {positive ? "▲" : "▼"} {Math.abs(delta).toFixed(2)}%
          {deltaHint && (
            <span className="ml-1 font-normal text-zinc-500">{deltaHint}</span>
          )}
        </p>
      )}
    </motion.div>
  );
}

function Skeleton({ className }: { className?: string }) {
  return (
    <div
      className={`animate-pulse rounded-xl border border-white/10 bg-white/5 backdrop-blur-md ${className ?? ""}`}
    />
  );
}

export default function DashboardPage() {
  const [region, setRegion] = useState("All");
  const qs = region === "All" ? "" : `?region=${encodeURIComponent(region)}`;

  // Both data sources follow the selected region; the insights
  // panel manages its own fetch from the `region` prop.
  // keepPreviousData on sales: the R3F Canvas must not unmount on region
  // switch (React unmount race), so charts keep the previous rows while
  // refetching and update in place when new data arrives.
  const summary = useFetch<Summary>(`/api/summary${qs}`);
  const sales = useFetch<SalesRow[]>(`/api/sales${qs}`, {
    keepPreviousData: true,
  });

  return (
    <div className="min-h-screen text-zinc-50">
      <header className="border-b border-white/10 bg-white/[0.03] backdrop-blur-md">
        <div className="mx-auto flex max-w-[1600px] items-center justify-between px-8 py-4">
          <h1 className="text-lg font-semibold drop-shadow-[0_0_12px_rgba(34,211,238,0.35)]">
            Finance Dashboard
          </h1>
          <button
            onClick={() => signOut({ callbackUrl: "/login" })}
            className="rounded-lg border border-zinc-700 px-3 py-1.5 text-sm text-zinc-300 transition-colors hover:border-red-500/50 hover:text-red-400"
          >
            Log out
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-[1600px] space-y-8 px-8 py-8">
        <div className="flex flex-wrap gap-2">
          {REGIONS.map((r) => (
            <button
              key={r}
              onClick={() => setRegion(r)}
              aria-pressed={region === r}
              className={`rounded-full border px-4 py-1.5 text-sm font-medium backdrop-blur-md transition-all ${
                region === r
                  ? "border-cyan-400/60 bg-cyan-400/15 text-cyan-100 shadow-[0_0_18px_rgba(34,211,238,0.35)]"
                  : "border-white/10 bg-white/5 text-zinc-400 hover:border-cyan-400/40 hover:text-zinc-100 hover:shadow-[0_0_12px_rgba(34,211,238,0.15)]"
              }`}
            >
              {r}
            </button>
          ))}
        </div>

        {summary.error && (
          <div className="rounded-xl border border-red-900/50 bg-red-950/40 p-4 text-sm text-red-300">
            Failed to load KPIs: {summary.error}
          </div>
        )}

        <motion.section
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
          variants={kpiContainer}
          initial="hidden"
          animate="show"
        >
          {summary.loading ? (
            <>
              <Skeleton className="h-[118px]" />
              <Skeleton className="h-[118px]" />
              <Skeleton className="h-[118px]" />
              <Skeleton className="h-[118px]" />
            </>
          ) : summary.data ? (
            <>
              <KpiCard
                label="Total Sales"
                value={summary.data.totalSales}
                format={usd}
              />
              <KpiCard
                label="Target Completion"
                value={summary.data.targetCompletionRate ?? 0}
                format={(n) => `${n.toFixed(2)}%`}
                delta={
                  summary.data.targetCompletionRate !== null
                    ? summary.data.targetCompletionRate - 100
                    : undefined
                }
                deltaHint="vs target"
              />
              <KpiCard
                label="New Customers"
                value={summary.data.totalNewCustomers}
                format={(n) => Math.round(n).toLocaleString("en-US")}
              />
              <KpiCard
                label="MoM Growth"
                value={summary.data.monthOverMonthGrowth ?? 0}
                format={(n) => `${n.toFixed(2)}%`}
                delta={summary.data.monthOverMonthGrowth ?? undefined}
                deltaHint="vs last month"
              />
            </>
          ) : null}
        </motion.section>

        <section className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <div className="rounded-xl border border-white/10 bg-white/5 p-5 backdrop-blur-md lg:col-span-2">
            <h2 className="text-sm font-medium text-zinc-300 drop-shadow-[0_0_10px_rgba(34,211,238,0.3)]">
              Sales vs Target by Month
            </h2>
            <div className="mt-4 h-80">
              {sales.loading ? (
                <Skeleton className="h-full" />
              ) : sales.data ? (
                <motion.div key={`trend-${region}`} className="h-full" {...chartTransition}>
                  <TrendChart rows={sales.data} />
                </motion.div>
              ) : (
                <p className="text-sm text-red-300">
                  Failed to load sales data.
                </p>
              )}
            </div>
          </div>
          <div className="rounded-xl border border-white/10 bg-white/5 p-5 backdrop-blur-md">
            <h2 className="text-sm font-medium text-zinc-300 drop-shadow-[0_0_10px_rgba(34,211,238,0.3)]">
              Sales vs Target by Region
            </h2>
            <div className="mt-4 h-80">
              {sales.loading ? (
                <Skeleton className="h-full" />
              ) : sales.data ? (
                <motion.div key={`region-${region}`} className="h-full" {...chartTransition}>
                  <RegionChart rows={sales.data} />
                </motion.div>
              ) : (
                <p className="text-sm text-red-300">
                  Failed to load sales data.
                </p>
              )}
            </div>
          </div>
        </section>

        <section className="rounded-xl border border-white/10 bg-white/5 p-5 backdrop-blur-md">
          <h2 className="text-sm font-medium text-zinc-300 drop-shadow-[0_0_10px_rgba(34,211,238,0.3)]">
            3D Region View
          </h2>
          <div className="mt-4 h-[28rem]">
            {sales.loading ? (
              <Skeleton className="h-full" />
            ) : sales.data ? (
              <Sales3DChart rows={sales.data} />
            ) : (
              <p className="text-sm text-red-300">Failed to load sales data.</p>
            )}
          </div>
        </section>

        <section>
          <h2 className="mb-4 text-sm font-medium text-zinc-300 drop-shadow-[0_0_10px_rgba(34,211,238,0.3)]">Insights</h2>
          <InsightsPanel region={region} />
        </section>
      </main>

      {/* Floating AI assistant — always receives the currently filtered data */}
      <ChatWidget rows={sales.data ?? []} region={region} />
    </div>
  );
}
