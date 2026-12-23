import { proposedDueDate, proposedLoanIssueDate } from "@/lib/receipts/reading/booking-date";
import { lineVatOptions } from "@/lib/receipts/line-input-vat";
import { canDraftBooking, needsEnvironmentCheck, initialBookingRows, isMileageCharge, excludesInputVat, isInputVatAccount } from "@/lib/receipts/reading/booking-draft";
import ReceiptReadingDiagnostic, { partialReading, readingStateLabel } from "@/components/ReceiptReadingDiagnostic";
import ReadingSuggestions from "@/components/ReadingSuggestions";
import ReadingReviewForm, { ReadingReviewSummary } from "@/components/ReadingReviewForm";
import { markReceiptReviewed } from "@/app/actions/receiptActions";
import { protectedFields,reviewDefaults,type ReviewValues } from "@/lib/receipts/reading/review-fields";
import { saveReadingDraft, withdrawReadingHint } from "@/app/actions/readingConfirmation";
import { loadPersonalHints } from "@/lib/receipts/reading/personal-hints";
import { formatDocumentDate } from "@/lib/receipts/reading/core";
import { confirmationAction } from "@/lib/receipts/reading/confirmation";
import { createHash } from "node:crypto";
import { extractPdfPositions } from "@/lib/core/pdf-text";
import { readFieldEvidence } from "@/lib/receipts/reading/field-evidence";
import { hasUnknownReceiptAmount } from "@/lib/receipts/reading/field-evidence";
import { formatReadingDate as formatDate } from "@/lib/receipts/reading/core";
import { getReceiptAiPolicy } from "@/lib/receipts/ai-policy";
import { readReceiptWithExplicitAi } from "@/app/actions/receiptActions";

import ActionForm, { ActionSubmitButton } from "@/components/ui/ActionForm";
import { getCompanyAccess, getEffectiveUser } from "@/lib/core/access-control";
import { createInsightJobForDocument } from "@/app/actions/insightActions";
import DeleteDetectedDocumentButton from "@/components/DeleteDetectedDocumentButton";
import ApproveDocumentButton from "@/components/ApproveDocumentButton";
import {
  analyzeReceiptWithAI,
  reviewDetectedDocument,
  markDetectedDocumentOutsideBusiness,
  confirmDetectedDocumentEnvironment,
  continueLegacyDetectedDocumentWithManualDraft,
  retainDetectedDocumentForInsight,
  resolveDetectedDocumentAsSupporting,
  confirmDetectedDocumentDuplicate,
  rejectDetectedDocumentDuplicate,
  confirmInsightEntityAccountLink,
  confirmMissingLoanDetails,
  confirmInsurancePolicyProfile,
  createAndConfirmInsurancePolicyProfile,
  rejectIncorrectLoanEntityLink,
  createAccountForDetectedDocument,
  createLiabilityAccountForDetectedDocument,
  approveDetectedDocument,
  deleteDetectedDocument,
  deleteReceipt,
  markReceiptNeedsAttention,
  restoreReceiptFromNeedsAttention,
  deferTableStatement,
  rebuildDetectedDocumentBookingSuggestion,
  repairDeleteLegacyReceipt,
} from "@/app/actions/receiptActions";
import DetectedDocumentEntriesEditor, { BookingEditGuard, SavedBookingSubmit } from "@/components/DetectedDocumentEntriesEditor";
import AccountingRuleDetails from "@/components/AccountingRuleDetails";
import { ruleRecord, readConfirmedVatBasis, bookingReviewProblem, purchaseReviewTotal } from "@/lib/receipts/confirmed-rules";
import { ISK_ROUNDING_POLICY } from "@/lib/receipts/isk-rounding";
import DocumentInventoryReview from "@/components/DocumentInventoryReview";
import ReceiptReviewSourceViewer from "@/components/ReceiptReviewSourceViewer";
import ReceiptDuplicateEvidence from "@/components/ReceiptDuplicateEvidence";
import { submitSuggestion } from "@/app/actions/suggestionActions";
import TraceDetails from "./TraceDetails";
import TableReceiptPanel from "@/components/TableReceiptPanel";
import { isTableFile, tableSource } from "@/lib/receipts/table-source";
import { tableStatementDeferralIds } from "@/lib/receipts/table-workflow";
import { tableStatementText } from "@/lib/i18n/table-statement";

import { prisma } from "@/lib/prisma";
import Link from "next/link";
import InsightJobAutoRefresh from "@/components/InsightJobAutoRefresh";
import {
  formatNumber,
} from "@/lib/locale";
import { supabaseAdmin } from "@/lib/supabase";
import { notFound, redirect } from "next/navigation";
import { cookies } from "next/headers";
import { getCompanyModuleSettings } from "@/lib/core/company-module-repository";
import { getEnabledCompanyModules } from "@/lib/core/company-modules";
import { getCurrentInterfaceLanguage } from "@/lib/i18n/current-language";
import { uiText } from "@/lib/i18n/ui";
import { receiptPrintText } from "@/lib/i18n/receipt-print";

function readBookingSuggestionDiagnosticForUi(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const metadata = value as Record<string, unknown>;
  const raw = metadata.bookingSuggestionDiagnostic;
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const diagnostic = raw as Record<string, unknown>;

  const purchaseLineCount =
    typeof diagnostic.purchaseLineCount === "number"
      ? diagnostic.purchaseLineCount
      : null;
  const productSuggestionCount =
    typeof diagnostic.productSuggestionCount === "number"
      ? diagnostic.productSuggestionCount
      : null;
  const rawLines = Array.isArray(diagnostic.lines) ? diagnostic.lines : [];
  const lines = rawLines.flatMap((item) => {
    if (!item || typeof item !== "object" || Array.isArray(item)) return [];
    const line = item as Record<string, unknown>;
    const description =
      typeof line.description === "string" ? line.description.trim() : "";
    if (!description) return [];

    const quantity =
      typeof line.quantity === "number" && Number.isFinite(line.quantity)
        ? line.quantity
        : null;
    const lineTotal =
      typeof line.lineTotal === "number" && Number.isFinite(line.lineTotal)
        ? line.lineTotal
        : null;
    const decision = typeof line.decision === "string" ? line.decision : "NO_HISTORY";
    const chosenAccountNumber =
      typeof line.chosenAccountNumber === "string"
        ? line.chosenAccountNumber
        : null;
    const historicalAccountNumbers = Array.isArray(line.historicalAccountNumbers)
      ? line.historicalAccountNumbers.filter(
          (value): value is string => typeof value === "string",
        )
      : [];

    return [
      {
        description,
        quantity,
        lineTotal,
        decision,
        chosenAccountNumber,
        historicalAccountNumbers,
      },
    ];
  });

  return {
    purchaseLineCount: purchaseLineCount ?? lines.length,
    productSuggestionCount: productSuggestionCount ?? 0,
    lines,
  };
}

function readVatDeductionForUi(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const metadata = value as Record<string, unknown>;
  const raw = metadata.vatDeduction;
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const deduction = raw as Record<string, unknown>;

  const percent = Number(deduction.percent);
  const fullVatAmount = Number(deduction.fullVatAmount);
  const deductibleVatAmount = Number(deduction.deductibleVatAmount);
  const nonDeductibleVatAmount = Number(deduction.nonDeductibleVatAmount);
  const reason = typeof deduction.reason === "string" ? deduction.reason : null;

  if (
    !Number.isFinite(percent) ||
    !Number.isFinite(fullVatAmount) ||
    !Number.isFinite(deductibleVatAmount) ||
    !Number.isFinite(nonDeductibleVatAmount)
  ) {
    return null;
  }

  return {
    percent,
    fullVatAmount,
    deductibleVatAmount,
    nonDeductibleVatAmount,
    reason,
    roundingPolicy: typeof deduction.roundingPolicy === "string" ? deduction.roundingPolicy : null,
  };
}

export default async function ReceiptPage({
    params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ document?: string; insightPrivacy?: string; layout?: string; suggestion?: string }>;
}) {
  const perfStartedAt = Date.now();
  let perfLastAt = perfStartedAt;
  let perfScope = "receipt";
  const perf = (label: string) => {
    if (process.env.GLOGGT_PERF_LOG !== "1") return;
    const now = Date.now();
    console.log(
      `[GLÖGGT PERF][page:${perfScope}] ${label}: +${now - perfLastAt} ms (total ${now - perfStartedAt} ms)`,
    );
    perfLastAt = now;
  };

  perf("start");
    const cookieStore = await cookies();
  const interfaceLanguage = await getCurrentInterfaceLanguage();
  perf("cookies + interface language");
  const t = uiText(interfaceLanguage);
  const printT = receiptPrintText(interfaceLanguage);
  const activeUserId = cookieStore.get("activeUserId")?.value;

  const activeCompanyId = cookieStore.get("activeCompanyId")?.value;

if (!activeCompanyId) {
  redirect("/fyrirtaeki");
}

const companyId = Number(activeCompanyId);
const accounts = await prisma.account.findMany({
  where: {
    companyId,
    isActive: true,
  },
  select: {
    number: true,
    name: true,
    type: true,
    entryRole: true,
    vatTreatment: true,
    vatRate: true,
    vatCode: true,
    vatAccount: true,
  },
  orderBy: {
    number: "asc",
  },
});
perf("accounts");


const companyAccess = await getCompanyAccess(companyId);
if (!companyAccess.allowed) notFound();
perf("company access");
const receiptAiPolicy = await getReceiptAiPolicy(companyId);
const canPrepare = companyAccess.canPrepareBookkeeping;
const canBook = companyAccess.canBook ?? false;
const canDelete = companyAccess.canDelete ?? false;
const canEdit = companyAccess.canWrite ?? false;

  const activeUser = activeUserId
    ? await prisma.user.findUnique({
        where: {
          id: Number(activeUserId),
        },
      })
    : null;
  perf("active user");

    const { id } = await params;
  perfScope = `receipt:${id}`;
  
  const {
    document: documentParam,
    suggestion: suggestionStatus,
    insightPrivacy: insightPrivacyParam,
    layout: layoutParam,
  } = await searchParams;
  perf("params + search params");

  const selectedDocumentId = documentParam
    ? Number(documentParam)
    : null;

  const receipt = await prisma.receipt.findFirst({
  where: {
    id: Number(id),
    companyId,
  },
  include: {
    company: true,
    entries: true,
    aiBookingEntries: { select: { id: true }, take: 1 },
    aiDetectedDocuments: {
      orderBy: [{ pageNumber: "asc" }, { id: "asc" }],
      include: {
        bookingEntries: true,
        inventoryLines: {
          orderBy: { lineIndex: "asc" },
          include: {
            matchedItem: { select: { id: true, sku: true, name: true, baseUnit: true } },
            location: { select: { id: true, code: true, name: true } },
            movement: { select: { id: true, quantityDelta: true, unitCost: true } },
          },
        },
        insightProcessingItems: {
          orderBy: {
            createdAt: "desc",
          },
          take: 20,
          include: {
            job: {
              select: {
                id: true,
                status: true,
                processingVersion: true,
                createdAt: true,
                startedAt: true,
                completedAt: true,
              },
            },
          },
        },
        insightFacts: {
          orderBy: {
            id: "asc",
          },
          select: {
            id: true,
            factType: true,
            label: true,
            textValue: true,
            numberValue: true,
            dateValue: true,
            booleanValue: true,
            unit: true,
            currency: true,
            periodStart: true,
            periodEnd: true,
            confidence: true,
            source: true,
          },
        },
        entityLinks: {
          include: {
            entity: {
              include: {
                accountLinks: {
                  where: { status: "CONFIRMED" },
                  include: { account: true },
                },
              },
            },
          },
        },
      },
    },
  },
});
perf("receipt graph query");
if (!receipt) {
  notFound();
}
const isTableReceipt = isTableFile(receipt.fileName) || Boolean(tableSource(receipt.deterministicData));
if (isTableReceipt && !selectedDocumentId) {
  const tableRowsToDefer = tableStatementDeferralIds(receipt.aiDetectedDocuments);
  const statementText = tableStatementText(interfaceLanguage);
  return <main className="mx-auto max-w-[1400px] p-4">
    <h1 className="text-2xl font-bold">{receipt.fileName ?? "Töflufylgiskjal"}</h1>
    <div className="my-3 flex gap-5"><Link className="text-blue-700 underline" href="/fylgiskjol">Fylgiskjöl</Link><Link className="text-blue-700 underline" href={`/fylgiskjol/${receipt.id}/frumskjal`}>Óbreytt frumskrá</Link></div>
    {canBook && tableRowsToDefer.length > 0 && (
      <section className="mb-4 rounded-lg border border-amber-300 bg-amber-50 p-4">
        <p className="text-sm text-amber-900">{statementText.deferHelp}</p>
        <ActionForm className="mt-3" action={async () => {
          "use server";
          await deferTableStatement(receipt.id);
          redirect("/fylgiskjol");
        }}>
          <ActionSubmitButton type="submit" className="rounded bg-amber-600 px-4 py-2 font-semibold text-white hover:bg-amber-700">{statementText.defer}</ActionSubmitButton>
        </ActionForm>
      </section>
    )}
    <TableReceiptPanel receiptId={receipt.id} companyId={companyId} canPrepare={companyAccess.canUpload} canReview={companyAccess.canReviewBookkeeping} />
  </main>;
}

// Rekjanleiki: lesum það sem GLÖGGT hefur þegar varðveitt.
// Engin saga er búin til eða giskuð afturvirkt.
const [receiptAuditEvents, receiptAiUsage] = await Promise.all([
  prisma.auditEvent.findMany({
    where: {
      companyId: receipt.companyId,
      OR: [
        { entityType: "Receipt", entityId: receipt.id },
        { parentEntityType: "Receipt", parentEntityId: receipt.id },
        {
          parentEntityType: { in: ["AiDetectedDocument", "AI_DETECTED_DOCUMENT"] },
          parentEntityId: { in: receipt.aiDetectedDocuments.map((item) => item.id) },
        },
      ],
    },
    include: {
      user: { select: { name: true } },
    },
    orderBy: { createdAt: "asc" },
  }),
  prisma.aiUsage.findMany({
    where: { receiptId: receipt.id },
    orderBy: { createdAt: "asc" },
    select: {
      id: true,
      action: true,
      model: true,
      success: true,
      errorMessage: true,
      createdAt: true,
    },
  }),
]);
perf("audit + AI usage");


const traceUserIds = Array.from(new Set(receipt.aiDetectedDocuments.flatMap((document) =>
  [document.environmentConfirmedById, document.disposedById].filter((value): value is number => value !== null)
)));
const traceUsers = traceUserIds.length ? await prisma.user.findMany({
  where: { id: { in: traceUserIds } },
  select: { id: true, name: true },
}) : [];
perf("trace users");
const traceUserNameById = new Map(traceUsers.map((user) => [user.id, user.name]));

const auditActionLabels: Record<string, string> = {
  [confirmationAction]: "Staðfesti lesinn reit",
  CONFIRM_DOCUMENT_ENVIRONMENT: "Staðfesti að skjalið tilheyri þessu umhverfi",
  APPROVE_DETECTED_DOCUMENT: "Samþykkti og bókaði fylgiskjal",
  REVIEW_DETECTED_DOCUMENT: "Merkti fylgiskjal yfirfarið",
  DISPOSE_DETECTED_DOCUMENT: "Afgreiddi skjal án bókunar",
  CORRECT_DETECTED_DOCUMENT_MERCHANT: "Leiðrétti söluaðila á fylgiskjali",
};

const receiptTraceItems: Array<{
  at: Date;
  title: string;
  detail?: string | null;
  actor?: string | null;
}> = [];

for (const usage of receiptAiUsage) {
  if (usage.action === "RECEIPT_ANALYSIS") {
    receiptTraceItems.push({
      at: usage.createdAt,
      title: usage.success ? "Fylgiskjal lesið með AI" : "AI-lestur mistókst",
      detail: usage.success
        ? `Greining keyrð með ${usage.model}.`
        : usage.errorMessage,
      actor: "GLÖGGT AI",
    });
  }
}

for (const document of receipt.aiDetectedDocuments) {
  if (document.classifiedAt) {
    receiptTraceItems.push({
      at: document.classifiedAt,
      title: "Skjal flokkað",
      detail: [document.documentType, document.documentRole].filter(Boolean).join(" · "),
      actor: document.classificationSource === "AI" ? "GLÖGGT AI" : "GLÖGGT",
    });
  }

  if (document.environmentConfirmedAt) {
    receiptTraceItems.push({
      at: document.environmentConfirmedAt,
      title: "Staðfest að skjalið tilheyri þessu umhverfi",
      detail: document.environmentConfirmationReason,
      actor: document.environmentConfirmedById ? traceUserNameById.get(document.environmentConfirmedById) ?? "Notandi ekki skráður" : "Notandi ekki skráður",
    });
  }

  for (const item of document.insightProcessingItems) {
    const at = item.completedAt ?? item.startedAt ?? item.createdAt;
    receiptTraceItems.push({
      at,
      title:
        item.status === "COMPLETED"
          ? "Innsýn-vinnslu lokið"
          : item.status === "FAILED"
            ? "Innsýn-vinnsla mistókst"
            : `Innsýn-vinnsla: ${item.status}`,
      detail: item.errorMessage ?? `Vinnsluútgáfa ${item.job.processingVersion}`,
      actor: "GLÖGGT Innsýn",
    });
  }

  if (document.reviewedAt) {
    receiptTraceItems.push({
      at: document.reviewedAt,
      title: "Fylgiskjal merkt yfirfarið",
      detail: "Staðfest yfirferð samkvæmt varðveittri stöðu skjalsins.",
      actor: "Notandi ekki skráður",
    });
  }

  if (document.disposedAt) {
    receiptTraceItems.push({
      at: document.disposedAt,
      title: "Skjal afgreitt án bókunar",
      detail: document.dispositionReason,
      actor: document.disposedById ? traceUserNameById.get(document.disposedById) ?? "Notandi ekki skráður" : "Notandi ekki skráður",
    });
  }

  if (document.approvedAt) {
    receiptTraceItems.push({
      at: document.approvedAt,
      title: document.voucherNumber
        ? `Fylgiskjal bókað nr. ${document.voucherNumber}`
        : "Fylgiskjal samþykkt til bókunar",
      actor: "Notandi ekki skráður",
    });
  }
}

for (const event of receiptAuditEvents) {
  receiptTraceItems.push({
    at: event.createdAt,
    title: auditActionLabels[event.action] ?? event.description ?? "Kerfisaðgerð",
    detail: auditActionLabels[event.action] ? event.description : null,
    actor: event.user?.name ?? (event.source === "AI" ? "GLÖGGT AI" : "GLÖGGT"),
  });
}

receiptTraceItems.sort((a, b) => a.at.getTime() - b.at.getTime());

let originalFileUrl = receipt.filePath ?? null;

if (receipt.storagePath) {
  const { data } = await supabaseAdmin.storage
  .from("fylgiskjol")
  .createSignedUrl(receipt.storagePath, 60 * 10);

  if (data?.signedUrl) {
    originalFileUrl = data.signedUrl;
  }
}
perf("signed source URL");

// Explicit read-only preview for older attempts. Never persist a GET or use AI.
const canPreviewLayout = receipt.storagePath && receipt.fileHash &&
  /\.pdf$/i.test(receipt.fileName ?? receipt.storagePath) &&
  ["AI_OFF", "AI_BLOCKED", "AI_ASK", "FAILED"].includes(
    String((receipt.readingDiagnostic as { state?: string } | null)?.state));
let preview;
if (canPreviewLayout && layoutParam === "1" && receipt.storagePath) {
  try {
    const { data } = await supabaseAdmin.storage.from("fylgiskjol").download(receipt.storagePath);
    if (data) {
      const bytes = Buffer.from(await data.arrayBuffer());
      if (createHash("sha256").update(bytes).digest("hex") === receipt.fileHash) {
        const pages = await extractPdfPositions(bytes);
        if (pages.some(page => page.length)) preview = readFieldEvidence(receipt.sourceText, pages);
      }
    }
  } catch {
    // Preserve the previous result if storage or the PDF text layer is unavailable.
  }
}

const moduleSettings = await getCompanyModuleSettings(receipt.companyId);
perf("module settings");

const enabledModuleIds = getEnabledCompanyModules(moduleSettings).map(
  (module) => module.id,
);

if (!enabledModuleIds.includes("bokhald")) {
  redirect("/");
}

const inventoryEnabled = enabledModuleIds.includes("birgdir");
const [inventoryItems, inventoryLocations] = inventoryEnabled
  ? await Promise.all([
      prisma.inventoryItem.findMany({
        where: { companyId: receipt.companyId, isActive: true, isStockTracked: true },
        select: { id: true, sku: true, barcode: true, name: true, baseUnit: true },
        orderBy: [{ name: "asc" }, { sku: "asc" }],
      }),
      prisma.inventoryLocation.findMany({
        where: { companyId: receipt.companyId, isActive: true },
        select: { id: true, code: true, name: true },
        orderBy: [{ name: "asc" }, { code: "asc" }],
      }),
    ])
  : [[], []];
perf("inventory lists");

if (activeUser && activeUser.role !== "ADMIN") {
  const hasAccess = await prisma.userCompany.findFirst({
    where: {
      userId: activeUser.id,
      companyId: receipt.companyId,
      isActive: true,
    },
  });

  if (!hasAccess) {
    notFound();
  }
}
perf("secondary access check");
  const selectedDocumentFromParam = selectedDocumentId
    ? receipt.aiDetectedDocuments.find(
        (document) => document.id === selectedDocumentId,
      ) ?? null
    : null;

  // Stór safnskjöl eiga ekki að teikna tugi eða hundruð korta í einu.
  // Fyrsta undirskjalið opnast sjálfkrafa og notandi flettir síðan áfram.
  const selectedDocument =
    selectedDocumentFromParam ??
    (receipt.aiDetectedDocuments.length > 10
      ? receipt.aiDetectedDocuments.find(
          (document) =>
            !document.needsAttentionAt &&
            !document.reviewedAt &&
            !document.approvedAt &&
            !document.disposedAt &&
            !document.disposition,
        ) ?? receipt.aiDetectedDocuments[0] ?? null
      : null);

const visibleDocuments = selectedDocument
  ? [selectedDocument]
  : receipt.aiDetectedDocuments;

// Venjuleg yfirferðarfletting á ekki að draga skjöl sem notandi hefur
// vísvitandi sett til hliðar aftur inn í rennslið. Þau eru áfram
// aðgengileg úr sérstaka "Þarf nánari skoðun" listanum og með beinni slóð.
const reviewNavigationDocuments = receipt.aiDetectedDocuments.filter(
  (document) => !document.needsAttentionAt,
);

const selectedDocumentIndex = selectedDocument
  ? reviewNavigationDocuments.findIndex(
      (document) => document.id === selectedDocument.id,
    )
  : -1;
const previousSelectedDocument =
  selectedDocumentIndex > 0
    ? reviewNavigationDocuments[selectedDocumentIndex - 1]
    : null;
const nextSelectedDocument =
  selectedDocumentIndex >= 0 &&
  selectedDocumentIndex < reviewNavigationDocuments.length - 1
    ? reviewNavigationDocuments[selectedDocumentIndex + 1]
    : null;

const unknownReceiptAmount = hasUnknownReceiptAmount({ amount: receipt.amount, aiAmount: receipt.aiAmount, status: receipt.status,
  documentCount: receipt.aiDetectedDocuments.length, entryCount: receipt.entries.length, readingDiagnostic: receipt.readingDiagnostic });
const headerAmount =
  selectedDocument?.totalAmount ??
  receipt.aiAmount ??
  receipt.amount;

const isManualBookedReceipt =
  receipt.status === "APPROVED" &&
  receipt.voucherNumber != null &&
  receipt.aiDetectedDocuments.length === 0 &&
  receipt.entries.length > 0;

const manualBookedDate = isManualBookedReceipt ? receipt.date : null;
const confirmedReading = Boolean((receipt.status==="REVIEWED" && !selectedDocument) || isManualBookedReceipt || selectedDocument?.approvedAt || selectedDocument?.reviewedAt || selectedDocument?.voucherNumber != null);
const partial = !confirmedReading && !selectedDocument && !isTableReceipt
  ? partialReading(receipt.readingDiagnostic,receipt.sourceText,preview) : null;
const readingStatus = confirmedReading ? "Yfirfarið af bókara"
  : readingStateLabel(receipt.readingDiagnostic,partial,receipt.sourceText);
const suggestions = partial && readingStatus==="Lesið að hluta" ? partial : null;
const savedAttempt=receipt.readingDiagnostic as {sourceHash?:string;fieldEvidence?:unknown;
  reviewDraft?:{corrections:ReviewValues};review?:{values:ReviewValues}}|null;
const reviewedValues=receipt.status==="REVIEWED" && !selectedDocument ? savedAttempt?.review?.values : null;
const reviewDocument = visibleDocuments.length === 1 ? visibleDocuments[0] : null;
const dateSuggestion = reviewDocument && !reviewDocument.date && !reviewDocument.disposedAt &&
  !reviewDocument.duplicateMarkedAt && canDraftBooking(reviewDocument)
  ? proposedDueDate(reviewDocument.extractionMetadata) : null;
const reviewLines = isManualBookedReceipt ? receipt.entries
  : reviewDocument?.bookingEntries.length ? reviewDocument.bookingEntries
  : reviewDocument && canPrepare ? initialBookingRows(reviewDocument) : [];
const mayReview=companyAccess.canReviewBookkeeping;
const canRegisterField = (canPrepare || mayReview) && !preview && partial?.textExtracted &&
  savedAttempt?.fieldEvidence===partial && savedAttempt.sourceHash &&
  savedAttempt.sourceHash===(receipt.sourceTextHash ?? receipt.fileHash) && receipt.sourceText &&
  receipt.status==="NEW" && receipt.voucherNumber==null && !receipt.aiApprovedAt && !receipt.analysisLeaseUntil &&
  !receipt.entries.length && !receipt.aiDetectedDocuments.length && !receipt.aiBookingEntries.length;
const needsHint = canPrepare && canRegisterField && (
  (receipt.receiptNumber===null && partial.fields.number.status==="MISSING") ||
  (receipt.date===null && partial.fields.date.status==="MISSING"));
const hintUser = needsHint ? await getEffectiveUser() : null;
const personal = hintUser && partial && savedAttempt?.sourceHash && receipt.sourceText
  ? await loadPersonalHints(prisma,{companyId,userId:hintUser.id,receiptId:receipt.id,sourceHash:savedAttempt.sourceHash},
    receipt.sourceText,partial) : [];

const getNextUnresolvedDocument = (currentDocumentId: number) =>
  receipt.aiDetectedDocuments
    .filter(
      (item) =>
        item.id !== currentDocumentId &&
        !item.reviewedAt &&
        !item.approvedAt &&
        !item.disposedAt &&
        !item.needsAttentionAt
    )
    .sort((a, b) => a.id - b.id)[0] ?? null;

// Næsta-skjal hlekkurinn eftir bókun/prentun þarf að halda áfram í
// allri yfirferðarröð fyrirtækisins, ekki aðeins innan sama safnskjals.
// Þetta notar sömu skilyrði og server-actions sem fara sjálfkrafa á næsta skjal.
const nextCompanyReviewDocument = selectedDocument
  ? await prisma.aiDetectedDocument.findFirst({
      where: {
        id: { not: selectedDocument.id },
        // Sama virka röð og á Óunnum fylgiskjölum: yfirfarið skjal getur
        // enn verið óbókað og á því að teljast næst. Aðeins endanlega
        // bókuð/afgreidd eða til-hliðar skjöl falla úr venjulegu röðinni.
        approvedAt: null,
        voucherNumber: null,
        disposedAt: null,
        disposition: null,
        needsAttentionAt: null,
        receipt: { companyId: receipt.companyId },
      },
      orderBy: [{ date: "asc" }, { id: "asc" }],
      select: { id: true, receiptId: true },
    })
  : null;
perf("next review lookup / ready to render");
  
    return (
  <main className="w-full max-w-[1400px] mx-auto p-4">
    {isTableReceipt && <div id="bokun"><TableReceiptPanel receiptId={receipt.id} companyId={companyId} canPrepare={companyAccess.canUpload} canReview={companyAccess.canReviewBookkeeping ?? false} selectedDocumentId={selectedDocumentId} /></div>}
    {!isTableReceipt && <div id="bokun" />}
    <div className="mb-4 flex flex-wrap items-center gap-3 border-b pb-4">
      <span className="font-semibold">
        {receipt.company.name}
      </span>

      {isManualBookedReceipt && (
        <>
          <span className="text-slate-400">•</span>
          <span className="font-semibold">
            Fylgiskjal nr. {receipt.voucherNumber}
          </span>
          <span className="text-slate-400">•</span>
          <span>
            {manualBookedDate ? formatDate(manualBookedDate) : "Dagsetning vantar"}
          </span>
          {receipt.merchantName && (
            <>
              <span className="text-slate-400">•</span>
              <span>{receipt.merchantName}</span>
            </>
          )}
        </>
      )}

      <span className="text-slate-400">•</span>

      {originalFileUrl && (
        <>
          <span>
            <strong>Skjal:</strong>{" "}
            {receipt.fileName
              ? isTableReceipt ? receipt.fileName : `${receipt.fileName.slice(0, 6)}...pdf`
              : "Óþekkt skjal"}
          </span>

          <span className="text-slate-400">•</span>
        </>
      )}

      <span className="font-semibold">
        {unknownReceiptAmount && typeof suggestions?.fields.total.value==="number"
          ? `Tillaga · ${formatNumber(suggestions.fields.total.value)} kr.`
          : unknownReceiptAmount ? "Óþekkt fjárhæð" : `${formatNumber(headerAmount)} kr.`}
      </span>

      {visibleDocuments.map((document) => {
        if (!document.duplicateMarkedAt || document.disposedAt || document.approvedAt) return null;
        const warning = (
          <>
            {visibleDocuments.length > 1 && `#${document.id} · `}
            {t.duplicateCandidate} · {t.duplicateNoBooking}
          </>
        );
        return (
          <span key={document.id} role="alert" className="rounded border border-amber-400 bg-amber-50 px-3 py-2 font-semibold text-amber-950">
            {canBook && canDraftBooking(document) && !document.reviewedAt ? (
              <a className="underline" href={`#duplicate-${document.id}`}>{warning}</a>
            ) : warning}
          </span>
        );
      })}

      {isManualBookedReceipt && (
        <span className="rounded-full bg-green-100 px-2.5 py-1 text-sm font-semibold text-green-800">
          Bókað
        </span>
      )}

      {originalFileUrl && (
  <>
    <Link
      href={`/fylgiskjol/${receipt.id}/frumskjal${
        selectedDocument?.pageNumber
          ? `?page=${selectedDocument.pageNumber}&document=${selectedDocument.id}`
          : ""
      }`}
      className="ml-2 rounded border px-3 py-2 font-medium text-blue-600 hover:bg-blue-50"
    >
      {selectedDocument?.pageNumber ? t.openSourcePage : "Opna frumskjal"}
    </Link>

    <TraceDetails summary={`Rekjanleiki (${receiptTraceItems.length})`}>
      <div className="fixed left-1/2 top-20 z-50 max-h-[calc(100vh-7rem)] w-[min(58rem,calc(100vw-2rem))] -translate-x-1/2 overflow-y-auto rounded-xl border border-slate-300 bg-white p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="text-xl font-semibold text-slate-900">Rekjanleiki fylgiskjals</div>
            <p className="mt-1 text-sm text-slate-600">
              Hvað var gert, hvenær og hver framkvæmdi aðgerðina. Eldri saga sem GLÖGGT varðveitti ekki er ekki búin til eftir á.
            </p>
          </div>
          <span className="shrink-0 text-sm text-slate-500">Smelltu utan rammans eða aftur á Rekjanleika til að loka</span>
        </div>
        {receiptTraceItems.length === 0 ? (
          <p className="mt-5 text-base text-slate-600">Enginn varðveittur rekjanleiki fannst fyrir þetta fylgiskjal.</p>
        ) : (
          <ol className="mt-6 space-y-5 border-l-2 border-slate-200 pl-6 pr-2">
            {receiptTraceItems.map((item, index) => (
              <li key={`${item.at.toISOString()}-${index}`} className="relative text-base">
                <span className="absolute -left-[1.95rem] top-2 h-3 w-3 rounded-full border-2 border-white bg-slate-500" />
                <div className="font-semibold text-slate-900">{item.title}</div>
                <div className="mt-1 text-sm text-slate-600">
                  {item.at.toLocaleString("is-IS", { hour12: false })}{item.actor ? ` · ${item.actor}` : ""}
                </div>
                {item.detail && <div className="mt-2 whitespace-pre-wrap leading-6 text-slate-700">{item.detail}</div>}
              </li>
            ))}
          </ol>
        )}
      </div>
    </TraceDetails>
{canPreviewLayout && <div className="my-3 text-sm">
  <Link prefetch={false} className="font-semibold text-blue-800 underline" href={`/fylgiskjol/${receipt.id}${preview ? "" : "?layout=1"}`}>
    {preview ? "Til baka í vistaða yfirferð" : "Greina uppbyggingu PDF án vistunar"}
  </Link>
  {layoutParam === "1" && !preview && <p role="status">Ekki tókst að staðfesta PDF eða lesa staðsetningar. Fyrri gögn haldast.</p>}
</div>}
<ReceiptReadingDiagnostic preview={preview} value={receipt.readingDiagnostic} sourceText={receipt.sourceText} currentAiMode={receiptAiPolicy.mode} />
{!isTableReceipt && !isManualBookedReceipt &&
  !receipt.aiDetectedDocuments.some(
    (document) =>
      document.voucherNumber !== null ||
      document.disposedAt !== null ||
      document.duplicateMarkedAt !== null
  ) && (
    <ActionForm
      action={async () => {
        "use server";
        await analyzeReceiptWithAI(receipt.id);
        redirect(`/fylgiskjol/${receipt.id}`);
      }}
      className="m-0"
    >
      <ActionSubmitButton
        type="submit"
        className="rounded bg-blue-600 px-4 py-2 text-white"
      >
        {receipt.aiDetectedDocuments.length > 0
          ? t.rereadDocument
          : t.readDocument}
      </ActionSubmitButton>
    </ActionForm>
    )}
    {canPrepare && receiptAiPolicy.mode !== "OFF" && !isTableReceipt && !isManualBookedReceipt && !receipt.aiDetectedDocuments.some(d => d.voucherNumber !== null || d.disposedAt || d.duplicateMarkedAt) && <ActionForm action={readReceiptWithExplicitAi.bind(null, receipt.id)} className="my-3 space-y-2 rounded border p-3">
      <label className="flex items-start gap-2 text-sm"><input name="confirmAi" type="checkbox" required />Ég heimila AI-lestur þessa skjals. Frumgögn verða send til AI-veitu og vinnslan getur kostað. Þetta samþykkir ekki bókun eða frekari AI-Innsýn.</label>
      <ActionSubmitButton className="rounded bg-blue-700 px-3 py-2 text-white">Lesa með AI</ActionSubmitButton>
    </ActionForm>}
    {receiptAiPolicy.mode === "OFF" && <p className="my-2 text-sm">AI við fylgiskjöl er óvirkt. Staðbundinn lestur, handskráning og bókun haldast virk.</p>}
    {!isManualBookedReceipt &&
      !receipt.aiDetectedDocuments.some(
        (document) => document.reviewedAt !== null || document.disposedAt !== null
      ) && (
  <ActionForm
  action={async () => {
    "use server";
    await deleteReceipt(receipt.id);
    redirect("/fylgiskjol");
  }}
  className="mt-0"
>
  <ActionSubmitButton
    type="submit"
    className="rounded bg-red-600 px-4 py-2 text-white"
  >
    Eyða fylgiskjali
  </ActionSubmitButton>
</ActionForm>
)}
  </>
)}
    </div>

      {selectedDocument && receipt.aiDetectedDocuments.length > 1 && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3">
          <div className="text-sm font-semibold text-slate-800">
            {t.document} {selectedDocumentIndex + 1} {t.of} {receipt.aiDetectedDocuments.length}
            {selectedDocument.pageNumber != null
              ? ` · ${t.sourcePage}: ${selectedDocument.pageNumber}`
              : ""}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {previousSelectedDocument && (
              <Link
                href={`/fylgiskjol/${receipt.id}?document=${previousSelectedDocument.id}`}
                className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-semibold text-slate-800 hover:bg-slate-100"
              >
                ← {t.previousDocument}
              </Link>
            )}
            {selectedDocument.pageNumber != null && (
              <Link
                href={`/fylgiskjol/${receipt.id}/frumskjal?page=${selectedDocument.pageNumber}&document=${selectedDocument.id}`}
                className="rounded-md border border-blue-300 bg-white px-3 py-1.5 text-sm font-semibold text-blue-700 hover:bg-blue-50"
              >
                {t.openSourcePage}
              </Link>
            )}
            {nextSelectedDocument && (
              <Link
                href={`/fylgiskjol/${receipt.id}?document=${nextSelectedDocument.id}`}
                className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-semibold text-slate-800 hover:bg-slate-100"
              >
                {t.nextDocument} →
              </Link>
            )}
          </div>
        </div>
      )}

      <div className={`grid grid-cols-1 items-start gap-4 mt-6 ${isManualBookedReceipt ? "" : "lg:grid-cols-2"}`}>
        {/* VINSTRI DÁLKUR - OCR */}
        <div className="space-y-4">
        {isTableReceipt ? <div className="rounded-lg border p-4"><h2 className="text-xl font-semibold">Lesið töflufrumskjal</h2><p className="mt-2">Eitt frumskjal með {receipt.documentCount ?? receipt.aiDetectedDocuments.length} sjálfstæðum bókunareiningum. Lesið án OCR eða AI.</p><Link className="text-blue-700 underline" href={`/fylgiskjol/${receipt.id}/frumskjal`}>{receipt.fileName ?? "Opna óbreytt frumskjal"}</Link></div> : isManualBookedReceipt ? (
          <div className="rounded-lg border border-green-200 bg-green-50 p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-xl font-semibold text-green-950">Bókað fylgiskjal</h2>
                <p className="mt-1 text-sm text-green-800">
                  Handvirkt bókað. Færslan er bókuð, læst og tekin með í Innsýn samkvæmt bókunarlínum.
                </p>
              </div>
              <span className="rounded-full bg-green-100 px-3 py-1 text-sm font-semibold text-green-800">
                Bókað
              </span>
            </div>

            <dl className="mt-4 grid gap-x-6 gap-y-3 sm:grid-cols-2">
              <div>
                <dt className="text-sm text-slate-600">Fylgiskjalsnúmer</dt>
                <dd className="font-semibold text-slate-950">{receipt.voucherNumber}</dd>
              </div>
              <div>
                <dt className="text-sm text-slate-600">Dagsetning</dt>
                <dd className="font-semibold text-slate-950">
                  {manualBookedDate ? formatDate(manualBookedDate) : "Dagsetning vantar"}
                </dd>
              </div>
              <div>
                <dt className="text-sm text-slate-600">Söluaðili</dt>
                <dd className="font-semibold text-slate-950">{receipt.merchantName ?? "Óskráður"}</dd>
              </div>
              <div>
                <dt className="text-sm text-slate-600">Upphæð</dt>
                <dd className="font-semibold text-slate-950">{unknownReceiptAmount ? "Óþekkt fjárhæð" : `${formatNumber(receipt.amount)} kr.`}</dd>
              </div>
              {receipt.merchantKennitala && (
                <div>
                  <dt className="text-sm text-slate-600">Kennitala</dt>
                  <dd className="font-semibold text-slate-950">{receipt.merchantKennitala}</dd>
                </div>
              )}
              {receipt.receiptNumber && (
                <div>
                  <dt className="text-sm text-slate-600">Kvittunarnúmer</dt>
                  <dd className="font-semibold text-slate-950">{receipt.receiptNumber}</dd>
                </div>
              )}
            </dl>
          </div>
        ) : (
          <div className="border rounded-lg p-4">
            <h2 className="text-xl font-semibold mb-3">
              Skjalalestur
            </h2>

            <p>
              <strong>Staða:</strong>{" "}
              {receipt.readingDiagnostic || confirmedReading || (!receipt.ocrStatus && receipt.sourceText) ? readingStatus : receipt.company.vatRegistered === false && receipt.ocrStatus
                ? receipt.ocrStatus
                    .replace(/\s*Athuga VSK-tímabil\.?/gi, "")
                    .trim()
                : receipt.ocrStatus ?? "Ekki lesið"}
            </p>

            <p className="mt-1">
              <strong>Fjöldi fylgiskjala:</strong>{" "}
              {receipt.documentCount ?? "Óþekkt"}
            </p>

            <p className="mt-1">
              <strong>Öryggi:</strong>{" "}
              {receipt.ocrConfidence != null
                ? `${Math.round(
                    receipt.ocrConfidence * 100
                  )}%`
                : "Óþekkt"}
            </p>

            <p className="mt-1">
              <strong>Söluaðili:</strong>{" "}
              {receipt.merchantName ?? (suggestions ? "Óskráður · sjá tillögur" : "Óþekktur")}
            </p>

            {receipt.ocrText && (
              <details className="mt-3 rounded-md border border-slate-200 bg-slate-50">
                <summary className="cursor-pointer px-3 py-2 text-sm font-semibold text-slate-700">
                  {receipt.ocrStatus?.includes("með AI") ? "AI-samantekt" : "Túlkun lesara"}
                </summary>
                <pre className="max-h-[360px] overflow-auto whitespace-pre-wrap border-t border-slate-200 bg-white p-3 text-sm">
                  {receipt.ocrText}
                </pre>
              </details>
            )}
          </div>
        )}
         <div className="border rounded-lg p-4">
        <h2 className="text-xl font-semibold mb-3">
          {isManualBookedReceipt || visibleDocuments.some(canDraftBooking) ? "Bókun" : "Afgreiðsla"}
        </h2>

{visibleDocuments.some((document) => document.documentRole === "BOOKABLE" && !document.duplicateMarkedAt && !document.reviewedAt && !document.disposedAt) && (
  <div className="mb-4 rounded border border-red-300 bg-red-50 p-3 font-semibold text-red-700">
    🔒 Ekki hægt að bóka fyrr en fylgiskjalið hefur verið merkt yfirfarið.
  </div>
)}

        {isManualBookedReceipt && (
          <div className="mb-4 rounded border border-green-300 bg-green-50 p-3 font-semibold text-green-700">
            ✓ Fylgiskjal nr. {receipt.voucherNumber} er bókað
          </div>
        )}

        {visibleDocuments.length > 0 && (
  <div className="mb-4">
    {visibleDocuments.every(
      (document) => document.approvedAt || document.disposedAt
    ) ? (
              <div className="rounded border border-green-300 bg-green-50 p-3 text-green-700">
                ✓ Öll greind fylgiskjöl afgreidd
              </div>
            ) : (
              <div className="rounded border border-yellow-300 bg-yellow-50 p-3 text-yellow-700">
                Bíður eftir afgreiðslu allra
                fylgiskjala
              </div>
            )}
          </div>
        )}
        <div className="space-y-3">
  {(isManualBookedReceipt
    ? receipt.entries
    : selectedDocument?.bookingEntries ?? []
  ).map((entry) => (
    <div
      key={entry.id}
      className="grid grid-cols-3 gap-4 border-b py-2 font-semibold"
    >
      <span>
        {entry.account} {entry.text}
      </span>

      <span>
        {entry.debit > 0
  ? `Debet ${formatNumber(entry.debit)} kr.`
  : ""}
      </span>

      <span>
        {entry.credit > 0
  ? `Kredit ${formatNumber(entry.credit)} kr.`
  : ""}
      </span>
    </div>
  ))}
</div>
        </div>

        {originalFileUrl && !isTableReceipt && (
          <div className="lg:sticky lg:top-4">
            <ReceiptReviewSourceViewer
              confirmed={confirmedReading}
              reviewSummary={canRegisterField && partial ? <ReadingReviewSummary key={receipt.updatedAt.toISOString()} initial={reviewDefaults(partial,receipt,savedAttempt.reviewDraft?.corrections)}/> : null}
              suggestions={suggestions && !canRegisterField ? <ReadingSuggestions value={suggestions} compact /> : null}
              sourceUrl={originalFileUrl}
              isPdf={(receipt.fileName ?? receipt.filePath ?? receipt.storagePath ?? "")
                .toLowerCase()
                .includes(".pdf")}
              language={interfaceLanguage}
              compact
              info={{
                merchant:
                  selectedDocument?.merchantName ??
                  receipt.merchantName ??
                  "Óþekktur",
                documentId: selectedDocument?.id ?? null,
                canEditMerchant: Boolean(
                  selectedDocument &&
                    !selectedDocument.approvedAt &&
                    selectedDocument.voucherNumber == null &&
                    !selectedDocument.disposedAt
                ),
                dateLabel: reviewDocument?.date
                  ? formatDate(reviewDocument.date)
                  : !selectedDocument && receipt.date
                  ? formatDate(receipt.date)
                  : receipt.aiDate
                    ? formatDate(receipt.aiDate)
                    : receipt.date
                      ? formatDate(receipt.date)
                      : "Óþekkt",
                amountLabel: unknownReceiptAmount ? "Óþekkt fjárhæð" : `${formatNumber(
                  reviewDocument?.totalAmount ?? receipt.aiAmount ?? receipt.amount,
                )} kr.`,
                receiptNumber:
                  selectedDocument?.receiptNumber ?? receipt.receiptNumber ?? null,
                voucherNumber:
                  selectedDocument?.voucherNumber ?? receipt.voucherNumber ?? null,
                pageNumber: selectedDocument?.pageNumber ?? null,
                documentPosition:
                  selectedDocument && receipt.aiDetectedDocuments.length > 1
                    ? `${t.document} ${selectedDocumentIndex + 1} ${t.of} ${receipt.aiDetectedDocuments.length}`
                    : null,
                bookingLines: reviewLines.map((entry) => ({
                  id: entry.id,
                  account: entry.id < 0 ? "Drög" : entry.account,
                  text: entry.text,
                  debitLabel:
                    entry.debit > 0 ? `${formatNumber(entry.debit)} kr.` : null,
                  creditLabel:
                    entry.credit > 0 ? `${formatNumber(entry.credit)} kr.` : null,
                })),
              }}
            />
          </div>
        )}
</div>
                        {/* HÆGRI DÁLKUR */}
        {(!isManualBookedReceipt || visibleDocuments.length > 0) && (
        <div className="space-y-4 lg:col-start-2 lg:row-start-1">
          {!isManualBookedReceipt && (
            <div className="border rounded-lg p-4">
              <h2 className="text-xl font-semibold mb-3">
                {reviewedValues?"Yfirfarið fylgiskjal":canRegisterField?"Yfirferð fylgiskjals":t.gloggtSuggestion}
              </h2>
              {reviewedValues ? <ReadingReviewForm confirmed values={reviewedValues} locked={{}} revision="" />
              : canRegisterField && partial ? <>
                <ReadingReviewForm key={receipt.updatedAt.toISOString()} revision={receipt.updatedAt.toISOString()}
                  values={reviewDefaults(partial,receipt,savedAttempt.reviewDraft?.corrections)}
                  locked={protectedFields(receipt)} corrections={savedAttempt.reviewDraft?.corrections}
                  discountPercent={partial.amounts?.discountPercent}
                  review={mayReview?markReceiptReviewed.bind(null,receipt.id,receipt.updatedAt.toISOString()):undefined}
                  save={!mayReview && canPrepare?saveReadingDraft.bind(null,receipt.id):undefined}/>
                <ReadingSuggestions value={partial} detailsOnly />
              </> : suggestions ? <>
                {preview && <p className="mb-2 text-sm">Forskoðun úr PDF · ekki vistuð</p>}
                <ReadingSuggestions value={suggestions} />
              </> : <>
              <p>
                <strong>Dagsetning:</strong>{" "}
                {reviewDocument?.date
                  ? formatDate(reviewDocument.date)
                  : receipt.aiDate
                    ? formatDate(receipt.aiDate)
                    : dateSuggestion
                      ? formatDate(new Date(dateSuggestion)) + " (tillaga út frá gjalddaga)"
                      : "Engin tillaga"}
              </p>

              <p className="mt-1">
                <strong>Upphæð:</strong>{" "}
                {selectedDocument && visibleDocuments[0]?.totalAmount != null
                  ? `${formatNumber(visibleDocuments[0].totalAmount)} kr.`
                  : receipt.aiAmount != null
                    ? `${formatNumber(receipt.aiAmount)} kr.`
                    : "Engin tillaga"}
              </p>
              </>}
              {partial && <div className="mt-3 space-y-3 border-t pt-3">
                {personal.length>0 && <details><summary>Persónulegar vísbendingar</summary>
                {personal.filter(h=>(h.field==="date"?receipt.date:receipt.receiptNumber)===null).map(h=>
                  <div className="rounded-md bg-amber-50 p-3 text-sm text-amber-950" key={h.field}>
                    <strong>Persónuleg vísbending · óstaðfest</strong>
                    <p>{h.field==="date"?"Reikningsdagur":"Reikningsnúmer"} · {h.field==="date"?formatDocumentDate(h.value):h.value}</p>
                    <p>„{h.label}“ á línu {h.line} líkist fyrri leiðréttingum þínum hjá þessu fyrirtæki.</p>
                    <ActionForm action={withdrawReadingHint.bind(null,receipt.id,receipt.updatedAt.toISOString(),h.field)}>
                      <ActionSubmitButton type="submit" className="mt-1 underline">Hætta að nota þessar leiðréttingar</ActionSubmitButton>
                    </ActionForm>
                  </div>)}
                </details>}
              </div>}
            </div>
          )}

          {visibleDocuments.length > 0 && (
            <div className="border rounded-lg p-4">
              <h2 className="text-xl font-semibold mb-3">
                Greind fylgiskjöl
              </h2>

              <div className="space-y-4">
                {visibleDocuments.map(
                  (document, index) => {
                    const reviewProblem = document.documentRole !== "BOOKABLE" || !document.date
                      ? "Vistaðu bókunarlínur og dagsetningu til að virkja yfirferð."
                      : bookingReviewProblem(document.bookingEntries, purchaseReviewTotal(document.extractionMetadata, document.totalAmount),
                          new Set(accounts.map(a => a.number)));
                    const source = ruleRecord(ruleRecord(document.extractionMetadata).canonicalExtraction).purchaseLines;
                    const finance = ruleRecord(ruleRecord(document.extractionMetadata).canonicalExtraction).financialEvidence;
                    const settlement = ruleRecord(ruleRecord(finance).vehicleSettlement);
                    return (
                    <BookingEditGuard key={document.id}>
                    <div className="rounded border p-3">
                      <h3 className="font-semibold">
                        Fylgiskjal {selectedDocument ? selectedDocumentIndex + 1 : index + 1}
                        {document.merchantName
                          ? ` – ${document.merchantName}`
                          : ""}
                      </h3>

                      <p className="mt-2">
                        <strong>
                          Fylgiskjalsnúmer:
                        </strong>{" "}
                        {document.voucherNumber ??
                          "Ekki úthlutað"}
                      </p>

                    <p className="mt-2">
  <strong>Dagsetning:</strong>{" "}
  {document.date
    ? formatDate(document.date)
    : "Óþekkt"}
</p>

<p>
  <strong>Upphæð:</strong>{" "}
  {document.totalAmount != null
    ? `${formatNumber(document.totalAmount)} kr.`
    : "Óþekkt"}
</p>
                      <p className="mt-2 text-sm">
                        {document.summary}
                      </p>
                      {document.disposition === "INSIGHT_ONLY" && (
                        <Link className="text-sm text-indigo-800 underline" href="/innsyn#fjarmal-skjal">
                          Skoða varðveitt fjárhagsgögn í Innsýn
                        </Link>
                      )}

                      {(() => {
                        const latestInsightItem =
                          document.insightProcessingItems[0] ?? null;

                        const latestCompletedInsightItem =
                          document.insightProcessingItems.find(
                            (item) => item.status === "COMPLETED",
                          ) ?? null;

                        const hasValidCompletedInsight =
                          latestCompletedInsightItem !== null;

                        const latestAttemptFailed =
                          latestInsightItem?.status === "FAILED" ||
                          latestInsightItem?.job.status ===
                            "COMPLETED_WITH_ERRORS";

                        const latestAttemptProcessing =
                          latestInsightItem?.status === "PROCESSING";

                        const latestAttemptPending =
                          latestInsightItem?.status === "PENDING";

                        const statusText = hasValidCompletedInsight
                          ? "Innsýn lokið"
                          : latestAttemptProcessing
                            ? "Innsýn er að vinna skjalið…"
                            : latestAttemptPending
                              ? "Bíður eftir Innsýn-vinnslu"
                              : latestAttemptFailed
                                ? "Innsýn-vinnsla mistókst"
                                : document.insightMode === "RECEIPT_DERIVED"
                                  ? "Lesin gögn varðveitt í Innsýn"
                                  : "Ekki unnið með Innsýn";

                        const statusClass = hasValidCompletedInsight
                          ? "border-green-300 bg-green-50 text-green-800"
                          : latestAttemptProcessing
                            ? "border-blue-300 bg-blue-50 text-blue-800"
                            : latestAttemptPending
                              ? "border-amber-300 bg-amber-50 text-amber-900"
                              : latestAttemptFailed
                                ? "border-red-300 bg-red-50 text-red-800"
                                : "border-slate-300 bg-slate-50 text-slate-700";

                        const displayedInsightItem =
                          latestCompletedInsightItem ?? latestInsightItem;

                        const shouldAutoRefreshInsight =
                          latestAttemptPending || latestAttemptProcessing;
                        return (
                        <div
                          className={`mt-4 rounded border p-4 ${statusClass}`}
                        >
                         {shouldAutoRefreshInsight && latestInsightItem && (
                          <InsightJobAutoRefresh jobId={latestInsightItem.job.id} />
                           )}

                         <div className="flex flex-wrap items-center justify-between gap-3">
                              <div>
                                <div className="font-semibold">
                                  Innsýn
                                </div>

                                <p className="mt-1 text-sm">
                                  {statusText}
                                </p>

                                {hasValidCompletedInsight &&
                                  latestAttemptFailed &&
                                  latestInsightItem &&
                                  latestCompletedInsightItem &&
                                  latestInsightItem.id !==
                                    latestCompletedInsightItem.id && (
                                    <div className="mt-3 rounded border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
                                      <strong>Athugið:</strong>{" "}
                                      Síðari endurvinnslutilraun mistókst,
                                      en fyrri gild Innsýn-niðurstaða er
                                      áfram varðveitt.
                                      {latestInsightItem.errorMessage && (
                                        <span className="block mt-1">
                                          Villa:{" "}
                                          {latestInsightItem.errorMessage}
                                        </span>
                                      )}
                                    </div>
                                  )}

                                {!hasValidCompletedInsight &&
                                  latestInsightItem?.errorMessage && (
                                    <p className="mt-2 text-sm">
                                      <strong>Villa:</strong>{" "}
                                      {latestInsightItem.errorMessage}
                                    </p>
                                  )}
                              </div>

                              {canEdit && !isTableReceipt &&
                                !document.duplicateMarkedAt &&
                                !document.disposedAt &&
                                (!latestInsightItem ||
                                  latestAttemptFailed) &&
                                insightPrivacyParam ===
                                  String(document.id) && (
                                  <div className="w-full max-w-xl rounded border border-amber-300 bg-amber-50 p-4 text-amber-950">
                                    <div className="font-semibold">
                                      Persónuupplýsingar fleiri aðila fundust
                                    </div>

                                    <p className="mt-2 text-sm">
                                      Þetta skjal virðist innihalda upplýsingar
                                      um fleiri en einn einstakling. Viltu halda
                                      áfram og leyfa Innsýn að vinna úr öllu
                                      skjalinu?
                                    </p>

                                    <div className="mt-4 flex flex-wrap gap-2">
                                      <Link
                                        href={`/fylgiskjol/${receipt.id}?document=${document.id}`}
                                        className="rounded border border-slate-300 bg-white px-4 py-2 font-semibold text-slate-800 hover:bg-slate-50"
                                      >
                                        Hætta við
                                      </Link>

                                      <ActionForm
                                        action={async (formData) => {
                                          "use server";

                                          await createInsightJobForDocument(
                                            document.id,
                                            {
                                              allowMultiplePersons: true,
                                              confirmAi: formData.get("confirmAi") === "on",
                                            },
                                          );

                                          redirect(
                                            `/fylgiskjol/${receipt.id}?document=${document.id}`,
                                          );
                                        }}
                                      >
                                        <label className="block text-sm"><input name="confirmAi" type="checkbox" required /> Ég heimila sendingu þessa skjals í AI-Innsýn og mögulegan kostnað.</label>
                                    <ActionSubmitButton
                                          type="submit"
                                          className="rounded bg-indigo-700 px-4 py-2 font-semibold text-white hover:bg-indigo-800"
                                        >
                                          Halda áfram með allt skjalið
                                        </ActionSubmitButton>
                                      </ActionForm>
                                    </div>
                                  </div>
                                )}

                              {canPrepare && receiptAiPolicy.mode !== "OFF" && !isTableReceipt &&
                                !document.duplicateMarkedAt &&
                                !document.disposedAt &&
                                (!latestInsightItem ||
                                  latestAttemptFailed) &&
                                insightPrivacyParam !==
                                  String(document.id) && (
                                  <ActionForm
                                    action={async (formData) => {
                                      "use server";

                                      const result =
                                        await createInsightJobForDocument(
                                          document.id, { confirmAi: formData.get("confirmAi") === "on" },
                                        );

                                      if (
                                        result.requiresPrivacyConfirmation
                                      ) {
                                        redirect(
                                          `/fylgiskjol/${receipt.id}?document=${document.id}&insightPrivacy=${document.id}`,
                                        );
                                      }

                                      redirect(
                                        `/fylgiskjol/${receipt.id}?document=${document.id}`,
                                      );
                                    }}
                                  >
                                    <label className="block text-sm"><input name="confirmAi" type="checkbox" required /> Ég heimila sendingu þessa skjals í AI-Innsýn og mögulegan kostnað.</label>
                                    <ActionSubmitButton
                                      type="submit"
                                      className="rounded bg-indigo-700 px-4 py-2 font-semibold text-white hover:bg-indigo-800"
                                    >
                                      {latestAttemptFailed
                                        ? "Reyna AI-Innsýn aftur"
                                        : "Keyra AI-Innsýn"}
                                    </ActionSubmitButton>
                                  </ActionForm>
                                )}
                            </div>

                            {displayedInsightItem && (
                              <p className="mt-3 text-xs opacity-80">
                                Gild vinnsla: vinnsluverk #
                                {displayedInsightItem.job.id} ·{" "}
                                {displayedInsightItem.processingVersion}
                              </p>
                            )}
                          </div>
                        );
                      })()}

                      {(() => {
                        const completedInsightItem =
                          document.insightProcessingItems.find(
                            (item) => item.status === "COMPLETED",
                          ) ?? null;

                        if (!completedInsightItem) {
                          return null;
                        }

                        const source = `AI_INNSYN:${completedInsightItem.processingVersion}`;

                        const facts = document.insightFacts.filter(
                          (fact) => fact.source === source,
                        );

                        const entityLinks = document.entityLinks.filter(
                          (link) => link.source === source,
                        );

                        const findTextFact = (...labels: string[]) =>
                          facts.find(
                            (fact) =>
                              fact.label !== null && labels.includes(fact.label) &&
                              fact.textValue,
                          )?.textValue ?? null;

                        const findDateFact = (...labels: string[]) =>
                          facts.find(
                            (fact) =>
                              fact.label !== null && labels.includes(fact.label) &&
                              fact.dateValue,
                          )?.dateValue ?? null;

                        const findNumberFact = (...labels: string[]) =>
                          facts.find(
                            (fact) =>
                              fact.label !== null && labels.includes(fact.label) &&
                              fact.numberValue !== null,
                          ) ?? null;

                        const feeName = findTextFact(
                          "Heiti gjalds",
                          "Lýsing",
                          "Þjónusta",
                        );

                        const period = findTextFact(
                          "Tímabil",
                          "Reikningstímabil",
                        );

                        const serviceIdentifier = findTextFact(
                          "Gjaldaliður",
                          "Þjónustunúmer",
                        );

                        const invoiceNumber =
                          entityLinks.find(
                            (link) =>
                              link.entity.entityType === "INVOICE",
                          )?.entity.identifierValue ??
                          findTextFact(
                            "Reikningsnúmer",
                            "Númer reiknings",
                          );

                        const issuer =
                          entityLinks.find(
                            (link) => link.role === "ISSUER",
                          )?.entity ?? null;

                        const dueDate = findDateFact(
                          "Gjalddagi",
                          "Greiðsludagur",
                        );

                        const finalDueDate = findDateFact(
                          "Eindagi",
                        );

                        const amountFact =
                          findNumberFact(
                            "Fjárhæð gjaldaliðar",
                            "Samtals til greiðslu",
                            "Samtals til greiðslu án VSK",
                            "Heildarfjárhæð",
                          );

                        const amount =
                          amountFact?.numberValue !== null &&
                          amountFact?.numberValue !== undefined
                            ? Number(amountFact.numberValue)
                            : document.totalAmount;

                        const detailParts = [
                          serviceIdentifier
                            ? `Gjaldaliður ${serviceIdentifier}`
                            : null,
                          invoiceNumber
                            ? `Reikningur ${invoiceNumber}`
                            : null,
                        ].filter(Boolean);

                        return (
                          <div className="mt-3 rounded border border-indigo-200 bg-indigo-50 p-4 text-indigo-950">
                            <div className="font-semibold">
                              Innsýn úr skjalinu
                            </div>

                            {(feeName || period) && (
                              <p className="mt-2 text-base font-medium">
                                {[feeName, period]
                                  .filter(Boolean)
                                  .join(" · ")}
                              </p>
                            )}

                            {issuer && (
                              <p className="mt-1 text-sm">
                                {issuer.name}
                              </p>
                            )}

                            {detailParts.length > 0 && (
                              <p className="mt-2 text-sm">
                                {detailParts.join(" · ")}
                              </p>
                            )}

                            {(amount !== null ||
                              dueDate ||
                              finalDueDate) && (
                              <p className="mt-2 text-sm">
                                {[
                                  amount !== null
                                    ? `${formatNumber(amount)} kr.`
                                    : null,
                                  dueDate
                                    ? `Gjalddagi ${formatDate(dueDate)}`
                                    : null,
                                  finalDueDate
                                    ? `Eindagi ${formatDate(finalDueDate)}`
                                    : null,
                                ]
                                  .filter(Boolean)
                                  .join(" · ")}
                              </p>
                            )}

                            <p className="mt-3 text-xs text-indigo-800">
                              Tengdir aðilar: {entityLinks.length} ·
                              Staðreyndir: {facts.length}
                            </p>
                          </div>
                        );
                      })()}

                      {document.documentRole === "REVIEW" &&
                        document.summary?.includes(
                          "Lánshöfuðstóll fannst en lánsnúmer vantar eða er óvíst."
                        ) &&
                        !document.entityLinks.some(
                          (link) =>
                            link.role === "LOAN" &&
                            link.entity.entityType === "LOAN" &&
                            link.entity.status === "ACTIVE"
                        ) && (
                          <div className="mt-4 rounded border border-amber-300 bg-amber-50 p-4 text-amber-950">
                            <div className="font-semibold">
                              Lánsnúmer vantar
                            </div>

                            <p className="mt-2 text-sm">
                              GLÖGGT greinir höfuðstól láns í skjalinu en getur
                              ekki lesið lánsnúmerið með nægri vissu. Skráðu
                              lánsnúmerið og veldu skuldareikning. GLÖGGT mun
                              varðveita tenginguna og endurlesa skjalið.
                            </p>

                            {canBook ? (
                              <ActionForm
                                action={async (formData) => {
                                  "use server";

                                  const loanNumber = String(
                                    formData.get("loanNumber") ?? ""
                                  ).trim();
                                  const accountNumber = String(
                                    formData.get("loanAccountNumber") ?? ""
                                  ).trim();

                                  const result = await confirmMissingLoanDetails(
                                    document.id,
                                    loanNumber,
                                    accountNumber
                                  );

                                  const nextDocumentId =
                                    result.createdDocumentIds[0] ?? null;

                                  redirect(
                                    nextDocumentId
                                      ? `/fylgiskjol/${receipt.id}?document=${nextDocumentId}`
                                      : `/fylgiskjol/${receipt.id}`
                                  );
                                }}
                                className="mt-3 space-y-3"
                              >
                                <div>
                                  <label
                                    htmlFor={`missing-loan-number-${document.id}`}
                                    className="block text-sm font-semibold"
                                  >
                                    Lánsnúmer
                                  </label>
                                  <input
                                    id={`missing-loan-number-${document.id}`}
                                    name="loanNumber"
                                    required
                                    autoComplete="off"
                                    className="mt-1 w-full rounded border border-amber-300 bg-white px-3 py-2"
                                    placeholder="Sláðu inn lánsnúmer"
                                  />
                                </div>

                                <div>
                                  <label
                                    htmlFor={`missing-loan-account-${document.id}`}
                                    className="block text-sm font-semibold"
                                  >
                                    Skuldareikningur
                                  </label>
                                  <select
                                    id={`missing-loan-account-${document.id}`}
                                    name="loanAccountNumber"
                                    required
                                    defaultValue=""
                                    className="mt-1 w-full rounded border border-amber-300 bg-white px-3 py-2"
                                  >
                                    <option value="" disabled>
                                      Veldu reikning…
                                    </option>
                                    {accounts
                                      .filter(
                                        (account) =>
                                          account.type ===
                                            "SHORT_TERM_LIABILITY" ||
                                          account.type ===
                                            "LONG_TERM_LIABILITY"
                                      )
                                      .map((account) => (
                                        <option
                                          key={account.number}
                                          value={account.number}
                                        >
                                          {account.number} – {account.name}
                                        </option>
                                      ))}
                                  </select>
                                </div>

                                <ActionSubmitButton
                                  type="submit"
                                  className="rounded bg-amber-700 px-4 py-2 font-semibold text-white hover:bg-amber-800"
                                >
                                  Staðfesta lán og endurlesa
                                </ActionSubmitButton>
                              </ActionForm>
                            ) : (
                              <p className="mt-3 text-sm">
                                Notandi með bókunarheimild þarf að staðfesta
                                lánsnúmer og skuldareikning.
                              </p>
                            )}
                          </div>
                        )}

                      {document.entityLinks
                        .filter((link) => link.role === "INSURANCE_POLICY" && link.entity.entityType === "INSURANCE_POLICY")
                        .map((link) => {
                          const expenseLink = link.entity.accountLinks.find((item) => item.role === "EXPENSE") ?? null;
                          const environmentLabel = link.entity.relationshipType === "HOME"
                            ? "Heimilisrekstur"
                            : link.entity.relationshipType === "BUSINESS"
                              ? "Fyrirtækjarekstur"
                              : link.entity.relationshipType === "OTHER" ? "Annað" : null;
                          const isConfirmed = link.entity.relationshipStatus === "CONFIRMED" && Boolean(expenseLink);
                          const insuranceMetadata = link.entity.metadata && typeof link.entity.metadata === "object" && !Array.isArray(link.entity.metadata)
                            ? link.entity.metadata as Record<string, unknown>
                            : {};
                          const insuranceType = typeof insuranceMetadata.insuranceType === "string" ? insuranceMetadata.insuranceType : null;
                          const insuredItem = typeof insuranceMetadata.insuredItem === "string" ? insuranceMetadata.insuredItem : null;
                          const lastSeenAmount = typeof insuranceMetadata.lastSeenAmount === "number" ? insuranceMetadata.lastSeenAmount : null;
                          const normalizedInsuranceType = (insuranceType ?? "").toLocaleLowerCase("is-IS");
                          const suggestedInsuranceAccount =
                            normalizedInsuranceType.includes("ökutæk") || normalizedInsuranceType.includes("kaskó") ? "4620" :
                            normalizedInsuranceType.includes("fjölskyld") || normalizedInsuranceType.includes("líf") || normalizedInsuranceType.includes("persón") ? "4630" :
                            normalizedInsuranceType.includes("bruna") || normalizedInsuranceType.includes("fasteign") || normalizedInsuranceType.includes("heimil") ? "4640" : "";
                          return (
                            <div key={`insurance-policy-${link.entity.id}`} className="mt-4 rounded border border-violet-200 bg-violet-50 p-4">
                              <div className="font-semibold text-violet-950">Tryggingarskírteini</div>
                              <p className="mt-1 text-sm text-violet-900"><strong>Skírteini:</strong> {link.entity.identifierValue ?? link.entity.name}</p>
                              {insuranceType && <p className="mt-1 text-sm text-violet-900"><strong>Tegund:</strong> {insuranceType}</p>}
                              {insuredItem && insuredItem !== insuranceType && <p className="mt-1 text-xs text-violet-800">{insuredItem}</p>}
                              {lastSeenAmount !== null && <p className="mt-1 text-sm text-violet-900"><strong>Upphæð:</strong> {lastSeenAmount.toLocaleString("is-IS")} kr.</p>}
                              {isConfirmed ? (
                                <div className="mt-3 rounded border border-green-300 bg-green-50 p-3 text-sm text-green-800">
                                  ✓ Staðfest: <strong>{environmentLabel}</strong> · {expenseLink?.account.number} – {expenseLink?.account.name}
                                </div>
                              ) : canBook ? (
                                <div className="mt-3 space-y-3 rounded border border-violet-200 bg-white p-3">
                                  <ActionForm action={async (formData) => {
                                    "use server";
                                    const result = await confirmInsurancePolicyProfile(
                                      document.id, link.entity.id,
                                      String(formData.get("insuranceEnvironment") ?? ""),
                                      String(formData.get("insuranceAccountNumber") ?? "")
                                    );
                                    const nextDocumentId = result.createdDocumentIds[0] ?? null;
                                    redirect(nextDocumentId ? `/fylgiskjol/${receipt.id}?document=${nextDocumentId}` : `/fylgiskjol/${receipt.id}`);
                                  }} className="grid gap-3 md:grid-cols-2">
                                    <div>
                                      <label className="block text-sm font-semibold text-slate-800">Hvert tilheyrir tryggingin?</label>
                                      <select name="insuranceEnvironment" required defaultValue="" className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm">
                                        <option value="" disabled>Veldu umhverfi</option>
                                        <option value="HOME">Heimilisrekstur</option>
                                        <option value="BUSINESS">Fyrirtækjarekstur</option>
                                        <option value="OTHER">Annað</option>
                                      </select>
                                    </div>
                                    <div>
                                      <label className="block text-sm font-semibold text-slate-800">Kostnaðarreikningur</label>
                                      <select name="insuranceAccountNumber" required defaultValue={suggestedInsuranceAccount} className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm">
                                        <option value="" disabled>Veldu kostnaðarreikning</option>
                                        {accounts.filter((account) => account.entryRole === "EXPENSE").map((account) => (
                                          <option key={account.number} value={account.number}>{account.number} – {account.name}</option>
                                        ))}
                                      </select>
                                    </div>
                                    <div className="md:col-span-2">
                                      <ActionSubmitButton type="submit" className="rounded bg-violet-700 px-4 py-2 font-semibold text-white hover:bg-violet-800">Staðfesta skírteini</ActionSubmitButton>
                                    </div>
                                  </ActionForm>

                                  <details className="rounded border border-slate-200 bg-slate-50 p-3">
                                    <summary className="cursor-pointer text-sm font-semibold text-slate-800">+ Stofna nýjan kostnaðarreikning</summary>
                                    <ActionForm action={async (formData) => {
                                      "use server";
                                      const result = await createAndConfirmInsurancePolicyProfile(
                                        document.id,
                                        link.entity.id,
                                        String(formData.get("insuranceEnvironment") ?? ""),
                                        String(formData.get("newInsuranceAccountNumber") ?? ""),
                                        String(formData.get("newInsuranceAccountName") ?? "")
                                      );
                                      const nextDocumentId = result.createdDocumentIds[0] ?? null;
                                      redirect(nextDocumentId ? `/fylgiskjol/${receipt.id}?document=${nextDocumentId}` : `/fylgiskjol/${receipt.id}`);
                                    }} className="mt-3 grid gap-3 md:grid-cols-2">
                                      <div>
                                        <label className="block text-sm font-semibold text-slate-800">Hvert tilheyrir tryggingin?</label>
                                        <select name="insuranceEnvironment" required defaultValue="" className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm">
                                          <option value="" disabled>Veldu umhverfi</option>
                                          <option value="HOME">Heimilisrekstur</option>
                                          <option value="BUSINESS">Fyrirtækjarekstur</option>
                                          <option value="OTHER">Annað</option>
                                        </select>
                                      </div>
                                      <div className="grid grid-cols-[120px_1fr] gap-2">
                                        <div>
                                          <label className="block text-sm font-semibold text-slate-800">Númer</label>
                                          <input name="newInsuranceAccountNumber" required inputMode="numeric" placeholder="t.d. 4605" className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm" />
                                        </div>
                                        <div>
                                          <label className="block text-sm font-semibold text-slate-800">Heiti</label>
                                          <input name="newInsuranceAccountName" required placeholder="t.d. Tryggingar heimilis" className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm" />
                                        </div>
                                      </div>
                                      <div className="md:col-span-2">
                                        <ActionSubmitButton type="submit" className="rounded bg-slate-800 px-4 py-2 font-semibold text-white hover:bg-slate-900">Stofna lykil, staðfesta skírteini og endurlesa</ActionSubmitButton>
                                      </div>
                                    </ActionForm>
                                  </details>
                                </div>
                              ) : (
                                <p className="mt-3 text-sm text-violet-900">Notandi með bókunarheimild þarf að staðfesta umhverfi og kostnaðarreikning.</p>
                              )}
                            </div>
                          );
                        })}

                      {document.entityLinks
                        .filter(
                          (link) =>
                            link.role === "LOAN" &&
                            link.entity.entityType === "LOAN" &&
                            link.entity.status === "ACTIVE"
                        )
                        .map((link) => {
                          const confirmedAccount =
                            link.entity.accountLinks[0]?.account ?? null;

                          return (
                            <div
                              key={`loan-account-${link.entity.id}`}
                              className="mt-4 rounded border border-blue-200 bg-blue-50 p-4"
                            >
                              <div className="font-semibold text-blue-900">
                                Lánatenging
                              </div>

                              <p className="mt-1 text-sm text-blue-900">
                                <strong>Lán:</strong>{" "}
                                {link.entity.identifierValue ?? link.entity.name}
                              </p>

                              {canBook && !confirmedAccount && (
                                <ActionForm
                                  action={async () => {
                                    "use server";

                                    const result =
                                      await rejectIncorrectLoanEntityLink(
                                        document.id,
                                        link.entity.id
                                      );

                                    const nextDocumentId =
                                      result.createdDocumentIds[0] ?? null;

                                    redirect(
                                      nextDocumentId
                                        ? `/fylgiskjol/${receipt.id}?document=${nextDocumentId}`
                                        : `/fylgiskjol/${receipt.id}`
                                    );
                                  }}
                                  className="mt-3 rounded border border-red-200 bg-red-50 p-3"
                                >
                                  <p className="text-sm text-red-900">
                                    Ef þetta er ekki raunverulegt lánsnúmer má
                                    aftengja þessa tillögu og láta GLÖGGT lesa
                                    skjalið aftur með strangari lánsnúmerareglu.
                                  </p>
                                  <ActionSubmitButton
                                    type="submit"
                                    className="mt-2 rounded bg-red-700 px-4 py-2 font-semibold text-white hover:bg-red-800"
                                  >
                                    Röng lánatenging – aftengja og endurlesa
                                  </ActionSubmitButton>
                                </ActionForm>
                              )}

                              {confirmedAccount ? (
                                <div className="mt-3 rounded border border-green-300 bg-green-50 p-3 text-sm text-green-800">
                                  ✓ Staðfestur skuldareikningur:{" "}
                                  <strong>
                                    {confirmedAccount.number} – {confirmedAccount.name}
                                  </strong>
                                </div>
                              ) : canBook ? (
                                <ActionForm
                                  action={async (formData) => {
                                    "use server";
                                    const accountNumber = String(
                                      formData.get("loanAccountNumber") ?? ""
                                    );
                                    await confirmInsightEntityAccountLink(
                                      document.id,
                                      link.entity.id,
                                      accountNumber
                                    );
                                    redirect(
                                      `/fylgiskjol/${receipt.id}?document=${document.id}`
                                    );
                                  }}
                                  className="mt-3"
                                >
                                  <label
                                    htmlFor={`loan-account-${document.id}-${link.entity.id}`}
                                    className="block text-sm font-semibold text-blue-900"
                                  >
                                    Veldu skuldareikning fyrir þetta lán
                                  </label>

                                  <select
                                    id={`loan-account-${document.id}-${link.entity.id}`}
                                    name="loanAccountNumber"
                                    required
                                    defaultValue=""
                                    className="mt-2 w-full rounded border border-blue-300 bg-white px-3 py-2"
                                  >
                                    <option value="" disabled>
                                      Veldu reikning…
                                    </option>
                                    {accounts
                                      .filter(
                                        (account) =>
                                          account.type === "SHORT_TERM_LIABILITY" ||
                                          account.type === "LONG_TERM_LIABILITY"
                                      )
                                      .map((account) => (
                                        <option key={account.number} value={account.number}>
                                          {account.number} – {account.name}
                                        </option>
                                      ))}
                                  </select>

                                  <ActionSubmitButton
                                    type="submit"
                                    className="mt-2 rounded bg-blue-700 px-4 py-2 font-semibold text-white hover:bg-blue-800"
                                  >
                                    Staðfesta skuldareikning láns
                                  </ActionSubmitButton>

                                  <p className="mt-2 text-xs text-blue-800">
                                    GLÖGGT mun nota þessa tengingu fyrir sama lán
                                    framvegis. Lestu skjalið aftur eftir staðfestingu
                                    til að búa til öruggar bókunarlínur.
                                  </p>
                                </ActionForm>
                              ) : (
                                <p className="mt-2 text-sm text-blue-900">
                                  Skuldareikningur lánsins hefur ekki verið staðfestur.
                                </p>
                              )}
                            </div>
                          );
                        })}

                      {document.documentRole === "BOOKABLE" &&
                        !document.duplicateMarkedAt &&
                        document.bookingEntries.length === 0 && !initialBookingRows(document).length &&
                        !document.entityLinks.some(
                          (link) =>
                            link.role === "INSURANCE_POLICY" &&
                            link.entity.entityType === "INSURANCE_POLICY"
                        ) &&
                        !document.disposedAt &&
                        canBook && (
                          <div className="mt-4 rounded border border-amber-300 bg-amber-50 p-4 text-amber-950">
                            <div className="font-semibold">Reikningslykil vantar?</div>
                            <p className="mt-2 text-sm">
                              Ef GLÖGGT hefur greint færsluna en viðeigandi lykill er ekki til,
                              getur þú stofnað hann hér. Lykillinn er aðeins stofnaður eftir
                              þína staðfestingu og skjalið er síðan lesið aftur.
                            </p>
                            <ActionForm
                              action={async (formData) => {
                                "use server";
                                const result = await createAccountForDetectedDocument(
                                  document.id,
                                  {
                                    number: String(formData.get("newAccountNumber") ?? ""),
                                    name: String(formData.get("newAccountName") ?? ""),
                                    category: String(formData.get("newAccountCategory") ?? "") as
                                      | "REVENUE"
                                      | "ASSET"
                                      | "EXPENSE"
                                      | "LIABILITY",
                                  }
                                );
                                const nextDocumentId = result.createdDocumentIds[0] ?? null;
                                redirect(
                                  nextDocumentId
                                    ? `/fylgiskjol/${receipt.id}?document=${nextDocumentId}`
                                    : `/fylgiskjol/${receipt.id}`
                                );
                              }}
                              className="mt-3 grid gap-3 md:grid-cols-3"
                            >
                              <div>
                                <label className="block text-sm font-semibold">Númer</label>
                                <input name="newAccountNumber" required inputMode="numeric"
                                  placeholder="t.d. 3910"
                                  className="mt-1 w-full rounded border border-amber-300 bg-white px-3 py-2" />
                              </div>
                              <div>
                                <label className="block text-sm font-semibold">Heiti</label>
                                <input name="newAccountName" required placeholder="Heiti lykils"
                                  className="mt-1 w-full rounded border border-amber-300 bg-white px-3 py-2" />
                              </div>
                              <div>
                                <label className="block text-sm font-semibold">Tegund</label>
                                <select name="newAccountCategory" required defaultValue=""
                                  className="mt-1 w-full rounded border border-amber-300 bg-white px-3 py-2">
                                  <option value="" disabled>Veldu tegund…</option>
                                  <option value="REVENUE">Tekjur</option>
                                  <option value="ASSET">Eign / krafa</option>
                                  <option value="EXPENSE">Kostnaður</option>
                                  <option value="LIABILITY">Skuld</option>
                                </select>
                              </div>
                              <div className="md:col-span-3">
                                <ActionSubmitButton type="submit"
                                  className="rounded bg-amber-700 px-4 py-2 font-semibold text-white hover:bg-amber-800">
                                  + Stofna nýjan lykil og endurlesa
                                </ActionSubmitButton>
                              </div>
                            </ActionForm>
                          </div>
                        )}

                      {document.documentRole === "BOOKABLE" &&
                        !document.disposedAt &&
                        canBook &&
                        (() => {
                          const schedule =
                            document.paymentSchedule &&
                            typeof document.paymentSchedule === "object" &&
                            !Array.isArray(document.paymentSchedule)
                              ? (document.paymentSchedule as {
                                  scheduleType?: string;
                                  installments?: unknown[];
                                })
                              : null;

                          if (!schedule || !Array.isArray(schedule.installments) || schedule.installments.length === 0) {
                            return null;
                          }

                          const liabilityAccountNumbers = Array.from(
                            new Set(
                              document.bookingEntries
                                .filter((entry) => Number(entry.credit) > 0 && Number(entry.debit) === 0)
                                .map((entry) => String(entry.account).trim())
                                .filter((number) =>
                                  accounts.some(
                                    (account) =>
                                      account.number === number &&
                                      ["ACCOUNTS_PAYABLE", "SHORT_TERM_LIABILITY", "LONG_TERM_LIABILITY"].includes(account.type)
                                  )
                                )
                            )
                          );

                          if (liabilityAccountNumbers.length !== 1) return null;

                          const currentLiabilityNumber = liabilityAccountNumbers[0];
                          const currentLiability = accounts.find(
                            (account) => account.number === currentLiabilityNumber
                          );

                          // Þetta eru aðeins breytanlegar upphafstillögur í UI.
                          // Bókarinn staðfestir bæði númer og heiti áður en lykill er stofnaður.
                          const isAnnualAssessment = schedule.scheduleType === "ANNUAL_ASSESSMENT";
                          const suggestedNumber = isAnnualAssessment ? "2090" : "2080";
                          const suggestedName = isAnnualAssessment
                            ? "Skuld vegna opinberra gjalda og álagninga"
                            : "Skuld vegna samningsbundinna greiðsluáætlana";

                          // Ef sértæki lykillinn er þegar til á ekki að bjóða að stofna hann aftur.
                          if (accounts.some((account) => account.number === suggestedNumber)) {
                            return null;
                          }

                          return (
                            <div className="mt-4 rounded border border-indigo-300 bg-indigo-50 p-4 text-indigo-950">
                              <div className="font-semibold">Sértækur skuldalykill</div>
                              <p className="mt-2 text-sm">
                                Núverandi skuldalína er {currentLiabilityNumber}
                                {currentLiability?.name ? ` – ${currentLiability.name}` : ""}.
                                Fyrir greiðsluáætlun getur þú stofnað sértækan skuldalykil og
                                færa þessa skuldalínu á hann áður en skjalið er merkt yfirfarið.
                              </p>
                              <ActionForm
                                action={async (formData) => {
                                  "use server";
                                  await createLiabilityAccountForDetectedDocument(document.id, {
                                    number: String(formData.get("liabilityAccountNumber") ?? ""),
                                    name: String(formData.get("liabilityAccountName") ?? ""),
                                  });
                                  redirect(`/fylgiskjol/${receipt.id}?document=${document.id}`);
                                }}
                                className="mt-3 grid gap-3 md:grid-cols-[160px_1fr_auto] md:items-end"
                              >
                                <div>
                                  <label className="block text-sm font-semibold">Númer</label>
                                  <input
                                    name="liabilityAccountNumber"
                                    required
                                    inputMode="numeric"
                                    defaultValue={suggestedNumber}
                                    className="mt-1 w-full rounded border border-indigo-300 bg-white px-3 py-2"
                                  />
                                </div>
                                <div>
                                  <label className="block text-sm font-semibold">Heiti skuldalykils</label>
                                  <input
                                    name="liabilityAccountName"
                                    required
                                    defaultValue={suggestedName}
                                    className="mt-1 w-full rounded border border-indigo-300 bg-white px-3 py-2"
                                  />
                                </div>
                                <ActionSubmitButton
                                  type="submit"
                                  className="rounded bg-indigo-700 px-4 py-2 font-semibold text-white hover:bg-indigo-800"
                                >
                                  + Stofna skuldalykil
                                </ActionSubmitButton>
                              </ActionForm>
                              <p className="mt-2 text-xs text-indigo-800">
                                GLÖGGT stofnar lykilinn aðeins eftir þína staðfestingu og breytir
                                eingöngu ótvíræðu skuldalínunni. Kostnaðarlínur og greiðsluáætlun haldast óbreyttar.
                              </p>
                            </div>
                          );
                        })()}

                      {inventoryEnabled && document.inventoryLines.length > 0 && (
                        <DocumentInventoryReview
                          language={interfaceLanguage}
                          lines={document.inventoryLines}
                          items={inventoryItems}
                          locations={inventoryLocations}
                          duplicateBlocked={Boolean(document.duplicateMarkedAt)}
                          canEdit={canEdit}
                        />
                      )}

                      {document.disposedAt ? (
  <div className="mt-4 rounded border border-slate-300 bg-slate-50 p-4">
    <div className="font-semibold text-slate-800">
      {document.disposition === "INSIGHT_ONLY"
        ? "Varðveitt fyrir Innsýn – ekki bókfært"
        : document.disposition === "SUPPORTING_RESOLVED"
          ? "Afgreitt sem stuðningsskjal – ekki bókfært"
          : document.disposition === "DUPLICATE_RESOLVED"
            ? `${t.duplicateResolved}${
                document.duplicateVoucherNumber !== null
                  ? ` – ${t.duplicateOfVoucher} ${document.duplicateVoucherNumber}`
                  : ""
              }`
            : "Ekki bókfært – utan þessa umhverfis"}
    </div>
    {document.dispositionReason && (
      <p className="mt-2 text-sm text-slate-700">
        <strong>Ástæða:</strong> {document.dispositionReason}
      </p>
    )}
    <p className="mt-1 text-sm text-slate-600">
      <strong>Afgreitt:</strong> {formatDate(document.disposedAt)}
    </p>
    {document.disposition === "DUPLICATE_RESOLVED" ? (
      <p className="mt-2 text-sm text-slate-700">
        {t.duplicateConfirmedHelp}
      </p>
    ) : null}
  </div>
) : canDraftBooking(document) ? (
  <>
    {canEdit && canBook && !isTableReceipt &&
      !document.reviewedAt &&
      !document.approvedAt &&
      document.voucherNumber == null &&
      !document.duplicateMarkedAt &&
      document.bookingEntries.length > 0 ? (
        <div className="mb-3 rounded border border-sky-200 bg-sky-50 p-3">
          <p className="text-sm text-sky-950">
            Endurbygging nýtir bókanir og vörusögu fyrirtækisins. Handvirkar breytingar eru varðar.
          </p>
          {selectedDocumentId === document.id && suggestionStatus === "review" && (
            <p role="status" className="mt-2 text-sm text-amber-900">
              Fyrri ákvarðanir stangast á eða nægja ekki fyrir nýja tillögu. Fyrri línur haldast óbreyttar.
            </p>
          )}
          <ActionForm
            action={async () => {
              "use server";
              const result = await rebuildDetectedDocumentBookingSuggestion(document.id);
              redirect(`/fylgiskjol/${receipt.id}?document=${document.id}${result.changed ? "" : "&suggestion=review"}`);
            }}
            className="mt-2"
          >
            <SavedBookingSubmit
              type="submit"
              className="rounded border border-sky-300 bg-white px-3 py-2 text-sm font-semibold text-sky-900 hover:bg-sky-100 disabled:opacity-50"
            >
              Endurbyggja tillögu úr staðfestum gögnum
            </SavedBookingSubmit>
          </ActionForm>
          {(() => {
            const diagnostic = readBookingSuggestionDiagnosticForUi(
              document.extractionMetadata,
            );
            if (!diagnostic) return null;

            const decisionLabel: Record<string, string> = {
              CONFIRMED_DECISION: "staðfest ákvörðun innan fyrirtækis",
              FREE_ITEM: "núllkrónulína · engin bókun",
              PRODUCT_PATTERN: "staðfest vöruregla",
              CONFIRMED_CONTEXT: "kostnaðarflokkur úr reglu fyrirtækis",
              GENERAL_CONTEXT: "almennur kostnaðarflokkur · yfirfara lykil",
              REVIEWED_HISTORY: "fannst í yfirfarinni sögu",
              AMBIGUOUS_HISTORY: "ósamræmd saga",
              NO_HISTORY: "engin örugg reikningssaga",
              NO_LINE_TOTAL: "vantar línusamtölu",
            };

            return (
              <details className="mt-3 rounded border border-sky-200 bg-white p-3">
                <summary className="cursor-pointer text-sm font-semibold text-sky-950">
                  Greining endurbyggingar · fann {diagnostic.purchaseLineCount} vörulínur · {diagnostic.productSuggestionCount} með tillögu að reikningslykli
                </summary>
                <div className="mt-2 space-y-2 text-xs text-slate-700">
                  {diagnostic.lines.length === 0 ? (
                    <p>Parserinn skilaði engri canonical vörulínu fyrir skjalið.</p>
                  ) : (
                    diagnostic.lines.map((line, lineIndex) => (
                      <div
                        key={`${line.description}-${lineIndex}`}
                        className="rounded border border-slate-200 bg-slate-50 p-2"
                      >
                        <div className="font-semibold text-slate-900">
                          {line.description}
                        </div>
                        <div>
                          Magn: {line.quantity ?? "?"} · Línusamtala: {line.lineTotal != null ? `${formatNumber(line.lineTotal)} kr.` : "?"}
                        </div>
                        <div>
                          Niðurstaða: {decisionLabel[line.decision] ?? line.decision}
                          {line.chosenAccountNumber
                            ? ` · reikningur ${line.chosenAccountNumber}`
                            : ""}
                        </div>
                        {line.historicalAccountNumbers.length > 1 ? (
                          <div>
                            Sögulegir reikningar: {line.historicalAccountNumbers.join(", ")}
                          </div>
                        ) : null}
                      </div>
                    ))
                  )}
                </div>
              </details>
            );
          })()}
        </div>
      ) : null}
    {canBook && !document.reviewedAt && !document.approvedAt &&
      ruleRecord(ruleRecord(document.extractionMetadata).confirmedRuleReuse).draftRevision === document.contentRevision &&
      Boolean(ruleRecord(ruleRecord(document.extractionMetadata).confirmedRuleReuse).settlementHint) &&
      <p className="mb-2 text-sm text-amber-900">
        Mótbókun er tillaga úr samhljóða lokabókunum. Greiðsla og bankaafstemming eru óstaðfest.
      </p>}
    {canBook && <AccountingRuleDetails documentId={document.id}
      financialHistory={ruleRecord(document.extractionMetadata).financialHistory ??
        (ruleRecord(ruleRecord(document.extractionMetadata).canonicalExtraction).financialEvidence ? {status:"LEGACY"} : null)}
      reviewed={Boolean(document.reviewedAt && document.reviewedContentRevision === document.contentRevision)}
      provenance={ruleRecord(document.extractionMetadata).confirmedRuleReuse
        ? JSON.stringify(ruleRecord(document.extractionMetadata).confirmedRuleReuse, null, 2) : null} />}
    {document.documentRole !== "BOOKABLE" && !document.duplicateMarkedAt && (
      <p className="mt-3 rounded bg-sky-50 p-3 text-sm text-sky-950">
        Athugaðu lesna liði, veldu reikningslykla og vistaðu drög fyrir yfirferð.
        {!document.date && " Skráðu dagsetningu skjals. Gjalddagi er ekki sjálfkrafa dagsetning skjals."}
        {" "}Innsýn nýtir lesin gögn samhliða bókun. Endanleg rekstrartengsl og skattaleg meðferð eru metin við ársuppgjör.
      </p>
    )}
    {Array.isArray(source) && source.length > 0 && (
      <details className="my-2 text-sm" open={source.some(l => !ruleRecord(l).lineTotal)}>
        <summary className="cursor-pointer">Lesnar vörulínur ({source.length}) og VSK fyrir yfirferð</summary>
        {source.map((item, i) => {
          const line = ruleRecord(item);
          const evidence = ruleRecord(line.evidence);
          const vat = line.vatAmount ?? evidence.vatAmount;
          const rate = line.vatRate ?? evidence.vatRate;
          return <p key={i}>{String(line.description ?? "")} · {typeof line.lineTotal === "number"
            ? line.lineTotal.toLocaleString("is-IS") + " kr." : "Fjárhæð vantar"}
            {line.lineTotal === 0 && " · án bókunar"}
            {typeof rate === "number" && " · VSK " + rate + "%"}
            {typeof vat === "number" && " · VSK " + vat.toLocaleString("is-IS") + " kr."}</p>;
        })}
      </details>
    )}
    <DetectedDocumentEntriesEditor
      key={document.id}
      dueDateSuggestion={proposedDueDate(document.extractionMetadata)}
      issueDateSuggestion={proposedLoanIssueDate(document.extractionMetadata)}
      runDateSuggestion={typeof settlement.runDate==="string" ? settlement.runDate : null}
      initialRows={!document.bookingEntries.length && canPrepare ? initialBookingRows(document) : []}
      contentRevision={document.contentRevision}
      manualDraft={document.documentRole !== "BOOKABLE"}
      financialDraft={isMileageCharge(document.extractionMetadata)}
      lineVat={receipt.company.vatRegistered === true && !isTableReceipt && !excludesInputVat(document.extractionMetadata)
        ? lineVatOptions(document.extractionMetadata, document.bookingEntries, accounts.filter(isInputVatAccount)) : []}
      documentId={document.id}
      entries={document.bookingEntries}
      accounts={excludesInputVat(document.extractionMetadata) ? accounts.filter(a=>!isInputVatAccount(a)) : accounts}
      vatRegistered={receipt.company.vatRegistered}
      vatDeduction={excludesInputVat(document.extractionMetadata) ? null : readVatDeductionForUi(document.extractionMetadata)}
      wholeKronur={isTableReceipt || ruleRecord(ruleRecord(document.extractionMetadata).confirmedRuleReuse).roundingPolicy === ISK_ROUNDING_POLICY}
      extractedVatAmount={excludesInputVat(document.extractionMetadata) ? 0 :
        readConfirmedVatBasis(document.extractionMetadata, document.summary, document.totalAmount ?? 0)?.vatAmount ?? null}
      date={document.date}
      totalAmount={document.totalAmount}
      reviewedAt={document.reviewedAt}
      approvedAt={document.approvedAt}
      voucherNumber={document.voucherNumber}
      duplicateOfDocumentId={document.duplicateOfDocumentId}
      duplicateVoucherNumber={document.duplicateVoucherNumber}
      duplicateMarkedAt={document.duplicateMarkedAt}
      canBook={canBook}
      canEdit={canPrepare && !document.duplicateMarkedAt}
    />
    {document.voucherNumber !== null && originalFileUrl
      ? (() => {
          const nextDocument =
            selectedDocument?.id === document.id
              ? nextCompanyReviewDocument
              : null;
          const printHref =
            `/fylgiskjol/${receipt.id}/prenta?document=${document.id}&autoprint=0`;

          return (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Link
                href={printHref}
                className="inline-flex items-center rounded-md border-2 border-slate-900 bg-white px-4 py-2 font-semibold text-slate-950 hover:bg-slate-50"
              >
                {printT.printThisDocument}
              </Link>
              {nextDocument ? (
                <Link
                  href={`/fylgiskjol/${nextDocument.receiptId}?document=${nextDocument.id}`}
                  className="inline-flex items-center rounded-md bg-blue-700 px-4 py-2 font-semibold text-white hover:bg-blue-800"
                >
                  {t.nextDocument} →
                </Link>
              ) : null}
            </div>
          );
        })()
      : null}
  </>
) : null}
                              

                    {document.disposedAt ? (
  <>
    {document.disposition !== "DUPLICATE_RESOLVED" ? (
      <div className="mt-3 rounded border border-slate-300 bg-slate-50 p-3 text-slate-700">
        Skjalið hefur verið afgreitt án bókunar og er varðveitt með rekjanleika.
      </div>
    ) : null}
    {(() => {
      const nextDocument = getNextUnresolvedDocument(document.id);
      return nextDocument ? (
        <Link
          href={`/fylgiskjol/${receipt.id}?document=${nextDocument.id}`}
          className="mt-3 flex w-full items-center justify-between rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 font-semibold text-blue-800 transition hover:border-blue-300 hover:bg-blue-100"
        >
          <span>Næsta skjal</span>
          <span aria-hidden="true">→</span>
        </Link>
      ) : null;
    })()}
  </>
) : document.reviewedAt ? (
  <>
    <div
      className={
        document.needsAttentionAt
          ? "mt-3 rounded border border-amber-300 bg-amber-50 p-3 text-amber-900"
          : "mt-3 rounded border border-green-300 bg-green-50 p-3 text-green-700"
      }
    >
      {document.needsAttentionAt
        ? t.needsAttentionDeferred
        : "✓ Fylgiskjal yfirfarið"}
    </div>

    {canBook &&
      (document.needsAttentionAt ? (
        <ActionForm
          action={async () => {
            "use server";
            await restoreReceiptFromNeedsAttention(receipt.id, document.id);
          }}
          className="mt-3 rounded border border-amber-200 bg-amber-50 p-3"
        >
          <p className="text-sm text-amber-900">
            {t.deferredForAttentionHelp}
          </p>
          <ActionSubmitButton
            type="submit"
            className="mt-2 rounded border border-amber-500 bg-white px-4 py-2 font-semibold text-amber-800 hover:bg-amber-100"
          >
            {t.restoreToReview}
          </ActionSubmitButton>
        </ActionForm>
      ) : (
        <ActionForm
          action={async () => {
            "use server";
            await markReceiptNeedsAttention(receipt.id, document.id);
            redirect("/fylgiskjol");
          }}
          className="mt-3"
        >
          <ActionSubmitButton
            type="submit"
            className="rounded bg-amber-500 px-4 py-2 font-semibold text-white hover:bg-amber-600"
          >
            {t.deferForAttention}
          </ActionSubmitButton>
          <p className="mt-1 text-xs text-slate-600">
            {t.deferForAttentionHelp}
          </p>
        </ActionForm>
      ))}
    {(() => {
      const nextDocument = getNextUnresolvedDocument(document.id);
      return nextDocument ? (
        <Link
          href={`/fylgiskjol/${receipt.id}?document=${nextDocument.id}`}
          className="mt-3 flex w-full items-center justify-between rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 font-semibold text-blue-800 transition hover:border-blue-300 hover:bg-blue-100"
        >
          <span>Næsta skjal</span>
          <span aria-hidden="true">→</span>
        </Link>
      ) : null;
    })()}
    {!document.approvedAt && !document.voucherNumber && (
  <DeleteDetectedDocumentButton
  canDelete={canDelete}
  reviewedAt={document.reviewedAt}
  onDelete={async () => {
    "use server";
    await deleteDetectedDocument(document.id);
  }}
/>
)}

{document.approvedAt &&
  !document.voucherNumber &&
  (!activeUser || activeUser.role === "ADMIN") && (
    <ActionForm
      action={async () => {
        "use server";

        await repairDeleteLegacyReceipt(receipt.id);
        redirect("/fylgiskjol");
      }}
      className="mt-3"
    >
      <ActionSubmitButton
        type="submit"
        className="rounded bg-red-700 px-4 py-2 font-semibold text-white hover:bg-red-800"
      >
        Eyða gömlu ónúmeruðu prufubókuninni
      </ActionSubmitButton>
    </ActionForm>
  )}
  </>
) : (
 
     <>               
                        {document.documentRole === "BOOKABLE" &&
                          !document.duplicateMarkedAt &&
                          needsEnvironmentCheck(document) && (
                            <div className="mt-3 rounded border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950">
                              <p className="font-semibold">Bókun bíður staðfestingar á umhverfi</p>
                              <p className="mt-1">
                                {document.environmentReviewReason ??
                                  "Staðfesta þarf að skjalið tilheyri þessu bókhaldsumhverfi áður en bókunartillagan er samþykkt."}
                              </p>
                            </div>
                          )}

                        {canBook &&
                          canDraftBooking(document) &&
                          document.duplicateMarkedAt &&
                          !document.disposedAt && (
                            <div id={`duplicate-${document.id}`} className="mt-3 scroll-mt-24 rounded border border-amber-300 bg-amber-50 p-4 text-amber-950">
                              <p className="font-semibold">
                                {t.duplicateCandidate}
                                {document.duplicateVoucherNumber !== null
                                  ? ` – ${t.duplicateOfVoucher} ${document.duplicateVoucherNumber}`
                                  : ""}
                              </p>
                              <p className="mt-1 text-sm">
                                {t.duplicateConfirmHelp}
                              </p>
                              <ReceiptDuplicateEvidence
                                companyId={receipt.companyId}
                                documentId={document.id}
                                language={interfaceLanguage}
                              />
                              <div className="mt-3 flex flex-wrap gap-2">
                                <ActionForm
                                  action={async () => {
                                    "use server";

                                    await confirmDetectedDocumentDuplicate(document.id);

                                    const nextDocument =
                                      await prisma.aiDetectedDocument.findFirst({
                                        where: {
                                          id: { not: document.id },
                                          reviewedAt: null,
                                          approvedAt: null,
                                          disposedAt: null,
                                          needsAttentionAt: null,
                                          receipt: {
                                            companyId: receipt.companyId,
                                          },
                                        },
                                        orderBy: [
                                          { date: "asc" },
                                          { id: "asc" },
                                        ],
                                        select: {
                                          id: true,
                                          receiptId: true,
                                        },
                                      });

                                    if (nextDocument) {
                                      redirect(
                                        `/fylgiskjol/${nextDocument.receiptId}?document=${nextDocument.id}`
                                      );
                                    }

                                    redirect("/fylgiskjol");
                                  }}
                                >
                                  <ActionSubmitButton
                                    type="submit"
                                    className="rounded bg-amber-600 px-4 py-2 font-semibold text-white hover:bg-amber-700"
                                  >
                                    {t.confirmDuplicate}
                                  </ActionSubmitButton>
                                </ActionForm>

                                <ActionForm
                                  action={async () => {
                                    "use server";
                                    await rejectDetectedDocumentDuplicate(document.id);
                                    redirect(
                                      `/fylgiskjol/${receipt.id}?document=${document.id}`
                                    );
                                  }}
                                >
                                  <ActionSubmitButton
                                    type="submit"
                                    className="rounded border border-slate-300 bg-white px-4 py-2 font-semibold text-slate-800 hover:bg-slate-50"
                                  >
                                    {t.rejectDuplicate}
                                  </ActionSubmitButton>
                                </ActionForm>
                              </div>
                            </div>
                          )}

                        {mayReview && canDraftBooking(document) &&
                          !document.duplicateMarkedAt && !needsEnvironmentCheck(document) && (
                        <ActionForm
                          action={async () => {
                            "use server";

                            await reviewDetectedDocument(document.id);

                            const nextDocument =
                              await prisma.aiDetectedDocument.findFirst({
                                where: {
                                  id: {
                                    not: document.id,
                                  },
                                  reviewedAt: null,
                                  approvedAt: null,
                                  disposedAt: null,
                                  needsAttentionAt: null,
                                  receipt: {
                                    companyId: receipt.companyId,
                                  },
                                },
                                orderBy: [
                                  {
                                    date: "asc",
                                  },
                                  {
                                    id: "asc",
                                  },
                                ],
                                select: {
                                  id: true,
                                  receiptId: true,
                                },
                              });

                            if (nextDocument) {
                              redirect(
                                `/fylgiskjol/${nextDocument.receiptId}?document=${nextDocument.id}`
                              );
                            }

                            redirect("/fylgiskjol");
                          }}
                          className="mt-3"
                        >
                          <SavedBookingSubmit
  type="submit"
  disabled={!!reviewProblem}
  className="rounded bg-green-600 px-4 py-2 text-white disabled:cursor-not-allowed disabled:opacity-50"
>
  Merkja yfirfarið
</SavedBookingSubmit>
{reviewProblem && (
  <p className="mt-1 text-sm text-slate-600">{reviewProblem}</p>
)}
                        </ActionForm>
                        )}

                        {canBook && !document.duplicateMarkedAt && !document.voucherNumber && !document.approvedAt && (
                          <details className="mt-4 text-sm"><summary className="cursor-pointer">Valkostur · varðveita án bókunar</summary>
                          <ActionForm
                            action={async () => {
                              "use server";

                              await retainDetectedDocumentForInsight(
                                document.id,
                                "Varðveitt sem Innsýn-gagn án bókunar."
                              );

                              const nextDocument =
                                await prisma.aiDetectedDocument.findFirst({
                                  where: {
                                    id: { not: document.id },
                                    reviewedAt: null,
                                    approvedAt: null,
                                    disposedAt: null,
                                    needsAttentionAt: null,
                                    receipt: { companyId: receipt.companyId },
                                  },
                                  orderBy: [{ date: "asc" }, { id: "asc" }],
                                  select: { id: true, receiptId: true },
                                });

                              if (nextDocument) {
                                redirect(
                                  `/fylgiskjol/${nextDocument.receiptId}?document=${nextDocument.id}`
                                );
                              }

                              redirect("/fylgiskjol");
                            }}
                            className="mt-3 rounded border border-indigo-200 bg-indigo-50 p-3"
                          >
                            <p className="text-sm text-indigo-900">
                              Þú getur varðveitt skjalið í þessu umhverfi án gjaldfærslu, líka vegna einkafjármála. Þessi afgreiðsla lýkur yfirferð án bókunar eða fylgiskjalsnúmers.
                            </p>
                            <ActionSubmitButton
                              type="submit"
                              className="mt-2 rounded bg-indigo-700 px-4 py-2 font-semibold text-white hover:bg-indigo-800"
                            >
                              Varðveita fyrir Innsýn – ekki bóka
                            </ActionSubmitButton>
                          </ActionForm>
                          </details>
                        )}

                        {canBook && document.documentRole === "SUPPORTING" && (
                          <ActionForm
                            action={async () => {
                              "use server";

                              await resolveDetectedDocumentAsSupporting(
                                document.id,
                                "Afgreitt sem stuðningsskjal án sjálfstæðrar bókunar."
                              );

                              const nextDocument =
                                await prisma.aiDetectedDocument.findFirst({
                                  where: {
                                    id: { not: document.id },
                                    reviewedAt: null,
                                    approvedAt: null,
                                    disposedAt: null,
                                    needsAttentionAt: null,
                                    receipt: { companyId: receipt.companyId },
                                  },
                                  orderBy: [{ date: "asc" }, { id: "asc" }],
                                  select: { id: true, receiptId: true },
                                });

                              if (nextDocument) {
                                redirect(
                                  `/fylgiskjol/${nextDocument.receiptId}?document=${nextDocument.id}`
                                );
                              }

                              redirect("/fylgiskjol");
                            }}
                            className="mt-3 rounded border border-blue-200 bg-blue-50 p-3"
                          >
                            <p className="text-sm text-blue-900">
                              Skjalið styður annan fjárhagsatburð og verður varðveitt án sjálfstæðrar bókunar.
                            </p>
                            <ActionSubmitButton
                              type="submit"
                              className="mt-2 rounded bg-blue-700 px-4 py-2 font-semibold text-white hover:bg-blue-800"
                            >
                              Afgreiða sem stuðningsskjal
                            </ActionSubmitButton>
                          </ActionForm>
                        )}

                        {canBook &&
                          needsEnvironmentCheck(document) && (
                            <ActionForm
                              action={async (formData) => {
                                "use server";
                                const reason = String(
                                  formData.get("environmentConfirmationReason") ?? ""
                                ).trim();
                                await confirmDetectedDocumentEnvironment(
                                  document.id,
                                  reason
                                );
                              }}
                              className="mt-3 rounded border border-green-200 bg-green-50 p-3"
                            >
                              <p className="text-sm font-semibold text-green-900">
                                Skjalið tilheyrir þessu umhverfi
                              </p>
                              <p className="mt-1 text-sm text-green-800">
                                Notaðu þetta þegar viðvörunin er rétt að skoða en skjalið tilheyrir engu að síður þessu bókhaldsumhverfi. Staðfestingin kennir GLÖGGT ekki bókunarreikninga.
                              </p>
                              {document.environmentReviewReason && (
                                <p className="mt-2 rounded border border-green-200 bg-white p-2 text-sm text-green-900">
                                  <strong>Ástæða skoðunar:</strong> {document.environmentReviewReason}
                                </p>
                              )}
                              <textarea
                                name="environmentConfirmationReason"
                                required
                                rows={2}
                                placeholder="T.d. reikningur er skráður á maka en varðar sameiginlegan kostnað þessa umhverfis."
                                className="mt-2 w-full rounded border border-gray-300 bg-white px-3 py-2 text-sm"
                              />
                              <ActionSubmitButton
                                type="submit"
                                className="mt-2 rounded bg-green-600 px-4 py-2 font-semibold text-white hover:bg-green-700"
                              >
                                Staðfesta að skjalið tilheyri þessu umhverfi
                              </ActionSubmitButton>
                            </ActionForm>
                          )}

                        {document.environmentConfirmedAt && (
                          <div className="mt-3 rounded border border-green-200 bg-green-50 p-3 text-sm text-green-900">
                            <p className="font-semibold">✓ Staðfest að skjalið tilheyri þessu umhverfi</p>
                            {document.environmentConfirmationReason && (
                              <p className="mt-1">{document.environmentConfirmationReason}</p>
                            )}
                          </div>
                        )}

                        {document.environmentConfirmedAt && !canDraftBooking(document) && !document.duplicateMarkedAt &&
                          document.documentRole === "REVIEW" &&
                          document.documentType === "ACCOUNTING_DOCUMENT" &&
                          document.bookingEntries.length === 0 && (
                            <div className="mt-3 rounded border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950">
                              <p className="font-semibold">Eldri greining – endurlesning er valkvæð</p>
                              <p className="mt-1">
                                Skjalið var lesið áður en umhverfisstaðfesting var aðskilin frá bókunargreiningu. Ef núverandi gögn duga þarftu ekki að kalla aftur á AI: veldu fyrsta bókunarlykilinn hér og GLÖGGT stofnar aðeins handvirk drög. Mótreikningur er ekki giskaður.
                              </p>
                              <ActionForm
                                action={async (formData) => {
                                  "use server";
                                  const side =
                                    String(formData.get("legacyDraftSide") ?? "DEBIT") === "CREDIT"
                                      ? "CREDIT"
                                      : "DEBIT";
                                  await continueLegacyDetectedDocumentWithManualDraft(document.id, {
                                    account: String(formData.get("legacyDraftAccount") ?? ""),
                                    text: String(formData.get("legacyDraftText") ?? ""),
                                    amount: Number(formData.get("legacyDraftAmount") ?? 0),
                                    side,
                                  });
                                  redirect(`/fylgiskjol/${receipt.id}?document=${document.id}`);
                                }}
                                className="mt-3 grid gap-3 md:grid-cols-2"
                              >
                                <div className="md:col-span-2">
                                  <label className="block font-semibold">Reikningslykill</label>
                                  <select
                                    name="legacyDraftAccount"
                                    required
                                    defaultValue=""
                                    className="mt-1 w-full rounded border border-amber-300 bg-white px-3 py-2"
                                  >
                                    <option value="" disabled>Veldu reikningslykil…</option>
                                    {accounts.map((account) => (
                                      <option key={account.number} value={account.number}>
                                        {account.number} – {account.name}
                                      </option>
                                    ))}
                                  </select>
                                </div>
                                <div>
                                  <label className="block font-semibold">Fjárhæð</label>
                                  <input
                                    name="legacyDraftAmount"
                                    type="number"
                                    min="0.01"
                                    step="0.01"
                                    required
                                    defaultValue={document.totalAmount ?? ""}
                                    className="mt-1 w-full rounded border border-amber-300 bg-white px-3 py-2"
                                  />
                                </div>
                                <div>
                                  <label className="block font-semibold">Hlið</label>
                                  <select
                                    name="legacyDraftSide"
                                    defaultValue="DEBIT"
                                    className="mt-1 w-full rounded border border-amber-300 bg-white px-3 py-2"
                                  >
                                    <option value="DEBIT">Debet</option>
                                    <option value="CREDIT">Kredit</option>
                                  </select>
                                </div>
                                <div className="md:col-span-2">
                                  <label className="block font-semibold">Bókunartexti</label>
                                  <input
                                    name="legacyDraftText"
                                    required
                                    defaultValue={
                                      document.environmentConfirmationReason?.trim() ||
                                      document.summary?.trim() ||
                                      document.merchantName?.trim() ||
                                      "Handvirk bókun úr núverandi gögnum"
                                    }
                                    className="mt-1 w-full rounded border border-amber-300 bg-white px-3 py-2"
                                  />
                                </div>
                                <div className="md:col-span-2 flex flex-wrap items-center gap-3">
                                  <ActionSubmitButton
                                    type="submit"
                                    className="rounded bg-amber-700 px-4 py-2 font-semibold text-white hover:bg-amber-800"
                                  >
                                    Nota núverandi gögn og halda áfram
                                  </ActionSubmitButton>
                                  <span className="text-xs text-amber-900">
                                    Ekkert AI-kall. Þú bætir mótreikningi við í næsta skrefi þegar greiðsluleið er staðfest.
                                  </span>
                                </div>
                              </ActionForm>
                            </div>
                          )}

                        {canBook && document.documentRole !== "INSIGHT_SOURCE" && document.documentRole !== "SUPPORTING" && (
                          <details className="mt-3 text-sm"><summary className="cursor-pointer">Skjal tilheyrir öðru umhverfi</summary>
                          <ActionForm
                            action={async (formData) => {
                              "use server";

                              const reason = String(
                                formData.get("outsideBusinessReason") ?? ""
                              ).trim();

                              await markDetectedDocumentOutsideBusiness(
                                document.id,
                                reason
                              );

                              const nextDocument =
                                await prisma.aiDetectedDocument.findFirst({
                                  where: {
                                    id: {
                                      not: document.id,
                                    },
                                    reviewedAt: null,
                                    approvedAt: null,
                                    disposedAt: null,
                                    needsAttentionAt: null,
                                    receipt: {
                                      companyId: receipt.companyId,
                                    },
                                  },
                                  orderBy: [
                                    {
                                      date: "asc",
                                    },
                                    {
                                      id: "asc",
                                    },
                                  ],
                                  select: {
                                    id: true,
                                    receiptId: true,
                                  },
                                });

                              if (nextDocument) {
                                redirect(
                                  `/fylgiskjol/${nextDocument.receiptId}?document=${nextDocument.id}`
                                );
                              }

                              redirect("/fylgiskjol");
                            }}
                            className="mt-3 rounded border border-slate-300 bg-slate-50 p-3"
                          >
                            <label
                              htmlFor={`outside-business-reason-${document.id}`}
                              className="block text-sm font-semibold text-slate-800"
                            >
                              Ástæða fyrir því að skjalið á ekki að tilheyra þessu umhverfi
                            </label>

                            <textarea
                              id={`outside-business-reason-${document.id}`}
                              name="outsideBusinessReason"
                              required
                              rows={2}
                              placeholder="T.d. skjal sem tilheyrir annarri kennitölu."
                              className="mt-2 w-full rounded border border-slate-300 bg-white px-3 py-2 text-sm"
                            />

                            <ActionSubmitButton
                              type="submit"
                              className="mt-2 rounded bg-slate-700 px-4 py-2 font-semibold text-white hover:bg-slate-800"
                            >
                              Afgreiða utan þessa umhverfis
                            </ActionSubmitButton>
                          </ActionForm>
                          </details>
                        )}

                        <ActionForm
                          action={async (formData) => {
                            "use server";
                            const text = String(formData.get("suggestionText") ?? "").trim();
                            await submitSuggestion({
                              companyId: receipt.companyId,
                              entityType: "AI_DETECTED_DOCUMENT",
                              entityId: document.id,
                              category: "WORKFLOW",
                              text,
                            });
                          }}
                          className="mt-3 rounded border border-violet-200 bg-violet-50 p-3"
                        >
                          <div className="flex items-center justify-between gap-3">
                            <div>
                              <p className="font-semibold text-violet-900">Ábending</p>
                              <p className="text-sm text-violet-800">
                                Hugbúnaður í þróun — ábendingar eru vel þegnar. Við metum kosti, galla og áhrif á vinnuflæði áður en ábending leiðir til breytingar.
                              </p>
                            </div>
                          </div>
                          <textarea
                            name="suggestionText"
                            required
                            rows={2}
                            placeholder="Hvað mætti GLÖGGT gera betur hér?"
                            className="mt-2 w-full rounded border border-violet-300 bg-white px-3 py-2 text-sm"
                          />
                          <p className="mt-1 text-xs text-violet-700">
                            Textinn þinn er varðveittur sem ábending og samhengi — ekki sem stafsetningar- eða málfarsþjálfunargagn.
                          </p>
                          <ActionSubmitButton
                            type="submit"
                            className="mt-2 rounded bg-violet-700 px-4 py-2 font-semibold text-white hover:bg-violet-800"
                          >
                            Senda ábendingu
                          </ActionSubmitButton>
                        </ActionForm>

                        {document.documentRole !== "INSIGHT_SOURCE" &&
                          document.documentRole !== "SUPPORTING" && (
                          document.needsAttentionAt ? (
                          <ActionForm
                            action={async () => {
                              "use server";
                              await restoreReceiptFromNeedsAttention(
                                receipt.id,
                                document.id,
                              );
                            }}
                            className="mt-2 rounded border border-amber-200 bg-amber-50 p-3"
                          >
                            <p className="text-sm text-amber-900">
                              {t.deferredForAttentionHelp}
                            </p>
                            <ActionSubmitButton
                              type="submit"
                              className="mt-2 rounded border border-amber-500 bg-white px-4 py-2 font-semibold text-amber-800 hover:bg-amber-100"
                            >
                              {t.restoreToReview}
                            </ActionSubmitButton>
                          </ActionForm>
                        ) : (
                          <ActionForm
                            action={async () => {
                              "use server";
                              await markReceiptNeedsAttention(
                                receipt.id,
                                document.id,
                              );
                              redirect("/fylgiskjol");
                            }}
                            className="mt-2"
                          >
                            <ActionSubmitButton
                              type="submit"
                              className="rounded bg-amber-500 px-4 py-2 font-semibold text-white hover:bg-amber-600"
                            >
                              {t.deferForAttention}
                            </ActionSubmitButton>
                            <p className="mt-1 text-xs text-slate-600">
                              {t.deferForAttentionHelp}
                            </p>
                          </ActionForm>
                        )
                        )}
</>
                      )}
                    </div>
                    </BookingEditGuard>
                    );
                  }
                )}
              </div>
            </div>
          )}
        </div>
        )}
      </div>

     

        
      
    </main>
  );
}
