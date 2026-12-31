import { crc32 } from "node:zlib";
import type { CatalogInsights } from "./catalog-data";
import { type Snapshot } from "./model";
import { dataRows, date, number } from "./presentation";

function xml(value: string) {
  return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

function zip(files: Record<string, string>) {
  const parts: Buffer[] = [];
  const directory: Buffer[] = [];
  let offset = 0;
  for (const [path, contents] of Object.entries(files)) {
    const filename = Buffer.from(path);
    const body = Buffer.from(contents);
    const checksum = crc32(body);
    const header = Buffer.alloc(30);
    header.writeUInt32LE(0x04034b50, 0);
    header.writeUInt16LE(20, 4);
    header.writeUInt16LE(33, 12);
    header.writeUInt32LE(checksum, 14);
    header.writeUInt32LE(body.length, 18);
    header.writeUInt32LE(body.length, 22);
    header.writeUInt16LE(filename.length, 26);
    const entry = Buffer.alloc(46);
    entry.writeUInt32LE(0x02014b50, 0);
    entry.writeUInt16LE(20, 4);
    entry.writeUInt16LE(20, 6);
    entry.writeUInt16LE(33, 14);
    entry.writeUInt32LE(checksum, 16);
    entry.writeUInt32LE(body.length, 20);
    entry.writeUInt32LE(body.length, 24);
    entry.writeUInt16LE(filename.length, 28);
    entry.writeUInt32LE(offset, 42);
    directory.push(entry, filename);
    parts.push(header, filename, body);
    offset += header.length + filename.length + body.length;
  }
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(directory.length / 2, 8);
  end.writeUInt16LE(directory.length / 2, 10);
  end.writeUInt32LE(
    directory.reduce((total, entry) => total + entry.length, 0),
    12,
  );
  end.writeUInt32LE(offset, 16);
  return Uint8Array.from(Buffer.concat([...parts, ...directory, end]));
}

export function spreadsheet(snapshot: Snapshot, catalog?: CatalogInsights | null) {
  const spreadsheetNS = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
  const typesNS = "http://schemas.openxmlformats.org/package/2006/content-types";
  const packageNS = "http://schemas.openxmlformats.org/package/2006/relationships";
  const relationshipNS = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
  const rows = dataRows(snapshot, catalog);
  const rowXml = rows
    .map((row, i) => {
      const cells = row
        .map((value, j) => {
          const ref = String.fromCharCode(65 + j) + (i + 1);
          return typeof value === "number"
            ? `<c r="${ref}"><v>${value}</v></c>`
            : `<c r="${ref}" t="inlineStr"><is><t>${xml(value)}</t></is></c>`;
        })
        .join("");
      return `<row r="${i + 1}">${cells}</row>`;
    })
    .join("");
  const sheet = `<?xml version="1.0" encoding="UTF-8"?>
<worksheet xmlns="${spreadsheetNS}">
<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>
<cols><col min="1" max="1" width="35" customWidth="1"/><col min="2" max="4" width="16" customWidth="1"/><col min="5" max="6" width="30" customWidth="1"/><col min="7" max="8" width="60" customWidth="1"/></cols>
<sheetData>${rowXml}</sheetData><autoFilter ref="A1:H${rows.length}"/>
</worksheet>`;
  return zip({
    "[Content_Types].xml": `<Types xmlns="${typesNS}"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>`,
    "_rels/.rels": `<Relationships xmlns="${packageNS}"><Relationship Id="rId1" Type="${relationshipNS}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    "xl/workbook.xml": `<workbook xmlns="${spreadsheetNS}" xmlns:r="${relationshipNS}"><sheets><sheet name="Index data" sheetId="1" r:id="rId1"/></sheets></workbook>`,
    "xl/_rels/workbook.xml.rels": `<Relationships xmlns="${packageNS}"><Relationship Id="rId1" Type="${relationshipNS}/worksheet" Target="worksheets/sheet1.xml"/></Relationships>`,
    "xl/worksheets/sheet1.xml": sheet,
  });
}

const pdfText = (value: string) =>
  value
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[–—]/g, "-")
    .replace(/[^\x20-\x7E]/g, "")
    .replace(/[()\\]/g, "\\$&");

function wrap(text: string, width: number) {
  const lines: string[] = [];
  for (const word of text.split(/\s+/)) {
    const last = lines.at(-1);
    if (last && last.length + 1 + word.length <= width) lines[lines.length - 1] = last + " " + word;
    else if (word) lines.push(word);
  }
  return lines;
}

export function dataPdf(snapshot: Snapshot, catalog?: CatalogInsights | null) {
  const body: string[][] = [];
  let page: string[] = [];
  let y = 0;
  const text = (value: string, x: number, top: number, size: number, bold = false) => {
    page.push(
      `BT /${bold ? "F2" : "F1"} ${size} Tf 1 0 0 1 ${x} ${top} Tm (${pdfText(value)}) Tj ET`,
    );
  };
  const newPage = () => {
    page = ["0.08 0.09 0.12 rg", "0.22 0.38 0.69 RG", "3 w", "44 742 m 568 742 l S"];
    body.push(page);
    text("Vibe Code Index | Aggregate data", 44, 710, 24, true);
    text(date(snapshot.day) + " UTC", 44, 685, 11);
    text("vibecodebook.org/index", 44, 37, 9);
    text("Page " + body.length, 520, 37, 9);
    y = 650;
  };
  newPage();
  for (const [title, value, sample, , source, evidence, definition, limitations] of dataRows(
    snapshot,
    catalog,
    12,
  ).slice(1)) {
    const details = wrap(`${source} | ${evidence} | Sample: ${sample}`, 99);
    const notes = wrap(`${definition} ${limitations}`, 99);
    const rowHeight = 30 + (details.length + notes.length) * 13;
    if (y - rowHeight < 62) newPage();
    text(String(title), 44, y, 12, true);
    text(typeof value === "number" ? number.format(value) : String(value), 502, y, 12, true);
    for (const line of [...details, ...notes]) {
      y -= 13;
      text(line, 44, y, 9);
    }
    y -= 30;
  }
  const pageIds = body.map((_, i) => 5 + i * 2);
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    `<< /Type /Pages /Count ${body.length} /Kids [${pageIds.map((id) => id + " 0 R").join(" ")}] >>`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>",
  ];
  for (const [i, operations] of body.entries()) {
    const id = pageIds[i]!;
    const stream = operations.join("\n") + "\n";
    objects.push(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${id + 1} 0 R >>`,
    );
    objects.push(`<< /Length ${stream.length} >>\nstream\n${stream}endstream`);
  }

  let pdf = "%PDF-1.4\n";
  const offsets = objects.map((object, i) => {
    const offset = pdf.length;
    pdf += `${i + 1} 0 obj\n${object}\nendobj\n`;
    return offset;
  });
  const start = pdf.length;
  pdf += `xref\n0 ${offsets.length + 1}\n0000000000 65535 f \n`;
  pdf += offsets.map((offset) => String(offset).padStart(10, "0") + " 00000 n \n").join("");
  pdf += `trailer\n<< /Size ${offsets.length + 1} /Root 1 0 R >>\nstartxref\n${start}\n%%EOF\n`;
  return new TextEncoder().encode(pdf);
}
