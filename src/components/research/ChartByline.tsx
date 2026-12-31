import { vibeCodeWordmark } from "@/lib/brand";
import { date } from "@/lib/research/presentation";

export function ChartByline({ dateTime }: { dateTime: string }) {
  return (
    <div className="chart-byline">
      <span className="whitespace-nowrap text-xl leading-none font-bold text-header">
        {vibeCodeWordmark}
      </span>
      <time dateTime={dateTime}>{date(dateTime)}</time>
    </div>
  );
}
