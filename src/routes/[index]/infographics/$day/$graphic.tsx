import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { DatasetDownloads, InfographicCard } from "@/components/research/Shareable";
import {
  dataPath,
  graphicAvailable,
  graphicCaption,
  graphicFor,
  graphicTitle,
  infographicPath,
} from "@/lib/research/infographics";
import { researchHead } from "@/lib/research/presentation";
import { loadSnapshot } from "@/lib/research/public.functions";

export const Route = createFileRoute("/index/infographics/$day/$graphic")({
  loader: async ({ params }) => {
    const graphic = graphicFor(params.graphic);
    if (!graphic) throw notFound();
    const snapshot = await loadSnapshot({ data: params.day });
    if (!snapshot || !graphicAvailable(snapshot, graphic)) throw notFound();
    return { snapshot, graphic };
  },
  head: ({ loaderData }) => {
    if (!loaderData) return { meta: [{ name: "robots", content: "noindex" }] };
    const { snapshot, graphic } = loaderData;
    return researchHead(
      infographicPath(snapshot.day, graphic),
      graphicTitle(graphic) + " | Vibe Code Index",
      graphicCaption(snapshot, graphic),
      undefined,
      dataPath({ day: snapshot.day, graphic, format: "png", inline: true }),
    );
  },
  component: Infographic,
});

function Infographic() {
  const { snapshot, graphic } = Route.useLoaderData();
  return (
    <main className="research-wrap">
      <header className="research-hero">
        <Link to="/index" hash="infographics" className="research-text-link">
          All infographics
        </Link>
        <h1 className="mt-4">{graphicTitle(graphic)}</h1>
        <p className="research-intro mt-4">{graphicCaption(snapshot, graphic)}</p>
      </header>
      <section className="research-section">
        <InfographicCard snapshot={snapshot} graphic={graphic} expanded />
        <h2>Download the data</h2>
        <DatasetDownloads snapshot={snapshot} />
      </section>
    </main>
  );
}
