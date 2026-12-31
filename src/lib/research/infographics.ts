import { catalogDimensions, type CatalogDimension } from "./catalog-data";
import { definitions, indexSourceCredit, type Snapshot } from "./model";
import { date, number } from "./presentation";
import { chartFormats, type ChartFormat } from "./chart-design";

export const infographicDimensions = chartFormats.social;
export const graphicIds = [
  "overview",
  "categories",
  "indexed",
  "aiVerified",
  "tools",
  "forSale",
] as const;
export type Graphic = (typeof graphicIds)[number];
type CatalogGraphic = `catalog-${CatalogDimension["key"]}`;

export function catalogGraphicId(key: CatalogDimension["key"]): CatalogGraphic {
  return `catalog-${key}`;
}

export function catalogGraphicFor(id: string) {
  return catalogDimensions.find(({ key }) => catalogGraphicId(key) === id);
}

export function catalogSource(key: CatalogDimension["key"]) {
  return key === "votes" ? "Launch public net votes" : indexSourceCredit;
}

export function graphicFor(id: string): Graphic | undefined {
  return graphicIds.find((value) => value === id);
}

export function categoryGraphicRows(snapshot: Snapshot) {
  return snapshot.categories.filter(({ label }) => label !== "Unclassified" && label !== "Other");
}

export function graphicTitle(graphic: Graphic) {
  if (graphic === "overview") return "Indexed products at a glance";
  if (graphic === "categories") return "Most common product categories";
  if (graphic === "tools") return "Building tools";
  return definitions[graphic].title;
}

export function graphicAvailable(snapshot: Snapshot, graphic: Graphic) {
  if (graphic === "overview") return snapshot.metrics.indexed.value !== null;
  if (graphic === "categories") return categoryGraphicRows(snapshot).length > 0;
  if (graphic === "tools") return snapshot.metrics.indexed.value !== null;
  return snapshot.metrics[graphic].value !== null;
}

export function infographicPath(day: string, graphic: Graphic | CatalogGraphic) {
  return "/index/infographics/" + day + "/" + graphic;
}

export function dataPath(params: {
  day?: string;
  period?: string;
  graphic?: Graphic | CatalogGraphic | "growth";
  format?: "csv" | "xlsx" | "pdf" | "png" | "svg";
  size?: ChartFormat;
  inline?: boolean;
}) {
  const query = new URLSearchParams();
  if (params.day) query.set("day", params.day);
  if (params.period) query.set("period", params.period);
  if (params.graphic) query.set("graphic", params.graphic);
  if (params.format) query.set("format", params.format);
  if (params.size) query.set("size", params.size);
  if (params.inline) query.set("inline", "1");
  return "/index/data" + (query.size ? "?" + query.toString() : "");
}

export function graphicCaption(snapshot: Snapshot, graphic: Graphic) {
  const when = date(snapshot.day) + " UTC";
  if (graphic === "categories") {
    return (
      "Leading indexed categories on " +
      when +
      ". " +
      categoryGraphicRows(snapshot)
        .map(({ label, count }) => label + " " + number.format(count))
        .join("; ") +
      "."
    );
  }
  if (graphic === "tools") return "Disclosed building tools on " + when + ".";
  const current = snapshot.metrics[graphic === "overview" ? "indexed" : graphic].value;
  return current === null
    ? "Data unavailable"
    : number.format(current) +
        " " +
        (graphic === "overview" ? "indexed products" : graphicTitle(graphic).toLowerCase()) +
        " on " +
        when +
        ".";
}

export function indexedCoverage(snapshot: Snapshot) {
  const total = snapshot.metrics.indexed.value ?? 0;
  const unclassified =
    snapshot.categories.find(({ label }) => label === "Unclassified")?.count ?? 0;
  return { total, classified: Math.max(0, total - unclassified), unclassified };
}
