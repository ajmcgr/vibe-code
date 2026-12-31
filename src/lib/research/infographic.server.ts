import { vibeCodeWordmark } from "@/lib/brand";
import { renderGraphic, type Color, type GraphicSurface } from "./cover.server";
import { catalogPreviewRows, type CatalogDimension, type CatalogInsights } from "./catalog-data";
import {
  catalogSource,
  categoryGraphicRows,
  indexedCoverage,
  graphicTitle,
  infographicDimensions,
  type Graphic,
} from "./infographics";
import { definitions, indexSourceCredit, type Snapshot } from "./model";
import { date, indexDomain, number } from "./presentation";

const paper = [245, 245, 247] as const;
const ink = [21, 38, 52] as const;
const muted = [71, 85, 94] as const;
const rule = [209, 217, 215] as const;
const violet = [82, 58, 191] as const;
const teal = [32, 114, 102] as const;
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
    const labelWidth = x - left - 18;
    let label = row.label;
    if (surface.measure(label, 0.59, "regular") > labelWidth) {
      const characters = Array.from(label);
      do {
        characters.pop();
        label = characters.join("") + "...";
      } while (surface.measure(label, 0.59, "regular") > labelWidth);
    }
    surface.text(label, left, center - 20, 0.59, ink, "regular");
    if (end > 0) surface.rect(x + 1, center - 13, end, 26, row.color);
    if (end === 0) surface.rect(x, center - 2, 4, 4, row.color);
    surface.text(number.format(row.count), x + end + 13, center - 20, 0.6, ink);
  });
}

function overview(surface: GraphicSurface, snapshot: Snapshot) {
  const { total, classified } = indexedCoverage(snapshot);
  bars(
    surface,
    [
      { label: "Indexed products", count: total, color: violet },
      { label: "With a mapped category", count: classified, color: teal },
    ],
    { top: 265, bottom: 530, x: 430 },
  );
  surface.text(
    "Counts combine public products across directories.",
    left,
    603,
    0.51,
    muted,
    "regular",
  );
}

function metricChart(
  surface: GraphicSurface,
  snapshot: Snapshot,
  graphic: Exclude<Graphic, "overview" | "categories">,
) {
  const { value, sample } = snapshot.metrics[graphic];
  if (value === null) return;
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

function renderInfographic(
  day: string,
  title: string,
  subtitle: string,
  source: string,
  plot: (surface: GraphicSurface) => void,
) {
  return renderGraphic((surface) => {
    const { rect, text } = surface;
    rect(0, 0, infographicDimensions.width, infographicDimensions.height, paper);
    text(vibeCodeWordmark, left, 30, 0.87, [17, 17, 17]);
    alignRight(surface, date(day) + " UTC", right, 41, 0.53, muted);
    rect(left, 97, totalWidth, 1, rule);

    text(title, left, 119, 1.12, ink);
    text(subtitle, left, 189, 0.54, muted, "regular");
    plot(surface);
    rect(left, 682, totalWidth, 1, rule);
    text("Source: " + source, left, 696, 0.47, muted, "regular");
    alignRight(surface, indexDomain, right, 696, 0.47, muted);
  }, infographicDimensions);
}

export function infographic(snapshot: Snapshot, graphic: Graphic) {
  const definition =
    graphic === "overview" || graphic === "categories" ? null : definitions[graphic];
  const subtitle =
    definition?.method ??
    (graphic === "overview"
      ? "Distinct products across all directories, counted once."
      : "Distinct indexed products assigned to each category");
  return renderInfographic(
    snapshot.day,
    graphicTitle(graphic),
    subtitle,
    definition?.source ?? indexSourceCredit,
    (surface) => {
      if (graphic === "overview") overview(surface, snapshot);
      else if (graphic === "categories") {
        const rows = categoryGraphicRows(snapshot).map(({ label, count }, i) => ({
          label,
          count,
          color: i === 0 ? violet : teal,
        }));
        bars(surface, rows, { top: 253, bottom: 563, x: 372 });
        surface.text(
          "Products can be classified in multiple categories.",
          left,
          632,
          0.48,
          muted,
          "regular",
        );
      } else metricChart(surface, snapshot, graphic);
    },
  );
}

export function catalogInfographic(catalog: CatalogInsights, { key, label }: CatalogDimension) {
  const { rows, covered } = catalog[key];
  const isVoteChart = key === "votes";
  const shown = rows.slice(0, catalogPreviewRows);
  const rankedBy = isVoteChart ? "All-time public net votes" : "Indexed products per label";
  const coverage =
    number.format(covered) + " of " + number.format(catalog.products) + " indexed products";
  const subtitle = rankedBy + " | " + coverage + " with data";
  return renderInfographic(catalog.day, label, subtitle, catalogSource(key), (surface) => {
    if (!shown.length) {
      surface.text("No observations for this chart.", left, 270, 0.59, ink, "regular");
      return;
    }
    bars(
      surface,
      shown.map((row) => ({ ...row, color: violet })),
      {
        top: 236,
        bottom: Math.min(610, 236 + shown.length * 60),
        x: 430,
      },
    );
    surface.text(
      "Showing " +
        number.format(shown.length) +
        " of " +
        number.format(rows.length) +
        (isVoteChart ? " ranked products." : " labels."),
      left,
      645,
      0.48,
      muted,
      "regular",
    );
  });
}
