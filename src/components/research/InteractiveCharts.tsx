import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import {
  categoryGraphicRows,
  indexedCoverage,
  graphicTitle,
  type Graphic,
} from "@/lib/research/infographics";
import { catalogDimensions, type CatalogInsights } from "@/lib/research/catalog-data";
import { definitions, type Snapshot } from "@/lib/research/model";
import { captureTime, date, number } from "@/lib/research/presentation";

type ChartRow = { label: string; count: number; slug?: string };

function shareOf(value: number, denominator: number) {
  const ratio = denominator > 0 ? value / denominator : 0;
  if (ratio > 0 && ratio < 0.0001) return "<0.01%";
  return new Intl.NumberFormat("en", { style: "percent", maximumFractionDigits: 2 }).format(ratio);
}

export function ClickableBars({
  rows,
  sample,
  measure = "products",
  denominator = "indexed products",
}: {
  rows: ChartRow[];
  sample?: number;
  measure?: "products" | "net votes";
  denominator?: string;
}) {
  const [selection, setSelection] = useState(0);
  const selected = rows[selection] ?? rows[0];
  if (!selected) return <p className="research-empty">No observations for this view.</p>;

  const max = Math.max(1, ...rows.map((row) => row.count));
  return (
    <>
      <ul className="clickable-bars" aria-label="Choose a chart row for details">
        {rows.map((row, index) => (
          <li key={row.slug ?? row.label}>
            <button
              type="button"
              className="chart-row"
              aria-pressed={row === selected}
              aria-label={row.label + ", " + number.format(row.count) + " " + measure}
              onClick={() => setSelection(index)}
            >
              <span className="chart-label">{row.label}</span>
              <span className="chart-track" aria-hidden="true">
                <span className="chart-fill" style={{ width: (row.count / max) * 100 + "%" }} />
              </span>
              <span className="chart-count">{number.format(row.count)}</span>
            </button>
          </li>
        ))}
      </ul>
      <div className="chart-note" aria-live="polite">
        <strong>{selected.label}</strong>
        <span>
          {number.format(selected.count)} {measure}
          {sample ? ` · ${shareOf(selected.count, sample)} of ${denominator}` : ""}
        </span>
        {selected.slug && (
          <a
            href={"https://trylaunch.ai/launch/" + encodeURIComponent(selected.slug)}
            className="research-text-link"
          >
            Open on Launch <ArrowUpRight size={14} aria-hidden="true" />
          </a>
        )}
      </div>
    </>
  );
}

export function InteractiveGraphic({
  snapshot,
  graphic,
}: {
  snapshot: Snapshot;
  graphic: Graphic;
}) {
  const metric = graphic === "overview" || graphic === "categories" ? null : definitions[graphic];
  let content;
  if (graphic === "overview") {
    const { total, classified } = indexedCoverage(snapshot);
    content = (
      <ClickableBars
        rows={[
          { label: "Indexed products", count: total },
          { label: "With a mapped category", count: classified },
        ]}
        sample={total}
      />
    );
  } else if (graphic === "categories")
    content = (
      <ClickableBars
        rows={categoryGraphicRows(snapshot)}
        sample={snapshot.metrics.indexed.value ?? 0}
      />
    );
  else {
    const { value, sample } = snapshot.metrics[graphic];
    const rows =
      graphic === "indexed"
        ? [
            { label: "Raw directory records", count: sample },
            { label: "Distinct indexed products", count: value ?? 0 },
          ]
        : [
            { label: "Eligible sample", count: sample },
            { label: graphicTitle(graphic), count: value ?? 0 },
          ];
    content = (
      <ClickableBars
        rows={rows}
        sample={sample}
        denominator={graphic === "indexed" ? "source records" : "eligible records"}
      />
    );
  }
  return (
    <div className="interactive-chart">
      <div className="chart-byline">
        <span>Vibe Code Index</span>
        <time dateTime={snapshot.day}>{date(snapshot.day)} UTC</time>
      </div>
      <h3>{graphicTitle(graphic)}</h3>
      <p>
        {metric?.method ??
          (graphic === "overview"
            ? "Distinct products across all directories, counted once."
            : "Distinct indexed products assigned to each category.")}
      </p>
      {content}
      <p className="chart-source">
        Source: {metric?.source ?? "Rocket and Launch, including Vibe Coded It"}
      </p>
    </div>
  );
}

export function CatalogExplorer({ capture }: { capture: CatalogInsights }) {
  const [dimension, setDimension] =
    useState<(typeof catalogDimensions)[number]["key"]>("technology");
  const [limit, setLimit] = useState(10);
  const [query, setQuery] = useState("");
  const current = catalogDimensions.find((item) => item.key === dimension)!;
  const data = capture[dimension];
  const phrase = query.trim().toLowerCase();
  const matching = phrase
    ? data.rows.filter((row) => row.label.toLowerCase().includes(phrase))
    : data.rows;
  const shown = matching.slice(0, limit);
  const fallback = {
    technology:
      "Reported technologies associated with indexed products. A product can use several technologies.",
    tags: "Public tags attached to indexed products.",
    languages: "Languages a product supports. These are not programming languages.",
    categories:
      "Source categories combined across indexed products. A product can appear in multiple categories.",
    platforms: "Platforms listed by the products, such as web, iOS and Android.",
    votes:
      "Ranked by available all-time public net votes. Launch provides the comparable vote totals.",
  };
  return (
    <div className="interactive-chart launch-explorer">
      <div className="chart-byline">
        <span>Vibe Code Index</span>
        <time dateTime={capture.observedAt}>{captureTime(capture.observedAt)}</time>
      </div>
      <nav className="chart-filters" aria-label="Product data views">
        {catalogDimensions.map(({ key, label }) => (
          <button
            key={key}
            type="button"
            aria-pressed={key === dimension}
            onClick={() => {
              setDimension(key);
              setLimit(10);
              setQuery("");
            }}
          >
            {label}
          </button>
        ))}
      </nav>
      <h3>{current.title}</h3>
      <p>{fallback[dimension]}</p>
      <p className="chart-coverage">
        {number.format(data.covered)} of {number.format(capture.products)} indexed products have{" "}
        {dimension === "votes" ? "a public vote total" : "a label in this view"}.
      </p>
      <label className="chart-search">
        Search {current.label.toLowerCase()}
        <input
          type="search"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setLimit(10);
          }}
        />
      </label>
      {dimension === "votes" ? (
        <ol className="vote-ranking" aria-label="Most upvoted products">
          {capture.votes.rows
            .filter((row) => !phrase || row.label.toLowerCase().includes(phrase))
            .slice(0, limit)
            .map((row) => (
              <li key={row.slug}>
                <a
                  href={"https://trylaunch.ai/launch/" + encodeURIComponent(row.slug)}
                  className="research-text-link"
                >
                  {row.label}
                </a>
                <strong>{number.format(row.count)} net votes</strong>
              </li>
            ))}
        </ol>
      ) : (
        <ClickableBars key={dimension + ":" + phrase} rows={shown} sample={capture.products} />
      )}
      <p className="chart-coverage">
        Showing {number.format(shown.length)} of {number.format(matching.length)}{" "}
        {dimension === "votes" ? "ranked products" : "labels"}.
      </p>
      {matching.length > limit && (
        <button
          type="button"
          className="research-text-link chart-expand"
          onClick={() => setLimit(limit + 25)}
        >
          Show {Math.min(25, matching.length - limit)} more
        </button>
      )}
      <p className="chart-source">
        Source:{" "}
        {dimension === "votes"
          ? "Launch public net votes"
          : "Rocket and Launch, including Vibe Coded It"}
      </p>
    </div>
  );
}
