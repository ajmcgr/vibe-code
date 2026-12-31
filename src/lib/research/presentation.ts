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

export function researchHead(path: string, title: string, description: string, period?: string) {
  const canonical = site + path;
  const image = period
    ? site + "/index/report-cover/" + period
    : site + "/index/report-cover/current";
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
      { property: "og:image:height", content: "630" },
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

export function csv(snapshot: Snapshot) {
  const cell = (value: string | number) => '"' + String(value).replaceAll('"', '""') + '"';
  const rows = [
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
      String(value.value),
      String(value.sample),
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
        String(row.count),
        String(snapshot.metrics.indexed.value ?? ""),
        snapshot.day,
        "Launch + Rocket",
        "Source labels",
        "Distinct indexed products associated with this label.",
        "Labels can overlap. Source metadata coverage varies.",
      ]);
    }
  }
  return rows.map((row) => row.map(cell).join(",")).join("\r\n") + "\r\n";
}
