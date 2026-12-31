import { afterEach, describe, expect, it, vi } from "vitest";
import { aggregate, matchUrl } from "@/lib/research/aggregate";
import { getFeed, ingest } from "@/lib/research/ingest.server";
import { comparison, feed, type Feed, type Source } from "@/lib/research/model";
import { publicFeed } from "@/lib/research/public-sources.server";
import { spreadsheet, dataPdf } from "@/lib/research/exports.server";
import { catalogInfographic, infographic } from "@/lib/research/infographic.server";
import { aggregateCatalog, catalogDimensions, type CatalogRow } from "@/lib/research/catalog-data";
import { catalogGraphicFor, catalogGraphicId, graphicFor } from "@/lib/research/infographics";
import { chartFormats, type ChartFormat } from "@/lib/research/chart-design";
import { growthChartSpec } from "@/lib/research/chart-history";
import { renderEditorialChart } from "@/lib/research/editorial-chart.server";
import { csv } from "@/lib/research/presentation";

vi.mock("@/lib/research/store.server", () => ({
  makeDraft: vi.fn(async () => true),
  recentSnapshots: vi.fn(),
  post: vi.fn(async () => null),
}));

import { makeDraft, post, recentSnapshots } from "@/lib/research/store.server";

const now = new Date("2027-01-31T23:19:00Z");
const row = (id: string, url: string | null, extras: Partial<Feed["products"][number]> = {}) => ({
  id,
  url,
  categories: [],
  aiEvidence: null,
  tools: [],
  claimed: null,
  domainVerified: null,
  forSale: null,
  ...extras,
});
const make = (
  source: Source,
  products: Feed["products"],
  observedAt = now.toISOString(),
): Feed => ({
  source,
  products,
  version: 1,
  complete: true,
  count: products.length,
  observedAt,
});
const launch = make("Launch", [row("A", "https://www.example.com/")]);
const rocket = make("Rocket", [
  row("B", "http://example.com", {
    domainVerified: true,
    claimed: true,
    categories: ["Developer tools"],
    aiEvidence: "self-reported",
    tools: ["Codex"],
  }),
]);

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
  vi.useRealTimers();
});

describe("Index aggregation", () => {
  it("deduplicates one to one root URLs and keeps evidence and platform-specific counts", () => {
    const result = aggregate(launch, rocket, now);
    expect(result.metrics).toMatchObject({
      indexed: { value: 1, sample: 2 },
      claimed: { value: 1 },
      domainVerified: { value: 1 },
      forSale: { value: null },
      aiVerified: { value: null },
    });
    expect(result.tools).toEqual([{ label: "Codex", count: 1 }]);
    expect(result.categories).toEqual([{ label: "Developer tools", count: 1 }]);
    expect(csv(result)).not.toContain("Apps listed for sale");
  });

  it("keeps ambiguous and path-dependent URLs separate", () => {
    const result = aggregate(
      make("Launch", [
        ...launch.products,
        row("A2", "https://example.com"),
        row("A3", "https://shared.example/page"),
        row("A4", null),
      ]),
      make("Rocket", [...rocket.products, row("B2", "https://shared.example/page")]),
      now,
    );
    expect(result.metrics.indexed.value).toBe(6);
    expect(result.warnings[0]).toContain("ambiguous");
    expect(matchUrl("https://example.com/?application=1")).toBeNull();
    expect(matchUrl("https://user@example.com")).toBeNull();
  });

  it("rejects duplicate IDs, count mismatches and unknown private fields", () => {
    expect(feed.safeParse({ ...launch, count: 4 }).success).toBe(false);
    expect(feed.safeParse(make("Launch", [launch.products[0]!, launch.products[0]!])).success).toBe(
      false,
    );
    expect(
      feed.safeParse({ ...launch, products: [{ ...launch.products[0], revenue: 20 }] }).success,
    ).toBe(false);
  });

  it("rejects stale data and a large unexplained source count drop", () => {
    expect(() => aggregate({ ...launch, observedAt: "2027-01-29T23:19:00Z" }, rocket, now)).toThrow(
      /stale/,
    );
    const last = aggregate(launch, rocket, now);
    expect(() => aggregate(make("Launch", []), rocket, now, last)).toThrow(/fell/);
  });

  it("compares consecutive month ends and suppresses missing or partial comparisons", () => {
    const december = new Date("2026-12-31T23:19:00Z");
    const earlier = aggregate(
      { ...launch, observedAt: december.toISOString() },
      { ...rocket, observedAt: december.toISOString() },
      december,
    );
    const current = aggregate(make("Launch", [...launch.products, row("C", null)]), rocket, now);
    expect(comparison(current, earlier, "indexed")).toBe(1);
    expect(comparison(current, { ...earlier, day: "2026-12-30" }, "indexed")).toBeNull();
    expect(comparison(current, { ...earlier, day: "2026-11-30" }, "indexed")).toBeNull();
    expect(comparison(current, earlier, "forSale")).toBeNull();
  });
});

describe("Index ingestion", () => {
  it("retries transient errors", async () => {
    vi.useFakeTimers();
    const request = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(new Response(null, { status: 503 }))
      .mockResolvedValueOnce(Response.json(launch));
    const result = getFeed("Launch", "https://example.com/feed", "test", request);
    await vi.runAllTimersAsync();
    await expect(result).resolves.toEqual(launch);
    expect(request).toHaveBeenCalledTimes(2);
  });

  it("rejects a mislabeled source even if the envelope is valid", async () => {
    const request = vi.fn<typeof fetch>().mockResolvedValue(Response.json(rocket));
    await expect(getFeed("Launch", "https://example.com/feed", "test", request)).rejects.toThrow(
      /validation/,
    );
  });

  it("preserves the last snapshot when a source is unavailable", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2027-02-01T23:19:00Z"));
    vi.stubEnv("INDEX_LAUNCH_URL", "");
    vi.stubEnv("INDEX_ROCKET_URL", "");
    vi.mocked(recentSnapshots).mockResolvedValue([aggregate(launch, rocket, now)]);
    await expect(ingest()).resolves.toMatchObject({ ok: false });
    expect(post).toHaveBeenCalledWith("index_runs", expect.objectContaining({ outcome: "failed" }));
    expect(vi.mocked(post).mock.calls.some(([path]) => path.startsWith("index_snapshots"))).toBe(
      false,
    );
    expect(makeDraft).not.toHaveBeenCalled();
  });
});

describe("Read-only public source adapters", () => {
  it("filters launched records and maps the disclosed category without inventing build evidence", async () => {
    const request = vi.fn<typeof fetch>().mockImplementation(async () =>
      Response.json(
        [
          {
            id: "8c6d4d0d-33c0-4430-a3fa-243e8d243642",
            domain_url: "https://source-fixture.example",
            product_category_map: [{ product_categories: { name: "Design & Creative" } }],
          },
        ],
        { headers: { "Content-Range": "0-0/1" } },
      ),
    );
    const result = await publicFeed("Launch", "sb_publishable_fixture", request);
    expect(result.products[0]).toMatchObject({
      categories: ["Design"],
      aiEvidence: null,
      tools: [],
      vibeCodedIt: true,
    });
    const [url, init] = request.mock.calls[0]!;
    expect(String(url)).toContain("status=eq.launched");
    expect(init?.method).toBeUndefined();
    expect(String(request.mock.calls[1]?.[0])).toContain("campaign=eq.vibecodedit");
    const capture = aggregate(result, { ...rocket, observedAt: result.observedAt }, new Date());
    expect(capture.metrics.indexed.value).toBe(2);
    expect(capture.directories?.vibeCodedIt).toBe(1);
    expect(csv(capture)).toContain("Included in Launch totals.");
  });

  it("rejects an incomplete paginated scan", async () => {
    const request = vi
      .fn<typeof fetch>()
      .mockResolvedValue(Response.json([], { headers: { "Content-Range": "*/1" } }));
    await expect(publicFeed("Launch", "sb_publishable_fixture", request)).rejects.toThrow(
      /coverage changed/,
    );
  });
});

describe("Research file exports", () => {
  it("renders valid typed workbook, PDF and infographic encodings for the same capture", () => {
    const data = aggregate(launch, rocket, now);
    const workbook = Buffer.from(spreadsheet(data));
    expect(workbook.readUInt32LE(0)).toBe(0x04034b50);
    expect(workbook.toString()).toContain('<c r="B2"><v>1</v></c>');
    expect(workbook.toString()).toContain("Categories / Developer tools");

    const pdf = Buffer.from(dataPdf(data)).toString("ascii");
    expect(pdf).toMatch(/^%PDF-1\.4/);
    expect(pdf).toContain("Vibe Code Index | Aggregate data");
    expect(pdf).toContain("January 31");
    const image = Buffer.from(infographic(data, "overview"));
    expect(image.subarray(0, 8).toString("hex")).toBe("89504e470d0a1a0a");
    expect(image.readUInt32BE(16)).toBe(1200);
    expect(image.readUInt32BE(20)).toBe(675);
  });
});

describe("Editorial charts", () => {
  it("exports the exact dimensions in PNG and SVG and escapes public labels", () => {
    const capture = aggregate(launch, rocket, now);
    for (const [size, { width, height, scale }] of Object.entries(chartFormats)) {
      const png = Buffer.from(infographic(capture, "overview", size as ChartFormat, "png"));
      expect(png.readUInt32BE(16)).toBe(width * scale);
      expect(png.readUInt32BE(20)).toBe(height * scale);
      const svg = infographic(capture, "overview", size as ChartFormat, "svg");
      expect(svg).toContain(`width="${width * scale}" height="${height * scale}"`);
      expect(svg).toContain('fill="#f5f5f7"');
      expect(svg).toContain('aria-label="Vibe Code Index"');
      expect(svg).toContain("Rocket, Launch, Vibe Coded It");
    }
    const captureWithLabel = aggregateCatalog(
      [],
      [
        {
          name: "Fixture",
          slug: "fixture",
          url: null,
          technology: ["<script>&"],
          categories: [],
          platforms: [],
          tags: [],
          languages: [],
          netVotes: null,
        },
      ],
      now.toISOString(),
    );
    const svg = catalogInfographic(captureWithLabel, catalogDimensions[0], "social", "svg");
    expect(svg).toContain("1 of 1 products (100%)");
    expect(svg).toContain("&lt;script&gt;&amp;");
    expect(svg).not.toContain("<script>");
  });

  it("leaves missing month ends disconnected and supports direct labels for multiple series", () => {
    const current = aggregate(launch, rocket, now);
    expect(growthChartSpec([current])).toBeNull();
    const result = growthChartSpec([
      { ...current, day: "2026-10-31" },
      { ...current, day: "2026-11-30" },
      current,
    ]);
    if (result?.kind !== "line") throw new Error("Expected valid month-end chart");
    const svg = renderEditorialChart(
      {
        ...result,
        series: [
          ...result.series,
          {
            label: "Comparable series",
            points: [
              { day: "2026-10-31", value: 2 },
              { day: "2026-11-30", value: null },
              { day: current.day, value: 3 },
            ],
          },
        ],
      },
      "editorial",
      "svg",
    );
    expect(svg).toContain("Comparable series");
    expect(svg).toContain("2026-11-30: missing");
    expect(svg.match(/stroke-width="3"/g)).toHaveLength(1);
  });
});

describe("Combined catalog capture", () => {
  const matched: CatalogRow = {
    url: "https://example.com",
    name: "Example",
    slug: "example",
    technology: ["React", "react"],
    tags: ["Planning"],
    languages: ["en", "EN"],
    categories: ["Productivity"],
    platforms: ["web", "Web"],
    netVotes: 30,
  };
  it("uses distinct share routes and renders a PNG for every catalog dimension", () => {
    const capture = aggregateCatalog(
      [{ ...matched, name: "Long product title ".repeat(8) }],
      [],
      now.toISOString(),
    );
    for (const dimension of catalogDimensions) {
      const slug = catalogGraphicId(dimension.key);
      expect(catalogGraphicFor(slug)).toEqual(dimension);
      expect(graphicFor(slug)).toBeUndefined();
      const image = Buffer.from(catalogInfographic(capture, dimension));
      expect(image.subarray(0, 8).toString("hex")).toBe("89504e470d0a1a0a");
      expect(image.readUInt32BE(16)).toBe(1200);
      expect(image.readUInt32BE(20)).toBe(675);
    }
    expect(catalogGraphicFor("categories")).toBeUndefined();
    expect(graphicFor("categories")).toBe("categories");
  });
  it("unions labels by matched product and retains metadata for distinct products", () => {
    const capture = aggregateCatalog(
      [
        matched,
        {
          ...matched,
          url: "https://unshared.example",
          name: "Second",
          slug: "second",
          languages: [],
          platforms: ["ios"],
          netVotes: -1,
        },
      ],
      [
        {
          ...matched,
          url: "https://www.example.com",
          technology: ["React", "Swift"],
          tags: ["#planning"],
          languages: ["en", "fr"],
          platforms: ["Web"],
          netVotes: null,
        },
        {
          ...matched,
          url: "https://other.example",
          technology: ["Kotlin"],
          tags: [],
          platforms: ["web"],
          netVotes: null,
        },
      ],
      "2026-12-31T12:00:00.000Z",
    );
    expect(capture.products).toBe(3);
    expect(capture.technology.rows).toEqual([
      { label: "React", count: 2 },
      { label: "Kotlin", count: 1 },
      { label: "Swift", count: 1 },
    ]);
    expect(capture.languages.rows).toEqual([
      { label: "English", count: 2 },
      { label: "French", count: 1 },
    ]);
    expect(capture.tags.rows).toEqual([{ label: "Planning", count: 2 }]);
    expect(capture.platforms.rows).toEqual([
      { label: "Web", count: 2 },
      { label: "iOS", count: 1 },
    ]);
    expect(capture.votes).toEqual({
      covered: 2,
      rows: [{ label: "Example", slug: "example", count: 30 }],
    });
    const data = csv(aggregate(launch, rocket, now), capture);
    expect(data).toContain("Tech / React");
    expect(data).not.toContain('"Launch products"');
    expect(data).not.toContain('"Discoverable apps"');
  });
});
