import { launchDimensions, type LaunchInsights } from "./launch-data";
import { definitions, metrics, type Snapshot } from "./model";

export const site = "https://vibecodebook.org";
export const number = new Intl.NumberFormat("en");
export const date = (value: string) =>
  new Intl.DateTimeFormat("en", {
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(value));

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
      { property: "og:image:height", content: imagePath ? "750" : "630" },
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

export function dataRows(snapshot: Snapshot, launch?: LaunchInsights | null, printLimit?: number) {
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
  for (const metric of metrics) {
    const value = snapshot.metrics[metric];
    if (value.value === null) continue;
    const d = definitions[metric];
    rows.push([
      d.title,
      value.value,
      value.sample,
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
        "Launch + Rocket, including Vibe Coded It through Launch",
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
      snapshot.metrics.launched.value ?? "",
      snapshot.day,
      "Vibe Coded It through Launch",
      "Observed",
      "Launched submissions tagged to the Vibe Coded It campaign.",
      "Included in Launch totals.",
    ]);
  if (launch) {
    for (const { key, label } of launchDimensions) {
      const distribution = launch[key];
      for (const row of distribution.rows.slice(0, printLimit)) {
        rows.push([
          "Launch " + label + " / " + row.label,
          row.count,
          launch.products,
          launch.observedAt,
          "Launch public directory",
          key === "votes" ? "Public net votes" : "Attached labels",
          key === "votes"
            ? "All-time upvotes minus downvotes."
            : "Distinct launched products listing this label.",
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

export function csv(snapshot: Snapshot, launch?: LaunchInsights | null) {
  const cell = (value: string | number) => {
    const literal = typeof value === "string" && /^[\s]*[=+@-]/.test(value) ? "'" + value : value;
    return '"' + String(literal).replaceAll('"', '""') + '"';
  };
  return (
    dataRows(snapshot, launch)
      .map((row) => row.map(cell).join(","))
      .join("\r\n") + "\r\n"
  );
}
