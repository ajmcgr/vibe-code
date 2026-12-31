import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import {
  categoryGraphicRows,
  directoryOverlap,
  graphicTitle,
  type Graphic,
} from "@/lib/research/infographics";
import { launchDimensions, type LaunchInsights } from "@/lib/research/launch-data";
import { definitions, type Snapshot } from "@/lib/research/model";
import { date, number } from "@/lib/research/presentation";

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

function DirectoryChart({ snapshot }: { snapshot: Snapshot }) {
  const [selection, setSelection] = useState(1);
  const overlap = directoryOverlap(snapshot);
  if (!overlap || !overlap.indexed) {
    return (
      <ClickableBars
        rows={[{ label: "Indexed products", count: snapshot.metrics.indexed.value ?? 0 }]}
      />
    );
  }
  const rows = [
    { label: "Launch only", count: overlap.launchOnly, color: "#207266" },
    { label: "On both directories", count: overlap.shared, color: "#523abf" },
    { label: "Rocket only", count: overlap.rocketOnly, color: "#aa4b30" },
  ];
  const selected = rows[selection] ?? rows[0]!;
  return (
    <>
      <p className="chart-total">
        <strong>{number.format(overlap.indexed)}</strong> distinct indexed products
      </p>
      <div className="chart-stack" aria-label="Directory coverage">
        {rows.map(
          (row, i) =>
            row.count > 0 && (
              <button
                key={row.label}
                type="button"
                aria-label={row.label + ", " + number.format(row.count) + " products"}
                aria-pressed={i === selection}
                onClick={() => setSelection(i)}
                style={{
                  flexBasis: (row.count / overlap.indexed) * 100 + "%",
                  backgroundColor: row.color,
                }}
              />
            ),
        )}
      </div>
      <ul className="chart-legend">
        {rows.map((row, i) => (
          <li key={row.label}>
            <button type="button" onClick={() => setSelection(i)} aria-pressed={i === selection}>
              <span className="chart-key" style={{ backgroundColor: row.color }} />
              <span>{row.label}</span>
              <strong>{number.format(row.count)}</strong>
            </button>
          </li>
        ))}
      </ul>
      <p className="chart-note" aria-live="polite">
        <strong>{selected.label}</strong>
        <span>
          {number.format(selected.count)} products · {shareOf(selected.count, overlap.indexed)} of
          the Index
        </span>
      </p>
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
  const overlap = directoryOverlap(snapshot);
  let content;
  if (graphic === "overview") content = <DirectoryChart snapshot={snapshot} />;
  else if (graphic === "categories")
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
        : overlap && (graphic === "launched" || graphic === "discoverable")
          ? [
              {
                label: graphic === "launched" ? "On Launch only" : "On Rocket only",
                count: graphic === "launched" ? overlap.launchOnly : overlap.rocketOnly,
              },
              { label: "On both directories", count: overlap.shared },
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
            ? "Cross-listed products are counted once."
            : "Distinct indexed products assigned to each category.")}
      </p>
      {content}
      <p className="chart-source">
        Source: {metric?.source ?? "Rocket and Launch (including Vibe Coded It)"}
      </p>
    </div>
  );
}

export function LaunchExplorer({ capture }: { capture: LaunchInsights }) {
  const [dimension, setDimension] =
    useState<(typeof launchDimensions)[number]["key"]>("technology");
  const [limit, setLimit] = useState(10);
  const [query, setQuery] = useState("");
  const current = launchDimensions.find((item) => item.key === dimension)!;
  const data = capture[dimension];
  const phrase = query.trim().toLowerCase();
  const matching = phrase
    ? data.rows.filter((row) => row.label.toLowerCase().includes(phrase))
    : data.rows;
  const shown = matching.slice(0, limit);
  const fallback = {
    technology:
      "Technology labels attached to products on Launch. They do not verify how a product was built.",
    tags: "Public tags attached to products on Launch.",
    languages: "Languages a product supports. These are not programming languages.",
    categories: "Original Launch categories. Products can appear in multiple categories.",
    platforms: "Platforms listed by the products, such as web, iOS and Android.",
    votes: "All-time net votes on Launch, calculated as upvotes minus downvotes.",
  };
  return (
    <div className="interactive-chart launch-explorer">
      <div className="chart-byline">
        <span>Launch</span>
        <time dateTime={capture.observedAt}>{date(capture.observedAt)} UTC</time>
      </div>
      <nav className="chart-filters" aria-label="Launch data views">
        {launchDimensions.map(({ key, label }) => (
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
        {number.format(data.covered)} of {number.format(capture.products)} launched products have{" "}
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
      <ClickableBars
        key={dimension + ":" + phrase}
        rows={shown}
        measure={dimension === "votes" ? "net votes" : "products"}
        {...(dimension === "votes"
          ? {}
          : { sample: capture.products, denominator: "Launch products" })}
      />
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
        <a href="https://trylaunch.ai/tech" className="research-text-link">
          Launch
        </a>
      </p>
    </div>
  );
}
