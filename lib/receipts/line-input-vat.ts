import { ruleRecord } from "./confirmed-rules";

type Row = { id: number; text: string; account: string; debit: number; credit: number };
type InputAccount = { number: string; vatRate: number | null; vatCode: string | null };
export type LineVat = {
  id: number; index: number; gross: number; net: number; vat: number;
  accounts: string[]; vatId?: number; selected?: string;
};
export type LineChoice = { id: number; index: number; account: string };

function cents(n: unknown) {
  if (typeof n !== "number" || n <= 0 || !Number.isSafeInteger(Math.round(n * 100)) ||
      Math.abs(n * 100 - Math.round(n * 100)) > 1e-6) return null;
  return Math.round(n * 100);
}

// Match persisted IDs first. For untouched drafts require the printed description
// and gross amount. Never distinguish otherwise identical items by array order alone.
export function lineVatOptions(metadata: unknown, entries: Row[], inputs: InputAccount[]): LineVat[] {
  const meta = ruleRecord(metadata);
  const lines = ruleRecord(meta.canonicalExtraction).purchaseLines;
  if (!Array.isArray(lines) || meta.vatDeduction) return [];
  const saved = storedLineVat(metadata);
  if (entries.some(e => inputs.some(a => a.number === e.account) && !saved.some(s => s.vatId === e.id))) return [];
  const result: LineVat[] = [];
  const used = new Set<number>();
  const ordered = entries.slice().sort((a,b) => a.id - b.id);
  for (const row of ordered) {
    if (row.credit || row.debit <= 0 || saved.some(s => s.vatId === row.id)) continue;
    const prior = saved.find(s => s.id === row.id);
    const matches = lines.flatMap((item, index) => {
      const l = ruleRecord(item);
      const evidence = ruleRecord(l.evidence);
      const gross = cents(l.lineTotal);
      if (used.has(index) || !gross) return [];
      if (prior ? prior.index !== index : (l.description !== row.text || cents(row.debit) !== gross ||
        saved.some(s => s.index === index))) return [];
      const net = cents(evidence.netAmount ?? l.netAmount);
      const vat = cents(evidence.vatAmount ?? l.vatAmount);
      const rate = evidence.vatRate ?? l.vatRate;
      return [{ index, gross, net, vat, rate }];
    });
    const first = matches[0];
    if (!first || matches.some(m => m.net !== first.net || m.vat !== first.vat || m.rate !== first.rate)) continue;
    const { index, gross, net, vat, rate } = first;
    if (!net || !vat || net + vat !== gross) continue;
    const accounts = inputs.filter(a => {
      const codeRate = /^INPUT_(\d+)$/.exec(a.vatCode ?? "")?.[1];
      const pct = a.vatRate || Number(codeRate);
      if (codeRate && Number(codeRate) !== pct) return false;
      return !pct || (rate == null ? Math.abs(net * pct / 100 - vat) <= 1 : rate === pct);
    }).map(a => a.number);
    const linked = prior && entries.find(e => e.id === prior.vatId);
    if (prior && (!linked || cents(linked.debit) !== vat || linked.credit || linked.account !== prior.account ||
        cents(row.debit) !== net)) continue;
    result.push({ id: row.id, index, gross: gross/100, net: net/100, vat: vat/100, accounts,
      ...(linked ? { vatId: linked.id, selected: linked.account } : {}) });
    used.add(index);
  }
  return result;
}

export function storedLineVat(metadata: unknown) {
  const saved = ruleRecord(metadata).lineInputVat;
  return Array.isArray(saved) ? saved.map(ruleRecord) : [];
}

// The editor and server both start from gross amounts. Only the server assigns
// permanent VAT entry IDs. No percentage calculation replaces a printed amount.
export function splitInputVat(rows: Row[], options: LineVat[], choices: LineChoice[]) {
  const costs = rows.map(e => ({ ...e }));
  const tax: Row[] = [];
  for (const choice of choices) {
    const line = options.find(o => o.id === choice.id && o.index === choice.index);
    const row = costs.find(e => e.id === choice.id);
    if (!line || !row || row.credit || row.debit !== line.gross || !line.accounts.includes(choice.account))
      throw new Error("Athugaðu vörulínu, lesinn VSK og innskattslykil.");
    row.debit = line.net;
    tax.push({ id: -row.id, account: choice.account, text: "Innskattur · " + row.text, debit: line.vat, credit: 0 });
  }
  return { costs, tax };
}
