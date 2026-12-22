// Company-scoped accounting decisions. No I/O and no AI inference.
import { allocateWholeKronur, ISK_ROUNDING_POLICY, splitWholeVat } from "./isk-rounding";
export type RuleAccount = { number: string; type: string; entryRole: string; isActive?: boolean };
export type RuleEntry = { account: string; text: string; debit: number; credit: number };
export type RuleLine = { description: string; lineTotal: number | null };

// Match by source position, never by the position in the shorter list of hints.
// Free items remain visible with their source VAT, outside the posting rows.
export function productDraftRows(lines: (RuleLine & {lineIndex:number})[],
  hints: {lineIndex:number;account:string}[], total:number, offsets:RuleEntry[]):RuleEntry[] {
  const byLine = new Map(hints.map(h => [h.lineIndex,h.account]));
  const rows = lines.flatMap(({lineIndex, description, lineTotal}) => {
    if (lineTotal === 0 || lineTotal == null) return [];
    return [{account:byLine.get(lineIndex) ?? "", text:description,
      debit:Math.max(lineTotal,0),credit:Math.max(-lineTotal,0)}];
  });
  return [...rows, ...(offsets.length ? offsets : [{account:"",text:"Mótbókun",debit:0,credit:total}])];
}

export function bookingReviewProblem(entries: Pick<RuleEntry,"account"|"debit"|"credit">[],
  purchaseTotal?:number|null, active?:ReadonlySet<string>) {
  if (!entries.length) return "Vistaðu bókunarlínur til að virkja yfirferð.";
  let debit=0, credit=0;
  for (const e of entries) {
    if (!e.account.trim() || (active && !active.has(e.account))) return "Veldu virka reikningslykla fyrir allar bókunarlínur.";
    if (!Number.isFinite(e.debit)||!Number.isFinite(e.credit)||e.debit<0||e.credit<0||(e.debit && e.credit))
      return "Athugaðu fjárhæðir bókunarlína.";
    debit+=e.debit;
    credit+=e.credit;
  }
  if (!debit || !credit || Math.abs(debit-credit)>0.01) return "Debet og kredit þurfa að stemma fyrir yfirferð.";
  if (purchaseTotal != null && Math.abs(debit-Math.abs(purchaseTotal))>0.01)
    return "Bókun þarf að stemma við fjárhæð fylgiskjals.";
  return null;
}

export function purchaseReviewTotal(metadata:unknown, total:number|null) {
  const lines = ruleRecord(ruleRecord(metadata).canonicalExtraction).purchaseLines;
  if (!Array.isArray(lines)||!lines.length||!total||total<0) return null;
  // A printed negative adjustment is a credit in addition to the offset.
  return total + Math.round(lines.reduce((sum,line) => {
    const amount=ruleRecord(line).lineTotal;
    return typeof amount==="number" && amount<0 ? sum-amount : sum;
  },0));
}
export const ruleRecord = (value: unknown): Record<string, unknown> =>
  value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
export const ruleKey = (value: string) => value.toLowerCase().normalize("NFD")
  .replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9þðæö]+/g, " ").trim();
const money = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
export const isCostAccount = (a: RuleAccount) =>
  ["EXPENSE", "OPERATING_EXPENSE", "FINANCE_EXPENSE"].includes(a.type) ||
  ["EXPENSE", "FINANCE_EXPENSE"].includes(a.entryRole);
export function canTeachAllCostLines(entries: RuleEntry[], accounts: RuleAccount[]) {
  const costs = entries.filter(e => e.debit > 0 && e.credit === 0 &&
    accounts.some(a => a.number === e.account && isCostAccount(a)));
  return new Set(costs.map(e => e.account)).size === 1;
}

export type VatBasis = { netAmount: number; vatAmount: number; vatRate: number };
// Compatibility reader for the exact structured sentence produced by the
// deterministic parser. Never interpret free-form AI prose as a VAT rule.
export function readConfirmedVatBasis(metadata: unknown, summary: string, total: number): VatBasis | null {
  const root = ruleRecord(metadata);
  const stored = ruleRecord(ruleRecord(root.canonicalExtraction).vatBreakdown);
  let basis = stored as unknown as VatBasis;
  if (typeof basis.vatAmount !== "number") {
    if (root.analysisSource !== "DETERMINISTIC_TEMPLATE") return null;
    const matches = [...summary.matchAll(/Samtals án VSK (\d+(?:\.\d+)?) kr\., (\d+(?:\.\d+)?)% VSK (\d+(?:\.\d+)?) kr\. og heild (\d+(?:\.\d+)?) kr\./g)];
    if (matches.length !== 1 || Number(matches[0][4]) !== total) return null;
    basis = { netAmount: Number(matches[0][1]), vatRate: Number(matches[0][2]), vatAmount: Number(matches[0][3]) };
  }
  if (![basis.netAmount, basis.vatAmount, basis.vatRate, total].every(Number.isFinite) ||
    basis.netAmount <= 0 || basis.vatAmount <= 0 || basis.vatRate <= 0 ||
    Math.abs(basis.netAmount + basis.vatAmount - total) > 0.02 ||
    Math.abs(basis.netAmount * basis.vatRate / 100 - basis.vatAmount) > 1) return null;
  return basis;
}

export type Decision = {
  role: "COST_ACCOUNT" | "VAT_TREATMENT" | "VAT_DEDUCTION" | "SETTLEMENT_ACCOUNT";
  key: string;
  value: { account?: string; percent?: number; rate?: number; nonDeductibleAccount?: string };
};
// Keep free items in the source. They neither consume a cost account nor
// change the scope of the paid basket. Unknown and negative amounts still fail.
function paidLines(lines: RuleLine[]) {
  return lines.filter(line => line.lineTotal !== 0);
}

export function settlementIdentity(metadata: unknown, total: number) {
  const payment = ruleRecord(ruleRecord(ruleRecord(metadata).canonicalExtraction).paymentInfo);
  const method = ruleKey(String(payment.method ?? ""));
  if (method === "bank claim") return method;
  const network = typeof payment.network === "string" ? ruleKey(payment.network) : "";
  if (method === "card" && payment.verified !== false && (payment.amount == null || payment.amount === total) && network && typeof payment.lastFour === "string" && /^\d{4}$/.test(payment.lastFour))
    return `card:${network}:${payment.lastFour}`;
  return null;
}

function validSettlement(identity: string, account?: RuleAccount) {
  return identity === "bank claim" ? account?.type === "ACCOUNTS_PAYABLE"
    : account?.type === "BANK" || (account?.entryRole === "PAYMENT" && account.type !== "CASH");
}

export function ruleScope(merchant: string, lines: RuleLine[]) {
  const keys = paidLines(lines).map(l => ruleKey(l.description));
  if (!ruleKey(merchant) || !keys.length || keys.some(k => !k) || new Set(keys).size !== keys.length) return null;
  return JSON.stringify([ruleKey(merchant), keys.sort()]);
}
export function learnDecisions(input: {
  merchant: string; lines: RuleLine[]; entries: RuleEntry[]; accounts: RuleAccount[];
  metadata: unknown; summary: string; total: number;
}): Decision[] {
  input = { ...input, lines: paidLines(input.lines) };
  const scope = ruleScope(input.merchant, input.lines);
  if (!scope || input.total <= 0 || input.entries.some(e => !input.accounts.some(a => a.number === e.account && a.isActive !== false)) ||
    Math.abs(input.lines.reduce((s, l) => s + (l.lineTotal ?? 0), 0) - input.total) > 0.02 ||
    input.lines.some(l => l.lineTotal == null || l.lineTotal <= 0) ||
    Math.abs(input.entries.reduce((s, e) => s + e.debit, 0) - input.total) > 0.02 ||
    Math.abs(input.entries.reduce((s, e) => s + e.credit, 0) - input.total) > 0.02) return [];
  const costs = input.entries.filter(e => e.debit > 0 && !e.credit &&
    input.accounts.some(a => a.number === e.account && isCostAccount(a)) &&
    !ruleKey(e.text).includes("ofradrattarb"));
  const allSame = canTeachAllCostLines(input.entries, input.accounts);
  const result: Decision[] = [];
  for (const line of input.lines) {
    const key = ruleKey(line.description);
    const matches = costs.filter(e => {
      const text = ruleKey(e.text);
      // Only a named product, optionally followed by a descriptive suffix.
      // Amount equality alone is not evidence of product identity.
      return text === key || text.startsWith(`${key} `);
    });
    const targets = new Set((allSame ? costs : matches).map(e => e.account));
    if (targets.size === 1) result.push({ role: "COST_ACCOUNT", key: `${scope}|${key}`, value: { account: [...targets][0] } });
  }
  const basis = readConfirmedVatBasis(input.metadata, input.summary, input.total);
  const deduction = ruleRecord(ruleRecord(input.metadata).vatDeduction);
  const vatEntries = input.entries.filter(e => e.debit >= 0 && !e.credit &&
    input.accounts.some(a => a.number === e.account && (a.type === "VAT_INPUT" || a.entryRole === "VAT_INPUT")));
  const nonDeductible = input.entries.filter(e => e.debit > 0 && !e.credit && ruleKey(e.text).includes("ofradrattarb"));
  const percent = deduction.percent;
  const vatAccounts = new Set(vatEntries.map(e => e.account));
  const nonDeductibleAccounts = new Set(nonDeductible.map(e => e.account));
  const expectedDeductible = basis && typeof percent === "number"
    ? deduction.roundingPolicy === ISK_ROUNDING_POLICY && Number.isSafeInteger(basis.vatAmount) && percent >= 0 && percent <= 100
      ? splitWholeVat(basis.vatAmount, percent).deductible : money(basis.vatAmount * percent / 100)
    : null;
  if (basis && typeof percent === "number" && percent >= 0 && percent <= 100 &&
    ["USER_CONFIRMED", "CONFIRMED_RULE"].includes(String(deduction.source)) &&
    vatAccounts.size === 1 && nonDeductibleAccounts.size <= 1 &&
    Math.abs(Number(deduction.fullVatAmount) - basis.vatAmount) < 0.02 &&
    expectedDeductible !== null &&
    Math.abs(vatEntries.reduce((s, e) => s + e.debit, 0) - expectedDeductible) < 0.02 &&
    Math.abs(nonDeductible.reduce((s, e) => s + e.debit, 0) - money(basis.vatAmount - expectedDeductible)) < 0.02) {
    result.push({ role: "VAT_TREATMENT", key: scope, value: { account: [...vatAccounts][0], rate: basis.vatRate } });
    result.push({ role: "VAT_DEDUCTION", key: scope, value: { percent, nonDeductibleAccount: [...nonDeductibleAccounts][0] ?? costs[0]?.account } });
  }
  const identity = settlementIdentity(input.metadata, input.total);
  const credits = input.entries.filter(e => e.credit > 0);
  if (identity && credits.length === 1 && credits[0].credit === input.total && !credits[0].debit &&
    validSettlement(identity, input.accounts.find(a => a.number === credits[0].account))) {
    result.push({ role: "SETTLEMENT_ACCOUNT", key: `${scope}|${identity}`, value: { account: credits[0].account } });
  }
  return result;
}

export type HistoricalRuleSource = {
  documentId: number; receiptId: number; companyId: number; contentRevision: number;
  bookAuditId: number; userId: number; approvedAt: string; vatAuditId: number | null;
  fingerprint: string; facts: Record<string, unknown>;
};
export type AvailableDecision = Decision & { id: number | null; updatedAt: string; evidenceId: number | null;
  sourceDocumentId: number | null; sourceReceiptId: number | null; userId: number | null;
  historicalSources?: HistoricalRuleSource[] };
export function applyDecisions(input: { merchant: string; lines: RuleLine[]; total: number; metadata: unknown;
  summary: string; accounts: RuleAccount[]; vatRegistered: boolean | null; allowPartialDraft?: boolean; decisions: AvailableDecision[] }) {
  input = { ...input, lines: paidLines(input.lines) };
  const scope = ruleScope(input.merchant, input.lines);
  const used: AvailableDecision[] = [];
  const find = (role: Decision["role"], key: string) => {
    const hits = input.decisions.filter(d => d.role === role && d.key === key);
    if (hits.length !== 1) return null;
    return hits[0];
  };
  const active = (number: string | undefined) => input.accounts.find(a => a.number === number && a.isActive !== false);
  if (!scope || !Number.isSafeInteger(input.total) || input.total <= 0 || input.lines.some(l => !l.lineTotal || l.lineTotal <= 0) ||
    Math.abs(input.lines.reduce((s, l) => s + (l.lineTotal ?? 0), 0) - input.total) > 0.02) return null;
  const costRules = input.lines.map(l => {
    const decision = find("COST_ACCOUNT", `${scope}|${ruleKey(l.description)}`);
    const account = active(decision?.value.account);
    return account && isCostAccount(account) ? decision : null;
  });
  const complete = costRules.every(Boolean);
  if (!complete && !input.allowPartialDraft) return null;
  const basis = readConfirmedVatBasis(input.metadata, input.summary, input.total);
  const treatment = find("VAT_TREATMENT", scope);
  const deduction = find("VAT_DEDUCTION", scope);
  const vatAccount = active(treatment?.value.account);
  const nonDeductibleAccount = active(deduction?.value.nonDeductibleAccount);
  const percent = deduction?.value.percent;
  const applyVat = complete && input.vatRegistered === true && basis && treatment && deduction &&
    Number.isSafeInteger(basis.vatAmount) && Number.isSafeInteger(basis.netAmount) &&
    treatment.value.rate === basis.vatRate && vatAccount && (vatAccount.type === "VAT_INPUT" || vatAccount.entryRole === "VAT_INPUT") &&
    typeof percent === "number" && percent >= 0 && percent <= 100 &&
    (percent === 100 || (nonDeductibleAccount && isCostAccount(nonDeductibleAccount)));
  const grossAmounts = allocateWholeKronur(input.total, input.lines.map(l => l.lineTotal!));
  const entries: RuleEntry[] = input.lines.map((l, i) => {
    const rule = costRules[i];
    if (rule) used.push(rule);
    return { account: rule?.value.account ?? "", text: l.description, debit: grossAmounts[i], credit: 0 };
  });
  let vatDeduction = null;
  if (applyVat) {
    const netAmounts = allocateWholeKronur(basis.netAmount, input.lines.map(l => l.lineTotal!));
    entries.forEach((e, i) => { e.debit = netAmounts[i]; });
    const { deductible, nonDeductible: non } = splitWholeVat(basis.vatAmount, percent);
    entries.push({ account: treatment.value.account!, text: `Innskattur · innskattsfrádráttur ${percent}%`, debit: deductible, credit: 0 });
    entries.push({ account: deduction.value.nonDeductibleAccount ?? costRules[0]!.value.account!, text: `Ófrádráttarbær VSK ${100 - percent}%`, debit: non, credit: 0 });
    used.push(treatment, deduction);
    vatDeduction = { version: 2, mode: "SPLIT_NON_DEDUCTIBLE", source: "CONFIRMED_RULE", percent, roundingPolicy: ISK_ROUNDING_POLICY,
      fullVatAmount: basis.vatAmount, deductibleVatAmount: deductible, nonDeductibleVatAmount: non,
      reason: "Tillaga úr staðfestri reglu; bíður yfirferðar bókara." };
  }
  const identity = settlementIdentity(input.metadata, input.total);
  const settlement = identity && find("SETTLEMENT_ACCOUNT", `${scope}|${identity}`);
  if (identity && settlement && validSettlement(identity, active(settlement.value.account))) {
    entries.push({ account: settlement.value.account!, text: "Greiðslumótreikningur úr staðfestri reglu", debit: 0, credit: input.total });
    used.push(settlement);
  }
  if (!used.length) return null;
  return { entries, used, vatDeduction, vatStatus: applyVat ? "RULE_APPLIED" : "REQUIRES_REVIEW" };
}
