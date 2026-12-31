import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowDown, ArrowUpRight } from "lucide-react";
import { CatalogExplorer } from "@/components/research/InteractiveCharts";
import { Directories, joinIndex } from "@/components/research/Directories";
import { DatasetDownloads, IndexInfographics } from "@/components/research/Shareable";
import { NewsletterForm } from "@/components/NewsletterForm";
import { Breakdown, GrowthChart, Metrics } from "@/components/research/Research";
import { dataPath } from "@/lib/research/infographics";
import { loadResearch } from "@/lib/research/public.functions";
import { categoryGrowth } from "@/lib/research/model";
import { captureTime, date, number, periodName, researchHead } from "@/lib/research/presentation";

export const Route = createFileRoute("/index/")({
  loader: () => loadResearch(),
  head: ({ loaderData }) =>
    researchHead(
      "/index",
      "Vibe Code Index | Tracking AI-built software",
      "Research on products, build tools and commercial activity across Rocket, Launch and Vibe Coded It.",
      undefined,
      loaderData?.latest
        ? dataPath({ day: loaderData.latest.day, format: "png", inline: true })
        : undefined,
    ),
  component: Home,
});

function Home() {
  const { latest, monthEnd, recent, catalog, unavailable, stale } = Route.useLoaderData();
  const currentMonthEnd = monthEnd.at(-1);
  const fastestCategories = categoryGrowth(currentMonthEnd, monthEnd.at(-2));
  const baseline = currentMonthEnd?.day === latest?.day ? (monthEnd.at(-2) ?? null) : null;

  return (
    <main>
      <section className="research-hero research-wrap">
        <h1>The Vibe Code Index</h1>
        <p className="research-deck">Tracking the rise of AI-built software.</p>
        <p className="research-intro">
          Explore the data behind a new generation of software, from the tools people build with to
          the products they launch and the businesses they create.
        </p>
        <div className="research-actions">
          <a className="research-button primary" href="#infographics">
            Explore infographics <ArrowDown size={16} aria-hidden="true" />
          </a>
          {catalog && (
            <a className="research-button" href="#product-data">
              Explore product data <ArrowDown size={16} aria-hidden="true" />
            </a>
          )}
          <a className="research-button" href={joinIndex}>
            Join the Index <ArrowUpRight size={16} aria-hidden="true" />
          </a>
        </div>
        <p className="research-freshness">
          {latest ? (
            <>
              Last successful capture{" "}
              <time dateTime={latest.capturedAt}>{captureTime(latest.capturedAt)}</time>
              {stale && " · Updates delayed. Showing the last validated capture."}
            </>
          ) : unavailable ? (
            "Research data is temporarily unavailable."
          ) : (
            "Awaiting the first validated data update."
          )}
        </p>
      </section>

      <div className="research-wrap">
        {catalog && (
          <section
            className="research-section"
            id="product-data"
            aria-labelledby="product-data-heading"
          >
            <h2 id="product-data-heading">Explore product data</h2>
            <CatalogExplorer capture={catalog} />
          </section>
        )}
        <section
          className="research-section"
          id="infographics"
          aria-labelledby="infographics-heading"
        >
          <h2 id="infographics-heading">Shareable infographics</h2>
          {latest ? (
            <IndexInfographics snapshot={latest} />
          ) : (
            <p>Infographics will appear after the first validated capture.</p>
          )}
        </section>
        <Directories snapshot={latest} />
        {latest && (
          <section className="research-section" id="downloads">
            <h2>Download the data</h2>
            <DatasetDownloads snapshot={latest} />
          </section>
        )}
        <section className="research-section" id="data" aria-labelledby="ecosystem">
          <p className="research-kicker">Ecosystem data</p>
          <h2 id="ecosystem">Ecosystem growth</h2>
          <p>
            Coverage reflects eligible products on Rocket, Launch and Vibe Coded It. The dataset
            includes products with undisclosed build methods.
          </p>
          {latest ? (
            <>
              <Metrics current={latest} previous={baseline} />
              <GrowthChart history={monthEnd} />
            </>
          ) : (
            <p className="research-empty">
              {unavailable
                ? "Check back for the latest available capture."
                : "The first validated capture will establish the baseline for these metrics."}
            </p>
          )}
        </section>
        <section className="research-section">
          <h2>Building tools</h2>
          <p>
            Tool counts cover disclosed evidence in the indexed dataset. A product may use several
            tools.
          </p>
          {latest ? (
            <Breakdown rows={latest.tools} total={latest.metrics.indexed.value ?? 0} />
          ) : (
            <p className="research-empty">Tool coverage is pending the first validated capture.</p>
          )}
        </section>
        <section className="research-section">
          <h2>Product categories</h2>
          <p>
            Products can appear in more than one category. Category counts reflect the subject of a
            product.
          </p>
          {latest ? (
            <Breakdown rows={latest.categories} total={latest.metrics.indexed.value ?? 0} />
          ) : (
            <p className="research-empty">
              Category coverage is pending the first validated capture.
            </p>
          )}
          {!!fastestCategories.length && currentMonthEnd && (
            <div className="mt-6">
              <h3>Fastest-growing categories</h3>
              <p className="research-caption">
                Changes in product counts between the two month-end captures through{" "}
                {date(currentMonthEnd.day)} UTC.
              </p>
              <ul className="research-list">
                {fastestCategories.map(({ label, before, count, change }) => (
                  <li key={label}>
                    {label} · +{Math.round(change * 100)}% · {number.format(before)} →{" "}
                    {number.format(count)}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
        <section className="research-section">
          <h2>Commercialisation</h2>
          {latest?.metrics.forSale.value != null ? (
            <p>
              {latest.metrics.forSale.value} discoverable Rocket apps had an approved public listing
              marked for sale on {date(latest.day)}.
            </p>
          ) : (
            <p>
              Public listings are the first commercial signal in scope. Revenue, traffic and
              acquisitions require additional evidence and permissions.
            </p>
          )}
        </section>
        <section className="research-section research-editorial">
          <div>
            <p className="research-kicker">Monthly research</p>
            <h2>The Monthly Vibe Code Report</h2>
            <p>
              {recent
                ? periodName(recent)
                : "The first issue will appear here after editorial review."}
            </p>
          </div>
          {recent ? (
            <Link
              className="research-button"
              to="/index/reports/$period"
              params={{ period: recent }}
            >
              Read the latest report <ArrowUpRight size={16} aria-hidden="true" />
            </Link>
          ) : (
            <Link className="research-button" to="/index/reports">
              Report archive <ArrowUpRight size={16} aria-hidden="true" />
            </Link>
          )}
        </section>
        <section className="research-section research-editorial">
          <div>
            <h2>Methodology</h2>
            <p>
              Read how we define each metric, match products across the directories and decide which
              comparisons to publish.
            </p>
          </div>
          <Link className="research-button" to="/index/methodology">
            Read the methodology <ArrowUpRight size={16} />
          </Link>
        </section>
        <section className="research-section">
          <h2>Understand what’s happening in AI-built software.</h2>
          <p>Get the latest Vibe Code Index research delivered to your inbox.</p>
          <NewsletterForm />
        </section>
      </div>
    </main>
  );
}
