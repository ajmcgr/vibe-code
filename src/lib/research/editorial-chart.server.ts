import { indexWordmark } from "@/lib/brand";
import { indexWordmarkPath } from "./index-wordmark-art.server";
import {
  chartFormats,
  orderedRows,
  type ChartFileFormat,
  type ChartFormat,
  type EditorialChart,
} from "./chart-design";
import { drawEditorialChart } from "./chart-layout";
import { measureGraphicText, renderGraphic, type Color } from "./cover.server";
import { glyphs } from "./cover-font.server";
import { number } from "./presentation";

const rgb = (hex: string): Color => [
  parseInt(hex.slice(1, 3), 16),
  parseInt(hex.slice(3, 5), 16),
  parseInt(hex.slice(5, 7), 16),
];

function bitmapText(value: string) {
  return Array.from(value, (letter) => {
    if (glyphs.includes(letter)) return letter;
    if ("–—−".includes(letter)) return "-";
    if ("’‘".includes(letter)) return "";
    const simple = letter.normalize("NFD").replace(/\p{Mark}/gu, "");
    return simple && glyphs.includes(simple)
      ? simple
      : "(U+" + letter.codePointAt(0)?.toString(16).toUpperCase() + ")";
  }).join("");
}

const bitmapScale = (size: number) => size / 48;
const xml = (value: string) =>
  value
    .replace(/[^\u0009\u000a\u000d\u0020-\ud7ff\ue000-\ufffd\u{10000}-\u{10ffff}]/gu, "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");

export function renderEditorialChart(
  chart: EditorialChart,
  profile?: ChartFormat,
  format?: "png",
): Uint8Array<ArrayBuffer>;
export function renderEditorialChart(
  chart: EditorialChart,
  profile: ChartFormat,
  format: "svg",
): string;
export function renderEditorialChart(
  chart: EditorialChart,
  profile: ChartFormat,
  format: ChartFileFormat,
): string | Uint8Array<ArrayBuffer>;
export function renderEditorialChart(
  chart: EditorialChart,
  profile: ChartFormat = "social",
  format: ChartFileFormat = "png",
) {
  const { width, height, scale, rows } = chartFormats[profile];
  if (format === "png") {
    return renderGraphic(
      (surface) => {
        drawEditorialChart(
          {
            wordmark: (x, baseline, size) =>
              surface.wordmark(x * scale, baseline * scale, size * scale),
            rect: (x, y, w, h, ink) =>
              surface.rect(
                Math.round(x * scale),
                Math.round(y * scale),
                Math.max(1, Math.round(w * scale)),
                Math.max(1, Math.round(h * scale)),
                rgb(ink),
              ),
            line: (x1, y1, x2, y2, weight, ink) =>
              surface.line(
                x1 * scale,
                y1 * scale,
                x2 * scale,
                y2 * scale,
                weight * scale,
                rgb(ink),
              ),
            text: (value, x, y, size, ink, weight = "regular") =>
              surface.text(
                bitmapText(value),
                x * scale,
                y * scale - size * scale * 0.08,
                bitmapScale(size) * scale,
                rgb(ink),
                weight,
              ),
            measure: (value, size, weight = "regular") =>
              surface.measure(bitmapText(value), bitmapScale(size) * scale, weight) / scale,
          },
          chart,
          profile,
        );
      },
      { width: width * scale, height: height * scale },
    );
  }
  const elements: string[] = [];
  const n = (value: number) => Number(value.toFixed(2));
  drawEditorialChart(
    {
      wordmark: (x, baseline, size) =>
        elements.push(
          `<g transform="translate(${n(x)} ${n(baseline)}) scale(${size / 1000})" fill="${indexWordmark.color}" role="img" aria-label="${indexWordmark.text}"><path d="${indexWordmarkPath}"/></g>`,
        ),
      rect: (x, y, w, h, ink) =>
        elements.push(
          `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" fill="${ink}"/>`,
        ),
      line: (x1, y1, x2, y2, weight, ink) =>
        elements.push(
          `<path d="M${n(x1)} ${n(y1)}L${n(x2)} ${n(y2)}" fill="none" stroke="${ink}" stroke-width="${weight}" stroke-linecap="round"/>`,
        ),
      text: (value, x, y, size, ink, weight = "regular") =>
        elements.push(
          `<text x="${n(x)}" y="${n(y + size * 0.79)}" font-size="${size}" font-weight="${weight === "bold" ? 700 : 400}" fill="${ink}">${xml(value)}</text>`,
        ),
      measure: (value, size, weight = "regular") =>
        measureGraphicText(bitmapText(value), bitmapScale(size) * scale, weight) / scale,
    },
    chart,
    profile,
  );
  const details =
    "rows" in chart
      ? orderedRows(chart.rows)
          .slice(0, rows)
          .map(({ label, count }) => label + ": " + number.format(count))
          .join(". ")
      : chart.kind === "statistic"
        ? chart.value + ". " + chart.detail
        : chart.kind === "line"
          ? chart.series
              .map(
                ({ label, points }) =>
                  label +
                  ". " +
                  points
                    .map(
                      ({ day, value }) =>
                        day + ": " + (value === null ? "missing" : number.format(value)),
                    )
                    .join(". "),
              )
              .join(". ")
          : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width * scale}" height="${height * scale}" viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="title description"><title id="title">${xml(chart.title)}</title><desc id="description">${xml([indexWordmark.text, chart.period, chart.measure, chart.coverage, chart.limitation, chart.source, details].filter(Boolean).join(". "))}</desc><g font-family="Inter, system-ui, sans-serif">${elements.join("")}</g></svg>`;
}
