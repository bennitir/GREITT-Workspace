"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getCompanyAccess, getEffectiveUser } from "@/lib/core/access-control";
import { messagesText } from "@/lib/i18n/messages";
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@/app/generated/prisma/client";
import { effectiveBookkeepingCapabilities } from "@/lib/core/bookkeeping-access-policy";
import { sendCompanyMessageEmail } from "@/lib/email";

function clean(value: FormDataEntryValue | null) { return String(value ?? "").trim(); }

async function currentMessageText(userId: number) {
  const settings = await prisma.userSettings.findUnique({ where: { userId }, select: { interfaceLanguage: true } });
  return messagesText(settings?.interfaceLanguage ?? "is");
}

export async function createCompanyMessage(formData: FormData) {
  return sendMessage(formData, null);
}

export async function createTaskDataRequestMessage(
  taskId: number,
  formData: FormData,
) {
  if (!Number.isSafeInteger(taskId) || taskId <= 0) {
    throw new Error("Ógilt verkefni.");
  }

  return sendMessage(formData, taskId);
}

async function sendMessage(
  formData: FormData,
  taskId: number | null,
) {
  const user = await getEffectiveUser();
  if (!user) redirect("/innskraning");
  const t = await currentMessageText(user.id);
  const companyId = Number(formData.get("companyId"));
  const recipientUserId = Number(formData.get("recipientUserId"));
  const subject = clean(formData.get("subject"));
  const body = clean(formData.get("body"));
  if (!Number.isInteger(companyId) || companyId <= 0) throw new Error(t.invalidCompany);
  if (!Number.isInteger(recipientUserId) || recipientUserId <= 0) throw new Error(t.chooseRecipient);
  if (!subject || !body) throw new Error(t.subjectBodyRequired);

  const access = await getCompanyAccess(companyId);
  if (!access.allowed || !(user.role === "ADMIN" || access.canWrite)) throw new Error(t.noSendPermission);

  const requestToken = clean(formData.get("requestToken"));

  if (taskId !== null &&
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(requestToken)) {
    throw new Error("Ógildur sendingarlykill.");
  }

  const requestKey = taskId === null
    ? null
    : `manual:${companyId}:${taskId}:${user.id}:${requestToken}`;

  const save = (reuseOnly = false) => prisma.$transaction(async (tx) => {
    // Fresh authorization in the write transaction, with the existing policy.
    const sender = await tx.user.findUnique({ where: { id: user.id } });
    const senderAccess = await tx.userCompany.findUnique({
      where: { userId_companyId: { userId: user.id, companyId } },
    });
    if (!sender?.isActive || (sender.role !== "ADMIN" &&
        (!senderAccess?.isActive ||
         !Object.values(effectiveBookkeepingCapabilities(senderAccess)).some(Boolean)))) {
      throw new Error(t.noSendPermission);
    }
    const company = await tx.company.findUnique({ where: { id: companyId } });
    if (!company?.isActive) throw new Error(t.invalidCompany);
    const recipientAccess = await tx.userCompany.findUnique({
      where: { userId_companyId: { userId: recipientUserId, companyId } },
      include: { user: { select: { isActive: true, email: true } } },
    });
    if (!recipientAccess?.isActive || !recipientAccess.user.isActive) throw new Error(t.inactiveRecipient);
    const previous = requestKey
      ? await tx.companyMessage.findUnique({ where: { requestKey } }) : null;
    if (previous) {
      if (previous.companyId !== companyId || previous.taskId !== taskId ||
          previous.createdByUserId !== user.id || previous.recipientUserId !== recipientUserId ||
          previous.subject !== subject || previous.body !== body || previous.requestKind !== "MANUAL") {
        throw new Error("Sendingarlykill tilheyrir annarri beiðni. Endurhladdu síðunni.");
      }
      return { message: previous, created: false, companyName: company.name };
    }
    if (reuseOnly) throw new Error("Ekki tókst að staðfesta fyrri sendingu.");
    if (taskId !== null) {
      const task = await tx.companyTask.findFirst({
        where: {
          id: taskId,
          companyId,
          status: "OPEN",
          dataRequestStatus: {
            in: ["REQUESTED", "NEEDS_MORE"],
          },
          company: { isActive: true },
        },
        select: { id: true },
      });

      if (!task) {
        throw new Error("Verkefni er ekki opið fyrir innköllun.");
      }

      const settings =
        await tx.companyDataRequestSettings.findUnique({
          where: { companyId },
          select: { recipientUserId: true },
        });

      if (settings?.recipientUserId !== recipientUserId) {
        throw new Error("Viðtakandi hefur breyst. Endurhladdu síðunni.");
      }
    }

    const emailRecipient = recipientAccess.user.email?.trim() || null;
    let emailError: string | null = null;
    if (!recipientAccess.emailNotificationsEnabled) emailError = "Tölvupósttilkynningar viðtakanda eru óvirkar.";
    else if (!emailRecipient) emailError = "Netfang viðtakanda vantar.";
    else if (process.env.VERCEL_ENV !== "production" ||
             process.env.GLOGGT_MESSAGE_EMAIL_ENABLED !== "true" ||
             !process.env.RESEND_API_KEY?.trim()) emailError = "Tölvupóstþjónusta er óvirk í þessu umhverfi.";
    else if (process.env.GLOGGT_MESSAGE_EMAIL_MODE === "TEST") {
      if (!process.env.GLOGGT_MESSAGE_EMAIL_TEST_RECIPIENT?.trim() ||
          emailRecipient.toLowerCase() !== process.env.GLOGGT_MESSAGE_EMAIL_TEST_RECIPIENT.trim().toLowerCase()) {
        emailError = "TEST-hamur leyfir ekki tölvupóst til þessa viðtakanda.";
      }
    } else if (process.env.GLOGGT_MESSAGE_EMAIL_MODE !== "LIVE") {
      emailError = "Tölvupóstsendingar eru ekki virkjaðar í þessum ham.";
    }
    const message = await tx.companyMessage.create({
      data: {
        companyId, recipientUserId, createdByUserId: user.id, subject, body, taskId,
        requestKind: taskId === null ? null : "MANUAL", requestKey,
        emailDeliveryStatus: emailError ? "NOT_REQUESTED" : "PENDING",
        emailRecipient: recipientAccess.emailNotificationsEnabled ? emailRecipient : null,
        emailError,
      },
    });
    return { message, created: true, companyName: company.name };
  }, { isolationLevel: "Serializable" });

  let saved;
  try {
    saved = await save();
  } catch (error) {
    // A concurrent winner can only be reused, never sent again. PostgreSQL
    // may report a serialization conflict instead of a unique-key conflict.
    if (!requestKey || !error || typeof error !== "object" ||
        !("code" in error) || !["P2002", "P2034"].includes(String(error.code))) throw error;
    saved = await save(true);
  }
  const { message } = saved;
  if (saved.created && message.emailDeliveryStatus === "PENDING" && message.emailRecipient) {
      await prisma.companyMessage.update({
        where: { id: message.id },
        data: {
          emailAttemptedAt: new Date(),
          emailDeliveryStatus: "UNKNOWN",
          emailError: "Móttaka hjá póstþjónustu er óstaðfest. Engin sjálfvirk endursending.",
        },
      });

      let result: Awaited<ReturnType<typeof sendCompanyMessageEmail>> | null = null;

      try {
        result = await sendCompanyMessageEmail({
          email: message.emailRecipient,
          companyName: saved.companyName,
          subject,
          body,
          messageId: message.id,
        });
      } catch {
        await prisma.companyMessage.update({
          where: { id: message.id },
          data: {
            emailDeliveryStatus: "UNKNOWN",
            emailError: "Sendingarbeiðni ekki staðfest.",
          },
        });
      }

      if (result) {
        await prisma.companyMessage.update({
          where: { id: message.id },
          data: {
            emailDeliveryStatus: "ACCEPTED",
            emailProviderMessageId: result.providerMessageId,
            emailAcceptedAt: result.acceptedAt,
            emailError: null,
          },
        });
      }
  }
  revalidatePath("/");
  revalidatePath("/verkefni");
  revalidatePath("/skilabod");
  if (taskId !== null) {
    revalidatePath(`/verkefni/${taskId}`);
    redirect(`/verkefni/${taskId}?messageId=${message.id}`);
  }
  redirect("/skilabod?box=sent");
}

function ownedMessageWhere(messageId: number, userId: number): Prisma.CompanyMessageWhereInput {
  return {
    id: messageId, recipientUserId: userId,
    recipient: { isActive: true },
    company: { isActive: true, users: { some: { userId, isActive: true } } },
  };
}

async function getOwnedMessage(messageId: number, userId: number) {
  const message = await prisma.companyMessage.findFirst({
    where: ownedMessageWhere(messageId, userId), select: { id: true, companyId: true },
  });
  if (!message || !(await getCompanyAccess(message.companyId)).allowed) return null;
  return message;
}

async function updateOwnedMessage(messageId: number, userId: number, data: Prisma.CompanyMessageUpdateManyMutationInput, notFound: string) {
  if (!await getOwnedMessage(messageId, userId)) throw new Error(notFound);
  // Repeat active membership and recipient checks atomically in the mutation.
  const result = await prisma.companyMessage.updateMany({ where: ownedMessageWhere(messageId, userId), data });
  if (result.count !== 1) throw new Error(notFound);
}

export async function markCompanyMessageRead(messageId: number) {
  const user = await getEffectiveUser();
  if (!user) redirect("/innskraning");
  const t = await currentMessageText(user.id);
  await updateOwnedMessage(messageId, user.id, { readAt: new Date() }, t.messageNotFound);
  revalidatePath("/"); revalidatePath("/skilabod");
}

export async function markCompanyMessageUnread(messageId: number) {
  const user = await getEffectiveUser();
  if (!user) redirect("/innskraning");
  const t = await currentMessageText(user.id);
  await updateOwnedMessage(messageId, user.id, { readAt: null }, t.messageNotFound);
  revalidatePath("/"); revalidatePath("/skilabod");
}

export async function archiveCompanyMessage(messageId: number) {
  const user = await getEffectiveUser();
  if (!user) redirect("/innskraning");
  const t = await currentMessageText(user.id);
  await updateOwnedMessage(messageId, user.id, { archivedAt: new Date(), trashedAt: null, readAt: new Date() }, t.messageNotFound);
  revalidatePath("/"); revalidatePath("/skilabod");
}

export async function restoreCompanyMessage(messageId: number) {
  const user = await getEffectiveUser();
  if (!user) redirect("/innskraning");
  const t = await currentMessageText(user.id);
  await updateOwnedMessage(messageId, user.id, { archivedAt: null, trashedAt: null }, t.messageNotFound);
  revalidatePath("/"); revalidatePath("/skilabod");
}

export async function trashCompanyMessage(messageId: number) {
  const user = await getEffectiveUser();
  if (!user) redirect("/innskraning");
  const t = await currentMessageText(user.id);
  await updateOwnedMessage(messageId, user.id, { trashedAt: new Date(), archivedAt: null, readAt: new Date() }, t.messageNotFound);
  revalidatePath("/"); revalidatePath("/skilabod");
}
