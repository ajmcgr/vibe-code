import { renderGraphic } from "./cover.server";
import { categoryGraphicRows, graphicTitle, overviewMetrics, type Graphic } from "./infographics";
import { definitions, type Snapshot } from "./model";
import { date, number } from "./presentation";

const white = [255, 255, 255] as const;
const ink = [23, 23, 26] as const;
const blue = [53, 94, 175] as const;
const muted = [80, 86, 100] as const;
const line = [222, 226, 234] as const;
const tint = [241, 246, 255] as const;
const accents = [
  [191, 235, 245],
  [185, 240, 216],
  [236, 229, 242],
  [248, 211, 228],
] as const;

export function infographic(snapshot: Snapshot, graphic: Graphic) {
  return renderGraphic(({ rect, text }) => {
    rect(0, 0, 1200, 630, white);
    accents.forEach((color, i) => rect(i * 300, 0, 300, 9, color));
    text("Vibe Code Index", 62, 37, 0.69, blue);
    text(date(snapshot.day) + " UTC", 820, 39, 0.55, muted);
    rect(62, 92, 1076, 2, line);

    if (graphic === "categories") {
      text("Product categories", 62, 108, 1.12, ink);
      const rows = categoryGraphicRows(snapshot);
      const max = Math.max(1, ...rows.map(({ count }) => count));
      rows.forEach(({ label, count }, i) => {
        const y = 196 + i * 57;
        text(label, 62, y, 0.62, ink);
        rect(424, y + 8, 550, 21, tint);
        rect(424, y + 8, Math.round((550 * count) / max), 21, blue);
        text(number.format(count), 1004, y - 1, 0.72, ink);
      });
      text("Product counts can overlap across categories.", 62, 493, 0.48, muted);
    } else if (graphic === "overview") {
      const total = snapshot.metrics.indexed.value ?? 0;
      rect(62, 116, 554, 393, tint);
      text("The ecosystem at a glance", 90, 148, 0.59, blue);
      text(number.format(total), 87, 205, 2.7, ink);
      text("Indexed products", 90, 372, 0.98, ink);
      text("Matched across public directories", 90, 447, 0.51, muted);
      overviewMetrics.forEach((metric, index) => {
        const y = 130 + index * 121;
        const value = snapshot.metrics[metric].value;
        if (value === null) return;
        text(number.format(value), 668, y, 1.18, ink);
        text(definitions[metric].title, 670, y + 65, 0.61, muted);
        if (index < overviewMetrics.length - 1) rect(670, y + 107, 468, 2, line);
      });
    } else {
      const metric = definitions[graphic];
      text(graphicTitle(graphic), 62, 112, 1.13, ink);
      text(number.format(snapshot.metrics[graphic].value ?? 0), 61, 180, 2.7, blue);
      text(
        metric.evidence + " / Sample: " + number.format(snapshot.metrics[graphic].sample),
        64,
        366,
        0.69,
        ink,
      );
      text(metric.method, 64, 425, 0.48, muted);
    }

    const source =
      graphic === "overview" || graphic === "categories"
        ? "Launch + Rocket, including Vibe Coded It through Launch"
        : definitions[graphic].source;
    rect(62, 539, 1076, 2, line);
    text("Source: " + source, 62, 561, 0.43, muted);
    text("vibecodebook.org/index", 810, 560, 0.54, ink);
  });
}
