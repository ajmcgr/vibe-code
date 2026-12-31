import { catalogDescriptions, type CatalogDimension, type CatalogInsights } from "./catalog-data";
import {
  coverageText,
  type ChartFileFormat,
  type ChartFormat,
  type EditorialChart,
} from "./chart-design";
import { renderEditorialChart } from "./editorial-chart.server";
import {
  catalogSource,
  categoryGraphicRows,
  graphicTitle,
  indexedCoverage,
  type Graphic,
} from "./infographics";
import { definitions, indexSourceCredit, type Snapshot } from "./model";
import { date, number } from "./presentation";

const catalogNotes = {
  technology:
    "Products can have multiple labels. Counts describe directory listings, not global market share.",
  tags: "Products can carry multiple tags. Tag coverage varies by directory.",
  languages: "Products can support multiple languages. These labels describe supported languages.",
  categories: "Products can have multiple categories. Counts describe observed directory listings.",
  platforms: "Products can list multiple platforms. Counts depend on published platform labels.",
  votes:
    "Ranks include products with positive net votes. Public vote totals come from Launch listings.",
} satisfies Record<CatalogDimension["key"], string>;

export function catalogChartSpec(
  catalog: CatalogInsights,
  { key, label }: CatalogDimension,
): EditorialChart {
  const { rows, covered } = catalog[key];
  return {
    kind: key === "platforms" ? "vertical" : key === "votes" ? "table" : "horizontal",
    title: label,
    period: date(catalog.day),
    measure:
      key === "votes"
        ? "All-time public net votes"
        : catalogDescriptions[key].split(". ")[0]!.replace(/\.$/, ""),
    coverage:
      key === "votes"
        ? number.format(covered) +
          " Launch listings with vote data across " +
          number.format(catalog.products) +
          " indexed products"
        : coverageText(covered, catalog.products) + " with data",
    limitation: catalogNotes[key],
    source: catalogSource(key),
    rows,
  };
}

export function snapshotChartSpec(snapshot: Snapshot, graphic: Graphic): EditorialChart {
  const period = date(snapshot.day);
  const title = graphicTitle(graphic);
  const { total, classified } = indexedCoverage(snapshot);
  if (graphic === "overview") {
    return {
      kind: "horizontal",
      title,
      period,
      measure: "Distinct public products across the directories",
      coverage: coverageText(classified, total) + " with a mapped category",
      limitation:
        "Cross-directory matches use conservative URL matching. Some duplicates may remain.",
      source: indexSourceCredit,
      rows: [
        { label: "Indexed products", count: total },
        { label: "Mapped category", count: classified },
      ],
    };
  }
  if (graphic === "categories") {
    return {
      kind: "horizontal",
      title,
      period,
      measure: "Distinct indexed products per mapped category",
      coverage: coverageText(classified, total) + " with a mapped category",
      limitation: "Categories can overlap. The ranking excludes Other and Unclassified.",
      source: indexSourceCredit,
      rows: categoryGraphicRows(snapshot),
    };
  }
  if (graphic === "tools") {
    const rows = snapshot.tools.filter(({ label }) => label !== "Unknown or undisclosed");
    const disclosed =
      total - (snapshot.tools.find(({ label }) => label === "Unknown or undisclosed")?.count ?? 0);
    const notes = {
      title,
      period,
      measure: "Distinct indexed products with disclosed building tools",
      coverage: coverageText(Math.max(0, disclosed), total) + " with disclosed tools",
      limitation:
        "Products can disclose multiple tools. Tool adoption can only be measured where tools are disclosed.",
      source: indexSourceCredit,
    };
    return rows.length
      ? { ...notes, kind: "horizontal", rows }
      : {
          ...notes,
          kind: "statistic",
          value: "0",
          detail: "Indexed products with disclosed building tools",
        };
  }
  const { value, sample } = snapshot.metrics[graphic];
  const definition = definitions[graphic];
  const notes = {
    title,
    period,
    measure: definition.method,
    coverage:
      graphic === "indexed"
        ? number.format(sample) + " eligible source records"
        : number.format(sample) + " eligible records in the sample",
    limitation: definition.limit,
    source: definition.source,
  };
  if (graphic === "indexed")
    return {
      ...notes,
      kind: "horizontal",
      rows: [
        { label: "Eligible source records", count: sample },
        { label: "Distinct indexed products", count: value ?? 0 },
      ],
    };
  return {
    ...notes,
    kind: "statistic",
    value: value === null ? "Unavailable" : number.format(value),
    detail: value === null ? "Evidence unavailable for this capture" : coverageText(value, sample),
  };
}

export function infographic(snapshot: Snapshot, graphic: Graphic): Uint8Array<ArrayBuffer>;
export function infographic(
  snapshot: Snapshot,
  graphic: Graphic,
  profile: ChartFormat,
  format: ChartFileFormat,
): string | Uint8Array<ArrayBuffer>;
export function infographic(
  snapshot: Snapshot,
  graphic: Graphic,
  profile: ChartFormat = "social",
  format: ChartFileFormat = "png",
) {
  return renderEditorialChart(snapshotChartSpec(snapshot, graphic), profile, format);
}

export function catalogInfographic(
  catalog: CatalogInsights,
  dimension: CatalogDimension,
): Uint8Array<ArrayBuffer>;
export function catalogInfographic(
  catalog: CatalogInsights,
  dimension: CatalogDimension,
  profile: ChartFormat,
  format: ChartFileFormat,
): string | Uint8Array<ArrayBuffer>;
export function catalogInfographic(
  catalog: CatalogInsights,
  dimension: CatalogDimension,
  profile: ChartFormat = "social",
  format: ChartFileFormat = "png",
) {
  return renderEditorialChart(catalogChartSpec(catalog, dimension), profile, format);
}
