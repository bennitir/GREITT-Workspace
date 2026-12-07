import { createHash } from "node:crypto";
import { deriveTableRow, normalizeHeading, tableNumber, tableDate, type SourceRow, type TableSource, type TableKind } from "./table-source";

export type TableRowEvidence = { version: "TABLE_ROW_V1"; sourceHash: string; sheet: string; row: number; mapping: TableSource["mapping"]; raw: SourceRow; sourceRows?: number[]; derived: ReturnType<typeof deriveTableRow>; kind: TableKind; draft?: { amount: number; date: string; description: string; reason: string; cashDirection?: "IN"|"OUT"|"NONE"; userId: number; at: string } };
export function tableRowEvidence(metadata: unknown): TableRowEvidence | null {
  if (!metadata || typeof metadata !== "object" || Array.isArray(metadata)) return null;
  const row = (metadata as { tableRow?: TableRowEvidence }).tableRow;
  return row?.version === "TABLE_ROW_V1" ? row : null;
}
export function tableStatementDeferralIds(
  documents: {
    id: number;
    extractionMetadata: unknown;
    approvedAt: Date | null;
    voucherNumber: number | null;
    disposedAt: Date | null;
    disposition: string | null;
    needsAttentionAt: Date | null;
    reviewedAt?: Date | null;
    bookingEntries?: unknown[];
  }[],
) {
  return documents
    .filter((document) => {
      const evidence = tableRowEvidence(document.extractionMetadata);
      return evidence?.mapping?.documentType === "STATEMENT" &&
      document.approvedAt === null &&
      document.voucherNumber === null &&
      document.disposedAt === null &&
      document.disposition === null &&
      document.needsAttentionAt === null;
    })
    .map((document) => document.id);
}
export function tableRows(source: TableSource) {
  return source.sheets[source.mapping.sheet].rows.filter(r => r.number > source.mapping.header && r.cells.some(c => c.value !== null && String(c.value).trim() !== ""));
}
// All original columns take part, not just amount/date. Column order and the
// report's row number do not alter identity across overlapping exports.
export function tableRowFingerprint(source: TableSource, row: SourceRow) {
  const header = source.sheets[source.mapping.sheet].rows.find(r => r.number === source.mapping.header)!;
  const values = row.cells.map((c, i) => {
    const field=Object.entries(source.mapping.columns).find(([,index])=>index===i)?.[0];
    const canonical=field==="date"?tableDate(c,source.date1904):["amount","debit","credit"].includes(field??"")?tableNumber(c,source.mapping.numberFormat):c.value===null?"":String(c.value).trim();
    return [normalizeHeading(String(header.cells[i]?.value ?? i)),canonical??c.value,c.formula??null];
  });
  values.sort((a,b) => String(a[0]).localeCompare(String(b[0])));
  return "TABLE_ROW_V1:" + createHash("sha256").update(JSON.stringify(values)).digest("hex");
}
export function assertTableDraft(input: { kind: TableKind; amount: number; date: string; description: string; debitAccount: string; creditAccount: string; reason: string }, evidence: TableRowEvidence) {
  if (["UNKNOWN", "BALANCE"].includes(input.kind)) throw new Error("Veldu tegund bókunar. Stöður og samtölur eru ekki bókunarhreyfingar.");
  if (!Number.isSafeInteger(input.amount) || input.amount <= 0) throw new Error("Bókunarfjárhæð þarf að vera jákvæð í heilum krónum.");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.date) || !Number.isFinite(Date.parse(input.date)) || new Date(input.date).toISOString().slice(0,10) !== input.date) throw new Error("Ógild bókunardagsetning.");
  if (!input.description.trim() || !input.debitAccount || !input.creditAccount || input.debitAccount === input.creditAccount) throw new Error("Skráðu texta og tvo ólíka reikningslykla.");
  if ((evidence.derived.hasFormula || evidence.derived.amount === null || Math.abs(evidence.derived.amount) !== input.amount || evidence.derived.date !== input.date) && !input.reason.trim()) throw new Error("Skráðu skýringu á fráviki frá lesnum gildum eða staðfestingu á óvissum gildum.");
}

export function assertTableBookingEntries(metadata: unknown, entries: { account:string;debit:number;credit:number }[], accounts: {number:string;entryRole:string}[]) {
  const evidence=tableRowEvidence(metadata);
  if(!evidence)return;
  if(!evidence.draft)throw new Error("Útbúðu og staðfestu fyrst drög í töfluyfirferð.");
  if(entries.some(e=>!Number.isSafeInteger(e.debit)||!Number.isSafeInteger(e.credit)||e.debit<0||e.credit<0))throw new Error("Bókunarlínur töfluhreyfingar þurfa að vera í heilum krónum.");
  if(["PAYMENT","REFUND"].includes(evidence.kind) && entries.some(e=>(e.debit>0||e.credit>0)&&accounts.some(a=>a.number===e.account&&["EXPENSE","REVENUE","INCOME"].includes(a.entryRole))))throw new Error("Greiðsla eða endurgreiðsla má ekki tvítelja kostnað eða tekjur. Notaðu uppgjörslykla.");
}
