export const chartColors = {
  paper: "#f5f5f7",
  wordmark: "#111111",
  ink: "#152634",
  muted: "#495863",
  rule: "#d5d9df",
  grid: "#e0e3e8",
  purple: "#523abf",
  bar: "#3d68ba",
  teal: "#207266",
  slate: "#526779",
  hover: "#edebf6",
} as const;

export const chartVariables = {
  "--chart-background": chartColors.paper,
  "--chart-ink": chartColors.ink,
  "--chart-muted": chartColors.muted,
  "--chart-line": chartColors.rule,
  "--chart-grid": chartColors.grid,
  "--chart-bar": chartColors.bar,
  "--chart-hover": chartColors.hover,
};

export const seriesColors = [chartColors.purple, chartColors.teal, chartColors.slate] as const;

export const chartFormats = {
  social: { label: "Social · 1200 × 675", width: 1200, height: 675, scale: 1, rows: 10 },
  editorial: { label: "Editorial · 1200 × 1000", width: 1200, height: 1000, scale: 1, rows: 12 },
  portrait: { label: "Portrait · 1080 × 1350", width: 1080, height: 1350, scale: 1, rows: 14 },
  publication: {
    label: "Publication · 2400 × 2000",
    width: 1200,
    height: 1000,
    scale: 2,
    rows: 12,
  },
} as const;

export type ChartFormat = keyof typeof chartFormats;
export type ChartFileFormat = "png" | "svg";

export function chartFormatFor(value: string): ChartFormat | undefined {
  return Object.hasOwn(chartFormats, value) ? (value as ChartFormat) : undefined;
}

export type ChartValue = { label: string; count: number };
export type ChartPoint = { day: string; value: number | null };
export type ChartSeries = { label: string; points: ChartPoint[] };

type ChartNotes = {
  title: string;
  period: string;
  measure: string;
  coverage: string;
  limitation: string;
  source: string;
};

export type EditorialChart = ChartNotes &
  (
    | { kind: "horizontal" | "vertical" | "table"; rows: ChartValue[] }
    | { kind: "line"; series: ChartSeries[] }
    | { kind: "statistic"; value: string; detail: string }
  );

export function coverageText(covered: number, total: number) {
  const numbers = new Intl.NumberFormat("en");
  if (total <= 0) return "0 of 0 products";
  const share = new Intl.NumberFormat("en", { style: "percent", maximumFractionDigits: 1 });
  const fraction = covered / total;
  const percent = fraction > 0 && fraction < 0.001 ? "<0.1%" : share.format(fraction);
  return numbers.format(covered) + " of " + numbers.format(total) + " products (" + percent + ")";
}

export function scaleFor(max: number) {
  const step = Math.max(1, max / 4);
  const magnitude = 10 ** Math.floor(Math.log10(step));
  const tick = Math.ceil(
    magnitude * ([1, 2, 2.5, 5, 10].find((item) => item >= step / magnitude) ?? 10),
  );
  return { tick, ceiling: Math.max(tick, Math.ceil(max / tick) * tick) };
}

export function orderedRows(rows: ChartValue[]) {
  return [...rows].sort((a, b) => b.count - a.count || a.label.localeCompare(b.label, "en"));
}
