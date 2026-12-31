import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { ChartShareIcons } from "./ChartShare";
import { ChartByline } from "./ChartByline";
import { ChartFooter } from "./ChartFooter";
import {
  categoryGraphicRows,
  indexedCoverage,
  graphicTitle,
  catalogGraphicId,
  catalogSource,
  dataPath,
  infographicPath,
  type Graphic,
} from "@/lib/research/infographics";
import {
  catalogDescriptions,
  catalogDimensions,
  catalogPreviewRows,
  type CatalogDimension,
  type CatalogInsights,
} from "@/lib/research/catalog-data";
import { coverageText } from "@/lib/research/chart-design";
import { definitions, indexSourceCredit, type Snapshot } from "@/lib/research/model";
import { number, site } from "@/lib/research/presentation";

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
  const title = graphicTitle(graphic);
  const metric =
    graphic === "overview" || graphic === "categories" || graphic === "tools"
      ? null
      : definitions[graphic];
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
  else if (graphic === "tools") {
    const rows = snapshot.tools.filter(({ label }) => label !== "Unknown or undisclosed");
    const total = snapshot.metrics.indexed.value ?? 0;
    const unknown =
      snapshot.tools.find(({ label }) => label === "Unknown or undisclosed")?.count ?? 0;
    content = (
      <>
        <p className="chart-coverage">
          {coverageText(Math.max(0, total - unknown), total)} with disclosed tools.
        </p>
        {rows.length > 0 ? (
          <ClickableBars rows={rows} sample={total} />
        ) : (
          <p className="research-empty">This capture has no disclosed building-tool data.</p>
        )}
      </>
    );
  } else {
    const { value, sample } = snapshot.metrics[graphic];
    const rows =
      graphic === "indexed"
        ? [
            { label: "Raw directory records", count: sample },
            { label: "Distinct indexed products", count: value ?? 0 },
          ]
        : [
            { label: "Eligible sample", count: sample },
            { label: title, count: value ?? 0 },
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
    <>
      <div className="interactive-chart">
        <ChartByline dateTime={snapshot.day} />
        <h3>{title}</h3>
        <p>
          {metric?.method ??
            (graphic === "overview"
              ? "Distinct products across all directories, counted once."
              : graphic === "tools"
                ? "Distinct indexed products with disclosed build tools. Products can disclose multiple tools."
                : "Distinct indexed products assigned to each category.")}
        </p>
        {content}
        <ChartFooter source={metric?.source ?? indexSourceCredit} />
      </div>
      <ChartShareIcons
        title={title}
        url={site + infographicPath(snapshot.day, graphic)}
        imagePath={dataPath({ day: snapshot.day, graphic, format: "png" })}
      />
    </>
  );
}

export function CatalogCharts({ capture }: { capture: CatalogInsights }) {
  return (
    <div className="catalog-charts">
      {catalogDimensions.map((dimension) => (
        <CatalogChart key={dimension.key} capture={capture} dimension={dimension} />
      ))}
    </div>
  );
}

export function CatalogChart({
  capture,
  dimension: { key, label },
  id = catalogGraphicId(key),
}: {
  capture: CatalogInsights;
  dimension: CatalogDimension;
  id?: string;
}) {
  const [limit, setLimit] = useState(catalogPreviewRows);
  const data = capture[key];
  const shown = data.rows.slice(0, limit);
  const isVoteChart = key === "votes";
  const graphic = catalogGraphicId(key);

  return (
    <section id={id} aria-labelledby={id + "-heading"}>
      <div className="interactive-chart">
        <ChartByline dateTime={capture.observedAt} />
        <h3 id={id + "-heading"}>{label}</h3>
        <p>{catalogDescriptions[key]}</p>
        <p className="chart-coverage">
          {isVoteChart
            ? number.format(data.covered) +
              " of " +
              number.format(capture.products) +
              " indexed products have public net vote data."
            : coverageText(data.covered, capture.products) + " with labels in this capture."}
          {key === "technology" && " Counts describe observed directory listings."}
        </p>
        {isVoteChart ? (
          <ClickableBars rows={shown} measure="net votes" />
        ) : (
          <ClickableBars rows={shown} sample={capture.products} />
        )}
        <p className="chart-coverage">
          Showing {number.format(shown.length)} of {number.format(data.rows.length)}{" "}
          {isVoteChart ? "ranked products" : "labels"}.
        </p>
        {data.rows.length > limit && (
          <button
            type="button"
            className="research-text-link chart-expand"
            onClick={() => setLimit((count) => count + 25)}
          >
            Show {Math.min(25, data.rows.length - limit)} more
          </button>
        )}
        <ChartFooter source={catalogSource(key)} />
      </div>
      <ChartShareIcons
        title={label}
        url={site + infographicPath(capture.day, graphic)}
        imagePath={dataPath({ day: capture.day, graphic, format: "png" })}
      />
    </section>
  );
}
