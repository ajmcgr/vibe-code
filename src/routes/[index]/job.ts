import { createFileRoute } from "@tanstack/react-router";
import { timingSafeEqual } from "node:crypto";
import { ingest } from "@/lib/research/ingest.server";

export const Route = createFileRoute("/index/job")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const secret = process.env["INDEX_JOB_TOKEN"];
        const actual = Buffer.from(request.headers.get("Authorization") ?? "");
        const expected = Buffer.from("Bearer " + secret);
        if (
          !secret ||
          secret.length < 32 ||
          actual.length !== expected.length ||
          !timingSafeEqual(actual, expected)
        ) {
          return new Response(null, { status: 401, headers: { "Cache-Control": "no-store" } });
        }
        const result = await ingest();
        return Response.json(result, {
          status: result.ok ? 200 : 503,
          headers: { "Cache-Control": "no-store" },
        });
      },
    },
  },
});
