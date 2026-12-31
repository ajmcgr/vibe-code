import { indexWordmark, indexWordmarkStyle } from "@/lib/brand";
import { date } from "@/lib/research/presentation";

export function ChartByline({ dateTime }: { dateTime: string }) {
  return (
    <div className="chart-byline">
      <span className="whitespace-nowrap text-xl leading-none" style={indexWordmarkStyle}>
        {indexWordmark.text}
      </span>
      <time dateTime={dateTime}>{date(dateTime)}</time>
    </div>
  );
}
