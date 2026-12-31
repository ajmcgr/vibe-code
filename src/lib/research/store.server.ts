import { z } from "zod";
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
  Boolean(process.env["INDEX_SUPABASE_URL"] && process.env["INDEX_SUPABASE_SECRET"]);
export const publicEnabled = () => process.env["INDEX_PUBLIC_ENABLED"] === "true";

export async function db(path: string, init: RequestInit = {}) {
  if (!configured()) throw new Error("Index database is not configured");
  const url = new URL(process.env["INDEX_SUPABASE_URL"]!);
  if (url.protocol !== "https:" || !url.hostname.endsWith(".supabase.co")) {
    throw new Error("Index database must use its Supabase HTTPS endpoint");
  }
  const secret = process.env["INDEX_SUPABASE_SECRET"]!;
  if (!secret.startsWith("sb_secret_")) throw new Error("Use a dedicated Supabase secret key");
  const headers = new Headers(init.headers);
  headers.set("apikey", secret);
  headers.set("content-type", "application/json");
  const response = await fetch(new URL("/rest/v1/" + path, url), {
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
    unavailable: false,
    stale: false,
  };
  if (!publicEnabled() || !configured()) return blank;
  try {
    const [history, reports] = await Promise.all([recentSnapshots(400), readReports()]);
    return {
      latest: history[0] ?? null,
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
