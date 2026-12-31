import { z } from "zod";
import { catalogInsights } from "./catalog-data";
import { databaseConfig, runtimeToken } from "./supabase.server";
import { month, previousMonth, report, sections, snapshot, type Snapshot } from "./model";

const snapshotRow = z.object({ payload: snapshot });
const reportRow = z.object({
  period: z.string().date(),
  draft: sections.optional(),
  draft_version: z.number().int().nonnegative().optional(),
  published_at: z.string().nullable(),
  published_sections: sections.nullable(),
  corrections: z.array(z.object({ note: z.string(), at: z.string() })),
  frozen: snapshotRow,
  previous: snapshotRow.nullable(),
});

const projection =
  "period,published_at,published_sections,corrections,frozen:index_snapshots!index_reports_snapshot_day_fkey(payload),previous:index_snapshots!index_reports_previous_day_fkey(payload)";

export const configured = () =>
  Boolean(
    databaseConfig() && process.env["INDEX_RUNTIME_EMAIL"] && process.env["INDEX_RUNTIME_PASSWORD"],
  );
export const publicEnabled = () => process.env["INDEX_PUBLIC_ENABLED"] === "true";

export async function db(path: string, init: RequestInit = {}) {
  const config = databaseConfig();
  if (!config) throw new Error("Index database is not configured");
  const headers = new Headers(init.headers);
  headers.set("apikey", config.key);
  headers.set("Authorization", "Bearer " + (await runtimeToken()));
  headers.set("content-type", "application/json");
  const response = await fetch(new URL("/rest/v1/" + path, config.url), {
    ...init,
    headers,
    redirect: "error",
    signal: AbortSignal.timeout(15_000),
  });
  if (!response.ok) throw new Error("Index database request failed (" + response.status + ")");
  if (response.status === 204 || response.headers.get("content-length") === "0") return null;
  const body = await response.text();
  return body ? JSON.parse(body) : null;
}

export function post(path: string, payload: unknown, prefer?: string) {
  return db(path, {
    method: "POST",
    body: JSON.stringify(payload),
    headers: prefer ? { Prefer: prefer } : {},
  });
}

export async function recentSnapshots(limit: number) {
  return z
    .array(snapshotRow)
    .parse(await db("index_snapshots?select=payload&order=day.desc&limit=" + limit))
    .map(({ payload }) => payload);
}

export async function recentCatalogInsights(day?: string) {
  const params = new URLSearchParams({ select: "payload", order: "day.desc", limit: "1" });
  if (day) params.set("day", "eq." + day);
  return (
    z
      .array(z.object({ payload: catalogInsights }))
      .parse(await db("index_catalog_insights?" + params))[0]?.payload ?? null
  );
}

export async function readSnapshot(day: string) {
  if (!publicEnabled() || !configured() || !z.string().date().safeParse(day).success) return null;
  const params = new URLSearchParams({ select: "payload", day: "eq." + day, limit: "1" });
  return z.array(snapshotRow).parse(await db("index_snapshots?" + params))[0]?.payload ?? null;
}

export async function readCatalogInsights(day: string) {
  if (!publicEnabled() || !configured() || !z.string().date().safeParse(day).success) return null;
  return recentCatalogInsights(day);
}

export async function readReports(period?: string) {
  if (!publicEnabled() || !configured()) return [];
  if (period && !month.safeParse(period).success) return [];
  const params = new URLSearchParams({
    select: projection,
    published_at: "not.is.null",
    order: "period.desc",
    limit: period ? "1" : "240",
  });
  if (period) params.set("period", "eq." + period + "-01");
  return z
    .array(reportRow)
    .parse(await db("index_reports?" + params))
    .map((row) =>
      report.parse({
        period: row.period.slice(0, 7),
        sections: row.published_sections,
        published_at: row.published_at,
        frozen: row.frozen.payload,
        previous: row.previous?.payload ?? null,
        corrections: row.corrections,
      }),
    );
}

export async function researchHome() {
  const blank = {
    latest: null,
    monthEnd: [] as Snapshot[],
    recent: null,
    catalog: null,
    unavailable: false,
    stale: false,
  };
  if (!publicEnabled() || !configured()) return blank;
  try {
    const [history, reports, catalog] = await Promise.all([
      recentSnapshots(400),
      readReports(),
      recentCatalogInsights().catch(() => null),
    ]);
    return {
      latest: history[0] ?? null,
      catalog,
      monthEnd: history
        .filter(({ day }) => new Date(Date.parse(day) + 86_400_000).getUTCDate() === 1)
        .reverse(),
      recent: reports[0]?.period ?? null,
      unavailable: false,
      stale: history[0] ? Date.now() - Date.parse(history[0].capturedAt) > 36 * 3_600_000 : false,
    };
  } catch {
    console.error("Vibe Code Index: public research read failed");
    return { ...blank, unavailable: true };
  }
}

export async function makeDraft(period = previousMonth(new Date().toISOString())) {
  return z.boolean().parse(
    await post("rpc/index_create_draft", {
      p_period: month.parse(period) + "-01",
      p_sections: Array.from({ length: 10 }, () => ""),
    }),
  );
}

export async function editorReports() {
  return z
    .array(reportRow)
    .parse(
      await db(
        "index_reports?order=period.desc&limit=120&select=" + projection + ",draft,draft_version",
      ),
    );
}
