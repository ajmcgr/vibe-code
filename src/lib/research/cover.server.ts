import { crc32, deflateSync, inflateSync } from "node:zlib";
import { indexWordmark } from "@/lib/brand";
import { fonts, glyphs } from "./cover-font.server";
import { indexWordmarkMask } from "./index-wordmark-art.server";

const coverWidth = 1200;
const coverHeight = 630;
const palette = [
  [252, 251, 248],
  [25, 25, 23],
  [49, 88, 69],
  [222, 219, 210],
  [221, 207, 161],
  [146, 169, 153],
  [196, 181, 200],
  [154, 171, 197],
] as const;

function chunk(type: string, data: Uint8Array) {
  const buffer = Buffer.alloc(data.length + 12);
  buffer.writeUInt32BE(data.length);
  buffer.write(type, 4, "ascii");
  buffer.set(data, 8);
  buffer.writeUInt32BE(crc32(buffer.subarray(4, -4)), buffer.length - 4);
  return buffer;
}

type Weight = keyof typeof fonts;
const fontMasks = new Map<Weight, Buffer>();
const wordmarkAlpha = inflateSync(Buffer.from(indexWordmarkMask.alpha, "base64"));
const wordmarkInk = parseInt(indexWordmark.color.slice(1, 3), 16);

function maskFor(weight: Weight) {
  let mask = fontMasks.get(weight);
  if (!mask) {
    mask = inflateSync(Buffer.from(fonts[weight].compressedMask, "base64"));
    fontMasks.set(weight, mask);
  }
  return mask;
}

export function renderGraphic(
  draw: (surface: GraphicSurface) => void,
  { width, height } = { width: coverWidth, height: coverHeight },
) {
  const pixels = new Uint8Array((width * 3 + 1) * height);
  const measure = measureGraphicText;

  const rect = (x: number, y: number, w: number, h: number, color: Color) => {
    const left = Math.max(0, x);
    const right = Math.min(width, x + w);
    const top = Math.max(0, y);
    const bottom = Math.min(height, y + h);
    if (left >= right || top >= bottom) return;
    const row = new Uint8Array((right - left) * 3);
    for (let offset = 0; offset < row.length; offset += 3) row.set(color, offset);
    for (let index = top; index < bottom; index++) {
      pixels.set(row, index * (width * 3 + 1) + 1 + left * 3);
    }
  };

  const text = (
    value: string,
    x: number,
    top: number,
    scale: number,
    color: Color,
    weight: Weight = "bold",
  ) => {
    x = Math.round(x);
    top = Math.round(top);
    const mask = maskFor(weight);
    for (const letter of value) {
      const glyph = glyphs.indexOf(letter);
      if (glyph < 0) continue;
      const advance = fonts[weight].widths[glyph] ?? 24;
      const at = (column: number, row: number) =>
        column >= 0 && column < 96 && row >= 0 && row < 112
          ? (mask[(row * glyphs.length + glyph) * 96 + column] ?? 0)
          : 0;
      const sample = (sampleX: number, sampleY: number) => {
        const left = Math.floor(sampleX);
        const topRow = Math.floor(sampleY);
        const horizontal = sampleX - left;
        const vertical = sampleY - topRow;
        const upper = at(left, topRow) * (1 - horizontal) + at(left + 1, topRow) * horizontal;
        const lower =
          at(left, topRow + 1) * (1 - horizontal) + at(left + 1, topRow + 1) * horizontal;
        return (upper * (1 - vertical) + lower * vertical) / 255;
      };
      for (let y = 0; y < Math.ceil(56 * scale); y++) {
        for (let col = 0; col < Math.ceil(Math.min(48, advance + 2) * scale); col++) {
          const sampleX = ((col + 0.5) * 2) / scale - 0.5;
          const sampleY = ((y + 0.5) * 2) / scale - 0.5;
          const subpixel = 0.5 / scale;
          const alpha =
            scale >= 1
              ? sample(sampleX, sampleY)
              : (sample(sampleX - subpixel, sampleY - subpixel) +
                  sample(sampleX + subpixel, sampleY - subpixel) +
                  sample(sampleX - subpixel, sampleY + subpixel) +
                  sample(sampleX + subpixel, sampleY + subpixel)) /
                4;
          if (!alpha || x + col < 0 || x + col >= width || top + y < 0 || top + y >= height)
            continue;
          let offset = (top + y) * (width * 3 + 1) + 1 + (x + col) * 3;
          for (const channel of color) {
            pixels[offset] = Math.round((pixels[offset] ?? 0) * (1 - alpha) + channel * alpha);
            offset++;
          }
        }
      }
      x += Math.round(advance * scale);
    }
  };

  const line: GraphicSurface["line"] = (x1, y1, x2, y2, strokeWidth, color) => {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lengthSquared = dx * dx + dy * dy;
    const radius = strokeWidth / 2;
    for (
      let y = Math.max(0, Math.floor(Math.min(y1, y2) - radius));
      y < Math.min(height, Math.ceil(Math.max(y1, y2) + radius));
      y++
    ) {
      for (
        let x = Math.max(0, Math.floor(Math.min(x1, x2) - radius));
        x < Math.min(width, Math.ceil(Math.max(x1, x2) + radius));
        x++
      ) {
        const u = lengthSquared
          ? Math.min(1, Math.max(0, ((x + 0.5 - x1) * dx + (y + 0.5 - y1) * dy) / lengthSquared))
          : 0;
        const distance = Math.hypot(x + 0.5 - x1 - u * dx, y + 0.5 - y1 - u * dy);
        const alpha = Math.max(0, Math.min(1, radius + 0.5 - distance));
        if (!alpha) continue;
        const offset = y * (width * 3 + 1) + 1 + x * 3;
        for (let i = 0; i < 3; i++) {
          pixels[offset + i] = Math.round(
            (pixels[offset + i] ?? 0) * (1 - alpha) + (color[i] ?? 0) * alpha,
          );
        }
      }
    }
  };
  const wordmark: GraphicSurface["wordmark"] = (x, baseline, size) => {
    const mask = indexWordmarkMask;
    const scale = size / mask.pixelsPerEm;
    const top = baseline - mask.baseline * scale;
    const sample = (column: number, row: number) => {
      const sourceX = Math.floor((column - x) / scale);
      const sourceY = Math.floor((row - top) / scale);
      return sourceX >= 0 && sourceX < mask.width && sourceY >= 0 && sourceY < mask.height
        ? wordmarkAlpha[sourceY * mask.width + sourceX]! / 255
        : 0;
    };
    for (
      let row = Math.max(0, Math.floor(top));
      row < Math.min(height, Math.ceil(top + mask.height * scale));
      row++
    ) {
      for (
        let column = Math.max(0, Math.floor(x));
        column < Math.min(width, Math.ceil(x + mask.width * scale));
        column++
      ) {
        const alpha =
          (sample(column + 0.25, row + 0.25) +
            sample(column + 0.75, row + 0.25) +
            sample(column + 0.25, row + 0.75) +
            sample(column + 0.75, row + 0.75)) /
          4;
        if (!alpha) continue;
        const offset = row * (width * 3 + 1) + 1 + column * 3;
        for (let channel = offset; channel < offset + 3; channel++) {
          pixels[channel] = Math.round(pixels[channel]! * (1 - alpha) + wordmarkInk * alpha);
        }
      }
    }
  };

  draw({ rect, text, measure, line, wordmark });
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header[8] = 8;
  header[9] = 2;
  const png = Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", header),
    chunk("IDAT", deflateSync(pixels)),
    chunk("IEND", new Uint8Array()),
  ]);
  return Uint8Array.from(png);
}

export type Color = readonly [number, number, number];
export function measureGraphicText(value: string, scale: number, weight: Weight = "bold") {
  return Array.from(value).reduce((size, letter) => {
    const index = glyphs.indexOf(letter);
    return index < 0 ? size : size + Math.round((fonts[weight].widths[index] ?? 24) * scale);
  }, 0);
}
export type GraphicSurface = {
  wordmark: (x: number, baseline: number, size: number) => void;
  rect: (x: number, y: number, width: number, height: number, color: Color) => void;
  text: (
    value: string,
    x: number,
    top: number,
    scale: number,
    color: Color,
    weight?: Weight,
  ) => void;
  measure: (value: string, scale: number, weight?: Weight) => number;
  line: (x1: number, y1: number, x2: number, y2: number, width: number, color: Color) => void;
};

export function cover(period?: string) {
  return renderGraphic(({ rect, text, wordmark }) => {
    rect(0, 0, coverWidth, coverHeight, palette[0]);
    for (let i = 0; i < 4; i++) {
      rect(i * 300, 0, 300, 10, palette[4 + i]!);
    }
    rect(72, 486, 1056, 2, palette[3]);
    if (period) {
      wordmark(72, 97, 29);
      text("THE MONTHLY", 72, 151, 1.8, palette[1]);
      text("VIBE CODE REPORT", 72, 242, 1.8, palette[1]);
      text(period.toUpperCase(), 72, 364, 1.12, palette[2]);
    } else {
      wordmark(72, 273, 78);
      text("TRACKING THE RISE OF AI BUILT SOFTWARE", 72, 329, 0.72, palette[2]);
    }
    text("VIBECODEBOOK.ORG/INDEX", 72, 533, 0.59, palette[1]);
  });
}
