import { createFileRoute } from "@tanstack/react-router";
import { dataPdf, spreadsheet } from "@/lib/research/exports.server";
import { infographic } from "@/lib/research/infographic.server";
import { graphicAvailable, graphicFor } from "@/lib/research/infographics";
import { csv } from "@/lib/research/presentation";
import {
  configured,
  publicEnabled,
  readReports,
  readSnapshot,
  recentCatalogInsights,
  researchHome,
} from "@/lib/research/store.server";

const mediaTypes = {
  csv: "text/csv; charset=utf-8",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  pdf: "application/pdf",
  png: "image/png",
};

export const Route = createFileRoute("/index/data")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const query = new URL(request.url).searchParams;
        const period = query.get("period");
        const day = query.get("day");
        const format = query.get("format") ?? "csv";
        if (format !== "csv" && format !== "xlsx" && format !== "pdf" && format !== "png") {
          return new Response("Unsupported format", { status: 400 });
        }
        if (period !== null && day !== null)
          return new Response("Choose one date filter", { status: 400 });
        const snapshot =
          period !== null
            ? (await readReports(period))[0]?.frozen
            : day !== null
              ? await readSnapshot(day)
              : (await researchHome()).latest;
        if (!snapshot) return new Response("No aggregate dataset available", { status: 404 });

        const catalog =
          format !== "png" && period === null && publicEnabled() && configured()
            ? await recentCatalogInsights(snapshot.day).catch(() => null)
            : null;
        let content: string | Uint8Array<ArrayBuffer>;
        let suffix = "";
        if (format === "png") {
          const graphic = graphicFor(query.get("graphic") ?? "overview");
          if (!graphic || !graphicAvailable(snapshot, graphic)) {
            return new Response("Infographic unavailable", { status: 404 });
          }
          content = infographic(snapshot, graphic);
          suffix = "-" + graphic;
        } else if (format === "pdf") {
          content = dataPdf(snapshot, catalog);
        } else if (format === "xlsx") {
          content = spreadsheet(snapshot, catalog);
        } else {
          content = csv(snapshot, catalog);
        }
        const disposition =
          format === "png" && query.get("inline") === "1" ? "inline" : "attachment";
        return new Response(content, {
          headers: {
            "Content-Type": mediaTypes[format],
            "Content-Disposition": `${disposition}; filename="vibe-code-index-${snapshot.day}${suffix}.${format}"`,
            "X-Content-Type-Options": "nosniff",
          },
        });
      },
    },
  },
});
