import { createFileRoute, notFound } from "@tanstack/react-router";
import { ReportContent } from "@/components/research/Research";
import { loadReport } from "@/lib/research/public.functions";
import { periodName, researchHead, site } from "@/lib/research/presentation";

export const Route = createFileRoute("/index/reports/$period")({
  loader: async ({ params }) => {
    const report = await loadReport({ data: params.period });
    if (!report) throw notFound();
    return report;
  },
  head: ({ loaderData }) => {
    if (!loaderData) return { meta: [{ name: "robots", content: "noindex" }] };
    const { period, published_at } = loaderData;
    const path = "/index/reports/" + period;
    const title = "The Monthly Vibe Code Report | " + periodName(period);
    const description =
      "Alex MacGregor’s " +
      periodName(period) +
      " analysis of software observed on Launch and Rocket.";
    return {
      ...researchHead(path, title, description, period),
      scripts: [
        {
          type: "application/ld+json",
          children: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Report",
            headline: title,
            description,
            datePublished: published_at,
            mainEntityOfPage: site + path,
            author: { "@type": "Person", name: "Alex MacGregor", url: site + "/#about" },
            publisher: { "@type": "Organization", name: "Vibe Code Index", url: site + "/index" },
          }),
        },
      ],
    };
  },
  component: ReportPage,
});

function ReportPage() {
  const edition = Route.useLoaderData();
  return (
    <main className="research-wrap">
      <ReportContent edition={edition} />
    </main>
  );
}
