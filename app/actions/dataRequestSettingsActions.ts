"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import {
  getCompanyAccess,
  getEffectiveUser,
} from "@/lib/core/access-control";

export async function saveCompanyDataRequestSettings(
  formData: FormData
) {
  const user = await getEffectiveUser();
  const companyId = Number(formData.get("companyId"));

  if (!user || !Number.isSafeInteger(companyId) || companyId <= 0) {
    throw new Error("Ógild beiðni.");
  }

  if (user.role !== "ADMIN") {
    const access = await getCompanyAccess(companyId);

    if (!access.allowed || !access.canManageCompanySettings) {
      throw new Error("Þú hefur ekki heimild til að breyta stillingum.");
    }
  }

  const recipientValue = String(
    formData.get("recipientUserId") ?? ""
  ).trim();

  const recipientUserId = recipientValue
    ? Number(recipientValue)
    : null;

  if (
    recipientUserId !== null &&
    (!Number.isSafeInteger(recipientUserId) || recipientUserId <= 0)
  ) {
    throw new Error("Ógildur viðtakandi.");
  }

  function checklist(key: string): string {
    const value = String(formData.get(key) ?? "")
      .replace(/\r\n/g, "\n")
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean)
      .join("\n");

    if (value.length > 20000) {
      throw new Error("Gagnalisti er of langur.");
    }

    return value;
  }

  const data = {
    recipientUserId,
    vatChecklist: checklist("vatChecklist"),
    payrollChecklist: checklist("payrollChecklist"),
    annualChecklist: checklist("annualChecklist"),
    otherChecklist: checklist("otherChecklist"),
    automaticReminders: false,
  };

  await prisma.$transaction(async (tx) => {
    const company = await tx.company.findUnique({
      where: { id: companyId },
      select: { isActive: true },
    });

    if (!company?.isActive) {
      throw new Error("Fyrirtæki er ekki virkt.");
    }

    if (recipientUserId !== null) {
      const membership = await tx.userCompany.findFirst({
        where: {
          companyId,
          userId: recipientUserId,
          isActive: true,
          user: { isActive: true },
        },
        select: { userId: true },
      });

      if (!membership) {
        throw new Error("Viðtakandi tengist ekki fyrirtækinu.");
      }
    }

    await tx.companyDataRequestSettings.upsert({
      where: { companyId },
      create: { companyId, ...data },
      update: data,
    });
  });

  revalidatePath(`/fyrirtaeki/${companyId}`);
  revalidatePath("/verkefni");
  redirect(`/fyrirtaeki/${companyId}?dataRequestSaved=1`);
}
