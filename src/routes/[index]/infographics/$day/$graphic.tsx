import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { DatasetDownloads, InfographicCard } from "@/components/research/Shareable";
import { catalogDescriptions } from "@/lib/research/catalog-data";
import {
  catalogGraphicFor,
  catalogGraphicId,
  dataPath,
  graphicAvailable,
  graphicCaption,
  graphicFor,
  graphicTitle,
  infographicPath,
} from "@/lib/research/infographics";
import { date, researchHead } from "@/lib/research/presentation";
import { loadCatalogInsights, loadSnapshot } from "@/lib/research/public.functions";

export const Route = createFileRoute("/index/infographics/$day/$graphic")({
  loader: async ({ params }) => {
    const dimension = catalogGraphicFor(params.graphic);
    if (dimension) {
      const catalog = await loadCatalogInsights({ data: params.day });
      if (!catalog) throw notFound();
      return {
        chart: { catalog, dimension },
        day: catalog.day,
        graphic: catalogGraphicId(dimension.key),
        title: dimension.label,
        description: date(catalog.day) + " UTC. " + catalogDescriptions[dimension.key],
      };
    }
    const graphic = graphicFor(params.graphic);
    if (!graphic) throw notFound();
    const snapshot = await loadSnapshot({ data: params.day });
    if (!snapshot || !graphicAvailable(snapshot, graphic)) throw notFound();
    return {
      chart: { snapshot, graphic },
      day: snapshot.day,
      graphic,
      title: graphicTitle(graphic),
      description: graphicCaption(snapshot, graphic),
    };
  },
  head: ({ loaderData }) => {
    if (!loaderData) return { meta: [{ name: "robots", content: "noindex" }] };
    const { day, graphic, title, description } = loaderData;
    return researchHead(
      infographicPath(day, graphic),
      title + " | Vibe Code Index",
      description,
      undefined,
      dataPath({ day, graphic, format: "png", inline: true }),
    );
  },
  component: Infographic,
});

function Infographic() {
  const { chart, title, description } = Route.useLoaderData();
  return (
    <main className="research-wrap">
      <header className="research-hero">
        <Link to="/index" hash="infographics" className="research-text-link">
          All infographics
        </Link>
        <h1 className="mt-4">{title}</h1>
        <p className="research-intro mt-4">{description}</p>
      </header>
      <section className="research-section">
        <InfographicCard {...chart} expanded />
        {chart.snapshot && (
          <>
            <h2>Download the data</h2>
            <DatasetDownloads snapshot={chart.snapshot} />
          </>
        )}
      </section>
    </main>
  );
}
