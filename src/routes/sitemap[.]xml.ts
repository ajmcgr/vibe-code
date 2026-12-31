import { createFileRoute } from "@tanstack/react-router";
import { readReports } from "@/lib/research/store.server";
import { site } from "@/lib/research/presentation";

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: async () => {
        const reports = await readReports();
        const routes = [
          "/",
          "/index",
          "/index/reports",
          "/index/infographics",
          "/index/methodology",
          ...reports.map(({ period }) => "/index/reports/" + period),
        ];
        return new Response(
          '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
            routes.map((path) => `<url><loc>${site}${path}</loc></url>`).join("") +
            "</urlset>",
          { headers: { "Content-Type": "application/xml; charset=utf-8" } },
        );
      },
    },
  },
});
