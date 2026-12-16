/** Shared scalar and arithmetic primitives. No supplier, document type or tax policy. */
export const icelandicNumberPattern = "-?(?:\\d{1,3}(?:\\.\\d{3})+|\\d+)(?:,\\d{1,4})?";
export function parseIcelandicNumber(raw: string): number | null {
  if (!new RegExp(`^${icelandicNumberPattern}$`).test(raw)) return null;
  const value = Number(raw.replaceAll(".", "").replace(",", "."));
  return Number.isFinite(value) && Number.isSafeInteger(Math.round(value * 10000)) ? value : null;
}
export function printedPrecision(raw: string) {
  return 0.5 * 10 ** -(raw.split(",")[1]?.length ?? 0);
}
export function parseDocumentDate(raw: string | undefined): string | null {
  const iso = raw?.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const local = raw?.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/);
  if (!iso && !local) return null;
  const [y, m, d] = iso ? [+iso[1], +iso[2], +iso[3]] : [+local![3], +local![2], +local![1]];
  const value = new Date(Date.UTC(y, m - 1, d));
  return value.getUTCFullYear() === y && value.getUTCMonth() === m - 1 && value.getUTCDate() === d ? value.toISOString().slice(0, 10) : null;
}
export function formatDocumentDate(raw: unknown) {
  if (typeof raw !== "string") return "—";
  const iso = parseDocumentDate(raw);
  return iso ? `${iso.slice(8, 10)}.${iso.slice(5, 7)}.${iso.slice(0, 4)}` : "—";
}
export function formatReadingDate(value: Date | string | null | undefined) {
  if (!value) return "";
  if (value instanceof Date) return Number.isFinite(value.getTime()) ? formatDocumentDate(value.toISOString().slice(0, 10)) : "—";
  return formatDocumentDate(value.includes("T") ? value.slice(0, 10) : value);
}
export function productTolerance(priceRaw: string, quantityRaw: string, discountRaw: string, totalRaw: string) {
  const price = parseIcelandicNumber(priceRaw)!;
  const quantity = parseIcelandicNumber(quantityRaw)!;
  const quantityPrecision = quantityRaw.includes(",") ? printedPrecision(quantityRaw) : 0;
  return Math.abs(quantity) * printedPrecision(priceRaw) + Math.abs(price) * quantityPrecision
    + printedPrecision(priceRaw) * quantityPrecision + printedPrecision(discountRaw) + printedPrecision(totalRaw);
}
/** Callers define meaning and tolerance; suitable for amounts, counts or distance, not just products. */
export function comparePrintedValue(printed: number, derived: number, tolerance = 0.011) {
  const difference = printed - derived;
  return { printed, derived, difference, tolerance, matches: Number.isFinite(difference) && Math.abs(difference) <= tolerance + 1e-7 };
}

// Keep only a masked reference. A card line is not evidence of reconciliation.
export function readCardPayment(text: string, total: number | null) {
  if (!/\bGreiðslukort\b/i.test(text)) return null;
  const invalid = { method: "UNVERIFIED", verified: false, source: "DOCUMENT_TEXT",
    rawLabel: "Óstaðfestar kortaupplýsingar", network: null, lastFour: null, amount: null } as const;
  if (!total || total <= 0 || (text.match(/\bGreiðslukort\b/gi) ?? []).length !== 1) return invalid;
  const match = text.match(/\bGreiðslukort\s+(VISA|MASTERCARD|MAESTRO|AMEX|AMERICAN\s+EXPRESS)\s+([0-9X* -]*?\d{4})\s+([0-9][0-9. ]*,[0-9]{2})(?!\d)/i);
  if (!match) return invalid;
  const amount = parseIcelandicNumber(match[3].replace(/ /g, ""));
  if (amount !== total) return invalid;
  const network = match[1].replace(/\s+/g, " ").toUpperCase();
  const lastFour = match[2].slice(-4);
  return { method: "CARD", verified: true, amount, network, lastFour,
    rawLabel: "Greiðslukort " + network + " ****" + lastFour, source: "DOCUMENT_TEXT" } as const;
}
