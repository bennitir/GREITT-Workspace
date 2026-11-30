import assert from 'node:assert/strict';
import test from 'node:test';
import type { PrismaClient } from '../../app/generated/prisma/client';
import { confirmHouseholdExpense, clearHouseholdExpense, attachHouseholdExpenseReceipt, assertNoHouseholdExpense } from './household-expense-service';

// In-memory transaction double: never opens a database connection.
const scope = { companyId: 2, userId: 9, bankAccountId: 3, bankTransactionId: 332 };
const input = { ...scope, accountId: 7, paymentMethod: 'UNKNOWN' as const };
const testEnvironment = () => {
  const saved = { ...process.env };
  delete process.env.VERCEL; delete process.env.VERCEL_ENV;
  delete process.env.NEXT_PUBLIC_SUPABASE_URL; delete process.env.SUPABASE_URL; delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  process.env.DATABASE_URL = 'postgresql://v03_reconciliation_runtime_20261031:fake@127.0.0.1:55432/gloggt_v03_reconciliation_test_20261031';
  return () => {
    for (const key of Object.keys(process.env)) if (!(key in saved)) delete process.env[key];
    Object.assign(process.env, saved);
  };
};
function fixture() {
  let record: any = null;
  const audits: any[] = [];
  let personal = 'PERSONAL_ONLY', status = 'UNRECONCILED', amount = '-3949', accountExists = true;
  let occupied = false, receiptAllocated = false, wrongTenant = false, failAudit = false;
  const tx = {
    bankTransaction: { findFirst: async ({ where }: any) => !wrongTenant && where.bankAccount.companyId === 2 && where.bankAccountId === 3 && where.id === 332 ? {
      id: 332, status, amount: { toFixed: () => amount }, bankAccount: { company: { taxIdentityType: 'INDIVIDUAL', personalBusinessUse: personal } },
    } : null },
    account: { findFirst: async ({ where }: any) => accountExists && where.companyId === 2 && where.entryRole === 'EXPENSE' && where.id === 7 ? { id: 7, number: '4300', name: 'Heilsa' } : null },
    financialReconciliationParticipant: { findFirst: async ({ where }: any) => where.sourceType === 'BANK_TRANSACTION' && occupied ? { id: 1 } : null },
    financialEventPayment: { findFirst: async () => null },
    $queryRaw: async () => [{ present: false }],
    receipt: { findFirst: async ({ where }: any) => where.companyId === 2 && where.id === 15 ? { id: 15, entries: receiptAllocated ? [{ id: 1 }] : [], aiDetectedDocuments: [], financialEventLinks: [] } : null },
    financialSourceClassification: {
      findUnique: async () => record,
      findFirst: async () => null,
      upsert: async ({ create, update }: any) => { record = record ? { ...record, ...update } : { id: 1, ...create }; return record; },
      delete: async () => { record = null; },
    },
    auditEvent: { create: async ({ data }: any) => { if (failAudit) throw Error('AUDIT_FAILED'); audits.push(data); } },
  };
  const prisma = { $transaction: async (work: (tx: any) => Promise<unknown>, options: any) => {
    assert.equal(options.isolationLevel, 'Serializable');
    const before = record; const count = audits.length;
    try { return await work(tx); } catch (error) { record = before; audits.splice(count); throw error; }
  } } as unknown as PrismaClient;
  return { prisma, tx, get record() { return record; }, audits,
    personal: (value: string) => { personal = value; }, status: (value: string) => { status = value; }, amount: (value: string) => { amount = value; },
    noAccount: () => { accountExists = false; }, occupy: () => { occupied = true; }, allocateReceipt: () => { receiptAllocated = true; }, wrongTenant: () => { wrongTenant = true; }, failAudit: () => { failAudit = true; } };
}

test('A01 confirm, retry, correct, attach, undo: one canonical classification, no bank or ledger mutation', async () => {
  const restore = testEnvironment();
  try {
    const f = fixture();
    await confirmHouseholdExpense({ ...input, prisma: f.prisma });
    assert.equal(f.record.classification, 'PERSONAL');
    assert.equal(f.record.metadata.householdExpense.amount, '3949');
    assert.equal(f.record.metadata.householdExpense.paymentMethod, 'UNKNOWN');
    assert.equal(f.audits.length, 1);
    await confirmHouseholdExpense({ ...input, prisma: f.prisma });
    assert.equal(f.audits.length, 1);
    await assert.rejects(assertNoHouseholdExpense(f.tx as any, 2, 332), /HOUSEHOLD_EXPENSE_CONFLICT/);
    await confirmHouseholdExpense({ ...input, paymentMethod: 'CARD', reason: 'Staðfest kort', prisma: f.prisma });
    await attachHouseholdExpenseReceipt({ ...scope, receiptId: 15, prisma: f.prisma });
    await attachHouseholdExpenseReceipt({ ...scope, receiptId: 15, prisma: f.prisma });
    assert.equal(f.record.metadata.householdExpense.amount, '3949');
    assert.deepEqual(f.record.metadata.householdExpense.receiptIds, [15]);
    assert.equal(f.audits.length, 3);
    await clearHouseholdExpense({ ...scope, reason: 'Leiðrétting bókara', prisma: f.prisma });
    assert.equal(f.record, null);
    assert.equal(f.audits.length, 4);
  } finally { restore(); }
});

test('business/mixed/unconfirmed, wrong company, missing category, incoming or occupied movement are blocked', async () => {
  const restore = testEnvironment();
  try {
    for (const mode of ['BUSINESS_ONLY', 'MIXED_USE', 'UNCONFIRMED']) {
      const f = fixture(); f.personal(mode);
      await assert.rejects(confirmHouseholdExpense({ ...input, prisma: f.prisma }), /PERSONAL_ONLY_REQUIRED/);
      assert.equal(f.record, null);
    }
    const cases: Array<[(f: ReturnType<typeof fixture>) => void, RegExp]> = [
      [f => f.wrongTenant(), /BANK_TRANSACTION_NOT_FOUND/], [f => f.noAccount(), /INVALID_EXPENSE_ACCOUNT/],
      [f => f.status('RECONCILED'), /RECONCILED_TRANSACTION_CANNOT_BE_EXCLUDED/], [f => f.amount('3949'), /INVALID_AMOUNT/],
      [f => f.occupy(), /HOUSEHOLD_EXPENSE_CONFLICT/], [f => f.failAudit(), /AUDIT_FAILED/],
    ];
    for (const [setup, error] of cases) { const f = fixture(); setup(f); await assert.rejects(confirmHouseholdExpense({ ...input, prisma: f.prisma }), error); assert.equal(f.record, null); assert.equal(f.audits.length, 0); }
    const f = fixture(); await confirmHouseholdExpense({ ...input, prisma: f.prisma }); f.allocateReceipt();
    await assert.rejects(attachHouseholdExpenseReceipt({ ...scope, receiptId: 15, prisma: f.prisma }), /RECEIPT_ALREADY_ALLOCATED/);
    assert.deepEqual(f.record.metadata.householdExpense.receiptIds, []);
  } finally { restore(); }
});
