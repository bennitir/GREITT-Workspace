import { randomUUID } from "node:crypto";
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@/app/generated/prisma/client";
import { effectiveBookkeepingCapabilities } from "@/lib/core/bookkeeping-access-policy";

export type ReceiptAiPurpose = "READ" | "INSIGHT";
export type ReceiptAiContext = {
  receiptId: number; companyId: number; userId: number | null;
  purpose: ReceiptAiPurpose; sourceHash: string | null;
  policyVersion: number; consentId: number | null; attemptId: string;
};
export class ReceiptAiBlocked extends Error {
  constructor(public mode: string = "OFF") {
    super(mode === "ASK" ? "AI bíður ákvörðunar bókara." : mode === "OFF" ? "AI við fylgiskjöl er óvirkt." : "AI-vinnsla stöðvuð: heimild, frumskjal eða stilling hefur breyst, eða aðgerð hefur þegar hafist. Athugaðu stöðu áður en þú reynir aftur.");
  }
}
export async function lockReceiptAiPolicy(tx: Prisma.TransactionClient, companyId: number) {
  // Serializes policy changes and the start of EACH external operation, not its network wait.
  await tx.$queryRaw`SELECT id FROM "Company" WHERE id = ${companyId} FOR UPDATE`;
}
async function assertUser(tx: Prisma.TransactionClient, userId: number | null, companyId: number) {
  if (userId === null) return; // Automatic work still requires AUTO below.
  const user = await tx.user.findUnique({ where: { id: userId }, select: { role: true, isActive: true } });
  if (!user?.isActive) throw new ReceiptAiBlocked("ACCESS");
  if (user.role === "ADMIN") return;
  const access = await tx.userCompany.findUnique({ where: { userId_companyId: { userId, companyId } } });
  if (!access?.isActive || !effectiveBookkeepingCapabilities(access).canPrepareBookkeeping) throw new ReceiptAiBlocked("ACCESS");
}
export async function getReceiptAiPolicy(companyId: number) {
  const setting = await prisma.companyBookkeepingSettings.findUnique({ where: { companyId } });
  return { mode: setting?.receiptAiMode ?? "OFF", version: setting?.receiptAiPolicyVersion ?? 0 };
}
export async function createReceiptAiConsent(receiptId: number, companyId: number, userId: number, purpose: ReceiptAiPurpose) {
  return prisma.$transaction(async tx => {
    await lockReceiptAiPolicy(tx, companyId);
    await assertUser(tx, userId, companyId);
    const receipt = await tx.receipt.findFirstOrThrow({ where: { id: receiptId, companyId } });
    const policy = await tx.companyBookkeepingSettings.findUnique({ where: { companyId } });
    if (!policy || policy.receiptAiMode === "OFF") throw new ReceiptAiBlocked();
    const event = await tx.auditEvent.create({ data: {
      companyId, userId, entityType: "Receipt", entityId: receiptId, action: "RECEIPT_AI_CONSENT", source: "USER",
      description: "Bókari heimilaði eina AI-vinnslu og mögulegan kostnað.",
      metadata: { purpose, sourceHash: receipt.fileHash ?? receipt.sourceTextHash, policyVersion: policy.receiptAiPolicyVersion },
    } });
    return event.id;
  });
}
export async function prepareReceiptAiContext(receiptId: number, purpose: ReceiptAiPurpose, userId: number | null, consentId: number | null = null): Promise<ReceiptAiContext> {
  const receipt = await prisma.receipt.findUniqueOrThrow({ where: { id: receiptId } });
  const policy = await getReceiptAiPolicy(receipt.companyId);
  if (policy.mode === "OFF" || (policy.mode === "ASK" && !consentId)) throw new ReceiptAiBlocked(policy.mode);
  return { receiptId, companyId: receipt.companyId, userId, purpose, sourceHash: receipt.fileHash ?? receipt.sourceTextHash,
    policyVersion: policy.version, consentId, attemptId: randomUUID() };
}
export async function runReceiptAiOperation<T>(context: ReceiptAiContext, phase: "UPLOAD" | "RESPONSE", operation: () => Promise<T>): Promise<T> {
  await prisma.$transaction(async tx => {
    await lockReceiptAiPolicy(tx, context.companyId);
    const policy = await tx.companyBookkeepingSettings.findUnique({ where: { companyId: context.companyId } });
    if (!policy || policy.receiptAiMode === "OFF") throw new ReceiptAiBlocked();
    if (policy.receiptAiPolicyVersion !== context.policyVersion) throw new ReceiptAiBlocked("POLICY_CHANGED");
    await assertUser(tx, context.userId, context.companyId);
    const receipt = await tx.receipt.findFirst({ where: { id: context.receiptId, companyId: context.companyId } });
    if (!receipt || (receipt.fileHash ?? receipt.sourceTextHash) !== context.sourceHash) throw new ReceiptAiBlocked("SOURCE_CHANGED");
    if (policy.receiptAiMode === "ASK" && !context.consentId) throw new ReceiptAiBlocked("ASK");
    if (context.consentId) {
      const consent = await tx.auditEvent.findFirst({ where: { id: context.consentId, companyId: context.companyId,
        userId: context.userId, entityType: "Receipt", entityId: context.receiptId, action: "RECEIPT_AI_CONSENT" } });
      const data = consent?.metadata as Record<string, unknown> | null;
      if (!context.userId || !data || data.purpose !== context.purpose || data.sourceHash !== context.sourceHash || data.policyVersion !== context.policyVersion || Date.now() - consent!.createdAt.getTime() > 30 * 60_000) throw new ReceiptAiBlocked("CONSENT");
      const used = await tx.auditEvent.findFirst({ where: { companyId: context.companyId, action: { in: ["RECEIPT_AI_RESPONSE", "RECEIPT_AI_UPLOAD"] },
        metadata: { path: ["consentId"], equals: context.consentId } } });
      const usedData = used?.metadata as Record<string, unknown> | null;
      if (used && (used.action === "RECEIPT_AI_RESPONSE" || usedData?.attemptId !== context.attemptId || phase === "UPLOAD")) throw new ReceiptAiBlocked("CONSENT_USED");
    }
    const started = await tx.auditEvent.findFirst({ where: { companyId: context.companyId, action: `RECEIPT_AI_${phase}`,
      metadata: { path: ["attemptId"], equals: context.attemptId } } });
    if (started) throw new ReceiptAiBlocked("ALREADY_STARTED");
    await tx.auditEvent.create({ data: { companyId: context.companyId, userId: context.userId, entityType: "Receipt", entityId: context.receiptId,
      action: `RECEIPT_AI_${phase}`, description: "Ytri AI-aðgerð heimiluð; niðurstaða/kostnaður kann að vera óstaðfestur.",
      metadata: { ...context, phase } } });
  });
  // This operation has now started. A later OFF stops the NEXT operation, never promises to undo cost.
  return operation();
}
