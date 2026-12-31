import { aggregate } from "./aggregate";
import { feed, sources, type Source } from "./model";
import { publicFeed, publicCatalogInsights } from "./public-sources.server";
import { makeDraft, post, recentCatalogInsights, recentSnapshots } from "./store.server";

const maxFeedBytes = 32_000_000;

async function readFeed(response: Response) {
  if (!response.body || Number(response.headers.get("content-length")) > maxFeedBytes) {
    throw new Error("Invalid feed size");
  }
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let bytes = 0;
  let json = "";
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > maxFeedBytes) {
        await reader.cancel();
        throw new Error("Invalid feed size");
      }
      json += decoder.decode(value, { stream: true });
    }
  } finally {
    reader.releaseLock();
  }
  return JSON.parse(json + decoder.decode()) as unknown;
}

export async function getFeed(
  source: Source,
  endpoint: string | undefined,
  token: string | undefined,
  request = fetch,
) {
  if (!endpoint || !token) throw new Error(source + " feed is not configured");
  if (new URL(endpoint).protocol !== "https:") throw new Error(source + " feed requires HTTPS");
  for (let attempt = 0; attempt < 3; attempt++) {
    let response: Response | undefined;
    try {
      response = await request(endpoint, {
        headers: { Authorization: "Bearer " + token, Accept: "application/json" },
        cache: "no-store",
        redirect: "error",
        signal: AbortSignal.timeout(18_000),
      });
    } catch {
      if (attempt === 2) throw new Error(source + " feed connection failed");
    }
    if (response?.ok) {
      const parsed = feed.safeParse(await readFeed(response));
      if (!parsed.success || parsed.data.source !== source)
        throw new Error(source + " feed failed validation");
      return parsed.data;
    }
    if (response && response.status < 500 && ![408, 429].includes(response.status)) {
      throw new Error(source + " feed rejected the request (" + response.status + ")");
    }
    if (attempt === 2) throw new Error(source + " feed could not be fetched after retrying");
    await new Promise((resolve) => setTimeout(resolve, (attempt + 1) * 500));
  }
  throw new Error("Unexpected ingestion state");
}

export async function ingest() {
  const start = new Date();
  const day = start.toISOString().slice(0, 10);
  let detail = "Index database or monthly draft operation failed";
  try {
    const [last] = await recentSnapshots(1);
    if (!last || last.day < day) {
      const load = (source: Source) => {
        const prefix = "INDEX_" + source.toUpperCase();
        const url = process.env[prefix + "_URL"];
        const token = process.env[prefix + "_TOKEN"];
        const key = process.env[prefix + "_PUBLISHABLE"];
        return !url && !token && key ? publicFeed(source, key) : getFeed(source, url, token);
      };
      const [launch, rocket] = await Promise.allSettled([load("Launch"), load("Rocket")]);
      if (launch.status === "rejected" || rocket.status === "rejected") {
        detail =
          [
            launch.status === "rejected" ? sources[0] : "",
            rocket.status === "rejected" ? sources[1] : "",
          ]
            .filter(Boolean)
            .join(" + ") + " feed unavailable or invalid";
        throw new Error(detail);
      }
      let payload;
      try {
        payload = aggregate(launch.value, rocket.value, start, last);
      } catch (error) {
        detail = error instanceof Error ? error.message : "Aggregate validation failed";
        throw error;
      }
      await post(
        "index_snapshots?on_conflict=day",
        { day, payload },
        "resolution=ignore-duplicates",
      );
    }
    const launchKey = process.env["INDEX_LAUNCH_PUBLISHABLE"];
    const rocketKey = process.env["INDEX_ROCKET_PUBLISHABLE"];
    let catalogInsightsFailed = false;
    if (launchKey && rocketKey) {
      try {
        if (!(await recentCatalogInsights(day))) {
          const insights = await publicCatalogInsights(launchKey, rocketKey);
          await post(
            "index_catalog_insights?on_conflict=day",
            { day: insights.day, payload: insights },
            "resolution=ignore-duplicates",
          );
        }
      } catch {
        console.error("Vibe Code Index: Combined directory insights capture failed");
        catalogInsightsFailed = true;
      }
    }
    const drafted = await makeDraft();
    const outcome = last?.day === day ? "duplicate" : "ready";
    await post("index_runs", {
      outcome,
      detail: catalogInsightsFailed
        ? "Combined directory insights unavailable; previous capture retained"
        : drafted
          ? "Monthly draft available"
          : "No prior month-end snapshot",
    });
    return { ok: true as const, outcome, drafted };
  } catch {
    console.error("Vibe Code Index:", detail);
    try {
      await post("index_runs", { outcome: "failed", detail });
    } catch {
      console.error("Vibe Code Index: could not record ingestion failure");
    }
    return { ok: false as const, detail };
  }
}
