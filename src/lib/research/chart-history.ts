import type { ChartPoint, EditorialChart } from "./chart-design";
import { definitions, type Snapshot } from "./model";
import { date, number } from "./presentation";

export function monthlyIndexedPoints(history: Snapshot[]): ChartPoint[] {
  const ordered = [...history]
    .filter(({ day }) => new Date(Date.parse(day) + 86_400_000).getUTCDate() === 1)
    .sort((a, b) => a.day.localeCompare(b.day));
  const version = ordered.at(-1)?.version;
  return ordered
    .filter((snapshot) => snapshot.version === version)
    .map(({ day, metrics }) => ({ day, value: metrics.indexed.value }));
}

export function growthChartSpec(history: Snapshot[]): EditorialChart | null {
  const points = monthlyIndexedPoints(history);
  const observations = points.filter(({ value }) => value !== null);
  const first = observations[0];
  const last = observations.at(-1);
  if (!first || !last || observations.length < 2) return null;
  return {
    kind: "line",
    title: "Indexed products",
    period: date(first.day) + " to " + date(last.day),
    measure: "Distinct indexed products at UTC month end",
    coverage: number.format(observations.length) + " observed month ends",
    limitation: "Only validated month ends are shown. Missing periods break the line.",
    source: definitions.indexed.source,
    series: [{ label: "Indexed products", points }],
  };
}
