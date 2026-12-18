import { parseDocumentDate } from "./core";

export function bookingDateInput(value: string) {
  return parseDocumentDate(value.trim());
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
