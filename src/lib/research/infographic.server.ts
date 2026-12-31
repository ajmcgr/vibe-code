import { renderGraphic, type Color, type GraphicSurface } from "./cover.server";
import {
  categoryGraphicRows,
  directoryOverlap,
  graphicTitle,
  infographicDimensions,
  type Graphic,
} from "./infographics";
import { definitions, type Snapshot } from "./model";
import { date, number } from "./presentation";

const paper = [247, 248, 244] as const;
const ink = [21, 38, 52] as const;
const muted = [71, 85, 94] as const;
const rule = [209, 217, 215] as const;
const violet = [82, 58, 191] as const;
const teal = [32, 114, 102] as const;
const rust = [170, 75, 48] as const;
const blueGrey = [134, 156, 172] as const;
const left = 70;
const right = 1130;
const totalWidth = right - left;

function alignRight(
  surface: GraphicSurface,
  value: string,
  x: number,
  y: number,
  size: number,
  color: Color,
  weight: "regular" | "bold" = "regular",
) {
  surface.text(value, x - surface.measure(value, size, weight), y, size, color, weight);
}

function chartScale(max: number) {
  const estimate = Math.max(1, max / 4);
  const exponent = 10 ** Math.floor(Math.log10(estimate));
  const factor = [1, 2, 2.5, 5, 10].find((step) => step * exponent >= estimate) ?? 10;
  const tick = Math.max(1, Math.round(factor * exponent));
  return { tick, ceiling: Math.max(tick, Math.ceil(max / tick) * tick) };
}

function compact(value: number) {
  return value >= 1000 ? number.format(value / 1000) + "k" : number.format(value);
}

function bars(
  surface: GraphicSurface,
  rows: { label: string; count: number; color: Color }[],
  options: { top: number; bottom: number; x: number; max?: number },
) {
  const { top, bottom, x } = options;
  const { ceiling, tick } = chartScale(options.max ?? Math.max(0, ...rows.map((row) => row.count)));
  const plotRight = right - 105;
  const plotWidth = plotRight - x;
  for (let value = 0; value <= ceiling; value += tick) {
    const tickX = Math.round(x + (value / ceiling) * plotWidth);
    surface.rect(tickX, top, 1, bottom - top, rule);
    surface.text(
      compact(value),
      tickX - surface.measure(compact(value), 0.43, "regular") / 2,
      bottom + 12,
      0.43,
      muted,
      "regular",
    );
  }
  const step = (bottom - top) / rows.length;
  rows.forEach((row, i) => {
    const center = Math.round(top + step * (i + 0.5));
    const end = Math.round((row.count / ceiling) * plotWidth);
    surface.text(row.label, left, center - 20, 0.59, ink, "regular");
    if (end > 0) surface.rect(x + 1, center - 13, end, 26, row.color);
    if (end === 0) surface.rect(x, center - 2, 4, 4, row.color);
    surface.text(number.format(row.count), x + end + 13, center - 20, 0.6, ink);
  });
}

function overview(surface: GraphicSurface, snapshot: Snapshot) {
  const overlap = directoryOverlap(snapshot);
  if (!overlap || !overlap.indexed) {
    bars(
      surface,
      [
        {
          label: "Indexed products",
          count: snapshot.metrics.indexed.value ?? 0,
          color: violet,
        },
      ],
      { top: 275, bottom: 440, x: 370 },
    );
    return;
  }
  const parts = [
    { title: "Launch only", value: overlap.launchOnly, color: teal },
    { title: "On both directories", value: overlap.shared, color: violet },
    { title: "Rocket only", value: overlap.rocketOnly, color: rust },
  ];
  surface.text(number.format(overlap.indexed), left, 244, 1.52, ink);
  surface.text(
    "distinct indexed products",
    left + 14 + surface.measure(number.format(overlap.indexed), 1.52),
    292,
    0.55,
    muted,
    "regular",
  );
  let cursor = left;
  for (const part of parts) {
    const width = Math.round((part.value / overlap.indexed) * totalWidth);
    if (width > 0) surface.rect(cursor, 363, width, 68, part.color);
    cursor += width;
  }
  parts.forEach(({ title, value, color }, i) => {
    const x = left + i * 354;
    surface.rect(x, 489, 22, 4, color);
    surface.text(title, x, 503, 0.59, ink, "regular");
    surface.text(number.format(value), x, 548, 0.85, ink);
  });
}

function metricChart(
  surface: GraphicSurface,
  snapshot: Snapshot,
  graphic: Exclude<Graphic, "overview" | "categories">,
) {
  const { value, sample } = snapshot.metrics[graphic];
  if (value === null) return;
  const overlap = directoryOverlap(snapshot);
  if (graphic === "indexed") {
    bars(
      surface,
      [
        { label: "Raw directory records", count: sample, color: blueGrey },
        { label: "Distinct indexed products", count: value, color: violet },
      ],
      { top: 265, bottom: 530, x: 415 },
    );
    surface.text(
      "A product matched on both directories contributes one indexed product.",
      left,
      603,
      0.51,
      muted,
      "regular",
    );
    return;
  }
  if (overlap && (graphic === "launched" || graphic === "discoverable")) {
    const launch = graphic === "launched";
    bars(
      surface,
      [
        {
          label: launch ? "On Launch only" : "On Rocket only",
          count: launch ? overlap.launchOnly : overlap.rocketOnly,
          color: launch ? teal : rust,
        },
        { label: "On both directories", count: overlap.shared, color: violet },
      ],
      { top: 282, bottom: 530, x: 395 },
    );
    surface.text(
      `${number.format(value)} ${launch ? "launched products in total" : "discoverable apps in total"}`,
      left,
      212,
      0.85,
      ink,
    );
    return;
  }
  const share = sample ? (100 * value) / sample : null;
  if (share !== null) {
    const caption =
      share > 0 && share < 0.01
        ? "<0.01%"
        : new Intl.NumberFormat("en", {
            style: "percent",
            maximumFractionDigits: 2,
          }).format(share / 100);
    surface.text(caption, left, 224, 1.04, teal);
    surface.text(
      "of the eligible sample",
      left + surface.measure(caption, 1.04) + 19,
      252,
      0.55,
      muted,
      "regular",
    );
  }
  bars(
    surface,
    [
      { label: "Eligible sample", count: sample, color: blueGrey },
      { label: "Apps meeting the definition", count: value, color: violet },
    ],
    { top: 306, bottom: 546, x: 447 },
  );
  surface.text(
    "Bars share a zero baseline. Read the labels for small counts.",
    left,
    615,
    0.48,
    muted,
    "regular",
  );
}

export function infographic(snapshot: Snapshot, graphic: Graphic) {
  return renderGraphic((surface) => {
    const { rect, text } = surface;
    rect(0, 0, infographicDimensions.width, infographicDimensions.height, paper);
    rect(left, 59, 37, 4, violet);
    text("Vibe Code Index", left + 53, 39, 0.57, ink);
    alignRight(surface, date(snapshot.day) + " UTC", right, 41, 0.53, muted);
    rect(left, 97, totalWidth, 1, rule);

    text(graphicTitle(graphic), left, 119, 1.12, ink);
    const subtitle =
      graphic === "overview"
        ? "Cross-listed products are counted once."
        : graphic === "categories"
          ? "Distinct indexed products assigned to each category"
          : definitions[graphic].method;
    text(subtitle, left, 189, 0.54, muted, "regular");

    if (graphic === "overview") overview(surface, snapshot);
    else if (graphic === "categories") {
      const rows = categoryGraphicRows(snapshot).map(({ label, count }, i) => ({
        label,
        count,
        color: i === 0 ? violet : teal,
      }));
      bars(surface, rows, { top: 253, bottom: 563, x: 372 });
      text("Products can be classified in multiple categories.", left, 632, 0.48, muted, "regular");
    } else metricChart(surface, snapshot, graphic);

    const source =
      graphic === "overview" || graphic === "categories"
        ? "Rocket and Launch (including Vibe Coded It)"
        : definitions[graphic].source;
    rect(left, 682, totalWidth, 1, rule);
    text("Source: " + source, left, 696, 0.47, muted, "regular");
    alignRight(surface, "vibecodebook.org/index", right, 696, 0.47, muted);
  }, infographicDimensions);
}
