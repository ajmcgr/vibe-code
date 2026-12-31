import { useState } from "react";
import { ArrowDownToLine } from "lucide-react";
import { chartFormatFor, chartFormats, type ChartFormat } from "@/lib/research/chart-design";
import { dataPath } from "@/lib/research/infographics";

export function ChartDownloads({
  filters,
}: {
  filters: Pick<Parameters<typeof dataPath>[0], "day" | "period" | "graphic">;
}) {
  const [size, setSize] = useState<ChartFormat>("social");
  return (
    <div className="infographic-controls">
      <label className="flex items-center gap-2 text-sm">
        Size
        <select
          className="rounded-button border border-border bg-background px-3 py-2"
          value={size}
          onChange={(event) => setSize(chartFormatFor(event.target.value) ?? "social")}
        >
          {Object.entries(chartFormats).map(([value, profile]) => (
            <option key={value} value={value}>
              {profile.label}
            </option>
          ))}
        </select>
      </label>
      {(["png", "svg"] as const).map((format) => (
        <a key={format} href={dataPath({ ...filters, format, size })} className="research-button">
          <ArrowDownToLine size={15} aria-hidden="true" /> Download {format.toUpperCase()}
        </a>
      ))}
    </div>
  );
}
