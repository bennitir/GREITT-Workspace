export const ISK_ROUNDING_POLICY = "ISK_WHOLE_V1";

// Largest remainder allocation: preserve the integer total, never make a
// small last line negative, and break equal remainders by source line order.
export function allocateWholeKronur(total: number, weights: number[]): number[] {
  if (!Number.isSafeInteger(total) || total < 0 || !weights.length ||
    weights.some(w => !Number.isFinite(w) || w < 0)) throw new Error("Ógildur grunnur fyrir námundun í heilar krónur.");
  const sum = weights.reduce((a, b) => a + b, 0);
  if (!Number.isFinite(sum)) throw new Error("Ógildur úthlutunargrunnur.");
  if (sum === 0) {
    if (total === 0) return weights.map(() => 0);
    if (weights.length === 1) return [total];
    throw new Error("Vantar ótvíræðan úthlutunargrunn.");
  }
  const quotas = weights.map(w => total * (w / sum));
  const result = quotas.map(Math.floor);
  const remainder = total - result.reduce((a, b) => a + b, 0);
  if (remainder < 0 || remainder > weights.length) throw new Error("Nákvæmni nægir ekki fyrir úthlutun fjárhæðar.");
  const order = quotas.map((q, i) => ({ i, fraction: q - result[i] }))
    .sort((a, b) => b.fraction - a.fraction || a.i - b.i);
  for (let i = 0; i < remainder; i++) result[order[i].i]++;
  return result;
}

export function splitWholeVat(fullVat: number, percent: number) {
  if (!Number.isSafeInteger(fullVat) || fullVat < 0 || !Number.isFinite(percent) || percent < 0 || percent > 100)
    throw new Error("VSK-grunnur þarf að vera í heilum krónum og frádráttur 0–100%.");
  const deductible = Math.round(fullVat * percent / 100);
  return { deductible, nonDeductible: fullVat - deductible };
}

// Apply the same policy to older account/template suggestion paths. Missing
// or incompatible source VAT is not guessed to make a draft appear balanced.
export function roundDraftKronur<T extends { account: string; text: string; debit: number; credit: number }>(
  entries: T[], vatAccounts: Set<string>, sourceVat: number | null,
): T[] | null {
  if (entries.some(e => !Number.isFinite(e.debit) || !Number.isFinite(e.credit) || e.debit < 0 || e.credit < 0)) return null;
  const result = entries.map(e => ({ ...e }));
  const vat = result.flatMap((e, i) => vatAccounts.has(e.account) && e.credit === 0 ? [i] : []);
  const non = result.flatMap((e, i) => e.credit === 0 && /Ófrádráttarbær VSK/i.test(e.text) ? [i] : []);
  const total = (indexes: number[], side: "debit" | "credit") => indexes.reduce((s, i) => s + entries[i][side], 0);
  const set = (indexes: number[], side: "debit" | "credit", target: number) => {
    if (!indexes.length) return;
    const amounts = allocateWholeKronur(target, indexes.map(i => entries[i][side]));
    indexes.forEach((index, i) => { result[index][side] = amounts[i]; });
  };
  const vatTotal = total(vat, "debit") + total(non, "debit");
  if (vat.length || non.length) {
    if (sourceVat === null || !Number.isSafeInteger(sourceVat) || Math.abs(vatTotal - sourceVat) > .02) return null;
    const deductible = Math.round(total(vat, "debit"));
    set(vat, "debit", deductible);
    set(non, "debit", sourceVat - deductible);
  }
  const costs = result.flatMap((e, i) => e.debit > 0 && !vat.includes(i) && !non.includes(i) ? [i] : []);
  set(costs, "debit", Math.round(entries.reduce((s, e) => s + e.debit, 0)) - Math.round(vatTotal));
  const credits = result.flatMap((e, i) => e.credit > 0 ? [i] : []);
  set(credits, "credit", Math.round(total(credits, "credit")));
  return result;
}
