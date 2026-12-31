import { indexDomain } from "@/lib/research/presentation";

export function ChartFooter({ source }: { source?: string }) {
  return (
    <div className="chart-footer">
      {source && <span>Source: {source}</span>}
      <span className="ml-auto whitespace-nowrap">{indexDomain}</span>
    </div>
  );
}
