import { ConfirmFinancialEventMatchForm } from "@/app/banki/[id]/afstemming/ConfirmFinancialEventMatchForm";
import { BankTransactionClassificationControls } from "@/app/banki/[id]/afstemming/BankTransactionClassificationControls";
import { ReconciliationDiagnosticOverview } from "@/app/banki/[id]/afstemming/ReconciliationDiagnosticOverview";
import { ReconciliationCoverageOverview } from "@/app/banki/_components/ReconciliationCoverageOverview";
import { BankOriginatedFlowOverview } from "@/app/banki/[id]/afstemming/BankOriginatedFlowOverview";
import { ReviewedDocumentCandidateOverview } from "@/app/banki/[id]/afstemming/ReviewedDocumentCandidateOverview";
import { bankReconciliationText } from "@/app/banki/_lib/i18n/reconciliation-text";
import { visualReconciliationText } from "@/app/banki/_lib/i18n/visual-reconciliation-text";
import { buildVisualReconciliation } from "@/app/banki/_lib/visual-reconciliation";
import VisualReconciliationWorkspace from "./VisualReconciliationWorkspace";
import type { HouseholdExpenseReview } from "./HouseholdExpensePanel";
import { householdExpenseTestStorageEnabled } from "@/lib/financial-reconciliation/household-expense-storage";
import { confirmSelectedVisualDocuments, inspectSelectedVisualDocuments, voidSelectedVisualDocuments } from "./document-set-actions";
import { getDocumentSetsWithHistory, documentSetStorageEnabled, documentSetStorageState } from "@/lib/financial-reconciliation/document-set-service";
import { getExistingConfirmedBankDocuments } from "@/lib/financial-reconciliation/existing-confirmed-bank-documents";
import { searchVisualDocuments } from "./document-search-actions";
import { inspectPossibleInternalTransfer, confirmOwnTransferAction, voidOwnTransferAction, rejectOwnTransferAction,
  reviewBankAccountOwnersAction,
} from "./internal-transfer-actions";
import { ownTransferAccountReady } from "@/lib/personal-finance/own-transfer-policy";
import { getSavedOwnTransfers } from "@/lib/financial-reconciliation/own-account-transfer-service";
import { getFamilyTransferBlocks } from "@/lib/personal-finance/transfer-eligibility-repository";
import { getFamilyTransferSplits } from "@/lib/personal-finance/transfer-split-repository";
import { getFamilyLoanRegistry } from "@/lib/personal-finance/family-loan-registry-repository";
import { familySplitStorageEnabled } from "@/lib/personal-finance/family-storage-policy";
import { familyLoanJournalLocalEnabled } from "@/lib/personal-finance/family-loan-journal-policy";
import { getFamilyLoanJournal } from "@/lib/personal-finance/family-loan-journal-repository";
import { createFamilyLoanJournalAction, addFamilyLoanJournalMovementAction } from "./family-loan-journal-actions";
import type { CandidateReason } from "@/lib/financial-reconciliation/candidates";
import {
  getBankFinancialEventCandidates,
  getConfirmedBankFinancialEventLinks,
  type BankFinancialEventCandidateProjection,
  type ConfirmedBankFinancialEventLink,
} from "@/lib/financial-reconciliation/event-service";
import {
  combineBankReconciliationCandidates,
} from "@/lib/financial-reconciliation/cross-layer";
import {
  getSourceDocumentBookingState,
  hasPendingSourceDocumentBooking,
} from "@/lib/financial-reconciliation/document-context";
import { getBankBookingReconciliation } from "@/lib/financial-reconciliation/service";
import { getBankOriginatedFlowCandidates } from "@/lib/financial-reconciliation/bank-originated-service";
import {
  getReviewedDocumentCandidates,
  getConfirmedBankReviewedDocumentLinks,
  type ConfirmedBankReviewedDocumentLink,
} from "@/lib/financial-reconciliation/reviewed-document-service";
import { buildPrismaBankDiagnosticSnapshot } from "@/lib/financial-reconciliation/diagnostics-prisma";
import { buildBankDiagnosticCoverageSnapshot } from "@/lib/financial-reconciliation/coverage-adapters";
import { resolveCompanyReconciliationPolicy } from "@/lib/financial-reconciliation/company-policy";
import { getBankTransactionClassifications } from "@/lib/financial-reconciliation/source-classification-service";
import {
  buildBankClassificationSuggestionIndex,
  classificationExcludesDocumentCoverage,
  normalizeBankClassificationPatternText,
  suggestBankTransactionClassification,
} from "@/lib/financial-reconciliation/source-classification";
import { requireActiveCompanyReadAccess } from "@/lib/core/company-read-access";
import { getCurrentInterfaceLanguage } from "@/lib/i18n/current-language";
import { reconciliationCoverageText } from "@/lib/i18n/reconciliation-coverage";
import { financialSourceClassificationText } from "@/lib/i18n/financial-source-classification";
import { formatNumber } from "@/lib/locale";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";

type Props = {
  params: Promise<{
    id: string;
  }>;
  searchParams: Promise<{
    view?: string;
    layout?: string;
  }>;
};

function formatReconciliationDate(value: Date) {
  return new Intl.DateTimeFormat("is-IS", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(value);
}

function formatFinancialEventAmount(amount: string, currency: string) {
  const formattedAmount = formatNumber(Number(amount));
  return currency === "ISK"
    ? `${formattedAmount} kr.`
    : `${formattedAmount} ${currency}`;
}

export default async function AfstemmingPage({ params, searchParams }: Props) {
  const { id } = await params;
  const { view: rawView, layout } = await searchParams;
  // Both views authorize the company before the first business-data query.
  const { companyId: activeCompanyId, access } = await requireActiveCompanyReadAccess();

  const bankAccountId = Number(id);

  if (!Number.isSafeInteger(bankAccountId) || bankAccountId <= 0) {
    notFound();
  }

  const [language, account] = await Promise.all([
    getCurrentInterfaceLanguage(),
    prisma.bankAccount.findFirst({
      where: {
        id: bankAccountId,
        companyId: activeCompanyId,
        isActive: true,
      },
      select: {
        id: true,
        name: true,
        bankName: true,
        accountNumber: true,
        company: {
          select: {
            taxIdentityType: true,
            personalBusinessUse: true,
            reconciliationCoverageOverride: true,
          },
        },
      },
    }),
  ]);


  if (!account || !access.allowed) {
    notFound();
  }

  const t = bankReconciliationText(language);
  const coverageT = reconciliationCoverageText(language);
  const classificationT = financialSourceClassificationText(language);
  const coveragePolicy = resolveCompanyReconciliationPolicy(account.company);

  const [
    reconciliation,
    eventCandidateResult,
    confirmedEventLinkResult,
    diagnosticResult,
    reviewedDocumentResult,
    confirmedReviewedDocumentResult,
    bankOriginatedResult,
    bankTransactionClassifications,
  ] = await Promise.all([
    getBankBookingReconciliation(
      bankAccountId,
      activeCompanyId
    ),
    getBankFinancialEventCandidates(
      bankAccountId,
      activeCompanyId
    ),
    getConfirmedBankFinancialEventLinks(
      bankAccountId,
      activeCompanyId
    ),
    buildPrismaBankDiagnosticSnapshot({
      companyId: activeCompanyId,
      bankAccountId,
      prisma,
    }),
    getReviewedDocumentCandidates(
      bankAccountId,
      activeCompanyId,
    ),
    getConfirmedBankReviewedDocumentLinks(
      bankAccountId,
      activeCompanyId,
    ),
    getBankOriginatedFlowCandidates(
      bankAccountId,
      activeCompanyId,
    ),
    getBankTransactionClassifications({
      companyId: activeCompanyId,
      bankAccountId,
      prisma,
    }),
  ]);

  const householdSaved = bankTransactionClassifications.flatMap(row => row.householdExpense
    ? [{ bankTransactionId: row.bankTransactionId, expense: row.householdExpense, confirmedAt: row.confirmedAt.toISOString() }] : []);
  const householdCanEdit = householdExpenseTestStorageEnabled() && access.canReconcileBookkeeping &&
    ['OWNER', 'ADMIN', 'BOOKKEEPER'].includes(access.role ?? '');
  const householdReview: HouseholdExpenseReview | undefined = coveragePolicy.isPersonalOnly || householdSaved.length
    ? { canConfirm: coveragePolicy.isPersonalOnly, canEdit: householdCanEdit, saved: householdSaved,
        categories: coveragePolicy.isPersonalOnly ? await prisma.account.findMany({
          where: { companyId: activeCompanyId, isActive: true, entryRole: 'EXPENSE' },
          select: { id: true, number: true, name: true }, orderBy: [{ number: 'asc' }, { id: 'asc' }],
        }) : [] } : undefined;

  if (!reconciliation.ok) {
    const isNotLinked =
      reconciliation.code === "LEDGER_ACCOUNT_NOT_LINKED";

    // Own-account pairing links two bank movements and does not post a ledger
    // entry. A missing ledger mapping must not prevent that ordinary workflow.
    // The existing workspace remains read-only for document booking here.
    if (isNotLinked) {
      const canReviewTransfers = access.canReconcileBookkeeping &&
        ['OWNER', 'ADMIN', 'BOOKKEEPER'].includes(access.role ?? '');
      const [bankRows, ownTransfers] = await Promise.all([
        prisma.bankTransaction.findMany({
          where: { bankAccountId, bankAccount: { companyId: activeCompanyId, isActive: true } },
          select: { id: true, date: true, text: true, amount: true, status: true },
          orderBy: [{ date: 'desc' }, { id: 'desc' }],
        }),
        canReviewTransfers ? getSavedOwnTransfers(activeCompanyId, bankAccountId) : Promise.resolve([]),
      ]);
      return <main className="p-3 sm:p-6">
        <h1 className="text-2xl font-bold">{t.title} · {account.name}</h1>
        <p className="my-3 rounded border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          {language === 'is'
            ? 'Reikningurinn er ekki tengdur bókhaldslykli. Þú getur parað eigin millifærslur; afstemming við bókanir bíður tengingar við bókhaldslykil.'
            : 'This account has no ledger mapping. You can pair own-account transfers; matching ledger postings requires an account mapping.'}
        </p>
        <VisualReconciliationWorkspace key={`${activeCompanyId}:${bankAccountId}:bank-movements`}
          language={language} text={visualReconciliationText(language)}
          model={{ companyId: activeCompanyId, bankAccountId, incomplete: true,
            transactions: bankRows.map(row => ({ id: row.id, date: row.date.toISOString(), text: row.text,
              amount: String(row.amount), bankStatus: row.status, evidence: [] })) }}
          householdReview={householdReview}
          documentPreviewEnabled={false} documentSetCanConfirm={false}
          documentSetLockReason="LEDGER_ACCOUNT_NOT_LINKED"
          transferReview={canReviewTransfers ? {
            bankAccountName: `${account.name} · ${account.bankName}`, bankAccountNumber: account.accountNumber,
            inspectAction: inspectPossibleInternalTransfer,
            confirmEnabled: ownTransferAccountReady(process.env, { companyId: activeCompanyId, bankAccountId }),
            saved: ownTransfers, confirmAction: confirmOwnTransferAction, voidAction: voidOwnTransferAction,
            rejectAction: rejectOwnTransferAction, ownerReviewAction: reviewBankAccountOwnersAction,
          } : undefined} />
      </main>;
    }

    return (
      <main className="p-8">
        <h1 className="text-2xl font-bold">
          ⚖️ {t.title}
        </h1>

        <div className="mt-6 max-w-5xl rounded-lg border p-6">
          <h2 className="text-xl font-semibold">
            {account.bankName}
          </h2>

          <p className="mt-1 text-gray-600">
            {account.accountNumber ?? t.accountNumberMissing}
          </p>

          <div className="mt-6 rounded-lg border border-amber-200 bg-amber-50 p-4">
            <p className="font-semibold text-amber-900">
              {isNotLinked
                ? t.notLinkedTitle
                : t.sourceErrorTitle}
            </p>

            <p className="mt-2 text-sm text-amber-800">
              {isNotLinked
                ? t.notLinkedHelp
                : t.sourceErrorHelp}
            </p>
          </div>
        </div>
      </main>
    );
  }

  const resolutionByTransactionId = new Map(
    reconciliation.resolutions.map((resolution) => [
      resolution.bankTransactionId,
      resolution,
    ])
  );

  const eventCandidatesByTransactionId = new Map<
    number,
    BankFinancialEventCandidateProjection[]
  >();

  if (eventCandidateResult.ok) {
    for (const candidate of eventCandidateResult.candidates) {
      eventCandidatesByTransactionId.set(candidate.bankTransactionId, [
        ...(eventCandidatesByTransactionId.get(
          candidate.bankTransactionId
        ) ?? []),
        candidate,
      ]);
    }
  }

  const confirmedEventLinksByTransactionId = new Map<
    number,
    ConfirmedBankFinancialEventLink[]
  >();

  if (confirmedEventLinkResult.ok) {
    for (const link of confirmedEventLinkResult.links) {
      confirmedEventLinksByTransactionId.set(link.bankTransactionId, [
        ...(confirmedEventLinksByTransactionId.get(
          link.bankTransactionId
        ) ?? []),
        link,
      ]);
    }
  }

  const confirmedReviewedDocumentLinksByTransactionId = new Map<
    number,
    ConfirmedBankReviewedDocumentLink[]
  >();
  if (confirmedReviewedDocumentResult.ok) {
    for (const link of confirmedReviewedDocumentResult.links) {
      confirmedReviewedDocumentLinksByTransactionId.set(link.bankTransactionId, [
        ...(confirmedReviewedDocumentLinksByTransactionId.get(link.bankTransactionId) ?? []),
        link,
      ]);
    }
  }

  const classificationByTransactionId = new Map(
    bankTransactionClassifications.map((item) => [item.bankTransactionId, item]),
  );

  type TransactionView = "active" | "all" | "personal" | "excluded" | "review";
  const requestedView: TransactionView =
    rawView === "all" || rawView === "personal" || rawView === "excluded" || rawView === "review" || rawView === "active"
      ? rawView
      : coveragePolicy.isMixedUse
        ? "active"
        : "all";

  const allTransactions = [...reconciliation.transactions].sort(
    (a, b) =>
      b.date.getTime() - a.date.getTime() ||
      b.id - a.id
  );

  const learnedClassificationSuggestions = buildBankClassificationSuggestionIndex(
    allTransactions.flatMap((transaction) => {
      const classification = classificationByTransactionId.get(transaction.id)?.classification;
      return classification ? [{ text: transaction.text, classification }] : [];
    }),
  );

  const transactionViewMatches = (transactionId: number) => {
    const classification = classificationByTransactionId.get(transactionId)?.classification ?? null;
    const excluded = classificationExcludesDocumentCoverage(classification);
    switch (requestedView) {
      case "all":
        return true;
      case "personal":
        return classification === "PERSONAL";
      case "excluded":
        return excluded;
      case "review":
        return classification === null || classification === "REVIEW";
      case "active":
        return !excluded;
    }
  };

  const transactions = allTransactions.filter((transaction) =>
    transactionViewMatches(transaction.id),
  );

  const classificationCounts = allTransactions.reduce(
    (counts, transaction) => {
      const classification = classificationByTransactionId.get(transaction.id)?.classification ?? null;
      counts.all += 1;
      if (!classificationExcludesDocumentCoverage(classification)) counts.active += 1;
      if (classification === "PERSONAL") counts.personal += 1;
      if (classificationExcludesDocumentCoverage(classification)) counts.excluded += 1;
      if (classification === null || classification === "REVIEW") counts.review += 1;
      return counts;
    },
    { all: 0, active: 0, personal: 0, excluded: 0, review: 0 },
  );

  const visualText = visualReconciliationText(language);
  if (layout === "visual") {
    // Explicit opt-in only; no default activation or database write here.
    const familyModule = await prisma.companyModule.findUnique({
      where: { companyId_moduleId: { companyId: activeCompanyId, moduleId: "fjolskylduvidauki" } },
      select: { enabled: true },
    });
    // A company flag is never sufficient for personal information access.
    const familyOwner = access.role === "OWNER" || access.role === "ADMIN";
    const ownTransferReviewer = access.canReconcileBookkeeping &&
      (familyOwner || access.role === "BOOKKEEPER");
    const familyEnabled = familyOwner && familyModule?.enabled === true;
    const familyCanEdit = familyEnabled && access.canReconcileBookkeeping;
    const familyPeople = familyEnabled && familyCanEdit ? await prisma.insightEntity.findMany({
      where: { companyId: activeCompanyId, entityType: "PERSON", status: "ACTIVE" },
      select: { id: true, name: true }, orderBy: [{ name: "asc" }, { id: "asc" }],
    }) : [];
    const model = buildVisualReconciliation({
      companyId: activeCompanyId,
      bankAccountId,
      reconciliation,
      documents: reviewedDocumentResult,
      confirmedDocuments: confirmedReviewedDocumentResult,
      events: eventCandidateResult,
      confirmedEvents: confirmedEventLinkResult,
    }, new Set(transactions.map(transaction => transaction.id)));
    // BankTransaction.status is authoritative even when the reconciliation
    // candidate layers contain no confirmed evidence. Never infer that a bank
    // movement is UNRECONCILED from an empty document/evidence projection.
    const bankStatuses = model.transactions.length ? await prisma.bankTransaction.findMany({
      where: {
        id: { in: model.transactions.map(row => row.id) },
        bankAccountId,
        bankAccount: { companyId: activeCompanyId, isActive: true },
      },
      select: { id: true, status: true },
    }) : [];
    const statusById = new Map(bankStatuses.map(row => [row.id, row.status]));
    const modelWithBankStatuses = {
      ...model,
      transactions: model.transactions.map(row => ({ ...row, bankStatus: statusById.get(row.id) ?? null })),
    };
    const familyBlocks = familyEnabled && familyCanEdit
      ? await getFamilyTransferBlocks(activeCompanyId, bankAccountId, model.transactions.map(row=>row.id)) : {};
    const familySaved = familyEnabled && familyCanEdit ? await getFamilyTransferSplits(bankAccountId) : [];
    const familyLoanRegistry = familyEnabled && familyCanEdit ? await getFamilyLoanRegistry(activeCompanyId) : { loans: [], truncated: false };
    const journalEnabled = familyEnabled && familyCanEdit && familyLoanJournalLocalEnabled();
    const familyJournal = journalEnabled ? await getFamilyLoanJournal() : null;
    const [documentSets, existingConfirmedRead, ownTransfers] = await Promise.all([
      getDocumentSetsWithHistory(activeCompanyId, bankAccountId),
      getExistingConfirmedBankDocuments(activeCompanyId, bankAccountId, model.transactions.map(row => row.id)),
      ownTransferReviewer ? getSavedOwnTransfers(activeCompanyId, bankAccountId) : Promise.resolve([]),
    ]);
    return (
      <main className="p-3 sm:p-6">
        <Link className="text-sm underline" href={`/banki/${bankAccountId}/afstemming?view=${requestedView}`}>
          {visualText.standard}
        </Link>
        <VisualReconciliationWorkspace key={`${activeCompanyId}:${bankAccountId}:${requestedView}`}
          model={modelWithBankStatuses} text={visualText} language={language}
          householdReview={householdReview}
          documentSearchAction={searchVisualDocuments}
          documentSets={documentSets}
          existingConfirmedReconciliations={existingConfirmedRead.reconciliations}
          historicalEvidenceUnavailable={!existingConfirmedRead.ok}
          documentSetCanConfirm={access.canReconcileBookkeeping && !model.incomplete && documentSetStorageEnabled(process.env, { companyId: activeCompanyId, bankAccountId })}
          documentSetLockReason={!access.canReconcileBookkeeping ? 'ROLE_CANNOT_RECONCILE' : model.incomplete ? 'INCOMPLETE_SOURCE_DATA' : documentSetStorageState(process.env, { companyId: activeCompanyId, bankAccountId })}
          documentSetInspectAction={inspectSelectedVisualDocuments}
          documentSetConfirmAction={confirmSelectedVisualDocuments}
          documentSetVoidAction={voidSelectedVisualDocuments}
          transferReview={ownTransferReviewer ? {
            bankAccountName: `${account.name} · ${account.bankName}`,
            bankAccountNumber: account.accountNumber,
            inspectAction: inspectPossibleInternalTransfer,
            confirmEnabled: access.canReconcileBookkeeping && ownTransferAccountReady(process.env, { companyId: activeCompanyId, bankAccountId }),
            saved: ownTransfers,
            confirmAction: confirmOwnTransferAction,
            voidAction: voidOwnTransferAction,
            rejectAction: rejectOwnTransferAction,
            ownerReviewAction: reviewBankAccountOwnersAction,
          } : undefined}
          family={{enabled:familyEnabled, draftOnly:familyOwner && !familyEnabled, canEdit:familyCanEdit, people:familyPeople, blocks:familyBlocks, saved:familySaved,
            loanRegistry:familyLoanRegistry.loans, loanRegistryTruncated:familyLoanRegistry.truncated,
            storageEnabled:familySplitStorageEnabled(), journalSnapshot:familyJournal, journalEnabled,
            createJournalAction:createFamilyLoanJournalAction, movementJournalAction:addFamilyLoanJournalMovementAction}} />
      </main>
    );
  }

  function reasonText(reason: CandidateReason) {
    switch (reason) {
      case "EXACT_DATE_AMOUNT_PARTY":
        return t.exactDateAmountParty;
      case "EXACT_DATE_AMOUNT":
        return t.exactDateAmount;
      case "NEAR_DATE_AMOUNT_PARTY":
        return t.nearDateAmountParty;
      case "EXTENDED_DATE_AMOUNT_PARTY":
        return t.extendedDateAmountParty;
      case "NO_DATE_AMOUNT_PARTY":
        return t.noDateAmountParty;
    }
  }

  function eventReasonText(
    reason: BankFinancialEventCandidateProjection["reason"]
  ) {
    return reason === "EXACT_EVENT_AMOUNT_NEAR_DATE"
      ? t.eventNearDate
      : t.eventExtendedDate;
  }

  return (
    <main className="p-8">
      <Link className="mb-4 inline-block rounded-lg bg-teal-800 px-4 py-2 text-white"
        href={`/banki/${bankAccountId}/afstemming?layout=visual&view=${requestedView}`}>
        {visualText.title}
      </Link>
      <h1 className="text-2xl font-bold">
        ⚖️ {t.title}
      </h1>

      <div className="mt-6 max-w-5xl rounded-lg border p-6">
        <h2 className="text-xl font-semibold">
          {account.bankName}
        </h2>

        <p className="mt-1 text-gray-600">
          {account.accountNumber ?? t.accountNumberMissing}
        </p>

        <p className="mt-2 text-sm text-gray-600">
          {t.account}:{" "}
          <strong>
            {reconciliation.ledgerAccount.number}
          </strong>
          {" · "}
          {reconciliation.ledgerAccount.name}
        </p>

        <div className="mt-6 rounded-lg border border-blue-200 bg-blue-50 p-4 text-sm text-blue-900">
          {t.readOnly}
        </div>

        {diagnosticResult.ok ? (
          <ReconciliationCoverageOverview
            snapshot={buildBankDiagnosticCoverageSnapshot({
              mode: coveragePolicy.mode,
              diagnostic: diagnosticResult.snapshot,
              classifications: bankTransactionClassifications.map((item) => ({
                bankTransactionId: item.bankTransactionId,
                classification: item.classification,
              })),
            })}
            labels={coverageT}
            targetBasisHelp={coverageT.targetBasisBank}
          />
        ) : null}

        {diagnosticResult.ok ? (
          <ReconciliationDiagnosticOverview
            snapshot={diagnosticResult.snapshot}
            labels={{
              title: t.diagnosticTitle,
              help: t.diagnosticHelp,
              complete: t.diagnosticComplete,
              partial: t.diagnosticPartial,
              confirmed: t.diagnosticConfirmed,
              ready: t.diagnosticReady,
              review: t.diagnosticReview,
              unresolved: t.diagnosticUnresolved,
              issues: t.diagnosticIssues,
              noCandidate: t.diagnosticNoCandidate,
              noCandidateHelp: t.diagnosticNoCandidateHelp,
              coverageTitle: t.diagnosticCoverageTitle,
              bookingCoverage: t.diagnosticBookingCoverage,
              eventCoverage: t.diagnosticEventCoverage,
              bothCoverage: t.diagnosticBothCoverage,
              documentBridgeTitle: t.diagnosticDocumentBridgeTitle,
              documentInventory: t.diagnosticDocumentInventory,
              reviewedDocuments: t.diagnosticReviewedDocuments,
              eligibleDocuments: t.diagnosticEligibleDocuments,
              primaryEvents: t.diagnosticPrimaryEvents,
              primaryEventsHelp: t.diagnosticPrimaryEventsHelp,
              eligibleWithoutEvent: t.diagnosticEligibleWithoutEvent,
              separateScheduleFlow: t.diagnosticSeparateScheduleFlow,
              exclusionTitle: t.diagnosticExclusionTitle,
              exclusionHelp: t.diagnosticExclusionHelp,
              reviewedOutsideStandardFlow: t.diagnosticReviewedOutsideStandardFlow,
              noExclusions: t.diagnosticNoExclusions,
              exclusionDocumentRole: t.diagnosticExclusionDocumentRole,
              exclusionManualClassification: t.diagnosticExclusionManualClassification,
              exclusionInvalidAmount: t.diagnosticExclusionInvalidAmount,
              exclusionUnsupportedType: t.diagnosticExclusionUnsupportedType,
              exclusionInvoiceLinkCount: t.diagnosticExclusionInvoiceLinkCount,
              exclusionPaymentSchedule: t.diagnosticExclusionPaymentSchedule,
              unsupportedTypesTitle: t.diagnosticUnsupportedTypesTitle,
              unsupportedTypesHelp: t.diagnosticUnsupportedTypesHelp,
              unsupportedTypeUnknown: t.diagnosticUnsupportedTypeUnknown,
              invoiceLinkBreakdownTitle: t.diagnosticInvoiceLinkBreakdownTitle,
              invoiceLinkBreakdownHelp: t.diagnosticInvoiceLinkBreakdownHelp,
              invoiceLinkCountLabel: t.diagnosticInvoiceLinkCountLabel,
              invoiceZeroContextTitle: t.diagnosticInvoiceZeroContextTitle,
              invoiceZeroContextHelp: t.diagnosticInvoiceZeroContextHelp,
              invoiceZeroContextUnknownMerchant: t.diagnosticInvoiceZeroContextUnknownMerchant,
              amountMismatchFlowTitle: t.diagnosticAmountMismatchFlowTitle,
              amountMismatchFlowHelp: t.diagnosticAmountMismatchFlowHelp,
              bankFlowBankFee: t.diagnosticBankFlowBankFee,
              bankFlowInterest: t.diagnosticBankFlowInterest,
              bankFlowReversal: t.diagnosticBankFlowReversal,
              bankFlowCardPurchase: t.diagnosticBankFlowCardPurchase,
              bankFlowCreditCardMovement: t.diagnosticBankFlowCreditCardMovement,
              bankFlowTransfer: t.diagnosticBankFlowTransfer,
              bankFlowLoanPayment: t.diagnosticBankFlowLoanPayment,
              bankFlowIdentifiedInflow: t.diagnosticBankFlowIdentifiedInflow,
              bankFlowIdentifiedOutflow: t.diagnosticBankFlowIdentifiedOutflow,
              bankFlowUnknown: t.diagnosticBankFlowUnknown,
              noCandidateBreakdownTitle: t.diagnosticNoCandidateBreakdownTitle,
              noCandidateBreakdownHelp: t.diagnosticNoCandidateBreakdownHelp,
              flowSourceIncomplete: t.diagnosticFlowSourceIncomplete,
              flowNoEligibleTargets: t.diagnosticFlowNoEligibleTargets,
              flowAmountMismatch: t.diagnosticFlowAmountMismatch,
              flowBookingContext: t.diagnosticFlowBookingContext,
              flowEventDirection: t.diagnosticFlowEventDirection,
              flowEventDate: t.diagnosticFlowEventDate,
              flowEventTemporal: t.diagnosticFlowEventTemporal,
              flowMixedLateRejection: t.diagnosticFlowMixedLateRejection,
              flowOther: t.diagnosticFlowOther,
              reviewedAmountBridgeTitle: t.diagnosticReviewedAmountBridgeTitle,
              reviewedAmountBridgeHelp: t.diagnosticReviewedAmountBridgeHelp,
              reviewedAmountGroup: t.diagnosticReviewedAmountGroup,
              reviewedAmountFound: t.diagnosticReviewedAmountFound,
              reviewedAmountNearDate: t.diagnosticReviewedAmountNearDate,
              reviewedAmountNotFound: t.diagnosticReviewedAmountNotFound,
              reviewedAmountUnique: t.diagnosticReviewedAmountUnique,
              reviewedAmountMultiple: t.diagnosticReviewedAmountMultiple,
              reviewedAmountStateTitle: t.diagnosticReviewedAmountStateTitle,
              reviewedAmountStateEligible: t.diagnosticReviewedAmountStateEligible,
              reviewedAmountStateSchedule: t.diagnosticReviewedAmountStateSchedule,
              reviewedAmountStateUnsupportedType: t.diagnosticReviewedAmountStateUnsupportedType,
              reviewedAmountStateInvoiceLink: t.diagnosticReviewedAmountStateInvoiceLink,
              reviewedAmountStateRole: t.diagnosticReviewedAmountStateRole,
              reviewedAmountStateManual: t.diagnosticReviewedAmountStateManual,
              reviewedAmountStateOther: t.diagnosticReviewedAmountStateOther,
              reviewedAmountExamplesTitle: t.diagnosticReviewedAmountExamplesTitle,
              reviewedAmountExamplesHelp: t.diagnosticReviewedAmountExamplesHelp,
              reviewedAmountDocumentLabel: t.diagnosticReviewedAmountDocumentLabel,
              reviewedAmountEligibilityEligible: t.diagnosticReviewedAmountEligibilityEligible,
              reviewedAmountEligibilityIneligible: t.diagnosticReviewedAmountEligibilityIneligible,
              reviewedAmountEligibilitySchedule: t.diagnosticReviewedAmountEligibilitySchedule,
              reviewedAmountEligibilityNotEvaluated: t.diagnosticReviewedAmountEligibilityNotEvaluated,
            }}
          />
        ) : null}

        {reviewedDocumentResult.ok ? (
          <ReviewedDocumentCandidateOverview
            resolutions={reviewedDocumentResult.resolutions}
            counts={reviewedDocumentResult.counts}
            labels={{
              title: t.reviewedDocumentCandidateTitle,
              help: t.reviewedDocumentCandidateHelp,
              readOnlyBadge: t.reviewedDocumentCandidateReadOnly,
              bankTransactions: t.reviewedDocumentCandidateTransactions,
              uniqueStrong: t.reviewedDocumentCandidateStrong,
              uniquePossible: t.reviewedDocumentCandidatePossible,
              ambiguous: t.reviewedDocumentCandidateAmbiguous,
              details: t.reviewedDocumentCandidateDetails,
              accountingDocument: t.reviewedDocumentCandidateAccounting,
              paymentNotice: t.reviewedDocumentCandidatePaymentNotice,
              paymentConfirmation: t.reviewedDocumentCandidatePaymentConfirmation,
              paymentConfirmationHelp: t.reviewedDocumentCandidatePaymentConfirmationHelp,
              exactReference: t.reviewedDocumentCandidateExactReference,
              exactKennitala: t.reviewedDocumentCandidateExactKennitala,
              exactParty: t.reviewedDocumentCandidateExactParty,
              learnedPattern: t.reviewedDocumentCandidateLearnedPattern,
              learnedPatternHelp: t.reviewedDocumentCandidateLearnedPatternHelp,
              strong: t.reviewedDocumentCandidateStrongBadge,
              possible: t.reviewedDocumentCandidatePossibleBadge,
              receipt: t.reviewedDocumentCandidateReceipt,
              dateDistance: t.reviewedDocumentCandidateDateDistance,
              days: t.reviewedDocumentCandidateDays,
              confirm: t.reviewedDocumentCandidateConfirm,
              confirming: t.reviewedDocumentCandidateConfirming,
              openDocument: t.reviewedDocumentCandidateOpenDocument,
            }}
            companyId={activeCompanyId}
            canReconcile={access.canReconcileBookkeeping}
          />
        ) : null}

        {bankOriginatedResult.ok ? (
          <BankOriginatedFlowOverview
            candidates={bankOriginatedResult.candidates}
            counts={bankOriginatedResult.counts}
            labels={{
              title: t.bankOriginatedTitle,
              help: t.bankOriginatedHelp,
              total: t.bankOriginatedTotal,
              bankFee: t.bankOriginatedBankFee,
              interest: t.bankOriginatedInterest,
              details: t.bankOriginatedDetails,
              readOnlyBadge: t.bankOriginatedReadOnlyBadge,
              proposedEvent: t.bankOriginatedProposedEvent,
              noPostingAccount: t.bankOriginatedNoPostingAccount,
              charge: t.eventCharge,
              credit: t.eventCredit,
            }}
          />
        ) : null}

        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div className="rounded-lg border bg-gray-50 p-4">
            <p className="text-sm text-gray-600">
              {t.transactions}
            </p>
            <p className="mt-1 text-2xl font-bold">
              {reconciliation.transactionCount}
            </p>
          </div>

          <div className="rounded-lg border bg-green-50 p-4">
            <p className="text-sm text-green-700">
              {t.strong}
            </p>
            <p className="mt-1 text-2xl font-bold text-green-700">
              {reconciliation.counts.uniqueStrong}
            </p>
          </div>

          <div className="rounded-lg border bg-amber-50 p-4">
            <p className="text-sm text-amber-700">
              {t.possible}
            </p>
            <p className="mt-1 text-2xl font-bold text-amber-700">
              {reconciliation.counts.possible}
            </p>
          </div>

          <div className="rounded-lg border bg-orange-50 p-4">
            <p className="text-sm text-orange-700">
              {t.ambiguous}
            </p>
            <p className="mt-1 text-2xl font-bold text-orange-700">
              {reconciliation.counts.ambiguousStrong}
            </p>
          </div>

          <div className="rounded-lg border bg-gray-50 p-4">
            <p className="text-sm text-gray-600">
              {t.none}
            </p>
            <p className="mt-1 text-2xl font-bold">
              {reconciliation.counts.none}
            </p>
          </div>
        </div>

        <div className="mt-6 rounded-lg border bg-white p-4">
          <p className="text-sm font-semibold text-gray-900">{classificationT.filterTitle}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {[
              ["active", classificationT.filterActive, classificationCounts.active],
              ["all", classificationT.filterAll, classificationCounts.all],
              ["personal", classificationT.filterPersonal, classificationCounts.personal],
              ["excluded", classificationT.filterExcluded, classificationCounts.excluded],
              ["review", classificationT.filterReview, classificationCounts.review],
            ].map(([view, label, count]) => (
              <Link
                key={String(view)}
                href={`/banki/${bankAccountId}/afstemming?view=${view}`}
                className={
                  requestedView === view
                    ? "rounded-full border border-slate-900 bg-slate-900 px-3 py-1.5 text-sm font-semibold text-white"
                    : "rounded-full border bg-white px-3 py-1.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                }
              >
                {String(label)} · {Number(count)}
              </Link>
            ))}
          </div>
        </div>

        <div className="mt-6 space-y-3">
          {transactions.length === 0 ? (
            <p className="text-gray-600">
              {t.noTransactions}
            </p>
          ) : (
            transactions.map((transaction) => {
              const resolution =
                resolutionByTransactionId.get(
                  transaction.id
                );

              const state =
                resolution?.state ?? "NONE";

              const classificationRecord =
                classificationByTransactionId.get(transaction.id) ?? null;
              const classification = classificationRecord?.classification ?? null;
              const documentWorkExcluded =
                classificationExcludesDocumentCoverage(classification);
              const allCurrentCandidateFlowsExcluded =
                classification === "PERSONAL" || classification === "INTERNAL_TRANSFER";
              const deterministicClassificationSuggestion =
                suggestBankTransactionClassification({
                  text: transaction.text,
                  amount: transaction.amount,
                  sourceRawData: transaction.sourceRawData ?? null,
                });
              const learnedClassificationSuggestion =
                learnedClassificationSuggestions.get(
                  normalizeBankClassificationPatternText(transaction.text),
                ) ?? null;
              const classificationSuggestion =
                deterministicClassificationSuggestion ??
                (learnedClassificationSuggestion?.classification === "PERSONAL" &&
                !coveragePolicy.allowsPersonalTransactionExclusion
                  ? null
                  : learnedClassificationSuggestion);

              const bookingCandidates = documentWorkExcluded
                ? []
                : state === "UNIQUE_STRONG" ||
                    state === "AMBIGUOUS_STRONG"
                  ? resolution?.strongCandidates ?? []
                  : state === "POSSIBLE"
                    ? resolution?.possibleCandidates ?? []
                    : [];

              const confirmedEventLinks =
                confirmedEventLinksByTransactionId.get(
                  transaction.id
                ) ?? [];
              const confirmedReviewedDocumentLinks =
                confirmedReviewedDocumentLinksByTransactionId.get(
                  transaction.id
                ) ?? [];

              const eventCandidates =
                allCurrentCandidateFlowsExcluded || confirmedEventLinks.length > 0
                  ? []
                  : eventCandidatesByTransactionId.get(
                      transaction.id
                    ) ?? [];

              const crossLayer = combineBankReconciliationCandidates(
                bookingCandidates,
                eventCandidates,
              );
              const confirmedReceiptIds = new Set(
                confirmedEventLinks.flatMap(
                  (link) => link.primaryReceiptIds,
                ),
              );
              const candidates =
                crossLayer.standaloneBookingCandidates.filter(
                  (candidate) =>
                    !confirmedReceiptIds.has(candidate.receiptId),
                );
              const eventGroups = crossLayer.eventGroups;
              const hasObligationContextCandidate = eventGroups.some(
                (group) =>
                  group.bookingCandidates.length > 0 ||
                  group.eventCandidate.sourceDocuments.some(
                    (sourceDocument) =>
                      sourceDocument.bookingEntries.length > 0,
                  ),
              );
              const allEventGroupsHaveObligationContext =
                eventGroups.length > 0 &&
                eventGroups.every(
                  (group) =>
                    group.bookingCandidates.length > 0 ||
                    group.eventCandidate.sourceDocuments.some(
                      (sourceDocument) =>
                        sourceDocument.bookingEntries.length > 0,
                    ),
                );

              const classificationBadge = classification
                ? {
                    text: classification === "PERSONAL"
                      ? classificationT.personal
                      : classification === "INTERNAL_TRANSFER"
                        ? classificationT.internalTransfer
                        : classification === "NON_DOCUMENT"
                          ? classificationT.nonDocument
                          : classification === "BUSINESS"
                            ? classificationT.business
                            : classificationT.review,
                    className: classification === "PERSONAL"
                      ? "bg-violet-100 text-violet-800"
                      : classification === "BUSINESS"
                        ? "bg-emerald-100 text-emerald-800"
                        : classification === "REVIEW"
                          ? "bg-amber-100 text-amber-800"
                          : "bg-slate-100 text-slate-800",
                  }
                : null;

              const badge =
                classificationBadge ??
                (confirmedEventLinks.length > 0 || confirmedReviewedDocumentLinks.length > 0
                  ? {
                      text: t.eventMatchConfirmedBadge,
                      className:
                        "bg-emerald-100 text-emerald-800",
                    }
                  : hasObligationContextCandidate
                    ? {
                        text: t.obligationPaymentCandidateBadge,
                        className:
                          "bg-indigo-100 text-indigo-800",
                      }
                    : state === "UNIQUE_STRONG"
                      ? {
                          text: t.strongBadge,
                          className:
                            "bg-green-100 text-green-700",
                        }
                      : state === "POSSIBLE"
                        ? {
                            text: t.possibleBadge,
                            className:
                              "bg-amber-100 text-amber-800",
                          }
                        : state === "AMBIGUOUS_STRONG"
                          ? {
                              text: t.ambiguousBadge,
                              className:
                                "bg-orange-100 text-orange-800",
                            }
                          : eventGroups.length > 0
                            ? {
                                text: t.financialEventCandidateBadge,
                                className:
                                  "bg-indigo-100 text-indigo-800",
                              }
                            : {
                                text: t.noneBadge,
                                className:
                                  "bg-gray-100 text-gray-700",
                              });

              return (
                <div
                  key={transaction.id}
                  id={`transaction-${transaction.id}`}
                  className="scroll-mt-6 rounded-lg border p-4"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="font-semibold">
                        {transaction.text}
                      </p>

                      <p className="mt-1 text-sm text-gray-600">
                        {formatReconciliationDate(transaction.date)}
                      </p>
                    </div>

                    <p className="font-semibold">
                      {formatNumber(Number(transaction.amount))} kr.
                    </p>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-block rounded-full px-3 py-1 text-sm font-medium ${badge.className}`}
                    >
                      {badge.text}
                    </span>
                    {access.canReconcileBookkeeping && !documentWorkExcluded && confirmedEventLinks.length === 0 && confirmedReviewedDocumentLinks.length === 0 ? (
                      <Link
                        href={`/banki/${bankAccountId}/afstemming/handvirkt?transaction=${transaction.id}`}
                        className="rounded-lg border px-3 py-1 text-sm font-semibold text-gray-700 hover:bg-gray-50"
                      >
                        {t.manualReconcile}
                      </Link>
                    ) : null}
                  </div>

                  {classificationRecord?.householdExpense ? (
                    <Link className="mt-2 inline-block text-sm font-semibold underline" href={`/banki/${bankAccountId}/afstemming?view=all&layout=visual`}>
                      {language === 'is' ? 'Heimilisútgjöld staðfest – skoða eða leiðrétta í sjónrænni afstemmingu' : 'Household expense confirmed – review or correct in visual reconciliation'}
                    </Link>
                  ) : access.canReconcileBookkeeping ? (
                    <BankTransactionClassificationControls
                      companyId={activeCompanyId}
                      bankAccountId={bankAccountId}
                      bankTransactionId={transaction.id}
                      classification={classification}
                      allowPersonal={coveragePolicy.allowsPersonalTransactionExclusion}
                      suggestedClassification={classificationSuggestion?.classification ?? null}
                      labels={classificationT}
                    />
                  ) : null}

                  {candidates.length > 0 && !documentWorkExcluded ? (
                    <div className="mt-3 space-y-2">
                      {candidates.map((candidate) => (
                        <div
                          key={`${candidate.receiptEntryId}-${candidate.reason}`}
                          className="rounded-lg border bg-gray-50 p-3 text-sm"
                        >
                          <p className="font-medium">
                            {reasonText(candidate.reason)}
                          </p>

                          <p className="mt-1 text-gray-700">
                            {t.booking}:{" "}
                            {candidate.entryText ||
                              candidate.description ||
                              "—"}
                          </p>

                          <p className="mt-1 text-gray-600">
                            {t.account}:{" "}
                            <strong>
                              {candidate.account}
                            </strong>
                            {" · "}
                            {formatNumber(
                              candidate.bookingAmount
                            )}{" "}
                            kr.
                          </p>
                        </div>
                      ))}
                    </div>
                  ) : null}

                  {confirmedReviewedDocumentLinks.length > 0 ? (
                    <div className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50 p-3">
                      <p className="text-sm font-semibold text-emerald-900">
                        {t.manualConfirmedTitle}
                      </p>
                      <p className="mt-1 text-xs text-emerald-800">
                        {t.manualConfirmedHelp}
                      </p>
                      <div className="mt-3 space-y-2">
                        {confirmedReviewedDocumentLinks.map((link) => (
                          <div
                            key={link.reconciliationId}
                            className="rounded-lg border border-emerald-200 bg-white p-3 text-sm"
                          >
                            <div className="flex flex-wrap items-start justify-between gap-3">
                              <div>
                                <p className="font-medium text-emerald-950">
                                  {t.sourceReceipt} #{link.receiptId}
                                  {link.merchantName ? ` · ${link.merchantName}` : ""}
                                </p>
                                <p className="mt-1 text-gray-600">
                                  {link.documentDate ? formatReconciliationDate(link.documentDate) : "—"}
                                  {link.totalAmount !== null ? ` · ${formatNumber(link.totalAmount)} kr.` : ""}
                                </p>
                                {link.confirmedAt ? (
                                  <p className="mt-1 text-xs font-medium text-emerald-800">
                                    {t.confirmedOn}: {formatReconciliationDate(link.confirmedAt)}
                                  </p>
                                ) : null}
                              </div>
                              <Link
                                href={`/fylgiskjol/${link.receiptId}?document=${link.documentId}`}
                                className="rounded-lg border border-emerald-200 bg-white px-3 py-2 text-sm font-semibold text-emerald-900 hover:bg-emerald-50"
                              >
                                {t.reviewedDocumentCandidateOpenDocument}
                              </Link>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : null}

                  {confirmedEventLinks.length > 0 ? (
                    <div className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50 p-3">
                      <p className="text-sm font-semibold text-emerald-900">
                        {t.eventMatchConfirmed}
                      </p>
                      <p className="mt-1 text-xs text-emerald-800">
                        {t.eventMatchConfirmedHelp}
                      </p>

                      <div className="mt-3 space-y-2">
                        {confirmedEventLinks.map((link) => {
                          const pendingSourceDocuments =
                            link.sourceDocuments.filter(
                              hasPendingSourceDocumentBooking,
                            );

                          return (
                          <div
                            key={`${link.reconciliationId}-${link.paymentId}`}
                            className="rounded-lg border border-emerald-200 bg-white p-3 text-sm"
                          >
                            <p className="font-medium text-emerald-950">
                              {t.financialEvent} #{link.eventId}
                              {" · "}
                              {link.eventType === "CHARGE"
                                ? t.eventCharge
                                : t.eventCredit}
                            </p>
                            <p className="mt-1 text-gray-600">
                              {link.eventDate
                                ? formatReconciliationDate(link.eventDate)
                                : "—"}
                              {" · "}
                              {formatFinancialEventAmount(link.amount, link.currency)}
                            </p>
                            {link.externalReference ? (
                              <p className="mt-1 text-gray-600">
                                {t.reference}: {link.externalReference}
                              </p>
                            ) : null}
                            {link.primaryReceiptIds.length > 0 ? (
                              <p className="mt-1 text-gray-600">
                                {t.sourceReceipt}: {link.primaryReceiptIds
                                  .map((receiptId) => `#${receiptId}`)
                                  .join(", ")}
                              </p>
                            ) : null}
                            {link.confirmedAt ? (
                              <p className="mt-2 font-medium text-emerald-800">
                                {t.confirmedOn}: {formatReconciliationDate(link.confirmedAt)}
                              </p>
                            ) : null}

                            {pendingSourceDocuments.length > 0 ? (
                              <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-amber-950">
                                <p className="font-semibold">
                                  {t.bookingPendingAfterPayment}
                                </p>
                                <p className="mt-1 text-xs text-amber-800">
                                  {t.bookingPendingAfterPaymentHelp}
                                </p>
                                <div className="mt-2 space-y-2">
                                  {pendingSourceDocuments.map(
                                    (sourceDocument) => {
                                      const bookingState =
                                        getSourceDocumentBookingState(
                                          sourceDocument,
                                        );
                                      const statusText =
                                        bookingState ===
                                        "REVIEWED_NOT_BOOKED"
                                          ? t.reviewedNotBooked
                                          : t.notBooked;

                                      return (
                                        <div
                                          key={`${sourceDocument.receiptId}-${sourceDocument.documentId ?? "none"}`}
                                          className="rounded border border-amber-200 bg-white p-2"
                                        >
                                          <p className="font-medium">
                                            {t.sourceReceipt} #{sourceDocument.receiptId}
                                            {" · "}
                                            {statusText}
                                          </p>
                                          <div className="mt-2 space-y-1 text-gray-700">
                                            {sourceDocument.bookingEntries.map(
                                              (entry) => (
                                                <p key={entry.id}>
                                                  <strong>{entry.account}</strong>
                                                  {" · "}
                                                  {entry.text}
                                                  {" · "}
                                                  {entry.debit > 0
                                                    ? `${t.debit} ${formatNumber(entry.debit)} kr.`
                                                    : `${t.credit} ${formatNumber(entry.credit)} kr.`}
                                                </p>
                                              ),
                                            )}
                                          </div>
                                        </div>
                                      );
                                    },
                                  )}
                                </div>
                              </div>
                            ) : null}
                          </div>
                          );
                        })}
                      </div>
                    </div>
                  ) : eventGroups.length > 0 ? (
                    <div className="mt-3 rounded-lg border border-indigo-200 bg-indigo-50 p-3">
                      <p className="text-sm font-semibold text-indigo-900">
                        {allEventGroupsHaveObligationContext
                          ? t.obligationPaymentCandidateTitle
                          : t.financialEventCandidates}
                      </p>
                      <p className="mt-1 text-xs text-indigo-800">
                        {allEventGroupsHaveObligationContext
                          ? t.obligationPaymentCandidateHelp
                          : t.financialEventCandidateHelp}
                      </p>

                      <div className="mt-3 space-y-2">
                        {eventGroups.map((group) => {
                          const candidate = group.eventCandidate;
                          const sourceDocumentsWithBooking =
                            candidate.sourceDocuments.filter(
                              (sourceDocument) =>
                                sourceDocument.bookingEntries.length > 0,
                            );
                          const hasPendingDocumentBooking =
                            sourceDocumentsWithBooking.some(
                              hasPendingSourceDocumentBooking,
                            );

                          return (
                            <div
                              key={`${candidate.bankTransactionId}-${candidate.eventId}`}
                              className="rounded-lg border border-indigo-200 bg-white p-3 text-sm"
                            >
                              <div className="flex flex-wrap items-start justify-between gap-3">
                                <div className="min-w-0 flex-1">
                                  <p className="font-medium">
                                    {t.financialEvent} #{candidate.eventId}
                                    {" · "}
                                    {candidate.eventType === "CHARGE"
                                      ? t.eventCharge
                                      : t.eventCredit}
                                  </p>
                                  <p className="mt-1 text-gray-700">
                                    {eventReasonText(candidate.reason)}
                                  </p>
                                  <p className="mt-1 text-gray-600">
                                    {formatReconciliationDate(
                                      candidate.eventDate,
                                    )}
                                    {" · "}
                                    {formatFinancialEventAmount(
                                      candidate.eventAmount,
                                      "ISK",
                                    )}
                                  </p>
                                  {candidate.externalReference ? (
                                    <p className="mt-1 text-gray-600">
                                      {t.reference}: {candidate.externalReference}
                                    </p>
                                  ) : null}
                                  {group.sharedReceiptIds.length > 0 ? (
                                    <p className="mt-1 font-medium text-indigo-800">
                                      {t.sourceReceipt}: {group.sharedReceiptIds
                                        .map((receiptId) => `#${receiptId}`)
                                        .join(", ")}
                                    </p>
                                  ) : null}
                                  {candidate.evidence.includes(
                                    "EXACT_EVENT_REFERENCE"
                                  ) ? (
                                    <p className="mt-1 font-medium text-indigo-800">
                                      {t.referenceAlsoMatches}
                                    </p>
                                  ) : null}

                                  {group.bookingCandidates.length > 0 ? (
                                    <div className="mt-3 rounded-lg border border-gray-200 bg-gray-50 p-3">
                                      <p className="font-medium text-gray-800">
                                        {t.bookingEvidence}
                                      </p>
                                      <div className="mt-2 space-y-2">
                                        {group.bookingCandidates.map(
                                          (bookingCandidate) => (
                                            <div
                                              key={bookingCandidate.receiptEntryId}
                                              className="text-gray-700"
                                            >
                                              <p>
                                                {bookingCandidate.entryText ||
                                                  bookingCandidate.description ||
                                                  "—"}
                                              </p>
                                              <p className="mt-1 text-gray-600">
                                                {t.account}: {" "}
                                                <strong>
                                                  {bookingCandidate.account}
                                                </strong>
                                                {" · "}
                                                {formatNumber(
                                                  bookingCandidate.bookingAmount,
                                                )}{" "}
                                                kr.
                                              </p>
                                            </div>
                                          ),
                                        )}
                                      </div>
                                    </div>
                                  ) : null}

                                  {group.bookingCandidates.length === 0 &&
                                  sourceDocumentsWithBooking.length > 0 ? (
                                    <div
                                      className={`mt-3 rounded-lg border p-3 ${
                                        hasPendingDocumentBooking
                                          ? "border-amber-200 bg-amber-50"
                                          : "border-gray-200 bg-gray-50"
                                      }`}
                                    >
                                      <p
                                        className={`font-medium ${
                                          hasPendingDocumentBooking
                                            ? "text-amber-950"
                                            : "text-gray-800"
                                        }`}
                                      >
                                        {t.documentBookingEvidence}
                                      </p>
                                      <div className="mt-2 space-y-2">
                                        {sourceDocumentsWithBooking.map(
                                          (sourceDocument) => {
                                            const bookingState =
                                              getSourceDocumentBookingState(
                                                sourceDocument,
                                              );
                                            const statusText =
                                              bookingState === "BOOKED"
                                                ? t.booked
                                                : bookingState ===
                                                    "REVIEWED_NOT_BOOKED"
                                                  ? t.reviewedNotBooked
                                                  : t.notBooked;

                                            return (
                                              <div
                                                key={`${sourceDocument.receiptId}-${sourceDocument.documentId ?? "none"}`}
                                                className="rounded border border-amber-200 bg-white p-2 text-gray-700"
                                              >
                                                <p className="font-medium text-gray-900">
                                                  {t.sourceReceipt} #{sourceDocument.receiptId}
                                                  {" · "}
                                                  {statusText}
                                                </p>
                                                <div className="mt-2 space-y-1">
                                                  {sourceDocument.bookingEntries.map(
                                                    (entry) => (
                                                      <p key={entry.id}>
                                                        <strong>{entry.account}</strong>
                                                        {" · "}
                                                        {entry.text}
                                                        {" · "}
                                                        {entry.debit > 0
                                                          ? `${t.debit} ${formatNumber(entry.debit)} kr.`
                                                          : `${t.credit} ${formatNumber(entry.credit)} kr.`}
                                                      </p>
                                                    ),
                                                  )}
                                                </div>
                                              </div>
                                            );
                                          },
                                        )}
                                      </div>
                                      {hasPendingDocumentBooking ? (
                                        <p className="mt-2 text-xs font-medium text-amber-900">
                                          {t.paymentConfirmationDoesNotBook}
                                        </p>
                                      ) : null}
                                    </div>
                                  ) : null}
                                </div>

                                {access.canReconcileBookkeeping ? (
                                  <ConfirmFinancialEventMatchForm
                                    companyId={activeCompanyId}
                                    bankTransactionId={transaction.id}
                                    eventId={candidate.eventId}
                                    confirmLabel={
                                      group.bookingCandidates.length > 0 ||
                                      sourceDocumentsWithBooking.length > 0
                                        ? t.confirmObligationPayment
                                        : t.confirmEventMatch
                                    }
                                    pendingLabel={
                                      group.bookingCandidates.length > 0 ||
                                      sourceDocumentsWithBooking.length > 0
                                        ? t.confirmingObligationPayment
                                        : t.confirmingEventMatch
                                    }
                                  />
                                ) : null}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ) : null}
                </div>
              );
            })
          )}
        </div>
      </div>
    </main>
  );
}
