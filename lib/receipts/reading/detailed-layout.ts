/** Layout semantics, independent of issuer. Price and discount are amounts including VAT.
 * Percent discounts, net prices and mileage tables are intentionally not this layout. */
export const DETAILED_TEMPLATE = "DETAILED_RECEIPT_V1";
export const OLIS_TEMPLATE = "OLIS_DETAILED_RECEIPT_V1"; // persisted compatibility identifier
export type NumericColumn = "price" | "quantity" | "discount" | "net" | "vat" | "total" | "perLitre" | "unit";
const labels: Array<[NumericColumn, string]> = [
  ["price", "Verð(?:\\s+m/vsk)?"], ["quantity", "Magn"], ["unit","Eining"], ["discount", "Afsl\\.\\s*m/vsk"],
  ["net", "Nettóupph\\.?"], ["vat", "VSK"], ["total", "Samtals"], ["perLitre", "Afsl\\.\\s*pr\\.\\s*ltr\\.\\s*m/vsk"],
];
export function findDetailedHeader(text: string) {
  const start = /Vörunr\.?\s+Vörulýsing\s+/i.exec(text);
  if (!start) return null;
  let offset = start.index + start[0].length;
  const columns: NumericColumn[] = [];
  while (columns.length < 8) {
    const tail = text.slice(offset);
    const match = labels.map(([key, label]) => ({ key, m: new RegExp(`^${label}(?=\\s|$)\\s*`, "i").exec(tail) })).find(x => x.m);
    if (!match || columns.includes(match.key)) break;
    columns.push(match.key); offset += match.m![0].length;
  }
  if (!["price", "quantity", "discount", "net", "vat", "total"].every(key => columns.includes(key as NumericColumn))) return null;
  return { index: start.index, end: offset, columns };
}
export function recognizesDetailedLayout(text: string) {
  return /^\s*Sundurliðuð\s+kvittun\s*$/im.test(text) && findDetailedHeader(text) !== null;
}
