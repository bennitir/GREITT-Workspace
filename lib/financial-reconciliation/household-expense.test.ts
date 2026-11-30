import assert from 'node:assert/strict';
import test from 'node:test';
import { householdExpenseAmount, householdExpenseFromMetadata, hasHouseholdExpenseMetadata } from './household-expense';
import { householdExpenseTestStorageEnabled } from './household-expense-storage';
import { splitVisualWorkQueue } from '../../app/banki/_lib/visual-work-queue';

const expense = { version: 'household-expense-v1', accountId: 7, accountNumber: '4300', accountName: 'Heilsa', paymentMethod: 'UNKNOWN', receiptIds: [], amount: '3949' };

test('exact outgoing amount is retained without rounding or inferring payment method', () => {
  assert.equal(householdExpenseAmount('-3949.000000000'), '3949');
  assert.equal(householdExpenseAmount('-3949.20'), '3949.2');
  for (const value of ['3949', '-0', '-0.00', '-3.141', 'NaN', '-1e4']) assert.equal(householdExpenseAmount(value), null);
});
test('metadata is parsed and malformed household records are still protected', () => {
  assert.deepEqual(householdExpenseFromMetadata({ householdExpense: expense }), expense);
  assert.equal(householdExpenseFromMetadata({ householdExpense: { ...expense, amount: '0' } }), null);
  assert.equal(householdExpenseFromMetadata({ householdExpense: { ...expense, receiptIds: [0] } }), null);
  assert.equal(hasHouseholdExpenseMetadata({ householdExpense: null }), true);
  assert.equal(hasHouseholdExpenseMetadata({ bankAccountId: 1 }), false);
});
test('receipt attachment does not change the stored expense amount', () => {
  const result = householdExpenseFromMetadata({ householdExpense: { ...expense, receiptIds: [1, 1, 2] } });
  assert.equal(result?.amount, '3949');
  assert.deepEqual(result?.receiptIds, [1, 2]);
});
test('confirmed household bank ID moves from pending to completed, not deleted', () => {
  const rows = [{ id: 332, bankStatus: 'UNRECONCILED' }, { id: 333, bankStatus: 'UNRECONCILED' }];
  const queue = splitVisualWorkQueue(rows, new Set([332]));
  assert.deepEqual(queue.pending.map(row => row.id), [333]);
  assert.deepEqual(queue.completed.map(row => row.id), [332]);
  assert.deepEqual(splitVisualWorkQueue(rows, new Set()).pending.map(row => row.id), [332, 333]);
});
test('A01 write acceptance is isolated and never allows Production or unknown DB URLs', () => {
  const ref = 'rfvuzcchsaamrykpdiqm';
  const testUrl = `postgresql://postgres.${ref}:fake@aws-0-eu-west-1.pooler.supabase.com:5432/postgres?sslmode=verify-full`;
  const env = { DATABASE_URL: testUrl, VERCEL_ENV: 'preview', NEXT_PUBLIC_SUPABASE_URL: `https://${ref}.supabase.co` };
  assert.equal(householdExpenseTestStorageEnabled(env), true);
  assert.equal(householdExpenseTestStorageEnabled({ ...env, VERCEL_ENV: 'production' }), false);
  assert.equal(householdExpenseTestStorageEnabled({ ...env, DATABASE_URL: testUrl.replace(ref, 'wrong-project') }), false);
  assert.equal(householdExpenseTestStorageEnabled({ ...env, DATABASE_URL: testUrl + '&host=evil.invalid' }), false);
  assert.equal(householdExpenseTestStorageEnabled({ ...env, NEXT_PUBLIC_SUPABASE_URL: 'https://wrong.supabase.co' }), false);
  assert.equal(householdExpenseTestStorageEnabled({}), false);
});
