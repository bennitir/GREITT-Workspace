import { normalizeIdentityText, normalizeReference } from "./ingestion";

export type DuplicateComparisonDocument = {
  id: number;
  receiptId: number;
  merchantName: string | null;
  merchantKennitala: string | null;
  receiptNumber: string | null;
  date: Date | null;
  totalAmount: number | null;
  documentFingerprint: string | null;
};

// Present-day comparisons only: these must never be described as historical
// detection reasons. Use the ingestion normalizers, without adding a detector.
export function compareDuplicateFields(a: DuplicateComparisonDocument, b: DuplicateComparisonDocument) {
  const fields = [
    { label: "Söluaðili", current: a.merchantName, older: b.merchantName,
      a: normalizeIdentityText(a.merchantName), b: normalizeIdentityText(b.merchantName) },
    { label: "Kennitala söluaðila", current: a.merchantKennitala, older: b.merchantKennitala,
      a: normalizeReference(a.merchantKennitala), b: normalizeReference(b.merchantKennitala) },
    { label: "Reikningsnúmer", current: a.receiptNumber, older: b.receiptNumber,
      a: normalizeReference(a.receiptNumber), b: normalizeReference(b.receiptNumber) },
    { label: "Dagsetning", current: a.date, older: b.date,
      a: a.date?.getTime(), b: b.date?.getTime() },
    { label: "Fjárhæð", current: a.totalAmount, older: b.totalAmount,
      a: a.totalAmount, b: b.totalAmount },
    { label: "Skjalfingrafar", current: a.documentFingerprint, older: b.documentFingerprint,
      a: a.documentFingerprint, b: b.documentFingerprint },
  ];
  return fields.map(({ label, current, older, a, b }) => ({
    label, current, older,
    comparison: a === null || a === undefined || a === "" || b === null || b === undefined || b === ""
      ? "Vantar gögn" : a === b ? "Passar" : "Passar ekki",
  }));
}

export function duplicateDocumentStatus(document: {
  disposition: string | null; disposedAt: Date | null;
  voucherNumber: number | null; approvedAt: Date | null; duplicateMarkedAt: Date | null;
}) {
  if (document.disposition === "DUPLICATE_RESOLVED") return "Áður afgreitt sem tvírit";
  if (document.voucherNumber !== null || document.approvedAt) return "Bókað";
  if (document.disposedAt || document.disposition) return "Afgreitt með öðrum hætti";
  return document.duplicateMarkedAt ? "Óunnið – mögulegt tvírit, óstaðfest" : "Óunnið";
}
