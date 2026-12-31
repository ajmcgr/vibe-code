import { type Feed, type Snapshot, type Source } from "./model";

export function matchUrl(raw: string | null): string | null {
  if (!raw) return null;
  try {
    const url = new URL(raw);
    if (
      !["https:", "http:"].includes(url.protocol) ||
      url.username ||
      url.password ||
      url.port ||
      url.search ||
      url.hash ||
      !url.hostname.includes(".") ||
      /^(?:\d+\.)+\d+$/.test(url.hostname)
    )
      return null;
    const host = url.hostname.replace(/\.$/, "").replace(/^www\./, "");
    if (
      ["github.com", "notion.so", "linktr.ee", "apps.apple.com", "play.google.com"].includes(host)
    )
      return null;
    return host + url.pathname.replace(/\/$/, "");
  } catch {
    return null;
  }
}

// Merge only a one-to-one root URL across directories; keep ambiguous records distinct.
export function groupProducts<T extends { url: string | null }>(
  sources: { source: Source; products: T[] }[],
) {
  const groups: T[][] = [];
  const matches = new Map<string, Map<Source, T[]>>();
  for (const data of sources) {
    for (const row of data.products) {
      const key = matchUrl(row.url);
      if (!key) {
        groups.push([row]);
        continue;
      }
      const bySource = matches.get(key) ?? new Map<Source, T[]>();
      const rows = bySource.get(data.source) ?? [];
      rows.push(row);
      bySource.set(data.source, rows);
      matches.set(key, bySource);
    }
  }

  let ambiguous = 0;
  for (const [key, rows] of matches) {
    const a = rows.get("Launch") ?? [];
    const b = rows.get("Rocket") ?? [];
    // A shared root URL can describe several apps. Merge only one-to-one matches.
    if (a.length === 1 && b.length === 1 && a[0] && b[0] && !key.includes("/")) {
      groups.push([a[0], b[0]]);
    } else {
      if (a.length && b.length) ambiguous++;
      for (const products of rows.values()) {
        for (const row of products) groups.push([row]);
      }
    }
  }

  return { groups, ambiguous };
}

export function aggregate(launch: Feed, rocket: Feed, now: Date, last?: Snapshot): Snapshot {
  const capturedAt = now.toISOString();
  if (launch.source !== "Launch" || rocket.source !== "Rocket")
    throw new Error("Incorrect source attribution");
  for (const data of [launch, rocket]) {
    const age = now.getTime() - Date.parse(data.observedAt);
    if (age < -300_000 || age > 12 * 3_600_000) throw new Error(data.source + " feed is stale");
    const sourceMetric = data.source === "Launch" ? "launched" : "discoverable";
    const lastValue = last?.metrics[sourceMetric].value;
    if (lastValue && data.count < lastValue * 0.75)
      throw new Error(data.source + " count fell more than 25%");
  }

  const { groups, ambiguous } = groupProducts([launch, rocket]);

  const distribution = (field: "tools" | "categories", unknown: string) => {
    const counts = new Map<string, number>();
    for (const rows of groups) {
      const labels = new Set<string>(rows.flatMap((row) => row[field]));
      for (const label of labels.size ? labels : [unknown]) {
        counts.set(label, (counts.get(label) ?? 0) + 1);
      }
    }
    return Array.from(counts, ([label, count]) => ({ label, count })).sort(
      (a, b) => b.count - a.count || a.label.localeCompare(b.label),
    );
  };
  const stock = (value: number, sample = value) => ({ value, sample });
  const flag = (key: "claimed" | "domainVerified" | "forSale") => {
    const rows = rocket.products.filter((row) => row[key] !== null);
    return {
      value: rows.length ? rows.filter((row) => row[key]).length : null,
      sample: rows.length,
    };
  };
  const verified = groups.filter((rows) =>
    rows.some((row) => row.aiEvidence === "verified"),
  ).length;
  const warnings = ambiguous
    ? [`${ambiguous} cross-platform URL matches were too ambiguous to merge.`]
    : [];
  if (!verified) warnings.push("Source-verified AI build evidence is unavailable.");
  return {
    day: capturedAt.slice(0, 10),
    capturedAt,
    version: 1,
    sourceTimes: { Launch: launch.observedAt, Rocket: rocket.observedAt },
    metrics: {
      indexed: stock(groups.length, launch.count + rocket.count),
      launched: stock(launch.count),
      discoverable: stock(rocket.count),
      claimed: flag("claimed"),
      domainVerified: flag("domainVerified"),
      forSale: flag("forSale"),
      aiVerified: { value: verified || null, sample: groups.length },
    },
    ...(launch.products.length > 0 && launch.products.every((row) => row.vibeCodedIt !== undefined)
      ? { directories: { vibeCodedIt: launch.products.filter((row) => row.vibeCodedIt).length } }
      : {}),
    tools: distribution("tools", "Unknown or undisclosed"),
    categories: distribution("categories", "Unclassified"),
    warnings,
  };
}
