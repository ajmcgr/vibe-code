import { indexWordmark } from "@/lib/brand";
import { chartFormats, type EditorialChart } from "./chart-design";
import { drawEditorialChart } from "./chart-layout";

export async function downloadDraftChart(chart: EditorialChart) {
  const canvas = document.createElement("canvas");
  const { width, height } = chartFormats.social;
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) return;
  await document.fonts.load(`${indexWordmark.weight} 42px Inter`, indexWordmark.text);
  const font = (size: number, weight = "regular") =>
    (weight === "bold" ? "700" : "400") + " " + size + "px Inter, system-ui, sans-serif";
  drawEditorialChart(
    {
      wordmark(x, baseline, size) {
        context.save();
        context.font = `${indexWordmark.weight} ${size}px Inter, system-ui, sans-serif`;
        context.letterSpacing = `${indexWordmark.tracking * size}px`;
        context.fillStyle = indexWordmark.color;
        context.fillText(indexWordmark.text, x, baseline);
        context.restore();
      },
      text(value, x, y, size, ink, weight) {
        context.font = font(size, weight);
        context.fillStyle = ink;
        context.fillText(value, x, y + size * 0.79);
      },
      measure(value, size, weight) {
        context.font = font(size, weight);
        return context.measureText(value).width;
      },
      rect(x, y, width, height, ink) {
        context.fillStyle = ink;
        context.fillRect(x, y, width, height);
      },
      line(x1, y1, x2, y2, width, ink) {
        context.beginPath();
        context.moveTo(x1, y1);
        context.lineTo(x2, y2);
        context.lineWidth = width;
        context.strokeStyle = ink;
        context.stroke();
      },
    },
    chart,
    "social",
  );
  const link = document.createElement("a");
  link.href = canvas.toDataURL("image/png");
  link.download = "vibe-code-index-growth-preview.png";
  link.click();
}
