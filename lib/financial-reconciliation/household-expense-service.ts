import { Prisma, type PrismaClient } from '../../app/generated/prisma/client';
import { resolveCompanyReconciliationPolicy } from './company-policy';
import { HOUSEHOLD_PAYMENT_METHODS, hasHouseholdExpenseMetadata, householdExpenseFromMetadata, householdExpenseAmount, type HouseholdExpense, type HouseholdExpenseInput } from './household-expense';
import { householdExpenseTestStorageEnabled } from './household-expense-storage';

const SOURCE = 'BANK_TRANSACTION';
type Scope = { companyId: number; userId: number; bankAccountId: number; bankTransactionId: number; prisma: PrismaClient };
const positive = (id: unknown): id is number => typeof id === 'number' && Number.isSafeInteger(id) && id > 0;
const keyFor = (companyId: number, bankId: number) => ({ companyId, sourceType: SOURCE, sourceKey: String(bankId) });

/** Shared server-side protection for other bank-confirmation paths. A malformed
 * household record is also protected, rather than silently discarded. */
export async function assertNoHouseholdExpense(tx: Prisma.TransactionClient, companyId: number, bankId: number) {
  const existing = await tx.financialSourceClassification.findUnique({
    where: { companyId_sourceType_sourceKey: keyFor(companyId, bankId) }, select: { metadata: true },
  });
  if (hasHouseholdExpenseMetadata(existing?.metadata)) throw Error('HOUSEHOLD_EXPENSE_CONFLICT');
}

function requireTestScope(input: Scope) {
  if (!householdExpenseTestStorageEnabled()) throw Error('HOUSEHOLD_TEST_STORAGE_ONLY');
  if (![input.companyId, input.userId, input.bankAccountId, input.bankTransactionId].every(positive)) throw Error('INVALID_HOUSEHOLD_EXPENSE');
}

async function loadBank(tx: Prisma.TransactionClient, input: Scope, requirePersonalOnly: boolean) {
  const bank = await tx.bankTransaction.findFirst({
    where: { id: input.bankTransactionId, bankAccountId: input.bankAccountId,
      bankAccount: { companyId: input.companyId, isActive: true, company: { isActive: true } } },
    select: { id: true, status: true, amount: true, bankAccount: { select: { company: { select: {
      taxIdentityType: true, personalBusinessUse: true, reconciliationCoverageOverride: true,
    } } } } },
  });
  if (!bank) throw Error('BANK_TRANSACTION_NOT_FOUND');
  const policy = resolveCompanyReconciliationPolicy(bank.bankAccount.company);
  if (requirePersonalOnly && !policy.isPersonalOnly) throw Error('PERSONAL_ONLY_REQUIRED');
  return { bank, policy };
}

async function requireUnallocated(tx: Prisma.TransactionClient, input: Scope, status: string) {
  if (status !== 'UNRECONCILED') throw Error('RECONCILED_TRANSACTION_CANNOT_BE_EXCLUDED');
  const link = await tx.financialReconciliationParticipant.findFirst({ where: {
    sourceType: SOURCE, sourceKey: String(input.bankTransactionId),
    reconciliation: { companyId: input.companyId, status: { notIn: ['VOID', 'REJECTED'] } },
  }, select: { id: true } });
  const payment = await tx.financialEventPayment.findFirst({ where: {
    bankTransactionId: input.bankTransactionId, status: { notIn: ['VOID', 'REJECTED'] },
  }, select: { id: true } });
  if (link || payment) throw Error('HOUSEHOLD_EXPENSE_CONFLICT');
  // Family/ordinary allocations may be stored outside the Prisma schema. The
  // test release does not create or alter the allocation table.
  const tables = await tx.$queryRaw<{ present: boolean }[]>`
    SELECT to_regclass('public."BankAllocationClaim"') IS NOT NULL AS present`;
  if (tables.length !== 1) throw Error('HOUSEHOLD_EXPENSE_CONFLICT');
  if (tables[0].present) {
    const claims = await tx.$queryRaw<{ bankTransactionId: number }[]>`
      SELECT "bankTransactionId" FROM public."BankAllocationClaim"
      WHERE "bankTransactionId" = ${input.bankTransactionId} AND state <> 'RELEASED'`;
    if (claims.length) throw Error('HOUSEHOLD_EXPENSE_CONFLICT');
  }
}

function readReason(raw: unknown, required = false) {
  if (raw !== undefined && raw !== null && typeof raw !== 'string') throw Error('INVALID_HOUSEHOLD_EXPENSE');
  const reason = (typeof raw === 'string' ? raw.trim() : '') || null;
  if ((reason?.length ?? 0) > 500 || (required && (reason?.length ?? 0) < 8)) throw Error('REASON_REQUIRED');
  return reason;
}

async function getExisting(tx: Prisma.TransactionClient, input: Scope) {
  return tx.financialSourceClassification.findUnique({ where: { companyId_sourceType_sourceKey: keyFor(input.companyId, input.bankTransactionId) } });
}

type Existing = Awaited<ReturnType<typeof getExisting>>;
function checkedExpense(existing: Existing): HouseholdExpense | null {
  const expense = householdExpenseFromMetadata(existing?.metadata);
  if (hasHouseholdExpenseMetadata(existing?.metadata) && (!expense || existing?.classification !== 'PERSONAL')) throw Error('HOUSEHOLD_EXPENSE_CONFLICT');
  return expense;
}

async function audit(tx: Prisma.TransactionClient, input: Scope, existing: Existing, expense: HouseholdExpense | null, reason: string | null, action: string) {
  await tx.auditEvent.create({ data: {
    companyId: input.companyId, userId: input.userId, entityType: 'BankTransaction', entityId: input.bankTransactionId,
    parentEntityType: 'BankAccount', parentEntityId: input.bankAccountId, source: 'USER', action,
    description: 'Staðfest flokkun heimilisútgjalda; engin bókun.',
    beforeData: existing ? { classification: existing.classification, reason: existing.reason, metadata: existing.metadata } : Prisma.JsonNull,
    afterData: expense ? { classification: 'PERSONAL', reason, householdExpense: expense } : Prisma.JsonNull,
    metadata: { sourceType: SOURCE, sourceKey: String(input.bankTransactionId), reason },
  } });
}

async function save(tx: Prisma.TransactionClient, input: Scope, existing: Existing, expense: HouseholdExpense, reason: string | null, action: string) {
  const key = keyFor(input.companyId, input.bankTransactionId);
  const previousMetadata = existing?.metadata && typeof existing.metadata === 'object' && !Array.isArray(existing.metadata) ? existing.metadata : {};
  const data = { classification: 'PERSONAL', source: 'USER_CONFIRMED', reason,
    confirmedByUserId: input.userId, confirmedAt: new Date(),
    metadata: { ...previousMetadata, bankAccountId: input.bankAccountId, policyContext: 'INDIVIDUAL_PERSONAL_ONLY', householdExpense: expense } };
  await tx.financialSourceClassification.upsert({ where: { companyId_sourceType_sourceKey: key }, create: { ...key, ...data }, update: data });
  await audit(tx, input, existing, expense, reason, action);
}

/** A receipt is supporting evidence only. Never create a receipt, posting or
 * payment, and never add the receipt amount to the bank amount. */
async function validateReceipt(tx: Prisma.TransactionClient, input: Scope, receiptId: number) {
  if (!positive(receiptId)) throw Error('RECEIPT_NOT_FOUND');
  const receipt = await tx.receipt.findFirst({ where: { id: receiptId, companyId: input.companyId }, select: {
    id: true, entries: { select: { id: true } }, aiDetectedDocuments: { select: { id: true } },
    financialEventLinks: { select: { id: true } },
  } });
  if (!receipt) throw Error('RECEIPT_NOT_FOUND');
  if (receipt.entries.length || receipt.financialEventLinks.length) throw Error('RECEIPT_ALREADY_ALLOCATED');
  const links = await tx.financialReconciliationParticipant.findFirst({ where: {
    reconciliation: { companyId: input.companyId, status: { notIn: ['VOID', 'REJECTED'] } },
    OR: [ { sourceType: 'RECEIPT', sourceKey: String(receiptId) },
      { sourceType: 'AI_DETECTED_DOCUMENT', sourceKey: { in: receipt.aiDetectedDocuments.map(d => String(d.id)) } } ],
  }, select: { id: true } });
  if (links) throw Error('RECEIPT_ALREADY_ALLOCATED');
  const other = await tx.financialSourceClassification.findFirst({ where: {
    companyId: input.companyId, sourceType: SOURCE, sourceKey: { not: String(input.bankTransactionId) },
    metadata: { path: ['householdExpense', 'receiptIds'], array_contains: [receiptId] },
  }, select: { id: true } });
  if (other) throw Error('RECEIPT_ALREADY_ALLOCATED');
}

export async function confirmHouseholdExpense(input: Scope & HouseholdExpenseInput) {
  requireTestScope(input);
  if (!positive(input.accountId)) throw Error('INVALID_EXPENSE_ACCOUNT');
  if (!HOUSEHOLD_PAYMENT_METHODS.includes(input.paymentMethod)) throw Error('INVALID_PAYMENT_METHOD');
  return input.prisma.$transaction(async tx => {
    const { bank } = await loadBank(tx, input, true);
    const amount = householdExpenseAmount(bank.amount.toFixed());
    if (!amount) throw Error('INVALID_AMOUNT');
    await requireUnallocated(tx, input, bank.status);
    const existing = await getExisting(tx, input);
    const old = checkedExpense(existing);
    if (existing && !['PERSONAL', 'REVIEW'].includes(existing.classification)) throw Error('HOUSEHOLD_EXPENSE_CONFLICT');
    if (old && old.amount !== amount) throw Error('HOUSEHOLD_EXPENSE_CONFLICT');
    const account = await tx.account.findFirst({ where: {
      id: input.accountId, companyId: input.companyId, isActive: true, entryRole: 'EXPENSE',
    }, select: { id: true, number: true, name: true } });
    if (!account) throw Error('INVALID_EXPENSE_ACCOUNT');
    const receiptIds = [...(old?.receiptIds ?? [])];
    if (input.receiptId !== undefined && input.receiptId !== null && !receiptIds.includes(input.receiptId)) {
      await validateReceipt(tx, input, input.receiptId); receiptIds.push(input.receiptId);
    }
    const expense: HouseholdExpense = { version: 'household-expense-v1', accountId: account.id,
      accountNumber: account.number, accountName: account.name, paymentMethod: input.paymentMethod, receiptIds, amount };
    if (old && JSON.stringify(old) === JSON.stringify(expense)) return;
    const reason = readReason(input.reason, !!old);
    await save(tx, input, existing, expense, reason, old ? 'CORRECT_HOUSEHOLD_EXPENSE' : 'CONFIRM_HOUSEHOLD_EXPENSE');
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
}

export async function clearHouseholdExpense(input: Scope & { reason: string }) {
  requireTestScope(input);
  const reason = readReason(input.reason, true);
  return input.prisma.$transaction(async tx => {
    // Corrections remain available if the company profile has subsequently changed.
    await loadBank(tx, input, false);
    const existing = await getExisting(tx, input);
    if (!existing || !checkedExpense(existing)) throw Error('HOUSEHOLD_EXPENSE_NOT_FOUND');
    await tx.financialSourceClassification.delete({ where: { id: existing.id } });
    await audit(tx, input, existing, null, reason, 'CLEAR_HOUSEHOLD_EXPENSE');
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
}

export async function attachHouseholdExpenseReceipt(input: Scope & { receiptId: number }) {
  requireTestScope(input);
  return input.prisma.$transaction(async tx => {
    const { bank } = await loadBank(tx, input, true);
    await requireUnallocated(tx, input, bank.status);
    const existing = await getExisting(tx, input);
    const expense = checkedExpense(existing);
    if (!existing || !expense) throw Error('HOUSEHOLD_EXPENSE_NOT_FOUND');
    if (expense.amount !== householdExpenseAmount(bank.amount.toFixed())) throw Error('HOUSEHOLD_EXPENSE_CONFLICT');
    if (expense.receiptIds.includes(input.receiptId)) return;
    await validateReceipt(tx, input, input.receiptId);
    await save(tx, input, existing, { ...expense, receiptIds: [...expense.receiptIds, input.receiptId] }, existing.reason, 'ATTACH_HOUSEHOLD_EXPENSE_RECEIPT');
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
}
