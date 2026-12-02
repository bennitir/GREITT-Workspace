"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getCompanyAccess, getEffectiveUser } from "@/lib/core/access-control";
import { messagesText } from "@/lib/i18n/messages";
import { prisma } from "@/lib/prisma";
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

  const recipientAccess = await prisma.userCompany.findUnique({
    where: { userId_companyId: { userId: recipientUserId, companyId } },
    include: { user: { select: { isActive: true, email: true } } },
  });
  if (!recipientAccess?.isActive || !recipientAccess.user.isActive) throw new Error(t.inactiveRecipient);

  const company = await prisma.company.findUniqueOrThrow({
    where: { id: companyId },
    select: { name: true },
  });

  const emailRequested =
    recipientAccess.emailNotificationsEnabled &&
    Boolean(recipientAccess.user.email?.trim());

  const requestToken = clean(formData.get("requestToken"));

  if (taskId !== null &&
      !/^[0-9a-f-]{36}$/i.test(requestToken)) {
    throw new Error("Ógildur sendingarlykill.");
  }

  const requestKey = taskId === null
    ? null
    : `manual:${companyId}:${taskId}:${user.id}:${requestToken}`;

  const message = await prisma.$transaction(async (tx) => {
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

    return tx.companyMessage.create({
      data: {
        companyId,
        recipientUserId,
        createdByUserId: user.id,
        subject,
        body,
        taskId,
        requestKind: taskId === null ? null : "MANUAL",
        requestKey,
        emailDeliveryStatus: emailRequested
          ? "PENDING"
          : "NOT_REQUESTED",
        emailRecipient: emailRequested
          ? recipientAccess.user.email
          : null,
      },
    });
  });

  if (emailRequested && message.emailRecipient) {
    if (process.env.VERCEL_ENV === "production" &&
        process.env.GLOGGT_MESSAGE_EMAIL_ENABLED === "true" &&
        (
          process.env.GLOGGT_MESSAGE_EMAIL_MODE === "LIVE" ||
          (
            process.env.GLOGGT_MESSAGE_EMAIL_MODE === "TEST" &&
            Boolean(process.env.GLOGGT_MESSAGE_EMAIL_TEST_RECIPIENT?.trim()) &&
            message.emailRecipient.trim().toLowerCase() ===
              process.env.GLOGGT_MESSAGE_EMAIL_TEST_RECIPIENT?.trim().toLowerCase()
          )
        )) {

      await prisma.companyMessage.update({
        where: { id: message.id },
        data: {
          emailAttemptedAt: new Date(),
          emailDeliveryStatus: "UNKNOWN",
        },
      });

      let result: Awaited<ReturnType<typeof sendCompanyMessageEmail>> | null = null;

      try {
        result = await sendCompanyMessageEmail({
          email: message.emailRecipient,
          companyName: company.name,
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
  }
  revalidatePath("/");
  revalidatePath("/verkefni");
  revalidatePath("/skilabod");
  redirect("/skilabod?box=sent");
}

async function getOwnedMessage(messageId: number, userId: number) {
  return prisma.companyMessage.findFirst({ where: { id: messageId, recipientUserId: userId }, select: { id: true } });
}

export async function markCompanyMessageRead(messageId: number) {
  const user = await getEffectiveUser();
  if (!user) redirect("/innskraning");
  const t = await currentMessageText(user.id);
  if (!await getOwnedMessage(messageId, user.id)) throw new Error(t.messageNotFound);
  await prisma.companyMessage.update({ where: { id: messageId }, data: { readAt: new Date() } });
  revalidatePath("/"); revalidatePath("/skilabod");
}

export async function markCompanyMessageUnread(messageId: number) {
  const user = await getEffectiveUser();
  if (!user) redirect("/innskraning");
  const t = await currentMessageText(user.id);
  if (!await getOwnedMessage(messageId, user.id)) throw new Error(t.messageNotFound);
  await prisma.companyMessage.update({ where: { id: messageId }, data: { readAt: null } });
  revalidatePath("/"); revalidatePath("/skilabod");
}

export async function archiveCompanyMessage(messageId: number) {
  const user = await getEffectiveUser();
  if (!user) redirect("/innskraning");
  const t = await currentMessageText(user.id);
  if (!await getOwnedMessage(messageId, user.id)) throw new Error(t.messageNotFound);
  await prisma.companyMessage.update({ where: { id: messageId }, data: { archivedAt: new Date(), trashedAt: null, readAt: new Date() } });
  revalidatePath("/"); revalidatePath("/skilabod");
}

export async function restoreCompanyMessage(messageId: number) {
  const user = await getEffectiveUser();
  if (!user) redirect("/innskraning");
  const t = await currentMessageText(user.id);
  if (!await getOwnedMessage(messageId, user.id)) throw new Error(t.messageNotFound);
  await prisma.companyMessage.update({ where: { id: messageId }, data: { archivedAt: null, trashedAt: null } });
  revalidatePath("/"); revalidatePath("/skilabod");
}

export async function trashCompanyMessage(messageId: number) {
  const user = await getEffectiveUser();
  if (!user) redirect("/innskraning");
  const t = await currentMessageText(user.id);
  if (!await getOwnedMessage(messageId, user.id)) throw new Error(t.messageNotFound);
  await prisma.companyMessage.update({ where: { id: messageId }, data: { trashedAt: new Date(), archivedAt: null, readAt: new Date() } });
  revalidatePath("/"); revalidatePath("/skilabod");
}
