import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/index/infographics/")({
  beforeLoad: () => {
    throw redirect({ to: "/index", hash: "infographics" });
  },
});
