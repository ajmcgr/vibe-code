import { useState } from "react";
import { ArrowDownToLine, ArrowUpRight, Link2 } from "lucide-react";
import {
  dataPath,
  catalogGraphicId,
  graphicIds,
  graphicAvailable,
  infographicPath,
  type Graphic,
} from "@/lib/research/infographics";
import { date, site } from "@/lib/research/presentation";
import { CatalogChart, InteractiveGraphic } from "./InteractiveCharts";
import {
  catalogDimensions,
  type CatalogDimension,
  type CatalogInsights,
} from "@/lib/research/catalog-data";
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

type InfographicData =
  | { snapshot: Snapshot; graphic: Graphic }
  | { catalog: CatalogInsights; dimension: CatalogDimension };

export function InfographicCard({
  expanded = false,
  ...chart
}: InfographicData & { expanded?: boolean }) {
  const [copied, setCopied] = useState("");
  const day = "catalog" in chart ? chart.catalog.day : chart.snapshot.day;
  const graphic = "catalog" in chart ? catalogGraphicId(chart.dimension.key) : chart.graphic;
  const path = infographicPath(day, graphic);
  const pageUrl = site + path;
  const downloadPath = dataPath({ day, format: "png", graphic });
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
      {"catalog" in chart ? (
        <CatalogChart
          capture={chart.catalog}
          dimension={chart.dimension}
          id={"infographic-" + graphic}
        />
      ) : (
        <InteractiveGraphic snapshot={chart.snapshot} graphic={chart.graphic} />
      )}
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

export function IndexInfographics({
  snapshot,
  catalog,
}: {
  snapshot: Snapshot | null;
  catalog: CatalogInsights | null;
}) {
  return (
    <div className="infographic-series">
      {catalog &&
        catalogDimensions.map((dimension) => (
          <InfographicCard key={dimension.key} catalog={catalog} dimension={dimension} />
        ))}
      {snapshot &&
        graphicIds
          .filter((graphic) => graphicAvailable(snapshot, graphic))
          .map((graphic) => (
            <InfographicCard key={graphic} snapshot={snapshot} graphic={graphic} />
          ))}
    </div>
  );
}
