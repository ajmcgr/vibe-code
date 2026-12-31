import { createFileRoute } from "@tanstack/react-router";
import { dataPdf, spreadsheet } from "@/lib/research/exports.server";
import { catalogInfographic, infographic } from "@/lib/research/infographic.server";
import {
  catalogGraphicFor,
  catalogGraphicId,
  graphicAvailable,
  graphicFor,
} from "@/lib/research/infographics";
import { csv } from "@/lib/research/presentation";
import {
  configured,
  publicEnabled,
  readCatalogInsights,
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

function download(
  content: string | Uint8Array<ArrayBuffer>,
  format: keyof typeof mediaTypes,
  day: string,
  suffix: string,
  inline: boolean,
) {
  const disposition = inline ? "inline" : "attachment";
  return new Response(content, {
    headers: {
      "Content-Type": mediaTypes[format],
      "Content-Disposition": `${disposition}; filename="vibe-code-index-${day}${suffix}.${format}"`,
      "X-Content-Type-Options": "nosniff",
    },
  });
}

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
        const graphicId = query.get("graphic") ?? "overview";
        const inline = format === "png" && query.get("inline") === "1";
        if (format === "png") {
          const dimension = catalogGraphicFor(graphicId);
          if (dimension) {
            const capture = day === null ? null : await readCatalogInsights(day);
            if (!capture) return new Response("Infographic unavailable", { status: 404 });
            return download(
              catalogInfographic(capture, dimension),
              format,
              capture.day,
              "-" + catalogGraphicId(dimension.key),
              inline,
            );
          }
        }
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
          const graphic = graphicFor(graphicId);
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
        return download(content, format, snapshot.day, suffix, inline);
      },
    },
  },
});
