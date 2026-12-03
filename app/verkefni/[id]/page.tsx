import { randomUUID } from "node:crypto";
import { createTaskDataRequestMessage } from "@/app/actions/messageActions";
import Link from "next/link";
import { redirect } from "next/navigation";
import TaskDataRequestFields from "@/components/tasks/TaskDataRequestFields";
import TaskScheduleFields from "@/components/tasks/TaskScheduleFields";
import {
  markTaskDataSubmitted,
  reviewTaskData,
  updateCompanyTask,
} from "@/app/actions/taskActions";
import { getCompanyAccess, getEffectiveUser } from "@/lib/core/access-control";
import { tasksText } from "@/lib/i18n/tasks";
import { getTaskDataReminderCopy } from "@/lib/core/task-reminder-copy";
import { prisma } from "@/lib/prisma";

function dateValue(date: Date | null) {
  if (!date) return "";
  return `${String(date.getDate()).padStart(2, "0")}.${String(date.getMonth() + 1).padStart(2, "0")}.${date.getFullYear()}`;
}

export default async function TaskEditPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ messageId?: string }> }) {
  const user = await getEffectiveUser();
  if (!user) redirect("/innskraning");
  const { id } = await params;
  const taskId = Number(id);
  if (!Number.isInteger(taskId)) redirect("/verkefni");

  const task = await prisma.companyTask.findUnique({
    where: { id: taskId },
    include: {
      company: { select: { name: true } },
      clientSubmittedBy: { select: { name: true } },
      dataReviewedBy: { select: { name: true } },
    },
  });
  if (!task) redirect("/verkefni");

  const access = await getCompanyAccess(task.companyId);
  if (!access.allowed) redirect("/fyrirtaeki");
  const settings = await prisma.userSettings.findUnique({
    where: { userId: user.id },
    select: { interfaceLanguage: true },
  });
  const interfaceLanguage = settings?.interfaceLanguage ?? "is";
  const t = tasksText(interfaceLanguage);
  const mayEdit = user.role === "ADMIN" || access.canWrite;
  const mayReviewData =
    user.role === "ADMIN" ||
    access.canPrepareBookkeeping ||
    access.canReviewBookkeeping ||
    access.canManageCompanySettings;
  const hasDataRequest = task.dataRequestStatus !== "NONE";
  const baseReminderCopy = hasDataRequest
    ? getTaskDataReminderCopy(task, interfaceLanguage)
    : null;

  const requestSettings = hasDataRequest && mayEdit
    ? await prisma.companyDataRequestSettings.findUnique({
        where: { companyId: task.companyId },
        select: {
          recipientUserId: true,
          vatChecklist: true,
          payrollChecklist: true,
        },
      })
    : null;

  const requestRecipient = requestSettings?.recipientUserId
    ? await prisma.userCompany.findUnique({
        where: {
          userId_companyId: {
            userId: requestSettings.recipientUserId,
            companyId: task.companyId,
          },
        },
        select: {
          userId: true,
          isActive: true,
          emailNotificationsEnabled: true,
          user: {
            select: {
              name: true,
              email: true,
              isActive: true,
            },
          },
        },
      })
    : null;

  const validRequestRecipient =
    requestRecipient?.isActive && requestRecipient.user.isActive
      ? requestRecipient
      : null;

  const requestHistory = mayEdit
    ? await prisma.companyMessage.findMany({
        where: {
          companyId: task.companyId,
          taskId: task.id,
        },
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          subject: true,
          body: true,
          createdAt: true,
          requestKind: true,
          emailDeliveryStatus: true,
          emailRecipient: true,
          emailAcceptedAt: true,
          emailError: true,
          recipient: {
            select: { name: true },
          },
          createdBy: {
            select: { name: true },
          },
        },
        take: 100,
      })
    : [];

  const confirmationId = Number((await searchParams).messageId);
  const confirmation = mayEdit && Number.isSafeInteger(confirmationId) && confirmationId > 0
    ? await prisma.companyMessage.findFirst({
        where: { id: confirmationId, companyId: task.companyId, taskId: task.id, createdByUserId: user.id, requestKind: "MANUAL" },
        select: { emailDeliveryStatus: true, emailError: true },
      }) : null;

  const historyDate = new Intl.DateTimeFormat("is-IS", {
    timeZone: "Atlantic/Reykjavik",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });

  const deliveryLabels: Record<string, string> = {
    NOT_REQUESTED: "Aðeins innri skilaboð",
    PENDING: "Tölvupóstsending bíður",
    ACCEPTED: "Tekið við hjá póstþjónustu",
    FAILED: "Tölvupóstsending mistókst",
    UNKNOWN: "Tölvupóstsending óstaðfest",
  };

  const checklist =
    task.taskType === "VAT"
      ? requestSettings?.vatChecklist ?? ""
      : task.taskType === "PAYROLL"
        ? requestSettings?.payrollChecklist ?? ""
        : "";

  const checklistLines = checklist
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  const reminderCopy = baseReminderCopy
    ? {
        ...baseReminderCopy,
        body: [
          baseReminderCopy.body,
          ...(checklistLines.length
            ? [
                "",
                "Gögn sem óskað er eftir:",
                ...checklistLines.map((line) => `- ${line}`),
              ]
            : []),
        ].join("\n"),
      }
    : null;
  const fmt = new Intl.DateTimeFormat(settings?.interfaceLanguage === "en" ? "en-GB" : "is-IS");

  const dataStatus =
    task.dataRequestStatus === "REQUESTED"
      ? t.dataRequested
      : task.dataRequestStatus === "CLIENT_SUBMITTED"
        ? t.dataSubmitted
        : task.dataRequestStatus === "ACCEPTED"
          ? t.dataAccepted
          : task.dataRequestStatus === "NEEDS_MORE"
            ? t.dataNeedsMore
            : t.dataNotRequested;

  return (
    <main className="min-h-screen bg-slate-100 p-6 md:p-10">
      <div className="mx-auto max-w-4xl">
        <div className="flex justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold">{mayEdit ? t.editTask : task.title}</h1>
            <p className="mt-1 text-slate-600">{task.company.name}</p>
          </div>
          <Link href="/verkefni" className="font-semibold text-blue-700">← {t.backTasks}</Link>
        </div>

        {confirmation && (
          <div role="status" className="mt-6 rounded-lg border border-emerald-300 bg-emerald-50 p-4">
            <p className="font-semibold">Innköllun er vistuð í GLÖGGT.</p>
            <p>Tölvupóstur: {deliveryLabels[confirmation.emailDeliveryStatus] ?? confirmation.emailDeliveryStatus}.</p>
            {confirmation.emailError && <p>{confirmation.emailError}</p>}
          </div>
        )}

        {hasDataRequest && (
          <section className="mt-8 rounded-2xl border border-blue-200 bg-blue-50 p-6 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-blue-700">{t.dataRequest}</p>
                <h2 className="mt-1 text-xl font-bold text-slate-900">{dataStatus}</h2>
                {reminderCopy && (
                  <div className="mt-4 rounded-xl border border-blue-200 bg-white/80 p-4">
                    <p className="font-semibold text-slate-900">{reminderCopy.title}</p>
                    <p className="mt-1 whitespace-pre-wrap text-sm text-slate-700">{reminderCopy.body}</p>
                  </div>
                )}
                {task.dataDueAt && <p className="mt-2 text-sm text-slate-700">{t.dataDue}: {fmt.format(task.dataDueAt)}</p>}
                {task.reminderStartAt && <p className="text-sm text-slate-600">{t.reminderStart}: {fmt.format(task.reminderStartAt)}</p>}
                {task.clientSubmittedAt && (
                  <p className="mt-2 text-sm text-slate-600">
                    {t.submittedAt}: {fmt.format(task.clientSubmittedAt)}{task.clientSubmittedBy ? ` · ${task.clientSubmittedBy.name}` : ""}
                  </p>
                )}
                {task.dataReviewedAt && (
                  <p className="text-sm text-slate-600">
                    {t.reviewedAt}: {fmt.format(task.dataReviewedAt)}{task.dataReviewedBy ? ` · ${task.dataReviewedBy.name}` : ""}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap gap-2">
                {(task.dataRequestStatus === "REQUESTED" || task.dataRequestStatus === "NEEDS_MORE") && (
                  <form action={markTaskDataSubmitted.bind(null, task.id)}>
                    <button className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white">
                      {t.confirmDataSubmitted}
                    </button>
                  </form>
                )}
                {mayReviewData && task.dataRequestStatus === "CLIENT_SUBMITTED" && (
                  <>
                    <form action={reviewTaskData.bind(null, task.id, true)}>
                      <button className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white">
                        {t.confirmDataSufficient}
                      </button>
                    </form>
                    <form action={reviewTaskData.bind(null, task.id, false)}>
                      <button className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-800">
                        {t.requestMoreData}
                      </button>
                    </form>
                  </>
                )}
              </div>
            </div>
            <p className="mt-4 text-xs text-slate-600">{t.dataWorkflowHelp}</p>
          </section>
        )}

        {mayEdit && hasDataRequest && reminderCopy &&
          task.status === "OPEN" &&
          (task.dataRequestStatus === "REQUESTED" ||
           task.dataRequestStatus === "NEEDS_MORE") && (
          <section className="mt-8 rounded-2xl border bg-white p-6 shadow-sm">
            <h2 className="text-xl font-bold">
              Innköllun gagna
            </h2>

            <p className="mt-2 text-sm text-slate-600">
              Yfirfarðu gagnalistann og bættu við sérstökum
              óskum áður en skilaboðin eru send.
              Breytingar hér breyta ekki varanlegum gagnalista.
            </p>

            {validRequestRecipient ? (
              <form action={createTaskDataRequestMessage.bind(null, task.id)}
                className="mt-4 space-y-4">

                <input type="hidden" name="requestToken"
                  value={randomUUID()} />

                <input type="hidden" name="companyId"
                  value={task.companyId} />

                <input type="hidden" name="recipientUserId"
                  value={validRequestRecipient.userId} />

                <div className="rounded-lg border bg-slate-50 p-4">
                  <p className="text-sm font-semibold">Viðtakandi</p>
                  <p>{validRequestRecipient.user.name}</p>
                  <p>{validRequestRecipient.user.email}</p>
                  <p className="mt-2 text-sm text-slate-600">
                    {validRequestRecipient.emailNotificationsEnabled
                      ? "Tölvupósttilkynningar virkar."
                      : "Tölvupósttilkynningar óvirkar - aðeins innri skilaboð."}
                  </p>
                </div>

                <label className="block text-sm font-semibold">
                  Fyrirsögn
                  <input name="subject" required
                    defaultValue={reminderCopy.title}
                    className="mt-1 w-full rounded-lg border p-3" />
                </label>

                <label className="block text-sm font-semibold">
                  Skilaboð og gagnalisti
                  <textarea name="body" required rows={16}
                    defaultValue={[
                      reminderCopy.body,
                      task.dataDueAt
                        ? `Óskuð gagnaskil: ${dateValue(task.dataDueAt)}`
                        : "",
                      task.dueAt
                        ? `Skilafrestur verkefnis: ${dateValue(task.dueAt)}`
                        : "",
                    ].filter(Boolean).join("\n\n")}
                    className="mt-1 w-full rounded-lg border p-3" />
                </label>

                <p className="text-sm text-slate-600">
                  Sent til viðtakanda samkvæmt
                  gagnaskilastillingum fyrirtækisins.
                </p>

                <Link
                  href={`/fyrirtaeki/${task.companyId}`}
                  className="block text-sm text-blue-700 underline">
                  Skoða gagnaskilastillingar
                </Link>

                <button type="submit"
                  className="rounded-lg bg-blue-700 px-4 py-2 font-semibold text-white">
                  Senda innköllun
                </button>
              </form>
            ) : (
              <div className="mt-4 rounded-lg border bg-amber-50 p-4">
                <p>Viðtakandi innköllunar hefur ekki verið valinn.</p>
                <Link
                  href={`/fyrirtaeki/${task.companyId}`}
                  className="mt-2 block text-blue-700 underline">
                  Opna fyrirtækjaspjald
                </Link>
              </div>
            )}
          </section>
        )}

        {mayEdit && (
          <section className="mt-8 rounded-2xl border bg-white p-6 shadow-sm">
            <h2 className="text-xl font-bold">
              Sendingarsaga gagnainnköllunar
            </h2>

            {requestHistory.length === 0 ? (
              <p className="mt-3 text-sm text-slate-500">
                Engin verkefnatengd innköllun hefur verið send.
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                {requestHistory.map((message) => (
                  <details key={message.id}
                    className="rounded-lg border p-4">

                    <summary className="cursor-pointer font-semibold">
                      {historyDate.format(message.createdAt)}
                      {" · "}
                      {message.requestKind === "AUTOMATIC"
                        ? "Sjálfvirk áminning"
                        : "Handvirk innköllun"}
                    </summary>

                    <div className="mt-3 space-y-2 text-sm">
                      <p><strong>Fyrirsögn:</strong> {message.subject}</p>
                      <p><strong>Sendandi:</strong> {message.createdBy.name}</p>
                      <p><strong>Viðtakandi:</strong> {message.recipient.name}</p>

                      {message.emailRecipient && (
                        <p><strong>Netfang:</strong> {message.emailRecipient}</p>
                      )}

                      <p>
                        <strong>Tölvupóstur:</strong>{" "}
                        {deliveryLabels[message.emailDeliveryStatus]
                          ?? message.emailDeliveryStatus}
                      </p>

                      {message.emailError && <p>{message.emailError}</p>}

                      {message.emailAcceptedAt && (
                        <p>
                          <strong>Samþykkt:</strong>{" "}
                          {historyDate.format(message.emailAcceptedAt)}
                        </p>
                      )}

                      <div className="whitespace-pre-wrap rounded-lg bg-slate-50 p-3">
                        {message.body}
                      </div>
                    </div>
                  </details>
                ))}
              </div>
            )}

            {requestHistory.length === 100 && (
              <p className="mt-3 text-xs text-slate-500">
                Sýnir allt að 100 nýjustu sendingar.
              </p>
            )}
          </section>
        )}

        {mayEdit ? (
          <form action={updateCompanyTask.bind(null, task.id)} className="mt-8 rounded-2xl bg-white p-6 shadow-sm">
            <div className="grid gap-4 md:grid-cols-2">
              <label className="text-sm font-medium">{t.taskTitle}<input required name="title" defaultValue={task.title} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" /></label>
              <label className="text-sm font-medium">{t.due}<input inputMode="numeric" name="dueAt" placeholder={t.dateHint} defaultValue={dateValue(task.dueAt)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" /></label>
              <label className="text-sm font-medium">{t.type}<select name="taskType" defaultValue={task.taskType} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"><option value="GENERAL">{t.general}</option><option value="TAX_FILING">{t.tax}</option><option value="PAYROLL">{t.payroll}</option><option value="VAT">{t.vat}</option><option value="DOCUMENT">{t.document}</option></select></label>
              <label className="text-sm font-medium">{t.priority}<select name="priority" defaultValue={task.priority} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"><option value="NORMAL">{t.normal}</option><option value="HIGH">{t.high}</option><option value="URGENT">{t.urgent}</option><option value="LOW">{t.low}</option></select></label>
              <label className="text-sm font-medium md:col-span-2">{t.details}<textarea name="details" rows={3} defaultValue={task.details ?? ""} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" /></label>
              <label className="text-sm font-medium">{t.internalPath}<input name="actionPath" defaultValue={task.actionPath ?? ""} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" /></label>
              <label className="text-sm font-medium">{t.externalLink}<input name="externalUrl" defaultValue={task.externalUrl ?? ""} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" /></label>
              <TaskScheduleFields
                t={t}
                defaultRule={task.scheduleRule}
                defaultFrequency={task.recurrenceFrequency}
                defaultInterval={task.recurrenceInterval}
                defaultVatYear={task.periodStart?.getFullYear()}
                defaultVatPeriod={task.periodStart && task.periodEnd ? ({ 0: "JAN_FEB", 2: "MAR_APR", 4: "MAY_JUN", 6: "JUL_AUG", 8: "SEP_OCT", 10: "NOV_DEC" } as Record<number, string>)[task.periodStart.getMonth()] : undefined}
              />
              <TaskDataRequestFields
                t={t}
                defaultEnabled={hasDataRequest}
                defaultDataDueAt={dateValue(task.dataDueAt)}
                defaultReminderStartAt={dateValue(task.reminderStartAt)}
                defaultReminderIntervalDays={task.reminderIntervalDays}
              />
            </div>
            <button className="mt-5 rounded-lg bg-slate-900 px-4 py-2 font-semibold text-white">{t.saveChanges}</button>
          </form>
        ) : (
          <section className="mt-8 rounded-2xl bg-white p-6 shadow-sm">
            {task.details && <p className="text-slate-700">{task.details}</p>}
            {task.dueAt && <p className="mt-3 text-sm text-slate-500">{t.due}: {fmt.format(task.dueAt)}</p>}
          </section>
        )}
      </div>
    </main>
  );
}
