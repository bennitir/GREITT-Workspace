import { createHash } from "node:crypto";
import { hasValidKennitalaChecksum, normalizeKennitala } from "../core/kennitala";
import type { Prisma } from "@/app/generated/prisma/client";
import { readCanonicalPurchaseLines } from "./product-knowledge";
import { settlementIdentity, learnDecisions, ruleRecord, ruleScope, type AvailableDecision, type HistoricalRuleSource, type RuleAccount } from "./confirmed-rules";

export const sourceSelect = {
  id: true, receiptId: true, merchantName: true, summary: true, totalAmount: true,
  contentRevision: true, reviewedContentRevision: true, reviewedAt: true, approvedAt: true,
  voucherNumber: true, disposedAt: true, duplicateMarkedAt: true, extractionMetadata: true,
  receipt: { select: { companyId: true } },
  bookingEntries: { select: { account: true, text: true, debit: true, credit: true }, orderBy: { id: "asc" as const } },
} as const;
type Source = Prisma.AiDetectedDocumentGetPayload<{ select: typeof sourceSelect }>;

// Older financial reads left merchantKennitala empty. Only accept a value
// explicitly scoped to the issuer, never the buyer, collector or a bare number.
export function financialIssuerId(stored:string|null, text:string|null, confirmedIds:string[]=[]){
  const ids=new Set<string>();
  const values=stored?.trim()?[stored.trim()]:[];
  values.push(...confirmedIds);
  const rows=(text??"").normalize("NFC").split(/\r?\n/).map(r=>r.trim());
  for(const [i,row] of rows.entries()){
    const match=row.match(/^(?:(?:kennitala|kt\.?)\s+(?:útgefanda|kröfuhafa|seljanda)|(?:útgefandi|kröfuhafi|seljandi)\s+(?:kennitala|kt\.?))(?=$|[\s:])[\s:]*(.*)$/i);
    if(match)values.push(match[1]||rows[i+1]||"");
  }
  for(const value of values){
    if(!/^\d{6}[- ]?\d{4}$/.test(value)||!hasValidKennitalaChecksum(value))return null;
    const id=normalizeKennitala(value);
    if(/^0+$/.test(id))return null;
    ids.add(id);
  }
  return ids.size===1?[...ids][0]:null;
}
export function verifiedBooking(doc: Source, audits: Prisma.AuditEventGetPayload<true>[], companyId: number) {
    return audits.find(a => {
      const m = ruleRecord(a.metadata), after = ruleRecord(a.afterData);
      return a.companyId === companyId && a.action === "BOOK_RECEIPT" && a.userId != null &&
        a.parentEntityId === doc.id && a.entityType === "Receipt" && a.entityId === doc.receiptId &&
        m.detectedDocumentId === doc.id && m.receiptId === doc.receiptId && m.totalAmount === doc.totalAmount &&
        m.voucherNumber === doc.voucherNumber && after.approvedAt === doc.approvedAt!.toISOString() &&
        entryShape(m.bookingEntries) === entryShape(doc.bookingEntries);
    });
}
function stable(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stable).join(",")}]`;
  if (value && typeof value === "object") return `{${Object.entries(value).sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => `${JSON.stringify(k)}:${stable(v)}`).join(",")}}`;
  return JSON.stringify(value) ?? "null";
}
function entryShape(entries: unknown) {
  if (!Array.isArray(entries)) return null;
  return entries.map(e => { const r = ruleRecord(e); return stable({ account: r.account, text: r.text, debit: r.debit, credit: r.credit }); }).sort().join("|");
}
function facts(doc: Source) {
  const metadata = ruleRecord(doc.extractionMetadata);
  return { merchantName: doc.merchantName, summary: doc.summary, totalAmount: doc.totalAmount,
    contentRevision: doc.contentRevision, reviewedContentRevision: doc.reviewedContentRevision,
    reviewedAt: doc.reviewedAt?.toISOString() ?? null, approvedAt: doc.approvedAt?.toISOString() ?? null,
    voucherNumber: doc.voucherNumber, disposedAt: doc.disposedAt?.toISOString() ?? null,
    duplicateMarkedAt: doc.duplicateMarkedAt?.toISOString() ?? null,
    purchaseLines: readCanonicalPurchaseLines(doc.extractionMetadata),
    canonicalExtraction: ruleRecord(metadata.canonicalExtraction), vatDeduction: metadata.vatDeduction ?? null,
    entries: doc.bookingEntries };
}
const fingerprint = (value: unknown) => createHash("sha256").update(stable(value)).digest("hex");

// Read-only derivation from final, actor-attributed bookings. Never use a
// suggestion audit or AccountingPattern as evidence of the bookkeeper's choice.
// A masked card is supporting evidence only, never a payment confirmation.
export function consistentCardAccount(rows: { account: string | null }[], accounts: RuleAccount[]) {
  const account = rows[0]?.account;
  if (!account || rows.length < 2 || rows.some(r => r.account !== account)) return null;
  return accounts.some(a => a.number === account && a.isActive !== false &&
    a.type === "SHORT_TERM_LIABILITY" && a.entryRole === "GENERAL") ? account : null;
}

export function singleBalancedCredit(entries: Source["bookingEntries"], total: number) {
  const credits = entries.filter(e => e.credit > 0);
  if (total <= 0 || credits.length !== 1 || credits[0].credit !== total ||
    entries.some(e => e.credit < 0 || e.debit < 0 || (e.debit > 0 && e.account === credits[0].account)) ||
    entries.reduce((n, e) => n + e.debit, 0) !== total) return null;
  return credits[0].account;
}

export async function deriveHistoricalDecisions(db: Pick<Prisma.TransactionClient, "aiDetectedDocument" | "auditEvent" | "accountingPattern">,
  input: { companyId: number; documentIds: number[]; scope: string; card?: string | null; accounts: RuleAccount[] }) {
  const existing = await db.accountingPattern.findMany({ where: { companyId: input.companyId,
    patternType: "CONFIRMED_DECISION_V1", OR: [{ matchKey: input.scope }, { matchKey: { startsWith: `${input.scope}|` } }] },
    select: { decisionRole: true, matchKey: true, status: true, valueData: true,
      evidence: { orderBy: { id: "desc" }, take: 1, select: { action: true } } } });
  const docs = await db.aiDetectedDocument.findMany({ where: {
    id: { in: input.documentIds }, receipt: { companyId: input.companyId },
    approvedAt: { not: null }, voucherNumber: { not: null }, reviewedAt: { not: null },
    disposedAt: null, duplicateMarkedAt: null,
  }, select: sourceSelect });
  const eligible = docs.filter(d => d.receipt.companyId === input.companyId && d.approvedAt &&
    d.reviewedAt && d.voucherNumber != null && !d.disposedAt && !d.duplicateMarkedAt &&
    d.reviewedContentRevision === d.contentRevision &&
    ((input.card && settlementIdentity(d.extractionMetadata, d.totalAmount ?? 0) === input.card) ||
      ruleScope(d.merchantName ?? "", readCanonicalPurchaseLines(d.extractionMetadata)) === input.scope));
  const ids = eligible.map(d => d.id);
  const audits = ids.length ? await db.auditEvent.findMany({ where: { companyId: input.companyId, source: "USER", userId: { not: null },
    OR: [
      { action: "BOOK_RECEIPT", parentEntityType: "AiDetectedDocument", parentEntityId: { in: ids } },
      { action: "SET_VAT_DEDUCTION_PERCENT", entityType: "AiDetectedDocument", entityId: { in: ids } },
    ] }, orderBy: { id: "desc" } }) : [];
  const unknownPayments: { account: string | null; source: HistoricalRuleSource }[] = [];
  const cardPayments: typeof unknownPayments = [];
  const conflicts = new Set<string>(existing.filter(e => e.status === "CONFLICT").map(e => e.decisionRole));
  const groups = new Map<string, AvailableDecision[]>();
  for (const doc of eligible) {
    const book = verifiedBooking(doc, audits, input.companyId);
    if (!book?.userId) continue;
    const metadata = ruleRecord(doc.extractionMetadata), vat = ruleRecord(metadata.vatDeduction);
    const vatAudit = audits.find(a => {
      const v = ruleRecord(a.afterData);
      const confirmedAt = typeof vat.confirmedAt === "string" ? Date.parse(vat.confirmedAt) : NaN;
      return a.companyId === input.companyId && a.action === "SET_VAT_DEDUCTION_PERCENT" && a.entityId === doc.id &&
        a.userId === vat.confirmedByUserId && vat.source === "USER_CONFIRMED" &&
        Number.isFinite(confirmedAt) && a.createdAt.getTime() >= confirmedAt && a.createdAt.getTime() - confirmedAt < 5000 &&
        a.createdAt <= doc.approvedAt! && v.percent === vat.percent && v.fullVatAmount === vat.fullVatAmount &&
        v.deductibleVatAmount === vat.deductibleVatAmount && v.nonDeductibleVatAmount === vat.nonDeductibleVatAmount;
    });
    const sourceFacts = facts(doc);
    const source: HistoricalRuleSource = { documentId: doc.id, receiptId: doc.receiptId, companyId: input.companyId,
      contentRevision: doc.contentRevision, bookAuditId: book.id, userId: book.userId, approvedAt: doc.approvedAt!.toISOString(),
      vatAuditId: vatAudit?.id ?? null, fingerprint: fingerprint(sourceFacts), facts: sourceFacts };
    if (input.card && settlementIdentity(doc.extractionMetadata, doc.totalAmount ?? 0) === input.card)
      cardPayments.push({ account: singleBalancedCredit(doc.bookingEntries, doc.totalAmount ?? 0), source });
    if (ruleScope(doc.merchantName ?? "", readCanonicalPurchaseLines(doc.extractionMetadata)) !== input.scope) continue;
    const decisions = learnDecisions({ merchant: doc.merchantName ?? "", lines: readCanonicalPurchaseLines(doc.extractionMetadata),
      accounts: input.accounts, entries: doc.bookingEntries, total: doc.totalAmount ?? 0, summary: doc.summary,
      metadata: { ...metadata, vatDeduction: vatAudit ? vat : null } });
    // Missing payment details are never evidence of a bank or card identity.
    // Keep a consensus hint separate from durable payment rules.
    const credits = doc.bookingEntries.filter(e => e.credit > 0);
    const credit = credits.length === 1 && credits[0].credit === doc.totalAmount && !credits[0].debit
      && decisions.some(d => d.role === "COST_ACCOUNT") &&
      ruleRecord(metadata.canonicalExtraction).paymentInfo == null ? credits[0] : null;
    unknownPayments.push({ account: credit?.account ?? null, source });
    for (const d of decisions) {
      // Any persisted decision, including a rejection, owns its scope. History
      // may supply missing decisions, never undo a later explicit disposition.
      const persisted = existing.find(e => e.decisionRole === d.role && e.matchKey === d.key);
      if (persisted) {
        if (persisted.status === "ACTIVE" && persisted.evidence[0]?.action === "DERIVED_FROM_BOOKED" &&
          stable(persisted.valueData) !== stable(d.value)) conflicts.add(d.role);
        continue;
      }
      const key = `${d.role}:${d.key}`;
      const rows = groups.get(key) ?? [];
      rows.push({ ...d, id: null, evidenceId: null, updatedAt: source.approvedAt,
        sourceDocumentId: doc.id, sourceReceiptId: doc.receiptId, userId: book.userId, historicalSources: [source] });
      groups.set(key, rows);
    }
  }
  const decisions: AvailableDecision[] = [];
  for (const [key, rows] of groups) {
    if (new Set(rows.map(r => stable(r.value))).size !== 1) { conflicts.add(key.split(":")[0]); continue; }
    decisions.push({ ...rows[0], historicalSources: rows.flatMap(r => r.historicalSources ?? []) });
  }
  const account = unknownPayments[0]?.account;
  const settlementHint = account && new Set(unknownPayments.map(p => p.source.receiptId)).size >= 2 &&
    unknownPayments.every(p => p.account === account) &&
    !existing.some(e => e.decisionRole === "SETTLEMENT_ACCOUNT") &&
    input.accounts.some(a => a.number === account && a.isActive !== false && a.type === "ACCOUNTS_PAYABLE")
    ? { account, sources: unknownPayments.map(p => p.source) } : null;
  const cardAccount = input.card && !existing.some(e => e.decisionRole === "SETTLEMENT_ACCOUNT" && e.matchKey === `${input.scope}|${input.card}`)
    ? consistentCardAccount(cardPayments, input.accounts) : null;
  const cardHint = cardAccount ? { account: cardAccount, sources: cardPayments.map(p => p.source) } : null;
  return { decisions, cardHint, conflicts: [...conflicts], settlementHint,
    governed: existing.length > 0 || decisions.length > 0 || conflicts.size > 0 };
}

// Materialize only the decisions actually used, atomically with the new draft.
// Batch writes avoid per-rule round trips; no source booking or old pattern is updated.
export async function preserveHistoricalDecisions(tx: Prisma.TransactionClient, companyId: number, actorId: number,
  used: AvailableDecision[], supportingSources: HistoricalRuleSource[] = []): Promise<AvailableDecision[]> {
  const historical = used.filter(d => d.id === null && d.historicalSources?.length);
  const sources = [...new Map([...supportingSources, ...used.flatMap(d => d.historicalSources ?? [])].map(s => [s.documentId, s])).values()];
  if (!sources.length) return used;
  const current = await tx.aiDetectedDocument.findMany({ where: { id: { in: sources.map(s => s.documentId) }, receipt: { companyId } }, select: sourceSelect });
  for (const source of sources) {
    const doc = current.find(d => d.id === source.documentId);
    if (source.companyId !== companyId || !doc || fingerprint(facts(doc)) !== source.fingerprint)
      throw new Error("Heimild endurnýtingar hefur breyst. Endurhlaðið skjalinu.");
  }
  if (!historical.length) return used;
  const patterns = await tx.accountingPattern.createManyAndReturn({ data: historical.map(d => ({
    companyId, patternType: "CONFIRMED_DECISION_V1", decisionRole: d.role, matchKey: d.key,
    valueData: d.value as Prisma.InputJsonObject, matchData: { origin: "BOOKED_HISTORY", version: 1 },
    status: "ACTIVE", confidence: 1, automationLevel: "SUGGEST_ONLY", confirmationCount: d.historicalSources!.length,
    lastConfirmedById: d.userId, lastConfirmedAt: new Date(d.updatedAt),
  })) });
  const evidence = await tx.accountingPatternEvidence.createManyAndReturn({ data: historical.map(d => {
    const p = patterns.find(p => p.decisionRole === d.role && p.matchKey === d.key)!;
    return { patternId: p.id, receiptId: d.sourceReceiptId, documentId: d.sourceDocumentId, userId: d.userId,
      action: "DERIVED_FROM_BOOKED", afterData: { value: d.value, derivedByUserId: actorId,
        historicalSources: d.historicalSources } as unknown as Prisma.InputJsonObject };
  }) });
  return used.map(d => {
    if (d.id !== null) return d;
    const p = patterns.find(p => p.decisionRole === d.role && p.matchKey === d.key)!;
    return { ...d, id: p.id, evidenceId: evidence.find(e => e.patternId === p.id)!.id, updatedAt: p.updatedAt.toISOString() };
  });
}
