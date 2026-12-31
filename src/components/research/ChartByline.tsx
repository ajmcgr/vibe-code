import { vibeCodeWordmark } from "@/lib/brand";
import { date, indexDomain } from "@/lib/research/presentation";

export function ChartByline({ dateTime }: { dateTime: string }) {
  return (
    <div className="chart-byline">
      <div className="flex flex-wrap items-baseline gap-x-3">
        <span className="whitespace-nowrap text-xl leading-none font-bold text-header">
          {vibeCodeWordmark}
        </span>
        <span>{indexDomain}</span>
      </div>
      <time dateTime={dateTime}>{date(dateTime)}</time>
    </div>
  );
}
