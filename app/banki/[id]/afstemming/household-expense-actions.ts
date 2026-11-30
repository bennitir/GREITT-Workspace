"use server";

import { revalidatePath } from 'next/cache';
import { requireActiveCompanyReadAccess } from '@/lib/core/company-read-access';
import { getRequestAuthContext } from '@/lib/core/request-context';
import { prisma } from '@/lib/prisma';
import { confirmHouseholdExpense, clearHouseholdExpense, attachHouseholdExpenseReceipt } from '@/lib/financial-reconciliation/household-expense-service';
import type { HouseholdExpenseInput } from '@/lib/financial-reconciliation/household-expense';

export type HouseholdExpenseActionResult = { ok: true } | { ok: false; code: string };

async function authorizeHouseholdWrite() {
  const { companyId, access } = await requireActiveCompanyReadAccess();
  const { sessionUser, effectiveUser } = await getRequestAuthContext();
  if (!access.allowed || !access.canReconcileBookkeeping ||
      !['OWNER', 'ADMIN', 'BOOKKEEPER'].includes(access.role ?? '') ||
      !sessionUser || !effectiveUser || sessionUser.id !== effectiveUser.id) return null;
  return { companyId, userId: sessionUser.id };
}

function validIds(...ids: number[]) {
  return ids.every(id => Number.isSafeInteger(id) && id > 0);
}

function refreshHousehold(bankAccountId: number) {
  revalidatePath('/banki');
  revalidatePath(`/banki/${bankAccountId}`);
  revalidatePath(`/banki/${bankAccountId}/afstemming`);
  revalidatePath('/innsyn');
}

function failure(error: unknown): HouseholdExpenseActionResult {
  const code = error instanceof Error ? error.message : '';
  const allowed = ['PERSONAL_ONLY_REQUIRED', 'HOUSEHOLD_EXPENSE_NOT_FOUND', 'INVALID_HOUSEHOLD_EXPENSE',
    'INVALID_EXPENSE_ACCOUNT', 'INVALID_PAYMENT_METHOD', 'BANK_TRANSACTION_NOT_FOUND',
    'RECONCILED_TRANSACTION_CANNOT_BE_EXCLUDED', 'HOUSEHOLD_EXPENSE_CONFLICT', 'REASON_REQUIRED',
    'HOUSEHOLD_TEST_STORAGE_ONLY', 'RECEIPT_NOT_FOUND', 'RECEIPT_ALREADY_ALLOCATED', 'INVALID_AMOUNT', 'NOT_AUTHORIZED'];
  return { ok: false, code: allowed.includes(code) ? code : 'UNAVAILABLE' };
}

export async function confirmHouseholdExpenseAction(
  bankAccountId: number, bankTransactionId: number, input: HouseholdExpenseInput,
): Promise<HouseholdExpenseActionResult> {
  const auth = await authorizeHouseholdWrite();
  if (!auth) return { ok: false, code: 'NOT_AUTHORIZED' };
  if (!validIds(bankAccountId, bankTransactionId) || !input || typeof input !== 'object') return { ok: false, code: 'INVALID_HOUSEHOLD_EXPENSE' };
  try {
    await confirmHouseholdExpense({ ...input, ...auth, bankAccountId, bankTransactionId, prisma });
    refreshHousehold(bankAccountId);
    return { ok: true };
  } catch (error) { return failure(error); }
}

export async function clearHouseholdExpenseAction(
  bankAccountId: number, bankTransactionId: number, reason: string,
): Promise<HouseholdExpenseActionResult> {
  const auth = await authorizeHouseholdWrite();
  if (!auth) return { ok: false, code: 'NOT_AUTHORIZED' };
  if (!validIds(bankAccountId, bankTransactionId) || typeof reason !== 'string') return { ok: false, code: 'INVALID_HOUSEHOLD_EXPENSE' };
  try {
    await clearHouseholdExpense({ ...auth, bankAccountId, bankTransactionId, reason, prisma });
    refreshHousehold(bankAccountId);
    return { ok: true };
  } catch (error) { return failure(error); }
}

export async function attachHouseholdExpenseReceiptAction(
  bankAccountId: number, bankTransactionId: number, receiptId: number,
): Promise<HouseholdExpenseActionResult> {
  const auth = await authorizeHouseholdWrite();
  if (!auth) return { ok: false, code: 'NOT_AUTHORIZED' };
  if (!validIds(bankAccountId, bankTransactionId, receiptId)) return { ok: false, code: 'INVALID_HOUSEHOLD_EXPENSE' };
  try {
    await attachHouseholdExpenseReceipt({ ...auth, bankAccountId, bankTransactionId, receiptId, prisma });
    refreshHousehold(bankAccountId);
    return { ok: true };
  } catch (error) { return failure(error); }
}
