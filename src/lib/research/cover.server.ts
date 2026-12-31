import { crc32, deflateSync, inflateSync } from "node:zlib";
import { compressedMask, glyphs, widths } from "./cover-font.server";

const width = 1200;
const height = 630;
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

export function renderGraphic(draw: (surface: GraphicSurface) => void) {
  const pixels = new Uint8Array((width * 3 + 1) * height);
  const mask = inflateSync(Buffer.from(compressedMask, "base64"));

  const rect = (x: number, y: number, w: number, h: number, color: Color) => {
    for (let row = y; row < y + h; row++) {
      let offset = row * (width * 3 + 1) + 1 + x * 3;
      for (let col = 0; col < w; col++) {
        pixels.set(color, offset);
        offset += 3;
      }
    }
  };

  const text = (value: string, x: number, top: number, scale: number, color: Color) => {
    for (const letter of value.toUpperCase()) {
      const glyph = glyphs.indexOf(letter);
      if (glyph < 0) continue;
      const advance = widths[glyph] ?? 24;
      const at = (column: number, row: number) =>
        column >= 0 && column < 96 && row >= 0 && row < 112
          ? (mask[(row * glyphs.length + glyph) * 96 + column] ?? 0)
          : 0;
      for (let y = 0; y < Math.ceil(56 * scale); y++) {
        for (let col = 0; col < Math.ceil(48 * scale); col++) {
          const sampleX = ((col + 0.5) * 2) / scale - 0.5;
          const sampleY = ((y + 0.5) * 2) / scale - 0.5;
          const left = Math.floor(sampleX);
          const topRow = Math.floor(sampleY);
          const horizontal = sampleX - left;
          const vertical = sampleY - topRow;
          const upper = at(left, topRow) * (1 - horizontal) + at(left + 1, topRow) * horizontal;
          const lower =
            at(left, topRow + 1) * (1 - horizontal) + at(left + 1, topRow + 1) * horizontal;
          const alpha = (upper * (1 - vertical) + lower * vertical) / 255;
          if (!alpha || x + col >= width) continue;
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

  draw({ rect, text });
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

type Color = readonly [number, number, number];
type GraphicSurface = {
  rect: (x: number, y: number, width: number, height: number, color: Color) => void;
  text: (value: string, x: number, top: number, scale: number, color: Color) => void;
};

export function cover(period?: string) {
  return renderGraphic(({ rect, text }) => {
    rect(0, 0, width, height, palette[0]);
    for (let i = 0; i < 4; i++) {
      rect(i * 300, 0, 300, 10, palette[4 + i]!);
    }
    rect(72, 486, 1056, 2, palette[3]);
    text("VIBE CODE RESEARCH", 72, 68, 0.66, palette[2]);
    if (period) {
      text("THE MONTHLY", 72, 151, 1.8, palette[1]);
      text("VIBE CODE REPORT", 72, 242, 1.8, palette[1]);
      text(period, 72, 364, 1.12, palette[2]);
    } else {
      text("THE VIBE CODE INDEX", 72, 191, 1.78, palette[1]);
      text("TRACKING THE RISE OF AI BUILT SOFTWARE", 72, 329, 0.72, palette[2]);
    }
    text("VIBECODEBOOK.ORG/INDEX", 72, 533, 0.59, palette[1]);
  });
}
