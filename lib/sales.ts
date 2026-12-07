export type SalesRow = {
  id: number;
  month: string;
  region: string;
  sales: number;
  target: number;
  newCustomers: number;
};

// Validated categorical palette (dark mode): slot 1 = Sales, slot 2 = Target.
export const SERIES_COLORS = { sales: "#3987e5", target: "#d95926" } as const;

// Chart chrome: recessive grid/axes, muted ink for ticks.
export const CHART_INK = {
  muted: "#898781",
  grid: "#2c2c2a",
  baseline: "#383835",
  tooltipBg: "#0b0b12",
  tooltipText: "#f0efec",
  tooltipItem: "#c3c2b7",
} as const;

const MONTH_SHORT = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

/** "2026-01" -> "Jan" */
export const monthShort = (month: string): string =>
  MONTH_SHORT[Number(month.split("-")[1]) - 1] ?? month;

/** "2026-01" -> "Jan 2026" */
export const monthLong = (month: string): string =>
  `${monthShort(month)} ${month.split("-")[0]}`;

export const usd = (n: number): string =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(n);
