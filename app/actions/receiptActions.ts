"use server";
import { lineVatOptions, splitInputVat, storedLineVat, type LineChoice } from "@/lib/receipts/line-input-vat";
import { canDraftBooking, needsEnvironmentCheck, initialBookingRows, assertMileageAccounts, excludesInputVat, isVehicleCredit, isInputVatAccount } from "@/lib/receipts/reading/booking-draft";
import { recognizesStructuredReceipt, tryParseStructuredReceipt } from "@/lib/receipts/reading/detailed-reader";
import { ReceiptAiBlocked, createReceiptAiConsent, prepareReceiptAiContext, runReceiptAiOperation, type ReceiptAiContext } from "@/lib/receipts/ai-policy";
import { readFinancial, recognizesFinancial, financialTemplate, sameFinancialOccurrence } from "@/lib/receipts/reading/financial";
import { attachFinancial, allowFinancialEvent, storedFinancialProposal } from "@/lib/receipts/reading/financial-booking";
import { readingWorkSnapshot } from "@/lib/receipts/reading-work-snapshot";
import { localDifferences, sourceType } from "@/lib/receipts/reading/assistance";
import { reviewReadingFields } from "@/lib/receipts/reading/review-transaction";
import { makeReadingDiagnostic, preserveReading, type ReadingAttempt } from "@/lib/receipts/reading-diagnostic";
import { confirmationAction } from "@/lib/receipts/reading/confirmation";
import { readFieldEvidence } from "@/lib/receipts/reading/field-evidence";
import {
  assertReviewedFinancialEventRefreshAllowed,
  findReviewedLiabilityAccount,
  invalidateReviewedFinancialDerivationsForContentChange,
  materializeReviewedFinancialDocument,
} from "@/lib/receipts/financial-event-materialization";
import { queueInsightForDocument } from "@/lib/insight/auto-enqueue";
import { runInsightWorker } from "@/lib/insight/worker";
import { persistReceiptDerivedInsight, persistDerivedInTransaction } from "@/lib/insight/receipt-derived";
import { recordAiUsage } from "@/lib/ai/usage";
import { getBookkeepingWorkflowSettings } from "@/lib/core/bookkeeping-workflow";
import {
  RECEIPT_PROCESSING_VERSION,
  DETERMINISTIC_RECEIPT_PURCHASE_LINE_VERSION,
  buildDetectedDocumentFingerprint,
  buildReceiptIngestKey,
  buildReceiptSourceSnapshot,
  dedupeDetectedDocuments,
  normalizeIdentityText,
  normalizePurchaseLine,
  normalizeReference,
  matchPurchaseLineToInventory,
  isInventoryEligiblePurchaseLine,
  shouldRunDeepInsight,
  tryParseDeterministicKontoSalesInvoice,
  tryParseDeterministicLabeledPurchaseInvoice,
  tryParseDeterministicPageReceiptBundle,
  tryParseDeterministicSinglePagePosReceipt,
  extractDeterministicPurchaseLinesForTemplate,
} from "@/lib/receipts/ingestion";
import {
  hasReceiptPromptDomainSignal,
  selectRelevantReceiptContext,
} from "@/lib/receipts/analysis-context";
import { assertReceiptSize } from "@/lib/receipts/file-limits";
import { validateReceiptUpload } from "@/lib/receipts/file-content";
import { unreadReceiptWhere, type ReceiptReadResult } from "@/lib/receipts/unread-reading";
import { isTableFile, tableSource, tableHasUnconfirmedSheets } from "@/lib/receipts/table-source";
import {
  assertTableBookingEntries,
  tableRowEvidence,
  tableStatementDeferralIds,
} from "@/lib/receipts/table-workflow";
import {
  requireActiveCompanyWriteAccess,
  requireActiveCompanyPrepareBookkeepingAccess,
  requireActiveCompanyReviewBookkeepingAccess,
  requireActiveCompanyBookAccess,
  requireActiveCompanyDeleteAccess,
  requireCompanyBookAccess,
  requireCompanyDeleteAccess,
  getEffectiveUser,
} from "@/lib/core/access-control";
import { cookies } from "next/headers";
import { after } from "next/server";
import { createReadStream } from "fs";
import OpenAI from "openai";
import {
  writeFile,
  readFile,
  unlink,
} from "fs/promises";
import path from "path";
import os from "os";
import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import { readCardPayment } from "@/lib/receipts/reading/core";
import { settlementIdentity, applyDecisions, canTeachAllCostLines, isCostAccount, readConfirmedVatBasis, ruleRecord, ruleScope,
  productDraftRows, bookingReviewProblem, purchaseReviewTotal } from "@/lib/receipts/confirmed-rules";
import { learnReviewedRules, loadReviewedRules } from "@/lib/receipts/confirmed-rule-repository";
import { deriveHistoricalDecisions, preserveHistoricalDecisions } from "@/lib/receipts/historical-accounting-decisions";
import { replaceBookingSuggestionStatus } from "@/lib/receipts/booking-suggestion-summary";
import { allocateWholeKronur, ISK_ROUNDING_POLICY, roundDraftKronur, splitWholeVat } from "@/lib/receipts/isk-rounding";
import { Prisma } from "@/app/generated/prisma/client";
import { getCompanyModuleSettings } from "@/lib/core/company-module-repository";
import { isCompanyModuleEnabled } from "@/lib/core/company-modules";
import { supabaseAdmin } from "@/lib/supabase";
import { revalidatePath } from "next/cache";
import { receiptInventoryText } from "@/lib/i18n/receipt-inventory";
import { extractPdfPositions, extractTextPagesFromPdfBuffer } from "@/lib/core/pdf-text";
import {
  getCanonicalIdentifierAliases,
  resolveCanonicalInsightEntity,
} from "@/lib/insight/entity-identity";
import {
  reconcileReceiptFromKnownFacts,
} from "@/lib/receipts/reconciliation";
import {
  buildGlobalProductCanonicalKey,
  globalProductCanonicalKeysEquivalent,
  inferReceiptContextFromAccount,
  inferReceiptContextFromGlobalProductKnowledge,
  productKindsForCompany,
  learnGlobalProductKnowledgeFromReview,
  readCanonicalPurchaseLines,
} from "@/lib/receipts/product-knowledge";
import {
  findStableRecurringBookingTemplate,
} from "@/lib/receipts/recurring-booking";
import {
  prepareReceiptNumberDocumentInstancesForBooking,
  readDuplicateIdentityState,
} from "@/lib/receipts/document-instance-booking";
import {
  DUPLICATE_REASON,
  evaluateDocumentDuplicatePair,
} from "@/lib/receipts/document-duplicate-reasons";
import {
  lockDocumentIdentityCompany,
} from "@/lib/receipts/document-instance-service";
import { assertFinalBookkeepingPosting, type PostingLine } from "@/lib/core/bookkeeping-final-posting";
import { assertManualReceiptPostingAvailable, assertUnpostedDocument, assertUnpostedReceipt } from "@/lib/core/bookkeeping-lifecycle-policy";

async function isInventoryModuleEnabled(companyId: number) {
  const moduleSettings = await getCompanyModuleSettings(companyId);
  return isCompanyModuleEnabled("birgdir", moduleSettings);
}

async function requireInventoryModuleEnabled(companyId: number) {
  if (!(await isInventoryModuleEnabled(companyId))) {
    throw new Error("Birgðakerfi er ekki virkt fyrir þetta fyrirtæki.");
  }
}

function readJsonStringField(value: unknown, key: string) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const field = Object.entries(value).find(([fieldName]) => fieldName === key)?.[1];
  return typeof field === "string" ? field : null;
}

type DetectedDocumentContentMutationReason =
  | "MANUAL_PREPARE"
  | "MERCHANT_CORRECTION"
  | "VAT_DEDUCTION"
  | "BOOKING_ENTRIES_UPDATE"
  | "BOOKING_ENTRY_ADD"
  | "BOOKING_ENTRY_DELETE"
  | "BOOKING_SUGGESTION_REBUILD"
  | "BOOKING_SUGGESTION_APPLY"
  | "LEGACY_MANUAL_DRAFT"
  | "LIABILITY_ACCOUNT_CHANGE";

async function claimDetectedDocumentContentMutation(
  tx: Prisma.TransactionClient,
  params: {
    companyId: number;
    receiptId: number;
    documentId: number;
    expectedRevision: number;
    userId: number | null;
    reason: DetectedDocumentContentMutationReason;
  },
) {
  const { companyId, receiptId, documentId, expectedRevision, userId, reason } = params;
  // Serialize canonical-content mutations with book/delete/identity operations.
  // Holding this transaction advisory lock is safe if caller already holds it.
  await lockDocumentIdentityCompany(tx, companyId);
  const current = await tx.aiDetectedDocument.findFirst({
    where: {
      id: documentId,
      receiptId,
      receipt: { companyId },
    },
    select: {
      contentRevision: true,
      reviewedContentRevision: true,
      reviewedAt: true,
      approvedAt: true,
      voucherNumber: true,
    },
  });

  if (!current) {
    throw new Error("Greint fylgiskjal fannst ekki lengur.");
  }
  if (current.approvedAt || current.voucherNumber != null) {
    throw new Error("Ekki er hægt að breyta fylgiskjali eftir bókun.");
  }
  if (current.contentRevision !== expectedRevision) {
    throw new Error(
      "Fylgiskjalið breyttist á meðan aðgerðin var í gangi. Endurhlaðið síðuna og reynið aftur.",
    );
  }

  const claim = await tx.aiDetectedDocument.updateMany({
    where: {
      id: documentId,
      contentRevision: expectedRevision,
      approvedAt: null,
      voucherNumber: null,
    },
    data: {
      contentRevision: { increment: 1 },
      reviewedAt: null,
      reviewedContentRevision: null,
    },
  });
  if (claim.count !== 1) {
    throw new Error(
      "Fylgiskjalið breyttist á meðan aðgerðin var í gangi. Endurhlaðið síðuna og reynið aftur.",
    );
  }

  let invalidated: { primaryEventIds: number[] };
  try {
    invalidated = await invalidateReviewedFinancialDerivationsForContentChange(tx, {
      companyId,
      documentId,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (message.startsWith("REVIEW_CONTENT_LOCKED|")) {
      throw new Error(
        "Ekki er hægt að breyta yfirförnu fylgiskjali eftir að afstemming eða greiðsla hefur verið staðfest. Aftengdu eða ógiltu staðfestinguna fyrst.",
      );
    }
    throw error;
  }

  await tx.receipt.updateMany({
    where: { id: receiptId, companyId, status: "REVIEWED" },
    data: { status: "NEW" },
  });

  if (current.reviewedAt || current.reviewedContentRevision != null) {
    await tx.auditEvent.create({
      data: {
        companyId,
        userId,
        entityType: "AiDetectedDocument",
        entityId: documentId,
        action: "INVALIDATE_DOCUMENT_REVIEW_CONTENT_CHANGED",
        parentEntityType: "Receipt",
        parentEntityId: receiptId,
        source: "USER",
        description:
          "Yfirferð fylgiskjals ógilt vegna breytingar á canonical bókunargögnum.",
        beforeData: {
          contentRevision: current.contentRevision,
          reviewedContentRevision: current.reviewedContentRevision,
          reviewedAt: current.reviewedAt?.toISOString() ?? null,
        },
        afterData: {
          contentRevision: current.contentRevision + 1,
          reviewedContentRevision: null,
          reviewedAt: null,
        },
        metadata: {
          reason,
          invalidatedPrimaryFinancialEventIds: invalidated.primaryEventIds,
        },
      },
    });
  }

  return {
    previousRevision: current.contentRevision,
    contentRevision: current.contentRevision + 1,
    reviewWasInvalidated: current.reviewedAt !== null,
  };
}

async function saveReceiptFile(
  file: File,
  companyId: number,
  providedBuffer?: Buffer,
) {
  assertReceiptSize(file.size);
  const buffer = providedBuffer ?? Buffer.from(await file.arrayBuffer());
  const verifiedContentType = validateReceiptUpload(file, buffer).contentType;
  const safeFileName = file.name
    .replace(/ð/gi, "d")
    .replace(/þ/gi, "th")
    .replace(/æ/gi, "ae")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9._-]/g, "_");

  const timestamp = Date.now();
  // A millisecond timestamp alone is not a unique Storage key across users.
  const storagePath = `${companyId}/${timestamp}-${crypto.randomUUID()}-${safeFileName}`;

  const { error } = await supabaseAdmin.storage
    .from("fylgiskjol")
    .upload(storagePath, buffer, {
      contentType: verifiedContentType,
      upsert: false,
    });

  if (error) {
    throw new Error(`Mistókst að vista fylgiskjal í Supabase: ${error.message}`);
  }

  // Supabase Storage is the durable source of truth. filePath is retained as
  // a compatibility/display path for older UI code; production must not rely
  // on a writable public/uploads directory.
  const fileName = `${timestamp}-${file.name}`;

  return {
    fileName,
    filePath: `/uploads/${fileName}`,
    storagePath,
  };
}

async function downloadReceiptBuffer(receipt: {
  storagePath?: string | null;
  filePath?: string | null;
}) {
  if (receipt.storagePath) {
    const { data, error } = await supabaseAdmin.storage
      .from("fylgiskjol")
      .download(receipt.storagePath);

    if (error || !data) {
      throw new Error(
        `Mistókst að sækja frumskjal úr Supabase: ${error?.message ?? "skrá fannst ekki"}`
      );
    }

    return Buffer.from(await data.arrayBuffer());
  }

  // Legacy fallback for older local-only receipts.
  if (receipt.filePath) {
    const fullPath = path.join(process.cwd(), "public", receipt.filePath);
    return readFile(fullPath);
  }

  throw new Error("Ekkert stafrænt frumskjal er tengt þessu fylgiskjali.");
}

async function archiveReceiptFile(receiptId: number) {
  const receipt = await prisma.receipt.findUnique({
    where: {
      id: receiptId,
    },
    include: {
      aiDetectedDocuments: true,
    },
  });

  if (!receipt) {
    throw new Error("Fylgiskjal fannst ekki.");
  }

  if (
    receipt.aiDetectedDocuments.length === 0 &&
    receipt.voucherNumber === null
  ) {
    return;
  }

  const isManualReceipt =
    receipt.aiDetectedDocuments.length === 0 &&
    receipt.voucherNumber !== null;

  const allApproved = isManualReceipt
    ? receipt.status === "APPROVED"
    : receipt.aiDetectedDocuments.every(
        (document) =>
          document.approvedAt !== null &&
          document.voucherNumber !== null
      );

  if (!allApproved) {
    return;
  }

  const voucherNumbers = isManualReceipt
    ? [receipt.voucherNumber]
    : receipt.aiDetectedDocuments
        .map((document) => document.voucherNumber)
        .filter((number): number is number => number !== null)
        .sort((a, b) => a - b);

  const firstVoucherNumber = voucherNumbers[0];
  const lastVoucherNumber = voucherNumbers[voucherNumbers.length - 1];

  const voucherFolderName =
    firstVoucherNumber === lastVoucherNumber
      ? String(firstVoucherNumber)
      : `${firstVoucherNumber}-${lastVoucherNumber}`;

  const documentDate = receipt.aiDetectedDocuments[0]?.date ?? receipt.date;

  if (!documentDate || !receipt.fileName) {
    return;
  }

  const year = String(documentDate.getFullYear());
  const month = String(documentDate.getMonth() + 1).padStart(2, "0");
  const archivedFileName = `${voucherFolderName}-${receipt.fileName}`;
  const newPublicPath =
    `/uploads/fylgiskjol/${year}/${month}/${voucherFolderName}/${archivedFileName}`;

  if (receipt.storagePath) {
    const newStoragePath =
      `${receipt.companyId}/fylgiskjol/${year}/${month}/${voucherFolderName}/${archivedFileName}`;

    if (receipt.storagePath !== newStoragePath) {
      const { error } = await supabaseAdmin.storage
        .from("fylgiskjol")
        .move(receipt.storagePath, newStoragePath);

      if (error) {
        throw new Error(`Mistókst að færa fylgiskjal í skjalasafn: ${error.message}`);
      }
    }

    await prisma.receipt.update({
      where: { id: receipt.id },
      data: {
        filePath: newPublicPath,
        storagePath: newStoragePath,
      },
    });
    return;
  }

  // Legacy local-only receipts are left in place in production. They can be
  // migrated to Supabase separately instead of relying on a writable bundle.
  if (receipt.filePath === newPublicPath) {
    return;
  }
}

async function runAutomaticInsightForDocuments(documentIds: number[]) {
  for (const documentId of documentIds) {
    try {
      const document = await prisma.aiDetectedDocument.findUnique({
        where: { id: documentId },
        select: {
          id: true,
          merchantName: true,
          merchantKennitala: true,
          date: true,
          receiptNumber: true,
          totalAmount: true,
          summary: true,
          documentType: true,
          documentRole: true,
          classificationConfidence: true,
          environmentReviewRequired: true,
          paymentSchedule: true,
          extractionMetadata: true,
          disposition: true,
          insightMode: true,
          duplicateMarkedAt: true,
          _count: {
            select: { bookingEntries: true },
          },
        },
      });

      if (!document) continue;

      // Sterk tvíteknivísbending stöðvar sjálfvirka Innsýn-vinnslu þar til
      // notandi hefur staðfest eða hafnað tvíritinu. persistReceiptDerivedInsight
      // hreinsar jafnframt eldri afleiddar staðreyndir fyrir tvírit án AI-kalls.
      if (document.duplicateMarkedAt) {
        await persistReceiptDerivedInsight(documentId);
        continue;
      }

      // Local financial readings persist their observations atomically, including in batch mode.
      if (document.insightMode === "RECEIPT_DERIVED" &&
          ruleRecord(ruleRecord(document.extractionMetadata).canonicalExtraction).financialEvidence) continue;

      // Varnarregla: þegar fylgiskjalagreiningin hefur þegar búið til
      // raunverulegar bókunarlínur má sjálfvirk Innsýn aldrei lesa sama
      // frumskjalið aftur með AI. Jafnvel ósamræmd legacy flokkun eins og
      // INSIGHT_ONLY má ekki trompa þá staðreynd að skjalið er bókanlegt.
      if (document._count.bookingEntries > 0) {
        await persistReceiptDerivedInsight(documentId);
        continue;
      }

      const deepInsightRequired = shouldRunDeepInsight({
        ...document,
        bookingEntryCount: document._count.bookingEntries,
        date: document.date?.toISOString() ?? null,
      });

      if (!deepInsightRequired) {
        await persistReceiptDerivedInsight(documentId);
        continue;
      }

      const insightResult = await queueInsightForDocument({
        documentId,
        enabled: true,
        source: "SYSTEM",
        trigger: "RECEIPT_ANALYSIS",
      });

      if (insightResult.status === "AI_DISABLED") {
        await persistReceiptDerivedInsight(documentId);
        continue;
      }
      if (insightResult.created && insightResult.jobId) {
        await prisma.aiDetectedDocument.update({ where: { id: documentId }, data: { insightMode: "DEEP_AI" } });
        await runInsightWorker({
          jobId: insightResult.jobId,
          maxItems: 1,
        });
      }
    } catch (error) {
      console.error(
        `Sjálfvirk Innsýn mistókst fyrir skjal ${documentId}:`,
        error,
      );
    }
  }
}

export async function createReceipt(formData: FormData) {
  await requireActiveCompanyPrepareBookkeepingAccess();

  const file = formData.get("file") as File;
  if (!(file instanceof File) || file.size === 0) {
    throw new Error("Ekkert fylgiskjal var valið.");
  }

  assertReceiptSize(file.size);
  const buffer = Buffer.from(await file.arrayBuffer());
  const validatedUpload = validateReceiptUpload(file, buffer);
  const fileHash = crypto
    .createHash("sha256")
    .update(buffer)
    .digest("hex");

  const receiptNumber = String(formData.get("receiptNumber") || "").trim();
  const cookieStore = await cookies();
  const activeCompanyId = cookieStore.get("activeCompanyId")?.value;

  if (!activeCompanyId) {
    throw new Error("Ekkert virkt fyrirtæki er valið.");
  }

  const companyId = Number(activeCompanyId);
  if (!Number.isInteger(companyId)) {
    throw new Error("Ógilt fyrirtækjaauðkenni.");
  }

  const ingestKey = buildReceiptIngestKey(companyId, fileHash);

  const processingMode = formData.get("processingMode") ?? "AUTO";
  if (processingMode !== "SAVE_ONLY" && processingMode !== "AUTO") {
    throw new Error("Ógild vinnslustilling fylgiskjals.");
  }
  const workflow = await getBookkeepingWorkflowSettings(companyId);
  const analysisScheduled =
    !validatedUpload.table && processingMode === "AUTO" && workflow.preparationMode !== "MANUAL";

  const existingFile = await prisma.receipt.findFirst({
    where: {
      companyId,
      OR: [{ fileHash }, { ingestKey }],
    },
    select: { id: true },
  });

  if (existingFile) {
    throw new Error("Þetta skjal hefur þegar verið sótt fyrir þetta fyrirtæki.");
  }

  // Gögn fyrst: PDF-textalag og einfaldar deterministic vísbendingar eru lesnar
  // áður en nokkurt AI-kall fer af stað. Myndir/skönnuð PDF halda áfram örugglega
  // með tómt snapshot og fá sjónrænan lestur síðar.
  const sourceSnapshot = validatedUpload.table ? {
    sourceText: null, sourceTextHash: null, sourceTextSource: "TABLE_SOURCE_V1",
    deterministicData: JSON.parse(JSON.stringify({ tableSource: validatedUpload.table })),
  } : await buildReceiptSourceSnapshot({
    fileName: file.name,
    buffer,
  });

  const uploaded = await saveReceiptFile(file, companyId, buffer);

  let createdReceipt: { id: number };

  try {
    createdReceipt = await prisma.receipt.create({
      data: {
        date: formData.get("date")
          ? new Date(String(formData.get("date")))
          : null,
        description:
          String(formData.get("description") || "").trim() ||
          (validatedUpload.table ? "Tafla bíður yfirferðar" : "Ólesið fylgiskjal"),
        amount: formData.get("amount") ? Number(formData.get("amount")) : 0,
        receiptNumber: receiptNumber || null,
        companyId,
        fileName: uploaded.fileName,
        filePath: uploaded.filePath,
        storagePath: uploaded.storagePath,
        fileHash,
        ingestKey,
        sourceText: sourceSnapshot.sourceText,
        sourceTextHash: sourceSnapshot.sourceTextHash,
        sourceTextSource: sourceSnapshot.sourceTextSource,
        deterministicData: sourceSnapshot.deterministicData,
        processingVersion: RECEIPT_PROCESSING_VERSION,
        status: "NEW",
      },
      select: { id: true },
    });
  } catch (error) {
    // Race-safe vörn: ingestKey er unique. Ef sama skrá kemur samtímis inn
    // vinnur aðeins önnur færslan; orphan upload er hreinsaður strax.
    const code =
      error && typeof error === "object" && "code" in error
        ? String((error as { code?: unknown }).code ?? "")
        : "";

    if (code === "P2002") {
      await supabaseAdmin.storage
        .from("fylgiskjol")
        .remove([uploaded.storagePath])
        .catch(() => undefined);

      throw new Error("Þetta skjal hefur þegar verið sótt fyrir þetta fyrirtæki.");
    }

    throw error;
  }

  // Reception never needs booking lines. Keep the original and duplicate keys,
  // but do not even schedule background analysis when automatic reading is off.
  if (!analysisScheduled) {
    revalidatePath("/fylgiskjol");
    return { receiptId: createdReceipt.id, analysisScheduled: false };
  }

  const backgroundAnalysisStartedAt = new Date();

  after(async () => {
    try {
      const analysisResult = await analyzeReceiptWithAI(createdReceipt.id);
      await runAutomaticInsightForDocuments(analysisResult.createdDocumentIds);
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : String(error ?? "Óþekkt villa");

      console.error(
        `Vinnsla fylgiskjals mistókst fyrir fylgiskjal ${createdReceipt.id}:`,
        error,
      );

      // AiUsage er aðeins skráð þegar OpenAI var raunverulega kallað og svaraði.
      // 0-AI deterministic leiðin býr því aldrei til AiUsage. Ef slík færsla er
      // til úr ÞESSARI keyrslu vitum við að AI-kallið tókst en eftirvinnsla bilaði.
      const successfulAiCall = await prisma.aiUsage.findFirst({
        where: {
          receiptId: createdReceipt.id,
          action: "RECEIPT_ANALYSIS",
          success: true,
          createdAt: { gte: backgroundAnalysisStartedAt },
        },
        orderBy: { createdAt: "desc" },
        select: { id: true, operationKey: true, createdAt: true },
      });

      const aiResponded = Boolean(successfulAiCall);
      const visibleStatus = aiResponded
        ? "AI svaraði en úrvinnsla niðurstöðu mistókst"
        : "Vinnsla fylgiskjals mistókst";
      const auditAction = aiResponded
        ? "RECEIPT_ANALYSIS_POSTPROCESS_FAILED"
        : "RECEIPT_ANALYSIS_FAILED";
      const auditDescription = aiResponded
        ? `AI-kall tókst, en vistun eða úrvinnsla niðurstöðunnar mistókst: ${errorMessage}`
        : `Vinnsla fylgiskjals mistókst áður en staðfest AI-svar lá fyrir: ${errorMessage}`;

      await prisma.$transaction([
        prisma.receipt.update({
          where: { id: createdReceipt.id },
          data: {
            status: "NEEDS_ATTENTION",
            ocrStatus: visibleStatus,
          },
        }),
        prisma.auditEvent.create({
          data: {
            companyId,
            entityType: "Receipt",
            entityId: createdReceipt.id,
            action: auditAction,
            source: "SYSTEM",
            description: auditDescription.slice(0, 1500),
            metadata: {
              processingVersion: RECEIPT_PROCESSING_VERSION,
              aiCallSucceeded: aiResponded,
              aiUsageId: successfulAiCall?.id ?? null,
              operationKey: successfulAiCall?.operationKey ?? null,
              errorMessage: errorMessage.slice(0, 4000),
            },
          },
        }),
      ]).catch((persistError) => {
        console.error(
          `Mistókst að varðveita villurekjanleika fyrir fylgiskjal ${createdReceipt.id}:`,
          persistError,
        );
      });
    }
  });

  revalidatePath("/fylgiskjol");

  return {
    receiptId: createdReceipt.id,
    analysisScheduled: true,
  };
}

export async function createManualReceipt(formData: FormData) {
  await requireActiveCompanyPrepareBookkeepingAccess();
  const file = formData.get("file");
  if (file instanceof File && isTableFile(file.name)) {
    throw new Error("Notaðu Nýtt fylgiskjal fyrir XLSX og CSV svo hver hreyfing fari í sérstaka yfirferð áður en bókað er.");
  }


  const cookieStore = await cookies();
  const activeCompanyId =
    cookieStore.get("activeCompanyId")?.value;

  if (!activeCompanyId) {
    throw new Error("Ekkert virkt fyrirtæki er valið.");
  }

  const rawDate =
    String(formData.get("date") || "").trim();

  let parsedDate: Date | null = null;

  if (rawDate) {
    const match = rawDate.match(
      /^(\d{2})\.(\d{2})\.(\d{4})$/
    );

    if (!match) {
      throw new Error(
        "Dagsetning verður að vera á forminu dd.mm.áááá."
      );
    }

    const [, day, month, year] = match;

    parsedDate = new Date(
      Number(year),
      Number(month) - 1,
      Number(day)
    );
  }

  const companyId = Number(activeCompanyId);
  const rawVoucherNumber =
    String(formData.get("voucherNumber") || "").trim();

  const voucherNumber =
    rawVoucherNumber !== ""
      ? Number(rawVoucherNumber)
      : null;

  if (
    voucherNumber !== null &&
    (!Number.isInteger(voucherNumber) || voucherNumber <= 0)
  ) {
    throw new Error("Fylgiskjalsnúmer verður að vera jákvæð heiltala.");
  }

  if (voucherNumber !== null) {
    const existingVoucher = await prisma.receipt.findFirst({
      where: {
        companyId,
        voucherNumber,
      },
    });

    if (existingVoucher) {
      throw new Error(
        `Fylgiskjalsnúmer ${voucherNumber} er þegar í notkun.`
      );
    }
  }

  // Validate first, then upload. This avoids leaving an orphan Storage object
  // when a manual voucher number is invalid or already in use.
  const uploaded =
    file instanceof File && file.size > 0
      ? await saveReceiptFile(file, companyId)
      : null;

  let createdReceipt: { id: number };

  try {
    createdReceipt = await prisma.receipt.create({
      data: {
        date: parsedDate,
        description:
          String(formData.get("description") || "").trim() ||
          "Handvirkt fylgiskjal",
        amount: formData.get("amount")
          ? Number(formData.get("amount"))
          : 0,
        receiptNumber:
          String(formData.get("receiptNumber") || "").trim() || null,
        voucherNumber,
        merchantName:
          String(formData.get("merchantName") || "").trim() || null,
        merchantKennitala:
          String(formData.get("merchantKennitala") || "").trim() || null,
        companyId,
        fileName: uploaded?.fileName ?? null,
        filePath: uploaded?.filePath ?? null,
        storagePath: uploaded?.storagePath ?? null,
        status: "NEW",
      },
      select: { id: true },
    });
  } catch (error) {
    // Only a definite insert rejection justifies deleting the uploaded original.
    // On a connection error, the database may already have committed the row.
    // Removing Storage then would leave a receipt without its source document.
    const code =
      error && typeof error === "object" && "code" in error
        ? String((error as { code?: unknown }).code ?? "")
        : "";

    if (code === "P2002" && uploaded?.storagePath) {
      await supabaseAdmin.storage
        .from("fylgiskjol")
        .remove([uploaded.storagePath])
        .catch(() => undefined);
    }

    throw error;
  }

  revalidatePath("/fylgiskjol");

  return {
    receiptId: createdReceipt.id,
  };
}


export async function prepareExistingReceiptManually(
  receiptId: number,
  documentId: number | null,
  formData: FormData,
  bookingEntries: {
    account: string;
    text: string;
    debit: number;
    credit: number;
  }[],
) {
  const companyId = await requireActiveCompanyPrepareBookkeepingAccess();
  const user = await getEffectiveUser();

  if (!user) {
    throw new Error("Innskráning er nauðsynleg.");
  }

  if (bookingEntries.length === 0) {
    throw new Error("Engar bókunarlínur eru skráðar.");
  }

  const rawDate = String(formData.get("date") || "").trim();
  const dateMatch = rawDate.match(/^(\d{2})\.(\d{2})\.(\d{4})$/);

  if (!dateMatch) {
    throw new Error("Dagsetning verður að vera á forminu dd.mm.áááá.");
  }

  const [, day, month, year] = dateMatch;
  const parsedDate = new Date(
    Number(year),
    Number(month) - 1,
    Number(day),
  );

  const rawAmount = String(formData.get("amount") || "").trim();
  const amount = Number(rawAmount);

  if (rawAmount === "" || !Number.isFinite(amount)) {
    throw new Error("Upphæð verður að vera gild tala.");
  }

  const debitTotal = bookingEntries.reduce(
    (sum, entry) => sum + Number(entry.debit || 0),
    0,
  );
  const creditTotal = bookingEntries.reduce(
    (sum, entry) => sum + Number(entry.credit || 0),
    0,
  );

  if (Math.abs(debitTotal - creditTotal) > 0.005) {
    throw new Error("Debet og kredit verða að stemma áður en sent er í yfirferð.");
  }

  const receipt = await prisma.receipt.findFirst({
    where: {
      id: receiptId,
      companyId,
      status: { not: "APPROVED" },
    },
    include: {
      aiDetectedDocuments: true,
    },
  });

  if (!receipt) {
    throw new Error("Óunnið fylgiskjal fannst ekki í þessu umhverfi.");
  }

  const requestedDocument =
    documentId == null
      ? null
      : receipt.aiDetectedDocuments.find(
          (document) => document.id === documentId,
        );

  if (documentId != null && !requestedDocument) {
    throw new Error("Valinn hluti fylgiskjalsins fannst ekki.");
  }

  if (
    requestedDocument &&
    (requestedDocument.approvedAt ||
      requestedDocument.voucherNumber != null ||
      requestedDocument.disposedAt ||
      requestedDocument.disposition)
  ) {
    throw new Error("Þessi hluti fylgiskjalsins hefur þegar verið afgreiddur.");
  }

  const description =
    String(formData.get("description") || "").trim() ||
    "Handvirkt undirbúið fylgiskjal";
  const merchantName =
    String(formData.get("merchantName") || "").trim() || null;
  const merchantKennitala =
    String(formData.get("merchantKennitala") || "").trim() || null;
  const receiptNumber =
    String(formData.get("receiptNumber") || "").trim() || null;

  const preparedDocumentId = await prisma.$transaction(async (tx) => {
    if (requestedDocument) {
      await claimDetectedDocumentContentMutation(tx, {
        companyId,
        receiptId: receipt.id,
        documentId: requestedDocument.id,
        expectedRevision: requestedDocument.contentRevision,
        userId: user.id,
        reason: "MANUAL_PREPARE",
      });
    }

    await tx.receipt.update({
      where: { id: receipt.id },
      data: requestedDocument
        ? {
            // Receipt can contain multiple detected documents. Keep shared
            // receipt-level accounting metadata untouched when preparing one
            // existing document manually; only reset the container workflow
            // status so the selected document can continue to review.
            status: "NEW",
          }
        : {
            date: parsedDate,
            description,
            amount,
            merchantName,
            merchantKennitala,
            receiptNumber,
            status: "NEW",
          },
    });

    let targetDocumentId: number;

    if (requestedDocument) {
      await tx.aiDetectedDocumentEntry.deleteMany({
        where: { documentId: requestedDocument.id },
      });

      await tx.aiDetectedDocument.update({
        where: { id: requestedDocument.id },
        data: {
          merchantName,
          merchantKennitala,
          date: parsedDate,
          receiptNumber,
          totalAmount: amount,
          summary: description,
          documentType: "ACCOUNTING_DOCUMENT",
          documentRole: "BOOKABLE",
          classificationConfidence: null,
          classificationSource: "MANUAL",
          classifiedAt: new Date(),
          reviewedAt: null,
          reviewedContentRevision: null,
          environmentReviewRequired: false,
          environmentReviewReason: null,
          bookingEntries: {
            create: bookingEntries.map((entry) => ({
              account: entry.account,
              text: entry.text,
              debit: entry.debit,
              credit: entry.credit,
            })),
          },
        },
      });

      targetDocumentId = requestedDocument.id;
    } else {
      const createdDocument = await tx.aiDetectedDocument.create({
        data: {
          receiptId: receipt.id,
          merchantName,
          merchantKennitala,
          date: parsedDate,
          receiptNumber,
          totalAmount: amount,
          summary: description,
          documentType: "ACCOUNTING_DOCUMENT",
          documentRole: "BOOKABLE",
          classificationConfidence: null,
          classificationSource: "MANUAL",
          classifiedAt: new Date(),
          environmentReviewRequired: false,
          environmentReviewReason: null,
          bookingEntries: {
            create: bookingEntries.map((entry) => ({
              account: entry.account,
              text: entry.text,
              debit: entry.debit,
              credit: entry.credit,
            })),
          },
        },
      });

      targetDocumentId = createdDocument.id;
    }

    await tx.auditEvent.create({
      data: {
        companyId,
        userId: user.id,
        entityType: "AiDetectedDocument",
        entityId: targetDocumentId,
        parentEntityType: "Receipt",
        parentEntityId: receipt.id,
        action: "PREPARE_RECEIPT_MANUALLY",
        source: "USER",
        description: "Fylgiskjal undirbúið handvirkt og sent í yfirferð.",
        metadata: {
          receiptId: receipt.id,
          documentId: targetDocumentId,
          preparationMethod: "MANUAL",
          aiRequired: false,
          merchantName,
          receiptNumber,
          documentDate: parsedDate.toISOString(),
          totalAmount: amount,
          bookingEntries: bookingEntries.map((entry) => ({
            account: entry.account,
            text: entry.text,
            debit: entry.debit,
            credit: entry.credit,
          })),
        },
      },
    });

    return targetDocumentId;
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });

  revalidatePath(`/fylgiskjol/${receipt.id}`);
  revalidatePath("/fylgiskjol");
  revalidatePath("/fylgiskjol/handvirkt");

  return {
    receiptId: receipt.id,
    documentId: preparedDocumentId,
  };
}

export async function addReceiptEntries(receiptId: number) {
  // Former demo action wrote fixed amounts and circumvented normal posting.
  // Keep its explicit company-scoped access check but reject the legacy path.
  const companyId = await requireActiveCompanyBookAccess();
  const receipt = await prisma.receipt.findFirst({
    where: { id: receiptId, companyId },
    select: { id: true },
  });
  if (!receipt) throw new Error("Fylgiskjal fannst ekki.");
  throw new Error("Þessi eldri bókunarleið er lokuð. Notaðu yfirferð og endanlega bókun.");
}

export async function saveOcrResult(

  receiptId: number,
  data: {
    merchantName?: string;
    ocrText?: string;
    ocrConfidence?: number;
    ocrStatus?: string;
  }
) {
  const companyId = await requireActiveCompanyPrepareBookkeepingAccess();
  const updated = await prisma.receipt.updateMany({
    where: {
      id: receiptId,
      companyId,
    },
    data: {
      merchantName: data.merchantName ?? null,
      ocrText: data.ocrText ?? null,
      ocrConfidence: data.ocrConfidence ?? null,
      ocrStatus: data.ocrStatus ?? null,
    },
  });

  if (updated.count !== 1) {
    throw new Error("Fylgiskjal fannst ekki.");
  }

  revalidatePath(`/fylgiskjol/${receiptId}`);
}
function isVatPostingAccount(account: {
  type?: string | null;
  entryRole?: string | null;
  vatTreatment?: string | null;
}) {
  return (
    account.type === "VAT_INPUT" ||
    account.type === "VAT_OUTPUT" ||
    account.entryRole === "VAT_INPUT" ||
    account.entryRole === "VAT_OUTPUT"
  );
}

// Must run inside the SAME DB transaction as claim, voucher and ledger writes.
// The caller's suggested account list is not authoritative.
async function assertPersistedPostingLines(
  tx: Prisma.TransactionClient,
  companyId: number,
  entries: readonly PostingLine[],
  postingDate: Date | null | undefined,
) {
  const accounts = await tx.account.findMany({
    where: {
      companyId,
      number: { in: [...new Set(entries.map((entry) => entry.account))] },
    },
    select: { number: true, isActive: true },
  });
  assertFinalBookkeepingPosting(entries, accounts, postingDate);
}

async function assertCompanyVatPostingAllowed(
  tx: any,
  company: { id: number; vatRegistered: boolean | null },
  entries: { account: string }[],
  metadata?: unknown
) {
  if ((company.vatRegistered === true && !excludesInputVat(metadata)) || entries.length === 0) {
    return;
  }

  const accountNumbers = [...new Set(entries.map((entry) => entry.account))];
  const accounts = await tx.account.findMany({
    where: {
      companyId: company.id,
      number: { in: accountNumbers },
    },
    select: {
      number: true,
      type: true,
      entryRole: true,
      vatTreatment: true,
    },
  });

  assertMileageAccounts(metadata, entries, accounts);
  if (company.vatRegistered === true) return;
  const vatAccounts = accounts
    .filter(isVatPostingAccount)
    .map((account: { number: string }) => account.number);

  if (vatAccounts.length === 0) {
    return;
  }

  if (company.vatRegistered === false) {
    throw new Error(
      `Ekki er hægt að bóka VSK á reikning ${vatAccounts.join(", ")} vegna þess að fyrirtækið er merkt „Nei, ekki VSK-skráð“. Bókaðu heildarupphæð án innskatts/útskatts.`
    );
  }

  throw new Error(
    `Ekki er hægt að bóka VSK á reikning ${vatAccounts.join(", ")} fyrr en VSK-skráningarstaða fyrirtækisins hefur verið staðfest.`
  );
}

async function analyzeReceiptWithAIInternal(receiptId: number, options: { skipAccessCheck?: boolean; skipRevalidate?: boolean; consentId?: number } = {}) {
  const attempt: ReadingAttempt = { startedAt: Date.now(), method: "LOCAL", template: null, reason: null, sourceHash: null, uploads: 0, calls: 0 };
  try { return await performReceiptAnalysis(receiptId, options, attempt); }
  catch (error) {
    const blocked = error instanceof ReceiptAiBlocked;
    if (!attempt.reason) attempt.reason = "FAILED";
    const state = blocked ? (error.mode === "ASK" ? "AI_ASK" : error.mode === "OFF" ? "AI_OFF" : "AI_BLOCKED") : "FAILED";
    const prior = await prisma.receipt.findUniqueOrThrow({
      where: { id: receiptId }, select: { readingDiagnostic: true, analysisLeaseUntil: true },
    });
    if (prior.analysisLeaseUntil && prior.analysisLeaseUntil.getTime() === attempt.leaseUntil?.getTime() && prior.analysisLeaseUntil.getTime() > Date.now()) {
      await prisma.receipt.updateMany({
        where: { id: receiptId, analysisLeaseUntil: prior.analysisLeaseUntil },
        data: { readingDiagnostic: {
          ...preserveReading(prior.readingDiagnostic, makeReadingDiagnostic(attempt, state)),
          ...(blocked ? { policyMessage: error.message } : {}),
        } },
      });
    }
    if (blocked) return { createdDocumentIds: [] as number[], blockedMode: error.mode, blockedMessage: error.message };
    throw error;
  } finally {
    if (!options.skipRevalidate) { revalidatePath("/fylgiskjol/" + receiptId); revalidatePath("/fylgiskjol"); }
  }
}

async function performReceiptAnalysis(
  receiptId: number,
  options: { skipAccessCheck?: boolean; skipRevalidate?: boolean; consentId?: number },
  attempt: ReadingAttempt
) {
  let openaiClient: OpenAI | null = null;
  const getOpenAi = () => {
    if (!openaiClient) {
      openaiClient = new OpenAI({
        apiKey: process.env.OPENAI_API_KEY,
        timeout: 180 * 1000,
        maxRetries: 0,
      });
    }
    return openaiClient;
  };
  if (!options.skipAccessCheck) {
    await requireActiveCompanyPrepareBookkeepingAccess();
  }
  const receipt = await prisma.receipt.findUnique({
    where: {
      id: receiptId,
    },
    include: {
      company: {
        include: {
          accounts: {
            where: {
              isActive: true,
            },
            orderBy: {
              number: "asc",
            },
          },
        },
      },
    },
  });

  if (!receipt) {
    throw new Error("Fylgiskjal fannst ekki.");
  }

  const previousReview=receipt.readingDiagnostic as {review?:unknown;reviewDraft?:{corrections?:object}}|null;
  if(previousReview?.review || Object.keys(previousReview?.reviewDraft?.corrections ?? {}).length)
    throw new Error("Handvirk yfirferð er til staðar. Endurlestur má ekki yfirskrifa hana.");
  attempt.leaseUntil = receipt.analysisLeaseUntil;
  const workSnapshot = await readingWorkSnapshot(prisma, receiptId);
  if (isTableFile(receipt.fileName) || tableSource(receipt.deterministicData)) {
    throw new Error("Töflufylgiskjöl eru lesin án AI. Opnaðu töfluyfirferð fylgiskjalsins.");
  }

  // Varðveitum handvirkt staðfest lánsnúmer yfir endurlestur.
  // Þetta gerir GLÖGGT kleift að nota lánsnúmer sem notandi hefur
  // staðfest þegar númerið er ekki læsilegt á frumskjalinu.
  const manualLoanHintDocuments = await prisma.aiDetectedDocument.findMany({
    where: { receiptId },
    select: {
      pageNumber: true,
      entityLinks: {
        where: {
          role: "LOAN",
          source: "USER",
        },
        select: {
          entity: {
            select: {
              id: true,
              name: true,
              identifierValue: true,
              status: true,
            },
          },
        },
      },
    },
  });

  const manualLoanHints = manualLoanHintDocuments
    .flatMap((document) =>
      document.entityLinks.map((link) => ({
        pageNumber: document.pageNumber,
        entityId: link.entity.id,
        name: link.entity.name,
        loanNumber: link.entity.identifierValue?.trim() ?? "",
        status: link.entity.status,
      }))
    )
    .filter(
      (hint) =>
        hint.loanNumber.length > 0 && hint.status === "ACTIVE"
    );

  const finalizedDetectedDocument = await prisma.aiDetectedDocument.findFirst({
    where: {
      receiptId,
      OR: [
        { voucherNumber: { not: null } },
        { disposedAt: { not: null } },
      ],
    },
    select: { id: true },
  });

  if (!options.skipAccessCheck) {
    const unresolvedDuplicate = await prisma.aiDetectedDocument.findFirst({
      where: {
        receiptId,
        duplicateMarkedAt: { not: null },
        disposedAt: null,
      },
      select: { id: true },
    });

    if (unresolvedDuplicate) {
      throw new Error(
        "Fylgiskjalið inniheldur óafgreidda tvíteknivísbendingu. Staðfesta þarf tvíritið eða hafna vísbendingunni áður en AI-endurlestur er leyfður."
      );
    }
  }

  if (finalizedDetectedDocument) {
    throw new Error(
      "Ekki er hægt að endurlesa fylgiskjal sem hefur þegar verið bókað eða endanlega afgreitt."
    );
  }

  if (receipt.company.accounts.length === 0) {
    throw new Error(
      "Fyrirtækið er ekki með virkan reikningslykil."
    );
  }

  const companyAccountPromptText =
    receipt.company.accounts
      .map(
        (account) =>
          `${account.number} – ${account.name} [${account.type}]`
      )
      .join("\n");

  // Gefum AI aðeins staðfesta lánþekkingu sem GLÖGGT á nú þegar.
  // Þetta gerir nýju fylgiskjali kleift að búa til fulla bókunartillögu
  // í sama lestri, í stað þess að serverinn finni lánatenginguna fyrst eftir
  // að AI hefur þegar skilað tómum bookingEntries.
  const confirmedLoanEntities = await prisma.insightEntity.findMany({
    where: {
      companyId: receipt.companyId,
      entityType: "LOAN",
      identifierType: "LOAN_NUMBER",
      status: "ACTIVE",
      relationshipStatus: "CONFIRMED",
      accountLinks: {
        some: {
          role: "LIABILITY_PRINCIPAL",
          status: "CONFIRMED",
          account: {
            companyId: receipt.companyId,
            isActive: true,
          },
        },
      },
    },
    select: {
      name: true,
      identifierValue: true,
      metadata: true,
      accountLinks: {
        where: {
          role: "LIABILITY_PRINCIPAL",
          status: "CONFIRMED",
        },
        select: {
          account: { select: { number: true, name: true, isActive: true } },
        },
      },
    },
  });

  // Staðfest tryggingarskírteini eru lærdómur bókarans, bundinn við nákvæmt skírteinisnúmer.
  const confirmedInsurancePolicies = await prisma.insightEntity.findMany({
    where: {
      companyId: receipt.companyId, entityType: "INSURANCE_POLICY",
      identifierType: {
        in: getCanonicalIdentifierAliases("INSURANCE_POLICY", "POLICY_NUMBER"),
      },
      status: "ACTIVE", relationshipStatus: "CONFIRMED",
      accountLinks: { some: { role: "EXPENSE", status: "CONFIRMED", account: { companyId: receipt.companyId, isActive: true } } },
    },
    select: {
      name: true, identifierValue: true, relationshipType: true,
      accountLinks: { where: { role: "EXPENSE", status: "CONFIRMED" }, select: { account: { select: { number: true, name: true, isActive: true } } } },
    },
  });
  // Innsýn getur þegar hafa lesið hreyfingalista/yfirlit frá tryggingafélagi.
  // Gefum bókunar-AI nýjustu tryggingahreyfingarnar svo sama skírteini þurfi ekki
  // að vera túlkað frá grunni á hverri greiðslukvittun. Þetta er aðeins heimild
  // fyrir tillögu; staðfest skírteinis-/reikningstenging hefur alltaf forgang.
  const insuranceInsightFacts = await prisma.insightFact.findMany({
    where: {
      companyId: receipt.companyId,
      factType: { in: ["INSURANCE_PREMIUM", "INSURANCE_PREMIUM_ADJUSTMENT", "INSURANCE_PREMIUM_REVERSAL"] },
      numberValue: { not: null },
    },
    orderBy: { createdAt: "desc" },
    take: 80,
    select: { factType: true, label: true, numberValue: true, dateValue: true, periodStart: true, periodEnd: true },
  });

  // Nýttu nýleg YFIRFARIN fylgiskjöl sem staðfest dæmi fyrir næstu AI-greiningu.
  // Yfirfarið skjal er enn óbókað, en notandinn hefur staðfest bókunartillöguna.
  // Þetta gerir t.d. leiðréttingu 2000 -> 1510 og rétta meðferð verðbóta
  // endurnýtanlega áður en eldri fylgiskjöl leyfa endanlega bókun.
  const reviewedBookingExamples = await prisma.aiDetectedDocument.findMany({
    where: {
      receipt: { companyId: receipt.companyId },
      reviewedAt: { not: null },
      disposedAt: null,
      bookingEntries: { some: {} },
    },
    orderBy: { reviewedAt: "desc" },
    take: 12,
    select: {
      merchantName: true,
      documentType: true,
      date: true,
      bookingEntries: {
        select: { account: true, text: true, debit: true, credit: true },
      },
    },
  });

  // AccountingPattern er varanlegt bókaraminni GLÖGGT. Yfirfarin dæmi hér að neðan
  // eru gagnleg sem nýleg samhengi, en mega ekki vera eina leiðin sem staðfest
  // notendaval skilar sér aftur inn í næsta AI-lestur.
  const learnedAccountingPatterns = await prisma.accountingPattern.findMany({
    where: {
      companyId: receipt.companyId,
      patternType: "ACCOUNT_SELECTION",
      status: "ACTIVE",
      targetAccountId: { not: null },
    },
    orderBy: [{ lastConfirmedAt: "desc" }, { confidence: "desc" }],
    take: 40,
    select: {
      decisionRole: true,
      matchKey: true,
      matchData: true,
      confidence: true,
      confirmationCount: true,
      correctionCount: true,
      targetAccount: {
        select: { number: true, name: true, type: true, entryRole: true, isActive: true },
      },
    },
  });

  if (!receipt.storagePath && !receipt.filePath) {
    throw new Error("Ekkert stafrænt frumskjal er tengt þessu fylgiskjali.");
  }

  const sourceName = receipt.fileName ?? receipt.storagePath ?? receipt.filePath ?? "fylgiskjal";
  const extension = path.extname(sourceName).toLowerCase();
  const isImage = [".jpg", ".jpeg", ".png", ".webp"].includes(extension);
  const sourceBuffer = await downloadReceiptBuffer(receipt);

  // Eldri fylgiskjöl geta vantað deterministic snapshot. Endurlestur býr það
  // þá til einu sinni og varðveitir fyrir Bókun, Innsýn og tvíteknivarnir.
  let sourceTextForAnalysis = receipt.sourceText?.trim() || null;
  let deterministicDataForAnalysis = receipt.deterministicData ?? null;

  if (!receipt.processingVersion || (!sourceTextForAnalysis && extension === ".pdf")) {
    const snapshot = await buildReceiptSourceSnapshot({
      fileName: sourceName,
      buffer: sourceBuffer,
    });

    sourceTextForAnalysis = snapshot.sourceText;
    deterministicDataForAnalysis = snapshot.deterministicData;

    await prisma.receipt.update({
      where: { id: receiptId },
      data: {
        sourceText: snapshot.sourceText,
        sourceTextHash: snapshot.sourceTextHash,
        sourceTextSource: snapshot.sourceTextSource,
        deterministicData: snapshot.deterministicData,
        processingVersion: RECEIPT_PROCESSING_VERSION,
      },
    });
  }

  // Match company-scoped evidence to locally extracted text; retain prior behavior
  // when no text exists because an image-only source cannot be filtered safely.
  const promptLoanEntities = hasReceiptPromptDomainSignal(
    sourceTextForAnalysis,
    "LOAN",
  )
    ? confirmedLoanEntities
    : selectRelevantReceiptContext(
        sourceTextForAnalysis,
        confirmedLoanEntities,
        (loan) => [loan.name, loan.identifierValue],
      );
  const promptInsurancePolicies = hasReceiptPromptDomainSignal(
    sourceTextForAnalysis,
    "INSURANCE",
  )
    ? confirmedInsurancePolicies
    : selectRelevantReceiptContext(
        sourceTextForAnalysis,
        confirmedInsurancePolicies,
        (policy) => [policy.name, policy.identifierValue],
      );
  const promptInsuranceFacts = selectRelevantReceiptContext(
    sourceTextForAnalysis,
    insuranceInsightFacts,
    (fact) => [fact.label],
  );
  const promptReviewedBookingExamples = selectRelevantReceiptContext(
    sourceTextForAnalysis,
    reviewedBookingExamples,
    (example) => [example.merchantName],
  );
  const promptAccountingPatterns = selectRelevantReceiptContext(
    sourceTextForAnalysis,
    learnedAccountingPatterns,
    (pattern) => {
      const semanticContext = readJsonStringField(
        pattern.matchData,
        "semanticContext",
      );
      const contextEvidence =
        semanticContext === "FUEL"
          ? ["fuel", "eldsneyti", "bensin", "diesel", "disil", "oliu"]
          : semanticContext === "FOOD_SERVICE"
            ? [
                "food",
                "restaurant",
                "veiting",
                "matur",
                "matar",
                "maltid",
                "kaffi",
              ]
            : [];
      return [
        pattern.matchKey.replace(/^(?:merchant|product|context):/i, ""),
        readJsonStringField(pattern.matchData, "merchantName"),
        readJsonStringField(pattern.matchData, "observedText"),
        readJsonStringField(pattern.matchData, "productCanonicalKey"),
        ...contextEvidence,
      ];
    },
  );

  const promptLoanLines = promptLoanEntities.flatMap((loan) => {
    const account = loan.accountLinks.find((link) => link.account.isActive)?.account;
    if (!loan.identifierValue || !account) return [];
    return [
      `${loan.name} | lán: ${loan.identifierValue} | skuldareikningur: ${account.number} – ${account.name}`,
    ];
  });
  const confirmedLoanPromptText =
    promptLoanLines.length > 0
      ? promptLoanLines.join("\n")
      : "Engar staðfestar lánsupplýsingar passa frumtexta fylgiskjalsins.";
  const promptInsurancePolicyLines = promptInsurancePolicies.flatMap((policy) => {
    const account = policy.accountLinks.find((link) => link.account.isActive)?.account;
    if (!policy.identifierValue || !account) return [];
    return [
      `${policy.name} | skírteini: ${policy.identifierValue} | umhverfi: ${policy.relationshipType ?? "ÓTILGREINT"} | kostnaðarreikningur: ${account.number} – ${account.name}`,
    ];
  });
  const confirmedInsurancePromptText =
    promptInsurancePolicyLines.length > 0
      ? promptInsurancePolicyLines.join("\n")
      : "Engin staðfest tryggingarskírteini passa frumtexta fylgiskjalsins.";
  const insuranceInsightPromptText =
    promptInsuranceFacts.length > 0
      ? promptInsuranceFacts
          .map((fact) => {
            const amount = fact.numberValue === null ? "" : Number(fact.numberValue).toString();
            const date = fact.dateValue?.toISOString().slice(0, 10) ?? "";
            return `${fact.factType} | ${fact.label ?? "Ómerkt trygging"} | upphæð: ${amount}${date ? ` | dags: ${date}` : ""}`;
          })
          .join("\n")
      : "Engar fyrri tryggingahreyfingar passa frumtexta fylgiskjalsins.";
  const activePromptAccountingPatterns = promptAccountingPatterns.filter(
    (pattern) => pattern.targetAccount?.isActive,
  );
  const learnedAccountingPatternPromptText =
    activePromptAccountingPatterns.length > 0
      ? activePromptAccountingPatterns
          .map((pattern) => {
            const matchData =
              pattern.matchData && typeof pattern.matchData === "object"
                ? JSON.stringify(pattern.matchData)
                : "{}";
            return `${pattern.decisionRole} | ${pattern.matchKey} | ${pattern.targetAccount!.number} – ${pattern.targetAccount!.name} | traust ${pattern.confidence.toFixed(2)} | staðfest ${pattern.confirmationCount} | leiðrétt ${pattern.correctionCount} | ${matchData}`;
          })
          .join("\n")
      : "Engin varanleg staðfest bókunarmynstur passa frumtexta fylgiskjalsins.";
  const reviewedBookingPromptText =
    promptReviewedBookingExamples.length > 0
      ? promptReviewedBookingExamples
          .map((example) => {
            const lines = example.bookingEntries
              .map(
                (entry) =>
                  `${entry.account} | ${entry.text} | debet ${entry.debit} | kredit ${entry.credit}`,
              )
              .join(" ; ");
            return `${example.merchantName ?? "Óþekktur aðili"} | ${example.documentType ?? "Óþekkt skjal"} | ${
              example.date?.toISOString().slice(0, 10) ?? "án dagsetningar"
            } => ${lines}`;
          })
          .join("\n")
      : "Engin yfirfarin bókunardæmi sama seljanda passa frumtexta fylgiskjalsins.";

  // AI-gátt: GLÖGGT reynir fyrst deterministic snið og page-split safnskjöl.
  // PDF-safnskjal er lesið síðu fyrir síðu staðbundið og hvert undirskjal fær
  // pageNumber-vísun á óbreytt frumskjal. Ef ekkert öruggt snið passar tekur
  // núverandi AI-leið við óbreytt.
  let deterministicBundleAnalysis: ReturnType<typeof tryParseDeterministicPageReceiptBundle> = null;
  let deterministicSinglePagePosAnalysis: ReturnType<typeof tryParseDeterministicSinglePagePosReceipt> = null;
  let structuredAnalysis: ReturnType<typeof tryParseStructuredReceipt> = null;
  if (sourceTextForAnalysis && recognizesStructuredReceipt(sourceTextForAnalysis)) {
    // Preserve page boundaries using the shared PDF extractor. If extraction fails,
    // fail closed rather than interpreting a merged multi-page receipt as one invoice.
    const pages = extension === ".pdf"
      ? await extractTextPagesFromPdfBuffer(sourceBuffer)
      : [sourceTextForAnalysis];
    structuredAnalysis = tryParseStructuredReceipt({ pages, onReview: reason => { attempt.reason = reason; } });
    if (!structuredAnalysis) throw new Error("Lestrarsnið fannst ekki í síðum frumskjals.");
  }

  if (
    extension === ".pdf" &&
    !structuredAnalysis &&
    sourceTextForAnalysis &&
    /\bKvittun\s*nr\.?\s*[:#-]?/i.test(sourceTextForAnalysis) &&
    /\bHeildar\s+greiðsla\b/i.test(sourceTextForAnalysis)
  ) {
    try {
      const sourcePages = await extractTextPagesFromPdfBuffer(sourceBuffer);
      if (sourcePages.length === 1) {
        deterministicSinglePagePosAnalysis =
          tryParseDeterministicSinglePagePosReceipt({ pages: sourcePages, onReject: reason => { attempt.reason = reason; } });
      } else if (sourceTextForAnalysis.length > 20_000) {
        deterministicBundleAnalysis = tryParseDeterministicPageReceiptBundle({
          pages: sourcePages,
        });
      }
    } catch (error) {
      console.error(
        `Deterministic POS-textalestur mistókst fyrir fylgiskjal ${receiptId}:`,
        error,
      );
    }
  }

  const financial = !structuredAnalysis && !deterministicSinglePagePosAnalysis && !deterministicBundleAnalysis &&
    sourceTextForAnalysis && recognizesFinancial(sourceTextForAnalysis)
      ? readFinancial(extension === ".pdf" ? await extractTextPagesFromPdfBuffer(sourceBuffer) : [sourceTextForAnalysis])
      : null;
  const deterministicAnalysis = structuredAnalysis ?? deterministicSinglePagePosAnalysis ??
    deterministicBundleAnalysis ?? financial ??
    (sourceTextForAnalysis
      ? tryParseDeterministicKontoSalesInvoice({
          sourceText: sourceTextForAnalysis,
          companyName: receipt.company.name,
          companyKennitala: receipt.company.kennitala,
          companyVatRegistered: receipt.company.vatRegistered,
          accounts: receipt.company.accounts,
        }) ??
        tryParseDeterministicLabeledPurchaseInvoice({
          sourceText: sourceTextForAnalysis,
          companyName: receipt.company.name,
          companyKennitala: receipt.company.kennitala,
        })
      : null);
  const analysisSource = deterministicAnalysis?.analysisSource ?? "AI";
  if (!deterministicAnalysis) {
    const positions = extension === ".pdf"
      ? await extractPdfPositions(sourceBuffer).catch(() => [])
      : [];
    attempt.sourceType=sourceType(extension,positions.map(page=>page.length));
    attempt.fieldEvidence = readFieldEvidence(sourceTextForAnalysis, positions);
  }
  const deterministicTemplateId = deterministicAnalysis?.templateId ?? null;
  attempt.template = deterministicTemplateId;
  attempt.sourceHash = receipt.sourceTextHash ?? receipt.fileHash;
  if (!deterministicAnalysis && !attempt.reason) attempt.reason = sourceTextForAnalysis ? "UNSUPPORTED_LAYOUT" : "NO_TEXT_LAYER";
  let aiContext: ReceiptAiContext | null = null;
  if (!deterministicAnalysis) {
    const actor = options.skipAccessCheck ? null : await getEffectiveUser();
    aiContext = await prepareReceiptAiContext(receiptId, "READ", actor?.id ?? null, options.consentId ?? null);
    attempt.method = "AI";
  }

  let uploadedFileId: string | null = null;
  let imageDataUrl: string | null = null;

  if (isImage) {
    const mimeType =
      extension === ".png"
        ? "image/png"
        : extension === ".webp"
          ? "image/webp"
          : "image/jpeg";

    imageDataUrl = `data:${mimeType};base64,${sourceBuffer.toString("base64")}`;
  } else if (!sourceTextForAnalysis) {
    // PDF með textalagi þarf ekki að fara aftur inn sem heilt AI-file input.
    // Þá notar greiningin canonical textann sem GLÖGGT las sjálft fyrst.
    const safeBaseName = path.basename(sourceName).replace(/[^a-zA-Z0-9._-]/g, "_");
    const temporaryPath = path.join(
      os.tmpdir(),
      `gloggt-${receipt.id}-${Date.now()}-${safeBaseName}`
    );

    await writeFile(temporaryPath, sourceBuffer);

    try {
      const uploadedFile = await runReceiptAiOperation(aiContext!, "UPLOAD", () => { attempt.uploads++; return getOpenAi().files.create({
        file: createReadStream(temporaryPath),
        purpose: "user_data",
      }); });
      uploadedFileId = uploadedFile.id;
    } finally {
      await unlink(temporaryPath).catch(() => undefined);
    }
  }

  const analysisStartedAt = Date.now();

  const variableSourcePrompt = sourceTextForAnalysis
    ? `GLÖGGT hefur þegar lesið eftirfarandi textalag úr PDF án AI. Notaðu þetta sem frumgagn og endurlesið ekki atriði sem eru skýr hér nema sjónrænt samhengi stangist á:
--- BYRJUN PDF-TEXTA ---
${sourceTextForAnalysis.slice(0, 50000)}
--- ENDIR PDF-TEXTA ---

Deterministic vísbendingar úr textanum: ${JSON.stringify(deterministicDataForAnalysis ?? {})}`
    : "Textalag úr PDF er ekki tiltækt. Notaðu mynd/skrá sem fylgir sem frumgagn.";

  const variableKnowledgePrompt = `BREYTILEGT STAÐFEST SAMHENGI FYRIRTÆKISINS:

Fyrirtækið sem bókar fylgiskjalið er:
Nafn: ${receipt.company.name}
VSK-númer: ${receipt.company.vatNumber ?? "Ekki skráð"}
VSK-skráningarstaða: ${receipt.company.vatRegistered === true ? "Já, VSK-skráð" : receipt.company.vatRegistered === false ? "Nei, ekki VSK-skráð" : "Ekki staðfest"}
RSK-skráð starfsemi: ${receipt.company.rskRegisteredActivities ?? "Ekki skráð"}
Virk starfsemi: ${receipt.company.activeActivities ?? "Ekki staðfest"}

STAÐFEST LÁN SEM GLÖGGT ÞEKKIR:
${confirmedLoanPromptText}

VARANLEG STAÐFEST BÓKUNARMYNSTUR ÚR BÓKARAMINNI GLÖGGT:
${learnedAccountingPatternPromptText}

NÝLEG YFIRFARIN BÓKUNARDÆMI Í ÞESSU FYRIRTÆKI:
${reviewedBookingPromptText}

STAÐFEST TRYGGINGARSKÍRTEINI SEM GLÖGGT ÞEKKIR:
${confirmedInsurancePromptText}

FYRRI TRYGGINGAHREYFINGAR ÚR INNSÝN:
${insuranceInsightPromptText}

REIKNINGSLYKILL FYRIRTÆKISINS:
${companyAccountPromptText}`;

  const response = deterministicAnalysis
    ? {
        usage: undefined,
        output_text: JSON.stringify(deterministicAnalysis.result),
      }
    : await runReceiptAiOperation(aiContext!, "RESPONSE", () => { attempt.calls++; return getOpenAi().responses.create({
    model: "gpt-5.6",
    prompt_cache_key: "gloggt-receipt-analysis-v1",
    prompt_cache_options: { mode: "explicit" },
    input: [
      {
        role: "user",
        content: [
          {
            type: "input_text",
            prompt_cache_breakpoint: { mode: "explicit" },
            text: `
Lestu þetta íslenska skjal vandlega.

MIKILVÆGT – FLOKKAÐU SKJALIÐ ÁÐUR EN ÞÚ HUGSAR UM BÓKUN:

Fyrir hvert sjálfstætt skjal skaltu ákveða documentType og documentRole.

Lesðu einnig kennitölu útgefanda/birgja þegar hún kemur skýrt fram.
merchantKennitala skal vera kennitala útgefanda/birgja, ekki kennitala kaupanda/móttakanda.
Ef kennitala útgefanda er ekki skýr skal merchantKennitala vera null.

documentType má aðeins vera eitt af:
- ACCOUNTING_DOCUMENT: reikningur, sölukvittun eða annað sjálfstætt bókhaldsfylgiskjal
- CREDIT_NOTE: kreditreikningur eða fjárhagsleg leiðrétting
- PAYMENT_NOTICE: greiðsluseðill, innheimtutilkynning, afborgunartilkynning eða krafa. Slíkt skjal getur annaðhvort verið bókanlegt sjálft eða tengst öðrum fjárhagsatburði; það ræðst af innihaldi og hlutverki skjalsins
- PAYMENT_CONFIRMATION: kvittun eða staðfesting á greiðslu sem getur verið stuðningsskjal við annað skjal
- STATEMENT: yfirlit, uppgjör eða samantekt sem getur vísað í önnur skjöl/atburði
- OFFER: tilboð sem er ekki sjálft bókunaratburður
- CONTRACT: samningur eða skilmálaskjal
- INFORMATION: upplýsingaskjal án sjálfstæðs bókunaratburðar
- UNKNOWN: ekki hægt að flokka með nægri vissu

documentRole má aðeins vera eitt af:
- BOOKABLE: skjalið sjálft er líklegur sjálfstæður bókunaratburður
- SUPPORTING: skjalið styður eða staðfestir líklega annan atburð/skjal og á ekki að bókast sjálfstætt án tengingar
- INSIGHT_SOURCE: skjalið er fyrst og fremst verðmætt sem grunn-/Innsýn-gagn, ekki sem sjálfstæð bókun
- REVIEW: flokkun eða tengsl eru of óviss og notandi þarf að skoða

Skilaðu einnig classificationConfidence frá 0 til 1.

Mjög mikilvægt:
- Skjal getur verið verðmætt þótt það eigi ekki að bókast.
- Núll í heildarupphæð þýðir EKKI sjálfkrafa að ekkert sé að bóka. Leiðrétting eða skuldajöfnun með raunverulegum debet- og kreditliðum (t.d. +900/-900 eða leiðrétting eldri réttinda) getur verið BOOKABLE þótt nettó sé 0. Varðveittu undirliðina og láttu bókun stemma.
- Þegar frumskjal sýnir aðskilda gjaldaliði/undirliði með eigin heiti og fjárhæð skal varðveita HVERN slíkan lið sem sjálfstæða bookingEntry-línu. Ekki leggja saman eða gleypa einn merkingarlega aðskildan frumskjalslið inn í annan, jafnvel þótt fleiri en einn liður endi á sama bókhaldslykli. Ef tveir liðir fara á sama lykil má endurtaka sama accountNumber á tveimur bookingEntries. Heiti/lýsing bookingEntry skal varðveita merkingu frumskjalsliðsins eins nákvæmlega og hægt er.
- CREDIT_NOTE eða annað leiðréttingarskjal getur verið BOOKABLE þótt það vísi til fyrri tímabila. Bóka skal fjárhagslega leiðréttingu eftir efni skjalsins og forðast að breyta henni í nýjar tekjur/gjöld ef hún er bakfærsla eða leiðrétting fyrri atburðar.
- Ekki búa til bookingEntries fyrir SUPPORTING eða INSIGHT_SOURCE.
- REVIEW á aðeins að stöðva bókun þegar bókhaldslegt eðli/tengsl skjalsins eru sjálf óviss. Ef eina ástæðan fyrir skoðun er að nafn/kennitala móttakanda eða kaupanda passar ekki við bókhaldsumhverfið, en skjalið er annars fullnægjandi sjálfstætt bókhaldsskjal, skal HALDA documentRole = BOOKABLE, búa til venjulegar bookingEntries og setja environmentReviewRequired = true. Þá stöðvar GLÖGGT staðfestingu bókara á umhverfinu án þess að kasta bókunartillögunni.
- environmentReviewRequired skal aðeins vera true þegar sérstök staðfesting þarf á því að halda að skjalið tilheyri þessu bókhaldsumhverfi, t.d. vegna annars nafns/kennitala á reikningi. environmentReviewReason skal þá útskýra hlutlaust hvað þarf að staðfesta. Annars skal environmentReviewRequired = false og environmentReviewReason = null.
- Sama fjárhæð, dagsetning og útgefandi sanna ekki að tvö skjöl séu tvítekin. Sterk auðkenni eins og reikningsnúmer, skráningarnúmer ökutækis, fasteignanúmer, lánsnúmer eða tilvísun skipta meira máli.
- PAYMENT_NOTICE skal EKKI sjálfkrafa vera hvorki BOOKABLE né SUPPORTING. Meta þarf hvaða fjárhagsatburð skjalið sannar og hvort skjalið innihaldi sjálft nægar upplýsingar til bókunar.
- PAYMENT_NOTICE MÁ vera BOOKABLE þegar það er sjálft fullnægjandi bókunarheimild fyrir raunverulegri skuldbindingu eða greiðslu og inniheldur nauðsynlega sundurliðun. Dæmi: afborgunartilkynning láns með skýru lánsnúmeri og sundurliðun í höfuðstól, vexti og kostnað getur verið BOOKABLE, ef ekki þarf annað frumskjal til að ákvarða bókunina.
- Ef PAYMENT_NOTICE vísar fyrst og fremst í aðra álagningu, reikning, uppgjör, fyrri kröfu eða sama fjárhagsatburð og annað frumskjal skal velja SUPPORTING. Ef ekki er hægt að ákvarða þetta með nægri vissu skal velja REVIEW.
- Orðalag eins og „bráðabirgðagreiðsla“, „innheimtukrafa“ eða „krafa send innheimtumanni“ er sterk vísbending um SUPPORTING/REVIEW þegar undirliggjandi álagning eða annar fjárhagsatburður er til staðar. Orðið „greiðsluseðill“ eða „greiðslutilkynning“ eitt og sér ræður þó ekki flokkun.
- Greiðsluseðill, yfirlit eða greiðslustaðfesting getur varðað sama fjárhagsatburð og reikningur/álagning. Þá skal ekki meðhöndla skjalið sjálfkrafa sem nýjan kostnað.
- PAYMENT_CONFIRMATION sem aðeins staðfestir að greiðsla hafi farið fram, en inniheldur ekki sjálfstæða reiknings-/sölusundurliðun sem stofnar nýjan bókunaratburð, skal að jafnaði vera SUPPORTING en ekki REVIEW.
- UNDANTEKNING FYRIR LÁNAHREYFINGU: Greiðslustaðfesting/kvittun af ÞEKKTU láni má vera BOOKABLE þegar skjalið sjálft sýnir lánsnúmer, raunverulega greiðslu og skýra sundurliðun sem breytir skuldinni, t.d. höfuðstól, vexti, verðbætur eða kostnað. Slíkt skjal er fullnægjandi heimild um lánahreyfinguna þótt það stofni ekki nýjan kostnað. Höfuðstóll skal lækka staðfestan skuldareikning lánsins; ekki búa til nýjan kostnað vegna höfuðstóls. Ef sama greiðsla hefur þegar verið bókuð úr öðru skjali skal tengja við sama fjárhagsatburð í stað tvíbókunar.
- Ef þekkt lán og staðfestur skuldareikningur liggja fyrir en mótreikningur greiðslu er óviss, má documentRole vera BOOKABLE með tómum bookingEntries og summary skal segja að aðeins vanti að staðfesta mótreikning; ekki lækka skjalið í SUPPORTING eingöngu vegna þess.
- PAYMENT_CONFIRMATION má aðeins vera BOOKABLE ef skjalið sjálft er jafnframt fullnægjandi frumheimild um sjálfstæð viðskipti, ekki bara staðfesting á greiðslu annars atburðar. Ef slíkt er raunin skaltu íhuga hvort documentType eigi fremur að vera ACCOUNTING_DOCUMENT.
- Fyrir lán skal greina sérstaklega lánveitanda, lánsnúmer, höfuðstól/afborgun, vexti, verðbætur og annan kostnað þegar þessar upplýsingar sjást. Ekki stofna nýjan skuldareikning sjálfkrafa; ef viðeigandi sérstakur skuldareikningur vantar skal halda bókun óstaðfestri og útskýra hvaða lykil þarf að staðfesta eða stofna.
- Fyrir lán skal einnig fylla út loanInfo. loanInfo skal vera null ef skjalið varðar ekki lán. Ef skjalið varðar lán skal skila lenderName, loanNumber, loanNumberSourceLabel, collectionLetterNumber, collectionLetterNumberSourceLabel og principalAmount eftir því sem sést á skjalinu; óþekkt gildi skulu vera null.
- Innheimtubréfsnúmer er EKKI almennt lánsnúmer. Ef frumskjalið sýnir reit merktan „Innheimtubréf númer“ eða ótvírætt sambærilegt heiti skal varðveita það sérstaklega í collectionLetterNumber og nákvæmt heiti reitsins í collectionLetterNumberSourceLabel. Ekki færa það yfir í loanNumber.
- MJÖG MIKILVÆGT UM LÁNSNÚMER: Að jafnaði má loanNumber aðeins vera gildi sem stendur við reit sem er beinlínis merktur „Lán“, „Lánsnúmer“, „Nr. láns“ eða ótvírætt sambærileg merking á frumskjalinu.
- Takmörkuð undantekning: Á skjali sem er ótvírætt afborgunartilkynning eða sambærilegt skjal fyrir EITT lán má reitur sem heitir aðeins „Númer“ teljast lánsnúmer ef samhengi skjalsins gerir skýrt að reiturinn auðkennir sjálft lánið. Þetta á sérstaklega við þegar skjalið sýnir jafnframt lánveitanda og sundurliðun láns í höfuðstól/afborgun og vexti eða annan lánskostnað. Þá skal loanNumberSourceLabel vera nákvæmlega „Númer“ (eða nákvæmt heiti reitsins).
- Þessi undantekning gildir ALDREI um kennitölu, innheimtunúmer, kröfunúmer, innheimtubréfsnúmer, tilvísun, greiðslunúmer, viðskiptanúmer, reikningsnúmer eða önnur auðkenni. Ef fleiri númer koma fram á skjalinu verður samhengi og merking reitanna að aðgreina þau skýrt.
- Skilaðu nákvæmu heiti reitsins sem þú last númerið úr í loanNumberSourceLabel. Dæmi: ef skjalið sýnir „Lán: 417008-02“ skal loanNumber = „417008-02“ og loanNumberSourceLabel = „Lán“. Ef ótvíræð afborgunartilkynning sýnir „Númer: 104907“ sem auðkenni lánsins skal loanNumber = „104907“ og loanNumberSourceLabel = „Númer“.
- Innheimtunúmer, kröfunúmer, tilvísun, greiðslunúmer, viðskiptanúmer, reikningsnúmer eða önnur auðkenni mega ALDREI fara í loanNumber, jafnvel þótt þau séu nálægt upplýsingum um lánið.
- Ef hvorki skýr lánamerking né ofangreint ótvírætt eins-láns samhengi er til staðar skal loanNumber = null og loanNumberSourceLabel = null. Ekki álykta lánsnúmer út frá öðru númeri.
- MIKILVÆGT: Lánsnúmer eitt og sér heimilar EKKI AI að velja skuldareikning fyrir höfuðstól. GLÖGGT staðfestir tengingu lánsnúmers við skuldareikning á server-hlið. Merktu bókunarlínu fyrir höfuðstól láns með entryRole = LOAN_PRINCIPAL. Aðrar línur skulu hafa entryRole = GENERAL.
- Ef skjalið inniheldur höfuðstól láns má AI leggja til bókun, en tillagan verður ekki varðveitt sem bókanleg fyrr en GLÖGGT finnur staðfesta tengingu milli lánseiningarinnar og skuldareikningsins.
- GLÖGGT gefur hér fyrir neðan lista yfir NÚ ÞEGAR STAÐFEST lán og skuldareikninga. Þessi listi er heimild um þekkta tengingu, ekki heimild til að búa til ný lán.
- Ef skjalið sýnir ekki fullt lánsnúmer en sýnir annað skýrt auðkenni sem passar við nákvæmlega eitt staðfest lán samkvæmt sérstakri þekktri reglu, má nota staðfesta skuldareikning þess láns fyrir LOAN_PRINCIPAL-línuna.
- SÉRSTÖK FESTA-REGLA: Fyrir Festa – lífeyrissjóð má reiturinn „Innheimtubréf númer“ vera síðari hluti þegar staðfests Festa-lánsnúmers. Dæmi: innheimtubréf 338379 má tengja við staðfest lán 0142-338379 ef það er nákvæmlega eina staðfesta Festa-lánið sem endar á -338379. Þetta gerir innheimtubréfsnúmerið EKKI að loanNumber í úttakinu; loanNumber skal áfram null nema frumskjalið sjálft sýni lánsnúmer.
- Ef slík staðfest tenging finnst skaltu samt búa til full bookingEntries og nota staðfesta skuldareikninginn á LOAN_PRINCIPAL.

STAÐFEST LÁN SEM GLÖGGT ÞEKKIR:
Sjá breytilegt staðfest fyrirtækissamhengi í næsta input-skilaboði.

VARANLEG STAÐFEST BÓKUNARMYNSTUR ÚR BÓKARAMINNI GLÖGGT:
Sjá breytilegt staðfest fyrirtækissamhengi í næsta input-skilaboði.
- Þetta eru staðfestar ákvarðanir bókara úr AccountingPattern, ekki ágiskanir AI.
- Þegar merchant/documentType á núverandi skjali passar við matchKey/matchData skal samsvarandi staðfest reikningsval hafa meira vægi en almennt sjálfgefið reikningsval.
- Ekki yfirfæra mynstur milli ólíkra aðila eða ólíkra skjalategunda nema gögnin styðji það skýrt.
- correctionCount merkir að mynstrið hefur áður verið leiðrétt; ef nýtt skjal stangast á við mynstrið skaltu velja REVIEW frekar en að þvinga mynstrið.

NÝLEG YFIRFARIN BÓKUNARDÆMI Í ÞESSU FYRIRTÆKI:
Sjá breytilegt staðfest fyrirtækissamhengi í næsta input-skilaboði.
- Yfirfarin dæmi eru staðfest notendaval og mega hafa meira vægi en almenn ágiskun AI þegar sami aðili og sama tegund færslu kemur aftur.
- Ef endurtekið lánaskjal frá sama lánveitanda og sama staðfesta láni hefur áður verið yfirfarið með BANK/CASH mótreikningi, skaltu endurnýta þann mótreikning þegar nýja skjalið lýsir sömu tegund greiðslu. Ekki nota 2000 – Viðskiptaskuldir sem sjálfgefinn mótreikning gegn slíku staðfestu mynstri.
- Verðbætur sem leggjast á eða eru greiddar með láni eru fjármögnunarkostnaður en EKKI afborgun höfuðstóls. Þær mega því ekki fá entryRole = LOAN_PRINCIPAL og mega ekki fara á staðfesta skuldareikning lánsins nema sérstök bókhaldsregla fyrirtækisins segi það. Nýttu staðfest yfirfarin dæmi til að velja viðeigandi verðbótareikning.
- Aðeins eiginleg afborgun nafnverðs/höfuðstóls fær entryRole = LOAN_PRINCIPAL.
- TILBOÐ og samningar sem stofna ekki sjálfir ótvíræða greiðsluskyldu geta verið INSIGHT_SOURCE. Árleg álagning má hins vegar EKKI sjálfkrafa fara í INSIGHT_SOURCE eingöngu vegna þess að hún hefur marga gjalddaga.
- ÁRLAGNING MEÐ GREIÐSLUÁÆTLUN: Ef skjalið sjálft er opinber álagning, gjaldaseðill eða sambærilegt frumskjal sem stofnar ótvíræða heildarskuldbindingu fyrir tiltekið tímabil og sýnir heildarupphæð, skal það almennt vera BOOKABLE þó greiðslan sé dreifð á marga gjalddaga. Greiðsluáætlunin breytir ekki einni álagningu í mörg ný kostnaðarskjöl.
- Fyrir slíka álagningu skal bóka heildarskuldbindinguna EINU SINNI: debetfæra viðeigandi kostnaðarreikning eða kostnaðarreikninga samkvæmt eðli gjaldanna og kreditfæra viðeigandi viðskiptaskuldar-/skammtímaskuldareikning sem er virkur í reikningslyklinum. Ekki giska á BANK/CASH nema skjalið sýni að greiðsla hafi þegar farið fram.
- SUNDURLIÐUN ÁLAGNINGAR ER FRUMGAGN: Ef álagning sýnir fleiri en einn sérstaklega merktan gjaldalið með eigin fjárhæð skal hver slíkur liður skila sér sem sjálfstæð debet-bookingEntry. Ekki sameina tvo ólíka frumskjalsliði í eina línu, jafnvel þótt báðir séu bókaðir á sama accountNumber; endurtaktu þá sama reikningslykil með aðskildum texta og fjárhæð. Þetta tryggir að heiti og fjárhæð hvers gjaldaliðar tapist ekki. Summary skal jafnframt telja upp sömu gjaldaliði og fjárhæðir nákvæmlega eftir frumskjalinu.
- Gjalddagar og afborganir á álagningu eru GREIÐSLUÁÆTLUN, ekki sjálfstæð ný kostnaðarálagning. Varðveittu fjölda gjalddaga, dagsetningar og fjárhæðir eins nákvæmlega og skjalið sýnir í summary. Ekki búa til eina bókunarlínu fyrir hvern framtíðargjalddaga á grunnskjalinu.
- Fyrir álagningu með greiðsluáætlun skal paymentSchedule einnig fyllt með nákvæmum gjalddögum og upphæðum sem sjást á skjalinu. Ekki búa til gjalddaga sem ekki sjást. totalAmount í paymentSchedule skal vera heildarskuldbindingin, ekki upphæð eins gjalddaga.
- Þegar síðar kemur greiðsluseðill eða greiðslustaðfesting sem skýrt vísar í áður stofnaða álagningu skal EKKI bóka kostnaðinn aftur. Ef skjalið er fullnægjandi heimild um raunverulega greiðslu skal debetfæra skuldareikning álagningarinnar og kreditfæra staðfestan BANK/CASH reikning; annars skal tengja skjalið sem SUPPORTING við sama fjárhagsatburð þegar matching-lag leyfir.
- Ef skjalið er aðeins greiðsluáætlun eða upplýsingayfirlit og stofnar EKKI sjálft greiðsluskyldu skal það áfram vera INSIGHT_SOURCE/SUPPORTING eftir samhengi. Aðgreindu alltaf "álagningu sem stofnar skuld" frá "áætlun sem aðeins lýsir framtíðargreiðslum".

MIKILVÆG REGLA UM TRYGGINGAR:
- Fyrir tryggingaskjöl skal fylla út insurancePolicies með EINNI færslu fyrir HVERT skýrt merkt skírteini á skjalinu. Ef aðeins eitt skírteini er á skjalinu má insuranceInfo einnig innihalda það til samhæfni; annars skal insuranceInfo vera null.
- Hvert insurancePolicies stak inniheldur insurerName, policyNumber, policyNumberSourceLabel, insuranceType, insuredItem og amount. Ekki giska á skírteinisnúmer; það þarf að koma úr skýrt merktum skírteinisreit. amount er aðeins upphæð sem núverandi skjal tengir nákvæmlega við þetta skírteini; annars null.
- Á fjölskírteinaskjali SKAL skila öllum skírteinum, ekki sameina þau í eitt insuranceInfo.
- Tryggingafélag eitt og sér segir EKKI hvort trygging tilheyri fyrirtækjarekstri, heimilisrekstri eða öðru umhverfi. Ekki alhæfa allar tryggingar sama félags.
- Ef nákvæmt skírteinisnúmer passar við staðfest skírteini hér fyrir neðan SKAL nota staðfest umhverfi og kostnaðarreikning þess. Ekki biðja aftur um staðfestingu nema upplýsingar á skjalinu stangist á við staðfesta tengingu.
- Ef skírteini er nýtt/óstaðfest og meðferð ræðst af umhverfi þess, veldu REVIEW og kallaðu eftir staðfestingu.
- Heimilisrekstur er gilt bókhaldsumhverfi þegar bókhaldið er fyrir einstakling/heimili; ekki flokka slíkt sjálfkrafa sem utan umhverfis.
- SÉRSTÖK BÓKUNARREGLA FYRIR STAÐFEST TRYGGINGARSKÍRTEINI: Greiðslukvittun/greiðslustaðfesting fyrir nákvæmt STAÐFEST skírteini er BOOKABLE þegar skjalið sjálft sýnir raunverulega greitt iðgjald/kostnað, greiðsludag eða skýra dagsetningu, heildarupphæð og skírteinisnúmer. Þá er greiðslan sjálfstæður fjárhagsatburður í þessu bókhaldsumhverfi og má EKKI flokka hana sem SUPPORTING eingöngu vegna þess að undirliggjandi tryggingarsamningur eða yfirlit er til.
- Fyrir slíka bókun skal debetfæra staðfesta kostnaðarreikning skírteinisins með bókanlegum tryggingarkostnaði og kreditfæra viðeigandi BANK/CASH greiðslureikning þegar hann er örugglega þekktur úr reikningslyklum eða staðfestum mynstrum. Bókunarlínur verða að stemma við heildargreiðsluna.
- FJÖLSKÍRTEINA TRYGGINGAGREIÐSLUR: Ef ein greiðslukvittun inniheldur mörg skírteini skal nota fyrri tryggingahreyfingar úr Innsýn hér fyrir neðan til að þekkja nákvæm skírteinisnúmer og tryggingategundir. Passa skal á skírteinisnúmeri; aldrei tengja aðeins út frá sömu upphæð eða nafni tryggingafélags.
- Þegar núverandi kvittun sýnir upphæð fyrir hvert skírteini má leggja til eina debetlínu fyrir hvert skírteini/tryggingaflokk. Veldu virkan reikningslykil sem merkingarlega passar við tryggingategundina, t.d. bifreiðatryggingar á bifreiðatryggingalykil, líf-/persónutryggingar á líf- og persónutryggingalykil og heimilis-/bruna-/húseigandatryggingar á heimilis- og fasteignatryggingalykil. Þetta er tillaga, ekki varanleg staðfesting skírteinis.
- Ef fyrri Innsýn-gögn nægja ekki til öruggrar tengingar skírteinis við tryggingategund/reikningsflokk skal merkja skjalið REVIEW í stað þess að giska.
- Fyrri hreyfingalisti getur útskýrt skírteini og tryggingategund, en greiðslukvittunin sjálf ræður hvaða upphæð er bókuð núna. Ekki bóka eldri ársiðgjaldsupphæð úr hreyfingalista sem núverandi greiðslu.
- Ef greiðslureikningur/mótreikningur er ekki örugglega þekktur skal EKKI giska á hann: veldu REVIEW/BOOKABLE eftir því sem við á, hafðu bookingEntries tómt og segðu skýrt í summary að staðfesta þurfi greiðslureikning.
- Tryggingayfirlit, samningur eða annað grunnskjal sem aðeins lýsir tryggingarvernd/skilmálum án sjálfstæðrar greiðslu getur áfram verið INSIGHT_SOURCE/SUPPORTING. Þessi regla breytir því ekki.

STAÐFEST TRYGGINGARSKÍRTEINI SEM GLÖGGT ÞEKKIR:
Sjá breytilegt staðfest fyrirtækissamhengi í næsta input-skilaboði.

FYRRI TRYGGINGAHREYFINGAR ÚR INNSÝN (hreyfingalistar/yfirlit; notaðu aðeins nákvæm skírteinisnúmer sem tengilykil):
Sjá breytilegt staðfest fyrirtækissamhengi í næsta input-skilaboði.

MIKILVÆG REGLA UM LÍFEYRIS- OG GREIÐSLUSEÐLA EINSTAKLINGS:
- Lífeyrisseðill, örorkulífeyrisseðill eða sambærilegt mánaðarlegt tekjuyfirlit er EKKI sjálfkrafa persónulegt upplýsingaskjal sem á aðeins í Innsýn.
- Þegar fyrirtækið/bókhaldsumhverfið er einstaklingur og móttakandi greiðslunnar er sami einstaklingur, skal slíkt skjal með raunverulegum tekjum tímabilsins almennt vera BOOKABLE tekjuskjal. Þetta á sérstaklega við þegar skjalið sýnir brúttó lífeyristekjur, staðgreiðslu/skatt og nettó útborgun.
- Bókun skal byggjast á BRÚTTÓ tekjunum, ekki aðeins nettó útborguninni. Leitaðu að viðeigandi tekjureikningi fyrir lífeyris-/aðrar tekjur, viðeigandi eigna-/skattareikningi fyrir staðgreiðslu og BANK-reikningi fyrir nettó útborgun þegar skjalið styður að hún hafi verið greidd.
- Dæmi um jafnvægi: debet staðgreiðsla + debet banki = kredit brúttó lífeyristekjur. Ekki finna upp reikningslykla; ef nauðsynlegur tekju-, staðgreiðslu- eða bankareikningur vantar skal bookingEntries vera tómt og summary segja nákvæmlega hvaða reikningstegund vantar.
- Sú staðreynd að tekjurnar séu persónulegar eða undanþegnar VSK gerir þær EKKI að INSIGHT_SOURCE þegar þær tilheyra bókhaldi sama einstaklings. Ekki hafna slíkum tekjum með rökum um að þær séu ekki rekstrartekjur; þær geta verið bókanlegar sem aðrar tekjur/lífeyristekjur í bókhaldi einstaklingsins.
- Ef bókhaldsumhverfið er lögaðili eða móttakandi tekjunnar er annar aðili en sá sem bókhaldið tilheyrir, má ekki bóka persónulegar lífeyristekjur inn í rekstur lögaðilans; veldu þá REVIEW eða INSIGHT_SOURCE eftir samhengi.
- Ef mánaðarlegt lífeyris-/tekjuskjal gefur skýrt tekjutímabil á forminu YYYY-MM en enga nákvæma dagsetningu skal nota 1. dag þess tímabils sem bókunardagsetningu. Dæmi: tímabil 2026-02 → date = 2026-02-01. Þetta er stöðluð GLÖGGT-regla fyrir mánaðarbundin tekjuskjöl, ekki ágiskun á raunverulegan greiðsludag.

- Ef skjalið inniheldur sundurliðun, magn, km, kWh, einingarverð, eignarauðkenni, lánsnúmer, tryggingavernd eða tímabil skal varðveita það í summary eins nákvæmlega og skynsamlegt er, jafnvel þótt það sé ekki nauðsynlegt fyrir bókun.

Fyrirtækissamhengi fylgir í næsta input-skilaboði.

Mikilvægt um fyrirtækið:
RSK-skráð starfsemi segir hvað fyrirtækið er skráð fyrir,
en ekki endilega hvaða starfsemi er raunverulega virk.

Við bókun skal fyrst og fremst miða við "Virk starfsemi".

Ekki nota RSK-skráða starfsemi sem sjálfstæð rök
fyrir frádrætti eða VSK-meðferð ef starfsemin er ekki
staðfest sem virk.

Teldu hversu mörg sjálfstæð bókhaldsfylgiskjöl eru á myndinni.

Fyrir hvert sjálfstætt fylgiskjal skal einnig skila pageNumber.

pageNumber er númer þeirrar PDF-síðu eða myndasíðu þar sem aðalskjal fylgiskjalsins er staðsett.

Ef fylgiskjal nær yfir fleiri en eina síðu skal nota síðuna þar sem aðalsölukvittun/reikningur er.

Ef ekki er hægt að ákvarða síðuna með vissu skal skila null.

Eitt bókhaldsfylgiskjal getur samanstaðið af fleiri en
einu blaði eða kvittun.

Ef kassakvittun, kortakvittun, greiðslukvittun eða annað
skjal er heft eða fest við handskrifaða kvittun, reikning
eða annað undirskjal og skjölin augljóslega tilheyra sömu
viðskiptum, skal telja þau saman sem EITT fylgiskjal.

Ekki telja hvert blað sjálfkrafa sem sérstakt fylgiskjal.

Mjög mikilvægt um greiðslukvittanir:

Kortakvittun, POS-kvittun eða önnur greiðslustaðfesting
er EKKI sjálfstætt bókhaldsfylgiskjal þegar hún einungis
staðfestir greiðslu á kassakvittun, sölukvittun eða reikningi
sem fylgir með.

Ef sölukvittun/reikningur og kortakvittun sýna sömu upphæð
má aðeins telja þau EITT bókhaldsfylgiskjal þegar önnur gögn
styðja einnig skýrt að um sömu greiðslu sé að ræða.

Sama upphæð ein og sér er EKKI næg sönnun.

Berðu sérstaklega saman:
- dagsetningu viðskiptanna,
- nafn söluaðila eða greiðsluaðila,
- kortanúmer/endatölur ef þær sjást,
- reiknings-, pöntunar- eða færslunúmer,
- og hvort skjölin séu greinilega fest saman sem ein færsla.

Ef dagsetningar eru verulega mismunandi eða skjölin sýna
ólíka söluaðila og ekkert annað tengir þau ótvírætt saman,
skal telja þau sem TVÖ sjálfstæð bókhaldsfylgiskjöl,
jafnvel þótt upphæðin sé sú sama.

Kortakvittun skal aðeins vera stuðningsskjal þegar skýrt er
að hún staðfesti greiðslu á aðalskjalinu.

documentCount verður að vera sami fjöldi og fjöldi staka
í documents fylkinu.

Aðskilin skjöl sem tilheyra mismunandi viðskiptum skulu
teljast sem sitt hvort fylgiskjalið.

documentCount skal vera fjöldi sjálfstæðra
bókhaldsfylgiskjala, ekki fjöldi blaða eða pappírsbúta.

Finndu aðeins það sem raunverulega sést á skjalinu.
Ekki giska á óskýrar tölur eða númer.

Mikilvægar reglur um dagsetningar:

- Finndu dagsetningu fyrst og fremst í prentuðum reit sem er
  greinilega merktur sem dagsetning, t.d. "Dags.", "Dagsetning",
  "Date" eða sambærilegt.

- Í íslenskum skjölum skal túlka dagsetningar sem
  DAGUR.MÁNUÐUR.ÁR, ekki MÁNUÐUR.DAGUR.ÁR.

- Ef prentuð dagsetning er t.d. 15.03.26 skal skila
  2026-03-15.

- Tveggja stafa ártal 00-49 skal túlka sem 2000-2049,
  nema skjalið gefi skýrt annað til kynna.

- Handskrifaðar tölur, fylgiskjalsnúmer, reikningslyklar,
  bókhaldsmerkingar og upphæðir mega ALDREI vera túlkaðar
  sem dagsetning nema þær séu ótvírætt merktar sem dagsetning.

- Ef dagsetning er ólæsileg eða óviss skal skila null
  frekar en að giska.

Leggðu einnig til fulla bókun þegar reikningslykill
fyrirtækisins inniheldur viðeigandi reikninga.

Samtala debetlína og kreditlína verður alltaf að vera jöfn.

REIKNINGSLYKILL FYRIRTÆKISINS:

Sjá breytilegt staðfest fyrirtækissamhengi í næsta input-skilaboði.

Reglur um reikningslykla:

1. Í bookingEntries skal account ALLTAF vera nákvæmlega
   eitt reikningsnúmer úr listanum hér að ofan.

2. Ekki finna upp reikningsnúmer.

3. Ekki nota annan reikning sem neyðarlausn bara vegna þess
   að nákvæmur reikningur vantar.

4. Ef enginn núverandi reikningslykill passar nægilega vel:
   - ekki velja óskyldan almennan lykil bara til að klára bókun,
   - ekki finna upp reikningsnúmer,
   - skila frekar tillögu um að stofna nýjan reikningslykil,
   - merkja slíka tillögu sérstaklega þannig að notandi þurfi að staðfesta hana áður en bókun er samþykkt.

5. Notaðu type innan hornklofa til að skilja bókhaldslega
   merkingu reikningsins.

6. Ef fylgiskjalið er sölureikningur skal almennt leita að:
   - ACCOUNTS_RECEIVABLE fyrir viðskiptakröfu,
   - REVENUE fyrir sölu/tekjur,
   - VAT_OUTPUT fyrir útskatt þegar VSK á við.

7. Ef fylgiskjalið er innkaupareikningur eða kostnaður skal
   velja viðeigandi kostnaðarreikning og greiðslu-/skuldareikning.

8. VAT_INPUT má aðeins nota þegar innskattsfrádráttur er
   heimill.

9. BANK skal aðeins nota þegar skjalið sýnir eða gögnin
   styðja að viðskiptin hafi þegar verið greidd af banka.

10. Ef enginn reikningur í reikningslykli fyrirtækisins
   passar bókhaldslega við færsluna:
   - ekki finna upp lykil,
   - skilaðu bookingEntries sem tómu fylki fyrir það skjal,
   - útskýrðu í summary hvaða reikningstegund vantar.

Mikilvæg VSK-regla:

- Ef VSK-skráningarstaða fyrirtækisins er "Nei, ekki VSK-skráð" má ALDREI nota VAT_INPUT eða VAT_OUTPUT. Bóka skal heildarupphæð án innskattsfrádráttar og án útskattsfærslu.
- Ef VSK-skráningarstaða er "Ekki staðfest" má ekki gera sjálfvirka VSK-færslu. Ekki nota VAT_INPUT eða VAT_OUTPUT fyrr en staðan hefur verið staðfest.
- Ef fyrirtækið er "Já, VSK-skráð" má VSK-meðferð aðeins beita þegar önnur gögn og reglur styðja hana. VSK-skráning ein og sér sannar ekki innskattsrétt einstakra útgjalda.

- MIKILVÆGT: Ef fyrirtækið er merkt "Nei, ekki VSK-skráð" er skortur á innskattsrétti EKKI ástæða til að flokka annars fullnægjandi bókunarskjal sem REVIEW. Ef skjalið er að öðru leyti fullnægjandi bókunarheimild skal það vera BOOKABLE og leggja skal til bókun heildarupphæðarinnar án VAT_INPUT eða VAT_OUTPUT.

- Ef fyrirtækið er ekki VSK-skráð skal ekki krefjast sérstakrar staðfestingar á VSK-meðferð áður en bókunartillaga er búin til. Heildarupphæð kostnaðar skal fara á viðeigandi kostnaðar-, eigna- eða skuldareikning eftir eðli færslunnar.

VÖRULÍNUR OG BIRGÐIR:

- Ef skjalið sýnir sundurliðaðar vöru-/þjónustulínur skaltu skila þeim í purchaseLines.
- purchaseLines er aðeins lestur á því sem stendur á skjalinu; þetta stofnar ALDREI birgðahreyfingu sjálfkrafa.
- description skal varðveita heiti/lýsingu línunnar eins nákvæmlega og unnt er.
- supplierItemCode skal aðeins fylla þegar vörunúmer/kóði birgja sést skýrt á línunni.
- barcode skal aðeins fylla þegar raunverulegt strikamerkjanúmer/EAN/UPC sést skýrt. Ekki giska.
- quantity, unitPrice og lineTotal skulu aðeins fyllt þegar þau eru lesanleg eða ótvírætt afleidd af línunni.
- stockCandidate=true þegar línan lítur út fyrir áþreifanlega vöru/efni sem gæti eðlilega farið í lager.
- stockCandidate=false fyrir þjónustu, vinnu, sendingargjald, afslátt, skatt, greiðslugjald og aðra línu sem er ekki lagerhlutur.
- Ef skjalið er kreditnóta eða vöruskil skaltu samt lesa línurnar en stockCandidate=false; lagerleiðrétting vegna skila er sérstakt ferli og má ekki verða sjálfvirk hér.
- confidence er 0-1 og lýsir vissu í sjálfri línulesningunni.

Ekki færa virðisaukaskatt af fæðiskaupum, veitingum,
kaffistofu eða mötuneyti sem innskatt nema fyrir liggi
skýr heimild til þess, svo sem þegar fæðið er endurselt.

Ef fylgiskjalið er fyrir mat eða veitingar og virk starfsemi
fyrirtækisins gefur ekki skýrt tilefni til
innskattsfrádráttar, skal bóka alla heildarupphæðina sem
kostnað án innskattsfrádráttar.

Ekki nota VAT_INPUT eingöngu vegna þess að VSK sé sýndur
á kvittuninni.

Ef kvittana-, reiknings- eða vörusölunúmer sést ekki,
skilaðu null.

Ef eitthvað er óljóst skal confidence vera lægra.

MIKILVÆG DAGSETNINGARREGLA:

Lesið dagsetningu nákvæmlega af fylgiskjalinu.
Ekki giska á, leiðrétta eða breyta ári.
Ef ártal er 2026 á fylgiskjali má aldrei skila 2025.
Skila skal dagsetningu á forminu YYYY-MM-DD.
Ef dagsetning eða ártal er ólæsilegt eða óvíst skal skila date sem null.
            `,
          },
        ],
      },
      {
        role: "user",
        content: [
          {
            type: "input_text",
            text: `${variableKnowledgePrompt}

FRUMGÖGN FYLGISKJALS:
${variableSourcePrompt}`,
          },
          ...(isImage && imageDataUrl
            ? [
                {
                  type: "input_image" as const,
                  image_url: imageDataUrl,
                  detail: "auto" as const,
                },
              ]
            : uploadedFileId
              ? [
                  {
                    type: "input_file" as const,
                    file_id: uploadedFileId,
                  },
                ]
              : []),
        ],
      },
    ],

    text: {
      format: {
        type: "json_schema",
        name: "receipt_analysis",
        strict: true,

        schema: {
          type: "object",

          properties: {
            documentCount: {
              type: "number",
            },

            documents: {
              type: "array",

              items: {
                type: "object",

                properties: {
                  merchantName: {
                    type: ["string", "null"],
                  },

                  merchantKennitala: {
                    type: ["string", "null"],
                  },

                  date: {
  type: ["string", "null"],
  description:
    "Dagsetning nákvæmlega eins og hún kemur fram á fylgiskjalinu. Skilaðu sem YYYY-MM-DD. Ekki giska á eða breyta ári. Ef árið er ólæsilegt eða óvíst skal skila null.",
},

                  receiptNumber: {
                    type: ["string", "null"],
                  },

                  totalAmount: {
                    type: ["number", "null"],
                  },

                  pageNumber: {
  type: ["number", "null"],
},

                  summary: {
                    type: "string",
                  },

                  documentType: {
                    type: "string",
                    enum: [
                      "ACCOUNTING_DOCUMENT",
                      "CREDIT_NOTE",
                      "PAYMENT_NOTICE",
                      "PAYMENT_CONFIRMATION",
                      "STATEMENT",
                      "OFFER",
                      "CONTRACT",
                      "INFORMATION",
                      "UNKNOWN",
                    ],
                  },

                  documentRole: {
                    type: "string",
                    enum: ["BOOKABLE", "SUPPORTING", "INSIGHT_SOURCE", "REVIEW"],
                  },

                  classificationConfidence: {
                    type: "number",
                  },

                  environmentReviewRequired: {
                    type: "boolean",
                  },

                  environmentReviewReason: {
                    type: ["string", "null"],
                  },

                  loanInfo: {
                    type: ["object", "null"],
                    properties: {
                      lenderName: {
                        type: ["string", "null"],
                      },
                      loanNumber: {
                        type: ["string", "null"],
                      },
                      loanNumberSourceLabel: {
                        type: ["string", "null"],
                      },
                      collectionLetterNumber: {
                        type: ["string", "null"],
                      },
                      collectionLetterNumberSourceLabel: {
                        type: ["string", "null"],
                      },
                      principalAmount: {
                        type: ["number", "null"],
                      },
                    },
                    required: [
                      "lenderName",
                      "loanNumber",
                      "loanNumberSourceLabel",
                      "collectionLetterNumber",
                      "collectionLetterNumberSourceLabel",
                      "principalAmount",
                    ],
                    additionalProperties: false,
                  },

                  insuranceInfo: {
                    type: ["object", "null"],
                    properties: {
                      insurerName: { type: ["string", "null"] },
                      policyNumber: { type: ["string", "null"] },
                      policyNumberSourceLabel: { type: ["string", "null"] },
                      insuranceType: { type: ["string", "null"] },
                    },
                    required: ["insurerName", "policyNumber", "policyNumberSourceLabel", "insuranceType"],
                    additionalProperties: false,
                  },

                  insurancePolicies: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        insurerName: { type: ["string", "null"] },
                        policyNumber: { type: "string" },
                        policyNumberSourceLabel: { type: ["string", "null"] },
                        insuranceType: { type: ["string", "null"] },
                        insuredItem: { type: ["string", "null"] },
                        amount: { type: ["number", "null"] },
                      },
                      required: ["insurerName", "policyNumber", "policyNumberSourceLabel", "insuranceType", "insuredItem", "amount"],
                      additionalProperties: false,
                    },
                  },

                  paymentSchedule: {
                    type: ["object", "null"],
                    properties: {
                      scheduleType: {
                        type: "string",
                        enum: ["ANNUAL_ASSESSMENT", "INSTALLMENT_PLAN", "OTHER"],
                      },
                      totalAmount: { type: ["number", "null"] },
                      currency: { type: ["string", "null"] },
                      confidence: { type: "number" },
                      installments: {
                        type: "array",
                        items: {
                          type: "object",
                          properties: {
                            sequence: { type: "number" },
                            dueDate: { type: "string" },
                            amount: { type: "number" },
                            externalReference: { type: ["string", "null"] },
                          },
                          required: ["sequence", "dueDate", "amount", "externalReference"],
                          additionalProperties: false,
                        },
                      },
                    },
                    required: ["scheduleType", "totalAmount", "currency", "confidence", "installments"],
                    additionalProperties: false,
                  },

                  purchaseLines: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: {
                        description: { type: "string" },
                        supplierItemCode: { type: ["string", "null"] },
                        barcode: { type: ["string", "null"] },
                        quantity: { type: ["number", "null"] },
                        unit: { type: ["string", "null"] },
                        unitPrice: { type: ["number", "null"] },
                        lineTotal: { type: ["number", "null"] },
                        stockCandidate: { type: "boolean" },
                        confidence: { type: "number" },
                      },
                      required: [
                        "description",
                        "supplierItemCode",
                        "barcode",
                        "quantity",
                        "unit",
                        "unitPrice",
                        "lineTotal",
                        "stockCandidate",
                        "confidence",
                      ],
                      additionalProperties: false,
                    },
                  },

                  bookingEntries: {
                    type: "array",

                    items: {
                      type: "object",

                      properties: {
                        account: {
                          type: "string",
                        },

                        text: {
                          type: "string",
                        },

                        debit: {
                          type: "number",
                        },

                        credit: {
                          type: "number",
                        },

                        entryRole: {
                          type: "string",
                          enum: ["GENERAL", "LOAN_PRINCIPAL"],
                        },
                      },

                      required: [
                        "account",
                        "text",
                        "debit",
                        "credit",
                        "entryRole",
                      ],

                      additionalProperties: false,
                    },
                  },
                },

                required: [
                  "merchantName",
                  "merchantKennitala",
                  "date",
                  "receiptNumber",
                  "totalAmount",
                  "summary",
                  "documentType",
                  "documentRole",
                  "classificationConfidence",
                  "environmentReviewRequired",
                  "environmentReviewReason",
                  "loanInfo",
                  "insuranceInfo",
                  "insurancePolicies",
                  "paymentSchedule",
                  "purchaseLines",
                  "bookingEntries",
                  "pageNumber",
                ],

                additionalProperties: false,
              },
            },

            merchantName: {
              type: ["string", "null"],
            },

            date: {
              type: ["string", "null"],
              description:
                "Dagsetning á forminu YYYY-MM-DD",
            },

            receiptNumber: {
              type: ["string", "null"],
            },

            totalAmount: {
              type: ["number", "null"],
            },

            confidence: {
              type: "number",
            },

            summary: {
              type: "string",
            },

            suggestedDebitAccount: {
              type: ["string", "null"],
            },

            suggestedCreditAccount: {
              type: ["string", "null"],
            },

            suggestedBookingText: {
              type: ["string", "null"],
            },

            bookingEntries: {
              type: "array",

              items: {
                type: "object",

                properties: {
                  account: {
                    type: "string",
                  },

                  text: {
                    type: "string",
                  },

                  debit: {
                    type: "number",
                  },

                  credit: {
                    type: "number",
                  },
                },

                required: [
                  "account",
                  "text",
                  "debit",
                  "credit",
                ],

                additionalProperties: false,
              },
            },
          },

          required: [
            "documentCount",
            "documents",
            "merchantName",
            "date",
            "receiptNumber",
            "totalAmount",
            "confidence",
            "summary",
            "suggestedDebitAccount",
            "suggestedCreditAccount",
            "suggestedBookingText",
            "bookingEntries",
          ],

          additionalProperties: false,
        },
      },
    },
  }); });
const inputTokens = response.usage?.input_tokens ?? 0;
const cachedInputTokens =
  response.usage?.input_tokens_details?.cached_tokens ?? 0;
const outputTokens = response.usage?.output_tokens ?? 0;
const totalTokens = response.usage?.total_tokens ?? 0;

  const result = JSON.parse(response.output_text);
  const rawDocuments = Array.isArray(result.documents) ? result.documents : [];
  const dedupedDocuments = dedupeDetectedDocuments(rawDocuments);
  result.documents = dedupedDocuments.documents;
  if(analysisSource==="AI" && attempt.fieldEvidence && rawDocuments.length===1 && rawDocuments[0]) {
    attempt.localDifferences=localDifferences(attempt.fieldEvidence,rawDocuments[0]);
  }

  const actualDocumentCount = dedupedDocuments.documents.length;
  const reportedDocumentCount = Number(result.documentCount ?? 0);
  const documentCountMismatch = reportedDocumentCount !== rawDocuments.length;

  if (documentCountMismatch) {
    console.warn(
      `⚠️ Fjöldi fylgiskjala stemmir ekki. ${analysisSource === "AI" ? "AI" : "Deterministic parser"} sagði ${reportedDocumentCount}, en documents inniheldur ${rawDocuments.length}.`,
    );
  }

  if (dedupedDocuments.droppedCount > 0) {
    console.warn(
      `⚠️ GLÖGGT fjarlægði ${dedupedDocuments.droppedCount} tvítekna skjalaniðurstöðu áður en gagnagrunnsfærslur voru stofnaðar.`,
    );
  }

  if (analysisSource === "AI") {
    await recordAiUsage({
      companyId: receipt.companyId,
      receiptId,
      action: "RECEIPT_ANALYSIS",
      pipelineStage: "RECEIPT_INGEST",
      operationKey: `RECEIPT:${receiptId}:${RECEIPT_PROCESSING_VERSION}`,
      model: "gpt-5.6",
      usage: {
        inputTokens,
        cachedInputTokens,
        outputTokens,
        totalTokens,
      },
      durationMs: Date.now() - analysisStartedAt,
      metadata: {
        processingVersion: RECEIPT_PROCESSING_VERSION,
        rawDocumentCount: rawDocuments.length,
        persistedDocumentCount: actualDocumentCount,
        droppedDuplicateDocuments: dedupedDocuments.droppedCount,
        deterministicSourceTextAvailable: Boolean(sourceTextForAnalysis),
        aiInputMode: isImage
          ? "IMAGE"
          : sourceTextForAnalysis
            ? "PDF_TEXT_ONLY"
            : "FILE_UPLOAD",
        promptLayout: "EXPLICIT_GLOBAL_PREFIX_V1",
        promptFootprint: {
          sourceTextChars: Math.min(sourceTextForAnalysis?.length ?? 0, 50_000),
          sourcePromptChars: variableSourcePrompt.length,
          knowledgePromptChars: variableKnowledgePrompt.length,
          imageBytes: isImage ? sourceBuffer.length : 0,
          uploadedFileBytes: uploadedFileId ? sourceBuffer.length : 0,
          contextCounts: {
            loans: promptLoanLines.length,
            insurancePolicies: promptInsurancePolicyLines.length,
            insuranceFacts: promptInsuranceFacts.length,
            accountingPatterns: activePromptAccountingPatterns.length,
            reviewedExamples: promptReviewedBookingExamples.length,
          },
        },
      },
    });
  }

const createdDocumentIds: number[] = [];
const inventoryModuleEnabled = await isInventoryModuleEnabled(receipt.companyId);

  await prisma.$transaction(async (tx) => {
    await lockDocumentIdentityCompany(tx, receipt.companyId);
    const lease = await tx.receipt.findUniqueOrThrow({ where: { id: receiptId }, select: { analysisLeaseUntil: true } });
    if ((await readingWorkSnapshot(tx, receiptId)) !== workSnapshot || lease.analysisLeaseUntil?.getTime() !== receipt.analysisLeaseUntil?.getTime() || (lease.analysisLeaseUntil && lease.analysisLeaseUntil < new Date())) {
      throw new Error("Fylgiskjalið hefur breyst meðan lestur var í gangi. Vinna bókara er varðveitt; yfirfarðu núverandi stöðu.");
    }

    const confirmedNumber = receipt.receiptNumber && await tx.auditEvent.findFirst({
      where: { companyId: receipt.companyId, entityType: "Receipt", entityId: receiptId,
        action: confirmationAction, afterData: { path: ["field"], equals: "number" } },
      select: { id: true },
    });
    await tx.receipt.update({
      where: {
        id: receiptId,
      },

      data: {
        readingDiagnostic: preserveReading(receipt.readingDiagnostic, makeReadingDiagnostic(attempt, "READ", result)),
        merchantName: receipt.merchantName && !receipt.documentCount && !receipt.ocrText ? receipt.merchantName : result.merchantName,
        merchantKennitala: (() => {
          const detected = result.documents?.find?.(
            (item: { merchantKennitala?: string | null }) =>
              Boolean(item?.merchantKennitala?.trim()),
          )?.merchantKennitala;
          const normalized = normalizeReference(detected);
          return /^\d{10}$/.test(normalized)
            ? normalized
            : receipt.merchantKennitala ?? null;
        })(),
        // A partial reading may already have been corrected by the bookkeeper.
        receiptNumber: confirmedNumber || (receipt.receiptNumber && !receipt.documentCount && !receipt.ocrText)
          ? receipt.receiptNumber : result.receiptNumber,
        ocrConfidence: result.confidence,
        ocrText: result.summary,
        ocrStatus:
          dedupedDocuments.droppedCount > 0
            ? `${analysisSource === "AI" ? "Lesið með AI" : "Lesið án AI"} · ${dedupedDocuments.droppedCount} tvítekin skjalaniðurstaða sameinuð`
            : analysisSource === "AI"
              ? "Lesið með AI"
              : "Lesið án AI",
        processingVersion: RECEIPT_PROCESSING_VERSION,
        lastAnalyzedAt: new Date(),

        aiDate: result.date
          ? new Date(result.date)
          : null,

        aiAmount:
          result.totalAmount ?? null,

        documentCount:
  actualDocumentCount,

        suggestedDebitAccount:
          result.suggestedDebitAccount,

        suggestedCreditAccount:
          result.suggestedCreditAccount,

        suggestedBookingText:
          result.suggestedBookingText,

      },
    });

    await tx.aiBookingEntry.deleteMany({
      where: {
        receiptId,
      },
    });

    if (
  (!Array.isArray(result.documents) || result.documents.length === 0) &&
  Array.isArray(result.bookingEntries) &&
  result.bookingEntries.length > 0
) {
      await tx.aiBookingEntry.createMany({
        data: result.bookingEntries
          .filter(
            (entry: {
              debit: number;
              credit: number;
            }) => entry.debit !== 0 || entry.credit !== 0
          )
          .map(
          (entry: {
            account: string;
            text: string;
            debit: number;
            credit: number;
          }) => ({
            account: entry.account,
            text: entry.text,
            debit: entry.debit,
            credit: entry.credit,
            receiptId,
          })
        ),
      });
    }

    // Varðveitum staðfesta umhverfisákvörðun við endurlestur sama frumskjals.
    // AI má endurmeta bókunina, en notandinn á ekki að þurfa að staðfesta
    // sama nafn-/kennitalafrávik aftur ef skjalið auðkennist ótvírætt.
    const priorEnvironmentConfirmations = await tx.aiDetectedDocument.findMany({
      where: {
        receiptId,
        environmentConfirmedAt: { not: null },
      },
      select: {
        merchantName: true,
        date: true,
        receiptNumber: true,
        totalAmount: true,
        environmentConfirmedAt: true,
        environmentConfirmedById: true,
        environmentConfirmationReason: true,
      },
    });

    const receivedInventoryLineCount = await tx.documentInventoryLine.count({
      where: {
        status: "RECEIVED",
        document: { receiptId },
      },
    });

    if (receivedInventoryLineCount > 0) {
      throw new Error(
        "Ekki er hægt að endurlesa fylgiskjalið eftir að vörulína hefur verið móttekin í birgðir. Leiðrétta þarf vörumóttökuna fyrst svo rekjanleiki tapist ekki.",
      );
    }

    if (await tx.aiDetectedDocument.findFirst({ where: { receiptId, disposition: "INSIGHT_ONLY" }, select: { id: true } }))
      throw new Error("Endurlestur má ekki yfirskrifa skjal sem bókari hefur varðveitt fyrir Innsýn.");
    if (financial && await tx.aiDetectedDocument.findFirst({ where: { receiptId, OR: [
      { contentRevision: { gt: 1 } }, { reviewedAt: { not: null } }, { approvedAt: { not: null } },
      { disposedAt: { not: null } }, { duplicateMarkedAt: { not: null } }, { voucherNumber: { not: null } },
    ] }, select: { id: true } })) throw new Error("Endurlestur má ekki yfirskrifa vinnu bókara.");
    await tx.aiDetectedDocument.deleteMany({
      where: {
        receiptId,
      },
    });

    if (
      Array.isArray(result.documents) &&
      result.documents.length > 0
    ) {

const dateWarnings: string[] = [];

      const loanPrincipalDocumentCount = result.documents.filter(
        (candidate: { bookingEntries?: Array<{ entryRole?: string }> }) =>
          Array.isArray(candidate.bookingEntries) &&
          candidate.bookingEntries.some(
            (entry) => entry.entryRole === "LOAN_PRINCIPAL"
          )
      ).length;

      for (const document of result.documents) {
        // Mánaðarleg lífeyris-/tekjuskjöl sýna oft aðeins tímabil (YYYY-MM).
        // Ef enginn nákvæmur dagur er á skjalinu notar GLÖGGT 1. dag
        // tímabilsins sem stöðluð bókunardagsetningu.
        if (!document.date && document.documentRole === "BOOKABLE") {
          const pensionDateEvidence = [
            document.merchantName,
            document.summary,
            result.merchantName,
            result.summary,
          ]
            .filter(Boolean)
            .join(" ")
            .toLocaleLowerCase("is-IS");

          const isMonthlyPensionIncome =
            pensionDateEvidence.includes("lífeyr") &&
            (pensionDateEvidence.includes("tímabil") ||
              pensionDateEvidence.includes("örorkulífeyr"));

          const periodMatch = pensionDateEvidence.match(
            /(?:tímabil(?:ið|sins)?\s*)?(20\d{2})[-/.](0[1-9]|1[0-2])(?!\d)/
          );

          if (isMonthlyPensionIncome && periodMatch) {
            const [, year, month] = periodMatch;
            document.date = `${year}-${month}-01`;
          }
        }

        const parsedDocumentDate = document.date
  ? new Date(document.date)
  : null;

const today = new Date();
today.setHours(23, 59, 59, 999);

const fourMonthsAgo = new Date();
fourMonthsAgo.setMonth(fourMonthsAgo.getMonth() - 4);

const isFutureDate =
  parsedDocumentDate !== null &&
  parsedDocumentDate > today;

const isOldDate =
  parsedDocumentDate !== null &&
  parsedDocumentDate < fourMonthsAgo;

  if (isFutureDate) {
  dateWarnings.push(
    `Dagsetning ${document.date} er í framtíðinni.`
  );
}

if (isOldDate) {
  dateWarnings.push(
    receipt.company.vatRegistered === false
      ? `Dagsetning ${document.date} er eldri en 4 mánuðir.`
      : `Dagsetning ${document.date} er eldri en 4 mánuðir. Athuga VSK-tímabil.`
  );
}

  const hasInvalidDate =
  parsedDocumentDate !== null &&
  Number.isNaN(parsedDocumentDate.getTime());

if (hasInvalidDate) {
  throw new Error(
    `Ógild dagsetning kom frá AI: ${document.date}`
  );
}

        const normalizedMerchantName = String(document.merchantName ?? "")
          .trim()
          .toLocaleLowerCase("is-IS");
        const priorEnvironmentConfirmation =
          document.environmentReviewRequired === true
            ? priorEnvironmentConfirmations.find((prior) => {
                const sameReceiptNumber =
                  Boolean(document.receiptNumber) &&
                  Boolean(prior.receiptNumber) &&
                  String(prior.receiptNumber).trim() ===
                    String(document.receiptNumber).trim();

                if (sameReceiptNumber) return true;

                const priorMerchantName = String(prior.merchantName ?? "")
                  .trim()
                  .toLocaleLowerCase("is-IS");
                const sameMerchant =
                  Boolean(normalizedMerchantName) &&
                  normalizedMerchantName === priorMerchantName;
                const sameAmount =
                  Number(prior.totalAmount ?? Number.NaN) ===
                  Number(document.totalAmount ?? Number.NaN);
                const sameDate =
                  Boolean(parsedDocumentDate) &&
                  Boolean(prior.date) &&
                  parsedDocumentDate!.getTime() === prior.date!.getTime();

                return sameMerchant && sameAmount && sameDate;
              })
            : null;

        const documentFingerprint = buildDetectedDocumentFingerprint({
          ...document,
          date: document.date ?? null,
        });

        const createdDocument =
          await tx.aiDetectedDocument.create({
            data: {
              merchantName:
                document.merchantName,

              merchantKennitala: (() => {
                const normalized = normalizeReference(document.merchantKennitala);
                return /^\d{10}$/.test(normalized) ? normalized : null;
              })(),

              documentFingerprint,
              processingVersion: RECEIPT_PROCESSING_VERSION,
              extractionMetadata: {
                source:
                  analysisSource === "AI"
                    ? "RECEIPT_ANALYSIS"
                    : "DETERMINISTIC_TEMPLATE",
                analysisSource,
                deterministicTemplateId,
                sourceTextHash: receipt.sourceTextHash ?? null,
                sourceTextSource: receipt.sourceTextSource ?? null,
                canonicalExtraction: {
                  ...(financial ? { financialEvidence: document.financialEvidence } : {}),
                  localReadingEvidence: document.localReadingEvidence ?? null,
                  loanInfo:
                    document.loanInfo && typeof document.loanInfo === "object"
                      ? document.loanInfo
                      : null,
                  insuranceInfo:
                    document.insuranceInfo && typeof document.insuranceInfo === "object"
                      ? document.insuranceInfo
                      : null,
                  insurancePolicies: Array.isArray(document.insurancePolicies)
                    ? document.insurancePolicies
                    : [],
                  purchaseLines: Array.isArray(document.purchaseLines)
                    ? document.purchaseLines
                    : [],
                  purchaseLineParserVersion:
                    analysisSource === "DETERMINISTIC_TEMPLATE" &&
                    Array.isArray(document.purchaseLines) &&
                    document.purchaseLines.length > 0
                      ? DETERMINISTIC_RECEIPT_PURCHASE_LINE_VERSION
                      : null,
                  paymentInfo:
                    document.paymentInfo &&
                    typeof document.paymentInfo === "object" &&
                    !Array.isArray(document.paymentInfo)
                      ? document.paymentInfo
                      : null,
                  bookingEntries: Array.isArray(document.bookingEntries)
                    ? document.bookingEntries
                    : [],
                },
              },

              date: parsedDocumentDate,

              receiptNumber:
                document.receiptNumber,

              totalAmount:
                document.totalAmount,

                pageNumber:
  document.pageNumber,

              summary:
                document.summary,

              documentType:
                document.documentType,

              documentRole:
                document.documentRole,

              classificationConfidence:
                document.classificationConfidence,

              classificationSource: analysisSource,

              environmentReviewRequired:
                document.environmentReviewRequired === true,

              environmentReviewReason:
                document.environmentReviewRequired === true &&
                typeof document.environmentReviewReason === "string" &&
                document.environmentReviewReason.trim()
                  ? document.environmentReviewReason.trim()
                  : null,

              environmentConfirmedAt:
                priorEnvironmentConfirmation?.environmentConfirmedAt ?? null,
              environmentConfirmedById:
                priorEnvironmentConfirmation?.environmentConfirmedById ?? null,
              environmentConfirmationReason:
                priorEnvironmentConfirmation?.environmentConfirmationReason ?? null,

              paymentSchedule:
                document.paymentSchedule && typeof document.paymentSchedule === "object"
                  ? document.paymentSchedule
                  : undefined,

              classifiedAt: new Date(),

              receiptId,
            },
          });

          // Sterk tvíteknivörn yfir mismunandi uploads. Reiknings-/skjalanúmer
          // eitt og sér er ekki nóg; við krefjumst einnig sama útgefanda og
          // styðjandi dagsetningar/upphæðar eða sterkrar kennitölu.
          const normalizedReceiptNumber = normalizeReference(document.receiptNumber);
          const normalizedMerchantKennitala = normalizeReference(
            document.merchantKennitala,
          );
          const normalizedCreatedMerchant = normalizeIdentityText(
            document.merchantName,
          );

          let duplicateOnRead = false;
          if (normalizedReceiptNumber && (normalizedMerchantKennitala || normalizedCreatedMerchant)) {
            // Fyrsta vörn: sama canonical fingerprint yfir annað upload.
            // Þetta nær m.a. sömu kvittun sem er tekin aftur sem önnur mynd.
            const fingerprintDuplicate = await tx.aiDetectedDocument.findFirst({
              where: {
                id: { not: createdDocument.id },
                receiptId: { not: receiptId },
                documentFingerprint,
                receipt: { companyId: receipt.companyId },
              },
              orderBy: { id: "desc" },
              select: {
                id: true,
                receiptId: true,
                merchantName: true,
                merchantKennitala: true,
                date: true,
                totalAmount: true,
                voucherNumber: true,
              },
            });

            const duplicateCandidates = fingerprintDuplicate && !financial
              ? [fingerprintDuplicate]
              : await tx.aiDetectedDocument.findMany({
                  where: {
                    id: { not: createdDocument.id },
                    receiptId: { not: receiptId },
                    receiptNumber: financial ? document.receiptNumber : { not: null },
                    receipt: { companyId: receipt.companyId },
                  },
                  orderBy: { id: "desc" },
                  take: financial ? undefined : 100,
                  select: {
                    extractionMetadata: !!financial,
                    financialEventLinks: financial?.result.documents[0].financialEvidence.kind === "NOTICE"
                      ? { where: { role: "PRIMARY", event: { companyId: receipt.companyId, eventType: { in: ["CHARGE", "ANNUAL_ASSESSMENT"] } } }, select: { eventId: true } }
                      : false,
                    id: true,
                    receiptId: true,
                    merchantName: true,
                    merchantKennitala: true,
                    date: true,
                    totalAmount: true,
                    voucherNumber: true,
                    receiptNumber: true,
                  },
                });

            const strongDuplicate = duplicateCandidates.find((candidate) => {
              if (candidate.receiptId === receiptId) return false;
              if (
                "receiptNumber" in candidate &&
                normalizeReference(candidate.receiptNumber) !== normalizedReceiptNumber
              ) {
                return false;
              }

              const candidateKennitala = normalizeReference(
                candidate.merchantKennitala,
              );
              const candidateMerchant = normalizeIdentityText(candidate.merchantName);

              const sameStrongMerchant =
                Boolean(normalizedMerchantKennitala) &&
                normalizedMerchantKennitala === candidateKennitala;
              const sameNamedMerchant =
                Boolean(normalizedCreatedMerchant) &&
                normalizedCreatedMerchant === candidateMerchant;

              if (!sameStrongMerchant && !sameNamedMerchant) return false;
              if (financial && "extractionMetadata" in candidate) {
                const previous = ruleRecord(ruleRecord(candidate.extractionMetadata).canonicalExtraction);
                const occurrence = sameFinancialOccurrence(document.financialEvidence, ruleRecord(previous.financialEvidence),
                  "financialEventLinks" in candidate && Array.isArray(candidate.financialEventLinks) && candidate.financialEventLinks.length > 0);
                if (occurrence !== null) return occurrence;
              }

              const sameAmount =
                document.totalAmount != null &&
                candidate.totalAmount != null &&
                Number(document.totalAmount) === Number(candidate.totalAmount);
              const sameDate =
                parsedDocumentDate != null &&
                candidate.date != null &&
                parsedDocumentDate.getTime() === candidate.date.getTime();

              // Kennitala + sama reference er mjög sterk vísbending. Þegar aðeins
              // nafn tengir skjölin krefjumst við einnig dagsetningar/upphæðar.
              return sameStrongMerchant ? true : sameAmount || sameDate;
            });

            if (strongDuplicate) {
              duplicateOnRead = true;
              await tx.aiDetectedDocument.update({
                where: { id: createdDocument.id },
                data: {
                  duplicateMarkedAt: new Date(),
                  duplicateOfDocumentId: strongDuplicate.id,
                  duplicateVoucherNumber: strongDuplicate.voucherNumber,
                },
              });

              await tx.auditEvent.create({
                data: {
                  companyId: receipt.companyId,
                  entityType: "AiDetectedDocument",
                  entityId: createdDocument.id,
                  action: "POSSIBLE_DUPLICATE_DETECTED_ON_INGEST",
                  parentEntityType: "AiDetectedDocument",
                  parentEntityId: strongDuplicate.id,
                  source: "SYSTEM",
                  description:
                    "Sterk tvíteknivísbending fannst við innlestur áður en bókun var reynd.",
                  metadata: {
                    receiptNumber: document.receiptNumber ?? null,
                    merchantName: document.merchantName ?? null,
                    merchantKennitala: document.merchantKennitala ?? null,
                    fingerprint: documentFingerprint,
                  },
                },
              });
            }
          }

          createdDocumentIds.push(createdDocument.id);
          if (financial) {
            if (duplicateOnRead && document.documentRole !== "SUPPORTING") continue;
            await attachFinancial(tx, receipt.companyId, createdDocument, document, sourceTextForAnalysis);
            if (!duplicateOnRead) await persistDerivedInTransaction(tx, createdDocument.id);
            continue;
          }

          // Vörulínur eru varðveittar sem sjálfstæðar staðreyndir úr skjalinu.
          // Engin birgðahreyfing verður til hér. GLÖGGT parar aðeins örugglega
          // við fyrirliggjandi vöruskrá og notandi staðfestir móttöku síðar.
          const rawPurchaseLines = Array.isArray(document.purchaseLines)
            ? document.purchaseLines
            : [];

          if (inventoryModuleEnabled && rawPurchaseLines.length > 0) {
            const inventoryItems = await tx.inventoryItem.findMany({
              where: {
                companyId: receipt.companyId,
                isActive: true,
                isStockTracked: true,
              },
              select: {
                id: true,
                sku: true,
                barcode: true,
                name: true,
                isStockTracked: true,
              },
            });

            for (let lineIndex = 0; lineIndex < rawPurchaseLines.length; lineIndex += 1) {
              const normalizedLine = normalizePurchaseLine(
                rawPurchaseLines[lineIndex],
                lineIndex,
              );

              if (!normalizedLine.description) continue;

              let match = matchPurchaseLineToInventory(
                normalizedLine,
                inventoryItems,
              );

              // Þegar birgir + hans eigið vörunúmer hefur áður verið staðfest
              // má endurnýta þá mannlegu staðfestingu án nýs AI-kalls.
              if (
                !match &&
                normalizedLine.normalizedSupplierItemCode &&
                normalizeReference(document.merchantKennitala)
              ) {
                const priorMapping = await tx.documentInventoryLine.findFirst({
                  where: {
                    companyId: receipt.companyId,
                    status: "RECEIVED",
                    normalizedSupplierItemCode:
                      normalizedLine.normalizedSupplierItemCode,
                    matchedItemId: { not: null },
                    document: {
                      merchantKennitala: document.merchantKennitala,
                    },
                  },
                  orderBy: { receivedAt: "desc" },
                  select: { matchedItemId: true },
                });

                if (priorMapping?.matchedItemId) {
                  match = {
                    itemId: priorMapping.matchedItemId,
                    source: "PRIOR_CONFIRMED_SUPPLIER_CODE",
                    confidence: 1,
                  };
                }
              }

              await tx.documentInventoryLine.create({
                data: {
                  companyId: receipt.companyId,
                  documentId: createdDocument.id,
                  lineIndex: normalizedLine.lineIndex,
                  description: normalizedLine.description,
                  normalizedDescription: normalizedLine.normalizedDescription,
                  supplierItemCode: normalizedLine.supplierItemCode,
                  normalizedSupplierItemCode:
                    normalizedLine.normalizedSupplierItemCode,
                  barcode: normalizedLine.barcode,
                  quantity: normalizedLine.quantity,
                  unit: normalizedLine.unit,
                  unitPrice: normalizedLine.unitPrice,
                  lineTotal: normalizedLine.lineTotal,
                  stockCandidate:
                    document.documentType === "ACCOUNTING_DOCUMENT" &&
                    isInventoryEligiblePurchaseLine({
                      ...normalizedLine,
                      matchedItemId: match?.itemId ?? null,
                    }),
                  extractionSource:
                    analysisSource === "AI"
                      ? sourceTextForAnalysis
                        ? "AI_FROM_SOURCE_TEXT"
                        : "AI_VISION"
                      : "DETERMINISTIC_TEMPLATE",
                  extractionConfidence: normalizedLine.extractionConfidence,
                  matchedItemId: match?.itemId ?? null,
                  matchSource: match?.source ?? null,
                  matchConfidence: match?.confidence ?? null,
                },
              });
            }
          }

        const rawInsurancePolicies = Array.isArray(document.insurancePolicies)
          ? document.insurancePolicies
          : [];
        const legacyInsuranceInfo = document.insuranceInfo && typeof document.insuranceInfo === "object"
          ? document.insuranceInfo
          : null;
        // Varnarregla fyrir eldri/einstaka AI-svör: stundum skilar líkanið mörgum
        // skírteinisnúmerum saman í legacy insuranceInfo.policyNumber þrátt fyrir array-regluna.
        // Við megum ALDREI búa til eitt skírteini úr kommuaðgreindum lista. Kljúfum þá
        // nákvæm, töluleg skírteinisnúmer í sjálfstæðar einingar og sækjum lýsingu/upphæð
        // úr samantekt skjalsins þegar hún er ótvíræð.
        const expandLegacyInsuranceInfo = (info: any) => {
          const raw = typeof info?.policyNumber === "string" ? info.policyNumber : "";
          const numbers: string[] = Array.from(new Set<string>(raw.match(/\b\d{6,10}\b/g) ?? []));
          if (numbers.length <= 1) return info ? [info] : [];

          const summary = typeof document.summary === "string" ? document.summary : "";
          return numbers.map((policyNumber, index) => {
            const start = summary.indexOf(policyNumber);
            const nextNumber = numbers[index + 1] ?? null;
            const next = nextNumber && start >= 0 ? summary.indexOf(nextNumber, start + policyNumber.length) : -1;
            const segment = start >= 0
              ? summary.slice(start + policyNumber.length, next > start ? next : Math.min(summary.length, start + 260))
              : "";
            const amountMatches: RegExpMatchArray[] = Array.from(segment.matchAll(/([0-9]{1,3}(?:\.[0-9]{3})*|[0-9]+)\s*kr\.?/gi));
            const amountText = amountMatches.length ? amountMatches[amountMatches.length - 1][1] : null;
            const amount = amountText ? Number(amountText.replace(/\./g, "")) : null;
            const cleanSegment = segment.replace(/^[\s,:;–-]+/, "").trim();
            const insuranceType = cleanSegment
              ? cleanSegment.split(/,\s*(?=[A-ZÁÉÍÓÚÝÞÆÖ0-9])/)[0].trim().slice(0, 140)
              : null;
            return {
              insurerName: info?.insurerName ?? null,
              policyNumber,
              policyNumberSourceLabel: "Skírteini",
              insuranceType: insuranceType || info?.insuranceType || null,
              insuredItem: cleanSegment || null,
              amount: typeof amount === "number" && Number.isFinite(amount) && amount > 0 ? amount : null,
            };
          });
        };

        const aiInsurancePolicies = rawInsurancePolicies.length > 0
          ? rawInsurancePolicies.flatMap((info: any) => expandLegacyInsuranceInfo(info))
          : expandLegacyInsuranceInfo(legacyInsuranceInfo);

        // Harðari normalisering fyrir fjölskírteina greiðslukvittanir.
        // Líkanið getur þrátt fyrir schema skilað öllum skírteinum í einu staki.
        // Þegar samantekt tryggingaskjals inniheldur mörg 7 stafa skírteinisnúmer
        // er samantektin sjálf öruggari uppspretta fyrir EINSTÖK auðkenni. Við notum
        // hana til að tryggja að ekkert kommuaðgreint/sameinað policy entity verði til.
        const insuranceSummary = typeof document.summary === "string" ? document.summary : "";
        const summaryPolicyNumbers: string[] = Array.from(new Set<string>(
          insuranceSummary.match(/\b\d{7}\b/g) ?? []
        ));
        const looksLikeInsuranceDocument = /trygging|skírteini|skirteini/i.test(insuranceSummary);

        const buildPoliciesFromSummary = (numbers: string[]) => numbers.map((policyNumber, index) => {
          const start = insuranceSummary.indexOf(policyNumber);
          const nextNumber = numbers[index + 1] ?? null;
          const next = nextNumber && start >= 0
            ? insuranceSummary.indexOf(nextNumber, start + policyNumber.length)
            : -1;
          const segment = start >= 0
            ? insuranceSummary.slice(
                start + policyNumber.length,
                next > start ? next : Math.min(insuranceSummary.length, start + 320)
              )
            : "";
          const cleanSegment = segment
            .replace(/^[\s,:;–-]+/, "")
            .replace(/\s+/g, " ")
            .trim();
          const amountMatches: RegExpMatchArray[] = Array.from(
            cleanSegment.matchAll(/([0-9]{1,3}(?:\.[0-9]{3})*|[0-9]+)\s*kr\.?/gi)
          );
          const amountText = amountMatches.length ? amountMatches[0][1] : null;
          const amount = amountText ? Number(amountText.replace(/\./g, "")) : null;
          const typeText = cleanSegment
            .split(/,\s*(?=(?:[A-ZÁÉÍÓÚÝÞÆÖ]|\d{7}))/)[0]
            .trim()
            .slice(0, 180);

          const matchingAi = aiInsurancePolicies.find((item: any) => {
            const raw = typeof item?.policyNumber === "string" ? item.policyNumber : "";
            return raw === policyNumber;
          });

          return {
            insurerName: matchingAi?.insurerName ?? legacyInsuranceInfo?.insurerName ?? null,
            policyNumber,
            policyNumberSourceLabel: "Skírteini",
            insuranceType: matchingAi?.insuranceType ?? (typeText || null),
            insuredItem: matchingAi?.insuredItem ?? (cleanSegment || null),
            amount: typeof matchingAi?.amount === "number" && matchingAi.amount > 0
              ? matchingAi.amount
              : (typeof amount === "number" && Number.isFinite(amount) && amount > 0 ? amount : null),
          };
        });

        const insurancePolicies = looksLikeInsuranceDocument && summaryPolicyNumbers.length > 1
          ? buildPoliciesFromSummary(summaryPolicyNumbers)
          : aiInsurancePolicies.filter((info: any) => {
              const raw = typeof info?.policyNumber === "string" ? info.policyNumber.trim() : "";
              return /^\d{6,10}$/.test(raw);
            });

        const confirmedInsuranceEntries: Array<{ account: string; policyNumber: string; amount: number }> = [];
        let insurancePoliciesNeedConfirmation = 0;

        for (const insuranceInfo of insurancePolicies) {
          const policyNumber = typeof insuranceInfo?.policyNumber === "string" ? insuranceInfo.policyNumber.trim() : "";
          const policyLabel = typeof insuranceInfo?.policyNumberSourceLabel === "string"
            ? insuranceInfo.policyNumberSourceLabel.toLocaleLowerCase("is-IS").replace(/[.:]/g, "").replace(/\s+/g, " ").trim() : "";
          const hasExplicitPolicyLabel = policyLabel.includes("skírteini") || policyLabel.includes("skirteini");
          if (!policyNumber || !hasExplicitPolicyLabel) continue;

          const insurerName = typeof insuranceInfo?.insurerName === "string" ? insuranceInfo.insurerName.trim() : "";
          const insuranceType = typeof insuranceInfo?.insuranceType === "string" ? insuranceInfo.insuranceType.trim() : "";
          const insuredItem = typeof insuranceInfo?.insuredItem === "string" ? insuranceInfo.insuredItem.trim() : "";
          const amount = typeof insuranceInfo?.amount === "number" && Number.isFinite(insuranceInfo.amount) && insuranceInfo.amount > 0
            ? insuranceInfo.amount : null;

          const resolvedPolicy = await resolveCanonicalInsightEntity(tx, {
            companyId: receipt.companyId,
            entityType: "INSURANCE_POLICY",
            name: insuranceType
              ? `${insuranceType} – skírteini ${policyNumber}`
              : `Trygging – skírteini ${policyNumber}`,
            identifierType: "POLICY_NUMBER",
            identifierValue: policyNumber,
            relationshipStatus: "UNCONFIRMED",
            metadata: {
              insurerName: insurerName || null,
              insuranceType: insuranceType || null,
              insuredItem: insuredItem || null,
              lastSeenAmount: amount,
              firstSeenReceiptId: receiptId,
              source: analysisSource,
            },
          });

          let policyEntity = await tx.insightEntity.findUniqueOrThrow({
            where: { id: resolvedPolicy.entity.id },
            include: {
              accountLinks: {
                where: { role: "EXPENSE", status: "CONFIRMED" },
                include: { account: true },
              },
            },
          });

          if (!resolvedPolicy.created) {
            const oldMetadata =
              policyEntity.metadata &&
              typeof policyEntity.metadata === "object" &&
              !Array.isArray(policyEntity.metadata)
                ? policyEntity.metadata
                : {};
            policyEntity = await tx.insightEntity.update({
              where: { id: policyEntity.id },
              data: {
                ...(policyEntity.relationshipStatus === "CONFIRMED" || !insuranceType
                  ? {}
                  : { name: `${insuranceType} – skírteini ${policyNumber}` }),
                metadata: {
                  ...oldMetadata,
                  insurerName: insurerName || null,
                  insuranceType: insuranceType || null,
                  insuredItem: insuredItem || null,
                  lastSeenAmount: amount,
                  lastSeenReceiptId: receiptId,
                },
              },
              include: {
                accountLinks: {
                  where: { role: "EXPENSE", status: "CONFIRMED" },
                  include: { account: true },
                },
              },
            });
          }
          await tx.documentEntityLink.upsert({
            where: { documentId_entityId_role: { documentId: createdDocument.id, entityId: policyEntity.id, role: "INSURANCE_POLICY" } },
            update: { confidence: document.classificationConfidence ?? null, source: "AI" },
            create: { receiptId, documentId: createdDocument.id, entityId: policyEntity.id, role: "INSURANCE_POLICY", confidence: document.classificationConfidence ?? null, source: "AI" },
          });

          const confirmedExpense = policyEntity.accountLinks.find((link) => link.account.companyId === receipt.companyId && link.account.isActive);
          if (!confirmedExpense || policyEntity.relationshipStatus !== "CONFIRMED") {
            insurancePoliciesNeedConfirmation += 1;
          } else if (amount !== null) {
            confirmedInsuranceEntries.push({ account: confirmedExpense.account.number, policyNumber, amount });
          }
        }

        if (insurancePoliciesNeedConfirmation > 0) {
          await tx.aiDetectedDocument.update({
            where: { id: createdDocument.id },
            data: {
              documentRole: "REVIEW",
              summary: `${document.summary}\n\nGLÖGGT: ${insurancePoliciesNeedConfirmation} af ${insurancePolicies.length} tryggingarskírteinum þurfa staðfest umhverfi og kostnaðarreikning. Staðfestu aðeins þau skírteini sem vantar; hvert skírteini varðveitir sína eigin tengingu.`,
            },
          });
        }

        const loanInfo =
          document.loanInfo &&
          typeof document.loanInfo === "object"
            ? document.loanInfo
            : null;

        const rawAiLoanNumber =
          typeof loanInfo?.loanNumber === "string"
            ? loanInfo.loanNumber.trim()
            : "";

        const rawLoanNumberSourceLabel =
          typeof loanInfo?.loanNumberSourceLabel === "string"
            ? loanInfo.loanNumberSourceLabel.trim()
            : "";

        const normalizedLoanNumberSourceLabel = rawLoanNumberSourceLabel
          .toLocaleLowerCase("is-IS")
          .replace(/[.:]/g, "")
          .replace(/\s+/g, " ")
          .trim();

        const hasExplicitLoanNumberLabel =
          normalizedLoanNumberSourceLabel === "lán" ||
          normalizedLoanNumberSourceLabel === "lánsnúmer" ||
          normalizedLoanNumberSourceLabel === "lánsnr" ||
          normalizedLoanNumberSourceLabel === "lán nr" ||
          normalizedLoanNumberSourceLabel === "lán númer" ||
          normalizedLoanNumberSourceLabel === "nr láns" ||
          normalizedLoanNumberSourceLabel === "númer láns";

        const lenderName =
          typeof loanInfo?.lenderName === "string"
            ? loanInfo.lenderName.trim()
            : "";

        const principalAmount =
          typeof loanInfo?.principalAmount === "number" &&
          Number.isFinite(loanInfo.principalAmount)
            ? loanInfo.principalAmount
            : null;

        // Sumir lánveitendur merkja aðalauðkenni láns á afborgunartilkynningu
        // aðeins sem „Númer“. Það er samþykkt eingöngu þegar AI hefur jafnframt
        // greint lánveitanda og jákvæða höfuðstóls-/afborgunarfjárhæð.
        // Almenn kröfu-, innheimtu- og tilvísunarnúmer fá því ekki þessa leið.
        const hasContextualGenericLoanNumberLabel =
          normalizedLoanNumberSourceLabel === "númer" &&
          lenderName.length > 0 &&
          principalAmount !== null &&
          principalAmount > 0;

        const aiLoanNumber =
          rawAiLoanNumber &&
          (hasExplicitLoanNumberLabel || hasContextualGenericLoanNumberLabel)
            ? rawAiLoanNumber
            : "";

        const collectionLetterNumber =
          typeof loanInfo?.collectionLetterNumber === "string"
            ? loanInfo.collectionLetterNumber.trim()
            : "";

        const collectionLetterNumberSourceLabel =
          typeof loanInfo?.collectionLetterNumberSourceLabel === "string"
            ? loanInfo.collectionLetterNumberSourceLabel.trim()
            : "";

        const normalizedCollectionLetterLabel = collectionLetterNumberSourceLabel
          .toLocaleLowerCase("is-IS")
          .replace(/[.:]/g, "")
          .replace(/\s+/g, " ")
          .trim();

        const hasExplicitCollectionLetterLabel =
          normalizedCollectionLetterLabel === "innheimtubréf númer" ||
          normalizedCollectionLetterLabel === "innheimtubréfsnúmer" ||
          normalizedCollectionLetterLabel === "innheimtubréf nr";

        const hasLoanPrincipalEntry =
          Array.isArray(document.bookingEntries) &&
          document.bookingEntries.some(
            (entry: { entryRole?: string }) =>
              entry.entryRole === "LOAN_PRINCIPAL"
          );

        const hasLoanPrincipalAmount =
          principalAmount !== null && principalAmount > 0;

        // AI getur réttilega sleppt bookingEntries þegar lánsnúmer eða
        // skuldareikningur er óstaðfestur. Við megum því ekki nota
        // LOAN_PRINCIPAL-línu sem eina vísbendingu um að þetta sé lán.
        // Sundurliðaður höfuðstóll í loanInfo nægir líka til að virkja
        // handvirka staðfestingarferlið fyrir lánsnúmer + skuldareikning.
        // Ekki treysta eingöngu á document.loanInfo eða bookingEntries hér.
        // AI getur skilað þeim tómum þegar það veit að lánatengingin er óstaðfest.
        // Global summary og document summary eru hins vegar varðveitt textagögn úr
        // sömu greiningu og gefa okkur öruggt merki um að kalla eigi eftir
        // handvirkri lánatengingu, án þess að giska á sjálft lánsnúmerið.
        const loanEvidenceText = [
          typeof result.summary === "string" ? result.summary : "",
          typeof document.summary === "string" ? document.summary : "",
        ]
          .join("\n")
          .toLocaleLowerCase("is-IS");

        const hasLoanPrincipalTextEvidence =
          loanEvidenceText.includes("höfuðstól") ||
          loanEvidenceText.includes("afborgun");

        const hasLoanContextTextEvidence =
          loanEvidenceText.includes("skuldabréf") ||
          loanEvidenceText.includes("lán");

        const hasLoanPrincipalEvidence =
          hasLoanPrincipalEntry ||
          hasLoanPrincipalAmount ||
          (hasLoanContextTextEvidence && hasLoanPrincipalTextEvidence);

        const matchingManualHints = manualLoanHints.filter(
          (hint) =>
            document.pageNumber !== null &&
            document.pageNumber !== undefined &&
            hint.pageNumber === document.pageNumber
        );

        const manualLoanHint =
          !aiLoanNumber && matchingManualHints.length === 1
            ? matchingManualHints[0]
            : !aiLoanNumber &&
                matchingManualHints.length === 0 &&
                manualLoanHints.length === 1 &&
                loanPrincipalDocumentCount === 1
              ? manualLoanHints[0]
              : null;

        // Festa birtir sérstakt lánsnúmer á sínum síðum (t.d. 0142-338379),
        // en Landsbankaskjalið getur aðeins sýnt síðari hlutann sem
        // „Innheimtubréf númer“ (t.d. 338379). Þetta er EKKI almenn regla um
        // innheimtubréfsnúmer. Við notum það aðeins sem alias til að finna
        // NÚ ÞEGAR staðfest Festa-lán, og aðeins ef nákvæmlega eitt lán passar.
        let knownFestaLoanNumber = "";
        const normalizedLenderName = lenderName.toLocaleLowerCase("is-IS");
        if (
          !aiLoanNumber &&
          normalizedLenderName.includes("festa") &&
          collectionLetterNumber &&
          hasExplicitCollectionLetterLabel
        ) {
          const festaLoanCandidates = await tx.insightEntity.findMany({
            where: {
              companyId: receipt.companyId,
              entityType: "LOAN",
              identifierType: "LOAN_NUMBER",
              status: "ACTIVE",
              relationshipStatus: "CONFIRMED",
              identifierValue: {
                endsWith: `-${collectionLetterNumber}`,
              },
              accountLinks: {
                some: {
                  role: "LIABILITY_PRINCIPAL",
                  status: "CONFIRMED",
                  account: {
                    companyId: receipt.companyId,
                    isActive: true,
                  },
                },
              },
            },
            select: { identifierValue: true },
          });

          if (festaLoanCandidates.length === 1) {
            knownFestaLoanNumber =
              festaLoanCandidates[0].identifierValue?.trim() ?? "";
          }
        }

        const loanNumber =
          aiLoanNumber || knownFestaLoanNumber || manualLoanHint?.loanNumber || "";
        const loanLinkSource = manualLoanHint && !knownFestaLoanNumber ? "USER" : "AI";

        let confirmedLoanPrincipalAccountNumber: string | null = null;

        if (loanNumber) {
          const resolvedLoan = await resolveCanonicalInsightEntity(tx, {
            companyId: receipt.companyId,
            entityType: "LOAN",
            name: lenderName
              ? `${lenderName} – lán ${loanNumber}`
              : `Lán ${loanNumber}`,
            identifierType: "LOAN_NUMBER",
            identifierValue: loanNumber,
            relationshipStatus: "UNCONFIRMED",
            metadata: {
              lenderName: lenderName || null,
              firstSeenReceiptId: receiptId,
              source: analysisSource,
            },
          });

          const loanEntity = await tx.insightEntity.findUniqueOrThrow({
            where: { id: resolvedLoan.entity.id },
            include: {
              accountLinks: {
                where: {
                  role: "LIABILITY_PRINCIPAL",
                  status: "CONFIRMED",
                },
                include: {
                  account: true,
                },
              },
            },
          });

          await tx.documentEntityLink.upsert({
            where: {
              documentId_entityId_role: {
                documentId: createdDocument.id,
                entityId: loanEntity.id,
                role: "LOAN",
              },
            },
            update: {
              confidence: manualLoanHint
                ? 1
                : document.classificationConfidence ?? null,
              source: loanLinkSource,
            },
            create: {
              receiptId,
              documentId: createdDocument.id,
              entityId: loanEntity.id,
              role: "LOAN",
              confidence: manualLoanHint
                ? 1
                : document.classificationConfidence ?? null,
              source: loanLinkSource,
            },
          });

          const confirmedLink = loanEntity.accountLinks.find(
            (link) =>
              link.account.companyId === receipt.companyId &&
              link.account.isActive
          );

          confirmedLoanPrincipalAccountNumber =
            confirmedLink?.account.number ?? null;
        }

        const loanMappingMissing =
          hasLoanPrincipalEvidence &&
          (!loanNumber || !confirmedLoanPrincipalAccountNumber);

        if (loanMappingMissing) {
          const mappingReason = !loanNumber
            ? "Lánshöfuðstóll fannst en lánsnúmer vantar eða er óvíst."
            : `Lán ${loanNumber} hefur ekki staðfesta tengingu við skuldareikning.`;

          await tx.aiDetectedDocument.update({
            where: { id: createdDocument.id },
            data: {
              documentRole: "REVIEW",
              summary:
                `${document.summary}\n\nGLÖGGT: ${mappingReason} ` +
                "Staðfestu skuldareikning lánsins áður en bókun er heimiluð.",
            },
          });

          continue;
        }

        // Ef öll skírteini eru staðfest og AI skilaði engum línum má byggja öruggar
        // debetlínur beint úr upphæðum núverandi greiðslukvittunar. Við giskum aldrei
        // á mótreikning; kredit kemur aðeins frá AI/staðfestu bókunarmynstri.
        if (
          insurancePolicies.length > 0 &&
          insurancePoliciesNeedConfirmation === 0 &&
          Array.isArray(document.bookingEntries) &&
          document.bookingEntries.length === 0 &&
          confirmedInsuranceEntries.length === insurancePolicies.length
        ) {
          await tx.aiDetectedDocumentEntry.createMany({
            data: confirmedInsuranceEntries.map((entry) => ({
              account: entry.account,
              text: `Trygging – skírteini ${entry.policyNumber}`,
              debit: entry.amount,
              credit: 0,
              documentId: createdDocument.id,
            })),
          });
        }

        if (
          document.documentRole === "BOOKABLE" &&
          Array.isArray(document.bookingEntries) &&
          document.bookingEntries.length > 0
        ) {
          const safeBookingEntries = document.bookingEntries
            .filter(
              (entry: {
                debit: number;
                credit: number;
              }) => entry.debit !== 0 || entry.credit !== 0
            )
            .map(
              (entry: {
                account: string;
                text: string;
                debit: number;
                credit: number;
                entryRole?: string;
              }) => ({
                account:
                  entry.entryRole === "LOAN_PRINCIPAL" &&
                  confirmedLoanPrincipalAccountNumber
                    ? confirmedLoanPrincipalAccountNumber
                    : entry.account,
                text: entry.text,
                debit: entry.debit,
                credit: entry.credit,
                documentId: createdDocument.id,
              })
            );

          if (safeBookingEntries.length > 0) {
            await tx.aiDetectedDocumentEntry.createMany({
              data: safeBookingEntries,
            });
          }
        }
      }

if (dateWarnings.length > 0) {
  const visibleDateWarnings = dateWarnings.slice(0, 3);
  const hiddenWarningCount = dateWarnings.length - visibleDateWarnings.length;
  const compactDateWarning = [
    ...visibleDateWarnings,
    hiddenWarningCount > 0
      ? `${hiddenWarningCount} aðrar dagsetningarviðvaranir.`
      : null,
  ]
    .filter((value): value is string => Boolean(value))
    .join(" ");

  await tx.receipt.update({
    where: {
      id: receiptId,
    },
    data: {
      status: "NEEDS_ATTENTION",
      ocrStatus: compactDateWarning,
    },
  });
}

    } else {
  await tx.receipt.update({
    where: {
      id: receiptId,
    },
    data: {
      status: "NEEDS_ATTENTION",
      ocrStatus: "Engin læsileg fylgiskjöl fundust",
    },
  });
}
  }, {
    // Fjölskjal/fjölskírteina fylgiskjöl geta krafist talsvert fleiri DB-aðgerða
    // en einföld kvittun. Prisma interactive transaction er sjálfgefið aðeins
    // 5 sekúndur; þá getur AI-kallið tekist en vistun niðurstöðunnar fallið á
    // transaction-timeout. Gefum úrvinnslunni raunhæft svigrúm.
    maxWait: 10_000,
    timeout: 60_000,
  });

  
  if (!options.skipRevalidate) {
    revalidatePath(`/fylgiskjol/${receiptId}`);
    revalidatePath("/fylgiskjol");
  }

  return { createdDocumentIds };
}

async function withReceiptAnalysisLease<T>(
  receiptId: number,
  callback: () => Promise<T>,
) {
  const now = new Date();
  const leaseUntil = new Date(now.getTime() + 5 * 60 * 1000);

  const claim = await prisma.receipt.updateMany({
    where: {
      id: receiptId,
      OR: [
        { analysisLeaseUntil: null },
        { analysisLeaseUntil: { lt: now } },
      ],
    },
    data: { analysisLeaseUntil: leaseUntil },
  });

  if (claim.count !== 1) {
    throw new Error(
      "Fylgiskjalið er þegar í greiningu. Bíddu þar til núverandi lestur lýkur.",
    );
  }

  try {
    return await callback();
  } finally {
    await prisma.receipt.updateMany({
      where: { id: receiptId, analysisLeaseUntil: leaseUntil },
      data: { analysisLeaseUntil: null },
    }).catch(() => undefined);
  }
}

export async function analyzeReceiptWithAI(receiptId: number) {
  const companyId = await requireActiveCompanyPrepareBookkeepingAccess();
  const receipt = await prisma.receipt.findFirst({
    where: { id: receiptId, companyId },
    select: { id: true },
  });

  if (!receipt) {
    throw new Error("Fylgiskjal fannst ekki.");
  }

  return withReceiptAnalysisLease(receiptId, () =>
    analyzeReceiptWithAIInternal(receiptId),
  );
}

/** Explicit one-source consent; normal Read never supplies it. */
export async function readReceiptWithExplicitAi(receiptId: number, formData: FormData) {
  if (formData.get("confirmAi") !== "on") throw new Error("Staðfestu sendingu til AI og mögulegan kostnað.");
  const companyId = await requireActiveCompanyPrepareBookkeepingAccess();
  const user = await getEffectiveUser();
  if (!user) throw new Error("Innskráning er nauðsynleg.");
  await prisma.receipt.findFirstOrThrow({ where: { id: receiptId, companyId } });
  return withReceiptAnalysisLease(receiptId, async () => {
    const consentId = await createReceiptAiConsent(receiptId, companyId, user.id, "READ");
    return analyzeReceiptWithAIInternal(receiptId, { consentId });
  });
}

/** OCR-01: uses the existing engine, but never enters its re-read path. */
export async function readUnreadReceipt(receiptId: number, expectedCompanyId: number): Promise<ReceiptReadResult> {
  const companyId = await requireActiveCompanyPrepareBookkeepingAccess();
  if (companyId !== expectedCompanyId) throw new Error("Virkt fyrirtæki hefur breyst. Endurhlaðið vinnulistanum.");
  if (!Number.isSafeInteger(receiptId) || receiptId <= 0) throw new Error("Ógilt fylgiskjal.");
  const receipt = await prisma.receipt.findFirst({ where: { id: receiptId, companyId }, select: { id: true } });
  if (!receipt) throw new Error("Fylgiskjal fannst ekki hjá virku fyrirtæki.");

  try {
    return await withReceiptAnalysisLease(receiptId, async () => {
      // Recheck AFTER claiming: another tab/automatic reader may have finished
      // between listing the queue and this request acquiring the lease.
      const unread = await prisma.receipt.findFirst({
        where: { ...unreadReceiptWhere(companyId), id: receiptId }, select: { id: true },
      });
      if (!unread) return { receiptId, status: "SKIPPED", message: "Sleppt — skjalið er þegar lesið eða komið í vinnslu." };
      try {
        const analysis = await analyzeReceiptWithAIInternal(receiptId);
        if ("blockedMode" in analysis) return { receiptId, status: "BLOCKED", message: `Staðbundinn lestur ófullnægjandi — ${analysis.blockedMessage} Opnaðu og yfirfarðu skjalið.` };
        const result = await prisma.receipt.findUniqueOrThrow({
          where: { id: receiptId },
          select: { status: true, aiDetectedDocuments: { select: { duplicateMarkedAt: true, needsAttentionAt: true } } },
        });
        const attention = result.status === "NEEDS_ATTENTION" || !result.aiDetectedDocuments.length || result.aiDetectedDocuments.some(doc => doc.duplicateMarkedAt || doc.needsAttentionAt);
        return { receiptId, status: attention ? "ATTENTION" : "READ", message: attention ? "Lesið — þarfnast athugunar, t.d. vegna tvítekningar eða ófullnægjandi gagna." : "Lesið — bíður yfirferðar." };
      } catch {
        // Do not overwrite any completed work if only the response failed.
        await prisma.receipt.updateMany({
          where: { ...unreadReceiptWhere(companyId), id: receiptId },
          data: { status: "NEEDS_ATTENTION", ocrStatus: "Hóplestur mistókst. Opnaðu skjalið og athugaðu stöðu áður en þú reynir aftur." },
        });
        return { receiptId, status: "FAILED", message: "Ekki tókst að ljúka lestri. Opnaðu skjalið og athugaðu stöðu áður en þú reynir aftur." };
      }
    });
  } catch (error) {
    if (error instanceof Error && error.message === "Fylgiskjalið er þegar í greiningu. Bíddu þar til núverandi lestur lýkur.") {
      return { receiptId, status: "BUSY", message: "Lestur þegar í gangi. Enginn annar lestur ræstur." };
    }
    throw error;
  } finally {
    revalidatePath("/fylgiskjol");
  }
}

async function reconcileReceiptAfterKnowledgeChange(input: {
  receiptId: number;
  reason: string;
  userId?: number | null;
  allowAiFallback?: boolean;
}) {
  const reconciliation = await reconcileReceiptFromKnownFacts({
    receiptId: input.receiptId,
    reason: input.reason,
    userId: input.userId ?? null,
  });

  if (reconciliation.status === "RECONCILED") {
    await runAutomaticInsightForDocuments(
      reconciliation.reconciledDocumentIds,
    );

    revalidatePath(`/fylgiskjol/${input.receiptId}`);
    revalidatePath("/fylgiskjol");

    return {
      createdDocumentIds: reconciliation.reconciledDocumentIds,
      reconciliationSource: "KNOWN_FACTS" as const,
    };
  }

  // Á meðan fleiri staðfestingar vantar (t.d. 8 af 9 tryggingarskírteinum)
  // má ekki keyra AI eftir hvert skref. Reconciliation-lagið segir aðeins til
  // um AI fallback þegar canonical þekking er fullnýtt en raunverulegt gat er enn.
  if (input.allowAiFallback === false || !reconciliation.aiFallbackRecommended) {
    revalidatePath(`/fylgiskjol/${input.receiptId}`);
    revalidatePath("/fylgiskjol");

    return {
      createdDocumentIds: reconciliation.documentIds,
      reconciliationSource: "PENDING_KNOWN_FACTS" as const,
    };
  }

  const analysisResult = await analyzeReceiptWithAI(input.receiptId);
  return {
    ...analysisResult,
    reconciliationSource: "AI_FALLBACK" as const,
  };
}

export async function analyzeReceiptWithAIForMaintenance(receiptId: number) {
  if (process.env.GLOGGT_ALLOW_MAINTENANCE_REANALYZE !== "1") {
    throw new Error(
      "Maintenance-endurlestur er óvirkur. Settu GLOGGT_ALLOW_MAINTENANCE_REANALYZE=1 aðeins fyrir þessa terminal-keyrslu."
    );
  }

  return withReceiptAnalysisLease(receiptId, () =>
    analyzeReceiptWithAIInternal(receiptId, {
      skipAccessCheck: true,
      skipRevalidate: true,
    }),
  );
}

export async function confirmMissingLoanDetails(
  documentId: number,
  loanNumber: string,
  accountNumber: string
) {
  const document = await prisma.aiDetectedDocument.findUnique({
    where: { id: documentId },
    include: {
      receipt: true,
    },
  });

  if (!document) throw new Error("Greint fylgiskjal fannst ekki.");

  await requireCompanyBookAccess(document.receipt.companyId);

  const user = await getEffectiveUser();
  if (!user) throw new Error("Innskráning er nauðsynleg.");

  if (document.approvedAt || document.voucherNumber != null) {
    throw new Error("Ekki er hægt að breyta lánatengingu eftir bókun.");
  }

  if (document.disposedAt || document.disposition) {
    throw new Error("Ekki er hægt að breyta lánatengingu á afgreiddu skjali.");
  }

  const cleanLoanNumber = loanNumber.trim();
  if (!cleanLoanNumber) {
    throw new Error("Skrá þarf lánsnúmer.");
  }

  const cleanAccountNumber = accountNumber.trim();
  if (!cleanAccountNumber) {
    throw new Error("Velja þarf skuldareikning.");
  }

  const account = await prisma.account.findFirst({
    where: {
      companyId: document.receipt.companyId,
      number: cleanAccountNumber,
      isActive: true,
      type: {
        in: ["SHORT_TERM_LIABILITY", "LONG_TERM_LIABILITY"],
      },
    },
  });

  if (!account) {
    throw new Error(
      "Velja þarf virkan skuldareikning (skammtíma- eða langtímaskuld) hjá fyrirtækinu."
    );
  }

  const lenderName =
    document.merchantName?.trim() ||
    document.receipt.merchantName?.trim() ||
    "Ótilgreindur lánveitandi";

  const confirmedAt = new Date();

  await prisma.$transaction(async (tx) => {
    await lockDocumentIdentityCompany(tx, document.receipt.companyId);

    const resolvedLoan = await resolveCanonicalInsightEntity(tx, {
      companyId: document.receipt.companyId,
      entityType: "LOAN",
      name: `${lenderName} – lán ${cleanLoanNumber}`,
      identifierType: "LOAN_NUMBER",
      identifierValue: cleanLoanNumber,
      relationshipStatus: "CONFIRMED",
      metadata: {
        lenderName,
        firstSeenReceiptId: document.receiptId,
        source: "USER",
      },
    });
    const loanEntity = resolvedLoan.entity;

    await tx.documentEntityLink.upsert({
      where: {
        documentId_entityId_role: {
          documentId: document.id,
          entityId: loanEntity.id,
          role: "LOAN",
        },
      },
      update: {
        confidence: 1,
        source: "USER",
      },
      create: {
        receiptId: document.receiptId,
        documentId: document.id,
        entityId: loanEntity.id,
        role: "LOAN",
        confidence: 1,
        source: "USER",
      },
    });

    const existingLinks = await tx.insightEntityAccountLink.findMany({
      where: {
        entityId: loanEntity.id,
        role: "LIABILITY_PRINCIPAL",
      },
      include: { account: true },
    });

    const previousConfirmed = existingLinks.find(
      (link) => link.status === "CONFIRMED"
    );

    await tx.insightEntityAccountLink.updateMany({
      where: {
        entityId: loanEntity.id,
        role: "LIABILITY_PRINCIPAL",
        status: "CONFIRMED",
      },
      data: { status: "REJECTED" },
    });

    await tx.insightEntityAccountLink.upsert({
      where: {
        entityId_accountId_role: {
          entityId: loanEntity.id,
          accountId: account.id,
          role: "LIABILITY_PRINCIPAL",
        },
      },
      update: {
        status: "CONFIRMED",
        source: "USER",
        confidence: 1,
        confirmedAt,
        confirmedBy: user.id,
        note: "Lánsnúmer og skuldareikningur staðfest af notanda.",
      },
      create: {
        entityId: loanEntity.id,
        accountId: account.id,
        role: "LIABILITY_PRINCIPAL",
        status: "CONFIRMED",
        source: "USER",
        confidence: 1,
        confirmedAt,
        confirmedBy: user.id,
        note: "Lánsnúmer og skuldareikningur staðfest af notanda.",
      },
    });

    await tx.insightEntity.update({
      where: { id: loanEntity.id },
      data: {
        relationshipStatus: "CONFIRMED",
      },
    });

    await tx.auditEvent.create({
      data: {
        companyId: document.receipt.companyId,
        userId: user.id,
        entityType: "InsightEntity",
        entityId: loanEntity.id,
        action: "CONFIRM_LOAN_DETAILS",
        parentEntityType: "AiDetectedDocument",
        parentEntityId: document.id,
        source: "USER",
        description: `Lán ${cleanLoanNumber} og skuldareikningur ${account.number} staðfest af notanda.`,
        beforeData: previousConfirmed
          ? {
              accountId: previousConfirmed.accountId,
              accountNumber: previousConfirmed.account.number,
              role: previousConfirmed.role,
              status: previousConfirmed.status,
            }
          : undefined,
        afterData: {
          loanNumber: cleanLoanNumber,
          accountId: account.id,
          accountNumber: account.number,
          role: "LIABILITY_PRINCIPAL",
          status: "CONFIRMED",
          confirmedAt: confirmedAt.toISOString(),
          confirmedBy: user.id,
        },
        metadata: {
          receiptId: document.receiptId,
          detectedDocumentId: document.id,
          lenderName,
        },
      },
    });
  });

  // Gögn fyrst: staðfest lánsnúmer + skuldareikningur fara fyrst í sameiginlegt
  // reconciliation-lag. AI er aðeins fallback ef canonical gögn duga ekki.
  const analysisResult = await reconcileReceiptAfterKnowledgeChange({
    receiptId: document.receiptId,
    reason: "CONFIRM_LOAN_DETAILS",
    userId: user.id,
  });

  revalidatePath(`/fylgiskjol/${document.receiptId}`);
  revalidatePath("/fylgiskjol");

  return analysisResult;
}


export async function rejectIncorrectLoanEntityLink(
  documentId: number,
  entityId: number
) {
  const document = await prisma.aiDetectedDocument.findUnique({
    where: { id: documentId },
    include: {
      receipt: true,
      entityLinks: {
        where: { entityId, role: "LOAN" },
        include: { entity: true },
      },
    },
  });

  if (!document) throw new Error("Greint fylgiskjal fannst ekki.");

  await requireCompanyBookAccess(document.receipt.companyId);

  const user = await getEffectiveUser();
  if (!user) throw new Error("Innskráning er nauðsynleg.");

  if (document.approvedAt || document.voucherNumber != null) {
    throw new Error("Ekki er hægt að aftengja lán eftir bókun.");
  }

  if (document.disposedAt || document.disposition) {
    throw new Error("Ekki er hægt að aftengja lán á afgreiddu skjali.");
  }

  const entityLink = document.entityLinks[0];
  if (!entityLink || entityLink.entity.entityType !== "LOAN") {
    throw new Error("Lánatenging fannst ekki á þessu fylgiskjali.");
  }

  if (entityLink.entity.companyId !== document.receipt.companyId) {
    throw new Error("Lánið tilheyrir ekki sama fyrirtæki og fylgiskjalið.");
  }

  await prisma.$transaction(async (tx) => {
    await lockDocumentIdentityCompany(tx, document.receipt.companyId);

    await tx.auditEvent.create({
      data: {
        companyId: document.receipt.companyId,
        userId: user.id,
        entityType: "InsightEntity",
        entityId,
        action: "REJECT_DOCUMENT_LOAN_LINK",
        parentEntityType: "AiDetectedDocument",
        parentEntityId: document.id,
        source: "USER",
        description: `Röng lánatenging ${entityLink.entity.identifierValue ?? entityLink.entity.name} aftengd af notanda.`,
        beforeData: {
          receiptId: document.receiptId,
          detectedDocumentId: document.id,
          insightEntityId: entityId,
          identifierType: entityLink.entity.identifierType,
          identifierValue: entityLink.entity.identifierValue,
          linkSource: entityLink.source,
        },
        afterData: {
          linkedToDocument: false,
        },
        metadata: {
          reason: "INCORRECT_LOAN_IDENTIFIER",
        },
      },
    });

    await tx.documentEntityLink.delete({
      where: {
        documentId_entityId_role: {
          documentId: document.id,
          entityId,
          role: "LOAN",
        },
      },
    });
  });

  // Röng sterk tenging var fjarlægð. Reconciliation reynir fyrst að nota önnur
  // staðfest gögn; ef þau duga ekki er AI leyft sem fail-closed fallback.
  const analysisResult = await reconcileReceiptAfterKnowledgeChange({
    receiptId: document.receiptId,
    reason: "REJECT_DOCUMENT_LOAN_LINK",
    userId: user.id,
  });

  revalidatePath(`/fylgiskjol/${document.receiptId}`);
  revalidatePath("/fylgiskjol");

  return analysisResult;
}

export async function confirmInsurancePolicyProfile(documentId: number, entityId: number, environment: string, accountNumber: string) {
  if (!["BUSINESS", "HOME", "OTHER"].includes(environment)) throw new Error("Velja þarf gilt umhverfi tryggingarinnar.");
  const document = await prisma.aiDetectedDocument.findUnique({
    where: { id: documentId },
    include: { receipt: true, entityLinks: { where: { entityId, role: "INSURANCE_POLICY" }, include: { entity: true } } },
  });
  if (!document) throw new Error("Greint fylgiskjal fannst ekki.");
  await requireCompanyBookAccess(document.receipt.companyId);
  const user = await getEffectiveUser();
  if (!user) throw new Error("Innskráning er nauðsynleg.");
  if (document.approvedAt || document.voucherNumber != null || document.disposedAt) throw new Error("Ekki er hægt að breyta tryggingarsniði á endanlega afgreiddu skjali.");
  const entityLink = document.entityLinks[0];
  if (!entityLink || entityLink.entity.entityType !== "INSURANCE_POLICY") throw new Error("Tryggingarskírteini fannst ekki á fylgiskjalinu.");
  const account = await prisma.account.findFirst({ where: { companyId: document.receipt.companyId, number: accountNumber.trim(), isActive: true, entryRole: "EXPENSE" } });
  if (!account) throw new Error("Velja þarf virkan kostnaðarreikning.");
  const confirmedAt = new Date();
  await prisma.$transaction(async (tx) => {
    await tx.insightEntityAccountLink.updateMany({ where: { entityId, role: "EXPENSE", status: "CONFIRMED" }, data: { status: "REJECTED" } });
    await tx.insightEntityAccountLink.upsert({
      where: { entityId_accountId_role: { entityId, accountId: account.id, role: "EXPENSE" } },
      update: { status: "CONFIRMED", source: "USER", confidence: 1, confirmedAt, confirmedBy: user.id, note: "Kostnaðarreikningur tryggingarskírteinis staðfestur af notanda." },
      create: { entityId, accountId: account.id, role: "EXPENSE", status: "CONFIRMED", source: "USER", confidence: 1, confirmedAt, confirmedBy: user.id, note: "Kostnaðarreikningur tryggingarskírteinis staðfestur af notanda." },
    });
    await tx.insightEntity.update({ where: { id: entityId }, data: { relationshipStatus: "CONFIRMED", relationshipType: environment, relationshipConfirmedAt: confirmedAt, relationshipConfirmedBy: user.id } });
    await tx.documentEntityLink.update({ where: { documentId_entityId_role: { documentId, entityId, role: "INSURANCE_POLICY" } }, data: { source: "USER", confidence: 1, confirmedAt, confirmedBy: user.id } });
    await tx.auditEvent.create({ data: {
      companyId: document.receipt.companyId, userId: user.id, entityType: "InsightEntity", entityId, action: "CONFIRM_INSURANCE_POLICY_PROFILE",
      parentEntityType: "AiDetectedDocument", parentEntityId: document.id, source: "USER",
      description: `Tryggingarskírteini ${entityLink.entity.identifierValue ?? entityId} staðfest sem ${environment} á ${account.number}.`,
      afterData: { environment, accountNumber: account.number, accountId: account.id }, metadata: { receiptId: document.receiptId, detectedDocumentId: document.id },
    } });
  });
  // Eftir hverja staðfestingu reynir sameiginlega reconciliation-lagið að klára
  // án AI. Ef fleiri skírteini vantar bíður það hljóðlega; AI er ekki keyrt eftir
  // hvert skref í fjölskírteinaskjali.
  return reconcileReceiptAfterKnowledgeChange({
    receiptId: document.receiptId,
    reason: "CONFIRM_INSURANCE_POLICY_PROFILE",
    userId: user.id,
    allowAiFallback: false,
  });
}

export async function createAndConfirmInsurancePolicyProfile(
  documentId: number,
  entityId: number,
  environment: string,
  accountNumber: string,
  accountName: string
) {
  if (!["BUSINESS", "HOME", "OTHER"].includes(environment)) {
    throw new Error("Velja þarf gilt umhverfi tryggingarinnar.");
  }

  const document = await prisma.aiDetectedDocument.findUnique({
    where: { id: documentId },
    include: {
      receipt: true,
      entityLinks: {
        where: { entityId, role: "INSURANCE_POLICY" },
        include: { entity: true },
      },
    },
  });
  if (!document) throw new Error("Greint fylgiskjal fannst ekki.");

  await requireCompanyBookAccess(document.receipt.companyId);
  const user = await getEffectiveUser();
  if (!user) throw new Error("Innskráning er nauðsynleg.");
  if (document.approvedAt || document.voucherNumber != null || document.disposedAt) {
    throw new Error("Ekki er hægt að breyta tryggingarsniði á endanlega afgreiddu skjali.");
  }

  const entityLink = document.entityLinks[0];
  if (!entityLink || entityLink.entity.entityType !== "INSURANCE_POLICY") {
    throw new Error("Tryggingarskírteini fannst ekki á fylgiskjalinu.");
  }

  const number = accountNumber.trim();
  const name = accountName.trim();
  if (!/^\d{3,6}$/.test(number)) {
    throw new Error("Reikningsnúmer þarf að vera 3–6 tölustafir.");
  }
  if (name.length < 2 || name.length > 120) {
    throw new Error("Skráðu gilt heiti reikningslykils.");
  }

  const existing = await prisma.account.findUnique({
    where: { companyId_number: { companyId: document.receipt.companyId, number } },
  });
  if (existing) throw new Error(`Reikningslykill ${number} er þegar til.`);

  const confirmedAt = new Date();
  await prisma.$transaction(async (tx) => {
    const account = await tx.account.create({
      data: {
        companyId: document.receipt.companyId,
        number,
        name,
        type: "OTHER_EXPENSE",
        entryRole: "EXPENSE",
        isActive: true,
        vatTreatment: "NONE",
        vatCode: "NO_VAT",
        vatDeductiblePercent: 0,
        vatRequiresConfirmation: false,
      },
    });

    await tx.auditEvent.create({
      data: {
        companyId: document.receipt.companyId,
        userId: user.id,
        entityType: "ACCOUNT",
        entityId: account.id,
        action: "CREATE_ACCOUNT_FROM_INSURANCE_POLICY",
        parentEntityType: "AI_DETECTED_DOCUMENT",
        parentEntityId: document.id,
        source: "USER",
        description: `Reikningslykill ${number} – ${name} stofnaður við staðfestingu tryggingarskírteinis.`,
        afterData: { number, name, type: "OTHER_EXPENSE", entryRole: "EXPENSE" },
      },
    });

    await tx.insightEntityAccountLink.updateMany({
      where: { entityId, role: "EXPENSE", status: "CONFIRMED" },
      data: { status: "REJECTED" },
    });
    await tx.insightEntityAccountLink.upsert({
      where: { entityId_accountId_role: { entityId, accountId: account.id, role: "EXPENSE" } },
      update: {
        status: "CONFIRMED", source: "USER", confidence: 1,
        confirmedAt, confirmedBy: user.id,
        note: "Kostnaðarreikningur tryggingarskírteinis staðfestur af notanda.",
      },
      create: {
        entityId, accountId: account.id, role: "EXPENSE",
        status: "CONFIRMED", source: "USER", confidence: 1,
        confirmedAt, confirmedBy: user.id,
        note: "Kostnaðarreikningur tryggingarskírteinis staðfestur af notanda.",
      },
    });
    await tx.insightEntity.update({
      where: { id: entityId },
      data: {
        relationshipStatus: "CONFIRMED",
        relationshipType: environment,
        relationshipConfirmedAt: confirmedAt,
        relationshipConfirmedBy: user.id,
      },
    });
    await tx.documentEntityLink.update({
      where: { documentId_entityId_role: { documentId, entityId, role: "INSURANCE_POLICY" } },
      data: { source: "USER", confidence: 1, confirmedAt, confirmedBy: user.id },
    });
    await tx.auditEvent.create({
      data: {
        companyId: document.receipt.companyId,
        userId: user.id,
        entityType: "InsightEntity",
        entityId,
        action: "CONFIRM_INSURANCE_POLICY_PROFILE",
        parentEntityType: "AiDetectedDocument",
        parentEntityId: document.id,
        source: "USER",
        description: `Tryggingarskírteini ${entityLink.entity.identifierValue ?? entityId} staðfest sem ${environment} á ${number}.`,
        afterData: { environment, accountNumber: number, accountId: account.id },
        metadata: { receiptId: document.receiptId, detectedDocumentId: document.id },
      },
    });
  });

  const analysisResult = await reconcileReceiptAfterKnowledgeChange({
    receiptId: document.receiptId,
    reason: "CREATE_AND_CONFIRM_INSURANCE_POLICY_PROFILE",
    userId: user.id,
  });
  revalidatePath(`/fyrirtaeki/${document.receipt.companyId}/reikningslyklar`);
  return analysisResult;
}

export async function confirmInsightEntityAccountLink(
  documentId: number,
  entityId: number,
  accountNumber: string
) {
  const document = await prisma.aiDetectedDocument.findUnique({
    where: { id: documentId },
    include: {
      receipt: true,
      entityLinks: {
        where: { entityId, role: "LOAN" },
        include: { entity: true },
      },
    },
  });

  if (!document) throw new Error("Greint fylgiskjal fannst ekki.");

  await requireCompanyBookAccess(document.receipt.companyId);

  const user = await getEffectiveUser();
  if (!user) throw new Error("Innskráning er nauðsynleg.");

  if (document.approvedAt || document.voucherNumber != null) {
    throw new Error("Ekki er hægt að breyta lánatengingu eftir bókun.");
  }

  if (document.disposedAt || document.disposition) {
    throw new Error("Ekki er hægt að breyta lánatengingu á afgreiddu skjali.");
  }

  const entityLink = document.entityLinks[0];
  if (!entityLink || entityLink.entity.entityType !== "LOAN") {
    throw new Error("Lánatenging fannst ekki á þessu fylgiskjali.");
  }

  if (entityLink.entity.companyId !== document.receipt.companyId) {
    throw new Error("Lánið tilheyrir ekki sama fyrirtæki og fylgiskjalið.");
  }

  const cleanAccountNumber = accountNumber.trim();
  if (!cleanAccountNumber) throw new Error("Velja þarf skuldareikning.");

  const account = await prisma.account.findFirst({
    where: {
      companyId: document.receipt.companyId,
      number: cleanAccountNumber,
      isActive: true,
      type: {
        in: ["SHORT_TERM_LIABILITY", "LONG_TERM_LIABILITY"],
      },
    },
  });

  if (!account) {
    throw new Error("Velja þarf virkan skuldareikning (skammtíma- eða langtímaskuld) hjá fyrirtækinu.");
  }

  const confirmedAt = new Date();

  await prisma.$transaction(async (tx) => {
    const existingLinks = await tx.insightEntityAccountLink.findMany({
      where: { entityId, role: "LIABILITY_PRINCIPAL" },
      include: { account: true },
    });

    const previousConfirmed = existingLinks.find(
      (link) => link.status === "CONFIRMED"
    );

    await tx.insightEntityAccountLink.updateMany({
      where: {
        entityId,
        role: "LIABILITY_PRINCIPAL",
        status: "CONFIRMED",
      },
      data: { status: "REJECTED" },
    });

    await tx.insightEntityAccountLink.upsert({
      where: {
        entityId_accountId_role: {
          entityId,
          accountId: account.id,
          role: "LIABILITY_PRINCIPAL",
        },
      },
      update: {
        status: "CONFIRMED",
        source: "USER",
        confidence: 1,
        confirmedAt,
        confirmedBy: user.id,
        note: "Skuldareikningur staðfestur af notanda.",
      },
      create: {
        entityId,
        accountId: account.id,
        role: "LIABILITY_PRINCIPAL",
        status: "CONFIRMED",
        source: "USER",
        confidence: 1,
        confirmedAt,
        confirmedBy: user.id,
        note: "Skuldareikningur staðfestur af notanda.",
      },
    });

    await tx.insightEntity.update({
      where: { id: entityId },
      data: {
        relationshipStatus: "CONFIRMED",
      },
    });

    await tx.auditEvent.create({
      data: {
        companyId: document.receipt.companyId,
        userId: user.id,
        entityType: "InsightEntity",
        entityId,
        action: "CONFIRM_ACCOUNT_LINK",
        parentEntityType: "AiDetectedDocument",
        parentEntityId: document.id,
        source: "USER",
        description: `Skuldareikningur ${account.number} staðfestur fyrir ${entityLink.entity.name}.`,
        beforeData: previousConfirmed
          ? {
              accountId: previousConfirmed.accountId,
              accountNumber: previousConfirmed.account.number,
              role: previousConfirmed.role,
              status: previousConfirmed.status,
            }
          : undefined,
        afterData: {
          accountId: account.id,
          accountNumber: account.number,
          role: "LIABILITY_PRINCIPAL",
          status: "CONFIRMED",
          confirmedAt: confirmedAt.toISOString(),
          confirmedBy: user.id,
        },
        metadata: {
          receiptId: document.receiptId,
          detectedDocumentId: document.id,
          insightEntityId: entityId,
          identifierType: entityLink.entity.identifierType,
          identifierValue: entityLink.entity.identifierValue,
        },
      },
    });
  });

  await reconcileReceiptAfterKnowledgeChange({
    receiptId: document.receiptId,
    reason: "CONFIRM_ACCOUNT_LINK",
    userId: user.id,
    allowAiFallback: false,
  });

  revalidatePath(`/fylgiskjol/${document.receiptId}`);
  revalidatePath("/fylgiskjol");
}

async function materializeReviewedPaymentSchedule(
  tx: Prisma.TransactionClient,
  params: {
    companyId: number;
    receiptId: number;
    document: {
      id: number;
      merchantName?: string | null;
      date?: Date | null;
      totalAmount?: number | null;
      summary?: string | null;
      paymentSchedule?: unknown;
      receiptNumber?: string | null;
      extractionMetadata?: unknown;
      bookingEntries?: Array<{ account: string; debit: number; credit: number; text?: string | null }>;
    };
  }
) {
  const { companyId, receiptId, document } = params;
  const raw = document.paymentSchedule;
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return;

  const schedule = raw as {
    scheduleType?: unknown;
    totalAmount?: unknown;
    currency?: unknown;
    confidence?: unknown;
    installments?: unknown;
  };

  if (!Array.isArray(schedule.installments) || schedule.installments.length === 0) return;

  const installments = schedule.installments
    .map((item: any, index: number) => {
      const dueDate = typeof item?.dueDate === "string" ? new Date(item.dueDate) : null;
      const amount = typeof item?.amount === "number" ? item.amount : Number(item?.amount);
      if (!dueDate || Number.isNaN(dueDate.getTime()) || !Number.isFinite(amount) || amount <= 0) return null;
      const sequence = Number.isInteger(item?.sequence) && item.sequence > 0 ? item.sequence : index + 1;
      return {
        sequence,
        dueDate,
        amount,
        externalReference:
          typeof item?.externalReference === "string" && item.externalReference.trim()
            ? item.externalReference.trim()
            : null,
      };
    })
    .filter(Boolean) as Array<{sequence:number; dueDate:Date; amount:number; externalReference:string|null}>;

  if (installments.length === 0) return;

  const scheduleTotal =
    typeof schedule.totalAmount === "number" && Number.isFinite(schedule.totalAmount)
      ? schedule.totalAmount
      : document.totalAmount ?? installments.reduce((sum, item) => sum + item.amount, 0);
  const currency =
    typeof schedule.currency === "string" && schedule.currency.trim()
      ? schedule.currency.trim().toUpperCase()
      : "ISK";
  const scheduleType =
    typeof schedule.scheduleType === "string" && schedule.scheduleType.trim()
      ? schedule.scheduleType.trim()
      : "OTHER";

  const liabilityAccount = await findReviewedLiabilityAccount(
    tx, companyId, document.bookingEntries,
  );

  // Same event id is retained across content revisions. Invalidation moves the
  // source link to STALE_PRIMARY; re-review refreshes and reactivates it only
  // while no confirmed downstream payment/reconciliation owns the event.
  const existingLink = await tx.documentFinancialEvent.findFirst({
    where: {
      documentId: document.id,
      role: { in: ["PRIMARY", "STALE_PRIMARY"] },
    },
    include: { event: true },
    orderBy: { id: "asc" },
  });

  const eventData = {
    companyId,
    eventType:
      scheduleType === "ANNUAL_ASSESSMENT"
        ? "ANNUAL_ASSESSMENT"
        : "CHARGE",
    status: "OPEN",
    title: document.merchantName
      ? `${document.merchantName} – greiðsluáætlun`
      : "Álagning / greiðsluáætlun",
    eventDate: document.date ?? null,
    periodStart: null,
    periodEnd: null,
    amount: scheduleTotal,
    currency,
    externalReference: ruleRecord(document.extractionMetadata).deterministicTemplateId === financialTemplate ? document.receiptNumber ?? null : null,
    liabilityAccountId: liabilityAccount?.id ?? null,
    metadata: {
      source: "REVIEWED_DOCUMENT",
      sourceDocumentId: document.id,
      scheduleType,
      confidence:
        typeof schedule.confidence === "number" ? schedule.confidence : null,
      summary: document.summary ?? null,
    },
  };

  let event: { id: number };
  if (existingLink) {
    await assertReviewedFinancialEventRefreshAllowed(tx, companyId, existingLink.eventId);
    await tx.financialEventEntity.deleteMany({
      where: { eventId: existingLink.eventId, role: "COUNTERPARTY" },
    });
    event = await tx.financialEvent.update({
      where: { id: existingLink.eventId },
      data: eventData,
      select: { id: true },
    });
    if (existingLink.role !== "PRIMARY" || existingLink.source !== "REVIEWED_DOCUMENT") {
      await tx.documentFinancialEvent.update({
        where: { id: existingLink.id },
        data: { role: "PRIMARY", source: "REVIEWED_DOCUMENT" },
      });
    }
  } else {
    event = await tx.financialEvent.create({
      data: eventData,
      select: { id: true },
    });
    await tx.documentFinancialEvent.create({
      data: {
        receiptId,
        documentId: document.id,
        eventId: event.id,
        role: "PRIMARY",
        confidence:
          typeof schedule.confidence === "number" ? schedule.confidence : null,
        source: "REVIEWED_DOCUMENT",
      },
    });
  }

  // Endurlesning/yfirferð má ekki tvöfalda gjalddaga. Confirmed allocations
  // are protected by assertReviewedFinancialEventRefreshAllowed above.
  await tx.financialEventScheduleItem.deleteMany({ where: { eventId: event.id } });
  await tx.financialEventScheduleItem.createMany({
    data: installments.map((item) => ({
      eventId: event.id,
      sequence: item.sequence,
      dueDate: item.dueDate,
      amount: item.amount,
      currency,
      externalReference: item.externalReference,
      metadata: { sourceDocumentId: document.id },
    })),
  });
}

function inventoryUnitFromDocumentLine(unit: string | null) {
  const raw = String(unit ?? "").trim();
  const normalized = raw
    .toLowerCase()
    .replace(/\s+/g, "")
    .replace(/\./g, "");

  if (!normalized || ["stk", "stykki", "pcs", "pc", "ea", "piece", "pieces"].includes(normalized)) {
    return { baseUnit: "PCS", customUnit: null as string | null };
  }
  if (["kg", "kilo", "kíló"].includes(normalized)) {
    return { baseUnit: "KG", customUnit: null as string | null };
  }
  if (["l", "ltr", "liter", "litre", "lítri", "litrar"].includes(normalized)) {
    return { baseUnit: "L", customUnit: null as string | null };
  }
  if (["m", "meter", "metri", "metrar"].includes(normalized)) {
    return { baseUnit: "M", customUnit: null as string | null };
  }
  if (["m2", "m²"].includes(normalized)) {
    return { baseUnit: "M2", customUnit: null as string | null };
  }
  if (["m3", "m³"].includes(normalized)) {
    return { baseUnit: "M3", customUnit: null as string | null };
  }
  if (["km", "kílómetri", "kilometer", "kilometre"].includes(normalized)) {
    return { baseUnit: "KM", customUnit: null as string | null };
  }
  if (["klst", "hour", "hours", "hr", "hrs"].includes(normalized)) {
    return { baseUnit: "HOUR", customUnit: null as string | null };
  }
  if (["mín", "min", "minute", "minutes"].includes(normalized)) {
    return { baseUnit: "MINUTE", customUnit: null as string | null };
  }

  return {
    baseUnit: "CUSTOM",
    customUnit: raw.slice(0, 40) || "eining",
  };
}

export async function receiveDocumentInventoryLine(formData: FormData) {
  const companyId = await requireActiveCompanyWriteAccess();
  await requireInventoryModuleEnabled(companyId);
  const user = await getEffectiveUser();

  const lineId = Number(formData.get("lineId"));
  const itemSelection = String(formData.get("itemId") ?? "").trim();
  const createNewItem = itemSelection === "__CREATE__";
  const itemId = createNewItem ? null : Number(itemSelection);
  const locationId = Number(formData.get("locationId"));
  const quantity = Number(String(formData.get("quantity") ?? "").replace(",", "."));
  const unitCostRaw = String(formData.get("unitCost") ?? "").trim().replace(",", ".");
  const unitCost = unitCostRaw ? Number(unitCostRaw) : null;

  if (
    !Number.isInteger(lineId) ||
    (!createNewItem && !Number.isInteger(itemId)) ||
    !Number.isInteger(locationId)
  ) {
    throw new Error("Ógild vörumóttaka.");
  }
  if (!Number.isFinite(quantity) || quantity <= 0) {
    throw new Error("Magn þarf að vera stærra en 0.");
  }
  if (unitCost !== null && (!Number.isFinite(unitCost) || unitCost < 0)) {
    throw new Error("Ógilt innkaupsverð.");
  }

  const [line, selectedItem, location, userSettings] = await Promise.all([
    prisma.documentInventoryLine.findFirst({
      where: { id: lineId, companyId },
      include: {
        movement: { select: { id: true } },
        document: {
          select: {
            id: true,
            receiptId: true,
            date: true,
            documentType: true,
            documentRole: true,
            disposition: true,
            duplicateMarkedAt: true,
            merchantName: true,
            receiptNumber: true,
          },
        },
      },
    }),
    createNewItem
      ? Promise.resolve(null)
      : prisma.inventoryItem.findFirst({
          where: { id: itemId ?? -1, companyId, isActive: true },
        }),
    prisma.inventoryLocation.findFirst({
      where: { id: locationId, companyId, isActive: true },
    }),
    user?.id
      ? prisma.userSettings.findUnique({
          where: { userId: user.id },
          select: { interfaceLanguage: true },
        })
      : Promise.resolve(null),
  ]);

  if (!line) throw new Error("Vörulína fannst ekki.");
  if (!createNewItem && !selectedItem) throw new Error("Valin vara fannst ekki.");
  if (selectedItem && !selectedItem.isStockTracked) {
    throw new Error("Valin vara er ekki lagerhaldin.");
  }
  if (!location) throw new Error("Valinn lagerstaður fannst ekki.");
  if (line.status === "RECEIVED" || line.movement) {
    throw new Error("Þessi vörulína hefur þegar verið móttekin í birgðir.");
  }
  if (line.document.duplicateMarkedAt) {
    throw new Error("Skjalið er merkt sem tvírit. Birgðir verða ekki hækkaðar aftur.");
  }
  if (line.document.disposition) {
    throw new Error("Afgreitt skjal getur ekki stofnað nýja vörumóttöku.");
  }
  if (line.document.documentType !== "ACCOUNTING_DOCUMENT") {
    throw new Error("Vörumóttaka úr fylgiskjali er aðeins virk fyrir venjulegt innkaupaskjal.");
  }

  const receivedAt = line.document.date ?? new Date();
  const effectiveUnitCost =
    unitCost ?? (line.unitPrice !== null && line.unitPrice >= 0 ? line.unitPrice : null);
  const sourceLanguage = userSettings?.interfaceLanguage?.trim() || "is";
  const inventoryT = receiptInventoryText(sourceLanguage);

  await prisma.$transaction(async (tx) => {
    let item = selectedItem;
    let itemCreatedFromDocument = false;

    if (createNewItem) {
      const exactAlternatives: Array<
        | { name: { equals: string; mode: "insensitive" } }
        | { barcode: string }
        | { sku: { equals: string; mode: "insensitive" } }
      > = [{ name: { equals: line.description, mode: "insensitive" } }];
      if (line.barcode) exactAlternatives.unshift({ barcode: line.barcode });
      if (line.supplierItemCode) {
        exactAlternatives.push({
          sku: { equals: line.supplierItemCode, mode: "insensitive" },
        });
      }

      item = await tx.inventoryItem.findFirst({
        where: {
          companyId,
          isActive: true,
          OR: exactAlternatives,
        },
      });

      if (item && !item.isStockTracked) {
        throw new Error(inventoryT.existingNotStockTracked);
      }

      if (!item) {
        const { baseUnit, customUnit } = inventoryUnitFromDocumentLine(line.unit);
        const generatedSku = `AUTO-${companyId}-${line.id}`.slice(0, 80);
        const itemName = line.description.trim().slice(0, 180) || generatedSku;

        item = await tx.inventoryItem.create({
          data: {
            companyId,
            sku: generatedSku,
            barcode: line.barcode?.trim().slice(0, 120) || null,
            name: itemName,
            sourceLanguage,
            baseUnit,
            customUnit,
            isStockTracked: true,
            purchaseUnitCost: effectiveUnitCost,
            createdById: user?.id ?? null,
          },
        });
        itemCreatedFromDocument = true;
      }
    }

    if (!item) throw new Error("Valin vara fannst ekki.");

    // Þegar notandi staðfestir móttöku úr fylgiskjali verður einingarverðið
    // síðasta staðfesta innkaupsverð vörunnar. Þetta styður rekstrarsýn á
    // lagerverðmæti og verðþróun án þess að rugla því saman við formlegt
    // bókhaldslegt birgðamat (FIFO/meðalverð o.s.frv.).
    if (effectiveUnitCost !== null && item.purchaseUnitCost !== effectiveUnitCost) {
      item = await tx.inventoryItem.update({
        where: { id: item.id },
        data: { purchaseUnitCost: effectiveUnitCost },
      });
    }

    const movementUnit =
      item.baseUnit === "CUSTOM"
        ? item.customUnit ?? line.unit ?? "CUSTOM"
        : item.baseUnit;

    const movement = await tx.inventoryMovement.create({
      data: {
        companyId,
        itemId: item.id,
        locationId: location.id,
        movementType: "RECEIPT",
        quantityDelta: quantity,
        unit: movementUnit,
        unitCost: effectiveUnitCost,
        movementAt: receivedAt,
        note: `${line.description} · fylgiskjal ${line.document.receiptId}`,
        reasonCode: "PURCHASE_DOCUMENT_RECEIPT",
        source: "RECEIPT_REVIEW",
        documentInventoryLineId: line.id,
        createdById: user?.id ?? null,
      },
      select: { id: true },
    });

    await tx.documentInventoryLine.update({
      where: { id: line.id },
      data: {
        matchedItemId: item.id,
        matchSource: itemCreatedFromDocument
          ? "USER_CREATED_FROM_DOCUMENT"
          : line.matchedItemId === item.id
            ? line.matchSource ?? "USER_CONFIRMED"
            : "USER_OVERRIDE",
        matchConfidence: 1,
        locationId: location.id,
        quantity,
        unit: movementUnit,
        unitPrice: effectiveUnitCost,
        status: "RECEIVED",
        receivedAt: new Date(),
        receivedById: user?.id ?? null,
        skipReason: null,
      },
    });

    await tx.auditEvent.create({
      data: {
        companyId,
        userId: user?.id ?? null,
        entityType: "DocumentInventoryLine",
        entityId: line.id,
        action: itemCreatedFromDocument
          ? "CREATE_ITEM_AND_RECEIVE_INVENTORY_FROM_DOCUMENT"
          : "RECEIVE_INVENTORY_FROM_DOCUMENT",
        parentEntityType: "AiDetectedDocument",
        parentEntityId: line.document.id,
        source: "USER",
        description: itemCreatedFromDocument
          ? inventoryT.auditCreatedAndReceived
          : inventoryT.auditReceived,
        metadata: {
          movementId: movement.id,
          receiptId: line.document.receiptId,
          itemId: item.id,
          itemSku: item.sku,
          itemCreatedFromDocument,
          locationId: location.id,
          quantity,
          unit: movementUnit,
          unitCost: effectiveUnitCost,
          merchantName: line.document.merchantName,
          receiptNumber: line.document.receiptNumber,
        },
      },
    });
  });

  revalidatePath(`/fylgiskjol/${line.document.receiptId}`);
  revalidatePath("/birgdir");
}

export async function skipDocumentInventoryLine(formData: FormData) {
  const companyId = await requireActiveCompanyWriteAccess();
  await requireInventoryModuleEnabled(companyId);
  const user = await getEffectiveUser();
  const lineId = Number(formData.get("lineId"));
  const reason = String(formData.get("reason") ?? "").trim();

  if (!Number.isInteger(lineId)) throw new Error("Ógild vörulína.");

  const line = await prisma.documentInventoryLine.findFirst({
    where: { id: lineId, companyId },
    include: {
      movement: { select: { id: true } },
      document: { select: { id: true, receiptId: true } },
    },
  });

  if (!line) throw new Error("Vörulína fannst ekki.");
  if (line.movement || line.status === "RECEIVED") {
    throw new Error("Móttekin vörulína verður ekki felld niður úr yfirferð.");
  }

  await prisma.$transaction(async (tx) => {
    await tx.documentInventoryLine.update({
      where: { id: line.id },
      data: {
        status: "SKIPPED",
        skipReason: reason || "Ekki lagerfærsla",
        receivedAt: null,
        receivedById: null,
      },
    });

    await tx.auditEvent.create({
      data: {
        companyId,
        userId: user?.id ?? null,
        entityType: "DocumentInventoryLine",
        entityId: line.id,
        action: "SKIP_DOCUMENT_INVENTORY_LINE",
        parentEntityType: "AiDetectedDocument",
        parentEntityId: line.document.id,
        source: "USER",
        description: "Vörulína merkt sem ekki lagerfærsla í yfirferð fylgiskjals.",
        metadata: { reason: reason || "Ekki lagerfærsla" },
      },
    });
  });

  revalidatePath(`/fylgiskjol/${line.document.receiptId}`);
}

export async function reopenDocumentInventoryLine(formData: FormData) {
  const companyId = await requireActiveCompanyWriteAccess();
  await requireInventoryModuleEnabled(companyId);
  const lineId = Number(formData.get("lineId"));
  if (!Number.isInteger(lineId)) throw new Error("Ógild vörulína.");

  const line = await prisma.documentInventoryLine.findFirst({
    where: { id: lineId, companyId },
    include: {
      movement: { select: { id: true } },
      document: { select: { receiptId: true } },
    },
  });

  if (!line) throw new Error("Vörulína fannst ekki.");
  if (line.movement || line.status === "RECEIVED") {
    throw new Error("Móttekin vörulína verður ekki opnuð aftur hér.");
  }

  await prisma.documentInventoryLine.update({
    where: { id: line.id },
    data: { status: "PENDING", skipReason: null },
  });

  revalidatePath(`/fylgiskjol/${line.document.receiptId}`);
}


function receiptSuggestionJsonRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

/**
 * Prisma Json-reitir mega aðeins fá JSON-samhæf gildi. Deterministic
 * purchase-line parserinn notar vísvitandi `unknown` í inntakstýpum sínum,
 * þannig að TypeScript getur ekki sjálft sannað að niðurstaðan sé JsonValue.
 * Serialiseringin hér bæði sannreynir mörkin og fjarlægir `undefined` áður en
 * metadata er vistað.
 */
function toPrismaInputJsonValue(value: unknown): Prisma.InputJsonValue {
  return JSON.parse(JSON.stringify(value)) as Prisma.InputJsonValue;
}

type DeterministicReceiptContext = "FOOD_SERVICE" | "FUEL" | "UNKNOWN";

function classifyDeterministicReceiptContext(pageText: string): DeterministicReceiptContext {
  const normalized = normalizeAccountingPatternPart(pageText).replace(/_/g, " ");

  const foodSignals = [
    /\bborda inni\b/,
    /\btaka med\b/,
    /\bfranskar\b/,
    /\bhamborg/,
    /\bbacon/,
    /\bcoca cola\b/,
    /\bpepsi\b/,
    /\bpylsa/,
    /\bsamloka/,
    /\bkaffi\b/,
    /\b(orkudrykk|gosdrykk|avaxtasaf|samlok|veitingar)/,
    /\bmaltid/,
    /\bkjukling/,
    /\bpizza\b/,
    /\bhot dog\b/,
  ];
  const fuelSignals = [
    /\beldsneyti\b/,
    /\bbensin\b/,
    /\bdiesel\b/,
    /\bdisel\b/,
    /\b95 oktan\b/,
    /\b98 oktan\b/,
  ];

  const looksLikeFood = foodSignals.some((pattern) => pattern.test(normalized));
  const looksLikeFuel = fuelSignals.some((pattern) => pattern.test(normalized));

  if (looksLikeFood && !looksLikeFuel) return "FOOD_SERVICE";
  if (looksLikeFuel && !looksLikeFood) return "FUEL";
  return "UNKNOWN";
}

function readCachedDeterministicReceiptContext(
  extractionMetadata: unknown,
): DeterministicReceiptContext | null {
  const metadata = receiptSuggestionJsonRecord(extractionMetadata);
  const value = metadata?.deterministicReceiptContext;
  return value === "FOOD_SERVICE" || value === "FUEL" || value === "UNKNOWN"
    ? value
    : null;
}

function readDeterministicTemplateId(extractionMetadata: unknown) {
  const metadata = receiptSuggestionJsonRecord(extractionMetadata);
  return typeof metadata?.deterministicTemplateId === "string"
    ? metadata.deterministicTemplateId
    : null;
}

function readCanonicalPaymentMethod(extractionMetadata: unknown) {
  const metadata = receiptSuggestionJsonRecord(extractionMetadata);
  const canonicalExtraction = receiptSuggestionJsonRecord(
    metadata?.canonicalExtraction,
  );
  const paymentInfo = receiptSuggestionJsonRecord(
    canonicalExtraction?.paymentInfo,
  );
  return typeof paymentInfo?.method === "string"
    ? normalizeAccountingPatternPart(paymentInfo.method)
    : null;
}

function adaptRecurringBookingText(
  text: string,
  sourceReceiptNumber: string | null,
  currentReceiptNumber: string | null,
) {
  if (!sourceReceiptNumber || !currentReceiptNumber || sourceReceiptNumber === currentReceiptNumber) {
    return text;
  }
  return text.split(sourceReceiptNumber).join(currentReceiptNumber);
}

function readCanonicalCardIdentity(extractionMetadata: unknown) {
  const metadata = receiptSuggestionJsonRecord(extractionMetadata);
  const canonicalExtraction = receiptSuggestionJsonRecord(
    metadata?.canonicalExtraction,
  );
  const paymentInfo = receiptSuggestionJsonRecord(canonicalExtraction?.paymentInfo);

  if (paymentInfo?.method !== "CARD" || paymentInfo.verified === false) return null;
  const network =
    typeof paymentInfo?.network === "string"
      ? normalizeAccountingPatternPart(paymentInfo.network)
      : "";
  const lastFour =
    typeof paymentInfo?.lastFour === "string"
      ? paymentInfo.lastFour
      : "";

  if (!network || !/^\d{4}$/.test(lastFour)) return null;
  return { network, lastFour };
}

function accountSemanticallyMatchesReceiptContext(
  account: { name: string; type: string; entryRole: string },
  context: DeterministicReceiptContext,
) {
  return context !== "UNKNOWN" && inferReceiptContextFromAccount(account) === context;
}

/**
 * Gögn fyrst, AI síðan:
 * Ef deterministic safnskjal hefur engar bókunarlínur reynir GLÖGGT að
 * endurnýta áður YFIRFARIN bókaraval. Við fail-closum: kostnaðarreikningur
 * kemur aðeins inn þegar innihald núverandi síðu hefur öruggt samhengi og
 * staðfestur reikningur passar merkingarlega við það samhengi. Greiðslureikningur
 * kemur aðeins inn þegar nákvæm kortategund + síðustu fjórir stafir passa við
 * áður staðfesta greiðslulínu hjá sama fyrirtæki. Ekkert AI-kall fer fram hér.
 */
export async function applyConfirmedBookingSuggestions(documentId: number) {
  return buildConfirmedBookingSuggestion(documentId);
}

// Only the authenticated rebuild action can supply a replacement transaction.
async function buildConfirmedBookingSuggestion(
  documentId: number,
  rebuild?: {
    revision: number;
    replace: (save: (tx: Prisma.TransactionClient) => Promise<void>) => Promise<void>;
  },
) {
  const document = await prisma.aiDetectedDocument.findUnique({
    where: { id: documentId },
    include: {
      bookingEntries: true,
      receipt: {
        include: {
          company: {
            include: {
              accounts: {
                where: { isActive: true },
                orderBy: { number: "asc" },
              },
            },
          },
        },
      },
    },
  });

  if (!document) return { changed: false, reason: "NOT_FOUND" };
  await requireCompanyBookAccess(document.receipt.companyId);

  if (
    document.documentRole !== "BOOKABLE" ||
    (rebuild ? document.contentRevision !== rebuild.revision :
      document.bookingEntries.length > 0 || document.contentRevision !== 1) ||
    document.duplicateMarkedAt || document.disposition ||
    tableRowEvidence(document.extractionMetadata) ||
    ruleRecord(ruleRecord(document.extractionMetadata).vatDeduction).source === "USER_CONFIRMED" ||
    document.reviewedAt ||
    document.reviewedContentRevision != null ||
    document.approvedAt ||
    document.voucherNumber != null ||
    document.disposedAt
  ) {
    return { changed: false, reason: "NOT_ELIGIBLE" };
  }

  const financialMetadata = ruleRecord(document.extractionMetadata);
  const canonical = ruleRecord(financialMetadata.canonicalExtraction);
  if (canonical.financialEvidence) {
    const user = await getEffectiveUser();
    const companyId = document.receipt.companyId;
    // Roll back the entire replacement (including its revision claim) if evidence no longer agrees.
    const unavailable = new Error("FINANCIAL_HISTORY_UNAVAILABLE");
    const save = async (tx: Prisma.TransactionClient) => {
      const proposal = await storedFinancialProposal(tx, document, document.receipt);
      if (!proposal?.entries.length) throw unavailable;
      if (!rebuild) await claimDetectedDocumentContentMutation(tx, {
        companyId, receiptId: document.receiptId, documentId, expectedRevision: document.contentRevision,
        userId: user?.id ?? null, reason: "BOOKING_SUGGESTION_APPLY",
      });
      const { entries, sources, historyInfo } = proposal;
      await tx.aiDetectedDocumentEntry.createMany({ data: entries.map(({account,text,debit,credit}) =>
        ({documentId,account,text,debit,credit})) });
      await tx.aiDetectedDocument.update({ where: { id: documentId }, data: {
        extractionMetadata: toPrismaInputJsonValue({
          ...financialMetadata, financialHistory: {...historyInfo, draftRevision: document.contentRevision + 1},
          canonicalExtraction: {...canonical, bookingEntries: entries,
            financialEvidence: {...ruleRecord(canonical.financialEvidence), sources}},
        }),
      }});
    };
    try {
      if (rebuild) await rebuild.replace(save);
      else await prisma.$transaction(save, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    } catch (error) {
      if (error === unavailable) return { changed: false, reason: "NO_MATCH" };
      throw error;
    }
    revalidatePath(`/fylgiskjol/${document.receiptId}`);
    return { changed: true, reason: "APPLIED" };
  }

  type SuggestionAccount = {
    number: string;
    name: string;
    type: string;
    entryRole: string;
    isActive: boolean;
  };
  const accountByNumber = new Map<string, SuggestionAccount>(
    document.receipt.company.accounts.map((account) => [
      account.number,
      account as SuggestionAccount,
    ]),
  );

  let workingExtractionMetadata: unknown = document.extractionMetadata;
  let currentContext = readCachedDeterministicReceiptContext(
    workingExtractionMetadata,
  );
  let contextSource: "DOCUMENT_SIGNALS" | "GLOBAL_PRODUCT_KNOWLEDGE" | "NONE" =
    currentContext && currentContext !== "UNKNOWN" ? "DOCUMENT_SIGNALS" : "NONE";
  let learnedProductMatchCount = 0;

  const refreshCurrentPurchaseLines =
    Boolean(rebuild) && document.pageNumber != null;
  const currentMetadataRecord =
    receiptSuggestionJsonRecord(workingExtractionMetadata) ?? {};
  const currentCanonicalExtraction =
    receiptSuggestionJsonRecord(currentMetadataRecord.canonicalExtraction) ?? {};
  const currentPurchaseLineParserVersion =
    typeof currentCanonicalExtraction.purchaseLineParserVersion === "string"
      ? currentCanonicalExtraction.purchaseLineParserVersion
      : null;
  const needsPurchaseLineHydration =
    refreshCurrentPurchaseLines ||
    currentPurchaseLineParserVersion !==
      DETERMINISTIC_RECEIPT_PURCHASE_LINE_VERSION ||
    readCanonicalPurchaseLines(workingExtractionMetadata).length === 0;

  // Eldri deterministic safnskjöl geymdu hvorki purchaseLines né alltaf
  // innihaldssamhengi. Lesum PDF-ið EINU sinni og cache-um bæði fyrir allar
  // síður í bunkanum. Þetta er 0-AI og gerir eldri 100-síðna bunka lærandi
  // án þess að endurkeyra AI-greiningu.
  if ((currentContext === null || needsPurchaseLineHydration) && document.pageNumber != null) {
    try {
      const buffer = await downloadReceiptBuffer(document.receipt);
      const pages = await extractTextPagesFromPdfBuffer(buffer);
      const siblingDocuments = await prisma.aiDetectedDocument.findMany({
        where: { receiptId: document.receiptId },
        select: { id: true, pageNumber: true, extractionMetadata: true, reviewedAt: true, approvedAt: true, voucherNumber: true },
      });

      const contextByDocumentId = new Map<number, DeterministicReceiptContext>();
      const metadataByDocumentId = new Map<number, unknown>();

      await prisma.$transaction(async (tx) => {
        for (const sibling of siblingDocuments) {
          if (sibling.pageNumber == null) continue;
          const pageText = pages[sibling.pageNumber - 1] ?? "";
          const context = classifyDeterministicReceiptContext(pageText);
          contextByDocumentId.set(sibling.id, context);

          const existing =
            receiptSuggestionJsonRecord(sibling.extractionMetadata) ?? {};
          const canonicalExtraction =
            receiptSuggestionJsonRecord(existing.canonicalExtraction) ?? {};
          const existingPurchaseLines = Array.isArray(
            canonicalExtraction.purchaseLines,
          )
            ? canonicalExtraction.purchaseLines
            : [];
          const storedParserVersion =
            typeof canonicalExtraction.purchaseLineParserVersion === "string"
              ? canonicalExtraction.purchaseLineParserVersion
              : null;
          const shouldRefreshThisDocument =
            (refreshCurrentPurchaseLines && sibling.id === document.id) ||
            storedParserVersion !== DETERMINISTIC_RECEIPT_PURCHASE_LINE_VERSION ||
            existingPurchaseLines.length === 0;
          const parsedPurchaseLines = shouldRefreshThisDocument
            ? extractDeterministicPurchaseLinesForTemplate(
                pageText,
                readDeterministicTemplateId(existing),
              )
            : [];
          const purchaseLines =
            parsedPurchaseLines.length > 0 && parsedPurchaseLines.length >= existingPurchaseLines.length &&
            !existingPurchaseLines.some(line => ruleRecord(line).evidence != null)
              ? parsedPurchaseLines
              : existingPurchaseLines;

          const nextMetadata = toPrismaInputJsonValue({
            ...existing,
            deterministicReceiptContext: context,
            canonicalExtraction: {
              ...canonicalExtraction,
              ...(sibling.id === document.id && !canonicalExtraction.paymentInfo
                ? { paymentInfo: readCardPayment(pageText, document.totalAmount) } : {}),
              purchaseLines,
              purchaseLineParserVersion:
                purchaseLines === parsedPurchaseLines
                  ? DETERMINISTIC_RECEIPT_PURCHASE_LINE_VERSION
                  : storedParserVersion,
            },
          });
          metadataByDocumentId.set(sibling.id, nextMetadata);

          if (!rebuild && !sibling.reviewedAt && !sibling.approvedAt && sibling.voucherNumber == null) await tx.aiDetectedDocument.update({
            where: { id: sibling.id },
            data: { extractionMetadata: nextMetadata },
          });
        }
      });

      currentContext = contextByDocumentId.get(document.id) ?? currentContext ?? "UNKNOWN";
      workingExtractionMetadata =
        metadataByDocumentId.get(document.id) ?? workingExtractionMetadata;
      if (currentContext !== "UNKNOWN") contextSource = "DOCUMENT_SIGNALS";
    } catch (error) {
      console.error(
        `Mistókst að lesa deterministic samhengi/vörulínur fyrir skjal ${documentId}:`,
        error,
      );
      currentContext ??= "UNKNOWN";
    }
  }

  currentContext ??= "UNKNOWN";

  if (currentContext === "UNKNOWN") {
    const learnedContext = await inferReceiptContextFromGlobalProductKnowledge({
      companyId: document.receipt.companyId,
      extractionMetadata: workingExtractionMetadata,
    });
    if (learnedContext.context !== "UNKNOWN") {
      currentContext = learnedContext.context;
      contextSource = learnedContext.source;
      learnedProductMatchCount = learnedContext.matchedProductCount;
    }
  }

  const amount = Number(document.totalAmount ?? 0);
  const identity = settlementIdentity(workingExtractionMetadata, amount);
  const currentCard = identity?.startsWith("card:") ? readCanonicalCardIdentity(workingExtractionMetadata) : null;
  const currentMerchant = normalizeAccountingPatternPart(document.merchantName);
  const currentDeterministicTemplateId = readDeterministicTemplateId(
    workingExtractionMetadata,
  );

  const priorDocumentSelect = {
    id: true,
    receiptId: true,
    pageNumber: true,
    merchantName: true,
    documentType: true,
    receiptNumber: true,
    totalAmount: true,
    reviewedAt: true,
    extractionMetadata: true,
    receipt: {
      select: { storagePath: true, filePath: true },
    },
    bookingEntries: {
      select: { account: true, text: true, debit: true, credit: true },
    },
  } as const;

  // Nýleg yfirfarin skjöl gefa almenna fyrirtækjasögu, en í safnskjali þarf
  // einnig að tryggja að eldri yfirfarnar systursíður detti ekki út bara vegna
  // almenns `take`-marks. Þetta er enn fyrirtækjasértæk saga, ekki sérkóði.
  const [recentPriorDocuments, siblingPriorDocuments, bookedMerchantIds] = await Promise.all([
    prisma.aiDetectedDocument.findMany({
      where: {
        id: { not: document.id },
        receipt: { companyId: document.receipt.companyId },
        reviewedAt: { not: null },
        disposedAt: null,
        bookingEntries: { some: {} },
      },
      orderBy: { reviewedAt: "desc" },
      take: 120,
      select: priorDocumentSelect,
    }),
    prisma.aiDetectedDocument.findMany({
      where: {
        id: { not: document.id },
        receiptId: document.receiptId,
        reviewedAt: { not: null },
        disposedAt: null,
        bookingEntries: { some: {} },
      },
      orderBy: { reviewedAt: "desc" },
      select: priorDocumentSelect,
    }),
    // The general product window must not hide older final merchant bookings.
    document.merchantName && readCanonicalPurchaseLines(workingExtractionMetadata).length
      ? prisma.aiDetectedDocument.findMany({
          where: {
            id: { not: document.id }, receipt: { companyId: document.receipt.companyId },
            merchantName: { equals: document.merchantName.trim(), mode: "insensitive" },
            reviewedAt: { not: null }, approvedAt: { not: null }, voucherNumber: { not: null },
            disposedAt: null, duplicateMarkedAt: null,
          },
          select: { id: true },
        })
      : [],
  ]);

  const priorDocuments = [
    ...new Map(
      [...siblingPriorDocuments, ...recentPriorDocuments].map((prior) => [
        prior.id,
        prior,
      ]),
    ).values(),
  ];

  const currentCanonicalPurchaseLines = readCanonicalPurchaseLines(
    workingExtractionMetadata,
  );

  const recurringMerchantDocuments = priorDocuments.filter(
    (prior) =>
      Boolean(currentMerchant) &&
      normalizeAccountingPatternPart(prior.merchantName) === currentMerchant,
  );

  // Eldri merkt innkaupareikningsskjöl gátu fengið POS-línulesara við
  // endurbyggingu. Endurlesum aðeins nýleg sambærileg frum-PDF í minni með
  // rétta deterministic template-lesaranum. Við breytum EKKI eldri skjölum
  // bara til þess að byggja tillögu fyrir núverandi skjal. Þetta er 0-AI.
  const recurringPurchaseLinesByDocumentId = new Map<
    number,
    ReturnType<typeof readCanonicalPurchaseLines>
  >();

  for (const prior of recurringMerchantDocuments) {
    recurringPurchaseLinesByDocumentId.set(
      prior.id,
      readCanonicalPurchaseLines(prior.extractionMetadata),
    );
  }

  for (const prior of recurringMerchantDocuments.slice(0, 12)) {
    const existing = receiptSuggestionJsonRecord(prior.extractionMetadata) ?? {};
    const canonical = receiptSuggestionJsonRecord(existing.canonicalExtraction) ?? {};
    const parserVersion =
      typeof canonical.purchaseLineParserVersion === "string"
        ? canonical.purchaseLineParserVersion
        : null;
    const priorTemplateId = readDeterministicTemplateId(existing);
    const storedPurchaseLines =
      recurringPurchaseLinesByDocumentId.get(prior.id) ?? [];

    // Eldri skjöl geta verið lesin með AI eða eldri template og því annaðhvort
    // vantað purchaseLines eða borið rangar POS-línur. Þegar NÚVERANDI skjal
    // hefur öruggt deterministic template má endurlesa sambærilegt eldri PDF
    // í minni með sama parser. Exact merchant + heild + línusignature + a.m.k.
    // tvær jafnar staðfestar bókanir ráða svo hvort bókun má endurnýta.
    const priorPageNumber = prior.pageNumber;
    const shouldReparseWithCurrentTemplate =
      priorPageNumber != null &&
      Boolean(currentDeterministicTemplateId) &&
      (priorTemplateId !== currentDeterministicTemplateId ||
        parserVersion !== DETERMINISTIC_RECEIPT_PURCHASE_LINE_VERSION ||
        storedPurchaseLines.length === 0);

    if (!shouldReparseWithCurrentTemplate || priorPageNumber == null) continue;

    try {
      const priorBuffer = await downloadReceiptBuffer(prior.receipt);
      const priorPages = await extractTextPagesFromPdfBuffer(priorBuffer);
      const priorPageText = priorPages[priorPageNumber - 1] ?? "";
      const repairedPurchaseLines = extractDeterministicPurchaseLinesForTemplate(
        priorPageText,
        currentDeterministicTemplateId,
      );
      if (repairedPurchaseLines.length === 0) continue;

      recurringPurchaseLinesByDocumentId.set(
        prior.id,
        repairedPurchaseLines.map((line, lineIndex) =>
          normalizePurchaseLine(line, lineIndex),
        ),
      );
    } catch (error) {
      console.error(
        `Mistókst að endurlesa endurtekið skjal ${prior.id} með núverandi deterministic template:`,
        error,
      );
    }
  }

  const recurringTemplate = findStableRecurringBookingTemplate({
    totalAmount: Number(document.totalAmount ?? 0),
    purchaseLines: currentCanonicalPurchaseLines.map((line) => ({
      description: line.description,
      lineTotal: line.lineTotal,
    })),
    priorDocuments: recurringMerchantDocuments.map((prior) => ({
      id: prior.id,
      receiptId: prior.receiptId,
      receiptNumber: prior.receiptNumber,
      totalAmount: prior.totalAmount,
      purchaseLines: (recurringPurchaseLinesByDocumentId.get(prior.id) ?? []).map(
        (line) => ({
          description: line.description,
          lineTotal: line.lineTotal,
        }),
      ),
      bookingEntries: prior.bookingEntries.map((entry) => ({
        account: entry.account,
        text: entry.text,
        debit: Number(entry.debit),
        credit: Number(entry.credit),
      })),
    })),
  });

  const currentProductLines = currentCanonicalPurchaseLines
    .map((line) => ({
      line,
      canonicalKey: buildGlobalProductCanonicalKey(line.description),
    }))
    .filter(
      (item): item is {
        line: ReturnType<typeof readCanonicalPurchaseLines>[number];
        canonicalKey: string;
      } => Boolean(item.canonicalKey),
    );

  const currentProductKeys = [
    ...new Set(currentProductLines.map((item) => item.canonicalKey)),
  ];

  const productPatterns = currentProductKeys.length
    ? await prisma.accountingPattern.findMany({
        where: {
          companyId: document.receipt.companyId,
          patternType: "ACCOUNT_SELECTION",
          decisionRole: { in: ["EXPENSE_ACCOUNT", "FINANCE_EXPENSE_ACCOUNT"] },
          matchKey: {
            in: currentProductKeys.map((key) => `product:${key}`),
          },
        },
        include: { targetAccount: true, evidence: { orderBy: { id: "desc" }, take: 1 } },
      })
    : [];

  const eligibleProductPatterns = productPatterns
      .filter(
        (pattern) =>
          pattern.status === "ACTIVE" && pattern.confidence >= 0.6 &&
          pattern.targetAccount?.isActive &&
          isCostAccount(pattern.targetAccount) &&
          !(ruleRecord(pattern.matchData).matchBasis === "CONFIRMED_SINGLE_EXPENSE_ACCOUNT_DOCUMENT" &&
            ruleRecord(pattern.matchData).learningVersion !== 2),
      );
  const productPatternByKey = new Map(
    eligibleProductPatterns.filter(pattern => !eligibleProductPatterns.some(other =>
      other.matchKey === pattern.matchKey && other.targetAccountId !== pattern.targetAccountId))
      .map((pattern) => [
        pattern.matchKey.replace(/^product:/, ""),
        pattern.targetAccount!,
      ]),
  );

  // Backfill án migration: eldri YFIRFARIN bókun má strax verða vísbending
  // þó product-pattern hafi ekki verið til þegar hún var staðfest.
  //
  // Tvær öruggar leiðir eru leyfðar:
  // 1) bókarinn notaði sjálft vöruheitið sem bókunartexta;
  // 2) eldra skjal fór allt á EINN kostnaðarreikning og canonical vörulínur
  //    skjalsins innihalda sömu vöru. Þá má nota staðfesta bókun skjalsins sem
  //    fyrirtækjasértæka vöru→reikningsvísbendingu.
  //
  // Ef sögulegar staðfestingar benda á fleiri en einn kostnaðarreikning fyrir
  // sömu vöru fail-closum við og gefum enga línusértæka tillögu.
  const historicalProductAccounts = new Map<string, Set<string>>();
  // readCanonicalPurchaseLines tekur `unknown`, en Prisma skilar JsonValue á
  // lestri og InputJsonValue á skrifum. Geymum því cache-ið sem `unknown` svo
  // við þvingum ekki output- og input-JSON týpurnar saman.
  const historicalExtractionMetadataByDocumentId = new Map<number, unknown>();
  for (const prior of priorDocuments) {
    historicalExtractionMetadataByDocumentId.set(
      prior.id,
      prior.extractionMetadata,
    );
  }

  // Eldri síður í sama safnskjali geta verið yfirfarnar áður en purchaseLines
  // voru cache-aðar í extractionMetadata. Þegar notandi biður um deterministic
  // endurbyggingu lesum við aðeins sama frum-PDF og fyllum vörulínur á þeim
  // yfirförnu systurskjölum sem vantar þær. Þetta er 0-AI og varðveitir frumrit.
  //
  // Mikilvægt: þetta er aðeins gert þegar núverandi skjal hefur raunverulegar
  // vörulínur sem geta nýtt söguna. Þannig sækjum við ekki stór PDF að óþörfu.
  const priorSiblingDocumentsMissingPurchaseLines =
    currentProductKeys.length > 0
      ? priorDocuments.filter(
          (prior) =>
            prior.receiptId === document.receiptId &&
            prior.pageNumber != null &&
            (() => {
              const priorMetadata =
                receiptSuggestionJsonRecord(prior.extractionMetadata) ?? {};
              const priorCanonical =
                receiptSuggestionJsonRecord(priorMetadata.canonicalExtraction) ?? {};
              const priorParserVersion =
                typeof priorCanonical.purchaseLineParserVersion === "string"
                  ? priorCanonical.purchaseLineParserVersion
                  : null;
              return (
                priorParserVersion !==
                  DETERMINISTIC_RECEIPT_PURCHASE_LINE_VERSION ||
                readCanonicalPurchaseLines(prior.extractionMetadata).length === 0
              );
            })(),
        )
      : [];

  if (priorSiblingDocumentsMissingPurchaseLines.length > 0) {
    try {
      const buffer = await downloadReceiptBuffer(document.receipt);
      const pages = await extractTextPagesFromPdfBuffer(buffer);

      {
        for (const prior of priorSiblingDocumentsMissingPurchaseLines) {
          if (prior.pageNumber == null) continue;
          const pageText = pages[prior.pageNumber - 1] ?? "";
          if (!pageText.trim()) continue;

          const existing =
            receiptSuggestionJsonRecord(prior.extractionMetadata) ?? {};
          const purchaseLines = extractDeterministicPurchaseLinesForTemplate(
            pageText,
            readDeterministicTemplateId(existing),
          );
          if (purchaseLines.length === 0) continue;

          const canonicalExtraction =
            receiptSuggestionJsonRecord(existing.canonicalExtraction) ?? {};
          const nextMetadata = toPrismaInputJsonValue({
            ...existing,
            canonicalExtraction: {
              ...canonicalExtraction,
              purchaseLines,
              purchaseLineParserVersion:
                DETERMINISTIC_RECEIPT_PURCHASE_LINE_VERSION,
            },
          });

          historicalExtractionMetadataByDocumentId.set(
            prior.id,
            nextMetadata,
          );

          // Historical source data is an input only; never rewrite a reviewed document.
        }
      }
    } catch (error) {
      console.error(
        `Mistókst að fylla eldri vörulínur úr safnskjali fyrir skjal ${documentId}:`,
        error,
      );
    }
  }

  const rememberHistoricalProductAccount = (
    historicalCanonicalKey: string,
    accountNumber: string,
  ) => {
    const matchingCurrentKeys = currentProductKeys.filter((currentKey) =>
      globalProductCanonicalKeysEquivalent(
        currentKey,
        historicalCanonicalKey,
      ),
    );
    if (matchingCurrentKeys.length === 0) return;

    for (const currentKey of matchingCurrentKeys) {
      const accountNumbers =
        historicalProductAccounts.get(currentKey) ?? new Set<string>();
      accountNumbers.add(accountNumber);
      historicalProductAccounts.set(currentKey, accountNumbers);
    }
  };

  for (const prior of priorDocuments) {
    const priorExpenseAccountNumbers = [
      ...new Set(
        prior.bookingEntries.flatMap((entry) => {
          if (!(Number(entry.debit) > 0) || Number(entry.credit) !== 0) {
            return [];
          }
          const accountNumber = String(entry.account).trim();
          const account = accountByNumber.get(accountNumber);
          return account && isCostAccount(account) ? [accountNumber] : [];
        }),
      ),
    ];

    // Eldri einsleitt bókað skjal getur kennt allar raunverulegar vörulínur
    // sínar án þess að þurfa sérstakan product-pattern frá þeim tíma.
    if (priorExpenseAccountNumbers.length === 1) {
      const [singleExpenseAccountNumber] = priorExpenseAccountNumbers;
      for (const priorLine of readCanonicalPurchaseLines(
        historicalExtractionMetadataByDocumentId.get(prior.id),
      )) {
        const priorKey = buildGlobalProductCanonicalKey(
          priorLine.description,
        );
        if (!priorKey) continue;
        rememberHistoricalProductAccount(
          priorKey,
          singleExpenseAccountNumber,
        );
      }
    }

    // Strangari eldri leiðin helst einnig: sjálft vöruheitið í bókunartexta.
    for (const entry of prior.bookingEntries) {
      if (!(Number(entry.debit) > 0) || Number(entry.credit) !== 0) continue;
      const key = buildGlobalProductCanonicalKey(entry.text ?? "");
      if (!key) continue;

      const accountNumber = String(entry.account).trim();
      const account = accountByNumber.get(accountNumber);
      if (!account || !isCostAccount(account)) continue;

      rememberHistoricalProductAccount(key, accountNumber);
    }
  }

  const kinds = await productKindsForCompany(document.receipt.companyId, currentProductKeys);
  const lineContexts = new Map(currentProductLines.map(({ line, canonicalKey }) => {
    const kind = kinds.get(canonicalKey)?.productKind;
    const signal = classifyDeterministicReceiptContext(line.description);
    const learned = kind === "CONSUMABLE" ? "FOOD_SERVICE" : kind === "FUEL" ? "FUEL" : "UNKNOWN";
    const context: DeterministicReceiptContext = !kind ? signal :
      signal === "UNKNOWN" || signal === learned ? learned : "UNKNOWN";
    return [canonicalKey, context];
  }));
  const contextChoices = await Promise.all([...new Set([...lineContexts.values(), currentContext])]
    .filter(context => context !== "UNKNOWN").map(async context => {
      const pattern = await prisma.accountingPattern.findUnique({
        where: { companyId_patternType_decisionRole_matchKey: {
          companyId: document.receipt.companyId, patternType: "ACCOUNT_SELECTION",
          decisionRole: "EXPENSE_ACCOUNT", matchKey: `context:${context}`,
        } }, include: { targetAccount: true },
      });
      const matching = document.receipt.company.accounts.filter(a => a.isActive && isCostAccount(a) &&
        accountSemanticallyMatchesReceiptContext(a, context));
      const account = pattern ? (pattern.status === "ACTIVE" && pattern.confidence >= 0.6
        ? matching.find(a => a.number === pattern.targetAccount?.number) : null)
        : matching.length === 1 ? matching[0] : null;
      return { context, pattern, account };
    }));
  const productDebitSuggestions = currentProductLines.flatMap(
    ({ line, canonicalKey }) => {
      if (line.lineTotal == null || !(line.lineTotal > 0)) return [];

      const patternAccount = productPatternByKey.get(canonicalKey);
      const historicalAccounts = historicalProductAccounts.get(canonicalKey);
      const historicalAccountNumber =
        historicalAccounts?.size === 1
          ? [...historicalAccounts][0]
          : null;
      const historicalAccount = historicalAccountNumber
        ? accountByNumber.get(historicalAccountNumber)
        : null;
      const choice = contextChoices.find(c => c.context === lineContexts.get(canonicalKey));
      const ambiguous = (historicalAccounts?.size ?? 0) > 1 ||
        (!patternAccount && eligibleProductPatterns.some(p => p.matchKey === `product:${canonicalKey}`));
      const account = patternAccount ?? (ambiguous ? null :
        historicalAccount && isCostAccount(historicalAccount) ? historicalAccount : choice?.account);

      if (!account) return [];

      return [
        {
          documentId: document.id,
          account: account.number,
          lineIndex: line.lineIndex,
          text: line.description,
          debit: line.lineTotal,
          credit: 0,
          canonicalKey,
          context: choice?.context,
          source: patternAccount ? "PRODUCT_PATTERN" : historicalAccount ? "REVIEWED_LINE_TEXT"
            : choice?.pattern ? "CONFIRMED_CONTEXT" : "GENERAL_CONTEXT",
        },
      ];
    },
  );

  const matchingMerchantDocuments = recurringMerchantDocuments;

  // Fyrirtækjasértæk mapping frá almennu transaction-context yfir í
  // reikningslykil. Þannig er t.d. CONSUMABLE/FOOD_SERVICE sameiginleg
  // þekking en 4910 helst eingöngu ákvörðun þessa fyrirtækis.
  const contextPattern = contextChoices.find(c => c.context === currentContext)?.pattern;

  const safeContextPatternAccount =
    contextPattern?.status === "ACTIVE" &&
    contextPattern.confidence >= 0.6 &&
    contextPattern.targetAccount?.isActive &&
    accountSemanticallyMatchesReceiptContext(
      contextPattern.targetAccount,
      currentContext,
    )
      ? contextPattern.targetAccount
      : null;

  const debitCandidates = matchingMerchantDocuments
    .flatMap((prior) => prior.bookingEntries)
    .filter((entry) => Number(entry.debit) > 0 && Number(entry.credit) === 0)
    .filter((entry) => {
      const account = accountByNumber.get(String(entry.account).trim());
      return account
        ? accountSemanticallyMatchesReceiptContext(account, currentContext)
        : false;
    });

  const debitAccountNumbers = Array.from(
    new Set<string>(debitCandidates.map((entry) => String(entry.account).trim())),
  );
  const fallbackDebitAccountNumber: string | null =
    debitAccountNumbers.length === 1 ? debitAccountNumbers[0] : null;
  const debitAccountNumber: string | null =
    safeContextPatternAccount?.number ?? fallbackDebitAccountNumber;
  const debitExample = safeContextPatternAccount
    ? {
        text: `${document.merchantName ?? "Fylgiskjal"} / ${safeContextPatternAccount.name}`,
      }
    : debitAccountNumber
      ? debitCandidates.find(
          (entry) => String(entry.account).trim() === debitAccountNumber,
        ) ?? null
      : null;

  const currentPaymentMethod = readCanonicalPaymentMethod(
    workingExtractionMetadata,
  );
  const paymentMatchedPriorDocuments = currentCard
    ? priorDocuments.filter((prior) => {
        const priorCard = readCanonicalCardIdentity(prior.extractionMetadata);
        return (
          priorCard?.network === currentCard.network &&
          priorCard?.lastFour === currentCard.lastFour
        );
      })
    : currentPaymentMethod === "bank_claim"
      ? matchingMerchantDocuments.filter(
          (prior) =>
            readCanonicalPaymentMethod(prior.extractionMetadata) ===
            "bank_claim",
        )
      : [];

  const creditCandidates = paymentMatchedPriorDocuments
    .flatMap((prior) => prior.bookingEntries)
    .filter((entry) => Number(entry.credit) > 0 && Number(entry.debit) === 0)
    .filter((entry) => {
      const account = accountByNumber.get(String(entry.account).trim());
      if (!account) return false;
      if (currentCard) return account.type === "BANK" || (account.entryRole === "PAYMENT" && account.type !== "CASH");
      return (
        currentPaymentMethod === "bank_claim" && account.type === "ACCOUNTS_PAYABLE"
      );
    });
  const creditAccountNumbers = Array.from(
    new Set<string>(creditCandidates.map((entry) => String(entry.account).trim())),
  );
  const creditAccountNumber: string | null =
    creditAccountNumbers.length === 1 ? creditAccountNumbers[0] : null;
  const creditExample = creditAccountNumber
    ? creditCandidates.find(
        (entry) => String(entry.account).trim() === creditAccountNumber,
      ) ?? null
    : null;

  // Tímabundin, almenn greining fyrir deterministic endurbyggingu. Markmiðið
  // er að sjá hvort lína dettur út í parser, product-matching eða síðar í
  // bókunarflæðinu án þess að sérkóða seljanda, fyrirtæki eða vörumerki.
  const rebuildLineDiagnostics = currentProductLines.slice(0, 30).map(
    ({ line, canonicalKey }) => {
      const patternAccount = productPatternByKey.get(canonicalKey) ?? null;
      const historicalAccounts = historicalProductAccounts.get(canonicalKey);
      const historicalAccountNumbers = historicalAccounts
        ? [...historicalAccounts].sort()
        : [];
      const suggestion = productDebitSuggestions.find(s => s.lineIndex === line.lineIndex);
      const chosenAccountNumber = suggestion?.account ?? null;

      let decision: string = "NO_HISTORY";
      if (line.lineTotal === 0) {
        decision = "FREE_ITEM";
      } else if (line.lineTotal == null || !(line.lineTotal > 0)) {
        decision = "NO_LINE_TOTAL";
      } else if (patternAccount) {
        decision = "PRODUCT_PATTERN";
      } else if (historicalAccountNumbers.length === 1) {
        decision = "REVIEWED_HISTORY";
      } else if (historicalAccountNumbers.length > 1) {
        decision = "AMBIGUOUS_HISTORY";
      } else if (suggestion) decision = suggestion.source;

      return {
        description: line.description,
        canonicalKey,
        quantity: line.quantity,
        lineTotal: line.lineTotal,
        decision,
        chosenAccountNumber: line.lineTotal === 0 ? null : chosenAccountNumber,
        historicalAccountNumbers,
      };
    },
  );

  const diagnosticExistingMetadata =
    receiptSuggestionJsonRecord(workingExtractionMetadata) ?? {};
  const diagnosticMetadata = {
    ...diagnosticExistingMetadata,
    bookingSuggestionDiagnostic: {
      version: "v1",
      generatedAt: new Date().toISOString(),
      purchaseLineCount: currentProductLines.length,
      productSuggestionCount: productDebitSuggestions.length,
      currentContext,
      contextSource,
      card: currentCard
        ? { network: currentCard.network, lastFour: currentCard.lastFour }
        : null,
      lines: rebuildLineDiagnostics,
    },
  };
  workingExtractionMetadata = diagnosticMetadata;


  if (!(amount > 0)) {
    return { changed: false, reason: "NO_AMOUNT" };
  }

  const suggestedEntries: Array<{
    documentId: number;
    account: string;
    text: string;
    debit: number;
    credit: number;
  }> = [];

  const recurringDebitEntries = recurringTemplate.debitEntries.filter((entry) =>
    accountByNumber.has(String(entry.account).trim()),
  );
  const recurringCreditEntries = recurringTemplate.creditEntries.filter((entry) =>
    accountByNumber.has(String(entry.account).trim()),
  );
  const paidProducts = currentCanonicalPurchaseLines.filter(l => l.lineTotal != null && l.lineTotal !== 0);
  let useRecurringDebit =
    recurringDebitEntries.length > 0 &&
    (!currentCanonicalPurchaseLines.length || (recurringDebitEntries.length === paidProducts.length &&
      recurringDebitEntries.every((e, i) => e.text === paidProducts[i].description && e.debit === paidProducts[i].lineTotal))) &&
    recurringDebitEntries.length === recurringTemplate.debitEntries.length;
  let useRecurringCredit =
    Boolean(identity) && recurringCreditEntries.every(e => e.account === creditAccountNumber) &&
    recurringCreditEntries.length > 0 &&
    recurringCreditEntries.length === recurringTemplate.creditEntries.length;

  if (useRecurringDebit) {
    for (const entry of recurringDebitEntries) {
      suggestedEntries.push({
        documentId: document.id,
        account: String(entry.account).trim(),
        text: adaptRecurringBookingText(
          entry.text,
          recurringTemplate.sourceReceiptNumber,
          document.receiptNumber,
        ),
        debit: Number(entry.debit),
        credit: 0,
      });
    }
  }

  // Heildar-kostnaðartillaga á aðeins við þegar hvorki endurtekið staðfest
  // bókunarsnið né línusértæk vara hefur þegar fundið sinn reikning.
  if (
    !useRecurringDebit &&
    currentCanonicalPurchaseLines.length === 0 &&
    debitAccountNumber &&
    debitExample
  ) {
    suggestedEntries.push({
      documentId: document.id,
      account: debitAccountNumber,
      text:
        debitExample.text?.trim() ||
        `${document.merchantName ?? "Fylgiskjal"} / ${
          accountByNumber.get(debitAccountNumber)?.name ?? debitAccountNumber
        }`,
      debit: amount,
      credit: 0,
    });
  }

  if (useRecurringCredit) {
    for (const entry of recurringCreditEntries) {
      suggestedEntries.push({
        documentId: document.id,
        account: String(entry.account).trim(),
        text: adaptRecurringBookingText(
          entry.text,
          recurringTemplate.sourceReceiptNumber,
          document.receiptNumber,
        ),
        debit: 0,
        credit: Number(entry.credit),
      });
    }
  } else if (creditAccountNumber && creditExample) {
    suggestedEntries.push({
      documentId: document.id,
      account: creditAccountNumber,
      text:
        creditExample.text?.trim() ||
        (currentCard
          ? `${currentCard.network.toUpperCase()} ${currentCard.lastFour}`
          : "Greiðslureikningur"),
      debit: 0,
      credit: amount,
    });
  }

  const learnedDecisions = await loadReviewedRules(prisma, document.receipt.companyId);
  const scope = ruleScope(document.merchantName ?? "", currentCanonicalPurchaseLines);
  const historical = scope ? await deriveHistoricalDecisions(prisma, {
    companyId: document.receipt.companyId, scope,
    card: currentCard && ruleRecord(ruleRecord(workingExtractionMetadata).canonicalExtraction).paymentInfo &&
      ruleRecord(ruleRecord(ruleRecord(workingExtractionMetadata).canonicalExtraction).paymentInfo).verified === true
      ? identity : null,
    documentIds: [...new Set([...recurringMerchantDocuments, ...bookedMerchantIds].map(p => p.id))], accounts: document.receipt.company.accounts,
  }) : { decisions: [], conflicts: [], governed: false, settlementHint: null, cardHint: null };
  let ruleSuggestion = applyDecisions({ merchant: document.merchantName ?? "", lines: currentCanonicalPurchaseLines,
    total: amount, summary: document.summary, metadata: workingExtractionMetadata,
    accounts: document.receipt.company.accounts, vatRegistered: document.receipt.company.vatRegistered,
    allowPartialDraft: true, decisions: [...learnedDecisions, ...historical.decisions] });
  // A revoked/conflicting decision must not be bypassed through older heuristics.
  const withheld = (historical.governed && !ruleSuggestion) || historical.conflicts.length > 0 ||
    (!ruleSuggestion && productPatterns.some(p => p.status !== "ACTIVE"));
  if (withheld) {
    if (!paidProducts.length) return { changed: false, reason: "RULE_REQUIRES_REVIEW" };
    ruleSuggestion = null;
    useRecurringDebit = useRecurringCredit = false;
    suggestedEntries.length = productDebitSuggestions.length = 0;
    const diagnostic = diagnosticMetadata.bookingSuggestionDiagnostic;
    diagnostic.productSuggestionCount = 0;
    diagnostic.lines = diagnostic.lines.map(line => ({ ...line, chosenAccountNumber: null, decision: "RULE_REQUIRES_REVIEW" }));
  }
  const cardHint = !withheld && historical.cardHint && !(ruleSuggestion?.entries ?? suggestedEntries).some(e => e.credit > 0)
    && paidProducts.some(l => (l.lineTotal ?? 0) > 0) ? historical.cardHint : null;
  const settlementHint = cardHint ?? (!withheld && paidProducts.length && !(ruleSuggestion?.entries ?? suggestedEntries).some(e => e.credit > 0) &&
    ruleRecord(ruleRecord(workingExtractionMetadata).canonicalExtraction).paymentInfo == null
    ? historical.settlementHint : null);
  if (settlementHint) suggestedEntries.push({
    documentId, account: settlementHint.account, debit: 0, credit: amount,
    text: cardHint ? "Kort samkvæmt fyrri bókunum · óafstemmt" :
      "Viðskiptaskuld samkvæmt fyrri bókunum · staðfesta þarf greiðslumáta",
  });
  if (ruleSuggestion) {
    const offset = settlementHint ? suggestedEntries.slice(-1) :
      identity && !ruleSuggestion.entries.some(e => e.credit > 0) ? suggestedEntries.filter(e => e.credit > 0) : [];
    suggestedEntries.splice(0, suggestedEntries.length,
      ...ruleSuggestion.entries.map(entry => ({ ...entry, documentId: document.id })), ...offset);
    // Report the actual applied decisions, not just the earlier product lookup.
    const diagnostic = diagnosticMetadata.bookingSuggestionDiagnostic;
    diagnostic.purchaseLineCount = currentCanonicalPurchaseLines.length;
    diagnostic.productSuggestionCount = ruleSuggestion.used.filter(d => d.role === "COST_ACCOUNT").length;
    const chosen = new Map(ruleSuggestion.entries.filter(e => e.debit > 0 && e.account).map(e => [e.text, e.account]));
    diagnostic.lines = currentCanonicalPurchaseLines.slice(0, 30).map(line => ({
      description: line.description, canonicalKey: buildGlobalProductCanonicalKey(line.description) ?? "",
      quantity: line.quantity, lineTotal: line.lineTotal,
      decision: line.lineTotal === 0 ? "FREE_ITEM" : chosen.has(line.description) ? "CONFIRMED_DECISION" : "NO_HISTORY",
      chosenAccountNumber: line.lineTotal === 0 ? null : chosen.get(line.description) ?? null,
      historicalAccountNumbers: [],
    }));
  } else {
    if (!Number.isSafeInteger(amount)) return { changed: false, reason: "RULE_REQUIRES_REVIEW" };
    if (paidProducts.length && !useRecurringDebit) {
      const draft = productDraftRows(currentCanonicalPurchaseLines, productDebitSuggestions, amount, suggestedEntries);
      suggestedEntries.splice(0, suggestedEntries.length, ...draft.map(row => ({...row,documentId})));
    }
    const rounded = roundDraftKronur(suggestedEntries, new Set(document.receipt.company.accounts
      .filter(a => a.type === "VAT_INPUT" || a.entryRole === "VAT_INPUT").map(a => a.number)),
    readConfirmedVatBasis(workingExtractionMetadata, document.summary, amount)?.vatAmount ?? null);
    if (!rounded) return { changed: false, reason: "RULE_REQUIRES_REVIEW" };
    suggestedEntries.splice(0, suggestedEntries.length, ...rounded);
  }

  if (paidProducts.length && !suggestedEntries.some(e=>e.credit>0))
    suggestedEntries.push({documentId,account:"",text:"Mótbókun",debit:0,credit:amount});

  if (suggestedEntries.length === 0) {
    return { changed: false, reason: "NO_CONFIRMED_PATTERN" };
  }

  const matchedProductCanonicalKeys = new Set(
    ruleSuggestion || useRecurringDebit ? currentProductLines.filter(p => p.line.lineTotal !== 0 &&
      suggestedEntries.some(e => e.debit > 0 && e.account && e.text === p.line.description)).map(p => p.canonicalKey)
      : productDebitSuggestions.map((item) => item.canonicalKey),
  );
  const unmatchedProductLines = currentProductLines
    .filter((item) => item.line.lineTotal !== 0 && !matchedProductCanonicalKeys.has(item.canonicalKey))
    .slice(0, 20)
    .map((item) => ({
      description: item.line.description,
      canonicalKey: item.canonicalKey,
      quantity: item.line.quantity,
      lineTotal: item.line.lineTotal,
    }));

  const user = await getEffectiveUser();
  const save = async (tx: Prisma.TransactionClient) => {
    const reusedPatterns = ruleSuggestion?.used ?? [
      ...(!useRecurringDebit ? productPatterns.filter(p => productDebitSuggestions.some(s =>
        s.source === "PRODUCT_PATTERN" && p.matchKey === `product:${s.canonicalKey}` && p.targetAccount?.number === s.account)) : []),
      ...contextChoices.flatMap(c => !useRecurringDebit && c.pattern && productDebitSuggestions.some(s =>
        s.source === "CONFIRMED_CONTEXT" && s.context === c.context) ? [c.pattern] : []),
      ...(!useRecurringDebit && currentCanonicalPurchaseLines.length === 0 && safeContextPatternAccount && contextPattern ? [contextPattern] : []),
    ];
    for (const used of reusedPatterns) {
      if (used.id === null) continue; // Historical proof is revalidated below.
      const current = await tx.accountingPattern.findFirst({ where: {
        id: used.id, companyId: document.receipt.companyId, status: "ACTIVE", updatedAt: new Date(used.updatedAt),
      } });
      if (!current) throw new Error("Lærð regla hefur breyst. Endurhlaðið skjalinu.");
    }
    const stillEmpty = await tx.aiDetectedDocumentEntry.count({
      where: { documentId: document.id },
    });
    if (stillEmpty > 0) throw new Error("Bókunarlínur hafa breyst. Endurhlaðið skjalinu.");

    if (ruleSuggestion || settlementHint) {
      if (!user) throw new Error("Innskráning vantar.");
      const preserved = await preserveHistoricalDecisions(tx, document.receipt.companyId, user.id, ruleSuggestion?.used ?? [], settlementHint?.sources);
      if (ruleSuggestion) ruleSuggestion.used = preserved;
    }

    if (!rebuild) await claimDetectedDocumentContentMutation(tx, {
      companyId: document.receipt.companyId,
      receiptId: document.receiptId,
      documentId: document.id,
      expectedRevision: document.contentRevision,
      userId: user?.id ?? null,
      reason: "BOOKING_SUGGESTION_APPLY",
    });

    await tx.aiDetectedDocumentEntry.createMany({ data: suggestedEntries });

    const previousSummary = document.summary ?? "";
    const suggestedDebitTotal = suggestedEntries.reduce(
      (sum, entry) => sum + Number(entry.debit || 0),
      0,
    );
    const suggestedCreditTotal = suggestedEntries.reduce(
      (sum, entry) => sum + Number(entry.credit || 0),
      0,
    );
    const fullyBalancedSuggestion =
      suggestedEntries.every(e => !!e.account.trim()) &&
      Math.abs(suggestedDebitTotal - amount) < 0.01 &&
      Math.abs(suggestedCreditTotal - amount) < 0.01;
    const summaryNote = suggestedEntries.some(e => !e.account)
      ? "Bókunardrög úr lesnum línum. Veldu lykla sem vantar og yfirfarðu VSK-meðferð."
      : ruleSuggestion
      ? `Tillaga úr rekjanlegum reglum bókara án AI. ${ruleSuggestion.vatStatus === "RULE_APPLIED" ? "VSK og frádráttarhlutfall reiknuð af fjárhæðum þessa skjals." : "VSK-meðferð bíður ákvörðunar bókara."}`
      : useRecurringDebit
        ? "Heilt debetsnið endurnýtt úr yfirförnum skjölum með sömu fjárhæðum. VSK-meðferð bíður yfirferðar bókara."
        : "Tillaga að reikningslyklum eftir vörusögu eða kostnaðarflokki. VSK-meðferð bíður ákvörðunar bókara.";
    const provenance = { version: 1, draftRevision: document.contentRevision + 1, roundingPolicy: ISK_ROUNDING_POLICY, method: ruleSuggestion ? "CONFIRMED_DECISIONS" : useRecurringDebit ? "EXACT_TEMPLATE" : "ACCOUNT_HINTS",
      decisions: ruleSuggestion?.used ?? [], recurringSources: recurringTemplate.sources,
      legacyProductDecisions: !ruleSuggestion && !useRecurringDebit ? productDebitSuggestions.map(item => ({
        key: item.canonicalKey, account: item.account, source: item.source, context: item.context,
        contextPatternId: item.source === "CONFIRMED_CONTEXT" ? contextChoices.find(c => c.context === item.context)?.pattern?.id : undefined,
        patterns: item.source === "PRODUCT_PATTERN" ? productPatterns.filter(p =>
          p.matchKey === `product:${item.canonicalKey}` && p.targetAccount?.number === item.account).map(p => ({
            id: p.id, updatedAt: p.updatedAt.toISOString(), evidenceIds: p.evidence.map(e => e.id),
          })) : [],
        historicalDocumentsConsidered: item.source === "REVIEWED_LINE_TEXT" ? priorDocuments.map(p => ({ id: p.id, receiptId: p.receiptId })) : [],
      })) : [],
      settlementHint: settlementHint ? { account: settlementHint.account, paymentVerified: false,
        sources: settlementHint.sources.map(s => ({ documentId: s.documentId, receiptId: s.receiptId, bookAuditId: s.bookAuditId })) } : null,
      settlementSources: !ruleSuggestion && !useRecurringCredit ? paymentMatchedPriorDocuments.map(p => ({ id: p.id, receiptId: p.receiptId })) : [],
      vatStatus: ruleSuggestion?.vatStatus ?? "REQUIRES_REVIEW", balanced: fullyBalancedSuggestion };
    const nextSummary = replaceBookingSuggestionStatus(previousSummary, summaryNote);

    await tx.aiDetectedDocument.update({
      where: { id: document.id },
      data: { summary: nextSummary, extractionMetadata: toPrismaInputJsonValue({
        ...ruleRecord(workingExtractionMetadata), confirmedRuleReuse: provenance,
        ...(ruleSuggestion?.vatDeduction ? { vatDeduction: ruleSuggestion.vatDeduction } :
          ruleRecord(diagnosticExistingMetadata.vatDeduction).source === "CONFIRMED_RULE" ? { vatDeduction: null } : {}),
      }) },
    });

    await tx.auditEvent.create({
      data: {
        companyId: document.receipt.companyId,
        userId: user?.id ?? null,
        entityType: "AiDetectedDocument",
        entityId: document.id,
        action: "APPLY_CONFIRMED_BOOKING_SUGGESTION",
        source: "SYSTEM",
        description:
          "Bókunardrög útbúin án AI-kalls. Staðfest bókaraval nýtt þar sem heimildir leyfa.",
        metadata: {
          deterministicReceiptContext: currentContext,
          deterministicReceiptContextSource: contextSource,
          learnedProductMatchCount,
          purchaseLineCount: currentCanonicalPurchaseLines.length,
          purchaseLines: currentCanonicalPurchaseLines.slice(0, 20).map((line) => ({
            description: line.description,
            quantity: line.quantity,
            lineTotal: line.lineTotal,
          })),
          recurringTemplateEvidenceCount: recurringTemplate.evidenceCount,
          recurringDebitReused: useRecurringDebit,
          recurringCreditReused: useRecurringCredit,
          productLineSuggestionCount: diagnosticMetadata.bookingSuggestionDiagnostic.productSuggestionCount,
          productLineSuggestionSources: productDebitSuggestions.map(
            (item) => item.source,
          ),
          unmatchedProductLines,
          debitAccountNumber,
          creditAccountNumber,
          cardNetwork: currentCard?.network ?? null,
          cardLastFour: currentCard?.lastFour ?? null,
          aiCalled: false,
          confirmedRuleReuse: toPrismaInputJsonValue(provenance),
        },
      },
    });
  };
  if (rebuild) await rebuild.replace(save);
  else await prisma.$transaction(save, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });

  revalidatePath(`/fylgiskjol/${document.receiptId}`);
  return { changed: true, reason: "APPLIED" };
}

  export async function reviewDetectedDocument(documentId: number) {
  const reviewStartedAt = Date.now();
  const operationId = crypto.randomUUID();
  const timings: Record<string, number> = {};
  let lastStageAt = reviewStartedAt;
  const markStage = (stage: string) => {
    const now = Date.now();
    timings[stage] = now - lastStageAt;
    lastStageAt = now;
  };
  const companyId = await requireActiveCompanyReviewBookkeepingAccess();
  const document = await prisma.aiDetectedDocument.findFirst({
    where: {
      id: documentId,
      receipt: { companyId },
    },
    include: {
      receipt: true,
      bookingEntries: true,
      entityLinks: { include: { entity: true } },
    },
  });

  if (!document) {
    throw new Error("Greint fylgiskjal fannst ekki.");

  }

  const user = await getEffectiveUser();
  if (!user) {
    throw new Error("Innskráning er nauðsynleg.");
  }

  if (document.disposedAt || document.disposition) {
    throw new Error("Þetta fylgiskjal hefur þegar verið afgreitt án bókunar.");
  }

  if (document.reviewedAt) {
    throw new Error("Þetta fylgiskjal hefur þegar verið yfirfarið.");
  }

  if (document.duplicateMarkedAt) {
    throw new Error(
      "Skjalið er merkt sem mögulegt tvírit. Staðfesta þarf tvíritið eða hafna tvíteknivísbendingunni áður en venjuleg yfirferð heldur áfram."
    );
  }

  if (needsEnvironmentCheck(document)) throw new Error("Staðfesta þarf rétt bókhaldsumhverfi.");
  if (document.documentRole !== "BOOKABLE" && canDraftBooking(document)) {
    throw new Error("Vistaðu bókunarlínur og dagsetningu áður en þú merkir skjalið yfirfarið.");
  }

  markStage("authorization_and_document");
  if (document.documentRole === "BOOKABLE" || tableRowEvidence(document.extractionMetadata) || excludesInputVat(document.extractionMetadata)) {
    const accounts = await prisma.account.findMany({ where: { companyId, isActive: true }, select: { number: true, entryRole: true, type: true } });
    assertMileageAccounts(document.extractionMetadata, document.bookingEntries, accounts);
    assertTableBookingEntries(document.extractionMetadata, document.bookingEntries, accounts);
    if (document.documentRole === "BOOKABLE") {
      if (!document.date) throw new Error("Vistaðu dagsetningu fyrir yfirferð.");
      const problem = bookingReviewProblem(document.bookingEntries,
        purchaseReviewTotal(document.extractionMetadata, document.totalAmount), new Set(accounts.map(a => a.number)));
      if (problem) throw new Error(problem);
    }
  }
  // Deferred: PDF recovery belongs to learning, not the review commit.
  const prepareLearningMetadata = async () => {
    // Öryggisnet fyrir eldri safnskjöl: ef UI-hydration hefur ekki þegar lesið
    // vörulínurnar, gerum við það deterministic áður en yfirferðin verður að
    // kennsluatviki. Enginn AI-kostnaður fellur til hér.
    let extractionMetadataForLearning = document.extractionMetadata;
    if (
      ruleRecord(document.extractionMetadata).deterministicTemplateId !== financialTemplate &&
      document.pageNumber != null &&
      readCanonicalPurchaseLines(extractionMetadataForLearning).length === 0
    ) {
      try {
        const buffer = await downloadReceiptBuffer(document.receipt);
        const pages = await extractTextPagesFromPdfBuffer(buffer);
        const pageText = pages[document.pageNumber - 1] ?? "";
        const existing =
          receiptSuggestionJsonRecord(extractionMetadataForLearning) ?? {};
        const purchaseLines = extractDeterministicPurchaseLinesForTemplate(
          pageText,
          readDeterministicTemplateId(existing),
        );

        if (purchaseLines.length > 0) {
          const canonicalExtraction =
            receiptSuggestionJsonRecord(existing.canonicalExtraction) ?? {};
          extractionMetadataForLearning = {
            ...existing,
            deterministicReceiptContext:
              readCachedDeterministicReceiptContext(existing) ??
              classifyDeterministicReceiptContext(pageText),
            canonicalExtraction: {
              ...canonicalExtraction,
              // normalizePurchaseLine þrengir unknown-gildi niður í JSON-örugg
              // string/number/boolean/null gildi áður en þau fara í Prisma Json.
              purchaseLines: purchaseLines.map((line, lineIndex) =>
                normalizePurchaseLine(line, lineIndex),
              ),
              purchaseLineParserVersion:
                DETERMINISTIC_RECEIPT_PURCHASE_LINE_VERSION,
            },
          };
        }
      } catch (error) {
        console.error(
          `Mistókst að undirbúa vörulínur fyrir lærdóm document ${document.id}:`,
          error,
        );
      }
    }
    return extractionMetadataForLearning;
  };

  const review = await prisma.$transaction(async (tx) => {
    await lockDocumentIdentityCompany(tx, document.receipt.companyId);
    markStage("transaction_and_company_lock");
    const reviewedAt = new Date();
    const reviewClaim = await tx.aiDetectedDocument.updateMany({
      where: {
        id: documentId,
        contentRevision: document.contentRevision,
        reviewedAt: null,
        approvedAt: null,
        voucherNumber: null,
      },
      data: {
        reviewedAt,
        reviewedContentRevision: document.contentRevision,
      },
    });
    if (reviewClaim.count !== 1) {
      throw new Error(
        "Fylgiskjalið breyttist eftir að það var opnað. Endurhlaðið síðuna og farið yfir nýjustu gögnin.",
      );
    }

    await tx.receipt.update({
      where: {
        id: document.receiptId,
      },
      data: {
        status: "REVIEWED",
      },
    });

    // Staðfest frumskjal með uppbyggðri greiðsluáætlun verður nú varanleg
    // FinancialEvent-skuldbinding með gjalddögum. Þetta bókar ekkert aftur.
    const allowEvent = await allowFinancialEvent(tx, companyId, document);
    if (allowEvent && document.classificationSource !== "MANUAL") {
      await materializeReviewedPaymentSchedule(tx, {
        companyId: document.receipt.companyId,
        receiptId: document.receiptId,
        document,
      });
    }

    if (allowEvent) await materializeReviewedFinancialDocument(tx, {
      companyId: document.receipt.companyId,
      receiptId: document.receiptId,
      document: ruleRecord(document.extractionMetadata).deterministicTemplateId === financialTemplate
        ? { ...document, entityLinks: await tx.documentEntityLink.findMany({where:{documentId},include:{entity:true}}) }
        : document,
    });

    markStage("review_and_financial_materialization");
    const audit = await tx.auditEvent.create({
      data: {
        companyId, userId: user.id,
        entityType: "AiDetectedDocument", entityId: document.id,
        parentEntityType: "Receipt", parentEntityId: document.receiptId,
        action: "REVIEW_DETECTED_DOCUMENT", source: "USER",
        description: "Bókari staðfesti yfirferð fylgiskjals. Aukavinnsla lærdóms bíður sérvinnslu.",
        metadata: { operationId, contentRevision: document.contentRevision,
          reviewedAt: reviewedAt.toISOString(), learningStatus: "PENDING" },
      },
      select: { id: true },
    });
    markStage("review_audit");
    return { reviewedAt, auditId: audit.id };
  }).catch((error: unknown) => {
    console.error("[GLÖGGT PERF][review] failed", {
      operationId, companyId, receiptId: document.receiptId, documentId, userId: user.id,
      durationMs: Date.now() - reviewStartedAt, timings, error,
    });
    throw error;
  });
  console.info("[GLÖGGT PERF][review] committed", {
    operationId, receiptId: document.receiptId, documentId,
    durationMs: Date.now() - reviewStartedAt, timings, auditId: review.auditId,
  });

  // Auxiliary work cannot roll back review. The durable review audit also
  // records pending work if the hosting process stops before after() finishes.
  const recordLearningOutcome = async (status: "FAILED" | "SKIPPED", error?: unknown) => {
    const errorCode = error && typeof error === "object" && "code" in error
      ? String(error.code) : null;
    const errorMessage = error instanceof Error ? error.message.slice(0, 1500) : null;
    await prisma.auditEvent.create({ data: {
      companyId, userId: user.id,
      entityType: "AiDetectedDocument", entityId: documentId,
      parentEntityType: "Receipt", parentEntityId: document.receiptId,
      action: `REVIEW_LEARNING_${status}`, source: "SYSTEM",
      description: status === "FAILED"
        ? "Aukavinnsla lærdóms mistókst. Staðfest yfirferð er áfram varðveitt."
        : "Aukavinnslu lærdóms sleppt þar sem yfirferð eða efni skjals hefur breyst.",
      metadata: { operationId, reviewAuditId: review.auditId,
        contentRevision: document.contentRevision, errorCode, errorMessage },
    } });
  };
  const runLearning = async () => {
    const learningStartedAt = Date.now();
    try {
      const extractionMetadataForLearning = await prepareLearningMetadata();
      const completed = await prisma.$transaction(async (tx) => {
        // Read the reviewed revision without holding a document/company write
        // lock: auxiliary work must not block the next bookkeeping action.
        // Serializable isolation protects concurrent learning counters/outcomes.
        const currentReview = await tx.aiDetectedDocument.findFirst({
          where: {
            id: documentId, receiptId: document.receiptId, receipt: { companyId },
            contentRevision: document.contentRevision,
            reviewedContentRevision: document.contentRevision,
            reviewedAt: review.reviewedAt, disposedAt: null, disposition: null,
            duplicateMarkedAt: null,
          },
          select: { id: true },
        });
        if (!currentReview) return false;
        const existing = await tx.auditEvent.findFirst({
          where: { companyId, entityType: "AiDetectedDocument", entityId: documentId,
            action: "REVIEW_LEARNING_COMPLETED",
            metadata: { path: ["reviewAuditId"], equals: review.auditId } },
          select: { id: true },
        });
        if (existing) return true;
        // Recovered PDF lines are an input to this learning attempt only.
        // Do not mutate canonical document data from background processing.
        await learnConfirmedAccountSelectionPatterns(tx, {
          companyId, userId: user.id, receiptId: document.receiptId,
          document: { id: document.id, merchantName: document.merchantName, documentType: document.documentType },
          extractionMetadata: extractionMetadataForLearning,
          bookingEntries: document.bookingEntries.map((entry) => ({
            account: entry.account, text: entry.text, debit: entry.debit, credit: entry.credit,
          })),
        });
        const decisionCount = await learnReviewedRules(tx, {
          companyId, documentId, userId: user.id, reviewAuditId: review.auditId,
        });
        const productLearning = await learnGlobalProductKnowledgeFromReview(tx, {
          companyId, userId: user.id, receiptId: document.receiptId, documentId,
          extractionMetadata: extractionMetadataForLearning,
          bookingEntries: document.bookingEntries.map((entry) => ({
            account: entry.account, debit: entry.debit, credit: entry.credit,
          })),
        });
        await tx.auditEvent.create({ data: {
          companyId, userId: user.id,
          entityType: "AiDetectedDocument", entityId: documentId,
          parentEntityType: "Receipt", parentEntityId: document.receiptId,
          action: "REVIEW_LEARNING_COMPLETED", source: "SYSTEM",
          description: "Aukavinnslu lærdóms eftir staðfesta yfirferð lokið.",
          metadata: { operationId, reviewAuditId: review.auditId,
            contentRevision: document.contentRevision, learnedProductCount: productLearning.learned, decisionCount },
        } });
        return true;
      }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
      if (!completed) await recordLearningOutcome("SKIPPED");
      console.info("[GLÖGGT PERF][review-learning] finished", {
        operationId, documentId, durationMs: Date.now() - learningStartedAt,
        status: completed ? "COMPLETED" : "SKIPPED",
      });
    } catch (error) {
      console.error("[GLÖGGT PERF][review-learning] failed", {
        operationId, documentId, durationMs: Date.now() - learningStartedAt, error,
      });
      await recordLearningOutcome("FAILED", error).catch((auditError) => {
        console.error("Review learning failure audit could not be saved", {
          operationId, documentId, reviewAuditId: review.auditId, auditError,
        });
      });
    }
  };
  try {
    after(runLearning);
  } catch (error) {
    console.error("Review learning could not be scheduled", { operationId, documentId, error });
    await recordLearningOutcome("FAILED", error).catch((auditError) => {
      console.error("Review learning failure audit could not be saved", { operationId, auditError });
    });
  }

  revalidatePath(`/fylgiskjol/${document.receiptId}`);
  revalidatePath("/fylgiskjol");
  revalidatePath("/");
}



export async function continueLegacyDetectedDocumentWithManualDraft(
  documentId: number,
  input: {
    account: string;
    text: string;
    amount: number;
    side: "DEBIT" | "CREDIT";
  },
) {
  const document = await prisma.aiDetectedDocument.findUnique({
    where: { id: documentId },
    include: {
      receipt: true,
      bookingEntries: true,
    },
  });

  if (!document) {
    throw new Error("Greint fylgiskjal fannst ekki.");
  }

  await requireCompanyBookAccess(document.receipt.companyId);

  const user = await getEffectiveUser();
  if (!user) {
    throw new Error("Innskráning er nauðsynleg.");
  }

  const isLegacyEnvironmentReview =
    document.documentRole === "REVIEW" &&
    document.documentType === "ACCOUNTING_DOCUMENT";

  if (!isLegacyEnvironmentReview) {
    throw new Error("Þetta skjal er ekki eldri umhverfisgreining sem þarf handvirkt framhald.");
  }

  const environmentConfirmedAt = document.environmentConfirmedAt;
  if (!environmentConfirmedAt) {
    throw new Error("Staðfesta þarf fyrst að skjalið tilheyri þessu bókhaldsumhverfi.");
  }

  if (
    document.reviewedAt ||
    document.approvedAt ||
    document.voucherNumber != null ||
    document.disposedAt ||
    document.disposition ||
    document.duplicateMarkedAt
  ) {
    throw new Error("Ekki er hægt að breyta þessu fylgiskjali í handvirk bókunardrög.");
  }

  if (document.bookingEntries.length > 0) {
    throw new Error("Bókunarlínur eru þegar til á skjalinu.");
  }

  const accountNumber = input.account.trim();
  const bookingText = input.text.trim();
  const amount = Number(input.amount);
  const side = input.side === "CREDIT" ? "CREDIT" : "DEBIT";

  if (!accountNumber) {
    throw new Error("Velja þarf reikningslykil.");
  }
  if (!bookingText) {
    throw new Error("Skrá þarf skýran bókunartexta.");
  }
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new Error("Fjárhæð þarf að vera stærri en 0.");
  }

  const account = await prisma.account.findFirst({
    where: {
      companyId: document.receipt.companyId,
      number: accountNumber,
      isActive: true,
    },
    select: {
      id: true,
      number: true,
      name: true,
    },
  });

  if (!account) {
    throw new Error("Valinn reikningslykill fannst ekki hjá þessu fyrirtæki.");
  }

  await prisma.$transaction(async (tx) => {
    await claimDetectedDocumentContentMutation(tx, {
      companyId: document.receipt.companyId,
      receiptId: document.receiptId,
      documentId: document.id,
      expectedRevision: document.contentRevision,
      userId: user.id,
      reason: "LEGACY_MANUAL_DRAFT",
    });

    await tx.aiDetectedDocument.update({
      where: { id: document.id },
      data: {
        documentRole: "BOOKABLE",
      },
    });

    await tx.aiDetectedDocumentEntry.create({
      data: {
        documentId: document.id,
        account: account.number,
        text: bookingText,
        debit: side === "DEBIT" ? amount : 0,
        credit: side === "CREDIT" ? amount : 0,
      },
    });

    await tx.auditEvent.create({
      data: {
        companyId: document.receipt.companyId,
        userId: user.id,
        entityType: "AiDetectedDocument",
        entityId: document.id,
        action: "CONTINUE_LEGACY_DOCUMENT_WITH_MANUAL_DRAFT",
        source: "USER",
        description:
          "Eldri umhverfisgreining færð áfram í handvirk bókunardrög án nýs AI-lesturs.",
        beforeData: {
          documentRole: document.documentRole,
          bookingEntryCount: document.bookingEntries.length,
        },
        afterData: {
          documentRole: "BOOKABLE",
          bookingEntry: {
            account: account.number,
            accountName: account.name,
            text: bookingText,
            debit: side === "DEBIT" ? amount : 0,
            credit: side === "CREDIT" ? amount : 0,
          },
        },
        metadata: {
          aiCalled: false,
          environmentConfirmedAt: environmentConfirmedAt.toISOString(),
          environmentConfirmationReason: document.environmentConfirmationReason,
          legacyEnvironmentReview: true,
          settlementAccountGuessed: false,
        },
      },
    });
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });

  revalidatePath(`/fylgiskjol/${document.receiptId}`);
  revalidatePath("/fylgiskjol");
}

export async function updateDetectedDocumentMerchant(
  documentId: number,
  merchantName: string,
) {
  const document = await prisma.aiDetectedDocument.findUnique({
    where: { id: documentId },
    include: {
      receipt: {
        include: {
          aiDetectedDocuments: {
            select: { id: true },
          },
        },
      },
    },
  });

  if (!document) {
    throw new Error("Greint fylgiskjal fannst ekki.");
  }

  await requireCompanyBookAccess(document.receipt.companyId);

  const user = await getEffectiveUser();
  if (!user) {
    throw new Error("Innskráning er nauðsynleg.");
  }

  if (document.approvedAt || document.voucherNumber != null || document.disposedAt) {
    throw new Error("Ekki er hægt að leiðrétta söluaðila eftir endanlega afgreiðslu fylgiskjals.");
  }

  const nextMerchantName = merchantName.replace(/\s+/g, " ").trim();
  if (!nextMerchantName) {
    throw new Error("Skrá þarf söluaðila.");
  }
  if (nextMerchantName.length > 160) {
    throw new Error("Nafn söluaðila er of langt.");
  }

  const previousMerchantName = document.merchantName?.trim() || null;
  if (previousMerchantName === nextMerchantName) {
    return;
  }

  const updateReceiptIdentity = document.receipt.aiDetectedDocuments.length === 1;
  const previousMerchantKennitala = document.merchantKennitala;
  const reviewWasInvalidated = document.reviewedAt !== null;

  await prisma.$transaction(async (tx) => {
    await claimDetectedDocumentContentMutation(tx, {
      companyId: document.receipt.companyId,
      receiptId: document.receiptId,
      documentId: document.id,
      expectedRevision: document.contentRevision,
      userId: user.id,
      reason: "MERCHANT_CORRECTION",
    });

    await tx.aiDetectedDocument.update({
      where: { id: document.id },
      data: {
        merchantName: nextMerchantName,
        // Þegar nafn útgefanda er leiðrétt handvirkt má ekki halda kennitölu
        // sem kom úr eldri AI/OCR-auðkenningu nema hún sé staðfest sérstaklega.
        merchantKennitala: null,
        // Merkingin "yfirfarið" á ekki að lifa sjálfkrafa eftir breytingu á
        // auðkenni seljanda. Notandi staðfestir skjalið aftur eftir leiðréttingu.
        reviewedAt: null,
        reviewedContentRevision: null,
      },
    });

    if (updateReceiptIdentity) {
      await tx.receipt.update({
        where: { id: document.receiptId },
        data: {
          merchantName: nextMerchantName,
          merchantKennitala: null,
        },
      });
    }

    await tx.auditEvent.create({
      data: {
        companyId: document.receipt.companyId,
        userId: user.id,
        entityType: "AiDetectedDocument",
        entityId: document.id,
        parentEntityType: "Receipt",
        parentEntityId: document.receiptId,
        action: "CORRECT_DETECTED_DOCUMENT_MERCHANT",
        source: "USER",
        description: "Söluaðili leiðréttur handvirkt út frá frumskjali.",
        beforeData: {
          merchantName: previousMerchantName,
          merchantKennitala: previousMerchantKennitala,
          reviewedAt: document.reviewedAt?.toISOString() ?? null,
        },
        afterData: {
          merchantName: nextMerchantName,
          merchantKennitala: null,
          reviewedAt: null,
        },
        metadata: {
          aiCalled: false,
          receiptIdentityUpdated: updateReceiptIdentity,
          reviewInvalidated: reviewWasInvalidated,
          learningEffect: "MERCHANT_IDENTITY_CORRECTION",
        },
      },
    });
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });

  revalidatePath(`/fylgiskjol/${document.receiptId}`);
  revalidatePath("/fylgiskjol");
}

export async function confirmDetectedDocumentEnvironment(
  documentId: number,
  reason: string
) {
  const document = await prisma.aiDetectedDocument.findUnique({
    where: { id: documentId },
    include: { receipt: true },
  });

  if (!document) {
    throw new Error("Greint fylgiskjal fannst ekki.");
  }

  await requireCompanyBookAccess(document.receipt.companyId);

  const user = await getEffectiveUser();
  if (!user) {
    throw new Error("Innskráning er nauðsynleg.");
  }

  if (document.disposedAt || document.disposition) {
    throw new Error("Þetta fylgiskjal hefur þegar verið endanlega afgreitt.");
  }

  const isLegacyEnvironmentReview =
    document.documentRole === "REVIEW" &&
    document.documentType === "ACCOUNTING_DOCUMENT";

  if (!document.environmentReviewRequired && !isLegacyEnvironmentReview) {
    throw new Error("Þetta skjal bíður ekki staðfestingar á bókhaldsumhverfi.");
  }

  const cleanReason = reason.trim();
  if (cleanReason.length < 3) {
    throw new Error("Skrá þarf stutta skýringu á því hvers vegna skjalið tilheyrir þessu umhverfi.");
  }

  const confirmedAt = new Date();

  await prisma.$transaction(async (tx) => {
    await tx.aiDetectedDocument.update({
      where: { id: document.id },
      data: {
        environmentConfirmedAt: confirmedAt,
        environmentConfirmedById: user.id,
        environmentConfirmationReason: cleanReason,
      },
    });

    await tx.auditEvent.create({
      data: {
        companyId: document.receipt.companyId,
        userId: user.id,
        entityType: "Receipt",
        entityId: document.receiptId,
        action: "CONFIRM_DOCUMENT_ENVIRONMENT",
        parentEntityType: "AiDetectedDocument",
        parentEntityId: document.id,
        source: "USER",
        description: "Staðfest að fylgiskjal tilheyri þessu umhverfi þrátt fyrir viðvörun.",
        afterData: {
          environmentConfirmedAt: confirmedAt.toISOString(),
          environmentConfirmedById: user.id,
          environmentConfirmationReason: cleanReason,
        },
        metadata: {
          detectedDocumentId: document.id,
          receiptId: document.receiptId,
          merchantName: document.merchantName,
          receiptNumber: document.receiptNumber,
          documentDate: document.date?.toISOString() ?? null,
          totalAmount: document.totalAmount,
          reason: cleanReason,
          environmentReviewRequired: document.environmentReviewRequired,
          environmentReviewReason: document.environmentReviewReason,
          learningEffect: "NONE",
        },
      },
    });
  });

  revalidatePath(`/fylgiskjol/${document.receiptId}`);
  revalidatePath("/fylgiskjol");
}

export async function markDetectedDocumentOutsideBusiness(
  documentId: number,
  reason: string
) {
  return finalizeDetectedDocumentWithoutBooking(
    documentId,
    "OUTSIDE_BUSINESS",
    reason
  );
}

export async function retainDetectedDocumentForInsight(
  documentId: number,
  reason = "Varðveitt sem hluti af Innsýn án bókunar."
) {
  return finalizeDetectedDocumentWithoutBooking(
    documentId,
    "INSIGHT_ONLY",
    reason
  );
}

export async function resolveDetectedDocumentAsSupporting(
  documentId: number,
  reason = "Afgreitt sem stuðningsskjal við annan fjárhagsatburð."
) {
  return finalizeDetectedDocumentWithoutBooking(
    documentId,
    "SUPPORTING_RESOLVED",
    reason
  );
}

async function finalizeDetectedDocumentWithoutBooking(
  documentId: number,
  disposition:
    | "OUTSIDE_BUSINESS"
    | "INSIGHT_ONLY"
    | "SUPPORTING_RESOLVED"
    | "DUPLICATE_RESOLVED",
  reason: string
) {
  const document = await prisma.aiDetectedDocument.findUnique({
    where: { id: documentId },
    include: { receipt: true },
  });

  if (!document) {
    throw new Error("Greint fylgiskjal fannst ekki.");
  }

  await requireCompanyBookAccess(document.receipt.companyId);

  const user = await getEffectiveUser();
  if (!user) {
    throw new Error("Innskráning er nauðsynleg.");
  }

  if (disposition === "INSIGHT_ONLY" && await requireActiveCompanyBookAccess() !== document.receipt.companyId) {
    throw new Error("Virkt fyrirtæki hefur breyst.");
  }
  const cleanReason = reason.trim();
  if (cleanReason.length < 3) {
    throw new Error("Skrá þarf stutta skýringu á afgreiðslu skjalsins.");
  }

  if (document.approvedAt || document.voucherNumber != null) {
    throw new Error("Ekki er hægt að afgreiða bókfært fylgiskjal án bókunar.");
  }

  if (document.disposedAt || document.disposition) {
    throw new Error("Þetta fylgiskjal hefur þegar verið endanlega afgreitt.");
  }

  const disposedAt = new Date();
  const action =
    disposition === "INSIGHT_ONLY"
      ? "RETAIN_FOR_INSIGHT"
      : disposition === "SUPPORTING_RESOLVED"
        ? "RESOLVE_SUPPORTING_DOCUMENT"
        : disposition === "DUPLICATE_RESOLVED"
          ? "CONFIRM_DUPLICATE_DOCUMENT"
          : "MARK_OUTSIDE_BUSINESS";
  const description =
    disposition === "INSIGHT_ONLY"
      ? "Fylgiskjal varðveitt fyrir Innsýn án bókunar."
      : disposition === "SUPPORTING_RESOLVED"
        ? "Fylgiskjal afgreitt sem stuðningsskjal án sjálfstæðrar bókunar."
        : disposition === "DUPLICATE_RESOLVED"
          ? "Tvírit staðfest og afgreitt án nýrrar bókunar."
          : "Fylgiskjal afgreitt án bókunar – utan atvinnurekstrarbókhalds.";

  await prisma.$transaction(async (tx) => {
    if (disposition === "INSIGHT_ONLY") {
      await lockDocumentIdentityCompany(tx, document.receipt.companyId);
      const current = await tx.aiDetectedDocument.findFirst({
        where: {
          id: document.id, receipt: { companyId: document.receipt.companyId },
          contentRevision: document.contentRevision, reviewedAt: null,
          approvedAt: null, voucherNumber: null, disposition: null, disposedAt: null,
          duplicateMarkedAt: null, financialEventLinks: { none: { role: { in: ["PRIMARY","STALE_PRIMARY"] } } },
        },
        select: { insightMode: true },
      });
      if (!current) throw new Error("Staða skjals leyfir ekki varðveislu án bókunar. Athugaðu yfirferð og tvírit.");
      if (current.insightMode !== "RECEIPT_DERIVED" && current.insightMode !== "DEEP_AI") {
        await persistDerivedInTransaction(tx, document.id);
      }
    }
    if (disposition === "DUPLICATE_RESOLVED") {
      // Tvírit má ekki tvítelja staðreyndir eða entity-tengingar í Innsýn.
      await tx.insightFact.deleteMany({
        where: {
          companyId: document.receipt.companyId,
          documentId: document.id,
        },
      });

      await tx.documentEntityLink.deleteMany({
        where: {
          documentId: document.id,
        },
      });
    }

    await tx.aiDetectedDocument.update({
      where: { id: document.id },
      data: {
        disposition,
        dispositionReason: cleanReason,
        disposedAt,
        disposedById: user.id,
        reviewedAt: document.reviewedAt ?? disposedAt,
      },
    });

    await tx.auditEvent.create({
      data: {
        companyId: document.receipt.companyId,
        userId: user.id,
        entityType: "Receipt",
        entityId: document.receiptId,
        action,
        parentEntityType: "AiDetectedDocument",
        parentEntityId: document.id,
        source: "USER",
        description,
        afterData: {
          disposition,
          dispositionReason: cleanReason,
          disposedAt: disposedAt.toISOString(),
          disposedById: user.id,
        },
        metadata: {
          detectedDocumentId: document.id,
          receiptId: document.receiptId,
          merchantName: document.merchantName,
          receiptNumber: document.receiptNumber,
          documentDate: document.date?.toISOString() ?? null,
          totalAmount: document.totalAmount,
          documentType: document.documentType,
          documentRole: document.documentRole,
          reason: cleanReason,
          duplicateOfDocumentId: document.duplicateOfDocumentId,
          duplicateVoucherNumber: document.duplicateVoucherNumber,
        },
      },
    });

    const remainingUnresolved = await tx.aiDetectedDocument.count({
      where: {
        receiptId: document.receiptId,
        approvedAt: null,
        disposedAt: null,
        id: { not: document.id },
      },
    });

    if (remainingUnresolved === 0) {
      const approvedCount = await tx.aiDetectedDocument.count({
        where: {
          receiptId: document.receiptId,
          approvedAt: { not: null },
        },
      });

      await tx.receipt.update({
        where: { id: document.receiptId },
        data: { status: approvedCount > 0 ? "APPROVED" : "NOT_BOOKED" },
      });
    }
  });

  revalidatePath(`/fylgiskjol/${document.receiptId}`);
  revalidatePath("/fylgiskjol");
  revalidatePath("/innsyn");
  revalidatePath("/");
}

export async function confirmDetectedDocumentDuplicate(
  documentId: number
) {
  const document = await prisma.aiDetectedDocument.findUnique({
    where: { id: documentId },
    include: { receipt: true },
  });

  if (!document) {
    throw new Error("Greint fylgiskjal fannst ekki.");
  }

  await requireCompanyBookAccess(document.receipt.companyId);

  if (document.approvedAt || document.voucherNumber != null) {
    throw new Error("Bókað fylgiskjal getur ekki verið afgreitt sem tvírit.");
  }

  if (document.disposedAt || document.disposition) {
    throw new Error("Þetta fylgiskjal hefur þegar verið endanlega afgreitt.");
  }

  if (
    !document.duplicateMarkedAt ||
    !document.duplicateOfDocumentId ||
    !document.duplicateVoucherNumber
  ) {
    throw new Error("Skjalið er ekki merkt með fullnægjandi tvíteknivísbendingu.");
  }

  const original = await prisma.aiDetectedDocument.findFirst({
    where: {
      id: document.duplicateOfDocumentId,
      receipt: {
        companyId: document.receipt.companyId,
      },
    },
    select: {
      id: true,
      approvedAt: true,
      voucherNumber: true,
    },
  });

  if (
    !original ||
    original.voucherNumber !== document.duplicateVoucherNumber ||
    (original.approvedAt === null && original.voucherNumber === null)
  ) {
    throw new Error(
      "Upprunalega bókaða fylgiskjalið fannst ekki eða tengingin er ekki lengur gild."
    );
  }

  return finalizeDetectedDocumentWithoutBooking(
    documentId,
    "DUPLICATE_RESOLVED",
    `Tvírit af bókuðu fylgiskjali ${document.duplicateVoucherNumber}.`
  );
}

export async function rejectDetectedDocumentDuplicate(
  documentId: number
) {
  const document = await prisma.aiDetectedDocument.findUnique({
    where: { id: documentId },
    include: { receipt: true },
  });

  if (!document) {
    throw new Error("Greint fylgiskjal fannst ekki.");
  }

  await requireCompanyBookAccess(document.receipt.companyId);

  const user = await getEffectiveUser();
  if (!user) {
    throw new Error("Innskráning er nauðsynleg.");
  }

  if (document.approvedAt || document.voucherNumber != null) {
    throw new Error("Ekki er hægt að hafna tvíteknivísbendingu á bókuðu fylgiskjali.");
  }

  if (document.disposedAt || document.disposition) {
    throw new Error("Þetta fylgiskjal hefur þegar verið endanlega afgreitt.");
  }

  if (!document.duplicateMarkedAt) {
    throw new Error("Skjalið er ekki merkt sem mögulegt tvírit.");
  }

  const beforeData = {
    duplicateMarkedAt: document.duplicateMarkedAt.toISOString(),
    duplicateOfDocumentId: document.duplicateOfDocumentId,
    duplicateVoucherNumber: document.duplicateVoucherNumber,
  };

  await prisma.$transaction(async (tx) => {
    await tx.aiDetectedDocument.update({
      where: { id: document.id },
      data: {
        duplicateMarkedAt: null,
        duplicateOfDocumentId: null,
        duplicateVoucherNumber: null,
      },
    });

    await tx.auditEvent.create({
      data: {
        companyId: document.receipt.companyId,
        userId: user.id,
        entityType: "Receipt",
        entityId: document.receiptId,
        action: "REJECT_DUPLICATE_DOCUMENT_MATCH",
        parentEntityType: "AiDetectedDocument",
        parentEntityId: document.id,
        source: "USER",
        description:
          "Notandi hafnaði tvíteknivísbendingu og skjalið fer aftur í venjulegt yfirferðarflæði.",
        beforeData,
        afterData: {
          duplicateMarkedAt: null,
          duplicateOfDocumentId: null,
          duplicateVoucherNumber: null,
        },
        metadata: {
          detectedDocumentId: document.id,
          receiptId: document.receiptId,
          learningEffect: "NONE",
        },
      },
    });
  });

  // Endurbyggjum aðeins ódýrar, þegar lesnar Innsýn-staðreyndir.
  // Engin ný AI-lestur er ræstur við höfnun á tvíteknivísbendingu.
  try {
    await persistReceiptDerivedInsight(document.id);
  } catch (error) {
    console.error(
      `Ekki tókst að endurbyggja receipt-derived Innsýn fyrir document ${document.id}:`,
      error
    );
  }

  revalidatePath(`/fylgiskjol/${document.receiptId}`);
  revalidatePath("/fylgiskjol");
  revalidatePath("/innsyn");
  revalidatePath("/");
}

export async function markDetectedDocumentDuplicate(
  documentId: number,
  duplicateOfDocumentId: number,
  duplicateVoucherNumber: number
) {
  const companyId = await requireActiveCompanyReviewBookkeepingAccess();
  if (documentId === duplicateOfDocumentId) {
    throw new Error("Fylgiskjal getur ekki verið tvírit af sjálfu sér.");
  }

  const [document, duplicateOfDocument] = await Promise.all([
    prisma.aiDetectedDocument.findFirst({
      where: { id: documentId, receipt: { companyId } },
      select: { id: true, receiptId: true },
    }),
    prisma.aiDetectedDocument.findFirst({
      where: { id: duplicateOfDocumentId, receipt: { companyId } },
      select: { id: true, voucherNumber: true },
    }),
  ]);

  if (!document) {
    throw new Error("Greint fylgiskjal fannst ekki.");
  }
  if (!duplicateOfDocument || duplicateOfDocument.voucherNumber !== duplicateVoucherNumber) {
    throw new Error("Bókaða fylgiskjalið sem á að merkja sem frumrit fannst ekki.");
  }

  await prisma.aiDetectedDocument.update({
    where: { id: documentId },
    data: {
      duplicateOfDocumentId,
      duplicateVoucherNumber,
      duplicateMarkedAt: new Date(),
    },
  });

  try {
    await persistReceiptDerivedInsight(document.id);
  } catch (error) {
    console.error(
      `Ekki tókst að hreinsa receipt-derived Innsýn fyrir tvírit document ${document.id}:`,
      error
    );
  }

  revalidatePath(`/fylgiskjol/${document.receiptId}`);
  revalidatePath("/fylgiskjol");
  revalidatePath("/innsyn");
}


function normalizeAccountingPatternPart(value: string | null | undefined) {
  return (value ?? "")
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/\s+/g, "_");
}

function buildCompanyDocumentPatternKey(document: {
  merchantName?: string | null;
  documentType?: string | null;
}) {
  const merchant = normalizeAccountingPatternPart(document.merchantName);
  const documentType = normalizeAccountingPatternPart(document.documentType);

  if (!merchant) {
    return null;
  }

  if (!documentType) {
    return `merchant:${merchant}`;
  }

  return `merchant:${merchant}|documentType:${documentType}`;
}

async function learnConfirmedAccountSelectionPatterns(
  tx: any,
  params: {
    companyId: number;
    userId: number;
    receiptId: number;
    document: {
      id: number;
      merchantName?: string | null;
      documentType?: string | null;
    };
    extractionMetadata: unknown;
    bookingEntries: {
      account: string;
      text: string;
      debit: number;
      credit: number;
    }[];
  }
) {
  const {
    companyId,
    userId,
    receiptId,
    document,
    extractionMetadata,
    bookingEntries,
  } = params;

  if (bookingEntries.length === 0) return;

  const merchantMatchKey = buildCompanyDocumentPatternKey(document);
  const accountNumbers = [
    ...new Set(
      bookingEntries
        .map((entry) => entry.account.trim())
        .filter(Boolean)
    ),
  ];

  if (accountNumbers.length === 0) return;

  const accounts = await tx.account.findMany({
    where: {
      companyId,
      number: { in: accountNumbers },
      isActive: true,
    },
    select: {
      id: true,
      number: true,
      name: true,
      type: true,
      entryRole: true,
    },
  });

  const accountByNumber = new Map(
    accounts.map((account: any) => [account.number, account])
  );

  const candidates: {
    decisionRole: string;
    targetAccount: any;
    bookingEntry: {
      account: string;
      text: string;
      debit: number;
      credit: number;
    };
  }[] = [];

  for (const entry of bookingEntries) {
    const account = accountByNumber.get(entry.account) as any;
    if (!account) continue;

    let decisionRole: string | null = null;

    if (
      account.type === "BANK" ||
      account.type === "CASH" ||
      account.type === "ACCOUNTS_PAYABLE" ||
      account.entryRole === "BANK" ||
      account.entryRole === "PAYMENT"
    ) {
      decisionRole = "SETTLEMENT_ACCOUNT";
    } else if (
      account.type === "FINANCE_EXPENSE" ||
      account.entryRole === "FINANCE_EXPENSE"
    ) {
      decisionRole = "FINANCE_EXPENSE_ACCOUNT";
    } else if (
      account.type === "EXPENSE" ||
      account.entryRole === "EXPENSE"
    ) {
      decisionRole = "EXPENSE_ACCOUNT";
    } else if (
      account.type === "REVENUE" ||
      account.entryRole === "REVENUE"
    ) {
      decisionRole = "REVENUE_ACCOUNT";
    }

    if (!decisionRole) continue;

    candidates.push({
      decisionRole,
      targetAccount: account,
      bookingEntry: entry,
    });
  }

  const targetsByRole = new Map<string, Set<number>>();
  for (const candidate of candidates) {
    const ids = targetsByRole.get(candidate.decisionRole) ?? new Set<number>();
    ids.add(candidate.targetAccount.id);
    targetsByRole.set(candidate.decisionRole, ids);
  }

  const expenseCandidates = candidates.filter(
    (candidate) => candidate.decisionRole === "EXPENSE_ACCOUNT",
  );
  const singleExpenseTeacher =
    canTeachAllCostLines(bookingEntries, accounts) &&
    (targetsByRole.get("EXPENSE_ACCOUNT")?.size ?? 0) === 1
      ? expenseCandidates[0] ?? null
      : null;

  const purchaseLines = readCanonicalPurchaseLines(extractionMetadata);
  const purchaseLineCandidates = purchaseLines
    .map((line) => ({
      line,
      canonicalKey: buildGlobalProductCanonicalKey(line.description),
    }))
    .filter(
      (item): item is {
        line: (typeof purchaseLines)[number];
        canonicalKey: string;
      } => Boolean(item.canonicalKey),
    );

  for (const candidate of candidates) {
    const patternSpecs: Array<{
      matchKey: string;
      matchData: Record<string, unknown>;
    }> = [];

    // Merchant-level mynstur má aðeins lærast þegar EINN reikningur hefur
    // verið staðfestur fyrir þetta decisionRole. Blandaðar kvittanir mega ekki
    // láta síðustu línuna skrifa yfir fyrri línur á sama merchant-mynstri.
    if (
      merchantMatchKey &&
      (targetsByRole.get(candidate.decisionRole)?.size ?? 0) === 1
    ) {
      patternSpecs.push({
        matchKey: merchantMatchKey,
        matchData: {
          merchantName: document.merchantName ?? null,
          documentType: document.documentType ?? null,
          matchBasis: "MERCHANT_DOCUMENT_TYPE",
        },
      });
    }

    if (["EXPENSE_ACCOUNT", "FINANCE_EXPENSE_ACCOUNT"].includes(candidate.decisionRole)) {
      const bookingTextKey = buildGlobalProductCanonicalKey(
        candidate.bookingEntry.text ?? "",
      );
      const matchingLines = purchaseLineCandidates.filter(({ canonicalKey }) => {
        if (bookingTextKey && bookingTextKey === canonicalKey) return true;
        // Equal money is not product identity, especially on mixed expense documents.
        return false;
      });

      // Ef bókari hefur staðfest ALLAN kostnað skjalsins á einn og sama
      // kostnaðarreikning má hver raunveruleg vörulína á skjalinu læra þann
      // fyrirtækjasértæka reikning. Þetta er sérstaklega gagnlegt fyrir
      // endurteknar vörur hjá sama söluaðila. Við gerum þetta aðeins einu
      // sinni fyrir skjalið og aðeins þegar
      // nákvæmlega einn EXPENSE-reikningur hefur verið staðfestur.
      //
      // Ef bókunin er blönduð yfir fleiri kostnaðarreikninga fellur kerfið
      // aftur í stranga 1:1 tengingu með texta eða fjárhæð hér fyrir neðan.
      if (singleExpenseTeacher === candidate) {
        for (const matched of purchaseLineCandidates) {
          patternSpecs.push({
            matchKey: `product:${matched.canonicalKey}`,
            matchData: {
              productCanonicalKey: matched.canonicalKey,
              observedText: matched.line.description,
              matchBasis: "CONFIRMED_SINGLE_EXPENSE_ACCOUNT_DOCUMENT",
            },
          });
        }
      } else if (!singleExpenseTeacher && matchingLines.length === 1) {
        // Lærum línusértæka mapping aðeins ef tengingin er ótvíræð. Þetta er
        // fyrirtækjasértækt: varan má vera global knowledge, en reikningslykillinn
        // lekur aldrei yfir í annað fyrirtæki.
        const matched = matchingLines[0];
        patternSpecs.push({
          matchKey: `product:${matched.canonicalKey}`,
          matchData: {
            productCanonicalKey: matched.canonicalKey,
            observedText: matched.line.description,
            matchBasis: "CONFIRMED_PRODUCT_TEXT",
          },
        });
      }

      const semanticContext = inferReceiptContextFromAccount(candidate.targetAccount);
      if (semanticContext !== "UNKNOWN") {
        patternSpecs.push({
          matchKey: `context:${semanticContext}`,
          matchData: {
            semanticContext,
            matchBasis: "CONFIRMED_TRANSACTION_CONTEXT",
          },
        });
      }
    }

    for (const spec of patternSpecs) {
      const existingPattern = await tx.accountingPattern.findUnique({
        where: {
          companyId_patternType_decisionRole_matchKey: {
            companyId,
            patternType: "ACCOUNT_SELECTION",
            decisionRole: candidate.decisionRole,
            matchKey: spec.matchKey,
          },
        },
      });

      // Preserve legacy blanket assignments (including their evidence) for
      // explicit bookkeeper disposition; never silently repair or reactivate.
      if (existingPattern && (existingPattern.status !== "ACTIVE" ||
        (ruleRecord(existingPattern.matchData).matchBasis === "CONFIRMED_SINGLE_EXPENSE_ACCOUNT_DOCUMENT" &&
          ruleRecord(existingPattern.matchData).learningVersion !== 2))) continue;
      spec.matchData.learningVersion = 2;

      const sameDecision =
        existingPattern?.targetAccountId === candidate.targetAccount.id;

      const nextConfirmationCount =
        (existingPattern?.confirmationCount ?? 0) + 1;

      const nextCorrectionCount =
        (existingPattern?.correctionCount ?? 0) +
        (existingPattern && !sameDecision ? 1 : 0);

      const confidence = Math.min(
        0.95,
        0.55 +
          Math.min(nextConfirmationCount, 8) * 0.05 -
          Math.min(nextCorrectionCount, 5) * 0.08
      );

      const beforeData = existingPattern
        ? {
            targetAccountId: existingPattern.targetAccountId,
            confidence: existingPattern.confidence,
            confirmationCount: existingPattern.confirmationCount,
            correctionCount: existingPattern.correctionCount,
          }
        : undefined;

      const pattern = await tx.accountingPattern.upsert({
        where: {
          companyId_patternType_decisionRole_matchKey: {
            companyId,
            patternType: "ACCOUNT_SELECTION",
            decisionRole: candidate.decisionRole,
            matchKey: spec.matchKey,
          },
        },
        update: {
          targetAccountId: candidate.targetAccount.id,
          matchData: spec.matchData,
          status: "ACTIVE",
          automationLevel: "SUGGEST_ONLY",
          confidence,
          confirmationCount: nextConfirmationCount,
          correctionCount: nextCorrectionCount,
          lastConfirmedAt: new Date(),
          lastConfirmedById: userId,
          valueData: {
            accountNumber: candidate.targetAccount.number,
            accountName: candidate.targetAccount.name,
            accountType: candidate.targetAccount.type,
            accountEntryRole: candidate.targetAccount.entryRole,
          },
        },
        create: {
          companyId,
          patternType: "ACCOUNT_SELECTION",
          decisionRole: candidate.decisionRole,
          matchKey: spec.matchKey,
          matchData: spec.matchData,
          targetAccountId: candidate.targetAccount.id,
          valueData: {
            accountNumber: candidate.targetAccount.number,
            accountName: candidate.targetAccount.name,
            accountType: candidate.targetAccount.type,
            accountEntryRole: candidate.targetAccount.entryRole,
          },
          status: "ACTIVE",
          automationLevel: "SUGGEST_ONLY",
          confidence,
          confirmationCount: nextConfirmationCount,
          correctionCount: nextCorrectionCount,
          lastConfirmedAt: new Date(),
          lastConfirmedById: userId,
        },
      });

      await tx.accountingPatternEvidence.create({
        data: {
          patternId: pattern.id,
          receiptId,
          documentId: document.id,
          userId,
          action:
            existingPattern && !sameDecision
              ? "CORRECTED"
              : "CONFIRMED",
          beforeData,
          afterData: {
            targetAccountId: candidate.targetAccount.id,
            accountNumber: candidate.targetAccount.number,
            accountName: candidate.targetAccount.name,
            decisionRole: candidate.decisionRole,
            matchKey: spec.matchKey,
            matchData: spec.matchData,
            bookingEntry: {
              text: candidate.bookingEntry.text,
              debit: candidate.bookingEntry.debit,
              credit: candidate.bookingEntry.credit,
            },
            confidence,
            confirmationCount: nextConfirmationCount,
            correctionCount: nextCorrectionCount,
          },
        },
      });
    }
  }
}

export type ApproveDetectedDocumentResult =
  | { status: "BOOKED" }
  | {
      status: "OLDER_UNBOOKED";
      receiptId: number;
      documentId: number;
      date: string;
    }
  | {
      status: "POSSIBLE_DUPLICATE";
      receiptId: number;
      documentId: number;
      voucherNumber: number | null;
      merchantName: string;
      totalAmount: number;
    };

export async function approveDetectedDocument(
  documentId: number,
  manualVoucherNumber?: number,
  allowPossibleDuplicate = false
): Promise<ApproveDetectedDocumentResult> {
  const perfStartedAt = Date.now();
  let perfLastAt = perfStartedAt;
  const perf = (label: string) => {
    if (process.env.GLOGGT_PERF_LOG !== "1") return;
    const now = Date.now();
    console.log(
      `[GLÖGGT PERF][book:${documentId}] ${label}: +${now - perfLastAt} ms (total ${now - perfStartedAt} ms)`,
    );
    perfLastAt = now;
  };

  perf("start");

  const document = await prisma.aiDetectedDocument.findUnique({
    where: {
      id: documentId,
    },
    include: {
      bookingEntries: true,
      receipt: true,
    },
  });
  perf("load document");

  if (!document) {
    throw new Error("Greint fylgiskjal fannst ekki.");
  }

  await requireCompanyBookAccess(document.receipt.companyId);

  const user = await getEffectiveUser();
  perf("access + user");

  if (!user) {
    throw new Error("Innskráning er nauðsynleg.");
  }

  if (document.disposedAt || document.disposition) {
    throw new Error("Ekki er hægt að bóka fylgiskjal sem hefur verið afgreitt án bókunar.");
  }

  if (document.duplicateMarkedAt) {
    throw new Error(
      "Skjalið er merkt sem mögulegt tvírit og má ekki bóka fyrr en tvíteknivísbendingunni hefur verið hafnað."
    );
  }

  if (
    !document.reviewedAt ||
    document.reviewedContentRevision !== document.contentRevision
  ) {
  throw new Error(
    "Ekki er hægt að bóka fylgiskjal fyrr en nýjasta útgáfa þess hefur verið yfirfarin."
  );
}

  if (document.bookingEntries.length === 0) {
    throw new Error(
      "Engar bókunarlínur fundust fyrir fylgiskjalið."
    );
  }


  if (
    document.approvedAt ||
    document.voucherNumber != null
  ) {
    throw new Error(
      "Þetta fylgiskjal hefur þegar verið samþykkt."
    );
  }
if (!document.date) {
  throw new Error(
    "Ekki er hægt að bóka fylgiskjal sem vantar dagsetningu."
  );
}

  if (needsEnvironmentCheck(document)) throw new Error("Staðfesta þarf rétt bókhaldsumhverfi.");
  perf("prechecks");
  if (tableRowEvidence(document.extractionMetadata)) {
    const accounts = await prisma.account.findMany({ where: { companyId: document.receipt.companyId, isActive: true }, select: { number: true, entryRole: true } });
    assertTableBookingEntries(document.extractionMetadata, document.bookingEntries, accounts);
  }

  if (document.receiptNumber) {
    await prepareReceiptNumberDocumentInstancesForBooking({
      companyId: document.receipt.companyId,
      documentId: document.id,
      receiptNumber: document.receiptNumber,
      actorUserId: user.id,
    });
    perf("document instance identity preparation");
  }

  try {
    await prisma.$transaction(async (tx) => {
    // Booking and document-instance identity/duplicate decisions share the same
    // company-scoped transaction lock. This prevents an identity/binding writer
    // from changing the evidence while duplicate reasons are being evaluated.
    await lockDocumentIdentityCompany(tx, document.receipt.companyId);
    // A manual receipt posting can have completed while this child was in
    // preflight. The shared advisory lock alone is insufficient: check the
    // parent again *inside* the locked transaction before claiming this child.
    const lockedParentReceipt = await tx.receipt.findFirst({
      where: { id: document.receiptId, companyId: document.receipt.companyId },
      select: { status: true, voucherNumber: true },
    });
    if (!lockedParentReceipt || lockedParentReceipt.status === "APPROVED" ||
        lockedParentReceipt.voucherNumber !== null) {
      throw new Error("Ekki er hægt að bóka undirskjal þegar foreldrafylgiskjalið er þegar bókað.");
    }


    const company = await tx.company.findUnique({
      where: {
        id: document.receipt.companyId,
      },
    });

    if (!company) {
      throw new Error("Fyrirtæki fannst ekki.");
    }

    await assertCompanyVatPostingAllowed(
      tx,
      company,
      document.bookingEntries,
      document.extractionMetadata
    );
    perf("tx company + VAT");
// Öryggisvörn gegn tvíbókun sama fylgiskjals.
//
// Merchant/date/amount evidence is independent of receiptNumber semantics and
// must therefore guard documents even when no receipt/invoice number exists.
if (
  !allowPossibleDuplicate &&
  document.merchantName &&
  document.date &&
  document.totalAmount != null
) {
  const possibleDuplicate =
    await tx.aiDetectedDocument.findFirst({
      where: {
        id: {
          not: document.id,
        },
        merchantName: document.merchantName,
        date: document.date,
        totalAmount: document.totalAmount,
        receipt: {
          companyId: company.id,
        },
        approvedAt: {
          not: null,
        },
      },
    });

  if (possibleDuplicate) {
    throw new Error(
      `POSSIBLE_DUPLICATE|${possibleDuplicate.receiptId}|${possibleDuplicate.id}|${possibleDuplicate.voucherNumber ?? ""}|${document.merchantName}|${document.totalAmount}`
    );
  }
}

// receiptNumber is separately blocking unless authoritative document-instance
// evidence proves that the repeated number is an obligation reference and the
// documents are distinct occurrences.
if (document.receiptNumber) {
  // All already-booked documents with the repeated number are evaluated.
  // Never use a first-match shortcut: one pair can be DISTINCT while another
  // pair is the SAME_INSTANCE and must still block.
  const duplicateDocuments = await tx.aiDetectedDocument.findMany({
    where: {
      id: { not: document.id },
      receiptNumber: document.receiptNumber,
      receipt: {
        companyId: company.id,
      },
      approvedAt: {
        not: null,
      },
    },
    select: {
      id: true,
      receiptId: true,
      receiptNumber: true,
      voucherNumber: true,
    },
    orderBy: { id: "asc" },
  });

  if (duplicateDocuments.length > 0) {
    const currentIdentity = await readDuplicateIdentityState(
      tx,
      company.id,
      document.id,
    );

    for (const duplicateDocument of duplicateDocuments) {
      const candidateIdentity = await readDuplicateIdentityState(
        tx,
        company.id,
        duplicateDocument.id,
      );

      const evaluation = evaluateDocumentDuplicatePair(
        {
          companyId: company.id,
          receiptId: document.receiptId,
          documentId: document.id,
          receiptNumber: document.receiptNumber,
          identity: currentIdentity,
        },
        {
          document: {
            companyId: company.id,
            receiptId: duplicateDocument.receiptId,
            documentId: duplicateDocument.id,
            receiptNumber: duplicateDocument.receiptNumber,
            identity: candidateIdentity,
          },
          observedReasons: [DUPLICATE_REASON.RECEIPT_NUMBER_MATCH],
        },
      );

      if (evaluation.blocked) {
        throw new Error(
          `Möguleg tvíbókun: reiknings-/kvittunarnúmer ${document.receiptNumber} hefur þegar verið bókað` +
            (duplicateDocument.voucherNumber
              ? ` sem fylgiskjal ${duplicateDocument.voucherNumber}.`
              : ".")
        );
      }
    }
  }
}

perf("tx duplicate checks");

// Tímaröð er dagsetningarvörn, ekki tímastimpilsvörn.
// Skjöl sama almanaksdag mega bókast í hvaða röð sem er.
// Skjöl sem bókari hefur vísvitandi sett til hliðar (Þarf nánari skoðun)
// mega heldur ekki stöðva áframhaldandi yfirferð annarra fylgiskjala.
const documentDayStart = new Date(document.date!);
documentDayStart.setUTCHours(0, 0, 0, 0);

const olderUnbookedDocument =
  await tx.aiDetectedDocument.findFirst({
    where: {
      id: {
        not: document.id,
      },
      receipt: {
        companyId: company.id,
        status: {
          not: "NEEDS_ATTENTION",
        },
      },
      approvedAt: null,
      disposedAt: null,
      needsAttentionAt: null,
      date: {
        not: null,
        lt: documentDayStart,
      },
    },
    orderBy: {
      date: "asc",
    },
  });

if (olderUnbookedDocument?.date) {
  throw new Error(
    `OLDER_UNBOOKED|${olderUnbookedDocument.receiptId}|${olderUnbookedDocument.id}|${olderUnbookedDocument.date.toISOString()}`
  );
}

    perf("tx chronology check");

    const approvedAt = new Date();
    const postingClaim = await tx.aiDetectedDocument.updateMany({
      where: {
        id: document.id,
        receiptId: document.receiptId,
        contentRevision: document.contentRevision,
        reviewedContentRevision: document.contentRevision,
        reviewedAt: { not: null },
        disposedAt: null,
        disposition: null,
        duplicateMarkedAt: null,
        needsAttentionAt: null,
        approvedAt: null,
        voucherNumber: null,
      },
      data: {
        approvedAt,
      },
    });

    if (postingClaim.count !== 1) {
      throw new Error(
        "Þetta fylgiskjal hefur þegar verið samþykkt."
      );
    }

    perf("tx posting claim");

    // Claim is revision-bound. Re-read the actual persisted lines *after* the
    // claim rather than posting a snapshot fetched before the transaction.
    // An edit committed between preflight and claim invalidates this attempt.
    const postingDocument = await tx.aiDetectedDocument.findFirst({
      where: {
        id: document.id,
        receiptId: document.receiptId,
        receipt: { companyId: company.id },
      },
      include: { bookingEntries: true },
    });
    if (!postingDocument ||
        postingDocument.contentRevision !== document.contentRevision ||
        postingDocument.reviewedContentRevision !== document.contentRevision ||
        !postingDocument.reviewedAt ||
        !postingDocument.date ||
        postingDocument.disposition || postingDocument.disposedAt ||
        postingDocument.duplicateMarkedAt || postingDocument.needsAttentionAt) {
      throw new Error("Fylgiskjalið hefur breyst frá yfirferð. Endurhlaðið það áður en bókað er.");
    }
    await assertPersistedPostingLines(
      tx,
      company.id,
      postingDocument.bookingEntries,
      postingDocument.date,
    );

    let voucherNumber: number;

    if (manualVoucherNumber === undefined) {
      const allocated = await tx.$queryRaw<{ voucherNumber: number }[]>`
        UPDATE "Company"
        SET "nextVoucherNumber" = "nextVoucherNumber" + 1
        WHERE "id" = ${company.id}
        RETURNING "nextVoucherNumber" - 1 AS "voucherNumber"
      `;

      if (!allocated[0]) {
        throw new Error("Ekki tókst að úthluta fylgiskjalsnúmeri.");
      }

      voucherNumber = Number(allocated[0].voucherNumber);
    } else {
      voucherNumber = manualVoucherNumber;
    }

const usedByAi =
  await tx.aiDetectedDocument.findFirst({
    where: {
      receipt: {
        companyId: company.id,
      },
      voucherNumber,
    },
  });

const usedByManual =
  await tx.receipt.findFirst({
    where: {
      companyId: company.id,
      voucherNumber,
    },
  });

if (usedByAi || usedByManual) {
  throw new Error(
    `Fylgiskjalsnúmer ${voucherNumber} er þegar í notkun.`
  );
}

    try {
      await tx.voucherNumberReservation.create({
        data: {
          companyId: company.id,
          voucherNumber,
          sourceType: "AI_DOCUMENT",
          sourceId: document.id,
        },
      });
    } catch {
      throw new Error(
        `Fylgiskjalsnúmer ${voucherNumber} var tekið af öðrum notanda á sama tíma. Reyndu aftur.`
      );
    }

    perf("tx voucher allocation + uniqueness + reservation");

    await tx.receiptEntry.createMany({
      data: postingDocument.bookingEntries.map(
        (entry) => ({
          account: entry.account,
          text: entry.text,
          debit: entry.debit,
          credit: entry.credit,
          receiptId: document.receiptId,
        })
      ),
    });

    const hasVatActivity = postingDocument.bookingEntries.some(
  (entry) =>
    entry.account === "2510" ||
    entry.account === "2520"
);

const isVatSettlement = postingDocument.bookingEntries.some(
  (entry) => entry.account === "2590"
);

if (hasVatActivity && !isVatSettlement) {
  const vatYear = postingDocument.date!.getUTCFullYear();
  const vatPeriod =
    Math.floor(postingDocument.date!.getUTCMonth() / 2) + 1;

  await tx.vatPeriod.upsert({
    where: {
      companyId_year_period: {
        companyId: company.id,
        year: vatYear,
        period: vatPeriod,
      },
    },
    update: {},
    create: {
      companyId: company.id,
      year: vatYear,
      period: vatPeriod,
      status: "OPEN",
    },
  });
}

    perf("tx receipt entries + VAT period");

    await tx.aiDetectedDocument.update({
      where: {
        id: document.id,
      },
      data: {
        approvedAt,
        voucherNumber,
      },
    });

    await tx.auditEvent.create({
      data: {
        companyId: company.id,
        userId: user.id,
        entityType: "Receipt",
        entityId: document.receiptId,
        action: "BOOK_RECEIPT",
        parentEntityType: "AiDetectedDocument",
        parentEntityId: document.id,
        source: "USER",
        description: `Fylgiskjal ${voucherNumber} bókað.`,
        afterData: {
          status: "APPROVED",
          approvedAt: approvedAt.toISOString(),
          voucherNumber,
        },
        metadata: {
          bookingMethod: "AI_DOCUMENT",
          detectedDocumentId: document.id,
          receiptId: document.receiptId,
          voucherNumber,
          merchantName: document.merchantName,
          receiptNumber: document.receiptNumber,
          documentDate: document.date?.toISOString() ?? null,
          totalAmount: document.totalAmount,
          bookingEntries: postingDocument.bookingEntries.map((entry) => ({
            account: entry.account,
            text: entry.text,
            debit: entry.debit,
            credit: entry.credit,
          })),
        },
      },
    });

perf("tx document + audit");

const remainingUnapproved =
  await tx.aiDetectedDocument.count({
    where: {
      receiptId: document.receiptId,
      approvedAt: null,
      disposedAt: null,
      id: {
        not: document.id,
      },
    },
  });

if (remainingUnapproved === 0 && !tableHasUnconfirmedSheets(tableSource(document.receipt.deterministicData))) {
  await tx.receipt.update({
    where: {
      id: document.receiptId,
    },
    data: {
      status: "APPROVED",
    },
  });
  perf("tx remaining count + receipt status");

  await archiveReceiptFile(document.receiptId);
  perf("tx archiveReceiptFile");
}

perf("tx finalize receipt");
    });
    perf("transaction committed");
  } catch (error) {
    const message = error instanceof Error ? error.message : "";

    if (message.startsWith("OLDER_UNBOOKED|")) {
      const [, receiptId, olderDocumentId, olderDate] = message.split("|");

      return {
        status: "OLDER_UNBOOKED",
        receiptId: Number(receiptId),
        documentId: Number(olderDocumentId),
        date: olderDate,
      };
    }

    if (message.startsWith("POSSIBLE_DUPLICATE|")) {
      const [
        ,
        receiptId,
        duplicateDocumentId,
        voucherNumber,
        merchantName,
        totalAmount,
      ] = message.split("|");

      return {
        status: "POSSIBLE_DUPLICATE",
        receiptId: Number(receiptId),
        documentId: Number(duplicateDocumentId),
        voucherNumber: voucherNumber ? Number(voucherNumber) : null,
        merchantName,
        totalAmount: Number(totalAmount),
      };
    }

    throw error;
  }

  revalidatePath(
    `/fylgiskjol/${document.receiptId}`
  );
  revalidatePath("/fylgiskjol");
  revalidatePath("/");
  perf("revalidate paths");

  return { status: "BOOKED" };
}
export async function approveAiSuggestion(_receiptId: number): Promise<never> {
  // Legacy AI approval had no company-scoped atomic posting contract.
  // There is no current UI caller. Do not reinstate without full review.
  throw new Error("Eldri AI-bókunarleið er lokuð. Notaðu yfirferð og endanlega bókun.");
}

export async function approveManualReceipt(
  receiptId: number,
  bookingEntries: {
    account: string;
    text: string;
    debit: number;
    credit: number;
  }[]
) {
  const companyId = await requireActiveCompanyBookAccess();

  const user = await getEffectiveUser();

  if (!user) {
    throw new Error("Innskráning er nauðsynleg.");
  }

  const receipt = await prisma.receipt.findFirst({
    where: {
      id: receiptId,
      companyId,
    },
  });

  if (!receipt) {
    throw new Error("Fylgiskjal fannst ekki.");
  }

  if (isTableFile(receipt.fileName) || tableSource(receipt.deterministicData)) {
    throw new Error("Bóka þarf hverja töflueiningu sérstaklega eftir yfirferð.");
  }
  if (receipt.status === "APPROVED") {
  throw new Error("Þetta fylgiskjal hefur þegar verið bókað.");
}

  if (bookingEntries.length === 0) {
    throw new Error("Engar bókunarlínur fundust.");
  }

  await prisma.$transaction(async (tx) => {
    // Posting and deletion must use the SAME company-scoped lifecycle lock.
    // A preflight receipt read is not authoritative after a concurrent change.
    await lockDocumentIdentityCompany(tx, companyId);
    const currentReceipt = await tx.receipt.findFirst({
      where: { id: receiptId, companyId },
      select: { updatedAt: true, status: true, voucherNumber: true },
    });
    // Manual posting must never silently coexist with posted child documents.
    const [bookedChildCount, postedEntryCount] = await Promise.all([
      tx.aiDetectedDocument.count({
        where: { receiptId, OR: [
          { approvedAt: { not: null } }, { voucherNumber: { not: null } },
        ] },
      }),
      tx.receiptEntry.count({ where: { receiptId } }),
    ]);
    assertManualReceiptPostingAvailable({
      previous: receipt,
      current: currentReceipt,
      bookedChildCount,
      postedEntryCount,
    });
    const postingClaim = await tx.receipt.updateMany({
      where: {
        id: receiptId,
        companyId,
        status: { not: "APPROVED" },
      },
      data: {
        status: "APPROVED",
      },
    });

    if (postingClaim.count !== 1) {
      throw new Error("Þetta fylgiskjal hefur þegar verið bókað.");
    }

    const company = await tx.company.findUnique({
      where: {
        id: receipt.companyId,
      },
    });

    if (!company) {
      throw new Error("Fyrirtæki fannst ekki.");
    }

    await assertPersistedPostingLines(tx, company.id, bookingEntries, receipt.date);

    await assertCompanyVatPostingAllowed(
      tx,
      company,
      bookingEntries
    );

    let voucherNumber: number;

    if (receipt.voucherNumber == null) {
      const allocated = await tx.$queryRaw<{ voucherNumber: number }[]>`
        UPDATE "Company"
        SET "nextVoucherNumber" = "nextVoucherNumber" + 1
        WHERE "id" = ${company.id}
        RETURNING "nextVoucherNumber" - 1 AS "voucherNumber"
      `;

      if (!allocated[0]) {
        throw new Error("Ekki tókst að úthluta fylgiskjalsnúmeri.");
      }

      voucherNumber = allocated[0].voucherNumber;
    } else {
      voucherNumber = receipt.voucherNumber;
    }

    const usedByAi =
      await tx.aiDetectedDocument.findFirst({
        where: {
          receipt: {
            companyId: company.id,
          },
          voucherNumber,
        },
      });

    const usedByManual =
  await tx.receipt.findFirst({
    where: {
      companyId: company.id,
      voucherNumber,
      id: {
        not: receiptId,
      },
    },
  });

    if (usedByAi || usedByManual) {
      throw new Error(
        `Fylgiskjalsnúmer ${voucherNumber} er þegar í notkun.`
      );
    }

    try {
      await tx.voucherNumberReservation.create({
        data: {
          companyId: company.id,
          voucherNumber,
          sourceType: "MANUAL_RECEIPT",
          sourceId: receiptId,
        },
      });
    } catch {
      throw new Error(
        `Fylgiskjalsnúmer ${voucherNumber} var tekið af öðrum notanda á sama tíma. Reyndu aftur.`
      );
    }

    await tx.receiptEntry.createMany({
      data: bookingEntries.map((entry) => ({
        account: entry.account,
        text: entry.text,
        debit: entry.debit,
        credit: entry.credit,
        receiptId,
      })),
    });

    await tx.receipt.update({
      where: {
        id: receiptId,
      },
      data: {
        voucherNumber,
        status: "APPROVED",
      },
    });

    await tx.auditEvent.create({
      data: {
        companyId: company.id,
        userId: user.id,
        entityType: "Receipt",
        entityId: receiptId,
        action: "BOOK_RECEIPT",
        source: "USER",
        description: `Fylgiskjal ${voucherNumber} bókað.`,
        afterData: {
          status: "APPROVED",
          voucherNumber,
        },
        metadata: {
          bookingMethod: "MANUAL_RECEIPT",
          receiptId,
          voucherNumber,
          merchantName: receipt.merchantName,
          receiptNumber: receipt.receiptNumber,
          documentDate: receipt.date?.toISOString() ?? null,
          totalAmount: receipt.amount,
          bookingEntries: bookingEntries.map((entry) => ({
            account: entry.account,
            text: entry.text,
            debit: entry.debit,
            credit: entry.credit,
          })),
        },
      },
    });

    if (
      receipt.voucherNumber != null &&
      voucherNumber >= company.nextVoucherNumber
    ) {
      await tx.company.update({
        where: { id: company.id },
        data: { nextVoucherNumber: voucherNumber + 1 },
      });
    }
});
  await archiveReceiptFile(receiptId);

  revalidatePath(`/fylgiskjol/${receiptId}`);
  revalidatePath("/fylgiskjol");
  revalidatePath("/");
}



function roundVatDeductionAmount(value: number) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

type StoredVatEntrySnapshot = {
  id: number;
  debit: number;
  credit: number;
};

function readStoredVatEntrySnapshots(value: unknown): StoredVatEntrySnapshot[] {
  if (!Array.isArray(value)) return [];

  return value.flatMap((item) => {
    if (!item || typeof item !== "object" || Array.isArray(item)) return [];
    const row = item as Record<string, unknown>;
    const id = Number(row.id);
    const debit = Number(row.debit);
    const credit = Number(row.credit);
    if (!Number.isInteger(id) || !Number.isFinite(debit) || !Number.isFinite(credit)) {
      return [];
    }
    return [{ id, debit, credit }];
  });
}

function scaleVatSnapshots(
  snapshots: StoredVatEntrySnapshot[],
  side: "debit" | "credit",
  targetTotal: number,
  wholeKronur = false,
) {
  if (wholeKronur && snapshots.length) {
    const amounts = allocateWholeKronur(targetTotal, snapshots.map(row => row[side]));
    return snapshots.map((row, i) => ({ id: row.id, amount: amounts[i] }));
  }
  const sourceTotal = snapshots.reduce((sum, row) => sum + row[side], 0);
  // A single retained zero row is an unambiguous target when changing a
  // confirmed-rule suggestion from 0% or 100% to a partial deduction.
  if (sourceTotal === 0 && snapshots.length === 1) return [{ id: snapshots[0].id, amount: roundVatDeductionAmount(targetTotal) }];
  if (sourceTotal <= 0) return [] as Array<{ id: number; amount: number }>;

  let allocated = 0;
  return snapshots.map((row, index) => {
    const amount =
      index === snapshots.length - 1
        ? roundVatDeductionAmount(targetTotal - allocated)
        : roundVatDeductionAmount((row[side] / sourceTotal) * targetTotal);
    allocated = roundVatDeductionAmount(allocated + amount);
    return { id: row.id, amount };
  });
}

function isExplicitNonDeductibleVatText(value: string | null | undefined) {
  const normalized = normalizeAccountingPatternPart(value).replace(/_/g, " ");
  return normalized.includes("ofradrattarb") && normalized.includes("vsk");
}

/**
 * Skráir sýnilegan hlutfallsfrádrátt innskatts á einu fylgiskjali.
 *
 * Fyrsta breyting varðveitir 100% grunninn í extractionMetadata svo hægt sé
 * að fara síðar úr t.d. 75% í 50% eða aftur í 100% án uppsafnaðrar afrúnunar.
 * Frum-bókunarlínur eru ekki endurreiknaðar úr texta; aðeins staðfest
 * innskattslína og samsvarandi VSK-mótfærsla eru sköluð.
 */
export async function setDetectedDocumentVatDeduction(
  documentId: number,
  percent: number,
  reason?: string,
) {
  const companyId = await requireActiveCompanyBookAccess();
  const user = await getEffectiveUser();

  if (!Number.isFinite(percent) || percent < 0 || percent > 100) {
    throw new Error("Innskattsfrádráttur verður að vera á bilinu 0–100%.");
  }

  const normalizedPercent = roundVatDeductionAmount(percent);
  const document = await prisma.aiDetectedDocument.findFirst({
    where: {
      id: documentId,
      receipt: { companyId },
    },
    include: {
      bookingEntries: true,
      receipt: {
        include: {
          company: {
            include: {
              accounts: { where: { isActive: true } },
            },
          },
        },
      },
    },
  });

  if (!document) throw new Error("Greint fylgiskjal fannst ekki.");
  await requireCompanyBookAccess(document.receipt.companyId);

  if (document.approvedAt || document.voucherNumber != null) {
    throw new Error("Ekki er hægt að breyta innskattsfrádrætti eftir bókun.");
  }
  if (storedLineVat(document.extractionMetadata).length) throw new Error("Afturkallaðu fyrst innskattsval vörulína.");
  if (excludesInputVat(document.extractionMetadata)) throw new Error("Ekki má bóka innskatt af þessu gjaldi.");
  if (document.disposedAt || document.disposition) {
    throw new Error("Ekki er hægt að breyta VSK-meðferð afgreidds skjals.");
  }
  if (document.receipt.company.vatRegistered !== true) {
    throw new Error("Fyrirtækið þarf að vera staðfest VSK-skráð áður en innskattur er bókaður.");
  }

  const inputVatAccounts = new Set(
    document.receipt.company.accounts
      .filter(
        (account) =>
          account.type === "VAT_INPUT" || account.entryRole === "VAT_INPUT",
      )
      .map((account) => account.number),
  );
  const expenseAccounts = new Set(
    document.receipt.company.accounts
      .filter(
        (account) => account.type === "EXPENSE" || account.entryRole === "EXPENSE",
      )
      .map((account) => account.number),
  );

  const metadata = (receiptSuggestionJsonRecord(document.extractionMetadata) ?? {}) as Prisma.InputJsonObject;
  const storedDeduction = receiptSuggestionJsonRecord(metadata.vatDeduction);

  let originalVatEntries = readStoredVatEntrySnapshots(
    storedDeduction?.originalVatEntries,
  );
  let originalOffsetEntries = readStoredVatEntrySnapshots(
    storedDeduction?.originalOffsetEntries,
  );
  let originalNonDeductibleEntries = readStoredVatEntrySnapshots(
    storedDeduction?.originalNonDeductibleEntries,
  );
  let deductionMode =
    storedDeduction?.mode === "SPLIT_NON_DEDUCTIBLE"
      ? "SPLIT_NON_DEDUCTIBLE"
      : "OFFSET";

  const existingIds = new Set(document.bookingEntries.map((entry) => entry.id));
  if (
    originalVatEntries.some((row) => !existingIds.has(row.id)) ||
    originalOffsetEntries.some((row) => !existingIds.has(row.id)) ||
    originalNonDeductibleEntries.some((row) => !existingIds.has(row.id))
  ) {
    originalVatEntries = [];
    originalOffsetEntries = [];
    originalNonDeductibleEntries = [];
  }

  const currentVatEntries = document.bookingEntries
    .filter(
      (entry) =>
        inputVatAccounts.has(String(entry.account).trim()) &&
        Number(entry.debit) >= 0 &&
        Number(entry.credit) === 0,
    )
    .map((entry) => ({
      id: entry.id,
      debit: Number(entry.debit),
      credit: Number(entry.credit),
    }));
  const currentNonDeductibleEntries = document.bookingEntries
    .filter(
      (entry) =>
        expenseAccounts.has(String(entry.account).trim()) &&
        Number(entry.debit) >= 0 &&
        Number(entry.credit) === 0 &&
        isExplicitNonDeductibleVatText(entry.text),
    )
    .map((entry) => ({
      id: entry.id,
      debit: Number(entry.debit),
      credit: Number(entry.credit),
    }));

  // Eldri/manual bókanir geta þegar verið klofnar í frádráttarbæran innskatt
  // og sérstaka debetlínu „Ófrádráttarbær VSK“. Þá má alls ekki taka núverandi
  // 2520-línu sem 100% grunn og leggja hlutfallið aftur á hana. Í staðinn er
  // 100% VSK-grunnurinn summa beggja hlutanna og báðir hlutar skalaðir saman.
  if (
    deductionMode === "SPLIT_NON_DEDUCTIBLE" || originalNonDeductibleEntries.length > 0 ||
    (originalVatEntries.length === 0 && currentNonDeductibleEntries.length > 0)
  ) {
    deductionMode = "SPLIT_NON_DEDUCTIBLE";
    if (originalVatEntries.length === 0) {
      originalVatEntries = currentVatEntries;
    }
    if (originalNonDeductibleEntries.length === 0) {
      originalNonDeductibleEntries = currentNonDeductibleEntries;
    }
    originalOffsetEntries = [];
  } else if (originalVatEntries.length === 0 || originalOffsetEntries.length === 0) {
    // Nútímaleiðin: fyrsta staðfesting tekur núverandi fulla innskattsbókun
    // og samsvarandi VSK-mótfærslu sem 100% grunn.
    deductionMode = "OFFSET";
    originalVatEntries = currentVatEntries;
    originalNonDeductibleEntries = [];
    originalOffsetEntries = document.bookingEntries
      .filter((entry) => {
        if (!expenseAccounts.has(String(entry.account).trim())) return false;
        if (!(Number(entry.credit) > 0 && Number(entry.debit) === 0)) return false;
        const normalizedText = normalizeAccountingPatternPart(entry.text).replace(/_/g, " ");
        return /\b(vsk|innskatt)/.test(normalizedText);
      })
      .map((entry) => ({
        id: entry.id,
        debit: Number(entry.debit),
        credit: Number(entry.credit),
      }));
  }

  const fullVatAmount = roundVatDeductionAmount(
    originalVatEntries.reduce((sum, row) => sum + row.debit, 0) +
      (deductionMode === "SPLIT_NON_DEDUCTIBLE"
        ? originalNonDeductibleEntries.reduce((sum, row) => sum + row.debit, 0)
        : 0),
  );
  const fullOffsetAmount = roundVatDeductionAmount(
    originalOffsetEntries.reduce((sum, row) => sum + row.credit, 0),
  );

  if (fullVatAmount <= 0) {
    throw new Error("Engin innskattslína fannst til að beita hlutfallsfrádrætti á.");
  }
  if (deductionMode === "OFFSET" && (
    originalOffsetEntries.length === 0 ||
    Math.abs(fullVatAmount - fullOffsetAmount) > 0.02
  )) {
    throw new Error(
      "GLÖGGT fann ekki örugga VSK-mótfærslu. Farðu yfir bókunarlínurnar áður en hlutfallsfrádráttur er notaður.",
    );
  }
  if (
    deductionMode === "SPLIT_NON_DEDUCTIBLE" &&
    originalNonDeductibleEntries.length === 0
  ) {
    throw new Error(
      "GLÖGGT fann ekki örugga línu fyrir ófrádráttarbæran VSK. Farðu yfir bókunarlínurnar áður en hlutfallsfrádráttur er notaður.",
    );
  }

  const wholeKronur = storedDeduction?.roundingPolicy === ISK_ROUNDING_POLICY ||
    ruleRecord(metadata.confirmedRuleReuse).roundingPolicy === ISK_ROUNDING_POLICY;
  const deductibleVatAmount = wholeKronur
    ? splitWholeVat(fullVatAmount, normalizedPercent).deductible
    : roundVatDeductionAmount(fullVatAmount * (normalizedPercent / 100));
  const nonDeductibleVatAmount = roundVatDeductionAmount(
    fullVatAmount - deductibleVatAmount,
  );
  const vatUpdates = scaleVatSnapshots(
    originalVatEntries,
    "debit",
    deductibleVatAmount,
    wholeKronur,
  );
  const offsetUpdates = scaleVatSnapshots(
    originalOffsetEntries,
    "credit",
    deductibleVatAmount,
    wholeKronur,
  );
  const nonDeductibleUpdates = scaleVatSnapshots(
    originalNonDeductibleEntries,
    "debit",
    nonDeductibleVatAmount,
    wholeKronur,
  );
  const reasonText = String(reason ?? "").trim().slice(0, 240) || null;
  const confirmedAt = new Date();

  const beforeData: Prisma.InputJsonObject | undefined = storedDeduction
    ? {
        percent: Number.isFinite(Number(storedDeduction.percent))
          ? Number(storedDeduction.percent)
          : null,
        fullVatAmount: Number.isFinite(Number(storedDeduction.fullVatAmount))
          ? Number(storedDeduction.fullVatAmount)
          : null,
        deductibleVatAmount: Number.isFinite(Number(storedDeduction.deductibleVatAmount))
          ? Number(storedDeduction.deductibleVatAmount)
          : null,
        nonDeductibleVatAmount: Number.isFinite(Number(storedDeduction.nonDeductibleVatAmount))
          ? Number(storedDeduction.nonDeductibleVatAmount)
          : null,
        reason: typeof storedDeduction.reason === "string"
          ? storedDeduction.reason
          : null,
      }
    : undefined;

  await prisma.$transaction(async (tx) => {
    await claimDetectedDocumentContentMutation(tx, {
      companyId: document.receipt.companyId,
      receiptId: document.receiptId,
      documentId,
      expectedRevision: document.contentRevision,
      userId: user?.id ?? null,
      reason: "VAT_DEDUCTION",
    });

    for (const update of vatUpdates) {
      const original = originalVatEntries.find((row) => row.id === update.id)!;
      const current = document.bookingEntries.find((row) => row.id === update.id)!;
      const baseText = String(current.text ?? "")
        .replace(/\s*[·|-]\s*innskattsfrádráttur\s+\d+(?:[.,]\d+)?%\s*$/i, "")
        .trim();
      await tx.aiDetectedDocumentEntry.update({
        where: { id: update.id },
        data: {
          debit: update.amount,
          credit: original.credit,
          text:
            normalizedPercent === 100
              ? baseText
              : `${baseText || "Innskattur"} · innskattsfrádráttur ${normalizedPercent}%`,
        },
      });
    }

    for (const update of offsetUpdates) {
      const original = originalOffsetEntries.find((row) => row.id === update.id)!;
      const current = document.bookingEntries.find((row) => row.id === update.id)!;
      const baseText = String(current.text ?? "")
        .replace(/\s*[·|-]\s*innskattsfrádráttur\s+\d+(?:[.,]\d+)?%\s*$/i, "")
        .trim();
      await tx.aiDetectedDocumentEntry.update({
        where: { id: update.id },
        data: {
          debit: original.debit,
          credit: update.amount,
          text:
            normalizedPercent === 100
              ? baseText
              : `${baseText || "VSK færður frá kostnaði"} · innskattsfrádráttur ${normalizedPercent}%`,
        },
      });
    }

    for (const update of nonDeductibleUpdates) {
      const original = originalNonDeductibleEntries.find((row) => row.id === update.id)!;
      const current = document.bookingEntries.find((row) => row.id === update.id)!;
      const baseText = String(current.text ?? "")
        .replace(/\s+\d+(?:[.,]\d+)?%\s*$/i, "")
        .trim();
      await tx.aiDetectedDocumentEntry.update({
        where: { id: update.id },
        data: {
          debit: update.amount,
          credit: original.credit,
          text: `${baseText || "Ófrádráttarbær VSK"} ${roundVatDeductionAmount(100 - normalizedPercent)}%`,
        },
      });
    }

    await tx.aiDetectedDocument.update({
      where: { id: documentId },
      data: {
        extractionMetadata: {
          ...metadata,
          vatDeduction: {
            version: 2,
            mode: deductionMode,
            percent: normalizedPercent,
            fullVatAmount,
            deductibleVatAmount,
            nonDeductibleVatAmount,
            reason: reasonText,
            source: "USER_CONFIRMED",
            ...(wholeKronur ? { roundingPolicy: ISK_ROUNDING_POLICY } : {}),
            confirmedAt: confirmedAt.toISOString(),
            confirmedByUserId: user?.id ?? null,
            originalVatEntries,
            originalOffsetEntries,
            originalNonDeductibleEntries,
          },
        },
      },
    });

    await tx.auditEvent.create({
      data: {
        companyId: document.receipt.companyId,
        userId: user?.id ?? null,
        entityType: "AiDetectedDocument",
        entityId: documentId,
        action: "SET_VAT_DEDUCTION_PERCENT",
        parentEntityType: "Receipt",
        parentEntityId: document.receiptId,
        source: "USER",
        description: `Innskattsfrádráttur staðfestur ${normalizedPercent}%.`,
        beforeData,
        afterData: {
          mode: deductionMode,
          percent: normalizedPercent,
          fullVatAmount,
          deductibleVatAmount,
          nonDeductibleVatAmount,
          reason: reasonText,
        },
      },
    });
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });

  revalidatePath(`/fylgiskjol/${document.receiptId}`);
  revalidatePath("/vsk");

  return {
    percent: normalizedPercent,
    fullVatAmount,
    deductibleVatAmount,
    nonDeductibleVatAmount,
    reason: reasonText,
  };
}

export async function updateDetectedDocumentEntries(
  documentId: number,
  entries: {
    id: number;
    account: string;
    text: string;
    debit: number;
    credit: number;
  }[],
  documentDate: string,
  documentAmount: string,
  initialRevision?: number,
  inputVat?: { revision?: number; choices: LineChoice[] }
) {
  const companyId = await requireActiveCompanyPrepareBookkeepingAccess();
  const document =
  await prisma.aiDetectedDocument.findFirst({
    where: {
      id: documentId,
      receipt: {
        companyId,
      },
    },
      include: {
        receipt: {
          include: {
            company: {
              include: {
                accounts: {
                  where: {
                    isActive: true,
                  },
                },
              },
            },
          },
        },
      },
    });

  if (!document) {
    throw new Error("Greint fylgiskjal fannst ekki.");
  }

  if (document.approvedAt) {
    throw new Error(
      "Ekki er hægt að breyta fylgiskjali eftir samþykkt."
    );
  }

  if (document.disposedAt || document.disposition) {
    throw new Error("Ekki er hægt að breyta fylgiskjali sem hefur verið afgreitt án bókunar.");
  }

  const allowedAccounts = new Set(
    document.receipt.company.accounts.map(
      (account) => account.number
    )
  );
  if (document.duplicateMarkedAt || !canDraftBooking(document)) {
    throw new Error("Athugaðu stöðu skjals og möguleg tvírit áður en þú vistar bókunarlínur.");
  }
  const manualDraft = document.documentRole !== "BOOKABLE";
  if (manualDraft && needsEnvironmentCheck(document)) throw new Error("Staðfesta þarf rétt bókhaldsumhverfi.");
  assertTableBookingEntries(document.extractionMetadata, entries, document.receipt.company.accounts);
  assertMileageAccounts(document.extractionMetadata, entries, document.receipt.company.accounts);

  if (document.receipt.company.vatRegistered !== true) {
    const vatAccountNumbers = new Set(
      document.receipt.company.accounts
        .filter(isVatPostingAccount)
        .map((account) => account.number)
    );

    const selectedVatAccount = entries.find((entry) =>
      vatAccountNumbers.has(entry.account)
    )?.account;

    if (selectedVatAccount) {
      throw new Error(
        document.receipt.company.vatRegistered === false
          ? `Ekki er hægt að velja VSK-reikning ${selectedVatAccount} vegna þess að fyrirtækið er merkt „Nei, ekki VSK-skráð“.`
          : `Ekki er hægt að velja VSK-reikning ${selectedVatAccount} fyrr en VSK-skráningarstaða fyrirtækisins hefur verið staðfest.`
      );
    }
  }

  for (const entry of entries) {
    if (!allowedAccounts.has(entry.account)) {
      throw new Error(
        `Reikningslykill ${entry.account} er ekki í reikningslykli fyrirtækisins.`
      );
    }

    if (
      !Number.isFinite(entry.debit) ||
      !Number.isFinite(entry.credit) ||
      entry.debit < 0 ||
      entry.credit < 0
    ) {
      throw new Error(
        "Debet og kredit verða að vera gildar jákvæðar tölur."
      );
    }
  }

  const totalDebit = entries.reduce(
    (sum, entry) => sum + entry.debit,
    0
  );

  const totalCredit = entries.reduce(
    (sum, entry) => sum + entry.credit,
    0
  );

  if (Math.abs(totalDebit - totalCredit) > 0.01) {
    throw new Error(
      "Bókunin stemmir ekki. Samtala debet og kredit verður að vera jöfn."
    );
  }

  const parsedAmount =
  documentAmount.trim() === ""
    ? null
    : Number(documentAmount);

if (
  parsedAmount !== null &&
  (!Number.isFinite(parsedAmount) || (parsedAmount < 0 &&
    (document.documentType !== "CREDIT_NOTE" || !isVehicleCredit(document.extractionMetadata))))
) {
  throw new Error("Upphæð fylgiskjals er ekki gild.");
}

const parsedDate =
  documentDate.trim() === ""
    ? null
    : new Date(`${documentDate}T12:00:00.000Z`);

if (
  parsedDate !== null &&
  Number.isNaN(parsedDate.getTime())
) {
  throw new Error("Dagsetning fylgiskjals er ekki gild.");
}

if (isVehicleCredit(document.extractionMetadata) &&
    (parsedAmount == null || parsedAmount >= 0 || Math.abs(totalCredit + parsedAmount) > 0.001)) {
  throw new Error("Kreditfjárhæð skal vera neikvæð og stemma við bókunarlínur.");
}

const submittedIds = new Set(entries.map((entry) => entry.id));

const existingEntries = await prisma.aiDetectedDocumentEntry.findMany({
  where: { documentId },
  select: { id: true, account: true, debit: true, credit: true, text: true },
});

const creating = initialRevision !== undefined;
if (creating && (document.contentRevision !== initialRevision || existingEntries.length ||
    !initialBookingRows(document).length)) {
  throw new Error("Drög hafa breyst. Endurhlaðið skjalið áður en haldið er áfram.");
}
if ((manualDraft || creating) && (!parsedDate || !totalDebit || !totalCredit)) {
  throw new Error("Skráðu dagsetningu skjals og bókunarlínur í debet og kredit.");
}
if (submittedIds.size !== entries.length ||
    entries.some((entry) => !Number.isSafeInteger(entry.id) || (creating ? entry.id >= 0 : entry.id < 1))) {
  throw new Error("Bókunarlínur innihalda ógild eða tvítekin auðkenni.");
}
const actualIds = new Set(existingEntries.map((entry) => entry.id));
if (!creating && entries.some((entry) => !actualIds.has(entry.id))) {
  throw new Error("Bókunarlína tilheyrir ekki þessu fylgiskjali.");
}

const savedVat = storedLineVat(document.extractionMetadata);
const choices = inputVat?.choices ?? [];
const useLineVat = !!(savedVat.length || choices.length);
let taxRows: typeof entries = [];
if (useLineVat) {
  const company = document.receipt.company;
  if (creating || !inputVat || inputVat.revision !== document.contentRevision ||
      !Array.isArray(choices) || company.vatRegistered !== true ||
      excludesInputVat(document.extractionMetadata) || tableRowEvidence(document.extractionMetadata)) {
    throw new Error("Athugaðu VSK-stöðu og endurhlaðið skjalið áður en þú velur innskatt.");
  }
  const inputs = company.accounts.filter(isInputVatAccount);
  const options = lineVatOptions(document.extractionMetadata, existingEntries, inputs);
  if (savedVat.some(s => !options.some(o => o.id === s.id && o.vatId === s.vatId) ||
      submittedIds.has(Number(s.vatId)) || !submittedIds.has(Number(s.id))) ||
      entries.some(e => inputs.some(a => a.number === e.account)) ||
      choices.some(c => company.accounts.some(a => a.number === entries.find(e => e.id === c.id)?.account && isVatPostingAccount(a)))) {
    throw new Error("Ekki er hægt að sameina línuval og aðra innskattsfærslu.");
  }
  // Resolve amounts exclusively from the company's persisted source and current draft.
  const split = splitInputVat(entries, options, choices);
  entries = split.costs;
  taxRows = split.tax;
  const problem = bookingReviewProblem([...entries, ...taxRows],
    purchaseReviewTotal(document.extractionMetadata, parsedAmount), allowedAccounts);
  if (problem) throw new Error(problem);
}

const entryIdsToDelete = existingEntries
  .map((entry) => entry.id)
  .filter((id) => !submittedIds.has(id));

const user = await getEffectiveUser();

await prisma.$transaction(async (tx) => {
  await claimDetectedDocumentContentMutation(tx, {
    companyId: document.receipt.companyId,
    receiptId: document.receiptId,
    documentId,
    expectedRevision: document.contentRevision,
    userId: user?.id ?? null,
    reason: "BOOKING_ENTRIES_UPDATE",
  });

  if (entryIdsToDelete.length > 0) {
    await tx.aiDetectedDocumentEntry.deleteMany({
      where: {
        documentId,
        id: {
          in: entryIdsToDelete,
        },
      },
    });
  }

  const lineInputVat = [];
  for (const { id, account, debit, text } of taxRows) {
    const choice = choices.find(c => c.id === -id)!;
    const created = await tx.aiDetectedDocumentEntry.create({
      data: { documentId, account, debit, text, credit: 0 }, select: { id: true },
    });
    lineInputVat.push({ id: choice.id, index: choice.index, account, vatId: created.id, vat: debit });
  }
  await tx.aiDetectedDocument.update({
    where: {
      id: documentId,
    },
    data: {
      ...(useLineVat ? { extractionMetadata: toPrismaInputJsonValue({
        ...ruleRecord(document.extractionMetadata), lineInputVat,
      }) } : {}),
      date: parsedDate,
      totalAmount: parsedAmount,
      ...(manualDraft ? { documentRole: "BOOKABLE", classificationSource: "MANUAL" } : {}),
    },
  });

  if (creating) {
    await tx.aiDetectedDocumentEntry.createMany({
      data: entries.map(({account,text,debit,credit}) => ({documentId,account,text,debit,credit})),
    });
    return;
  }
  for (const entry of entries) {
    const updated = await tx.aiDetectedDocumentEntry.updateMany({
      where: {
        id: entry.id,
        documentId,
      },
      data: {
        account: entry.account,
        text: entry.text,
        debit: entry.debit,
        credit: entry.credit,
      },
    });
    if (updated.count !== 1) {
      throw new Error("Bókunarlína breyttist á meðan unnið var. Endurhlaðið skjalið.");
    }
  }
}, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });

  revalidatePath(
    `/fylgiskjol/${document.receiptId}`
  );
}
 export async function addDetectedDocumentEntry(documentId: number) {
  const companyId = await requireActiveCompanyPrepareBookkeepingAccess();
  const document = await prisma.aiDetectedDocument.findFirst({
    where: {
      id: documentId,
      receipt: { companyId },
    },
    select: {
      id: true,
      receiptId: true,
      contentRevision: true,
      approvedAt: true,
      disposedAt: true,
      disposition: true,
    },
  });

  if (!document) {
    throw new Error("Greint fylgiskjal fannst ekki.");
  }

  if (document.approvedAt) {
    throw new Error("Ekki er hægt að breyta fylgiskjali eftir bókun.");
  }

  if (document.disposedAt || document.disposition) {
    throw new Error("Ekki er hægt að breyta fylgiskjali sem hefur verið afgreitt án bókunar.");
  }

  const user = await getEffectiveUser();
  await prisma.$transaction(async (tx) => {
    await claimDetectedDocumentContentMutation(tx, {
      companyId,
      receiptId: document.receiptId,
      documentId,
      expectedRevision: document.contentRevision,
      userId: user?.id ?? null,
      reason: "BOOKING_ENTRY_ADD",
    });

    await tx.aiDetectedDocumentEntry.create({
      data: {
        documentId,
        account: "",
        text: "",
        debit: 0,
        credit: 0,
      },
    });
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });

  revalidatePath(`/fylgiskjol/${document.receiptId}`);
}
export async function rebuildDetectedDocumentBookingSuggestion(documentId: number) {
  const companyId = await requireActiveCompanyBookAccess();
  const document = await prisma.aiDetectedDocument.findFirst({
    where: {
      id: documentId,
      receipt: { companyId },
    },
    include: {
      bookingEntries: {
        select: {
          id: true,
          account: true,
          text: true,
          debit: true,
          credit: true,
        },
      },
      receipt: {
        select: { companyId: true },
      },
    },
  });

  if (!document) {
    throw new Error("Greint fylgiskjal fannst ekki.");
  }

  await requireCompanyBookAccess(document.receipt.companyId);

  if (tableRowEvidence(document.extractionMetadata)) {
    throw new Error("Leiðréttu töfluhreyfingu í bókunarlínum og töfluyfirferð. Frumgögn hennar eru ekki endurbyggð úr vörusögu.");
  }

  if (
    document.documentRole !== "BOOKABLE" ||
    document.reviewedAt ||
    document.approvedAt ||
    document.voucherNumber != null ||
    document.disposedAt ||
    document.disposition ||
    document.duplicateMarkedAt
  ) {
    throw new Error(
      "Aðeins er hægt að endurbyggja óafgreidda bókunartillögu.",
    );
  }

  const user = await getEffectiveUser();
  const metadata = ruleRecord(document.extractionMetadata);
  const reuse = ruleRecord(metadata.confirmedRuleReuse);
  // LES-05's first automatic suggestion claimed revision 1 -> 2. Any
  // subsequent manual change increments the revision, including text edits.
  const initialLegacySuggestion = document.contentRevision === 2 && reuse.version === 1 &&
    reuse.method === "ACCOUNT_HINTS" && reuse.draftRevision == null && Array.isArray(reuse.legacyProductDecisions);
  if ((document.contentRevision === 1 && document.bookingEntries.length > 0 && document.classificationSource === "MANUAL") ||
      (document.contentRevision !== 1 && reuse.draftRevision !== document.contentRevision &&
      ruleRecord(metadata.financialHistory).draftRevision !== document.contentRevision && !initialLegacySuggestion) ||
      ruleRecord(metadata.vatDeduction).source === "USER_CONFIRMED") {
    throw new Error("Handvirkar breytingar eða eldri drög eru varin. Bókunarlínur haldast óbreyttar.");
  }

  const replace = (save: (tx: Prisma.TransactionClient) => Promise<void>) => prisma.$transaction(async (tx) => {
    await claimDetectedDocumentContentMutation(tx, {
      companyId: document.receipt.companyId,
      receiptId: document.receiptId,
      documentId,
      expectedRevision: document.contentRevision,
      userId: user?.id ?? null,
      reason: "BOOKING_SUGGESTION_REBUILD",
    });

    await tx.aiDetectedDocumentEntry.deleteMany({
      where: { documentId },
    });

    await tx.auditEvent.create({
      data: {
        companyId: document.receipt.companyId,
        userId: user?.id ?? null,
        entityType: "AiDetectedDocument",
        entityId: document.id,
        action: "REBUILD_BOOKING_SUGGESTION_REQUESTED",
        source: "USER",
        description:
          "Óstaðfest bókunartillaga hreinsuð og endurbyggð úr staðfestum gögnum án AI.",
        metadata: {
          removedEntryCount: document.bookingEntries.length,
          removedEntries: document.bookingEntries.map((entry) => ({
            account: entry.account,
            text: entry.text,
            debit: Number(entry.debit),
            credit: Number(entry.credit),
          })),
          aiCalled: false,
        },
      },
    });
    await save(tx);
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });

  const result = await buildConfirmedBookingSuggestion(documentId, { revision: document.contentRevision, replace });

  revalidatePath(`/fylgiskjol/${document.receiptId}`);
  revalidatePath("/fylgiskjol");

  return result;
}

export async function deleteDetectedDocumentEntry(entryId: number) {
  const companyId = await requireActiveCompanyPrepareBookkeepingAccess();
  const entry = await prisma.aiDetectedDocumentEntry.findFirst({
    where: {
      id: entryId,
      document: { receipt: { companyId } },
    },
    include: {
      document: {
        select: {
          receiptId: true,
          contentRevision: true,
          extractionMetadata: true,
          approvedAt: true,
          disposedAt: true,
          disposition: true,
        },
      },
    },
  });

  if (!entry) {
    throw new Error("Bókunarlína fannst ekki.");
  }

  if (storedLineVat(entry.document.extractionMetadata).some(s => s.id === entryId || s.vatId === entryId))
    throw new Error("Afturkallaðu fyrst innskattsval vörulínunnar.");
  if (entry.document.approvedAt) {
    throw new Error("Ekki er hægt að breyta fylgiskjali eftir bókun.");
  }

  if (entry.document.disposedAt || entry.document.disposition) {
    throw new Error("Ekki er hægt að breyta fylgiskjali sem hefur verið afgreitt án bókunar.");
  }

  const user = await getEffectiveUser();
  await prisma.$transaction(async (tx) => {
    await claimDetectedDocumentContentMutation(tx, {
      companyId,
      receiptId: entry.document.receiptId,
      documentId: entry.documentId,
      expectedRevision: entry.document.contentRevision,
      userId: user?.id ?? null,
      reason: "BOOKING_ENTRY_DELETE",
    });

    await tx.aiDetectedDocumentEntry.delete({
      where: {
        id: entryId,
      },
    });
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });

  revalidatePath(`/fylgiskjol/${entry.document.receiptId}`);
}
export async function deleteDetectedDocument(documentId: number) {
  const companyId = await requireActiveCompanyDeleteAccess();
  // Same transaction-scoped company lock as detected/manual posting.
  // Both authorization scope and mutable state are checked *after* the lock.
  const receiptId = await prisma.$transaction(async (tx) => {
    await lockDocumentIdentityCompany(tx, companyId);
    const document = await tx.aiDetectedDocument.findFirst({
      where: { id: documentId, receipt: { companyId } },
      select: {
        receiptId: true,
        extractionMetadata: true,
        contentRevision: true,
        reviewedAt: true,
        approvedAt: true,
        voucherNumber: true,
      },
    });
    if (!document) throw new Error("Greint fylgiskjal fannst ekki.");
    if (tableRowEvidence(document.extractionMetadata)) throw new Error("Varðveittu töfluhreyfingu án bókunar í töfluyfirferð svo rekjanleiki í frumskjal haldist.");
    assertUnpostedDocument(document);
    const parent = await tx.receipt.findFirst({
      where: { id: document.receiptId, companyId },
      select: { status: true, voucherNumber: true },
    });
    if (!parent || parent.status === "APPROVED" || parent.voucherNumber != null) {
      throw new Error("Ekki er hægt að eyða undirskjali úr bókuðu fylgiskjali.");
    }

    // A confirmed payment/reconciliation must prevent deleting its evidence.
    // For unconfirmed PRIMARY events this also invalidates stale derivations.
    try {
      await invalidateReviewedFinancialDerivationsForContentChange(tx, {
        companyId, documentId,
      });
    } catch (error) {
      if (error instanceof Error && error.message.startsWith("REVIEW_CONTENT_LOCKED|")) {
        throw new Error("Ekki er hægt að eyða fylgiskjali með staðfestri greiðslu eða afstemmingu.");
      }
      throw error;
    }

    const removed = await tx.aiDetectedDocument.deleteMany({
      where: {
        id: documentId,
        receiptId: document.receiptId,
        contentRevision: document.contentRevision,
        reviewedAt: document.reviewedAt,
        approvedAt: null,
        voucherNumber: null,
        receipt: { companyId, status: { not: "APPROVED" }, voucherNumber: null },
      },
    });
    if (removed.count !== 1) {
      throw new Error("Fylgiskjalið breyttist meðan eyðing fór fram. Endurhlaðið síðuna.");
    }
    return document.receiptId;
  });

  revalidatePath(`/fylgiskjol/${receiptId}`);
  revalidatePath("/fylgiskjol");
}

export async function deleteReceipt(receiptId: number) {
  const companyId = await requireActiveCompanyDeleteAccess();
  await prisma.$transaction(async (tx) => {
    await lockDocumentIdentityCompany(tx, companyId);
    const receipt = await tx.receipt.findFirst({
      where: { id: receiptId, companyId },
      include: {
        aiDetectedDocuments: {
          select: {
            id: true,
            approvedAt: true,
            voucherNumber: true,
          },
        },
        _count: { select: { entries: true } },
      },
    });
    if (!receipt) throw new Error("Fylgiskjal fannst ekki.");

    // An unapproved parent can nevertheless contain posted child documents.
    // ReceiptEntry has ON DELETE CASCADE: deleting it would erase ledger lines.
    assertUnpostedReceipt(receipt);

    // Never delete confirmed reconciliation/payment evidence indirectly.
    for (const document of receipt.aiDetectedDocuments) {
      try {
        await invalidateReviewedFinancialDerivationsForContentChange(tx, {
          companyId, documentId: document.id,
        });
      } catch (error) {
        if (error instanceof Error && error.message.startsWith("REVIEW_CONTENT_LOCKED|")) {
          throw new Error("Ekki er hægt að eyða fylgiskjali með staðfestri greiðslu eða afstemmingu.");
        }
        throw error;
      }
    }

    // A conditional delete is needed even though the posting lock was held:
    // other legacy parent edits may not yet participate in this lock.
    const removed = await tx.receipt.deleteMany({
      where: {
        id: receiptId,
        companyId,
        status: { not: "APPROVED" },
        voucherNumber: null,
        updatedAt: receipt.updatedAt,
      },
    });
    if (removed.count !== 1) {
      throw new Error("Fylgiskjalið breyttist meðan eyðing fór fram. Endurhlaðið síðuna.");
    }
  });
  revalidatePath("/fylgiskjol");
}
export async function markReceiptReviewed(receiptId: number, revision?: string, form?: FormData) {
  const companyId = await requireActiveCompanyReviewBookkeepingAccess();
  await prisma.$transaction(async (tx) => {
    await lockDocumentIdentityCompany(tx, companyId);
    const current=await tx.receipt.findFirstOrThrow({where:{id:receiptId,companyId},select:{readingDiagnostic:true}});
    if(form || (current.readingDiagnostic as {fieldEvidence?:unknown}|null)?.fieldEvidence) {
      const user=await getEffectiveUser();
      if(!user || !revision || !form) throw new Error("Endurhlaðið yfirferðinni.");
      await reviewReadingFields(tx,companyId,user.id,receiptId,revision,form,"REVIEW");
      return;
    }
    // Review must not regress a receipt already approved by a concurrent post.
    const updated = await tx.receipt.updateMany({
      where: { id: receiptId, companyId, status: { not: "APPROVED" }, voucherNumber: null },
      data: { status: "REVIEWED" },
    });
    if (updated.count !== 1) {
      throw new Error("Ekki er hægt að breyta bókuðu eða óaðgengilegu fylgiskjali.");
    }
  });
  revalidatePath(`/fylgiskjol/${receiptId}`);
  revalidatePath("/fylgiskjol");
  revalidatePath("/stjornbord");
}

export async function markReceiptNeedsAttention(
  receiptId: number,
  documentId?: number,
) {
  const companyId = await requireActiveCompanyBookAccess();
  const receipt = await prisma.receipt.findFirst({
    where: {
      id: receiptId,
      companyId,
    },
  });

  if (!receipt) {
    throw new Error("Fylgiskjal fannst ekki.");
  }

  if (receipt.status === "APPROVED") {
    throw new Error("Ekki er hægt að breyta bókuðu fylgiskjali.");
  }

  if (documentId != null) {
    const document = await prisma.aiDetectedDocument.findFirst({
      where: {
        id: documentId,
        receiptId,
      },
      select: {
        id: true,
        approvedAt: true,
        voucherNumber: true,
        reviewedAt: true,
        disposedAt: true,
        disposition: true,
      },
    });

    if (!document) {
      throw new Error("Greint fylgiskjal fannst ekki.");
    }

    if (
      document.approvedAt ||
      document.voucherNumber != null ||
      document.disposedAt ||
      document.disposition
    ) {
      throw new Error("Ekki er hægt að setja endanlega afgreitt skjal til hliðar.");
    }

    await prisma.aiDetectedDocument.update({
      where: { id: documentId },
      data: {
        needsAttentionAt: new Date(),
      },
    });
  } else {
    // Eldri fylgiskjöl án undirskjala halda áfram að nota Receipt.status.
    await prisma.receipt.update({
      where: {
        id: receiptId,
      },
      data: {
        status: "NEEDS_ATTENTION",
      },
    });
  }

  revalidatePath(`/fylgiskjol/${receiptId}`);
  revalidatePath("/fylgiskjol");
  revalidatePath("/stjornbord");
}

export async function deferTableStatement(receiptId: number) {
  const companyId = await requireActiveCompanyBookAccess();
  const changedCount = await prisma.$transaction(async (tx) => {
    await lockDocumentIdentityCompany(tx, companyId);
    const receipt = await tx.receipt.findFirst({
      where: { id: receiptId, companyId },
      select: {
        status: true,
        voucherNumber: true,
        fileName: true,
        deterministicData: true,
        aiDetectedDocuments: {
          select: {
            id: true,
            extractionMetadata: true,
            approvedAt: true,
            voucherNumber: true,
            disposedAt: true,
            disposition: true,
            needsAttentionAt: true,
          },
        },
      },
    });

    if (!receipt) {
      throw new Error("Hreyfingayfirlit fannst ekki.");
    }
    if (!isTableFile(receipt.fileName) || !tableSource(receipt.deterministicData)) {
      throw new Error("Aðgerðin gildir aðeins fyrir Excel- eða CSV-hreyfingayfirlit.");
    }
    if (receipt.status === "APPROVED" || receipt.voucherNumber != null) {
      throw new Error("Ekki er hægt að breyta bókuðu hreyfingayfirliti.");
    }

    const documentIds = tableStatementDeferralIds(receipt.aiDetectedDocuments);
    if (documentIds.length === 0) return 0;

    const updated = await tx.aiDetectedDocument.updateMany({
      where: {
        id: { in: documentIds },
        receiptId,
        approvedAt: null,
        voucherNumber: null,
        disposedAt: null,
        disposition: null,
        needsAttentionAt: null,
      },
      data: {
        needsAttentionAt: new Date(),
      },
    });

    if (updated.count !== documentIds.length) {
      throw new Error("Hreyfingayfirlitið breyttist samtímis. Endurhlaðið síðuna.");
    }
    return updated.count;
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });

  revalidatePath(`/fylgiskjol/${receiptId}`);
  revalidatePath("/fylgiskjol");
  revalidatePath("/stjornbord");
  return changedCount;
}

export async function restoreReceiptFromNeedsAttention(
  receiptId: number,
  documentId?: number,
) {
  const companyId = await requireActiveCompanyBookAccess();
  const receipt = await prisma.receipt.findFirst({
    where: { id: receiptId, companyId },
  });

  if (!receipt) {
    throw new Error("Fylgiskjal fannst ekki.");
  }

  if (documentId != null) {
    const document = await prisma.aiDetectedDocument.findFirst({
      where: { id: documentId, receiptId },
      select: { id: true },
    });

    if (!document) {
      throw new Error("Greint fylgiskjal fannst ekki.");
    }

    await prisma.aiDetectedDocument.update({
      where: { id: documentId },
      data: { needsAttentionAt: null },
    });
  } else if (receipt.status === "NEEDS_ATTENTION") {
    await prisma.receipt.update({
      where: { id: receiptId },
      data: { status: "NEW" },
    });
  }

  revalidatePath(`/fylgiskjol/${receiptId}`);
  revalidatePath("/fylgiskjol");
  revalidatePath("/stjornbord");
}

export async function repairDeleteLegacyReceipt(receiptId: number) {
  const companyId = await requireActiveCompanyDeleteAccess();
  const receipt = await prisma.receipt.findFirst({
    where: {
      id: receiptId,
      companyId,
    },
    include: {
      aiDetectedDocuments: true,
    },
  });

  if (!receipt) {
    throw new Error("Fylgiskjal fannst ekki.");
  }

  const hasVoucherNumber = receipt.aiDetectedDocuments.some(
    (document) => document.voucherNumber !== null
  );

  if (hasVoucherNumber) {
    throw new Error(
      "Ekki má nota viðgerðar-eyðingu á fylgiskjal sem hefur fengið fylgiskjalsnúmer."
    );
  }

  const hasLegacyApprovedDocuments = receipt.aiDetectedDocuments.some(
    (document) =>
      document.approvedAt !== null && document.voucherNumber === null
  );

  if (!hasLegacyApprovedDocuments) {
    throw new Error(
      "Þetta fylgiskjal er ekki í gamla ónúmeraða bókunarástandinu."
    );
  }

  await prisma.$transaction(async (tx) => {
    await tx.receiptEntry.deleteMany({
      where: {
        receiptId,
      },
    });

    await tx.aiDetectedDocument.deleteMany({
      where: {
        receiptId,
      },
    });

    await tx.receipt.delete({
      where: {
        id: receiptId,
      },
    });
  });

  revalidatePath("/");
  revalidatePath("/fylgiskjol");
}

export async function createLiabilityAccountForDetectedDocument(
  documentId: number,
  data: { number: string; name: string }
) {
  const document = await prisma.aiDetectedDocument.findUnique({
    where: { id: documentId },
    include: { receipt: true },
  });

  if (!document) throw new Error("Greint fylgiskjal fannst ekki.");
  if (document.approvedAt || document.voucherNumber) {
    throw new Error("Ekki er hægt að breyta skuldalykli á bókuðu fylgiskjali.");
  }

  await requireCompanyBookAccess(document.receipt.companyId);

  const number = data.number.trim();
  const name = data.name.trim();
  if (!/^\d{3,6}$/.test(number)) {
    throw new Error("Reikningsnúmer þarf að vera 3–6 tölustafir.");
  }
  if (name.length < 2 || name.length > 120) {
    throw new Error("Skráðu gilt heiti skuldalykils.");
  }

  const existing = await prisma.account.findUnique({
    where: {
      companyId_number: {
        companyId: document.receipt.companyId,
        number,
      },
    },
  });
  if (existing) {
    throw new Error(`Reikningslykill ${number} er þegar til.`);
  }

  const user = await getEffectiveUser();
  if (!user) throw new Error("Innskráning er nauðsynleg.");

  await prisma.$transaction(async (tx) => {
    // Lesum skuldalínuna aftur INNI í transactioninu. BookingEntries geta verið
    // endursköpuð við AI-endurlestur og því má ekki treysta á entry-id sem var
    // sótt áður en transactionið hófst.
    const currentDocument = await tx.aiDetectedDocument.findUnique({
      where: { id: documentId },
      include: { bookingEntries: true },
    });
    if (!currentDocument) {
      throw new Error("Greint fylgiskjal fannst ekki lengur.");
    }
    if (currentDocument.approvedAt || currentDocument.voucherNumber) {
      throw new Error("Ekki er hægt að breyta skuldalykli á bókuðu fylgiskjali.");
    }

    const creditCandidates = [] as Array<{
      entryId: number;
      accountNumber: string;
      accountId: number;
    }>;

    for (const entry of currentDocument.bookingEntries) {
      if (!(Number(entry.credit) > 0 && Number(entry.debit) === 0)) continue;
      const account = await tx.account.findUnique({
        where: {
          companyId_number: {
            companyId: document.receipt.companyId,
            number: String(entry.account).trim(),
          },
        },
        select: { id: true, number: true, type: true },
      });
      if (
        account &&
        ["ACCOUNTS_PAYABLE", "SHORT_TERM_LIABILITY", "LONG_TERM_LIABILITY"].includes(
          account.type
        )
      ) {
        creditCandidates.push({
          entryId: entry.id,
          accountNumber: account.number,
          accountId: account.id,
        });
      }
    }

    if (creditCandidates.length !== 1) {
      throw new Error(
        "Skuldalínan er ekki ótvíræð. Veldu skuldareikning handvirkt áður en nýr lykill er stofnaður."
      );
    }

    await claimDetectedDocumentContentMutation(tx, {
      companyId: document.receipt.companyId,
      receiptId: document.receiptId,
      documentId,
      expectedRevision: currentDocument.contentRevision,
      userId: user.id,
      reason: "LIABILITY_ACCOUNT_CHANGE",
    });

    // Athugum aftur innan transactionins svo tvísmellur/samhliða beiðni geti
    // ekki stofnað sama lykil tvisvar.
    const existingInTransaction = await tx.account.findUnique({
      where: {
        companyId_number: {
          companyId: document.receipt.companyId,
          number,
        },
      },
      select: { id: true },
    });
    if (existingInTransaction) {
      throw new Error(`Reikningslykill ${number} er þegar til.`);
    }

    const account = await tx.account.create({
      data: {
        companyId: document.receipt.companyId,
        number,
        name,
        type: "SHORT_TERM_LIABILITY",
        entryRole: "GENERAL",
        isActive: true,
        vatTreatment: "NONE",
        vatCode: "NO_VAT",
        vatDeductiblePercent: 0,
        vatRequiresConfirmation: false,
      },
    });

    const updated = await tx.aiDetectedDocumentEntry.updateMany({
      where: {
        id: creditCandidates[0].entryId,
        documentId,
      },
      data: { account: number },
    });
    if (updated.count !== 1) {
      // Kastið rúllar account.create líka til baka; engin hálf staða verður eftir.
      throw new Error(
        "Skuldalínan breyttist á meðan aðgerðin var í gangi. Endurhlaðið síðuna og reynið aftur."
      );
    }

    await tx.auditEvent.create({
      data: {
        companyId: document.receipt.companyId,
        userId: user.id,
        entityType: "ACCOUNT",
        entityId: account.id,
        action: "CREATE_LIABILITY_ACCOUNT_FROM_DOCUMENT",
        parentEntityType: "AI_DETECTED_DOCUMENT",
        parentEntityId: document.id,
        source: "USER",
        description: `Skuldalykill ${number} – ${name} stofnaður og staðfestur fyrir skuldbindingu.`,
        beforeData: {
          bookingAccountNumber: creditCandidates[0].accountNumber,
        },
        afterData: {
          number,
          name,
          type: "SHORT_TERM_LIABILITY",
          bookingAccountNumber: number,
        },
      },
    });
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });

  revalidatePath(`/fylgiskjol/${document.receiptId}`);
  revalidatePath(`/fyrirtaeki/${document.receipt.companyId}/reikningslyklar`);
}

export async function createAccountForDetectedDocument(
  documentId: number,
  data: {
    number: string;
    name: string;
    category: "REVENUE" | "ASSET" | "EXPENSE" | "LIABILITY";
  }
) {
  const document = await prisma.aiDetectedDocument.findUnique({
    where: { id: documentId },
    include: { receipt: true },
  });

  if (!document) throw new Error("Greint fylgiskjal fannst ekki.");
  if (document.approvedAt || document.voucherNumber) {
    throw new Error("Ekki er hægt að stofna lykil frá bókuðu fylgiskjali.");
  }

  await requireCompanyBookAccess(document.receipt.companyId);

  const number = data.number.trim();
  const name = data.name.trim();
  if (!/^\d{3,6}$/.test(number)) {
    throw new Error("Reikningsnúmer þarf að vera 3–6 tölustafir.");
  }
  if (name.length < 2 || name.length > 120) {
    throw new Error("Skráðu gilt heiti reikningslykils.");
  }

  const accountShape = {
    REVENUE: { type: "OTHER_REVENUE", entryRole: "REVENUE" },
    ASSET: { type: "ACCOUNTS_RECEIVABLE", entryRole: "GENERAL" },
    EXPENSE: { type: "OTHER_EXPENSE", entryRole: "EXPENSE" },
    LIABILITY: { type: "SHORT_TERM_LIABILITY", entryRole: "GENERAL" },
  } as const;
  const shape = accountShape[data.category];
  if (!shape) throw new Error("Ógild tegund reikningslykils.");

  const existing = await prisma.account.findUnique({
    where: { companyId_number: { companyId: document.receipt.companyId, number } },
  });
  if (existing) {
    throw new Error(`Reikningslykill ${number} er þegar til.`);
  }

  const user = await getEffectiveUser();
  const account = await prisma.account.create({
    data: {
      companyId: document.receipt.companyId,
      number,
      name,
      type: shape.type,
      entryRole: shape.entryRole,
      isActive: true,
      vatTreatment: "NONE",
      vatCode: "NO_VAT",
      vatDeductiblePercent: 0,
      vatRequiresConfirmation: false,
    },
  });

  await prisma.auditEvent.create({
    data: {
      companyId: document.receipt.companyId,
      userId: user?.id ?? null,
      entityType: "ACCOUNT",
      entityId: account.id,
      action: "CREATE_ACCOUNT_FROM_DOCUMENT",
      parentEntityType: "AI_DETECTED_DOCUMENT",
      parentEntityId: document.id,
      source: "USER",
      description: `Reikningslykill ${number} – ${name} stofnaður úr yfirferð fylgiskjals.`,
      afterData: { number, name, type: shape.type, entryRole: shape.entryRole },
    },
  });

  const result = await reconcileReceiptAfterKnowledgeChange({
    receiptId: document.receiptId,
    reason: "CREATE_ACCOUNT_FROM_DOCUMENT",
    userId: user?.id ?? null,
  });
  revalidatePath(`/fyrirtaeki/${document.receipt.companyId}/reikningslyklar`);
  return result;
}
