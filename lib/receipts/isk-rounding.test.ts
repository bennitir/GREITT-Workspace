import assert from "node:assert/strict";
import test from "node:test";
import { allocateWholeKronur, roundDraftKronur, splitWholeVat } from "./isk-rounding";

test("net allocation preserves integer total with deterministic remainder assignment", () => {
  assert.deepEqual(allocateWholeKronur(5556, [6690, 199]), [5396, 160]);
  assert.deepEqual(allocateWholeKronur(2, [1, 1, 1]), [1, 1, 0]);
  assert.deepEqual(allocateWholeKronur(1, [.6, .6, .01]), [1, 0, 0]);
});
test("VAT split preserves the exact original VAT including half-króna ties", () => {
  assert.deepEqual(splitWholeVat(1333, 75), { deductible: 1000, nonDeductible: 333 });
  assert.deepEqual(splitWholeVat(1, 50), { deductible: 1, nonDeductible: 0 });
  for (const vat of [0, 1, 13, 1333, 99999]) for (const percent of [0, 25, 33.33, 50, 75, 100]) {
    const result = splitWholeVat(vat, percent);
    assert.equal(result.deductible + result.nonDeductible, vat);
    assert.ok(Number.isInteger(result.deductible) && Number.isInteger(result.nonDeductible));
  }
});
test("allocation balances many fractional inputs without mutating their precision", () => {
  const weights = [0.01, 2.45, 6.789, .001];
  const original = [...weights];
  for (let total = 0; total < 250; total++) {
    const rows = allocateWholeKronur(total, weights);
    assert.equal(rows.reduce((a, b) => a + b, 0), total);
    assert.ok(rows.every(n => Number.isInteger(n) && n >= 0));
  }
  assert.deepEqual(weights, original);
});
test("fractional authoritative totals cannot silently be changed to whole krónur", () => {
  assert.throws(() => splitWholeVat(1333.25, 75));
  assert.throws(() => allocateWholeKronur(6889.25, [6690, 199.25]));
  assert.throws(() => allocateWholeKronur(1, [0, 0]));
  assert.deepEqual(allocateWholeKronur(100, [0]), [100]);
});
test("older suggestion paths also round cost, VAT and settlement together", () => {
  const rows = [
    { account: "4100", text: "Þjónusta", debit: 5395.51, credit: 0 },
    { account: "4900", text: "Gjald", debit: 160.49, credit: 0 },
    { account: "2500", text: "Innskattur", debit: 999.75, credit: 0 },
    { account: "4100", text: "Ófrádráttarbær VSK", debit: 333.25, credit: 0 },
    { account: "2000", text: "Greiðsla", debit: 0, credit: 6889 },
  ];
  const original = structuredClone(rows);
  const rounded = roundDraftKronur(rows, new Set(["2500"]), 1333)!;
  assert.deepEqual(rounded.map(e => e.debit), [5396, 160, 1000, 333, 0]);
  assert.equal(rounded.reduce((s, e) => s + e.debit - e.credit, 0), 0);
  assert.deepEqual(rows, original);
  assert.equal(roundDraftKronur(rows, new Set(["2500"]), 1334), null);
  assert.equal(roundDraftKronur(rows, new Set(["2500"]), null), null);
});
