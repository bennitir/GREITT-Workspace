import assert from "node:assert/strict";
import test from "node:test";
import { lineVatOptions, splitInputVat } from "./line-input-vat";
import { assertFinalBookkeepingPosting } from "../core/bookkeeping-final-posting";

test("BÓKÞ-04 splits only the chosen printed VAT, reloads and reverses it", () => {
  const gross = [200, 300, 400, 500, 37, 2691];
  const rows = gross.map((debit,i) => ({id:i+1, text:"Vara "+i, debit, credit:0, account:i===5?"B":"A"}));
  rows.push({id:7, text:"Mótliður", account:"C", debit:0, credit:4128});
  const purchaseLines = gross.map((lineTotal,i) => {
    const vatAmount = i === 5 ? 520.84 : Math.round(lineTotal*11/111*100)/100;
    return { description:rows[i].text, lineTotal, evidence:{
      netAmount:Math.round((lineTotal-vatAmount)*100)/100, vatAmount, vatRate:null } };
  });
  const meta = {canonicalExtraction:{purchaseLines}};
  const before = JSON.stringify(meta);
  const inputs = [{number:"V",vatRate:24,vatCode:"INPUT_24"},{number:"L",vatRate:11,vatCode:"INPUT_11"}];
  const options = lineVatOptions(meta,rows,inputs);
  assert.equal(options.length,6);
  const selected = {id:6,index:5,account:"V"};
  const {costs,tax} = splitInputVat(rows,options,[selected]);
  assert.deepEqual(costs.slice(0,5),rows.slice(0,5));
  assert.equal(costs[5].debit,2170.16);
  assert.deepEqual(costs[6],rows[6]);
  assert.deepEqual(tax.map(e=>[e.account,e.debit]),[["V",520.84]]);
  assertFinalBookkeepingPosting([...costs,...tax], ["A","B","C","V"].map(number=>({number,isActive:true})),new Date());
  const saved = {...meta,lineInputVat:[{...selected,vatId:8}]};
  const loaded = lineVatOptions(saved,[...costs,{...tax[0],id:8}],inputs);
  assert.equal(loaded.find(o=>o.id===6)?.selected,"V");
  assert.deepEqual(splitInputVat(rows,loaded,[]),{costs:rows,tax:[]});
  assert.throws(()=>splitInputVat(rows,options,[selected,selected]));
  assert.throws(()=>splitInputVat(rows,options,[{...selected,account:"L"}]));
  assert.throws(()=>splitInputVat(rows,options,[{...selected,index:0}]));
  assert.equal(lineVatOptions({...meta,vatDeduction:{percent:50}},rows,inputs).length,0);
  assert.equal(JSON.stringify(meta),before);
});
import { applyDecisions, canTeachAllCostLines, learnDecisions, readConfirmedVatBasis, productDraftRows, bookingReviewProblem, type AvailableDecision } from "./confirmed-rules";

test("BÓKÞ-03 keeps unmatched purchases, amounts and a single offset until reviewed", () => {
  const lines = [200, 300, 2691, 400, 500, 37, 0].map((lineTotal, lineIndex) =>
    ({ lineIndex, lineTotal, description: "Vara " + lineIndex, evidence: { vatAmount: lineIndex } }));
  const hints = lines.filter(l => l.lineIndex !== 2 && l.lineTotal).map(l => ({lineIndex:l.lineIndex,account:"4100"}));
  const before = JSON.stringify(lines);
  const entries = productDraftRows(lines, hints, 4128, []);
  assert.equal(entries.length, 7);
  assert.deepEqual(entries.slice(0,6).map(e=>e.debit),[200,300,2691,400,500,37]);
  assert.deepEqual(entries[2], {account:"",text:"Vara 2",debit:2691,credit:0});
  assert.equal(entries[6].account,"");
  assert.equal(entries[6].credit,4128);
  assert.equal(JSON.stringify(lines),before);
  assert.ok(bookingReviewProblem(entries,4128));
  const credit={account:"2000",text:"Skuld",debit:0,credit:4128};
  const complete=productDraftRows(lines,[...hints,{lineIndex:2,account:"4900"}],4128,[credit]);
  assert.equal(complete.length,7);
  assert.deepEqual(complete.at(-1),credit);
  assert.equal(bookingReviewProblem(complete,4128),null);
  assert.ok(bookingReviewProblem(complete.slice(1),4128));
  assert.ok(bookingReviewProblem(complete,5000));
  assert.equal(productDraftRows(lines,[],4128,[]).filter(e=>!e.account).length,7);
  const partial = applyDecisions({ ...changed, allowPartialDraft: true,
    decisions: decisions().filter(d => d.value.account !== "4900") });
  assert.deepEqual(partial?.entries.map(e => e.account), ["4100", "", "2000"]);
  assert.equal(partial?.vatStatus, "REQUIRES_REVIEW");
  assert.equal(partial?.vatDeduction, null);
});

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
