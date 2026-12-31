import { z } from "zod";

export const sources = ["Launch", "Rocket"] as const;
export type Source = (typeof sources)[number];
export const month = z.string().regex(/^20\d{2}-(0[1-9]|1[0-2])$/);
export const tool = z.enum([
  "Lovable",
  "Cursor",
  "Replit",
  "Bolt",
  "Codex",
  "Claude Code",
  "Other",
]);
export const category = z.enum([
  "AI applications",
  "Productivity",
  "Developer tools",
  "Marketing",
  "Design",
  "Finance",
  "Education",
  "Consumer applications",
  "Other",
]);

export const product = z
  .object({
    id: z.string().regex(/^[a-zA-Z0-9_-]{1,100}$/),
    url: z.string().max(2048).nullable(),
    aiEvidence: z.enum(["verified", "self-reported"]).nullable(),
    tools: z.array(tool).max(7),
    categories: z.array(category).max(9),
    claimed: z.boolean().nullable(),
    domainVerified: z.boolean().nullable(),
    forSale: z.boolean().nullable(),
    vibeCodedIt: z.boolean().optional(),
  })
  .strict()
  .refine((row) => !row.tools.length || row.aiEvidence !== null);

export const feed = z
  .object({
    version: z.literal(1),
    source: z.enum(sources),
    observedAt: z.string().datetime(),
    complete: z.literal(true),
    count: z.number().int().nonnegative(),
    products: z.array(product).max(100_000),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (
      data.count !== data.products.length ||
      new Set(data.products.map((p) => p.id)).size !== data.count
    ) {
      ctx.addIssue({ code: "custom", message: "Feed count or identity mismatch" });
    }
  });

export const definitions = {
  indexed: {
    title: "Indexed products",
    source: "Launch + Rocket, including Vibe Coded It through Launch",
    method: "Distinct public product records after conservative URL matching.",
    sample: "All eligible source records",
    evidence: "Observed",
    limit: "Some duplicates may remain. Inclusion does not establish AI use.",
  },
  launched: {
    title: "Launch products",
    source: "Launch, including Vibe Coded It",
    method: "Public product records currently in launched status.",
    sample: "Eligible Launch records",
    evidence: "Observed",
    limit: "A stock count. It does not count launch events in the month.",
  },
  discoverable: {
    title: "Discoverable apps",
    source: "Rocket",
    method: "Apps that meet Rocket’s current public discovery criteria.",
    sample: "Eligible Rocket records",
    evidence: "Observed",
    limit: "Health checks, visibility and eligibility can change.",
  },
  claimed: {
    title: "Claimed apps",
    source: "Rocket",
    method: "Discoverable apps with a public claimed or domain-verified state.",
    sample: "Rocket records with claim coverage",
    evidence: "Observed",
    limit: "Counts apps, including multiple apps claimed by the same person.",
  },
  domainVerified: {
    title: "Domain-verified apps",
    source: "Rocket",
    method: "Discoverable apps with Rocket’s public domain verification flag.",
    sample: "Rocket records with verification coverage",
    evidence: "Verified",
    limit: "Verification concerns domain control. It does not establish AI use.",
  },
  forSale: {
    title: "Apps listed for sale",
    source: "Rocket",
    method: "Discoverable apps with an approved, public listing currently marked for sale.",
    sample: "Rocket records with listing coverage",
    evidence: "Observed",
    limit: "No asking prices, private deals or completed acquisitions are included.",
  },
  aiVerified: {
    title: "Verified AI-built products",
    source: "Launch + Rocket, including Vibe Coded It through Launch",
    method: "Distinct indexed products with source-verified evidence of AI development.",
    sample: "All indexed products",
    evidence: "Verified",
    limit: "Shown once at least one source provides evidence. Coverage may be incomplete.",
  },
} as const;

export type Metric = keyof typeof definitions;
export const metrics = Object.keys(definitions) as Metric[];
export const publicMetrics = [
  "indexed",
  "claimed",
  "domainVerified",
  "forSale",
  "aiVerified",
] as const;
export const usesCombinedSample = (metric: Metric) =>
  metric === "indexed" || metric === "aiVerified";
const count = z.number().int().nonnegative();
const metricValue = z.object({ value: count.nullable(), sample: count });
const breakdown = z.array(z.object({ label: z.string().max(60), count }));
export const snapshot = z.object({
  day: z.string().date(),
  capturedAt: z.string().datetime({ offset: true }),
  sourceTimes: z.object({ Launch: z.string().datetime(), Rocket: z.string().datetime() }),
  version: z.literal(1),
  metrics: z.object({
    indexed: metricValue,
    launched: metricValue,
    discoverable: metricValue,
    claimed: metricValue,
    domainVerified: metricValue,
    forSale: metricValue,
    aiVerified: metricValue,
  }),
  directories: z.object({ vibeCodedIt: count }).optional(),
  tools: breakdown,
  categories: breakdown,
  warnings: z.array(z.string()),
});
export type Snapshot = z.infer<typeof snapshot>;
export type Feed = z.infer<typeof feed>;

export const sectionNames = [
  "Executive summary",
  "Ecosystem growth",
  "AI development tool adoption",
  "Emerging product categories",
  "Developer activity",
  "Commercialisation and software economics",
  "Notable trends",
  "Key findings",
  "Methodology and limitations",
  "Data sources",
] as const;

export const sections = z.array(z.string().trim().max(8_000)).length(sectionNames.length);
export const report = z.object({
  period: month,
  published_at: z.string().datetime({ offset: true }),
  sections,
  frozen: snapshot,
  previous: snapshot.nullable(),
  corrections: z.array(z.object({ note: z.string(), at: z.string() })),
});
export type Report = z.infer<typeof report>;

export function previousMonth(date: string) {
  const first = new Date(date.slice(0, 7) + "-01T00:00:00Z");
  first.setUTCDate(0);
  return first.toISOString().slice(0, 7);
}

export function comparison(current: Snapshot, previous: Snapshot | null, metric: Metric) {
  if (
    !previous ||
    previous.version !== current.version ||
    previous.day.slice(0, 7) !== previousMonth(current.day)
  )
    return null;
  // Compare month-end observations only and suppress optional metrics with partial coverage.
  const isMonthEnd = (day: string) => new Date(Date.parse(day) + 86_400_000).getUTCDate() === 1;
  if (!isMonthEnd(current.day) || !isMonthEnd(previous.day)) return null;
  const a = current.metrics[metric];
  const b = previous.metrics[metric];
  if (a.value === null || b.value === null || b.value === 0 || metric === "aiVerified") return null;
  if (
    ["claimed", "domainVerified", "forSale"].includes(metric) &&
    (a.sample !== current.metrics.discoverable.value ||
      b.sample !== previous.metrics.discoverable.value)
  )
    return null;
  return (a.value - b.value) / b.value;
}

export function categoryGrowth(current?: Snapshot, previous?: Snapshot) {
  if (!current || !previous || comparison(current, previous, "indexed") === null) return [];
  const previousByLabel = new Map(previous.categories.map(({ label, count }) => [label, count]));
  return current.categories
    .flatMap(({ label, count }) => {
      if (label === "Unclassified" || label === "Other") return [];
      const before = previousByLabel.get(label) ?? 0;
      // With a small baseline a few products can dominate the ranking.
      if (before < 20 || count <= before) return [];
      return [{ label, before, count, change: (count - before) / before }];
    })
    .sort((a, b) => b.change - a.change || a.label.localeCompare(b.label))
    .slice(0, 5);
}
