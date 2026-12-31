import { createFileRoute } from "@tanstack/react-router";
import { cover } from "@/lib/research/cover.server";
import { periodName } from "@/lib/research/presentation";
import { readReports } from "@/lib/research/store.server";

export const Route = createFileRoute("/index/report-cover/$period")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const isIndex = params.period === "current";
        if (!isIndex && !(await readReports(params.period))[0])
          return new Response(null, { status: 404 });
        const image = cover(isIndex ? undefined : periodName(params.period));
        return new Response(image, {
          headers: {
            "Content-Type": "image/png",
            "Cache-Control": "public, max-age=3600",
            "X-Content-Type-Options": "nosniff",
          },
        });
      },
    },
  },
});
