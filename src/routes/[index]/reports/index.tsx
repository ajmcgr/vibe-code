import { createFileRoute, Link } from "@tanstack/react-router";
import { loadReports } from "@/lib/research/public.functions";
import { date, periodName, researchHead } from "@/lib/research/presentation";

export const Route = createFileRoute("/index/reports/")({
  loader: () => loadReports(),
  head: () =>
    researchHead(
      "/index/reports",
      "The Monthly Vibe Code Report | Archive",
      "Browse published monthly Vibe Code Index research from Alex MacGregor.",
    ),
  component: Archive,
});

function Archive() {
  const reports = Route.useLoaderData();
  return (
    <main className="research-wrap">
      <header className="research-hero">
        <p className="research-kicker">Report archive</p>
        <h1>The Monthly Vibe Code Report</h1>
        <p className="research-deck">Research by Alex MacGregor.</p>
      </header>
      <section className="research-section">
        <h2>Published issues</h2>
        {reports.length ? (
          <ul className="research-list">
            {reports.map(({ period, published_at }) => (
              <li key={period}>
                <Link
                  className="research-text-link"
                  to="/index/reports/$period"
                  params={{ period }}
                >
                  {periodName(period)}
                </Link>
                {" · "}
                {date(published_at)}
              </li>
            ))}
          </ul>
        ) : (
          <p>The first issue will appear after editorial review.</p>
        )}
      </section>
    </main>
  );
}
