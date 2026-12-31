import { createFileRoute } from "@tanstack/react-router";
import { definitions, metrics } from "@/lib/research/model";
import { researchHead } from "@/lib/research/presentation";

export const Route = createFileRoute("/index/methodology")({
  head: () =>
    researchHead(
      "/index/methodology",
      "Research methodology | Vibe Code Index",
      "Definitions, source coverage, deduplication and reporting rules for the Vibe Code Index.",
    ),
  component: Methodology,
});

function Methodology() {
  return (
    <main className="research-wrap">
      <header className="research-hero">
        <h1>Methodology</h1>
        <p className="research-deck">How we measure the ecosystem we observe.</p>
      </header>
      <section className="research-section">
        <h2>Coverage and product identity</h2>
        <p>
          Rocket contributes apps that meet its public discovery criteria at the time of capture.
          Launch contributes records marked launched. Vibe Coded It contributes Builder Wall
          submissions. We match records across feeds only when a normalized root URL maps to one
          record on each feed. Ambiguous matches and records without a match remain separate. Shared
          homepages may still describe different offerings.
        </p>
        <p>
          Counts measure the products we can observe, with coverage that varies by source and time.
        </p>
      </section>
      <section className="research-section">
        <h2>Timing, history and corrections</h2>
        <p>
          Reporting periods use UTC. A daily snapshot records the first successful paired capture.
          Monthly reports use the snapshot captured on the final UTC day of the month. Growth
          comparisons require adjacent month-end snapshots, compatible methodology and a nonzero
          baseline. A missed month-end is a gap in coverage.
        </p>
        <p>
          The initial time series starts with captured observations. Current listings alone cannot
          establish what was eligible in prior months. A published report keeps the data it used.
          Editorial corrections include a dated public note.
        </p>
      </section>
      <section className="research-section">
        <h2>Metric definitions</h2>
        <p>
          Values are point-in-time counts. Each display records its UTC capture date, value, sample
          size, source and evidence class. Missing evidence is marked unavailable.
        </p>
        <dl className="research-list">
          {metrics.map((id) => (
            <div id={id} className="research-metric" key={id}>
              <dt className="font-semibold">{definitions[id].title}</dt>
              <dd>{definitions[id].method}</dd>
              <dd>
                <p>
                  {definitions[id].evidence} · {definitions[id].source} · Sample{" "}
                  {definitions[id].sample.toLowerCase()}.
                </p>
                <p>{definitions[id].limit}</p>
              </dd>
            </div>
          ))}
        </dl>
      </section>
      <section className="research-section">
        <h2>Technology labels</h2>
        <p>
          Tech counts distinct indexed products with each reported technology label. Coverage is the
          share of indexed products with at least one label. Products can carry multiple labels, and
          the counts describe observed directory listings only.
        </p>
        <dl className="research-list">
          <div>
            <dt>Programming languages</dt>
            <dd>TypeScript, JavaScript and Python.</dd>
          </div>
          <div>
            <dt>Frameworks and libraries</dt>
            <dd>Next.js, React and Tailwind CSS.</dd>
          </div>
          <div>
            <dt>Infrastructure and hosting</dt>
            <dd>Cloudflare and Vercel.</dd>
          </div>
          <div>
            <dt>Databases and backend services</dt>
            <dd>PostgreSQL, MySQL and Supabase.</dd>
          </div>
          <div>
            <dt>AI models</dt>
            <dd>Labels identifying a specific model, such as GPT-4o.</dd>
          </div>
          <div>
            <dt>AI development tools</dt>
            <dd>Labels identifying a specific tool, such as Claude Code or Cursor.</dd>
          </div>
          <div>
            <dt>General technology labels</dt>
            <dd>
              Broad terms such as AI and API, standards such as HTML, and ambiguous labels such as
              Claude.
            </dd>
          </div>
        </dl>
        <p>
          These distinctions explain the labels you may see. The ranking trims surrounding
          whitespace, groups labels that differ only by case, and shows a source spelling. It
          preserves punctuation and word boundaries. Labels such as Next.js and Next jS stay
          separate. Combined descriptions stay intact. The chart leaves source records untouched and
          preserves ambiguous labels as reported.
        </p>
      </section>
      <section className="research-section">
        <h2>Building tools and categories</h2>
        <p>
          Tool totals count distinct indexed products with explicit self-reported or verified build
          evidence. We retain an unknown or undisclosed category. Product categories come from
          source labels mapped to the published taxonomy. Counts can overlap, and the denominator
          for each breakdown is the number of indexed products in the capture.
        </p>
        <p>
          Fastest-growing categories are ranked by percentage change in product counts between
          adjacent comparable month-end captures. We require at least 20 products in the earlier
          category count to reduce the impact of small baselines.
        </p>
        <p>
          Product categories describe what software does. A category such as AI applications does
          not establish how a product was built. We publish individual indicators with their own
          definitions.
        </p>
      </section>
    </main>
  );
}
