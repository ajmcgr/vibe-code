import { createFileRoute } from "@tanstack/react-router";
import { DatasetDownloads, InfographicCard } from "@/components/research/Shareable";
import { graphicAvailable, graphicIds, dataPath } from "@/lib/research/infographics";
import { researchHead } from "@/lib/research/presentation";
import { loadResearch } from "@/lib/research/public.functions";

export const Route = createFileRoute("/index/infographics/")({
  loader: () => loadResearch(),
  head: ({ loaderData }) =>
    researchHead(
      "/index/infographics",
      "Infographics | Vibe Code Index",
      "Download and share charts on software indexed across Rocket, Launch and Vibe Coded It.",
      undefined,
      loaderData?.latest
        ? dataPath({ day: loaderData.latest.day, format: "png", inline: true })
        : undefined,
    ),
  component: Gallery,
});

function Gallery() {
  const { latest, unavailable } = Route.useLoaderData();
  return (
    <main className="research-wrap">
      <header className="research-hero">
        <p className="research-kicker">Vibe Code Index</p>
        <h1>Infographics</h1>
        <p className="research-intro">
          Download charts for your reporting, presentations or social posts. Each image includes its
          date and data source.
        </p>
      </header>
      <section className="research-section">
        {latest ? (
          <>
            <div className="infographic-grid">
              {graphicIds
                .filter((graphic) => graphicAvailable(latest, graphic))
                .map((graphic) => (
                  <InfographicCard key={graphic} snapshot={latest} graphic={graphic} />
                ))}
            </div>
            <h2>Download the data</h2>
            <DatasetDownloads snapshot={latest} />
          </>
        ) : (
          <p>
            {unavailable
              ? "Research data is temporarily unavailable."
              : "Infographics will appear after the first validated capture."}
          </p>
        )}
      </section>
    </main>
  );
}
