"use server";

import { prisma } from "@/lib/prisma";
import { Prisma } from "@/app/generated/prisma/client";
import { getEffectiveUser, requireActiveCompanyBookAccess } from "@/lib/core/access-control";
import { learnReviewedRules } from "@/lib/receipts/confirmed-rule-repository";
import { isCostAccount, ruleRecord, ruleScope } from "@/lib/receipts/confirmed-rules";
import { buildGlobalProductCanonicalKey, readCanonicalPurchaseLines } from "@/lib/receipts/product-knowledge";
import { revalidatePath } from "next/cache";

export async function getDocumentAccountingRules(documentId: number) {
  const companyId = await requireActiveCompanyBookAccess();
  const doc = await prisma.aiDetectedDocument.findFirst({ where: { id: documentId, receipt: { companyId } } });
  if (!doc) throw new Error("Skjal fannst ekki.");
  const lines = readCanonicalPurchaseLines(doc.extractionMetadata);
  const scope = ruleScope(doc.merchantName ?? "", lines);
  const patterns = await prisma.accountingPattern.findMany({ where: { companyId, OR: [
    ...(scope ? [{ patternType: "CONFIRMED_DECISION_V1", OR: [{ matchKey: scope }, { matchKey: { startsWith: `${scope}|` } }] }] : []),
    { patternType: "ACCOUNT_SELECTION", matchKey: { in: lines.map(l => `product:${buildGlobalProductCanonicalKey(l.description)}`) } },
  ] }, include: { targetAccount: true, evidence: { orderBy: { id: "desc" }, take: 20 } }, orderBy: { id: "asc" } });
  return patterns.map(p => ({ id: p.id, role: p.decisionRole, key: p.matchKey, status: p.status,
    needsLineReview: ruleRecord(p.matchData).matchBasis === "CONFIRMED_SINGLE_EXPENSE_ACCOUNT_DOCUMENT" && ruleRecord(p.matchData).learningVersion !== 2,
    updatedAt: p.updatedAt.toISOString(), legacy: p.patternType === "ACCOUNT_SELECTION",
    value: { ...ruleRecord(p.valueData), ...(p.targetAccount ? { account: p.targetAccount.number } : {}) } as Record<string, unknown>,
    evidence: p.evidence.map(e => ({ id: e.id, documentId: e.documentId, receiptId: e.receiptId,
      userId: e.userId, action: e.action, createdAt: e.createdAt.toISOString(), data: JSON.stringify(e.afterData) })),
  }));
}

export async function learnExistingReviewedDocumentRules(documentId: number) {
  const companyId = await requireActiveCompanyBookAccess();
  const user = await getEffectiveUser();
  if (!user) throw new Error("Innskráning vantar.");
  const count = await prisma.$transaction(async tx => {
    const doc = await tx.aiDetectedDocument.findFirst({ where: { id: documentId, receipt: { companyId }, reviewedAt: { not: null } } });
    if (!doc || doc.contentRevision !== doc.reviewedContentRevision) throw new Error("Yfirferð þarf að vera gild fyrir núverandi efni.");
    const review = await tx.auditEvent.findFirst({ where: { companyId, entityType: "AiDetectedDocument", entityId: documentId,
      action: "REVIEW_DETECTED_DOCUMENT", userId: { not: null },
      metadata: { path: ["contentRevision"], equals: doc.contentRevision } }, orderBy: { id: "desc" } });
    if (!review?.userId) throw new Error("Rekjanlega staðfestingu yfirferðar vantar. Eldri sögu verður ekki búið til eftir á.");
    const count = await learnReviewedRules(tx, { companyId, documentId, userId: review.userId, reviewAuditId: review.id });
    await tx.auditEvent.create({ data: { companyId, userId: user.id, entityType: "AiDetectedDocument", entityId: documentId,
      action: "LEARN_REVIEWED_ACCOUNTING_RULES", source: "USER", description: "Bókari óskaði eftir reglum úr varðveittri yfirferð.",
      metadata: { reviewAuditId: review.id, count } } });
    return count;
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
  return { count };
}

export async function changeAccountingRule(input: { id: number; updatedAt: string; action: "REVOKE" | "CORRECT";
  account?: string; percent?: number; nonDeductibleAccount?: string; reason: string }) {
  const companyId = await requireActiveCompanyBookAccess();
  const user = await getEffectiveUser();
  if (!user || !input.reason.trim() || input.reason.length > 1000 || !["REVOKE", "CORRECT"].includes(input.action))
    throw new Error("Tilgreinið ástæðu ákvörðunar.");
  await prisma.$transaction(async tx => {
    const pattern = await tx.accountingPattern.findFirst({ where: { id: input.id, companyId, updatedAt: new Date(input.updatedAt),
      patternType: { in: ["ACCOUNT_SELECTION", "CONFIRMED_DECISION_V1"] } } });
    if (!pattern) throw new Error("Reglan hefur breyst eða aðgang vantar. Endurhlaðið listanum.");
    let value = ruleRecord(pattern.valueData);
    let targetAccountId = pattern.targetAccountId;
    if (input.action === "CORRECT") {
      const accounts = await tx.account.findMany({ where: { companyId, isActive: true } });
      if (pattern.decisionRole === "VAT_DEDUCTION") {
        if (typeof input.percent !== "number" || !Number.isFinite(input.percent) || input.percent < 0 || input.percent > 100)
          throw new Error("Frádráttarhlutfall þarf að vera 0–100%.");
        const non = accounts.find(a => a.number === input.nonDeductibleAccount && isCostAccount(a));
        if (input.percent < 100 && !non) throw new Error("Veljið kostnaðarreikning fyrir ófrádráttarbæran VSK.");
        value = { ...value, percent: input.percent, nonDeductibleAccount: non?.number ?? null };
      } else {
        const account = accounts.find(a => a.number === input.account);
        const valid = account && (pattern.decisionRole === "VAT_TREATMENT"
          ? account.type === "VAT_INPUT" || account.entryRole === "VAT_INPUT"
          : pattern.decisionRole === "SETTLEMENT_ACCOUNT" ? account.type === "ACCOUNTS_PAYABLE"
          : ["COST_ACCOUNT", "EXPENSE_ACCOUNT", "FINANCE_EXPENSE_ACCOUNT"].includes(pattern.decisionRole) && isCostAccount(account));
        if (!valid) throw new Error("Reikningslykill samræmist ekki þessari ákvörðun.");
        value = { ...value, account: account.number, ...(pattern.patternType === "ACCOUNT_SELECTION" ? { accountNumber: account.number } : {}) };
        if (pattern.patternType === "ACCOUNT_SELECTION") targetAccountId = account.id;
      }
    }
    const next = await tx.accountingPattern.update({ where: { id: pattern.id }, data: {
      status: input.action === "REVOKE" ? "REVOKED" : "ACTIVE", valueData: value as Prisma.InputJsonObject,
      targetAccountId, matchData: { ...ruleRecord(pattern.matchData), learningVersion: 2, manualDecision: true },
      lastConfirmedById: user.id, lastConfirmedAt: new Date(),
    } });
    await tx.accountingPatternEvidence.create({ data: { patternId: pattern.id, userId: user.id,
      action: input.action === "REVOKE" ? "REJECTED" : "CORRECTED",
      beforeData: { value: pattern.valueData, status: pattern.status, updatedAt: pattern.updatedAt.toISOString() },
      afterData: { value: next.valueData, status: next.status, reason: input.reason.trim() },
    } });
    await tx.auditEvent.create({ data: { companyId, userId: user.id, entityType: "AccountingPattern", entityId: pattern.id,
      action: input.action === "REVOKE" ? "REVOKE_ACCOUNTING_RULE" : "CORRECT_ACCOUNTING_RULE", source: "USER",
      description: input.reason.trim(), metadata: { before: pattern.valueData, after: next.valueData, status: next.status } } });
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
  revalidatePath("/fylgiskjol", "layout");
}
