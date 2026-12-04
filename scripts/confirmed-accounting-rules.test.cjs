const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');

function load(file, dependencies) {
  const js = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: {
    target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS,
  } }).outputText;
  const mod = { exports: {} };
  new Function('require', 'module', 'exports', js)(name => {
    if (!(name in dependencies)) throw Error(`Forbidden dependency: ${name}`);
    return dependencies[name];
  }, mod, mod.exports);
  return mod.exports;
}
const rounding = load('lib/receipts/isk-rounding.ts', {});
const rules = load('lib/receipts/confirmed-rules.ts', { './isk-rounding': rounding });
function fixture({ denied = false, stale = false, companyId = 7 } = {}) {
  const writes = [], reads = [];
  const pattern = { id: 9, companyId: 7, patternType: 'CONFIRMED_DECISION_V1', decisionRole: 'COST_ACCOUNT',
    valueData: { account: '4100' }, matchData: {}, status: 'ACTIVE', targetAccountId: null,
    updatedAt: new Date('2026-12-04T12:00:00Z') };
  const tx = {
    accountingPattern: {
      findFirst: async ({ where }) => {
        reads.push(where);
        return !stale && where.companyId === pattern.companyId ? pattern : null;
      },
      update: async ({ data }) => { writes.push(['pattern', data]); return { ...pattern, ...data }; },
    },
    account: { findMany: async ({ where }) => {
      assert.equal(where.companyId, companyId);
      return [{ id: 11, number: '4900', type: 'FINANCE_EXPENSE', entryRole: 'EXPENSE' }];
    } },
    accountingPatternEvidence: { create: async ({ data }) => writes.push(['evidence', data]) },
    auditEvent: { create: async ({ data }) => writes.push(['audit', data]) },
  };
  const api = load('app/actions/accountingRuleActions.ts', {
    '@/lib/prisma': { prisma: { $transaction: async callback => callback(tx) } },
    '@/app/generated/prisma/client': { Prisma: { TransactionIsolationLevel: { Serializable: 'Serializable' } } },
    '@/lib/core/access-control': {
      requireActiveCompanyBookAccess: async () => { if (denied) throw Error('Denied'); return companyId; },
      getEffectiveUser: async () => ({ id: 22 }),
    },
    '@/lib/receipts/confirmed-rule-repository': {},
    '@/lib/receipts/confirmed-rules': rules,
    '@/lib/receipts/product-knowledge': {},
    'next/cache': { revalidatePath: () => {} },
  });
  return { api, writes, reads };
}
const request = { id: 9, updatedAt: '2026-12-04T12:00:00Z', action: 'REVOKE', reason: 'Röng kennsla' };
test('bookkeeping permission is enforced before any rule writes', async () => {
  const f = fixture({ denied: true });
  await assert.rejects(f.api.changeAccountingRule(request), /Denied/);
  assert.equal(f.writes.length, 0);
});
test('a rule in another company cannot be changed', async () => {
  const f = fixture({ companyId: 8 });
  await assert.rejects(f.api.changeAccountingRule(request), /aðgang/);
  assert.equal(f.writes.length, 0);
  assert.equal(f.reads[0].companyId, 8);
});
test('stale version cannot overwrite a later accountant decision', async () => {
  const f = fixture({ stale: true });
  await assert.rejects(f.api.changeAccountingRule(request), /breyst/);
  assert.equal(f.writes.length, 0);
});
test('revocation preserves the value, records actor, reason and before/after evidence', async () => {
  const f = fixture();
  await f.api.changeAccountingRule(request);
  assert.equal(f.writes[0][1].status, 'REVOKED');
  assert.deepEqual(f.writes[0][1].valueData, { account: '4100' });
  assert.equal(f.writes[1][1].userId, 22);
  assert.equal(f.writes[1][1].action, 'REJECTED');
  assert.equal(f.writes[1][1].afterData.reason, request.reason);
  assert.equal(f.writes[2][1].companyId, 7);
});
test('explicit correction accepts a finance cost account and appends evidence', async () => {
  const f = fixture();
  await f.api.changeAccountingRule({ ...request, action: 'CORRECT', account: '4900' });
  assert.equal(f.writes[0][1].valueData.account, '4900');
  assert.equal(f.writes[1][1].action, 'CORRECTED');
});
test('reuse repository only requests active company-scoped decisions with evidence', async () => {
  const repo = load('lib/receipts/confirmed-rule-repository.ts', {
    './product-knowledge': {}, './confirmed-rules': rules,
  });
  const result = await repo.loadReviewedRules({ accountingPattern: { findMany: async ({ where }) => {
    assert.equal(where.companyId, 7); assert.equal(where.status, 'ACTIVE');
    return [{ id: 3, decisionRole: 'COST_ACCOUNT', matchKey: 'key', valueData: { account: '4100' },
      updatedAt: new Date(), evidence: [] }];
  } } }, 7);
  assert.deepEqual(result, []);
});
test('review cannot reactivate revoked rules or repeat the same teaching event', async () => {
  const metadata = { canonicalExtraction: { purchaseLines: [{ description: 'Þjónusta', lineTotal: 100 }] } };
  const entries = [{ account: '4100', text: 'Þjónusta', debit: 100, credit: 0 }, { account: '2000', text: 'Skuld', debit: 0, credit: 100 }];
  const accounts = [{ number: '4100', type: 'EXPENSE', entryRole: 'EXPENSE' }, { number: '2000', type: 'ACCOUNTS_PAYABLE', entryRole: 'PAYMENT' }];
  const doc = { id: 11, receiptId: 10, merchantName: 'Gerviseljandi', totalAmount: 100, summary: '',
    reviewedAt: new Date(), contentRevision: 2, reviewedContentRevision: 2, extractionMetadata: metadata,
    bookingEntries: entries, receipt: { company: { accounts } } };
  const repo = load('lib/receipts/confirmed-rule-repository.ts', {
    './product-knowledge': { readCanonicalPurchaseLines: m => m.canonicalExtraction.purchaseLines }, './confirmed-rules': rules,
  });
  const decision = rules.learnDecisions({ merchant: doc.merchantName, lines: metadata.canonicalExtraction.purchaseLines,
    entries, accounts, metadata, summary: '', total: 100 })[0];
  for (const existing of [
    { status: 'REVOKED', evidence: [] },
    { status: 'ACTIVE', evidence: [{ id: 1 }] },
    { status: 'CONFLICT', evidence: [] },
  ]) {
    const tx = { aiDetectedDocument: { findFirst: async ({ where }) => { assert.equal(where.receipt.companyId, 7); return doc; } },
      accountingPattern: { findMany: async () => [{ ...existing, decisionRole: decision.role, matchKey: decision.key }],
        upsert: () => { throw Error('Forbidden automatic mutation'); } } };
    assert.equal(await repo.learnReviewedRules(tx, { companyId: 7, documentId: 11, userId: 3, reviewAuditId: 4 }), 0);
  }
});
