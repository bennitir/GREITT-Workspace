import assert from "node:assert/strict";
import test from "node:test";
import { compareDuplicateFields, duplicateDocumentStatus, type DuplicateComparisonDocument } from "./duplicate-comparison";

const original: DuplicateComparisonDocument = {
  id: 1, receiptId: 10, merchantName: "Verslun Þórs", merchantKennitala: "123456-7890",
  receiptNumber: "AB-123", date: new Date("2026-12-04T00:00:00Z"),
  totalAmount: 0, documentFingerprint: "fingerprint-a",
};

test("current facts use existing ingestion normalization, including zero amounts", () => {
  const rows = compareDuplicateFields(original, { ...original, id: 2, receiptId: 20,
    merchantName: "verslun thors", merchantKennitala: "1234567890", receiptNumber: "ab123" });
  assert.ok(rows.every(row => row.comparison === "Passar"));
});

test("different values and absent values are distinguished, never inferred", () => {
  const rows = compareDuplicateFields(original, { ...original,
    merchantName: null, receiptNumber: "AB-124", date: null, totalAmount: 100,
    documentFingerprint: null });
  assert.deepEqual(rows.map(row => row.comparison), [
    "Vantar gögn", "Passar", "Passar ekki", "Vantar gögn", "Passar ekki", "Vantar gögn",
  ]);
  assert.equal(compareDuplicateFields({ ...original, receiptNumber: null },
    { ...original, receiptNumber: null })[2].comparison, "Vantar gögn");
});

test("unconfirmed warning does not claim a duplicate was resolved", () => {
  const state = { disposition: null, disposedAt: null, voucherNumber: null,
    approvedAt: null, duplicateMarkedAt: null };
  assert.equal(duplicateDocumentStatus(state), "Óunnið");
  assert.equal(duplicateDocumentStatus({ ...state, duplicateMarkedAt: new Date() }), "Óunnið – mögulegt tvírit, óstaðfest");
  assert.equal(duplicateDocumentStatus({ ...state, voucherNumber: 7 }), "Bókað");
  assert.equal(duplicateDocumentStatus({ ...state, disposition: "DUPLICATE_RESOLVED" }), "Áður afgreitt sem tvírit");
  assert.equal(duplicateDocumentStatus({ ...state, disposition: "SUPPORTING" }), "Afgreitt með öðrum hætti");
});
