import { z } from "zod";
import { aggregateCatalog, type CatalogRow } from "./catalog-data";
import { category, feed, type Feed, type Source } from "./model";

const catalog = {
  Launch: {
    host: "gzpypxgdkxdynovploxn.supabase.co",
    view: "public_products",
    select: "id,domain_url,product_category_map(product_categories(name))",
    query: { status: "eq.launched" },
  },
  Rocket: {
    host: "lcujmvdgczkjxdstzhnr.supabase.co",
    view: "public_discoverable_apps",
    select: "id,website_url,categories,claim_state",
    query: {},
  },
} as const;

const id = z.string().uuid();
const launched = z.object({
  id,
  domain_url: z.string().nullable(),
  product_category_map: z.array(
    z.object({ product_categories: z.object({ name: z.string() }).nullable() }),
  ),
});
const discoverable = z.object({
  id,
  website_url: z.string().nullable(),
  categories: z.array(z.string()).nullable(),
  claim_state: z.string().nullable(),
});
const listing = z.object({ app_id: id });

const ai = "AI applications";
const dev = "Developer tools";
const people = "Consumer applications";
const labels: Record<string, z.infer<typeof category>> = {
  "AI Agents": ai,
  "AI Chat Tools": ai,
  "AI Tools": ai,
  LLMs: ai,
  "Voice AI Tools": ai,
  Productivity: "Productivity",
  "Developer Tools": dev,
  "Engineering & Development": dev,
  "DevOps & Cloud": dev,
  "Marketing & Sales": "Marketing",
  "Marketing Tools": "Marketing",
  "Design & Creative": "Design",
  "Design Tools": "Design",
  Finance: "Finance",
  "Finance & FinTech": "Finance",
  Education: "Education",
  "Social & Community": people,
  Entertainment: people,
  "Lifestyle Apps & Tools": people,
};

const categories = (values: string[]) =>
  Array.from(
    new Set(values.map((value) => (Object.hasOwn(labels, value) ? labels[value]! : "Other"))),
  );
const root = (url: string | null) => (url && /^https?:\/\/[-a-z0-9.]+\/?$/i.test(url) ? url : null);

async function requestPage(url: URL, key: string, count: boolean, request: typeof fetch) {
  for (let attempt = 0; attempt < 3; attempt++) {
    let response: Response | undefined;
    try {
      response = await request(url, {
        headers: { apikey: key, ...(count ? { Prefer: "count=exact" } : {}) },
        redirect: "error",
        cache: "no-store",
        signal: AbortSignal.timeout(12_000),
      });
    } catch {
      if (attempt === 2) throw new Error("Public data connection failed");
    }
    if (response?.ok) return response;
    if (response && response.status < 500 && response.status !== 429) {
      throw new Error("Public data request failed (" + response.status + ")");
    }
    if (attempt < 2) await new Promise((resolve) => setTimeout(resolve, 300 * (attempt + 1)));
  }
  throw new Error("Public data source unavailable");
}

async function scan<T>(
  source: Source,
  key: string,
  view: string,
  select: string,
  query: Record<string, string>,
  schema: z.ZodType<T>,
  getId: (record: T) => string,
  sort: string,
  request: typeof fetch,
) {
  const size = 1000;
  const url = new URL("https://" + catalog[source].host + "/rest/v1/" + view);
  url.search = new URLSearchParams({
    select,
    ...query,
    order: sort + ".asc",
    limit: String(size),
  }).toString();
  const result: T[] = [];
  let expected: number | null = null;
  let cursor = "";
  do {
    if (cursor) url.searchParams.set(sort, "gt." + cursor);
    const response = await requestPage(url, key, expected === null, request);
    if (expected === null) {
      const count = response.headers.get("content-range")?.split("/").at(-1);
      if (!count || !/^\d+$/.test(count) || Number(count) > 100_000)
        throw new Error("Invalid public data count");
      expected = Number(count);
    }
    const page = z
      .array(schema)
      .max(size)
      .parse(await response.json());
    if (!page.length && result.length < expected)
      throw new Error("Public data coverage changed during capture");
    for (const row of page) {
      const currentId = getId(row);
      if (currentId <= cursor) throw new Error("Unstable public data pagination");
      cursor = currentId;
      result.push(row);
    }
  } while (result.length < expected);
  if (result.length !== expected) throw new Error("Public data count changed during capture");
  return result;
}

export async function publicFeed(source: Source, key: string, request = fetch) {
  if (!/^sb_publishable_[\w-]+$/.test(key))
    throw new Error("Public source requires a project publishable key");
  const { view, select, query } = catalog[source];
  const observedAt = new Date().toISOString();
  let products: Feed["products"];
  if (source === "Launch") {
    const [rows, campaign] = await Promise.all([
      scan(source, key, view, select, query, launched, ({ id }) => id, "id", request),
      scan(
        source,
        key,
        "products",
        "id",
        { status: "eq.launched", campaign: "eq.vibecodedit" },
        z.object({ id }),
        ({ id }) => id,
        "id",
        request,
      ).catch(() => null),
    ]);
    const campaignIds = campaign && new Set(campaign.map((record) => record.id));
    products = rows.map((row) => ({
      id: row.id,
      url: root(row.domain_url),
      aiEvidence: null,
      tools: [],
      categories: categories(
        row.product_category_map.flatMap(({ product_categories }) =>
          product_categories ? [product_categories.name] : [],
        ),
      ),
      claimed: null,
      domainVerified: null,
      forSale: null,
      ...(campaignIds ? { vibeCodedIt: campaignIds.has(row.id) } : {}),
    }));
  } else {
    const [rows, listings] = await Promise.all([
      scan(source, key, view, select, query, discoverable, ({ id }) => id, "id", request),
      scan(
        source,
        key,
        "public_rocket_acquisition_listings",
        "app_id",
        { status: "eq.for_sale" },
        listing,
        ({ app_id }) => app_id,
        "app_id",
        request,
      ),
    ]);
    const listed = new Set(listings.map(({ app_id }) => app_id));
    products = rows.map((row) => ({
      id: row.id,
      url: root(row.website_url),
      aiEvidence: null,
      tools: [],
      categories: categories(row.categories ?? []),
      claimed:
        row.claim_state === null ? null : ["claimed", "domain_verified"].includes(row.claim_state),
      domainVerified: row.claim_state === null ? null : row.claim_state === "domain_verified",
      forSale: listed.has(row.id),
    }));
  }
  return feed.parse({
    version: 1,
    source,
    observedAt,
    complete: true,
    count: products.length,
    products,
  });
}

export function sourceConfigured(source: Source) {
  const prefix = "INDEX_" + source.toUpperCase();
  const url = process.env[prefix + "_URL"];
  const token = process.env[prefix + "_TOKEN"];
  return url || token ? Boolean(url && token) : Boolean(process.env[prefix + "_PUBLISHABLE"]);
}

const launchDetail = launched.extend({
  name: z.string(),
  slug: z.string(),
  platforms: z.array(z.string()).nullable(),
  languages: z.array(z.string()).nullable(),
  product_stack_map: z.array(z.object({ stack_items: z.object({ name: z.string() }).nullable() })),
  product_tag_map: z.array(z.object({ product_tags: z.object({ name: z.string() }).nullable() })),
  product_vote_counts: z
    .union([
      z.object({ net_votes: z.number().int().nullable() }),
      z.array(z.object({ net_votes: z.number().int().nullable() })).max(1),
    ])
    .nullable(),
});

const rocketDetail = z.object({
  id,
  website_url: z.string().nullable(),
  name: z.string(),
  slug: z.string().nullable(),
  categories: z.array(z.string()).nullable(),
  tags: z.array(z.string()).nullable(),
  platforms: z.array(z.string()).nullable(),
});
const rocketSubmission = z.object({
  app_id: id,
  technology: z.array(z.string()).nullable(),
  languages: z.array(z.string()).nullable(),
});

export async function publicCatalogInsights(launchKey: string, rocketKey: string, request = fetch) {
  if (![launchKey, rocketKey].every((key) => /^sb_publishable_[\w-]+$/.test(key)))
    throw new Error("Public directory reads require publishable keys");
  const observedAt = new Date().toISOString();
  const launchFields =
    "id,domain_url,name,slug,platforms,languages,product_category_map(product_categories(name)),product_stack_map(stack_items(name)),product_tag_map(product_tags(name)),product_vote_counts(net_votes)";
  const [launch, rocket, submissions] = await Promise.all([
    scan(
      "Launch",
      launchKey,
      "public_products",
      launchFields,
      { status: "eq.launched" },
      launchDetail,
      ({ id }) => id,
      "id",
      request,
    ),
    scan(
      "Rocket",
      rocketKey,
      "public_discoverable_apps",
      "id,website_url,name,slug,categories,tags,platforms",
      {},
      rocketDetail,
      ({ id }) => id,
      "id",
      request,
    ),
    scan(
      "Rocket",
      rocketKey,
      "public_app_submission_details",
      "app_id,technology:details->stack,languages:details->languages",
      {},
      rocketSubmission,
      ({ app_id }) => app_id,
      "app_id",
      request,
    ),
  ]);
  const byApp = new Map(submissions.map((row) => [row.app_id, row]));
  const launchRows: CatalogRow[] = launch.map((row) => ({
    url: root(row.domain_url),
    name: row.name,
    slug: row.slug,
    platforms: row.platforms ?? [],
    languages: row.languages ?? [],
    technology: row.product_stack_map.flatMap(({ stack_items }) =>
      stack_items ? [stack_items.name] : [],
    ),
    tags: row.product_tag_map.flatMap(({ product_tags }) =>
      product_tags ? [product_tags.name] : [],
    ),
    categories: row.product_category_map.flatMap(({ product_categories }) =>
      product_categories ? [product_categories.name] : [],
    ),
    netVotes:
      (Array.isArray(row.product_vote_counts)
        ? row.product_vote_counts[0]
        : row.product_vote_counts
      )?.net_votes ?? null,
  }));
  const rocketRows: CatalogRow[] = rocket.map((row) => {
    const submission = byApp.get(row.id);
    return {
      url: root(row.website_url),
      name: row.name,
      slug: row.slug ?? "",
      categories: row.categories ?? [],
      tags: row.tags ?? [],
      platforms: row.platforms ?? [],
      technology: submission?.technology ?? [],
      languages: submission?.languages ?? [],
      netVotes: null,
    };
  });
  return aggregateCatalog(launchRows, rocketRows, observedAt);
}
