import { useState } from "react";
import { ArrowDownToLine, ArrowUpRight, Link2 } from "lucide-react";
import {
  dataPath,
  graphicIds,
  infographicDimensions,
  graphicAvailable,
  graphicCaption,
  graphicTitle,
  infographicPath,
  type Graphic,
} from "@/lib/research/infographics";
import { date, site } from "@/lib/research/presentation";
import type { Snapshot } from "@/lib/research/model";

export function DatasetDownloads({ snapshot, period }: { snapshot: Snapshot; period?: string }) {
  const where = period ? { period } : { day: snapshot.day };
  return (
    <div className="dataset-downloads">
      <p className="research-caption">Aggregate data · {date(snapshot.day)} UTC</p>
      <ul className="download-list" aria-label="Download formats">
        {(["pdf", "png", "xlsx", "csv"] as const).map((format) => (
          <li key={format}>
            <a
              href={dataPath({ ...where, format })}
              className="research-button"
              aria-label={"Download " + (format === "png" ? "overview PNG" : format.toUpperCase())}
            >
              <ArrowDownToLine size={15} aria-hidden="true" />
              {format.toUpperCase()}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function InfographicCard({
  snapshot,
  graphic,
  expanded = false,
}: {
  snapshot: Snapshot;
  graphic: Graphic;
  expanded?: boolean;
}) {
  const [copied, setCopied] = useState("");
  const path = infographicPath(snapshot.day, graphic);
  const pageUrl = site + path;
  const imagePath = dataPath({ day: snapshot.day, format: "png", graphic, inline: true });
  const downloadPath = dataPath({ day: snapshot.day, format: "png", graphic });
  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(pageUrl);
      setCopied("Share link copied.");
    } catch {
      setCopied("Clipboard unavailable. Open the share page to copy its address.");
    }
  };
  return (
    <figure className="infographic-card">
      <a
        href={expanded ? imagePath : path}
        className="infographic-image"
        aria-label={expanded ? "Open full-size infographic" : "Share " + graphicTitle(graphic)}
      >
        <img
          src={imagePath}
          width={infographicDimensions.width}
          height={infographicDimensions.height}
          alt={graphicCaption(snapshot, graphic)}
          loading="lazy"
        />
      </a>
      <figcaption className="infographic-caption">
        <div className="infographic-controls">
          <a href={downloadPath} className="research-button primary">
            <ArrowDownToLine size={15} aria-hidden="true" /> Download PNG
          </a>
          <button className="research-button" type="button" onClick={copyLink}>
            <Link2 size={15} aria-hidden="true" /> Copy link
          </button>
          {!expanded && (
            <a className="research-text-link infographic-share-page" href={path}>
              Share page <ArrowUpRight size={14} aria-hidden="true" />
            </a>
          )}
          {expanded && (
            <>
              <a
                className="research-button"
                href={"https://x.com/intent/tweet?url=" + encodeURIComponent(pageUrl)}
              >
                Share on X
              </a>
              <a
                className="research-button"
                href={
                  "https://www.linkedin.com/sharing/share-offsite/?url=" +
                  encodeURIComponent(pageUrl)
                }
              >
                LinkedIn
              </a>
            </>
          )}
        </div>
        <p className="research-caption" role="status">
          {copied}
        </p>
      </figcaption>
    </figure>
  );
}

export function IndexInfographics({ snapshot }: { snapshot: Snapshot }) {
  return (
    <div className="infographic-series">
      {graphicIds
        .filter((graphic) => graphicAvailable(snapshot, graphic))
        .map((graphic) => (
          <InfographicCard key={graphic} snapshot={snapshot} graphic={graphic} />
        ))}
    </div>
  );
}
