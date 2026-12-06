// Serializable source evidence shared by reception, review and server actions.
export const TABLE_SOURCE_VERSION = "TABLE_SOURCE_V1";
export const TABLE_KINDS = ["COST", "ASSESSMENT", "PAYMENT", "CORRECTION", "REFUND", "INTEREST", "BALANCE", "UNKNOWN"] as const;
export type TableKind = typeof TABLE_KINDS[number];
export const tableKindLabels: Record<TableKind, string> = {
  COST: "Kostnaður", ASSESSMENT: "Álagning", PAYMENT: "Greiðsla", CORRECTION: "Leiðrétting",
  REFUND: "Endurgreiðsla", INTEREST: "Vextir", BALANCE: "Staða / samtala", UNKNOWN: "Óflokkað",
};
export type SourceCell = { address: string; type: string; value: string | number | boolean | null; formatted?: string; formula?: string };
export type SourceRow = { number: number; cells: SourceCell[] };
export type SourceSheet = { name: string; rows: SourceRow[] };
export type TableColumn = "date" | "description" | "amount" | "debit" | "credit" | "kind" | "action" | "category" | "reference";
export type TableMapping = { sheet: number; header: number; columns: Partial<Record<TableColumn, number>>; numberFormat: "IS" | "EN"; documentType: "STATEMENT" | "INVOICE" };
export type TableSource = {
  version: typeof TABLE_SOURCE_VERSION; format: "XLSX" | "CSV"; date1904: boolean; sheets: SourceSheet[];
  mapping: TableMapping; revision: number; confirmedAt?: string; confirmedBy?: number; reuseMapping?: boolean;
  confirmedSheets?: number[];
  confirmedMappings?: Record<string,TableMapping>;
};
export function tableSource(value: unknown): TableSource | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const source = (value as { tableSource?: TableSource }).tableSource;
  return source?.version === TABLE_SOURCE_VERSION && Array.isArray(source.sheets) ? source : null;
}
export function tableHasUnconfirmedSheets(source: TableSource | null) {
  return Boolean(source && source.sheets.some((sheet,i)=>!source.confirmedSheets?.includes(i)&&sheet.rows.some(row=>row.cells.some(cell=>cell.value!==null&&String(cell.value).trim()!==""))));
}
export function isTableFile(name: string | null | undefined) { return /\.(xlsx|csv)$/i.test(name ?? ""); }
// Chromium installations without Icelandic ICU data fall back to English;
// use a deterministic representation so SSR and hydration remain identical.
export function tableAmountText(value: number) {
  const [whole, fraction] = String(value).split(".");
  return whole.replace(/\B(?=(\d{3})+(?!\d))/g, ".") + (fraction === undefined ? "" : `,${fraction}`);
}
export const normalizeHeading = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/ð/g, "d").replace(/þ/g, "th").replace(/æ/g, "ae").replace(/[^a-z0-9]/g, "");
const aliases: Record<TableColumn, string[]> = {
  date: ["dagsetning", "dags", "date", "bokunardagur", "faersludagur"],
  description: ["lysing", "texti", "skyring", "description", "text", "skyringgreidslu", "gjaldlidur"],
  amount: ["upphaed", "upphaedisk", "amount", "fjarhaed"], debit: ["debet", "debit"], credit: ["kredit", "credit"],
  kind: ["tegund", "faerslutegund", "hreyfing", "type", "hreyfingargerd"],
  action: ["adgerd", "adgerdarflokkur", "action"], category: ["flokkur", "hreyfingaflokkur", "category"],
  reference: ["tilvisun", "numer", "reikningsnumer", "reference", "fylgiskjal"],
};
export function detectMapping(sheets: SourceSheet[]): TableMapping {
  let best: TableMapping = { sheet: 0, header: sheets[0]?.rows[0]?.number ?? 1, columns: {}, numberFormat: "IS", documentType: "STATEMENT" };
  let bestScore = -1;
  sheets.forEach((sheet, sheetIndex) => sheet.rows.slice(0, 40).forEach(row => {
    const columns: TableMapping["columns"] = {};
    for (const key of Object.keys(aliases) as TableColumn[]) {
      const matches = row.cells.flatMap((cell, index) => aliases[key].includes(normalizeHeading(String(cell.value ?? ""))) ? [index] : []);
      if (matches.length === 1) columns[key] = matches[0];
    }
    const score = Object.keys(columns).length;
    if (score > bestScore) { bestScore = score; best = { ...best, sheet: sheetIndex, header: row.number, columns }; }
  }));
  const sample=sheets[best.sheet]?.rows.filter(r=>r.number>best.header).slice(0,30)??[];
  let english=0,icelandic=0;
  for(const row of sample)for(const key of ["amount","debit","credit"] as const){const index=best.columns[key];const value=index===undefined?null:row.cells[index]?.value;if(typeof value!=="string")continue;
    if(/^\s*-?(?:\d+|\d{1,3}(?:,\d{3})+)\.\d{1,2}\s*$/.test(value))english++;
    if(/^\s*-?(?:\d+|\d{1,3}(?:\.\d{3})+),\d{1,2}\s*$/.test(value))icelandic++;
  }
  return {...best,numberFormat:english>0&&icelandic===0?"EN":"IS"};
}
export function mappingSignature(source: TableSource, mapping = source.mapping) {
  const header = source.sheets[mapping.sheet]?.rows.find(r => r.number === mapping.header);
  return JSON.stringify(header?.cells.map(c => normalizeHeading(String(c.value ?? ""))) ?? []);
}
export function validateMapping(source: TableSource, mapping: TableMapping) {
  if (!Number.isInteger(mapping.sheet) || mapping.sheet < 0 || mapping.sheet >= source.sheets.length || !Number.isInteger(mapping.header) || mapping.header < 1) throw new Error("Ógilt vinnublað eða fyrirsagnarlína.");
  const sheet = source.sheets[mapping.sheet];
  const header = sheet?.rows.find(r => r.number === mapping.header);
  if (!header || !["IS", "EN"].includes(mapping.numberFormat) || !["STATEMENT", "INVOICE"].includes(mapping.documentType)) throw new Error("Ógild töflutenging.");
  const indexes = Object.entries(mapping.columns);
  if (indexes.some(([key, index]) => !Object.hasOwn(aliases,key) || !Number.isInteger(index) || index! < 0 || index! >= header.cells.length) || new Set(indexes.map(([, i]) => i)).size !== indexes.length) throw new Error("Dálkatengingar þurfa að vera ótvíræðar.");
  if (mapping.columns.description === undefined || (mapping.columns.amount === undefined && mapping.columns.debit === undefined && mapping.columns.credit === undefined)) throw new Error("Tengdu lýsingu og fjárhæð eða debet/kredit.");
  if (mapping.columns.amount !== undefined && (mapping.columns.debit !== undefined || mapping.columns.credit !== undefined)) throw new Error("Veldu fjárhæð eða debet/kredit, ekki hvort tveggja.");
}
export function tableNumber(cell: SourceCell | undefined, format: "IS" | "EN"): number | null {
  if (!cell || cell.formula || cell.type === "e" || cell.value === null || cell.value === "") return null;
  if (typeof cell.value === "number") return Number.isFinite(cell.value) ? cell.value : null;
  let value = String(cell.value).trim().replace(/\s|\u00a0/g, "").replace(/(?:kr\.?|ISK)$/i, "");
  const pattern = format === "IS" ? /^-?(?:\d+|\d{1,3}(?:\.\d{3})+)(?:,\d+)?$/ : /^-?(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d+)?$/;
  if (!pattern.test(value)) return null;
  value = format === "IS" ? value.replace(/\./g, "").replace(",", ".") : value.replace(/,/g, "");
  const result = Number(value);
  return Number.isFinite(result) && Math.abs(result) <= Number.MAX_SAFE_INTEGER ? result : null;
}
function isoDate(y: number, m: number, d: number) {
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d && y >= 1900 && y <= 2200 ? date.toISOString().slice(0, 10) : null;
}
export function tableDate(cell: SourceCell | undefined, date1904: boolean): string | null {
  if (!cell || cell.formula) return null;
  if (typeof cell.value === "number") {
    if (!Number.isFinite(cell.value) || cell.value < 1 || cell.value > 110000 || (!date1904 && Math.floor(cell.value) === 60)) return null;
    const serial = Math.floor(cell.value);
    const date = new Date(Date.UTC(date1904 ? 1904 : 1899, date1904 ? 0 : 11, date1904 ? 1 : 31) + (date1904 ? serial : serial - (serial > 60 ? 1 : 0)) * 86400000);
    return date.toISOString().slice(0, 10);
  }
  const value = String(cell.value ?? "").trim();
  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (iso) return isoDate(+iso[1], +iso[2], +iso[3]);
  const local = /^(\d{1,2})[./](\d{1,2})[./](\d{4})$/.exec(value);
  return local ? isoDate(+local[3], +local[2], +local[1]) : null;
}
export function deriveTableRow(source: TableSource, row: SourceRow) {
  const { columns, numberFormat } = source.mapping;
  const cell = (key: TableColumn) => columns[key] === undefined ? undefined : row.cells[columns[key]!];
  const text = (key: TableColumn) => String(cell(key)?.value ?? "");
  const debit = tableNumber(cell("debit"), numberFormat);
  const credit = tableNumber(cell("credit"), numberFormat);
  const invalidSide = (key: "debit" | "credit", parsed: number | null) => cell(key)?.value != null && cell(key)?.value !== "" && parsed === null;
  const amount = columns.amount !== undefined ? tableNumber(cell("amount"), numberFormat)
    : invalidSide("debit", debit) || invalidSide("credit", credit) || (debit === null && credit === null) ? null : (debit ?? 0) - (credit ?? 0);
    const header=source.sheets[source.mapping.sheet].rows.find(r=>r.number===source.mapping.header);
    const extra=row.cells.flatMap((c,i)=>!c.formula&&/^(framkvaemdaradili|operator|issuer|greidslustefna|cashdirection)$/.test(normalizeHeading(String(header?.cells[i]?.value??"")))?[String(c.value??"")]:[]);
    const labels = ["action","category","kind","description","reference"].map(k=>cell(k as TableColumn)?.formula?"":text(k as TableColumn)).concat(extra).map(normalizeHeading);
  const label = labels.join("");
    const bankIn=labels.some(l=>/innleggibanka|innabanka|innareikning|bankdeposit|creditedtobank/.test(l));
    const bankOut=labels.some(l=>/uttekturbanka|utafbanka|bankwithdrawal|debitedfrombank/.test(l));
    const refund=labels.some(l=>/endurgreidsl|refund/.test(l))||(bankIn&&labels.some(l=>/utborgun|payout/.test(l)));
  const kind: TableKind = labels.some(l=>/^(upphafsstada|lokastada|stada|samtals|samtala|balance|total)/.test(l)) ? "BALANCE"
      : bankIn&&bankOut ? "UNKNOWN"
      : /leidretting|correction|breyting/.test(label) ? "CORRECTION"
      : refund ? "REFUND" : bankIn||bankOut ? "PAYMENT"
    : /endurgreidsla|refund/.test(label) ? "REFUND" : /vextir|interest/.test(label) ? "INTEREST"
    : /greidsl|payment/.test(label) ? "PAYMENT" : /alagning|assessment/.test(label) ? "ASSESSMENT" : /kostnadur|cost/.test(label) ? "COST" : "UNKNOWN";
    const cashDirection: "IN"|"OUT"|"NONE"=bankIn===bankOut?"NONE":bankIn?"IN":"OUT";
    return { date: tableDate(cell("date"), source.date1904), description: text("description"), reference: text("reference"), amount, kind, cashDirection, hasFormula: row.cells.some(c => Boolean(c.formula)) };
}
