"use server";

import { revalidatePath } from "next/cache";

import { prisma } from "@/lib/prisma";
import { getEffectiveUser } from "@/lib/core/access-control";
import { lockReceiptAiPolicy } from "@/lib/receipts/ai-policy";

const PREPARATION_MODES = new Set(["AI", "MANUAL", "HYBRID"]);
const COMPLETION_MODES = new Set(["MANUAL_CONFIRMATION", "AUTO_BOOK"]);

export async function saveCompanyBookkeepingSettings(formData: FormData) {
  const user = await getEffectiveUser();
  if (!user || user.role !== "ADMIN") {
    throw new Error("Þú hefur ekki heimild til að breyta þessum stillingum.");
  }

  const companyId = Number(formData.get("companyId"));
  if (!Number.isInteger(companyId)) {
    throw new Error("Ógilt fyrirtæki.");
  }

  const preparationMode = String(formData.get("preparationMode") ?? "HYBRID");
  const completionMode = String(formData.get("completionMode") ?? "MANUAL_CONFIRMATION");
  const receiptAiMode = String(formData.get("receiptAiMode") ?? "OFF");
  if (receiptAiMode !== "OFF" && receiptAiMode !== "ASK" && receiptAiMode !== "AUTO") throw new Error("Ógild AI-stilling.");

  if (!PREPARATION_MODES.has(preparationMode)) {
    throw new Error("Ógild vinnuleið.");
  }
  if (!COMPLETION_MODES.has(completionMode)) {
    throw new Error("Ógild lokastilling bókunar.");
  }

  const data = {
    preparationMode,
    requireReviewBeforeBooking: formData.get("requireReviewBeforeBooking") === "on",
    requireReconciliationBeforeBooking:
      formData.get("requireReconciliationBeforeBooking") === "on",
    requireApprovalBeforeBooking: formData.get("requireApprovalBeforeBooking") === "on",
    completionMode,
  };

  await prisma.$transaction(async tx => {
    await lockReceiptAiPolicy(tx, companyId);
    const previous = await tx.companyBookkeepingSettings.findUnique({ where: { companyId } });
    const version = (previous?.receiptAiPolicyVersion ?? 0) + (previous?.receiptAiMode !== receiptAiMode ? 1 : 0);
    await tx.companyBookkeepingSettings.upsert({
      where: { companyId },
      create: { companyId, ...data, receiptAiMode, receiptAiPolicyVersion: version },
      update: { ...data, receiptAiMode, receiptAiPolicyVersion: version },
    });
    if (previous?.receiptAiMode !== receiptAiMode) await tx.auditEvent.create({ data: {
      companyId, userId: user.id, entityType: "Company", entityId: companyId, action: "RECEIPT_AI_POLICY_CHANGED", source: "USER",
      beforeData: { mode: previous?.receiptAiMode ?? "OFF" }, afterData: { mode: receiptAiMode, version },
      description: "AI-stilling fylgiskjala og tengdrar Innsýnar breytt.",
    } });
    // Heldur eldri receiptEntryMode samstilltu meðan gamli kóðinn notar það enn.
    await tx.company.update({
      where: { id: companyId },
      data: { receiptEntryMode: preparationMode },
    });
  });

  revalidatePath(`/stjornbord/fyrirtaeki/${companyId}`);
  revalidatePath("/bókhald");
  revalidatePath("/bokhald");
  revalidatePath("/fylgiskjol");
}
