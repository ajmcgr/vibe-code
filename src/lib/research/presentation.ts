import { catalogDimensions, type CatalogInsights } from "./catalog-data";
import { chartFormats } from "./chart-design";
import {
  definitions,
  indexSourceCredit,
  publicMetrics,
  usesCombinedSample,
  type Snapshot,
} from "./model";

export const site = "https://vibecodebook.org";
export const indexDomain = "vibecodeindex.org";
export const number = new Intl.NumberFormat("en");
export const date = (value: string) =>
  new Intl.DateTimeFormat("en", {
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(value));

export const captureTime = (value: string) =>
  date(value) +
  " at " +
  new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "UTC" }).format(
    new Date(value),
  ) +
  " UTC";

export const periodName = (value: string) =>
  new Intl.DateTimeFormat("en", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(value + "-01T00:00:00Z"));

export function researchHead(
  path: string,
  title: string,
  description: string,
  period?: string,
  imagePath?: string,
) {
  const canonical = site + path;
  const image =
    site +
    (imagePath ?? (period ? "/index/report-cover/" + period : "/index/report-cover/current"));
  return {
    links: [{ rel: "canonical", href: canonical }],
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:site_name", content: "Vibe Code Index" },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:url", content: canonical },
      { property: "og:image", content: image },
      { property: "og:image:width", content: "1200" },
      {
        property: "og:image:height",
        content: imagePath ? String(chartFormats.social.height) : "630",
      },
      {
        property: "og:image:alt",
        content: period ? "The Monthly Vibe Code Report, " + periodName(period) : "Vibe Code Index",
      },
      { property: "og:type", content: period ? "article" : "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: title },
      { name: "twitter:description", content: description },
      { name: "twitter:image", content: image },
    ],
  };
}

export function dataRows(
  snapshot: Snapshot,
  catalog?: CatalogInsights | null,
  printLimit?: number,
) {
  const rows: (string | number)[][] = [
    [
      "Metric",
      "Value",
      "Sample",
      "Snapshot UTC",
      "Source",
      "Evidence",
      "Definition",
      "Limitations",
    ],
  ];
  for (const metric of publicMetrics) {
    const value = snapshot.metrics[metric];
    if (value.value === null) continue;
    const d = definitions[metric];
    rows.push([
      d.title,
      value.value,
      usesCombinedSample(metric) ? value.sample : "",
      snapshot.day,
      d.source,
      d.evidence,
      d.method,
      d.limit,
    ]);
  }
  for (const [name, breakdown] of [
    ["Building tools", snapshot.tools],
    ["Categories", snapshot.categories],
  ] as const) {
    for (const row of breakdown) {
      rows.push([
        name + " / " + row.label,
        row.count,
        snapshot.metrics.indexed.value ?? "",
        snapshot.day,
        indexSourceCredit,
        "Source labels",
        "Distinct indexed products associated with this label.",
        "Labels can overlap. Source metadata coverage varies.",
      ]);
    }
  }
  if (snapshot.directories)
    rows.push([
      "Vibe Coded It launched products",
      snapshot.directories.vibeCodedIt,
      "",
      snapshot.day,
      "Vibe Coded It",
      "Observed",
      "Launched submissions tagged to the Vibe Coded It campaign.",
      "Included in Launch totals.",
    ]);
  if (catalog) {
    for (const { key, label } of catalogDimensions) {
      const distribution = catalog[key];
      for (const row of distribution.rows.slice(0, printLimit)) {
        rows.push([
          label + " / " + row.label,
          row.count,
          catalog.products,
          catalog.observedAt,
          key === "votes" ? "Launch public vote totals" : indexSourceCredit,
          key === "votes" ? "Public net votes" : "Attached labels",
          key === "votes"
            ? "All-time upvotes minus downvotes."
            : "Distinct indexed products listing this label.",
          key === "votes"
            ? "Only products with positive net votes are ranked."
            : printLimit
              ? "Labels can overlap. This print view includes up to " +
                printLimit +
                " labels per dimension."
              : "Labels can overlap.",
        ]);
      }
    }
  }
  return rows;
}

export function csv(snapshot: Snapshot, catalog?: CatalogInsights | null) {
  const cell = (value: string | number) => {
    const literal = typeof value === "string" && /^[\s]*[=+@-]/.test(value) ? "'" + value : value;
    return '"' + String(literal).replaceAll('"', '""') + '"';
  };
  return (
    dataRows(snapshot, catalog)
      .map((row) => row.map(cell).join(","))
      .join("\r\n") + "\r\n"
  );
}
