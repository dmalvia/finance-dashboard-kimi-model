"use client";

import { motion, type Variants } from "framer-motion";
import { useFetch } from "@/lib/useFetch";
import { monthLong } from "@/lib/sales";

// Cards fade/slide in with a stagger each time new insights arrive.
const listVariants: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.1 } },
};
const cardVariants: Variants = {
  hidden: { opacity: 0, y: 14 },
  show: { opacity: 1, y: 0, transition: { duration: 0.35, ease: "easeOut" } },
};

export type Insight = {
  type: string;
  message: string;
  region?: string;
  totalSales?: number;
  shortfall?: number;
  completionRate?: number | null;
  month?: string;
};

export type Insights = {
  highlight: Insight;
  risk: Insight;
  trend: Insight;
};

// Renders the exact value the API returned (2-decimal precision preserved).
const exactUsd = (n: number): string =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(n);

// Status/categorical tokens from the validated palette; dot + text label,
// never color alone.
const CARDS = [
  { key: "highlight", label: "Highlight", color: "#0ca30c" },
  { key: "risk", label: "Risk", color: "#d03b3b" },
  { key: "trend", label: "Trend", color: "#3987e5" },
] as const;

type CardKey = (typeof CARDS)[number]["key"];

function headlineFor(
  key: CardKey,
  i: Insight,
): { value: string; caption: string } | null {
  if (key === "risk") {
    if (typeof i.shortfall === "number" && i.shortfall > 0) {
      return {
        value: exactUsd(i.shortfall),
        caption: `below target · ${i.completionRate}% completion`,
      };
    }
    if (typeof i.completionRate === "number") {
      return {
        value: `${i.completionRate}%`,
        caption: "target completion · no shortfall",
      };
    }
    return null;
  }
  if (typeof i.totalSales !== "number") return null;
  return {
    value: exactUsd(i.totalSales),
    caption:
      key === "highlight"
        ? `total sales · ${i.region ?? ""}`
        : `total sales · ${i.month ? monthLong(i.month) : ""}`,
  };
}

function CardSkeleton() {
  return (
    <div className="animate-pulse rounded-xl border border-white/10 bg-white/5 p-5 backdrop-blur-md">
      <div className="h-3 w-16 rounded bg-white/10" />
      <div className="mt-3 h-7 w-32 rounded bg-white/10" />
      <div className="mt-3 h-4 w-full rounded bg-white/10" />
    </div>
  );
}

export function InsightsPanel({ region }: { region: string }) {
  // Follows the region filter; refetches whenever it changes.
  const qs = region === "All" ? "" : `?region=${encodeURIComponent(region)}`;
  const { data, error, loading, reload } = useFetch<Insights>(
    `/api/insights${qs}`,
  );

  if (loading) {
    return (
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <CardSkeleton />
        <CardSkeleton />
        <CardSkeleton />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="rounded-xl border border-white/10 bg-white/5 p-6 text-center backdrop-blur-md">
        <p className="text-sm text-zinc-300">
          We couldn&apos;t load the insights right now.
        </p>
        {error && <p className="mt-1 text-xs text-zinc-500">{error}</p>}
        <button
          onClick={reload}
          className="mt-4 rounded-lg border border-zinc-700 px-3 py-1.5 text-sm text-zinc-300 transition-colors hover:border-zinc-500 hover:text-zinc-100"
        >
          Try again
        </button>
      </div>
    );
  }

  return (
    <motion.div
      className="grid grid-cols-1 gap-4 md:grid-cols-3"
      variants={listVariants}
      initial="hidden"
      animate="show"
    >
      {CARDS.map(({ key, label, color }) => {
        const insight = data[key];
        const headline = headlineFor(key, insight);
        return (
          <motion.div
            key={key}
            variants={cardVariants}
            className="rounded-xl border border-white/10 bg-white/5 p-5 backdrop-blur-md"
            style={{ borderTopWidth: 2, borderTopColor: color }}
          >
            <div className="flex items-center gap-2">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: color }}
              />
              <span className="text-xs font-medium uppercase tracking-wide text-zinc-500">
                {label}
              </span>
            </div>
            {headline && (
              <>
                <p className="mt-3 text-2xl font-semibold tracking-tight text-zinc-50 drop-shadow-[0_0_12px_rgba(34,211,238,0.3)]">
                  {headline.value}
                </p>
                <p className="mt-0.5 text-xs text-zinc-500">
                  {headline.caption}
                </p>
              </>
            )}
            <p className="mt-2 text-sm leading-relaxed text-zinc-300">
              {insight.message}
            </p>
          </motion.div>
        );
      })}
    </motion.div>
  );
}
