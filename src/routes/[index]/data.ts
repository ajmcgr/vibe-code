import { createFileRoute } from "@tanstack/react-router";
import { dataPdf, spreadsheet } from "@/lib/research/exports.server";
import { catalogInfographic, infographic } from "@/lib/research/infographic.server";
import { chartFormatFor } from "@/lib/research/chart-design";
import { growthChartSpec } from "@/lib/research/chart-history";
import { renderEditorialChart } from "@/lib/research/editorial-chart.server";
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
  svg: "image/svg+xml; charset=utf-8",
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
        if (
          format !== "csv" &&
          format !== "xlsx" &&
          format !== "pdf" &&
          format !== "png" &&
          format !== "svg"
        ) {
          return new Response("Unsupported format", { status: 400 });
        }
        if (period !== null && day !== null)
          return new Response("Choose one date filter", { status: 400 });
        const graphicId = query.get("graphic") ?? "overview";
        const isChart = format === "png" || format === "svg";
        const size = chartFormatFor(query.get("size") ?? "social");
        if (isChart && !size) return new Response("Unsupported chart size", { status: 400 });
        const inline = isChart && query.get("inline") === "1";
        if (isChart && size) {
          if (graphicId === "growth") {
            if (day !== null)
              return new Response("Growth charts use a report period or full history", {
                status: 400,
              });
            const edition = period !== null ? (await readReports(period))[0] : undefined;
            const history =
              period === null
                ? (await researchHome()).monthEnd
                : edition?.previous
                  ? [edition.previous, edition.frozen]
                  : [];
            const chart = growthChartSpec(history);
            const chartDay = history.at(-1)?.day;
            if (!chart || !chartDay)
              return new Response("Growth history unavailable", { status: 404 });
            return download(
              renderEditorialChart(chart, size, format),
              format,
              chartDay,
              "-growth-" + size,
              inline,
            );
          }
          const dimension = catalogGraphicFor(graphicId);
          if (dimension) {
            const capture = day === null ? null : await readCatalogInsights(day);
            if (!capture) return new Response("Infographic unavailable", { status: 404 });
            return download(
              catalogInfographic(capture, dimension, size, format),
              format,
              capture.day,
              "-" + catalogGraphicId(dimension.key) + (size === "social" ? "" : "-" + size),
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
          !isChart && period === null && publicEnabled() && configured()
            ? await recentCatalogInsights(snapshot.day).catch(() => null)
            : null;
        let content: string | Uint8Array<ArrayBuffer>;
        let suffix = "";
        if (isChart && size) {
          const graphic = graphicFor(graphicId);
          if (!graphic || !graphicAvailable(snapshot, graphic)) {
            return new Response("Infographic unavailable", { status: 404 });
          }
          content = infographic(snapshot, graphic, size, format);
          suffix = "-" + graphic + (size === "social" ? "" : "-" + size);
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
