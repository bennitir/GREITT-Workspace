import type { Prisma } from "@/app/generated/prisma/client";
import { readCanonicalPurchaseLines } from "./product-knowledge";
import { learnDecisions, ruleRecord, type AvailableDecision, type Decision, type HistoricalRuleSource } from "./confirmed-rules";

export async function learnReviewedRules(tx: Prisma.TransactionClient, input: {
  companyId: number; documentId: number; userId: number; reviewAuditId: number;
}) {
  const doc = await tx.aiDetectedDocument.findFirst({ where: {
    id: input.documentId, receipt: { companyId: input.companyId }, reviewedAt: { not: null }, disposedAt: null,
  }, include: { bookingEntries: true, receipt: { include: { company: { include: { accounts: { where: { isActive: true } } } } } } } });
  if (!doc || doc.reviewedContentRevision !== doc.contentRevision) return 0;
  const decisions = learnDecisions({ merchant: doc.merchantName ?? "", lines: readCanonicalPurchaseLines(doc.extractionMetadata),
    entries: doc.bookingEntries, accounts: doc.receipt.company.accounts, metadata: doc.extractionMetadata,
    summary: doc.summary, total: doc.totalAmount ?? 0 });
  if (!decisions.length) return 0;
  const existing = await tx.accountingPattern.findMany({ where: { companyId: input.companyId,
    patternType: "CONFIRMED_DECISION_V1", matchKey: { in: decisions.map(d => d.key) } },
    include: { evidence: { where: { documentId: doc.id,
      afterData: { path: ["reviewAuditId"], equals: input.reviewAuditId } }, select: { id: true } } } });
  const evidence: Prisma.AccountingPatternEvidenceCreateManyInput[] = [];
  let learned = 0;
  for (const decision of decisions) {
    const unique = { companyId: input.companyId, patternType: "CONFIRMED_DECISION_V1", decisionRole: decision.role, matchKey: decision.key };
    const previous = existing.find(p => p.decisionRole === decision.role && p.matchKey === decision.key);
    // A human rejection/conflict must never be silently undone by review.
    if (previous && previous.status !== "ACTIVE") continue;
    if (previous?.evidence.length) continue;
    const previousValue = ruleRecord(previous?.valueData);
    const conflict = previous && Object.keys({ ...previousValue, ...decision.value }).some(key =>
      previousValue[key] !== ruleRecord(decision.value)[key]);
    const valueData = decision.value as Prisma.InputJsonObject;
    const pattern = await tx.accountingPattern.upsert({ where: { companyId_patternType_decisionRole_matchKey: unique },
      create: { ...unique, valueData, matchData: { merchant: doc.merchantName, version: 1 }, confidence: 1,
        automationLevel: "SUGGEST_ONLY", lastConfirmedById: input.userId, lastConfirmedAt: new Date(), confirmationCount: 1 },
      update: conflict ? { status: "CONFLICT" } : { lastConfirmedById: input.userId, lastConfirmedAt: new Date(), confirmationCount: { increment: 1 } },
    });
    evidence.push({ patternId: pattern.id, receiptId: doc.receiptId,
      documentId: doc.id, userId: input.userId, action: conflict ? "CONFLICT" : "CONFIRMED",
      beforeData: previous?.valueData ?? undefined,
      afterData: { value: valueData, reviewAuditId: input.reviewAuditId, contentRevision: doc.contentRevision,
        reviewedAt: doc.reviewedAt!.toISOString(), lines: readCanonicalPurchaseLines(doc.extractionMetadata),
        entries: doc.bookingEntries.map(e => ({ id: e.id, account: e.account, text: e.text, debit: e.debit, credit: e.credit })),
        vatDeduction: ruleRecord(doc.extractionMetadata).vatDeduction ?? null } as Prisma.InputJsonObject,
    });
    learned++;
  }
  if (evidence.length) await tx.accountingPatternEvidence.createMany({ data: evidence });
  return learned;
}

export async function loadReviewedRules(tx: Pick<Prisma.TransactionClient, "accountingPattern">, companyId: number): Promise<AvailableDecision[]> {
  const patterns = await tx.accountingPattern.findMany({ where: { companyId, patternType: "CONFIRMED_DECISION_V1", status: "ACTIVE" },
    include: { evidence: { orderBy: { id: "desc" }, take: 1 } } });
  return patterns.flatMap(p => {
    const e = p.evidence[0];
    if (!e || !["CONFIRMED", "CORRECTED", "DERIVED_FROM_BOOKED"].includes(e.action)) return [];
    const historicalSources = ruleRecord(e.afterData).historicalSources;
    return [{ id: p.id, role: p.decisionRole as Decision["role"], key: p.matchKey,
      value: ruleRecord(p.valueData), updatedAt: p.updatedAt.toISOString(), evidenceId: e.id,
      sourceDocumentId: e.documentId, sourceReceiptId: e.receiptId, userId: e.userId,
      ...(e.action === "DERIVED_FROM_BOOKED" && Array.isArray(historicalSources)
        ? { historicalSources: historicalSources as unknown as HistoricalRuleSource[] } : {}) }];
  });
}
