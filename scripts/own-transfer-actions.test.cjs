'use strict';
// Executes the real server actions with an in-memory adapter; never opens a database.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

function load(file, stubs) {
  const output = ts.transpileModule(fs.readFileSync(path.join(__dirname, '..', file), 'utf8'), {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
  }).outputText;
  const module = { exports: {} };
  new Function('require', 'module', 'exports', 'process', output)(name => {
    if (Object.hasOwn(stubs, name)) return stubs[name];
    throw Error(`Unexpected dependency: ${name}`);
  }, module, module.exports, { env: {} });
  return module.exports;
}
const evidence = load('lib/personal-finance/internal-transfer-evidence.ts', {});

function fixture(options = {}) {
  const rows = [
    { id: 110, bankAccountId: 11, companyId: 1, amount: '-20000.000000000000', date: new Date('2026-01-01'), status: 'UNRECONCILED' },
    { id: 220, bankAccountId: 22, companyId: 1, amount: '20000.000000000000', date: new Date('2026-01-20'), status: 'UNRECONCILED' },
    { id: 330, bankAccountId: 33, companyId: 2, amount: '20000', date: new Date('2026-01-01'), status: 'UNRECONCILED' },
    { id: 440, bankAccountId: 44, companyId: 1, amount: '19000', date: new Date('2026-01-01'), status: 'UNRECONCILED' },
  ].map(row => ({ ...row, text: 'Synthetic bank entry', bankAccount: { name: 'Synthetic account', accountNumber: null }, isActive: true }));
  const events = [], calls = [], refreshed = [];
  function matching(where) {
    calls.push(where);
    return rows.filter(row =>
      row.companyId === where.bankAccount.companyId && row.isActive === where.bankAccount.isActive &&
      (where.id === undefined || typeof where.id === 'number' ? where.id === undefined || row.id === where.id : where.id.in.includes(row.id)) &&
      (where.bankAccountId === undefined || typeof where.bankAccountId === 'number' ? where.bankAccountId === undefined || row.bankAccountId === where.bankAccountId : row.bankAccountId !== where.bankAccountId.not) &&
      (where.amount === undefined || Number(row.amount) === Number(where.amount)) &&
      (!where.date || row.date >= where.date.gte && row.date < where.date.lt));
  }
  const prisma = {
    bankTransaction: {
      findFirst: async ({ where }) => matching(where)[0] ?? null,
      findMany: async ({ where }) => matching(where),
    },
    auditEvent: {
      create: async ({ data }) => { events.push(data); return { id: events.length }; },
      findMany: async ({ where }) => events.filter(event => event.companyId === where.companyId && event.entityId === where.entityId && where.parentEntityId.in.includes(event.parentEntityId)),
    },
    $transaction: async callback => callback(prisma),
  };
  const serviceCalls = [];
  const actions = load('app/banki/[id]/afstemming/internal-transfer-actions.ts', {
    '@/lib/core/company-read-access': { requireActiveCompanyReadAccess: async () => ({ companyId: 1,
      access: { allowed: true, canReconcileBookkeeping: true, role: 'BOOKKEEPER', ...options.access } }) },
    '@/lib/core/request-context': { getRequestAuthContext: async () => ({ sessionUser: { id: 17 }, effectiveUser: { id: options.impersonated ? 18 : 17 } }) },
    '@/lib/prisma': { prisma },
    '@/lib/personal-finance/internal-transfer-evidence': evidence,
    'next/cache': { revalidatePath: (...args) => refreshed.push(args) },
    '@/lib/personal-finance/own-transfer-policy': {
      ownTransferAccountReady: () => options.storage !== false,
      ownTransferScopedStorageEnabled: () => options.storage !== false,
    },
    '@/lib/financial-reconciliation/own-account-transfer-service': {
      confirmOwnAccountTransfer: async input => { serviceCalls.push({ action: 'confirm', input }); return { id: 71 }; },
      voidOwnAccountTransfer: async input => { serviceCalls.push({ action: 'void', input }); return { id: input.reconciliationId }; },
    },
    '@/lib/financial-reconciliation/bank-account-owner-service': {},
    '@/lib/personal-finance/bank-account-owner-policy': {},
    '@/lib/personal-finance/private-person-registry-policy': {},
  });
  return { actions, events, calls, serviceCalls, refreshed };
}

test('manual lookup finds a far-dated opposite amount; suggestions retain their three-day window', async () => {
  const f = fixture();
  assert.deepEqual((await f.actions.inspectPossibleInternalTransfer(11, 110)).matches, []);
  const result = await f.actions.inspectPossibleInternalTransfer(11, 110, 220);
  assert.equal(result.ok, true);
  assert.equal(result.matches[0].transactionId, 220);
  assert.equal(f.events.length, 0);
  assert.equal(f.serviceCalls.length, 0);
});

test('manual lookup cannot expose another tenant, wrong amount, or wrong source account', async () => {
  const f = fixture();
  assert.deepEqual((await f.actions.inspectPossibleInternalTransfer(11, 110, 330)).matches, []);
  assert.deepEqual((await f.actions.inspectPossibleInternalTransfer(11, 110, 440)).matches, []);
  assert.deepEqual(await f.actions.inspectPossibleInternalTransfer(22, 110, 220), { ok: false, code: 'NOT_FOUND' });
  assert.deepEqual(await f.actions.inspectPossibleInternalTransfer(11, 110, 110), { ok: false, code: 'NOT_FOUND' });
});

test('bookkeeper rejection records actor and both entries without reconciliation or status writes', async () => {
  const f = fixture();
  assert.deepEqual(await f.actions.rejectOwnTransferAction(11, 110, 220), { ok: true, id: 1 });
  assert.equal(f.events[0].action, 'REJECT_BANK_TO_BANK_OWN_TRANSFER');
  assert.equal(f.events[0].companyId, 1);
  assert.equal(f.events[0].userId, 17);
  assert.deepEqual(f.events[0].afterData.bankTransactionIds, [110, 220]);
  assert.equal(f.events[0].metadata.bookingChanged, false);
  assert.equal(f.serviceCalls.length, 0);
  const revisited = await f.actions.inspectPossibleInternalTransfer(11, 110, 220);
  assert.equal(revisited.matches[0].previouslyRejected, true);
});

test('rejection validates tenant and source and cannot create an audit for unrelated movements', async () => {
  for (const args of [[11, 110, 330], [22, 110, 220]]) {
    const f = fixture();
    assert.deepEqual(await f.actions.rejectOwnTransferAction(...args), { ok: false, code: 'NOT_FOUND' });
    assert.equal(f.events.length, 0);
  }
});

test('all write actions reject unauthorized, read-only, and impersonated requests before database access', async () => {
  for (const options of [{ access: { role: 'VIEWER' } }, { access: { canReconcileBookkeeping: false } }, { access: { allowed: false } }, { impersonated: true }]) {
    const f = fixture(options);
    for (const [name, args] of [['rejectOwnTransferAction', [11, 110, 220]], ['confirmOwnTransferAction', [11, 110, 220]], ['voidOwnTransferAction', [11, 71, 'Correction reason']]]) {
      assert.deepEqual(await f.actions[name](...args), { ok: false, code: 'NOT_AUTHORIZED' });
    }
    assert.equal(f.events.length + f.calls.length + f.serviceCalls.length, 0);
  }
});

test('unavailable storage blocks rejection before any write', async () => {
  const f = fixture({ storage: false });
  assert.deepEqual(await f.actions.rejectOwnTransferAction(11, 110, 220), { ok: false, code: 'STORAGE_DISABLED' });
  assert.equal(f.events.length + f.calls.length, 0);
});

test('authorized confirmation is explicit and refreshes both bank account routes', async () => {
  const f = fixture();
  assert.deepEqual(await f.actions.confirmOwnTransferAction(11, 110, 220), { ok: true, id: 71 });
  assert.equal(f.serviceCalls.length, 1);
  assert.equal(f.serviceCalls[0].input.ownershipAttested, true);
  assert.equal(f.serviceCalls[0].input.userId, 17);
  assert.ok(f.refreshed.some(([route, type]) => route === '/banki/[id]/afstemming' && type === 'page'));
});
