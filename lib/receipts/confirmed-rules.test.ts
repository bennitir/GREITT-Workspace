import assert from "node:assert/strict";
import test from "node:test";
import { applyDecisions, canTeachAllCostLines, learnDecisions, readConfirmedVatBasis, type AvailableDecision } from "./confirmed-rules";

const accounts = [
  { number: "4100", type: "OPERATING_EXPENSE", entryRole: "EXPENSE" },
  { number: "4900", type: "FINANCE_EXPENSE", entryRole: "EXPENSE" },
  { number: "2500", type: "VAT_INPUT", entryRole: "SYSTEM" },
  { number: "2000", type: "ACCOUNTS_PAYABLE", entryRole: "PAYMENT" },
];
const lines = [{ description: "Þjónusta A", lineTotal: 1240 }, { description: "Kröfugjald", lineTotal: 248 }];
const entries = [
  { account: "4100", text: "Þjónusta A – áskrift", debit: 1000, credit: 0 },
  { account: "4900", text: "Kröfugjald", debit: 200, credit: 0 },
  { account: "2500", text: "Innskattur", debit: 216, credit: 0 },
  { account: "4100", text: "Ófrádráttarbær VSK 25%", debit: 72, credit: 0 },
  { account: "2000", text: "Viðskiptaskuld", debit: 0, credit: 1488 },
];
const metadata = { analysisSource: "DETERMINISTIC_TEMPLATE", canonicalExtraction: { purchaseLines: lines,
  paymentInfo: { method: "BANK_CLAIM" } }, vatDeduction: { source: "USER_CONFIRMED", percent: 75, fullVatAmount: 288 } };
const summary = "Samtals án VSK 1200 kr., 24% VSK 288 kr. og heild 1488 kr.";
const input = { merchant: "Gerviseljandi", lines, entries, accounts, metadata, summary, total: 1488 };
const decisions = () => learnDecisions(input).map((d, i): AvailableDecision => ({ ...d, id: i + 1,
  updatedAt: "2026-12-04T12:00:00Z", evidenceId: i + 10, sourceDocumentId: 100, sourceReceiptId: 90, userId: 3 }));
const changed = { ...input, total: 2232, lines: [{ ...lines[0], lineTotal: 1860 }, { ...lines[1], lineTotal: 372 }],
  summary: "Samtals án VSK 1800 kr., 24% VSK 432 kr. og heild 2232 kr.", vatRegistered: true, decisions: decisions() };

test("finance costs prevent blanket assignment and retain their own account", () => {
  assert.equal(canTeachAllCostLines(entries, accounts), false);
  const costs = learnDecisions(input).filter(d => d.role === "COST_ACCOUNT");
  assert.deepEqual(costs.map(d => d.value.account), ["4100", "4900"]);
});
test("amount change reuses independent cost, VAT, deduction and settlement decisions", () => {
  const result = applyDecisions(changed)!;
  assert.equal(result.vatStatus, "RULE_APPLIED");
  assert.deepEqual(result.entries.map(e => [e.account, e.debit, e.credit]), [
    ["4100", 1500, 0], ["4900", 300, 0], ["2500", 324, 0], ["4100", 108, 0], ["2000", 0, 2232],
  ]);
  assert.equal(result.used.length, 5);
  assert.equal(result.used.every(d => d.sourceDocumentId === 100 && d.evidenceId != null && d.evidenceId >= 10), true);
});
test("missing or withdrawn deduction cannot be replaced with a default percentage", () => {
  const result = applyDecisions({ ...changed, decisions: decisions().filter(d => d.role !== "VAT_DEDUCTION") })!;
  assert.equal(result.vatStatus, "REQUIRES_REVIEW");
  assert.equal(result.vatDeduction, null);
  assert.equal(result.entries.some(e => e.account === "2500"), false);
});
test("revoked cost decision leaves no complete rule suggestion", () => {
  assert.equal(applyDecisions({ ...changed, decisions: decisions().filter(d => d.id !== 1) }), null);
});
test("ambiguous product mapping is not learned from amount equality", () => {
  const result = learnDecisions({ ...input, entries: entries.map(e => e.account === "4900" ? { ...e, text: "Óljós lína" } : e) });
  assert.equal(result.filter(d => d.role === "COST_ACCOUNT").length, 1);
});
test("a different merchant or product cannot reuse the same deduction", () => {
  assert.equal(applyDecisions({ ...changed, merchant: "Annar gerviseljandi" }), null);
  assert.equal(applyDecisions({ ...changed, lines: [{ ...changed.lines[0], description: "Búnaður" }, changed.lines[1]] }), null);
});
test("a different VAT rate requires review even when accounts match", () => {
  const result = applyDecisions({ ...changed, total: 2220, lines: [{ ...lines[0], lineTotal: 1850 }, { ...lines[1], lineTotal: 370 }],
    summary: "Samtals án VSK 2000 kr., 11% VSK 220 kr. og heild 2220 kr." })!;
  assert.equal(result.vatStatus, "REQUIRES_REVIEW");
});
test("VAT-free company and inactive VAT account never receive automatic input VAT", () => {
  assert.equal(applyDecisions({ ...changed, vatRegistered: false })!.vatStatus, "REQUIRES_REVIEW");
  assert.equal(applyDecisions({ ...changed, accounts: accounts.map(a => ({ ...a, isActive: a.number !== "2500" })) })!.vatStatus, "REQUIRES_REVIEW");
});
test("unconfirmed percentage or inconsistent reviewed VAT amounts do not teach VAT", () => {
  assert.equal(learnDecisions({ ...input, metadata: { ...metadata, vatDeduction: { percent: 75 } } }).some(d => d.role === "VAT_DEDUCTION"), false);
  assert.equal(learnDecisions({ ...input, metadata: { ...metadata, vatDeduction: { ...metadata.vatDeduction, percent: 50 } } }).some(d => d.role === "VAT_DEDUCTION"), false);
});
test("only a validated single-rate source is used, not AI prose", () => {
  assert.equal(readConfirmedVatBasis({ analysisSource: "AI" }, summary, 1488), null);
  assert.equal(readConfirmedVatBasis(metadata, summary + summary, 1488), null);
  assert.equal(readConfirmedVatBasis(metadata, summary, 999), null);
});
test("rounding conserves invoice total", () => {
  const result = applyDecisions({ ...changed, total: 1489, lines: [{ ...lines[0], lineTotal: 1241 }, lines[1]],
    summary: "Samtals án VSK 1200.81 kr., 24% VSK 288.19 kr. og heild 1489 kr." })!;
  assert.ok(Math.abs(result.entries.reduce((s, e) => s + e.debit - e.credit, 0)) < 0.005);
  assert.equal(result.vatStatus, "REQUIRES_REVIEW"); // Fractional source VAT cannot be silently rounded.
  assert.equal(result.vatDeduction, null);
  assert.ok(result.entries.every(e => Number.isInteger(e.debit) && Number.isInteger(e.credit)));
});
test("whole-króna suggestions can teach the same confirmed deduction without altering extraction", () => {
  const source = { ...changed, total: 6889, lines: [{ ...lines[0], lineTotal: 6690 }, { ...lines[1], lineTotal: 199 }],
    summary: "Samtals án VSK 5556 kr., 24% VSK 1333 kr. og heild 6889 kr." };
  const before = structuredClone(source);
  const result = applyDecisions(source)!;
  assert.deepEqual(result.entries.map(e => e.debit), [5396, 160, 1000, 333, 0]);
  assert.deepEqual(source, before);
  const learned = learnDecisions({ ...source, entries: result.entries,
    metadata: { ...metadata, vatDeduction: result.vatDeduction } });
  assert.equal(learned.find(d => d.role === "VAT_DEDUCTION")?.value.percent, 75);
});
test("0% and 100% retain unambiguous VAT adjustment rows", () => {
  for (const percent of [0, 100]) {
    const result = applyDecisions({ ...changed, decisions: decisions().map(d => d.role === "VAT_DEDUCTION"
      ? { ...d, value: { ...d.value, percent } } : d) })!;
    assert.equal(result.vatDeduction?.percent, percent);
    assert.equal(result.entries.find(e => e.account === "2500")!.debit, 432 * percent / 100);
    assert.equal(result.entries.filter(e => e.text.startsWith("Ófrádráttarbær")).length, 1);
  }
});
test("an unknown or inactive cost account prevents blanket learning", () => {
  assert.deepEqual(learnDecisions({ ...input, accounts: accounts.filter(a => a.number !== "4900") }), []);
});
