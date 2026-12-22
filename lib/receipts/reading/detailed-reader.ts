import { readCardPayment, icelandicNumberPattern as numberPattern, parseIcelandicNumber as number, printedPrecision as precision, parseDocumentDate as date, productTolerance, comparePrintedValue } from "./core";
import { readSupplier, isOlisText } from "./suppliers";
import { issuerRegistration } from "./layout";
import { findDetailedHeader, recognizesDetailedLayout, DETAILED_TEMPLATE, OLIS_TEMPLATE, type NumericColumn } from "./detailed-layout";

function parsePage(text: string, pageNumber: number, templateId: string) {
  const normalized = text.replaceAll("\u00a0", " ").replace(/\r/g, "");
  const supplier = readSupplier(normalized);
  const statement = /^\s*(?:Reikningsyfirlit|Viðskiptayfirlit|Yfirlit)\s*$/im.test(normalized);
  const receiptNumber = normalized.match(/^\s*Kvittun\s+nr\.?\s*:?\s*([^\s]+)\s*$/im)?.[1] ?? null;
  const rawDateLine = normalized.match(/^[\t ]*Dags\.?[\t ]*:?[\t ]*([^\n]*)$/im)?.[0]?.trim() ?? null;
  const rawDate = rawDateLine?.match(/^Dags\.?\s*:?\s*(\d{4}-\d{2}-\d{2}|\d{1,2}[./-]\d{1,2}[./-]\d{4})(?:\s+\d{1,2}:\d{2}(?::\d{2})?(?:\s+[fe]\.\s*h\.)?)?\s*$/i)?.[1];
  const transactionDate = date(rawDate);
  const rawTotal = normalized.match(new RegExp(`^\\s*Heildar\\s+greiðsla\\s*:?\\s*(${numberPattern})(?:\\s*(?:kr\\.?|ISK))?\\s*$`, "im"))?.[1];
  const totalAmount = rawTotal === undefined ? null : number(rawTotal);
  let rawTotalsRow: string | null = null;
  const issues: string[] = [];
  const issueDetails: Array<{ code: string; message: string }> = [];
  const report = (code: string, message: string) => { issues.push(code); issueDetails.push({ code, message }); };
  type Totals = { quantity: number | null; discountIncludingVat: number | null; netAmount: number; vatAmount: number; totalAmount: number };
  let printedTotals: Totals | null = null;
  let derivedTotals: Totals | null = null;
  const purchaseLines: Array<{
    description: string; supplierItemCode: string; quantity: number; unit: string | null;
    unitPrice: number; lineTotal: number; confidence: number; stockCandidate: false;
    evidence: { source: "DOCUMENT_TEXT"; raw: string; pageNumber: number; rawCells: Partial<Record<NumericColumn, string>>; netAmount: number;
      vatAmount: number; vatRate: null; discountIncludingVat: number; discountPerLitreIncludingVat: number | null;
      derived: { grossBeforeDiscount: number; multiplicationTolerance: number } };
  }> = [];
  const header = findDetailedHeader(normalized);
  if (!supplier.name) issues.push("LES_ISSUER");
  if (statement) issues.push("LES_STATEMENT");
  else if (!/^\s*Sundurliðuð\s+kvittun\s*$/im.test(normalized) || !header) issues.push("LES_LAYOUT");
  if (!statement) {
    if (!receiptNumber) issues.push("LES_RECEIPT_NUMBER");
    if (!transactionDate) issues.push("LES_DATE");
    if (totalAmount === null) issues.push("LES_PAYMENT_TOTAL");
    if ((normalized.match(/Kvittun\s+nr\.?/gi)?.length ?? 0) > 1) issues.push("LES_MULTIPLE_RECEIPTS");
  }

  if (header && !statement) {
    const after = normalized.slice(header.end);
    const end = /^\s*Samtals\s*:?\s*/im.exec(after);
    if (!end) issues.push("LES_TOTALS_MISSING");
    else {
      const body = after.slice(0, end.index).trim();
      // A row starts with an item code; continuation lines belong to that row.
      const rows = body.split(/\n(?=\s*\d{3,}\s+\S)/).filter(Boolean);
      const columnPattern = header.columns.map(key => key === "unit" ? "\\s+(stk|kg|ltr|l|m|klst)\\.?" : key === "perLitre" ? `(?:\\s+(${numberPattern}))?` : `\\s+(${numberPattern})`).join("");
      const rowPattern = new RegExp(`^\\s*(\\d{3,})\\s+(.+?)${columnPattern}\\s*$`, "s");
      for (const [rowIndex, raw] of rows.entries()) {
        const label = `Vörulína ${rowIndex + 1}`;
        const match = rowPattern.exec(raw);
        if (!match) { report("INCOMPLETE_LINE", `${label}: dálka vantar eða talnasnið er ólæsilegt.`); continue; }
        const [, code, description] = match;
        const cells = Object.fromEntries(header.columns.map((key, i) => [key, match[i + 3]])) as Record<NumericColumn, string>;
        const { price: priceRaw, quantity: quantityRaw, discount: discountRaw, net: netRaw, vat: vatRaw, total: totalRaw, perLitre: perLitreRaw } = cells;
        const values = [priceRaw, quantityRaw, discountRaw, netRaw, vatRaw, totalRaw].map(number);
        if (values.some(v => v === null || !Number.isSafeInteger(Math.round(v * 10000)))) {
          report("INCOMPLETE_LINE", `${label}: tölugildi eru ógild eða utan nákvæmnimarka.`); continue;
        }
        const [price, quantity, discount, net, vat, total] = values as number[];
        const perLitre = perLitreRaw === undefined ? null : number(perLitreRaw);
        // Integer counts are exact; decimal quantities (e.g. fuel) are displayed rounded.
        const quantityPrecision = quantityRaw.includes(",") ? precision(quantityRaw) : 0;
        const tolerance = productTolerance(priceRaw, quantityRaw, discountRaw, totalRaw);
        if ([price, quantity, discount, net, vat, total].some(v => v < 0) || quantity === 0)
          report("LES_AMOUNTS", `${label}: neikvætt gildi eða núllmagn þarfnast yfirferðar.`);
        if (!comparePrintedValue(total, price * quantity - discount, tolerance).matches)
          report("LES_AMOUNTS", `${label}: verð × magn − afsláttur stemmir ekki við prentaða línuheild.`);
        if (!comparePrintedValue(total, net + vat).matches)
          report("LES_AMOUNTS", `${label}: nettó + VSK stemmir ekki við prentaða línuheild.`);
        if (perLitre !== null && (perLitre < 0 || Math.abs(perLitre * quantity - discount) > Math.abs(quantity) * precision(perLitreRaw!) + Math.abs(perLitre) * quantityPrecision + precision(discountRaw) + 1e-7))
          report("LES_AMOUNTS", `${label}: afsláttur á lítra × magn stemmir ekki við prentaðan afslátt.`);
        purchaseLines.push({ description: description.replace(/\s+/g, " ").trim(), supplierItemCode: code,
          quantity, unit: cells.unit ?? null, unitPrice: price, lineTotal: total, confidence: 1, stockCandidate: false,
          evidence: { source: "DOCUMENT_TEXT", raw, pageNumber, rawCells: Object.fromEntries(Object.entries(cells).filter(([, value]) => value !== undefined)), netAmount: net, vatAmount: vat, vatRate: null,
            discountIncludingVat: discount, discountPerLitreIncludingVat: perLitre,
            derived: { grossBeforeDiscount: price * quantity, multiplicationTolerance: tolerance } } });
      }
      const totalsText = after.slice(end.index + end[0].length).split(/\n/)[0].trim();
      rawTotalsRow = totalsText;
      const totals = totalsText.split(/\s+/).map(number);
      // Two explicit layouts: net/VAT/gross, or quantity/discount/net/VAT/gross.
      // Never infer missing columns from other amounts.
      if (![3, 5].includes(totals.length) || totals.some(v => v === null || !Number.isSafeInteger(Math.round(v * 10000)))) issues.push("LES_TOTALS_LAYOUT");
      else {
        const offset = totals.length === 5 ? 2 : 0;
        printedTotals = { quantity: offset ? totals[0] : null, discountIncludingVat: offset ? totals[1] : null,
          netAmount: totals[offset]!, vatAmount: totals[offset + 1]!, totalAmount: totals[offset + 2]! };
        derivedTotals = purchaseLines.reduce((a, line) => ({ quantity: a.quantity! + line.quantity,
          discountIncludingVat: a.discountIncludingVat! + line.evidence.discountIncludingVat,
          netAmount: a.netAmount + line.evidence.netAmount, vatAmount: a.vatAmount + line.evidence.vatAmount,
          totalAmount: a.totalAmount + line.lineTotal }),
        { quantity: 0, discountIncludingVat: 0, netAmount: 0, vatAmount: 0, totalAmount: 0 });
        const labels: Record<keyof Totals, string> = { quantity: "Magn", discountIncludingVat: "Afsláttur", netAmount: "Nettó", vatAmount: "VSK", totalAmount: "Samtals" };
        for (const key of Object.keys(labels) as Array<keyof Totals>) {
          const printed = printedTotals[key];
          if (printed !== null && !comparePrintedValue(printed, derivedTotals[key]!, key === "quantity" ? 0 : 0.011).matches)
            report("LES_AMOUNTS", `Samtölulína — ${labels[key]}: prentað gildi stemmir ekki við summu vörulína.`);
        }
        if (!comparePrintedValue(printedTotals.totalAmount, printedTotals.netAmount + printedTotals.vatAmount).matches)
          report("LES_AMOUNTS", "Samtölulína: nettó + VSK stemmir ekki við prentaða heild.");
        if (totalAmount !== null && !comparePrintedValue(totalAmount, printedTotals.totalAmount).matches)
          report("LES_AMOUNTS", "Heildar greiðsla stemmir ekki við prentaða heild samtölulínu.");
      }
      if (!purchaseLines.length) issues.push("LES_LINES_MISSING");
    }
  }
  const valid = issues.length === 0;
  const summary = statement
    ? "Yfirlit: stuðningsskjal. Ekki leggja við kostnað undirliggjandi reikninga."
    : valid ? "Staðbundinn lestur; línur, VSK-fjárhæðir og samtölur stemma. Bókari ákveður bókhaldslega meðferð."
      : "Ófullnægjandi eða ósamræmdur staðbundinn lestur. Bókari þarf að yfirfara frumskjal; engin AI-köll.";
  return {
    merchantName: supplier.name, merchantKennitala: supplier.name&&!supplier.ambiguous
      ?issuerRegistration(null,normalized,[],supplier.name):null,
    date: transactionDate, receiptNumber, totalAmount: statement ? null : totalAmount,
    summary, documentType: statement ? "STATEMENT" : header ? "ACCOUNTING_DOCUMENT" : "UNKNOWN",
    documentRole: statement ? "SUPPORTING" : valid ? "BOOKABLE" : "REVIEW",
    classificationConfidence: valid || statement ? 1 : 0.5,
    environmentReviewRequired: false, environmentReviewReason: null,
    loanInfo: null, insuranceInfo: null, insurancePolicies: [], paymentSchedule: null, paymentInfo: statement ? null : readCardPayment(normalized, totalAmount),
    purchaseLines, bookingEntries: [], pageNumber,
    localReadingEvidence: { parser: templateId, schemaVersion: 1, supplier, transactionDate, source: { kind: "DOCUMENT_TEXT", pageNumber },
      columns: header?.columns ?? [], semantics: { priceIncludesVat: true, discountKind: "AMOUNT_INCLUDING_VAT", totalsColumns: !printedTotals ? [] : printedTotals.quantity === null ? ["net", "vat", "total"] : ["quantity", "discount", "net", "vat", "total"] }, validation: valid ? "RECONCILED" : "REVIEW",
      issues: [...new Set(issues)].map(code => templateId === OLIS_TEMPLATE ? code.replace(/^LES_/, "OLIS_") : code),
      issueDetails: issueDetails.map(detail => ({ ...detail, code: templateId === OLIS_TEMPLATE ? detail.code.replace(/^LES_/, "OLIS_") : detail.code })), rawDate: rawDate ?? null, rawDateLine, rawTotal: rawTotal ?? null, rawTotalsRow,
      printedTotals, derived: { lineSums: derivedTotals },
      vatRatesInferred: false, realDocumentValidation: false },
  };
}

export function recognizesStructuredReceipt(text: string) {
  return isOlisText(text) || recognizesDetailedLayout(text);
}
/** Recognized structured documents retain partial results for review, never paid fallback. */
export function tryParseStructuredReceipt(input: { pages: string[]; onReview?: (reason: string) => void; legacyOlis?: boolean }) {
  const hasOlis = input.pages.some(isOlisText);
  if (input.legacyOlis && !hasOlis) return null;
  if (!hasOlis && !input.pages.some(recognizesDetailedLayout)) return null;
  const templateId = input.pages.every(isOlisText) ? OLIS_TEMPLATE : DETAILED_TEMPLATE;
  const documents = input.pages.map((text, i) => parsePage(text, i + 1, templateId));
  const counts = new Map<string, number>();
  const identity = (document: typeof documents[number]) => JSON.stringify([document.merchantName, document.receiptNumber]);
  for (const document of documents) {
    if (document.receiptNumber) counts.set(identity(document), (counts.get(identity(document)) ?? 0) + 1);
  }
  for (const document of documents) {
    if (document.receiptNumber && counts.get(identity(document))! > 1) {
      document.documentRole = "REVIEW";
      document.localReadingEvidence.validation = "REVIEW";
      document.localReadingEvidence.issues.push(templateId === OLIS_TEMPLATE ? "OLIS_DUPLICATE" : "LES_DUPLICATE");
      document.summary = "Endurtekið kvittunarnúmer í sama skjali. Bókari þarf að yfirfara tvítekningu eða framhaldssíður.";
    }
  }
  const reason = documents.flatMap(d => d.localReadingEvidence.issues)[0];
  if (reason) input.onReview?.(reason);
  const first = documents[0];
  return { analysisSource: "DETERMINISTIC_TEMPLATE" as const, templateId,
    result: { documentCount: documents.length, documents, merchantName: documents.length === 1 ? first.merchantName : null,
      date: documents.length === 1 ? first.date : null,
      receiptNumber: documents.length === 1 ? first.receiptNumber : null,
      totalAmount: documents.length === 1 ? first.totalAmount : null,
      confidence: reason ? 0.5 : 1, summary: documents.map(d => d.summary).join(" "),
      suggestedDebitAccount: null, suggestedCreditAccount: null, suggestedBookingText: null, bookingEntries: [] } };
}
