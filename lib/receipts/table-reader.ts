import { inflateRawSync } from "node:zlib";
import * as XLSX from "xlsx";
import { detectMapping, TABLE_SOURCE_VERSION, type SourceCell, type SourceSheet, type TableSource } from "./table-source";

const MAX_EXPANDED = 20 * 1024 * 1024;
const MAX_ROWS = 10000;
const MAX_COLS = 100;
const MAX_CELLS = 100000;
const fail = () => { throw new Error("Taflan er skemmd, óstudd eða fer yfir öryggismörk."); };
const crcTable = Array.from({length:256},(_,n)=>{let c=n;for(let k=0;k<8;k++)c=(c&1)?0xedb88320^(c>>>1):c>>>1;return c>>>0;});
function crc32(bytes:Uint8Array) { let crc=0xffffffff;for(const byte of bytes)crc=crcTable[(crc^byte)&255]^(crc>>>8);return (crc^0xffffffff)>>>0; }

// Validate ZIP structure and actual decompression BEFORE handing bytes to SheetJS.
// Only ordinary non-encrypted OOXML workbooks are accepted; no ZIP64, macros,
// embedded objects, DTDs or external relationships. Nothing is extracted to disk.
export function validateXlsx(bytes: Uint8Array) {
  const b = Buffer.from(bytes);
  let end = -1;
  for (let i = b.length - 22; i >= Math.max(0, b.length - 65557); i--) {
    if (b.readUInt32LE(i) === 0x06054b50 && i + 22 + b.readUInt16LE(i + 20) === b.length) { end = i; break; }
  }
  if (end < 0 || b.readUInt16LE(end + 4) || b.readUInt16LE(end + 6)) return fail();
  const count = b.readUInt16LE(end + 10), size = b.readUInt32LE(end + 12), start = b.readUInt32LE(end + 16);
  if (!count || count > 512 || count !== b.readUInt16LE(end + 8) || start + size !== end) return fail();
  const names = new Set<string>();
  let offset = start, total = 0;
  const ranges: [number, number][] = [];
  for (let i = 0; i < count; i++) {
    if (offset + 46 > end || b.readUInt32LE(offset) !== 0x02014b50) return fail();
    const flags = b.readUInt16LE(offset + 8), method = b.readUInt16LE(offset + 10);
    const compressed = b.readUInt32LE(offset + 20), expanded = b.readUInt32LE(offset + 24);
    const nameLength = b.readUInt16LE(offset + 28), extra = b.readUInt16LE(offset + 30), comment = b.readUInt16LE(offset + 32);
    const local = b.readUInt32LE(offset + 42);
    if (offset + 46 + nameLength + extra + comment > end) return fail();
    const name = b.subarray(offset + 46, offset + 46 + nameLength).toString("utf8");
    if ((flags & ~0x080e) || b.readUInt16LE(offset + 34) !== 0 || ![0, 8].includes(method) || !name || name.includes("\\") || name.startsWith("/") || name.split("/").some(p => p === "..") || names.has(name) || /(?:vba|externalLinks|embeddings|activeX|\.bin$)/i.test(name)) return fail();
    names.add(name);
    total += expanded;
    if (total > MAX_EXPANDED || local + 30 > start || b.readUInt32LE(local) !== 0x04034b50 || b.readUInt16LE(local + 6) !== flags || b.readUInt16LE(local + 8) !== method) return fail();
    const localNameLength = b.readUInt16LE(local + 26);
    const dataStart = local + 30 + localNameLength + b.readUInt16LE(local + 28);
    if (dataStart + compressed > start || b.subarray(local + 30, local + 30 + localNameLength).toString("utf8") !== name || ranges.some(([a,z]) => local < z && dataStart + compressed > a)) return fail();
    if (!(flags & 8) && (b.readUInt32LE(local + 18) !== compressed || b.readUInt32LE(local + 22) !== expanded || b.readUInt32LE(local + 14) !== b.readUInt32LE(offset + 16))) return fail();
    let dataEnd=dataStart+compressed;
    if(flags&8) {
      if(dataEnd+12>start)return fail();
      if(b.readUInt32LE(dataEnd)===0x08074b50)dataEnd+=4;
      if(dataEnd+12>start || b.readUInt32LE(dataEnd)!==b.readUInt32LE(offset+16) || b.readUInt32LE(dataEnd+4)!==compressed || b.readUInt32LE(dataEnd+8)!==expanded)return fail();
      dataEnd+=12;
    }
    ranges.push([local, dataEnd]);
    const payload = b.subarray(dataStart, dataStart + compressed);
    const content = method === 8 ? inflateRawSync(payload, { maxOutputLength: Math.min(expanded + 1, MAX_EXPANDED) }) : payload;
    if (content.length !== expanded || crc32(content) !== b.readUInt32LE(offset + 16)) return fail();
    if (/\.(xml|rels)$/i.test(name)) {
      const xml = content.toString("utf8");
      if (/<!DOCTYPE|<!ENTITY|TargetMode\s*=\s*["']External|<Override\b[^>]*macroEnabled/i.test(xml)) return fail();
      if (name === "[Content_Types].xml" && !xml.includes("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml")) return fail();
    }
    offset += 46 + nameLength + extra + comment;
  }
  if (offset !== end || !names.has("[Content_Types].xml") || !names.has("xl/workbook.xml") || !names.has("_rels/.rels") || ![...names].some(n => /^xl\/worksheets\/[^/]+\.xml$/.test(n))) return fail();
}

function csvRows(text: string, separator: string): string[][] {
  const rows: string[][] = []; let row: string[] = [], value = "", quoted = false, closed = false, cellCount=0;
  const field = () => { row.push(value); value = ""; closed = false; if (row.length > MAX_COLS || ++cellCount > MAX_CELLS) fail(); };
  const line = () => { field(); rows.push(row); row = []; if (rows.length > MAX_ROWS || rows.length * Math.max(1, rows[0].length) > MAX_CELLS) fail(); };
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) { if (c === '"') { if (text[i + 1] === '"') { value += '"'; i++; } else { quoted = false; closed = true; } } else value += c; }
    else if (c === separator) field();
    else if (c === "\n" || c === "\r") { if (c === "\r" && text[i + 1] === "\n") i++; line(); }
    else if (closed) { if (c !== " " && c !== "\t") fail(); }
    else if (c === '"') { if (value) fail(); quoted = true; }
    else value += c;
    if (value.length > 32767) fail();
  }
  if (quoted) fail();
  if (value || row.length || closed) line();
  return rows;
}
export function readTableSource(name: string, bytes: Uint8Array): TableSource {
  if (!bytes.length || bytes.length > 3 * 1024 * 1024) return fail();
  let sheets: SourceSheet[], date1904 = false;
  const format = /\.xlsx$/i.test(name) ? "XLSX" : /\.csv$/i.test(name) ? "CSV" : fail();
  if (format === "XLSX") {
    validateXlsx(bytes);
    // Reuses the same SheetJS reader as bank/card imports. Raw values, display
    // formats and formula text remain separate; formulas are never evaluated.
    const book = XLSX.read(Buffer.from(bytes), { type: "buffer", cellDates: false, cellFormula: true, cellText: true, cellNF: true });
    if (!book.SheetNames.length || book.SheetNames.length > 20) return fail();
    date1904 = Boolean(book.Workbook?.WBProps?.date1904);
    let cells = 0;
    sheets = book.SheetNames.map(name => {
      const sheet = book.Sheets[name];
      const range = XLSX.utils.decode_range(sheet["!ref"] ?? "A1");
      if (range.e.r >= MAX_ROWS || range.e.c >= MAX_COLS) return fail();
      cells += (range.e.r + 1) * (range.e.c + 1);
      if (cells > MAX_CELLS) return fail();
      const rows = Array.from({ length: range.e.r + 1 }, (_, r) => ({ number: r + 1, cells: Array.from({ length: range.e.c + 1 }, (_, c): SourceCell => {
        const address = XLSX.utils.encode_cell({ r, c }), cell = sheet[address];
        if (!cell) return { address, type: "z", value: null };
        if (typeof cell.v === "string" && cell.v.length > 32767) return fail();
        if (typeof cell.v === "number" && !Number.isFinite(cell.v)) return fail();
        return { address, type: cell.t, value: cell.v ?? null, ...(cell.w != null ? { formatted: cell.w } : {}), ...(cell.f != null ? { formula: cell.f } : {}) };
      }) }));
      return { name, rows };
    });
  } else {
    let text: string;
    try { text = new TextDecoder("utf-8", { fatal: true }).decode(bytes).replace(/^\uFEFF/, ""); } catch { throw new Error("CSV þarf að vera UTF-8. Vistaðu afrit með þeirri textakóðun."); }
    if (/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(text) || /^\s*(?:<|%PDF|PK\x03)/.test(text)) return fail();
    const candidates = [";", ",", "\t"].flatMap(separator => {
      try { const rows = csvRows(text, separator); const widths = rows.slice(0, 40).map(r => r.length); const width = Math.max(...widths); return width > 1 ? [{ rows, score: widths.filter(w => w === width).length * width }] : []; } catch { return []; }
    }).sort((a,b) => b.score - a.score);
    if (!candidates.length) return fail();
    const rows = candidates[0].rows;
    sheets = [{ name: "CSV", rows: rows.map((row, r) => ({ number: r + 1, cells: row.map((value, c) => ({ address: XLSX.utils.encode_cell({r,c}), type: "s", value })) })) }];
  }
  return { version: TABLE_SOURCE_VERSION, format, date1904, sheets, mapping: detectMapping(sheets), revision: 0 };
}
