import { vibeCodeWordmark } from "@/lib/brand";
import {
  chartColors as color,
  chartFormats,
  orderedRows,
  scaleFor,
  seriesColors,
  type ChartFormat,
  type ChartSeries,
  type ChartValue,
  type EditorialChart,
} from "./chart-design";
import { indexDomain, number } from "./presentation";
import { previousMonth } from "./model";

type Weight = "regular" | "bold";
export type ChartSurface = {
  text: (value: string, x: number, y: number, size: number, ink: string, weight?: Weight) => void;
  measure: (value: string, size: number, weight?: Weight) => number;
  rect: (x: number, y: number, width: number, height: number, ink: string) => void;
  line: (x1: number, y1: number, x2: number, y2: number, width: number, ink: string) => void;
};

function wrap(surface: ChartSurface, value: string, width: number, size: number, weight?: Weight) {
  const lines: string[] = [];
  let line = "";
  for (const word of value.split(/\s+/)) {
    if (line && surface.measure(line + " " + word, size, weight) > width) {
      lines.push(line);
      line = "";
    }
    if (surface.measure(word, size, weight) > width) {
      for (const character of word) {
        if (line && surface.measure(line + character, size, weight) > width) {
          lines.push(line);
          line = "";
        }
        line += character;
      }
    } else {
      line = line ? line + " " + word : word;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function fit(surface: ChartSurface, value: string, width: number, size: number) {
  if (surface.measure(value, size) <= width) return value;
  const chars = Array.from(value);
  while (chars.length && surface.measure(chars.join("") + "...", size) > width) chars.pop();
  return chars.join("") + "...";
}

function rightText(
  surface: ChartSurface,
  value: string,
  right: number,
  y: number,
  size: number,
  ink: string = color.muted,
) {
  surface.text(value, right - surface.measure(value, size), y, size, ink);
}

type Plot = { left: number; right: number; top: number; bottom: number; type: ChartFormat };

function horizontal(surface: ChartSurface, rows: ChartValue[], plot: Plot) {
  const { left, right, top, bottom, type } = plot;
  const size = type === "social" ? 24 : type === "portrait" ? 29 : 26;
  const maxStep = type === "social" ? 39 : type === "portrait" ? 62 : 55;
  const step = Math.min(maxStep, (bottom - top - 29) / rows.length);
  const labelLimit = (right - left) * (type === "portrait" ? 0.38 : 0.32);
  const labelWidth = Math.min(
    labelLimit,
    Math.max(115, ...rows.map(({ label }) => surface.measure(label, size))),
  );
  const x = left + labelWidth + 20;
  const valueSpace = Math.max(
    72,
    ...rows.map(({ count }) => surface.measure(number.format(count), size) + 16),
  );
  const width = right - x - valueSpace;
  const plotEnd = top + rows.length * step;
  const { ceiling, tick } = scaleFor(Math.max(...rows.map(({ count }) => count)));
  const height = Math.min(19, Math.floor(step * 0.49));
  for (let n = 0; n <= ceiling; n += tick) {
    const gridX = x + (n / ceiling) * width;
    surface.rect(gridX, top, 1, plotEnd - top, n === 0 ? color.rule : color.grid);
    const label = number.format(n);
    surface.text(label, gridX - surface.measure(label, 17) / 2, plotEnd + 5, 17, color.muted);
  }
  rows.forEach(({ label, count }, i) => {
    const middle = top + (i + 0.5) * step;
    const end = (count / ceiling) * width;
    const labels = wrap(surface, label, labelWidth, size);
    const labelSize = labels.length > 1 && step >= 48 ? size - 5 : size;
    const lines = wrap(surface, label, labelWidth, labelSize);
    const slots = Math.min(3, Math.max(1, Math.floor(step / (labelSize + 2))), lines.length);
    lines.slice(0, slots).forEach((line, index) => {
      const caption =
        index === slots - 1
          ? fit(surface, lines.slice(index).join(" "), labelWidth, labelSize)
          : line;
      surface.text(
        caption,
        left,
        middle - (slots / 2 - index) * (labelSize + 2),
        labelSize,
        color.ink,
      );
    });
    if (count > 0) surface.rect(x + 1, middle - height / 2, Math.max(1, end), height, color.purple);
    surface.text(number.format(count), x + end + 12, middle - size / 2, size, color.ink);
  });
}

function yGrid(surface: ChartSurface, plot: Plot, max: number, reserveRight = 0) {
  const { left, right, top, bottom } = plot;
  const { ceiling, tick } = scaleFor(max);
  const x = left + surface.measure(number.format(ceiling), 17) + 17;
  const end = right - reserveRight;
  const y = (value: number) => bottom - (value / ceiling) * (bottom - top);
  for (let n = 0; n <= ceiling; n += tick) {
    surface.rect(x, y(n), end - x, 1, n === 0 ? color.rule : color.grid);
    rightText(surface, number.format(n), x - 12, y(n) - 9, 17);
  }
  return { x, end, y };
}

function vertical(surface: ChartSurface, rows: ChartValue[], plot: Plot) {
  const { x, end, y } = yGrid(
    surface,
    { ...plot, top: plot.top + 25, bottom: plot.bottom - 46 },
    Math.max(...rows.map(({ count }) => count)),
  );
  const step = (end - x) / rows.length;
  const width = Math.min(72, Math.floor(step * 0.52));
  rows.forEach(({ label, count }, i) => {
    const center = x + (i + 0.5) * step;
    if (count > 0)
      surface.rect(center - width / 2, y(count), width, Math.max(1, y(0) - y(count)), color.purple);
    const value = number.format(count);
    surface.text(value, center - surface.measure(value, 20) / 2, y(count) - 25, 20, color.ink);
    const lines = wrap(surface, label, step - 12, 18);
    lines.slice(0, 2).forEach((line, j) => {
      const caption =
        j === 1 && lines.length > 2 ? fit(surface, lines.slice(j).join(" "), step - 12, 18) : line;
      surface.text(
        caption,
        center - surface.measure(caption, 18) / 2,
        y(0) + 9 + 20 * j,
        18,
        color.ink,
      );
    });
  });
}

function rankedTable(surface: ChartSurface, rows: ChartValue[], plot: Plot) {
  const { left, right, top, bottom } = plot;
  const step = Math.min(49, (bottom - top - 27) / rows.length);
  surface.text("Rank / product", left, top, 19, color.muted);
  rightText(surface, "Net votes", right, top, 19);
  rows.forEach(({ label, count }, i) => {
    const y = top + 23 + i * step;
    surface.rect(left, y, right - left, 1, color.grid);
    surface.text(String(i + 1), left, y + 6, 20, color.muted);
    surface.text(fit(surface, label, right - left - 180, 22), left + 49, y + 5, 22, color.ink);
    rightText(surface, number.format(count), right, y + 5, 22, color.ink);
  });
}

function timeSeries(surface: ChartSurface, series: ChartSeries[], plot: Plot) {
  const observations = series.flatMap(({ points }) => points.filter(({ value }) => value !== null));
  if (!observations.length) return false;
  const times = observations.map(({ day }) => Date.parse(day));
  const first = Math.min(...times);
  const last = Math.max(...times);
  const labelWidth = Math.min(
    (plot.right - plot.left) * 0.24,
    Math.max(110, ...series.map(({ label }) => surface.measure(label, 19) + 19)),
  );
  const { x, end, y } = yGrid(
    surface,
    { ...plot, bottom: plot.bottom - 27 },
    Math.max(...observations.map(({ value }) => value ?? 0)),
    labelWidth,
  );
  const at = (day: string) =>
    first === last ? (x + end) / 2 : x + ((Date.parse(day) - first) / (last - first)) * (end - x);
  const labels: { x: number; y: number; label: string; ink: string }[] = [];
  series.forEach(({ label, points }, i) => {
    const ink = seriesColors[i % seriesColors.length]!;
    const sorted = [...points].sort((a, b) => a.day.localeCompare(b.day));
    const linked = new Set<string>();
    sorted.forEach((point, j) => {
      const prior = sorted[j - 1];
      if (
        point.value === null ||
        !prior ||
        prior.value === null ||
        prior.day.slice(0, 7) !== previousMonth(point.day)
      )
        return;
      surface.line(at(prior.day), y(prior.value), at(point.day), y(point.value), 3, ink);
      linked.add(prior.day);
      linked.add(point.day);
    });
    for (const point of sorted) {
      if (point.value === null || linked.has(point.day)) continue;
      surface.rect(at(point.day) - 2, y(point.value) - 2, 4, 4, ink);
    }
    const endpoint = sorted.filter(({ value }) => value !== null).at(-1);
    if (endpoint && endpoint.value !== null)
      labels.push({ x: at(endpoint.day), y: y(endpoint.value), label, ink });
  });
  labels.sort((a, b) => a.y - b.y);
  labels.forEach((label, i) => {
    const lastAvailable = plot.bottom - 48 - (labels.length - 1 - i) * 24;
    const rowY = Math.min(
      lastAvailable,
      Math.max(label.y - 10, (labels[i - 1]?.y ?? plot.top - 24) + 24),
    );
    if (Math.abs(rowY + 10 - label.y) > 7) {
      surface.line(label.x + 3, label.y, label.x + 9, rowY + 10, 1, label.ink);
    }
    surface.text(fit(surface, label.label, labelWidth - 12, 19), label.x + 12, rowY, 19, label.ink);
    label.y = rowY;
  });
  const tickDate = new Intl.DateTimeFormat("en", {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
  for (const timestamp of new Set([first, last])) {
    const label = tickDate.format(new Date(timestamp));
    const left = timestamp === first ? x : end - surface.measure(label, 17);
    surface.text(label, left, plot.bottom - 19, 17, color.muted);
  }
  return true;
}

export function drawEditorialChart(
  surface: ChartSurface,
  chart: EditorialChart,
  profile: ChartFormat,
) {
  const { width, height, rows: rowLimit } = chartFormats[profile];
  const short = profile === "social";
  const pad = profile === "portrait" ? 54 : 64;
  const titleSize = short ? 49 : 56;
  const small = short ? 20 : profile === "portrait" ? 25 : 22;
  const rows = "rows" in chart ? orderedRows(chart.rows).slice(0, rowLimit) : [];
  const labelsClipped = rows.some(({ label }) => label.length > 36);
  const footer = [
    chart.limitation,
    ("rows" in chart && chart.rows.length > rows.length
      ? "Showing " + rows.length + " of " + number.format(chart.rows.length) + " ranked rows. "
      : "") + (labelsClipped ? "Full labels are available on the Index." : ""),
  ].flatMap((line) => (line ? wrap(surface, line.trim(), width - 2 * pad, small) : []));
  const footerTop = height - 65 - footer.length * (small + 6);
  surface.rect(0, 0, width, height, color.paper);
  surface.text(vibeCodeWordmark, pad, 31, 42, color.wordmark, "bold");
  rightText(surface, chart.period, width - pad, 45, small + 1);
  surface.rect(pad, 86, width - 2 * pad, 1, color.rule);
  const title = wrap(surface, chart.title, width - 2 * pad, titleSize, "bold");
  title.forEach((line, i) =>
    surface.text(line, pad, 105 + i * (titleSize + 5), titleSize, color.ink, "bold"),
  );
  const summary = [
    ...wrap(surface, chart.measure, width - 2 * pad, small + 3),
    ...wrap(surface, chart.coverage, width - 2 * pad, small),
  ];
  const summaryTop = 110 + title.length * (titleSize + 5);
  summary.forEach((line, i) =>
    surface.text(line, pad, summaryTop + i * (small + 6), i ? small : small + 3, color.muted),
  );
  const plot = {
    left: pad,
    right: width - pad,
    top: summaryTop + summary.length * (small + 6) + (short ? 10 : 24),
    bottom: footerTop - 15,
    type: profile,
  };
  if (chart.kind === "statistic") {
    const middle = (plot.top + plot.bottom) / 2;
    surface.text(chart.value, pad, middle - 76, 105, color.purple, "bold");
    wrap(surface, chart.detail, width - 2 * pad, 29).forEach((line, i) =>
      surface.text(line, pad, middle + 48 + i * 34, 29, color.ink),
    );
  } else if (chart.kind === "line") {
    if (!timeSeries(surface, chart.series, plot))
      surface.text("No observations in this period.", pad, plot.top + 30, 25, color.muted);
  } else if (!rows.length) {
    surface.text("No observations in this capture.", pad, plot.top + 30, 25, color.muted);
  } else if (chart.kind === "horizontal") horizontal(surface, rows, plot);
  else if (chart.kind === "vertical") vertical(surface, rows, plot);
  else rankedTable(surface, rows, plot);

  footer.forEach((line, i) =>
    surface.text(line, pad, footerTop + i * (small + 6), small, color.muted),
  );
  surface.rect(pad, height - 52, width - 2 * pad, 1, color.rule);
  surface.text("Source: " + chart.source, pad, height - 41, small, color.muted);
  rightText(surface, indexDomain, width - pad, height - 41, small);
}
