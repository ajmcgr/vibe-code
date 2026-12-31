import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { ChartShareIcons } from "./ChartShare";
import { ChartByline } from "./ChartByline";
import { ChartFooter } from "./ChartFooter";
import { vibeCodeWordmark } from "@/lib/brand";
import { DatasetDownloads } from "./Shareable";
import { dataPath, graphicFor, infographicPath } from "@/lib/research/infographics";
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
import { date, indexDomain, number, periodName, site } from "@/lib/research/presentation";

function shareImage(
  title: string,
  lines: string[],
  filename: string,
  draw?: (context: CanvasRenderingContext2D) => void,
) {
  const canvas = document.createElement("canvas");
  canvas.width = 1200;
  canvas.height = 630;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.fillStyle = "#F5F5F7";
  ctx.fillRect(0, 0, 1200, 630);
  ctx.fillStyle = "#315845";
  ctx.fillRect(0, 0, 1200, 9);
  ctx.fillStyle = "#111111";
  ctx.font = "bold 36px Inter, system-ui";
  ctx.fillText(vibeCodeWordmark, 64, 78);
  ctx.fillStyle = "#191917";
  ctx.font = "bold 58px system-ui";
  ctx.fillText(title, 64, 164, 1072);
  ctx.font = "32px system-ui";
  lines.forEach((line, i) => ctx.fillText(line, 64, 231 + i * 48, 1072));
  draw?.(ctx);
  ctx.font = "22px system-ui";
  ctx.textAlign = "right";
  ctx.fillText(indexDomain, canvas.width - 64, 574);
  const anchor = document.createElement("a");
  anchor.href = canvas.toDataURL("image/png");
  anchor.download = filename + ".png";
  anchor.click();
}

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
              <div className="flex flex-wrap gap-x-3">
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
}: {
  history: Snapshot[];
  sharePath?: string | null;
}) {
  const metric = "indexed";
  const [pickedDay, setPickedDay] = useState<string>();
  if (history.length < 2)
    return (
      <p className="research-empty">The growth chart will appear after two month-end captures.</p>
    );
  const title = definitions[metric].title;
  const data = history
    .filter((row) => row.version === history.at(-1)?.version)
    .flatMap((row) => {
      const amount = row.metrics[metric].value;
      return amount === null ? [] : [{ day: row.day, amount }];
    });
  const firstPoint = data[0];
  const lastPoint = data.at(-1);
  if (!firstPoint || !lastPoint || data.length < 2) return null;
  const selected = data.find(({ day }) => day === pickedDay) ?? lastPoint;
  const max = Math.max(1, ...data.map(({ amount }) => amount));
  const time = (day: string) => Date.parse(day);
  const first = time(firstPoint.day);
  const last = time(lastPoint.day);
  const points = data.map(({ day, amount }) => ({
    x: 24 + ((time(day) - first) / (last - first)) * 592,
    y: 186 - (amount / max) * 144,
    day,
    amount,
  }));
  const continuous = (index: number) => {
    const prior = points[index - 1];
    const current = points[index];
    return prior && current && prior.day.slice(0, 7) === previousMonth(current.day);
  };
  const download = () =>
    shareImage(
      title,
      [firstPoint.day + " to " + lastPoint.day + " UTC", "Source: " + definitions[metric].source],
      metric + "-history",
      (ctx) => {
        ctx.beginPath();
        ctx.strokeStyle = "#315845";
        ctx.lineWidth = 4;
        points.forEach(({ x, y }, i) => {
          if (!continuous(i)) ctx.moveTo(64 + x * 1.56, 313 + y * 1.1);
          else ctx.lineTo(64 + x * 1.56, 313 + y * 1.1);
        });
        ctx.stroke();
        ctx.font = "22px system-ui";
        for (const i of [0, points.length - 1]) {
          const point = points[i];
          if (!point) continue;
          const { x, y, amount } = point;
          ctx.textAlign = i === 0 ? "left" : "right";
          ctx.fillText(number.format(amount), 64 + x * 1.56, 305 + y * 1.1);
        }
        ctx.textAlign = "left";
      },
    );
  return (
    <figure className="research-chart scroll-mt-48 lg:scroll-mt-36" id="indexed-growth-chart">
      <ChartByline dateTime={lastPoint.day} />
      <svg
        viewBox="0 0 640 204"
        role="group"
        aria-label={title + " by month-end capture. Choose a point for details."}
      >
        <path d="M24 42V186H616" fill="none" stroke="#aaa79c" />
        <path
          d={points.map(({ x, y }, i) => (continuous(i) ? "L" : "M") + x + " " + y).join(" ")}
          fill="none"
          stroke="#315845"
          strokeWidth="3"
        />
        <text x="24" y="28" fill="#55544e" fontSize="17">
          {number.format(max)}
        </text>
        <text x="24" y="203" fill="#55544e" fontSize="17">
          0
        </text>
        {points.map(({ x, y, day, amount }) => (
          <circle
            key={day}
            cx={x}
            cy={y}
            r={day === selected.day ? 7 : 5}
            fill={day === selected.day ? "#523abf" : "#207266"}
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
        Month-end captures from {date(firstPoint.day)} to {date(lastPoint.day)} UTC. Source{" "}
        {definitions[metric].source}.
        <div>
          <button type="button" onClick={download}>
            Download chart PNG
          </button>
        </div>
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
      <ChartFooter />
      {sharePath && (
        <ChartShareIcons
          title={title + " by month"}
          url={site + sharePath + "#indexed-growth-chart"}
          downloadImage={download}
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
            sharePath={preview ? null : "/index/reports/" + period}
          />
        )}
      </section>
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
