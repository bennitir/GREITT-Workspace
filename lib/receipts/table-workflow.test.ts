import assert from "node:assert/strict";
import test from "node:test";
import { tableStatementDeferralIds } from "./table-workflow";

const statementMetadata = { tableRow: { version: "TABLE_ROW_V1", mapping: { documentType: "STATEMENT" } } };
const invoiceMetadata = { tableRow: { version: "TABLE_ROW_V1", mapping: { documentType: "INVOICE" } } };
const document = (id: number, overrides: Record<string, unknown> = {}) => ({
  id,
  extractionMetadata: statementMetadata,
  approvedAt: null,
  voucherNumber: null,
  disposedAt: null,
  disposition: null,
  needsAttentionAt: null,
  ...overrides,
});

test("deferral includes unprocessed, drafted, and reviewed table rows without changing their saved work", () => {
  const documents = [
    document(1),
    document(2, { bookingEntries: [{ id: 21 }] }),
    document(3, { reviewedAt: new Date("2026-12-01T00:00:00Z") }),
  ];

  assert.deepEqual(tableStatementDeferralIds(documents), [1, 2, 3]);
});

test("deferral excludes already deferred, booked, finalized, and invoice rows", () => {
  const deferredAt = new Date("2026-12-01T00:00:00Z");
  const documents = [
    document(1),
    document(2, { needsAttentionAt: deferredAt }),
    document(3, { approvedAt: deferredAt }),
    document(4, { voucherNumber: 404 }),
    document(5, { disposedAt: deferredAt }),
    document(6, { disposition: "OUTSIDE_BUSINESS" }),
    document(7, { extractionMetadata: null }),
    document(8, { extractionMetadata: invoiceMetadata }),
  ];

  assert.deepEqual(tableStatementDeferralIds(documents), [1]);
});
