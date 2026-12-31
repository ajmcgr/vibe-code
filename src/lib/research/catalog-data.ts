import { z } from "zod";
import { groupProducts } from "./aggregate";

export const catalogDimensions = [
  { key: "technology", label: "Tech" },
  { key: "tags", label: "Tags" },
  { key: "languages", label: "Languages" },
  { key: "categories", label: "Categories" },
  { key: "platforms", label: "Platforms" },
  { key: "votes", label: "Most upvoted" },
] as const;

export type CatalogDimension = (typeof catalogDimensions)[number];
export const catalogPreviewRows = 10;
export const catalogDescriptions = {
  technology:
    "Reported technologies associated with indexed products. A product can use several technologies.",
  tags: "Public tags attached to indexed products.",
  languages: "Languages a product supports. These are not programming languages.",
  categories:
    "Source categories combined across indexed products. A product can appear in multiple categories.",
  platforms: "Platforms listed by the products, such as web, iOS and Android.",
  votes:
    "Ranked by available all-time public net votes. Launch provides the comparable vote totals.",
} satisfies Record<CatalogDimension["key"], string>;

const count = z.number().int().nonnegative();
const item = z.object({ label: z.string().min(1).max(140), count });
const distribution = z.object({ covered: count, labels: count, rows: z.array(item).max(20_000) });
const ranked = item.extend({ slug: z.string().min(1).max(180) });
export const catalogInsights = z.object({
  day: z.string().date(),
  observedAt: z.string().datetime({ offset: true }),
  products: count,
  technology: distribution,
  tags: distribution,
  languages: distribution,
  categories: distribution,
  platforms: distribution,
  votes: z.object({ covered: count, rows: z.array(ranked).max(50) }),
});
export type CatalogInsights = z.infer<typeof catalogInsights>;

export type CatalogRow = {
  url: string | null;
  name: string;
  slug: string;
  technology: string[];
  tags: string[];
  languages: string[];
  categories: string[];
  platforms: string[];
  netVotes: number | null;
};

const languageNames = new Intl.DisplayNames(["en"], { type: "language" });
const platformNames: Record<string, string> = {
  web: "Web",
  ios: "iOS",
  android: "Android",
  macos: "macOS",
  windows: "Windows",
  hardware: "Hardware",
  linux: "Linux",
};

export function aggregateCatalog(
  launch: CatalogRow[],
  rocket: CatalogRow[],
  observedAt: string,
): CatalogInsights {
  const { groups } = groupProducts([
    { source: "Launch", products: launch },
    { source: "Rocket", products: rocket },
  ]);
  const makeDistribution = (
    key: "technology" | "tags" | "languages" | "categories" | "platforms",
  ) => {
    const counts = new Map<string, { label: string; count: number }>();
    let covered = 0;
    for (const group of groups) {
      const unique = new Map<string, string>();
      for (const value of group.flatMap((record) => record[key])) {
        const label = (key === "tags" ? value.trim().replace(/^#+/, "") : value.trim()).trim();
        if (!label || label.length > 140) continue;
        const lower = label.toLowerCase();
        let display = label;
        if (key === "platforms" && Object.hasOwn(platformNames, lower))
          display = platformNames[lower]!;
        if (key === "languages") {
          try {
            display = languageNames.of(lower) ?? label;
          } catch {
            display = label;
          }
        }
        const normalized = display.toLowerCase();
        const prior = unique.get(normalized);
        if (!prior || (prior === normalized && display !== normalized))
          unique.set(normalized, display);
      }
      if (unique.size) covered++;
      for (const [id, label] of unique) {
        const previous = counts.get(id);
        const preferred =
          previous && (previous.label !== id || label === id) ? previous.label : label;
        counts.set(id, { label: preferred, count: (previous?.count ?? 0) + 1 });
      }
    }
    const order = [...counts.values()].sort(
      (a, b) => b.count - a.count || a.label.localeCompare(b.label),
    );
    return { covered, labels: order.length, rows: order.slice(0, 20_000) };
  };
  const votes = launch.filter((row) => row.netVotes !== null);
  return catalogInsights.parse({
    day: observedAt.slice(0, 10),
    observedAt,
    products: groups.length,
    technology: makeDistribution("technology"),
    tags: makeDistribution("tags"),
    languages: makeDistribution("languages"),
    categories: makeDistribution("categories"),
    platforms: makeDistribution("platforms"),
    votes: {
      covered: votes.length,
      rows: votes
        .flatMap(({ name, slug, netVotes }) =>
          netVotes && netVotes > 0 && name.trim() && slug
            ? [{ label: name.trim().slice(0, 140), slug, count: netVotes }]
            : [],
        )
        .sort((a, b) => b.count - a.count || a.slug.localeCompare(b.slug))
        .slice(0, 50),
    },
  });
}
