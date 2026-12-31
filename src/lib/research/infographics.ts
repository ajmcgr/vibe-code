import { definitions, metrics, type Snapshot } from "./model";
import { date, number } from "./presentation";

export const infographicDimensions = { width: 1200, height: 750 } as const;

export const graphicIds = ["overview", "categories", ...metrics] as const;
export type Graphic = (typeof graphicIds)[number];

export function graphicFor(id: string): Graphic | undefined {
  return graphicIds.find((value) => value === id);
}

export function categoryGraphicRows(snapshot: Snapshot) {
  return snapshot.categories
    .filter(({ label }) => label !== "Unclassified" && label !== "Other")
    .slice(0, 5);
}

export function graphicTitle(graphic: Graphic) {
  if (graphic === "overview") return "Where indexed products are listed";
  if (graphic === "categories") return "Most common product categories";
  return definitions[graphic].title;
}

export function graphicAvailable(snapshot: Snapshot, graphic: Graphic) {
  if (graphic === "overview") return snapshot.metrics.indexed.value !== null;
  if (graphic === "categories") return categoryGraphicRows(snapshot).length > 0;
  return snapshot.metrics[graphic].value !== null;
}

export function infographicPath(day: string, graphic: Graphic) {
  return "/index/infographics/" + day + "/" + graphic;
}

export function dataPath(params: {
  day?: string;
  period?: string;
  graphic?: Graphic;
  format?: "csv" | "xlsx" | "pdf" | "png";
  inline?: boolean;
}) {
  const query = new URLSearchParams();
  if (params.day) query.set("day", params.day);
  if (params.period) query.set("period", params.period);
  if (params.graphic) query.set("graphic", params.graphic);
  if (params.format) query.set("format", params.format);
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
  if (graphic === "overview") {
    const overlap = directoryOverlap(snapshot);
    if (overlap)
      return `${number.format(overlap.indexed)} indexed products on ${when}. ${number.format(overlap.launchOnly)} on Launch only, ${number.format(overlap.shared)} on both directories and ${number.format(overlap.rocketOnly)} on Rocket only.`;
  }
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

export function directoryOverlap(snapshot: Snapshot) {
  const launch = snapshot.metrics.launched.value;
  const rocket = snapshot.metrics.discoverable.value;
  const indexed = snapshot.metrics.indexed.value;
  if (launch === null || rocket === null || indexed === null) return null;
  const shared = launch + rocket - indexed;
  if (shared < 0 || shared > Math.min(launch, rocket)) return null;
  return { launchOnly: launch - shared, shared, rocketOnly: rocket - shared, indexed };
}
