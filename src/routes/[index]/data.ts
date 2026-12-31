import { createFileRoute } from "@tanstack/react-router";
import { csv } from "@/lib/research/presentation";
import { readReports, researchHome } from "@/lib/research/store.server";

export const Route = createFileRoute("/index/data")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const period = new URL(request.url).searchParams.get("period");
        const data =
          period !== null ? (await readReports(period))[0]?.frozen : (await researchHome()).latest;
        if (!data) return new Response("No aggregate dataset available", { status: 404 });
        return new Response(csv(data), {
          headers: {
            "Content-Type": "text/csv; charset=utf-8",
            "Content-Disposition": `attachment; filename="vibe-code-index-${data.day}.csv"`,
            "X-Content-Type-Options": "nosniff",
          },
        });
      },
    },
  },
});
