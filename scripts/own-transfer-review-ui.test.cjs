'use strict';
// Exercise actual review event handlers with deterministic React hooks, no browser,
// app server, database connection, or writes outside the in-memory fake actions.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

function reviewFixture({ voidFails = false } = {}) {
  const state = [], queued = [], calls = [];
  let cursor = 0, pending = false;
  const hooks = {
    useState(initial) {
      const slot = cursor++;
      if (!(slot in state)) state[slot] = initial;
      return [state[slot], value => { state[slot] = typeof value === 'function' ? value(state[slot]) : value; }];
    },
    useTransition: () => [pending, callback => {
      pending = true;
      queued.push(Promise.resolve(callback()).finally(() => { pending = false; }));
    }],
  };
  const source = fs.readFileSync(path.join(__dirname, '../app/banki/[id]/afstemming/BankFlowReviewPanel.tsx'), 'utf8');
  const js = ts.transpileModule(source, { compilerOptions: {
    target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX,
  } }).outputText;
  const create = (type, props, key) => ({ type, props: props ?? {}, key });
  const stubs = {
    react: hooks,
    'react/jsx-runtime': { jsx: create, jsxs: create, Fragment: 'fragment' },
    'next/navigation': { useRouter: () => ({ refresh: () => calls.push(['refresh']) }) },
    './format-counter-bank-date': { formatCounterBankDate: date => date },
    './BankAccountOwnerPanel': { default: 'OwnerPanel' },
  };
  const mod = { exports: {} };
  new Function('require', 'module', 'exports', js)(name => {
    if (Object.hasOwn(stubs, name)) return stubs[name];
    throw Error(`Unexpected dependency: ${name}`);
  }, mod, mod.exports);
  const props = {
    language: 'is', bankAccountId: 11, bankAccountName: 'Source account', bankAccountNumber: '11',
    bankTransactionId: 110, bankAmount: '-20000', bankDate: '2026-01-01', bankText: 'Synthetic transfer',
    confirmEnabled: true,
    saved: { id: 71, bankTransactionId: 110, oppositeTransactionId: 220, oppositeBankAccountName: 'Old account',
      oppositeBankAccountNumber: '22', amount: '20000', confirmedAt: '2026-01-01', confirmedByUserId: 17 },
    inspectAction: async (...args) => { calls.push(['inspect', ...args]); return { ok: true, originId: 110,
      oppositeAmount: '20000', truncated: false,
      matches: [{ transactionId: 330, bankAccountId: 33, bankAccountName: 'Correct account', bankAccountNumber: '33',
        amount: '20000', date: '2026-01-21', text: 'Correct entry', status: 'UNRECONCILED' }] }; },
    confirmAction: async (...args) => { calls.push(['confirm', ...args]); return { ok: true, id: 72 }; },
    voidAction: async (...args) => { calls.push(['void', ...args]); return voidFails ? { ok: false, code: 'ALREADY_RECONCILED' } : { ok: true, id: 71 }; },
    rejectAction: async (...args) => { calls.push(['reject', ...args]); return { ok: true, id: 81 }; },
    ownerReviewAction: async () => ({ ok: true, sameOwner: true }),
  };
  function render() { cursor = 0; return mod.exports.default(props); }
  function nodes(tree, predicate) {
    if (tree == null || typeof tree !== 'object') return [];
    if (Array.isArray(tree)) return tree.flatMap(child => nodes(child, predicate));
    return [...(predicate(tree) ? [tree] : []), ...nodes(tree.props?.children, predicate)];
  }
  function textOf(tree) {
    if (tree == null || typeof tree === 'boolean') return '';
    if (typeof tree !== 'object') return String(tree);
    return Array.isArray(tree) ? tree.map(textOf).join(' ') : textOf(tree.props.children);
  }
  return { render, calls, props, nodes,
    button: (tree, label) => nodes(tree, node => node.type === 'button' && textOf(node) === label)[0],
    flush: async () => { while (queued.length) await queued.shift(); },
  };
}

test('correction keeps original until audited undo, then requires fresh explicit selection and confirmation', async () => {
  const f = reviewFixture();
  let tree = f.render();
  assert.equal(f.button(tree, 'Leiðrétta pörun').props.disabled, true);
  f.nodes(tree, node => node.type === 'textarea')[0].props.onChange({ target: { value: 'Valin var röng mótfærsla' } });
  tree = f.render();
  assert.equal(f.button(tree, 'Leiðrétta pörun').props.disabled, false);
  f.button(tree, 'Leiðrétta pörun').props.onClick();
  await f.flush();
  assert.deepEqual(f.calls.filter(call => call[0] === 'void'), [['void', 11, 71, 'Valin var röng mótfærsla']]);
  assert.equal(f.calls.filter(call => call[0] === 'confirm').length, 0);
  tree = f.render();
  assert.equal(f.nodes(tree, node => node.props['data-testid'] === 'own-transfer-saved').length, 0);
  f.button(tree, 'Velja mótfærslu').props.onClick();
  tree = f.render();
  assert.equal(f.nodes(tree, node => node.props['data-testid'] === 'own-transfer-date-warning').length, 1);
  const owner = f.nodes(tree, node => node.type === 'OwnerPanel')[0];
  assert.equal(owner.key, '11:33:330');
  assert.equal(f.button(tree, 'Tengja sem eigin millifærslu').props.disabled, true);
  owner.props.onPairableChange(true);
  tree = f.render();
  assert.equal(f.button(tree, 'Tengja sem eigin millifærslu').props.disabled, false);
  assert.equal(f.calls.filter(call => call[0] === 'confirm').length, 0);
  f.button(tree, 'Tengja sem eigin millifærslu').props.onClick();
  await f.flush();
  assert.deepEqual(f.calls.filter(call => call[0] === 'confirm'), [['confirm', 11, 110, 330]]);
  tree = f.render();
  assert.equal(f.nodes(tree, node => node.props['data-testid'] === 'own-transfer-confirm-preview').length, 0);
});

test('failed correction preserves saved pairing and does not begin a replacement', async () => {
  const f = reviewFixture({ voidFails: true });
  let tree = f.render();
  f.nodes(tree, node => node.type === 'textarea')[0].props.onChange({ target: { value: 'Valin var röng mótfærsla' } });
  tree = f.render();
  f.button(tree, 'Leiðrétta pörun').props.onClick();
  await f.flush();
  tree = f.render();
  assert.equal(f.nodes(tree, node => node.props['data-testid'] === 'own-transfer-saved').length, 1);
  assert.equal(f.calls.filter(call => ['inspect', 'confirm'].includes(call[0])).length, 0);
});

test('rejecting a suggestion records the decision without pairing and permits later review', async () => {
  const f = reviewFixture();
  f.props.saved = undefined;
  let tree = f.render();
  f.button(tree, 'Leita að mögulegri mótfærslu á öðrum reikningi sama fyrirtækis').props.onClick();
  await f.flush();
  tree = f.render();
  f.button(tree, 'Hafna tillögu').props.onClick();
  await f.flush();
  tree = f.render();
  assert.deepEqual(f.calls.filter(call => call[0] === 'reject'), [['reject', 11, 110, 330]]);
  assert.equal(f.calls.filter(call => call[0] === 'confirm').length, 0);
  assert.equal(f.button(tree, 'Hafna tillögu').props.disabled, true);
  assert.equal(f.button(tree, 'Velja mótfærslu').props.disabled, false);
});

test('missing ledger mapping keeps own-transfer controls available without enabling document booking', async () => {
  const source = fs.readFileSync(path.join(__dirname, '../app/banki/[id]/afstemming/page.tsx'), 'utf8');
  const js = ts.transpileModule(source, { compilerOptions: {
    target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX,
  } }).outputText;
  const create = (type, props) => ({ type, props: props ?? {} });
  let failure = 'LEDGER_ACCOUNT_NOT_LINKED';
  const scopes = [];
  const stubModules = {
    'react/jsx-runtime': { jsx: create, jsxs: create },
    'next/navigation': { notFound: () => { throw Error('NOT_FOUND'); } },
    '@/lib/core/company-read-access': { requireActiveCompanyReadAccess: async () => ({ companyId: 1, access: { allowed: true, canReconcileBookkeeping: true, role: 'BOOKKEEPER' } }) },
    '@/lib/i18n/current-language': { getCurrentInterfaceLanguage: async () => 'is' },
    '@/app/banki/_lib/i18n/reconciliation-text': { bankReconciliationText: () => ({ title: 'Bank reconciliation' }) },
    '@/app/banki/_lib/i18n/visual-reconciliation-text': { visualReconciliationText: () => ({}) },
    '@/lib/i18n/reconciliation-coverage': { reconciliationCoverageText: () => ({}) },
    '@/lib/i18n/financial-source-classification': { financialSourceClassificationText: () => ({}) },
    '@/lib/financial-reconciliation/company-policy': { resolveCompanyReconciliationPolicy: () => ({}) },
    '@/lib/financial-reconciliation/service': { getBankBookingReconciliation: async () => ({ ok: false, code: failure }) },
    '@/lib/financial-reconciliation/event-service': {
      getBankFinancialEventCandidates: async () => ({ ok: false }), getConfirmedBankFinancialEventLinks: async () => ({ ok: false }),
    },
    '@/lib/financial-reconciliation/diagnostics-prisma': { buildPrismaBankDiagnosticSnapshot: async () => ({}) },
    '@/lib/financial-reconciliation/reviewed-document-service': {
      getReviewedDocumentCandidates: async () => ({ ok: false }), getConfirmedBankReviewedDocumentLinks: async () => ({ ok: false }),
    },
    '@/lib/financial-reconciliation/bank-originated-service': { getBankOriginatedFlowCandidates: async () => ({ ok: false }) },
    '@/lib/financial-reconciliation/source-classification-service': { getBankTransactionClassifications: async () => [] },
    '@/lib/financial-reconciliation/own-account-transfer-service': { getSavedOwnTransfers: async () => [] },
    '@/lib/personal-finance/own-transfer-policy': { ownTransferAccountReady: () => true },
    './VisualReconciliationWorkspace': { default: 'Workspace' },
    './internal-transfer-actions': { confirmOwnTransferAction: 'confirm', voidOwnTransferAction: 'void', rejectOwnTransferAction: 'reject' },
    '@/lib/prisma': { prisma: {
      bankAccount: { findFirst: async () => ({ id: 11, name: 'Synthetic bank', company: {}, bankName: 'Synthetic', accountNumber: null }) },
      bankTransaction: { findMany: async ({ where }) => { scopes.push(where); return [
        { id: 110, date: new Date('2026-01-01'), amount: '-20000', text: 'Synthetic movement', status: 'UNRECONCILED' },
      ]; } },
    } },
  };
  const mod = { exports: {} };
  new Function('require', 'module', 'exports', 'process', js)(name => stubModules[name] ?? new Proxy({}, {
    get: (_, prop) => () => { throw Error(`Unexpected call: ${name}.${String(prop)}`); },
  }), mod, mod.exports, { env: {} });
  function findWorkspace(tree) {
    if (!tree || typeof tree !== 'object') return null;
    if (Array.isArray(tree)) return tree.map(findWorkspace).find(Boolean) ?? null;
    return tree.type === 'Workspace' ? tree : findWorkspace(tree.props.children);
  }
  const pageProps = { params: Promise.resolve({ id: '11' }), searchParams: Promise.resolve({}) };
  const tree = await mod.exports.default(pageProps);
  const workspace = findWorkspace(tree);
  assert.ok(workspace);
  assert.equal(workspace.props.transferReview.confirmEnabled, true);
  assert.equal(workspace.props.transferReview.confirmAction, 'confirm');
  assert.equal(workspace.props.documentSetCanConfirm, false);
  assert.equal(workspace.props.documentPreviewEnabled, false);
  assert.equal(workspace.props.documentSetConfirmAction, undefined);
  assert.equal(workspace.props.model.transactions[0].bankStatus, 'UNRECONCILED');
  assert.deepEqual(scopes, [{ bankAccountId: 11, bankAccount: { companyId: 1, isActive: true } }]);
  failure = 'LEDGER_ACCOUNT_COMPANY_MISMATCH';
  assert.equal(findWorkspace(await mod.exports.default(pageProps)), null);
  assert.equal(scopes.length, 1); // Cross-company mapping is never treated as missing mapping.
});
