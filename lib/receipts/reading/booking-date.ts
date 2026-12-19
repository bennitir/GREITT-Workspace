import { parseDocumentDate } from "./core";

export function bookingDateInput(value: string) {
  return parseDocumentDate(value.trim());
}

// A bare issue date may belong to the loan. Only offer it as a labelled choice.
export function proposedLoanIssueDate(metadata: unknown) {
  const { canonicalExtraction } = (metadata ?? {}) as {
    canonicalExtraction?: { financialEvidence?: { kind?: unknown; issueDate?: unknown; issues?: unknown } };
  };
  const f = canonicalExtraction?.financialEvidence;
  if (f?.kind !== "LOAN" || typeof f.issueDate !== "string" || !Array.isArray(f.issues) ||
      f.issues.some(issue => /^ósamhljóða reitir: útgáfudagur$/i.test(String(issue)))) return null;
  return bookingDateInput(f.issueDate);
}

// A printed due date is an optional suggestion, never an implicit issue or posting date.
export function proposedDueDate(metadata: unknown) {
  const { canonicalExtraction } = (metadata ?? {}) as {
    canonicalExtraction?: { financialEvidence?: { dueDate?: unknown; issues?: unknown } };
  };
  const evidence = canonicalExtraction?.financialEvidence;
  if (typeof evidence?.dueDate !== "string" ||
      (Array.isArray(evidence.issues) && evidence.issues.some(issue => /ósamhljóða reitir: gjalddagi/i.test(String(issue))))) return null;
  return bookingDateInput(evidence.dueDate);
}
