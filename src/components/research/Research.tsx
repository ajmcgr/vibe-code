import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { ChartShareIcons } from "./ChartShare";
import { ChartByline } from "./ChartByline";
import { ChartFooter } from "./ChartFooter";
import { ChartDownloads } from "./ChartDownloads";
import { DatasetDownloads, InfographicCard } from "./Shareable";
import {
  dataPath,
  graphicAvailable,
  graphicFor,
  infographicPath,
} from "@/lib/research/infographics";
import { chartColors, scaleFor } from "@/lib/research/chart-design";
import { growthChartSpec, monthlyIndexedPoints } from "@/lib/research/chart-history";
import {
  comparison,
  definitions,
  publicMetrics,
  usesCombinedSample,
  previousMonth,
  sectionNames,
  type Report,
  type Snapshot,
} from "@/lib/research/model";
import { date, number, periodName, site } from "@/lib/research/presentation";

export function Metrics({ current, previous }: { current: Snapshot; previous: Snapshot | null }) {
  const [message, setMessage] = useState("");
  return (
    <>
      <div className="research-metrics">
        {publicMetrics.map((key) => {
          if (key === "claimed") return null;
          const m = current.metrics[key];
          if (m.value === null) return null;
          const d = definitions[key];
          const delta = comparison(current, previous, key);
          const formatted = number.format(m.value);
          const citation = site + "/index/methodology#" + key;
          const copy = async () => {
            try {
              await navigator.clipboard.writeText(
                `${formatted} ${d.title.toLowerCase()} on ${current.day} UTC. Source: Vibe Code Index, ${d.source}. ${citation}`,
              );
              setMessage(d.title + " copied.");
            } catch {
              setMessage("Clipboard access unavailable. Use the methodology citation link.");
            }
          };
          return (
            <article key={key} className="research-metric">
              <h3>{d.title}</h3>
              <strong>{formatted}</strong>
              <p>
                {date(current.day)} UTC
                {delta === null
                  ? ""
                  : " · " +
                    new Intl.NumberFormat("en", {
                      style: "percent",
                      maximumFractionDigits: 1,
                      signDisplay: "exceptZero",
                    }).format(delta) +
                    " vs previous month-end"}
              </p>
              <p>{d.method}</p>
              <p>
                {d.evidence} · {d.source}
                {usesCombinedSample(key) ? " · n = " + number.format(m.sample) : ""}
              </p>
              <a className="research-text-link text-sm" href={citation}>
                Definition and citation
              </a>
              <div className="research-metric-actions flex flex-wrap gap-x-3">
                <button type="button" className="text-sm" onClick={copy}>
                  Copy statistic
                </button>
                {graphicFor(key) && (
                  <>
                    <a
                      className="research-text-link text-sm"
                      href={infographicPath(current.day, graphicFor(key)!)}
                    >
                      Share infographic
                    </a>
                    <a
                      className="research-text-link text-sm"
                      href={dataPath({
                        day: current.day,
                        graphic: graphicFor(key)!,
                        format: "png",
                      })}
                    >
                      Download PNG
                    </a>
                  </>
                )}
              </div>
            </article>
          );
        })}
      </div>
      <p className="sr-only" role="status">
        {message}
      </p>
    </>
  );
}

export function Breakdown({ rows, total }: { rows: Snapshot["tools"]; total: number }) {
  if (!rows.length || !total)
    return <p className="research-empty">No category or tool observations in this capture.</p>;
  return (
    <ul className="research-breakdown">
      {rows.map(({ label, count }) => (
        <li key={label}>
          <span>{label}</span>
          <meter
            min={0}
            max={total}
            value={count}
            aria-label={label + " share of indexed products"}
          />
          <span title={Math.round((count * 100) / total) + "% of indexed products"}>
            {number.format(count)}
          </span>
        </li>
      ))}
    </ul>
  );
}

export function GrowthChart({
  history,
  sharePath = "/index",
  period,
}: {
  history: Snapshot[];
  sharePath?: string | null;
  period?: string;
}) {
  const metric = "indexed";
  const [pickedDay, setPickedDay] = useState<string>();
  const title = definitions[metric].title;
  const data = monthlyIndexedPoints(history).flatMap(({ day, value }) =>
    value === null ? [] : [{ day, amount: value }],
  );
  const firstPoint = data[0];
  const lastPoint = data.at(-1);
  if (!firstPoint || !lastPoint || data.length < 2) {
    return (
      <p className="research-empty">The growth chart will appear after two month-end captures.</p>
    );
  }
  const selected = data.find(({ day }) => day === pickedDay) ?? lastPoint;
  const { ceiling, tick } = scaleFor(Math.max(...data.map(({ amount }) => amount)));
  const ticks = Array.from({ length: ceiling / tick + 1 }, (_, index) => index * tick);
  const yFor = (amount: number) => 186 - (amount / ceiling) * 144;
  const time = (day: string) => Date.parse(day);
  const first = time(firstPoint.day);
  const last = time(lastPoint.day);
  const points = data.map(({ day, amount }) => ({
    x: 58 + ((time(day) - first) / (last - first)) * 425,
    y: yFor(amount),
    day,
    amount,
  }));
  const continuous = (index: number) => {
    const prior = points[index - 1];
    const current = points[index];
    return prior && current && prior.day.slice(0, 7) === previousMonth(current.day);
  };
  const growthFilters = period
    ? { period, graphic: "growth" as const }
    : { graphic: "growth" as const };
  return (
    <figure className="research-chart scroll-mt-48 lg:scroll-mt-36" id="indexed-growth-chart">
      <ChartByline dateTime={lastPoint.day} />
      <h3>{title}</h3>
      <p>Distinct indexed products at UTC month end.</p>
      <svg
        viewBox="0 0 640 204"
        role="group"
        aria-label={title + " by month-end capture. Choose a point for details."}
      >
        {ticks.map((value) => (
          <g key={value}>
            <line x1="58" x2="483" y1={yFor(value)} y2={yFor(value)} stroke={chartColors.grid} />
            <text
              x="49"
              y={yFor(value) + 4}
              fill={chartColors.muted}
              textAnchor="end"
              fontSize="13"
            >
              {number.format(value)}
            </text>
          </g>
        ))}
        <path
          d={points.map(({ x, y }, i) => (continuous(i) ? "L" : "M") + x + " " + y).join(" ")}
          fill="none"
          stroke={chartColors.purple}
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <text x="58" y="202" fill={chartColors.muted} fontSize="13">
          {firstPoint.day.slice(0, 7)}
        </text>
        <text x="483" y="202" textAnchor="end" fill={chartColors.muted} fontSize="13">
          {lastPoint.day.slice(0, 7)}
        </text>
        <text x="495" y={yFor(lastPoint.amount) + 5} fill={chartColors.purple} fontSize="14">
          {title}
        </text>
        {points.map(({ x, y, day, amount }, i) => (
          <circle
            key={day}
            cx={x}
            cy={y}
            r="8"
            fill="transparent"
            stroke={
              day === pickedDay || (!continuous(i) && !continuous(i + 1))
                ? chartColors.purple
                : "transparent"
            }
            className="chart-point"
            role="button"
            tabIndex={0}
            aria-label={date(day) + ": " + number.format(amount)}
            aria-pressed={day === selected.day}
            onClick={() => setPickedDay(day)}
            onKeyDown={(event) => {
              if (event.key === " " || event.key === "Enter") {
                event.preventDefault();
                setPickedDay(day);
              }
            }}
          >
            <title>
              {day}: {number.format(amount)}
            </title>
          </circle>
        ))}
      </svg>
      <p className="chart-note" aria-live="polite">
        <strong>{date(selected.day)} UTC</strong> · {number.format(selected.amount)}{" "}
        {title.toLowerCase()}
      </p>
      <figcaption className="research-caption">
        {number.format(data.length)} observed month ends from {date(firstPoint.day)} to{" "}
        {date(lastPoint.day)} UTC. Missing periods break the line.
        {sharePath ? (
          <ChartDownloads filters={growthFilters} />
        ) : (
          <button
            className="research-button"
            type="button"
            onClick={async () => {
              const chart = growthChartSpec(history);
              if (!chart) return;
              const { downloadDraftChart } = await import("@/lib/research/chart-preview");
              await downloadDraftChart(chart);
            }}
          >
            Download chart PNG
          </button>
        )}
      </figcaption>
      <details>
        <summary>View chart data</summary>
        <table>
          <thead>
            <tr>
              <th scope="col">Month end (UTC)</th>
              <th scope="col">{title}</th>
            </tr>
          </thead>
          <tbody>
            {data.map(({ day, amount }) => (
              <tr key={day}>
                <th scope="row">{day}</th>
                <td>{number.format(amount)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
      <ChartFooter source={definitions[metric].source} />
      {sharePath && (
        <ChartShareIcons
          title={title + " by month"}
          url={site + sharePath + "#indexed-growth-chart"}
          imagePath={dataPath({ ...growthFilters, format: "png" })}
        />
      )}
    </figure>
  );
}

export function ReportContent({
  edition,
  preview = false,
}: {
  edition: Report;
  preview?: boolean;
}) {
  const { period, frozen, previous, corrections } = edition;
  const url = site + "/index/reports/" + period;
  const reportCharts = (["categories", "tools", "forSale"] as const).filter((graphic) =>
    graphicAvailable(frozen, graphic),
  );
  return (
    <article>
      <header className="research-hero">
        {preview && <p className="research-kicker">Editorial preview</p>}
        <h1>The Monthly Vibe Code Report</h1>
        <p className="research-deck">{periodName(period)}</p>
        <p className="research-freshness">
          Alex MacGregor {preview ? "" : "· " + date(edition.published_at)}
        </p>
        {!preview && (
          <nav className="research-actions" aria-label="Share this report">
            <a
              className="research-text-link"
              href={`https://x.com/intent/tweet?url=${encodeURIComponent(url)}`}
            >
              Share on X
            </a>
            <a
              className="research-text-link"
              href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`}
            >
              Share on LinkedIn
            </a>
            <a
              className="research-text-link"
              href={`https://www.threads.com/intent/post?text=${encodeURIComponent(url)}`}
            >
              Share on Threads
            </a>
          </nav>
        )}
      </header>
      <section className="research-section">
        <h2>Key statistics</h2>
        <p>Captured {date(frozen.day)} UTC.</p>
        <Metrics current={frozen} previous={previous} />
        {!preview && <DatasetDownloads snapshot={frozen} period={period} />}
        {previous && (
          <GrowthChart
            history={[previous, frozen]}
            period={period}
            sharePath={preview ? null : "/index/reports/" + period}
          />
        )}
      </section>
      {!preview && reportCharts.length > 0 && (
        <section className="research-section">
          <h2>Research charts</h2>
          <div className="infographic-series">
            {reportCharts.map((graphic) => (
              <InfographicCard key={graphic} snapshot={frozen} graphic={graphic} period={period} />
            ))}
          </div>
        </section>
      )}
      {edition.sections.map(
        (body, i) =>
          body && (
            <section key={sectionNames[i]} className="research-section">
              <h2>{sectionNames[i]}</h2>
              <div className="research-prose">{body}</div>
            </section>
          ),
      )}
      <section className="research-section">
        <h2>About this dataset</h2>
        <p>
          Source captures (UTC) · Launch {date(frozen.sourceTimes.Launch)} · Rocket{" "}
          {date(frozen.sourceTimes.Rocket)}.
        </p>
        {frozen.warnings.map((warning) => (
          <p key={warning}>{warning}</p>
        ))}
        <Link className="research-text-link" to="/index/methodology">
          Read the methodology
        </Link>
      </section>
      {!!corrections.length && (
        <section className="research-section">
          <h2>Corrections</h2>
          <ul className="research-list">
            {corrections.map(({ at, note }, i) => (
              <li key={at + i}>
                <time dateTime={at}>{date(at)}</time> · {note}
              </li>
            ))}
          </ul>
        </section>
      )}
    </article>
  );
}
