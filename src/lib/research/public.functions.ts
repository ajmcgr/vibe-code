import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { month } from "./model";
import { readCatalogInsights, readReports, readSnapshot, researchHome } from "./store.server";

export const loadResearch = createServerFn({ method: "GET" }).handler(() => researchHome());
export const loadReports = createServerFn({ method: "GET" }).handler(async () => {
  const reports = await readReports();
  return reports.map(({ period, published_at }) => ({ period, published_at }));
});
export const loadReport = createServerFn({ method: "GET" })
  .validator((input: unknown) => month.safeParse(input))
  .handler(async ({ data }) => (data.success ? ((await readReports(data.data))[0] ?? null) : null));

export const loadSnapshot = createServerFn({ method: "GET" })
  .validator(z.string())
  .handler(({ data }) => readSnapshot(data));

export const loadCatalogInsights = createServerFn({ method: "GET" })
  .validator(z.string())
  .handler(({ data }) => readCatalogInsights(data));
