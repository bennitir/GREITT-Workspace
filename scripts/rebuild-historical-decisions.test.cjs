// Actual rebuild + apply server functions, actual derivation/calculation and
// persistence helpers. Only auth, database, PDF input and cache are in-memory.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');
const crypto = require('node:crypto');
function compile(text, deps = {}, globals = {}) {
  const js = ts.transpileModule(text, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS } }).outputText;
  const mod = { exports: {} };
  new Function('require', 'module', 'exports', ...Object.keys(globals), js)(name => {
    if (!(name in deps)) throw Error(`Unexpected dependency (no real I/O allowed): ${name}`);
    return deps[name];
  }, mod, mod.exports, ...Object.values(globals));
  return mod.exports;
}
const read = file => fs.readFileSync(file, 'utf8');
let loadTs, tableRowEvidence;
test.before(async () => {
  ({ require: loadTs } = await import('tsx/cjs/api'));
  ({ tableRowEvidence } = loadTs('../lib/receipts/table-workflow.ts', __filename));
});
const rounding = compile(read('lib/receipts/isk-rounding.ts'));
const rules = compile(read('lib/receipts/confirmed-rules.ts'), { './isk-rounding': rounding });
const summary = compile(read('lib/receipts/booking-suggestion-summary.ts'));
const canon = m => m?.canonicalExtraction?.purchaseLines ?? [];
const history = compile(read('lib/receipts/historical-accounting-decisions.ts'), {
  'node:crypto': crypto, './product-knowledge': { readCanonicalPurchaseLines: canon }, './confirmed-rules': rules,
});
const repository = compile(read('lib/receipts/confirmed-rule-repository.ts'), {
  './product-knowledge': { readCanonicalPurchaseLines: canon }, './confirmed-rules': rules,
});
const recurring = compile(read('lib/receipts/recurring-booking.ts'), { '@/lib/receipts/ingestion': { normalizeIdentityText: rules.ruleKey } });
const sourceText = read('app/actions/receiptActions.ts');
const ast = ts.createSourceFile('receiptActions.ts', sourceText, ts.ScriptTarget.Latest, true);
const names = new Set(['rebuildDetectedDocumentBookingSuggestion', 'applyConfirmedBookingSuggestions', 'buildConfirmedBookingSuggestion',
  'receiptSuggestionJsonRecord', 'toPrismaInputJsonValue', 'normalizeAccountingPatternPart',
  'scaleVatSnapshots', 'roundVatDeductionAmount',
  'classifyDeterministicReceiptContext', 'readCachedDeterministicReceiptContext', 'readDeterministicTemplateId', 'readCanonicalPaymentMethod',
  'readCanonicalCardIdentity', 'adaptRecurringBookingText', 'accountSemanticallyMatchesReceiptContext']);
const functions = ast.statements.filter(n => ts.isFunctionDeclaration(n) && names.has(n.name?.text)).map(n => n.getText(ast)).join('\n') + '\nexport { scaleVatSnapshots };';
assert.equal(ast.statements.filter(n => ts.isFunctionDeclaration(n) && names.has(n.name?.text)).length, names.size);

function fixture(options = {}) {
  const clone = structuredClone;
  const accounts = [
    { id: 1, number: '4400', name: 'Þjónusta', type: 'OPERATING_EXPENSE', entryRole: 'EXPENSE', isActive: true },
    { id: 2, number: '4980', name: 'Gjald', type: 'FINANCE_EXPENSE', entryRole: 'EXPENSE', isActive: true },
    { id: 3, number: '2520', name: 'Innskattur', type: 'VAT_INPUT', entryRole: 'SYSTEM', isActive: true },
    { id: 4, number: '2000', name: 'Skuld', type: 'ACCOUNTS_PAYABLE', entryRole: 'PAYMENT', isActive: true },
  ];
  const sourceLines = [{ description: 'Áskrift', quantity: 1, lineTotal: 6590 }, { description: 'Kröfugjald', quantity: 1, lineTotal: 189 }];
  const newLines = sourceLines.map((l, i) => ({ ...l, lineTotal: i ? 199 : 6690 }));
  const vatAt = new Date('2026-10-02T22:00:00Z'), approvedAt = new Date('2026-10-02T22:05:00Z');
  const metadata = {
    analysisSource: 'DETERMINISTIC_TEMPLATE', deterministicReceiptContext: 'UNKNOWN', deterministicTemplateId: 'LABELED_PURCHASE_INVOICE_V1',
    canonicalExtraction: { purchaseLines: sourceLines, purchaseLineParserVersion: 'fixture-v1', paymentInfo: { method: 'BANK_CLAIM' } },
    vatDeduction: { source: 'USER_CONFIRMED', mode: 'SPLIT_NON_DEDUCTIBLE', percent: 75, fullVatAmount: 1312,
      deductibleVatAmount: 984, nonDeductibleVatAmount: 328, confirmedAt: vatAt.toISOString(), confirmedByUserId: 13 },
  };
  const entries = [
    { account: '4400', text: 'Áskrift – þjónusta án VSK', debit: 5315, credit: 0 },
    { account: '4980', text: 'Kröfugjald, án VSK', debit: 152, credit: 0 },
    { account: '2520', text: 'Innskattur 75%', debit: 984, credit: 0 },
    { account: '4400', text: 'Ófrádráttarbær VSK 25%', debit: 328, credit: 0 },
    { account: '2000', text: 'Skuld', debit: 0, credit: 6779 },
  ];
  const company = { accounts, vatRegistered: true };
  const old = { id: 101, receiptId: 91, merchantName: 'Gerviseljandi hf.', pageNumber: 1, documentType: 'ACCOUNTING_DOCUMENT',
    documentRole: 'BOOKABLE', totalAmount: 6779, receiptNumber: 'TEST-OLD', contentRevision: 1, reviewedContentRevision: 1,
    reviewedAt: new Date('2026-10-02T22:01:00Z'), approvedAt, voucherNumber: 10, disposedAt: null, duplicateMarkedAt: null,
    summary: 'Samtals án VSK 5467 kr., 24% VSK 1312 kr. og heild 6779 kr.', extractionMetadata: clone(metadata),
    bookingEntries: clone(entries), receipt: { companyId: 7, company } };
  const book = { id: 401, companyId: 7, source: 'USER', userId: 13, action: 'BOOK_RECEIPT',
    entityType: 'Receipt', entityId: 91, parentEntityType: 'AiDetectedDocument', parentEntityId: 101,
    createdAt: new Date(approvedAt.getTime() + 50), afterData: { approvedAt: approvedAt.toISOString() },
    metadata: { receiptId: 91, detectedDocumentId: 101, totalAmount: 6779, voucherNumber: 10, bookingEntries: clone(entries) } };
  const vat = { id: 400, companyId: 7, source: 'USER', userId: 13, action: 'SET_VAT_DEDUCTION_PERCENT',
    entityType: 'AiDetectedDocument', entityId: 101, createdAt: new Date(vatAt.getTime() + 200), afterData: clone(metadata.vatDeduction) };
  const draft = { ...clone(old), id: 102, receiptId: 92, receiptNumber: 'TEST-NEW', totalAmount: 6889,
    reviewedAt: null, reviewedContentRevision: null, approvedAt: null, voucherNumber: null,
    summary: 'Samtals án VSK 5556 kr., 24% VSK 1333 kr. og heild 6889 kr. Bókunarlykill og greiðslumótreikningur hafa ekki verið ágiskuð; þau bíða staðfestingar.\n\nAthugasemd bókara: varðveita.\n\n' +
      Array(3).fill('GLÖGGT: Bókunartillaga endurnýtt úr staðfestum bókunum án AI.').join('\n\n'),
    extractionMetadata: { ...clone(metadata), vatDeduction: null, canonicalExtraction: { ...clone(metadata.canonicalExtraction), purchaseLines: newLines } },
    bookingEntries: [{ account: '4400', text: 'Áskrift', debit: 6690, credit: 0 }, { account: '4400', text: 'Kröfugjald', debit: 199, credit: 0 }, { account: '2000', text: 'Skuld', debit: 0, credit: 6889 }] };
  const legacy = sourceLines.map((l, i) => ({ id: 577 + i, companyId: 7, patternType: 'ACCOUNT_SELECTION', decisionRole: 'EXPENSE_ACCOUNT',
    matchKey: `product:${rules.ruleKey(l.description).replaceAll(' ', '_')}`, matchData: { matchBasis: 'CONFIRMED_SINGLE_EXPENSE_ACCOUNT_DOCUMENT' },
    status: 'ACTIVE', confidence: .7, targetAccountId: 1, targetAccount: accounts[0], evidence: [], updatedAt: vatAt }));
  let state = { docs: [old, draft], audits: [book, vat], patterns: clone(legacy), evidence: [], nextId: 1000 };
  if (options.secondSource || options.conflict) {
    const other = clone(old); other.id = 103; other.receiptId = 93;
    if (options.conflict) {
      Object.assign(other.extractionMetadata.vatDeduction, { percent: 50, deductibleVatAmount: 656, nonDeductibleVatAmount: 656 });
      other.bookingEntries[2].debit = 656; other.bookingEntries[3].debit = 656;
    }
    const otherBook = clone(book); otherBook.id = 403; otherBook.entityId = 93; otherBook.parentEntityId = 103;
    Object.assign(otherBook.metadata, { receiptId: 93, detectedDocumentId: 103, bookingEntries: clone(other.bookingEntries) });
    const otherVat = clone(vat); otherVat.id = 402; otherVat.entityId = 103; otherVat.afterData = clone(other.extractionMetadata.vatDeduction);
    state.docs.push(other); state.audits.push(otherBook, otherVat);
  }
  if (options.unconfirmed) { old.approvedAt = null; old.voucherNumber = null; old.reviewedAt = null; }
  if (options.stale) old.reviewedContentRevision = 0;
  if (options.changedBooking) old.bookingEntries[1].account = '4400';
  if (options.otherCompany) old.receipt.companyId = 8;
  if (options.missingVatAudit) state.audits = [book];
  if (options.missingBookAudit) state.audits = [vat];
  if (options.revoked) state.patterns.push({ id: 600, companyId: 7, patternType: 'CONFIRMED_DECISION_V1',
    decisionRole: 'VAT_DEDUCTION', matchKey: rules.ruleScope(old.merchantName, sourceLines), status: 'REVOKED', valueData: { percent: 75 }, updatedAt: vatAt, evidence: [] });
  if (options.basket) {
    const { freeLines } = loadTs('../lib/receipts/fixtures/les05.ts', __filename);
    const { tryParseStructuredReceipt } = loadTs('../lib/receipts/reading/detailed-reader.ts', __filename);
    const parsed = tryParseStructuredReceipt({ pages: [freeLines] }).result.documents[0];
    state.patterns = [];
    state.audits = state.audits.filter(a => a.action === 'BOOK_RECEIPT');
    for (const d of state.docs) {
      const isDraft = d.id === draft.id;
      const next = isDraft && options.newProduct ? tryParseStructuredReceipt({ pages: [
        freeLines.replace("Prufuvara", options.newProduct).replace("Prufudrykkur 0,5 ltr", options.secondProduct ?? "Prufudrykkur 0,5 ltr") +
        "\nGreiðslukort Visa **** 1111 " + (options.mismatch ? "1.665,00" : "1.664,00"),
      ] }).result.documents[0] : null;
      const basket = clone((next ?? parsed).purchaseLines);
      if (options.newProduct) {
        const chart = d.receipt.company.accounts;
        Object.assign(chart[0], { name: "Veitingakostnaður" });
        Object.assign(chart[1], { name: "Eldsneyti", type: "EXPENSE", entryRole: "EXPENSE" });
        Object.assign(chart[3], { type: "SHORT_TERM_LIABILITY", entryRole: "GENERAL" });
      }
      if (!isDraft && options.changedAmount) basket[0].lineTotal -= 100;
      if (!isDraft && options.noFreeHistory) basket.splice(1, 2);
      if (isDraft && options.otherCost) basket[0].description = 'Annar kostnaður';
      d.totalAmount = basket.reduce((n, l) => n + l.lineTotal, 0);
      d.summary = parsed.summary;
      d.merchantName = parsed.merchantName;
      const paymentInfo = next ? next.paymentInfo : options.card || options.newProduct ? { method: 'CARD', network: 'Visa',
        lastFour: isDraft && options.changedCard ? '2222' : '1111' } : null;
      d.extractionMetadata = { deterministicReceiptContext: 'UNKNOWN',
        canonicalExtraction: { purchaseLineParserVersion: 'fixture-v1', purchaseLines: basket, paymentInfo } };
      if (isDraft) {
        d.bookingEntries = [];
        newLines.splice(0, newLines.length, ...basket);
        continue;
      }
      d.bookingEntries = [
        { account: options.differentAccount && d.id === 103 ? '4980' : '4400', text: 'Vörukaup', debit: d.totalAmount, credit: 0 },
        { account: options.cardConflict && d.id === 103 ? 'other' : '2000', text: 'Viðskiptaskuld', debit: 0, credit: d.totalAmount },
      ];
      const audit = state.audits.find(a => a.parentEntityId === d.id);
      if (audit) Object.assign(audit.metadata, { totalAmount: d.totalAmount, bookingEntries: clone(d.bookingEntries) });
      if (options.outsideWindow) d.outsideWindow = true;
    }
    if (options.card || options.bank) for (const d of state.docs) d.receipt.company.accounts[3].type = 'BANK';
  }
  if (options.empty) { state.docs[0].receipt.companyId = 8; state.audits = []; }
  const original = clone(old), originalLegacy = clone(legacy);
  let sourceReads = 0;
  const db = {
    aiDetectedDocument: {
      findUnique: async ({ where }) => clone(state.docs.find(d => d.id === where.id)),
      findFirst: async ({ where }) => clone(state.docs.find(d => d.id === where.id && d.receipt.companyId === where.receipt.companyId)),
      findMany: async ({ where, take }) => {
        if (where.id?.in && options.tamperSource && ++sourceReads === 2) state.docs[0].bookingEntries[1].account = '4400';
        return clone(state.docs.filter(d => (!take || !d.outsideWindow) &&
          (!where.merchantName || where.merchantName.equals === d.merchantName) &&
          (!where.id?.in || where.id.in.includes(d.id)) &&
          (!where.id?.not || d.id !== where.id.not) && (!where.receiptId || d.receiptId === where.receiptId) &&
          (!where.receipt?.companyId || d.receipt.companyId === where.receipt.companyId) &&
          (!where.reviewedAt || d.reviewedAt) && (!where.approvedAt || d.approvedAt) && (!where.voucherNumber || d.voucherNumber != null)));
      },
      update: async ({ where, data }) => { assert.equal(where.id, 102, 'No writes to historical documents'); Object.assign(state.docs[1], clone(data)); return clone(state.docs[1]); },
    },
    aiDetectedDocumentEntry: {
      deleteMany: async ({ where }) => { assert.equal(where.documentId, 102); state.docs[1].bookingEntries = []; },
      count: async () => state.docs[1].bookingEntries.length,
      createMany: async ({ data }) => { assert.ok(data.every(e => e.documentId === 102)); state.docs[1].bookingEntries.push(...clone(data)); },
    },
    auditEvent: {
      findMany: async ({ where }) => { assert.equal(where.companyId, 7); return clone(state.audits.filter(a => a.companyId === 7 && ['BOOK_RECEIPT', 'SET_VAT_DEDUCTION_PERCENT'].includes(a.action))); },
      create: async ({ data }) => { const a = { ...clone(data), id: state.nextId++ }; state.audits.push(a); return a; },
    },
    globalProductKnowledge: { findMany: async () => options.products ?? [] },
    accountingPattern: {
      findUnique: async () => null,
      findMany: async ({ where, include, select }) => { assert.equal(where.companyId, 7); return clone(state.patterns.filter(p => p.companyId === 7 && p.patternType === where.patternType && (!where.status || p.status === where.status)).map(p => ({ ...p,
        evidence: (include?.evidence || select?.evidence) ? state.evidence.filter(e => e.patternId === p.id).sort((a, b) => b.id - a.id).slice(0, 1) : p.evidence }))); },
      findFirst: async ({ where }) => clone(state.patterns.find(p => p.id === where.id && p.status === where.status && p.companyId === where.companyId)),
      createManyAndReturn: async ({ data }) => data.map(d => { assert.equal(d.patternType, 'CONFIRMED_DECISION_V1'); const p = { ...clone(d), id: state.nextId++, updatedAt: new Date() }; state.patterns.push(p); return clone(p); }),
    },
    accountingPatternEvidence: { createManyAndReturn: async ({ data }) => data.map(d => { const e = { ...clone(d), id: state.nextId++ }; state.evidence.push(e); return clone(e); }) },
  };
  db.$transaction = async fn => { const saved = clone(state); try { return await fn(db); } catch (e) { state = saved; throw e; } };
  const api = compile(functions, {}, {
    ...rules, ...rounding, ...repository, ...history, ...summary, ...recurring, tableRowEvidence, prisma: db,
    Prisma: { TransactionIsolationLevel: { Serializable: 'Serializable' } },
    getEffectiveUser: async () => ({ id: 22 }), requireActiveCompanyBookAccess: async () => 7,
    requireCompanyBookAccess: async companyId => assert.equal(companyId, 7), revalidatePath: () => {},
    claimDetectedDocumentContentMutation: async (_tx, args) => { assert.equal(args.documentId, 102); assert.equal(args.expectedRevision, state.docs[1].contentRevision); state.docs[1].contentRevision++; },
    DETERMINISTIC_RECEIPT_PURCHASE_LINE_VERSION: 'fixture-v1',
    readCanonicalPurchaseLines: canon,
    buildGlobalProductCanonicalKey: t => rules.ruleKey(t).replaceAll(' ', '_'),
    globalProductCanonicalKeysEquivalent: (a, b) => a === b,
    ...compile(read('lib/receipts/product-knowledge.ts'), {
      '@/lib/prisma': { prisma: db }, '@/lib/receipts/ingestion': { normalizeIdentityText: rules.ruleKey },
    }),
    ...compile(read('lib/receipts/reading/core.ts')),
    downloadReceiptBuffer: async () => Buffer.from('synthetic PDF'),
    extractTextPagesFromPdfBuffer: async () => ['synthetic page'],
    extractDeterministicPurchaseLinesForTemplate: () => clone(newLines),
    normalizePurchaseLine: l => l,
  });
  return { api, state: () => state, original, originalLegacy };
}
test('actual rebuild imports final historical decisions, calculates changed amounts and remains idempotent', async () => {
  const f = fixture();
  assert.equal(f.state().patterns.filter(p => p.patternType === 'CONFIRMED_DECISION_V1').length, 0);
  for (let attempt = 0; attempt < 3; attempt++) {
    assert.equal((await f.api.rebuildDetectedDocumentBookingSuggestion(102)).changed, true);
    const s = f.state(), d = s.docs[1];
    assert.deepEqual(d.bookingEntries.map(e => [e.account, e.debit, e.credit]), [
      ['4400', 5396, 0], ['4980', 160, 0], ['2520', 1000, 0], ['4400', 333, 0], ['2000', 0, 6889],
    ]);
    assert.equal(d.extractionMetadata.vatDeduction.percent, 75);
    assert.equal(d.extractionMetadata.vatDeduction.fullVatAmount, 1333);
    assert.equal(d.extractionMetadata.vatDeduction.deductibleVatAmount + d.extractionMetadata.vatDeduction.nonDeductibleVatAmount, 1333);
    assert.deepEqual(d.extractionMetadata.canonicalExtraction.purchaseLines.map(l => l.lineTotal), [6690, 199]);
    assert.ok(d.bookingEntries.every(e => Number.isInteger(e.debit) && Number.isInteger(e.credit)));
    assert.equal(d.extractionMetadata.confirmedRuleReuse.method, 'CONFIRMED_DECISIONS');
    assert.equal((d.summary.match(/GLÖGGT:/g) ?? []).length, 1);
    assert.ok(d.summary.includes('Athugasemd bókara: varðveita.'));
    assert.equal(s.patterns.length, 7); assert.equal(s.evidence.length, 5);
    assert.deepEqual(s.docs[0], f.original);
    assert.deepEqual(s.patterns.filter(p => p.patternType === 'ACCOUNT_SELECTION'), f.originalLegacy);
    assert.equal(s.audits.at(-1).metadata.aiCalled, false);
  }
  const proof = f.state().evidence.find(e => e.afterData.value.percent === 75).afterData.historicalSources[0];
  assert.equal(proof.bookAuditId, 401); assert.equal(proof.vatAuditId, 400); assert.equal(proof.userId, 13);
});
for (const option of ['unconfirmed', 'stale', 'changedBooking', 'otherCompany', 'missingBookAudit']) {
  test(`actual rebuild does not derive rules from ${option} history`, async () => {
    const f = fixture({ [option]: true }); await f.api.rebuildDetectedDocumentBookingSuggestion(102);
    assert.equal(f.state().patterns.length, 2); assert.equal(f.state().evidence.length, 0);
    assert.deepEqual(f.state().docs[0], f.original);
  });
}
for (const option of ['missingVatAudit', 'revoked']) {
  test(`actual rebuild cannot invent or revive VAT deduction: ${option}`, async () => {
    const f = fixture({ [option]: true }); await f.api.rebuildDetectedDocumentBookingSuggestion(102);
    assert.equal(f.state().docs[1].bookingEntries.some(e => e.account === '2520'), false);
    assert.equal(f.state().docs[1].extractionMetadata.vatDeduction, null);
  });
}
test('source mutation between derivation and saving aborts rule materialization', async () => {
  const f = fixture({ tamperSource: true });
  await assert.rejects(f.api.rebuildDetectedDocumentBookingSuggestion(102), /Heimild endurnýtingar/);
  assert.equal(f.state().patterns.length, 2); assert.equal(f.state().evidence.length, 0);
});
test('all agreeing historical sources are retained, conflicting deductions are not guessed', async () => {
  const f = fixture({ secondSource: true });
  await f.api.rebuildDetectedDocumentBookingSuggestion(102);
  assert.deepEqual(f.state().evidence[0].afterData.historicalSources.map(s => s.bookAuditId), [401, 403]);
  const conflict = fixture({ conflict: true });
  assert.equal((await conflict.api.rebuildDetectedDocumentBookingSuggestion(102)).reason, 'RULE_REQUIRES_REVIEW');
  assert.equal(conflict.state().patterns.length, 2);
});
test('later changes to a historical source also invalidate its persisted derived rule', async () => {
  const f = fixture();
  await f.api.rebuildDetectedDocumentBookingSuggestion(102);
  f.state().docs[0].bookingEntries[1].account = '4400';
  await assert.rejects(f.api.rebuildDetectedDocumentBookingSuggestion(102), /Heimild endurnýtingar/);
  assert.equal(f.state().evidence.length, 5);
});
test('server VAT adjustment allocates whole krónur across multiple rows and zero endpoints', () => {
  const { api } = fixture();
  assert.deepEqual(api.scaleVatSnapshots([{ id: 1, debit: 1, credit: 0 }, { id: 2, debit: 1, credit: 0 }], 'debit', 3, true),
    [{ id: 1, amount: 2 }, { id: 2, amount: 1 }]);
  assert.deepEqual(api.scaleVatSnapshots([{ id: 1, debit: 0, credit: 0 }], 'debit', 1000, true), [{ id: 1, amount: 1000 }]);
});

for (const changedAmount of [false, true]) {
  test('LES-05 actual suggestion uses concordant final baskets, changed amount = ' + changedAmount, async () => {
    const f = fixture({ basket: true, secondSource: true, changedAmount, noFreeHistory: changedAmount, outsideWindow: true });
    const d = f.state().docs[1];
    assert.equal((await f.api.applyConfirmedBookingSuggestions(102)).changed, true);
    assert.deepEqual(d.bookingEntries.map(e => [e.account, e.debit, e.credit]),
      [['4400', 1266, 0], ['4400', 398, 0], ['2000', 0, 1664]]);
    assert.deepEqual(canon(d.extractionMetadata).map(l => l.lineTotal), [1266, 0, 0, 398]);
    const reuse = d.extractionMetadata.confirmedRuleReuse;
    assert.equal(reuse.balanced, true);
    assert.equal(reuse.vatStatus, 'REQUIRES_REVIEW');
    assert.equal(reuse.settlementHint.paymentVerified, false);
    assert.deepEqual(reuse.settlementHint.sources.map(s => s.bookAuditId), [401, 403]);
    assert.equal(d.extractionMetadata.bookingSuggestionDiagnostic.productSuggestionCount, 2);
    assert.equal(f.state().patterns.some(p => p.decisionRole === 'SETTLEMENT_ACCOUNT'), false);
    assert.equal(d.approvedAt, null);
    assert.equal(d.voucherNumber, null);
    assert.deepEqual(f.state().docs[0], f.original);
  });
}
test('same merchant cannot transfer an unrelated cost or its payment', async () => {
  const f = fixture({ basket: true, secondSource: true, otherCost: true });
  await f.api.applyConfirmedBookingSuggestions(102);
  assert.deepEqual(f.state().docs[1].bookingEntries.map(e => [e.debit, e.credit]), [[398, 0]]);
  assert.equal(f.state().patterns.length, 0);
});
test('disagreeing accounts block the whole suggestion', async () => {
  const f = fixture({ basket: true, secondSource: true, differentAccount: true });
  assert.equal((await f.api.applyConfirmedBookingSuggestions(102)).reason, 'RULE_REQUIRES_REVIEW');
  assert.deepEqual(f.state().docs[1].bookingEntries, []);
});
test('foreign company cannot supply any booking or settlement', async () => {
  const f = fixture({ basket: true, otherCompany: true });
  await f.api.applyConfirmedBookingSuggestions(102);
  assert.deepEqual(f.state().docs[1].bookingEntries, []);
  assert.equal(f.state().evidence.length, 0);
});
test('known card requires network and same last four, unknown payment never chooses bank', async () => {
  for (const options of [{ card: true }, { card: true, changedCard: true }, { bank: true }, {}]) {
    const f = fixture({ basket: true, changedAmount: true, secondSource: Boolean(options.bank), ...options });
    await f.api.applyConfirmedBookingSuggestions(102);
    const d = f.state().docs[1];
    assert.equal(d.bookingEntries.reduce((n, e) => n + e.credit, 0), options.card && !options.changedCard ? 1664 : 0);
    assert.equal(d.bookingEntries.reduce((n, e) => n + e.debit, 0), 1664);
  }
});
test('manual correction survives both opening and rebuilding', async () => {
  const f = fixture();
  await f.api.rebuildDetectedDocumentBookingSuggestion(102);
  const d = f.state().docs[1];
  d.bookingEntries[0].text = 'Leiðrétt útgjöld';
  d.contentRevision++;
  const before = structuredClone(d);
  assert.equal((await f.api.applyConfirmedBookingSuggestions(102)).changed, false);
  await assert.rejects(f.api.rebuildDetectedDocumentBookingSuggestion(102), /Handvirkar/);
  assert.deepEqual(f.state().docs[1], before);
});
test('VAT conflict or failed source recheck preserves original draft atomically', async () => {
  for (const options of [{conflict: true}, {tamperSource: true}]) {
    const f = fixture(options);
    const before = structuredClone(f.state().docs[1]);
    if (options.conflict) assert.equal((await f.api.rebuildDetectedDocumentBookingSuggestion(102)).reason, 'RULE_REQUIRES_REVIEW');
    else await assert.rejects(f.api.rebuildDetectedDocumentBookingSuggestion(102), /Heimild/);
    assert.deepEqual(f.state().docs[1], before);
  }
});
test('first LES-05 partial suggestion can be rebuilt without losing source rows', async () => {
  const f = fixture({ basket: true, secondSource: true });
  const d = f.state().docs[1];
  d.contentRevision = 2;
  d.bookingEntries = [{ account: '4400', text: canon(d.extractionMetadata)[3].description, debit: 398, credit: 0 }];
  d.extractionMetadata.confirmedRuleReuse = { version: 1, method: 'ACCOUNT_HINTS',
    legacyProductDecisions: [{ account: '4400', source: 'REVIEWED_LINE_TEXT' }] };
  for (let attempt = 0; attempt < 2; attempt++) {
    assert.equal((await f.api.rebuildDetectedDocumentBookingSuggestion(102)).changed, true);
    assert.deepEqual(d.bookingEntries.map(e => [e.debit, e.credit]), [[1266, 0], [398, 0], [0, 1664]]);
    assert.equal(canon(d.extractionMetadata).length, 4);
    assert.equal((d.summary.match(/GLÖGGT:/g) ?? []).length, 1);
    assert.equal(d.extractionMetadata.confirmedRuleReuse.draftRevision, d.contentRevision);
  }
});
test('subsequent conflicting final cost blocks reuse of a previously derived pattern', async () => {
  const f = fixture({ basket: true, secondSource: true });
  await f.api.applyConfirmedBookingSuggestions(102);
  const state = f.state();
  const later = structuredClone(state.docs[0]);
  later.id = 104; later.receiptId = 94; later.bookingEntries[0].account = '4980';
  const book = structuredClone(state.audits[0]);
  Object.assign(book, {id: 404, entityId: 94, parentEntityId: 104});
  Object.assign(book.metadata, { receiptId: 94, detectedDocumentId: 104, bookingEntries: structuredClone(later.bookingEntries) });
  state.docs.push(later); state.audits.push(book);
  const before = structuredClone(state.docs[1]);
  assert.equal((await f.api.rebuildDetectedDocumentBookingSuggestion(102)).reason, 'RULE_REQUIRES_REVIEW');
  assert.deepEqual(state.docs[1], before);
});

test('new product and exact history coexist with audited card liability without teaching a payment rule', async () => {
  for (const options of [{}, { cardConflict: true }, { mismatch: true }, { missingBookAudit: true }, { outsideWindow: true }]) {
    const f = fixture({ basket: true, changedAmount: true, secondSource: true, newProduct: 'Samloka', ...options });
    await f.api.applyConfirmedBookingSuggestions(102);
    const d = f.state().docs[1], reuse = d.extractionMetadata.confirmedRuleReuse;
    assert.equal(d.approvedAt, null);
    assert.equal(d.extractionMetadata.canonicalExtraction.purchaseLines.length, 4);
    assert.equal(reuse.vatStatus, 'REQUIRES_REVIEW');
    assert.equal(f.state().patterns.length, 0);
    if (!options.outsideWindow) {
      assert.deepEqual(reuse.legacyProductDecisions.map(l => l.source), ['GENERAL_CONTEXT', 'REVIEWED_LINE_TEXT']);
      assert.deepEqual(d.bookingEntries.filter(e => e.debit).map(e => e.debit), [1266, 398]);
    }
    const credit = d.bookingEntries.find(e => e.credit);
    if (options.cardConflict || options.mismatch || options.missingBookAudit) assert.equal(credit, undefined);
    else {
      assert.equal(credit.account, '2000');
      assert.equal(credit.credit, 1664);
      assert.equal(reuse.settlementHint.sources.length, 2);
      assert.equal(reuse.settlementHint.paymentVerified, false);
    }
  }
});

test('no company history: product taxonomy and local semantic chart only, never majority vote', async () => {
  for (const [secondProduct, status, expected] of [
    ['Eldsneyti','ACTIVE',['4400','4980']], ['Nýjung','ACTIVE',['4400']],
    ['Nýjung','DISPUTED',[]], ['Nýjung','CANDIDATE',[]],
  ]) {
    const f = fixture({ basket: true, newProduct: 'Testfood', secondProduct, empty: true,
      products: [{ canonicalKey: 'testfood_með_viðbót'.normalize('NFD').replace(/[\u0300-\u036f]/g, ''), status, productKind: 'CONSUMABLE', evidence: [] }] });
    await f.api.applyConfirmedBookingSuggestions(102);
    assert.deepEqual(f.state().docs[1].bookingEntries.map(e => e.account), expected);
  }
});

test('reviewed final draft survives a fresh runtime and supports a later receipt with a new parser version', async () => {
  const options = { basket: true, newProduct: 'Samloka', secondProduct: 'Kaffi', empty: true };
  const first = fixture(options);
  const fresh = structuredClone(first.state().docs[1]);
  await first.api.applyConfirmedBookingSuggestions(102);
  const booked = structuredClone(first.state().docs[1]);
  assert.deepEqual(booked.bookingEntries.map(e => e.account), ['4400', '4400']);
  assert.equal(booked.approvedAt, null);
  // Only the test ledger simulates the human review and final BOOK_RECEIPT event.
  const when = new Date('2026-11-01T11:00:00Z');
  Object.assign(booked, { id: 190, receiptId: 290, reviewedAt: when, approvedAt: when,
    reviewedContentRevision: booked.contentRevision, voucherNumber: 9 });
  Object.assign(booked.receipt.company.accounts[3], { type: 'BANK', entryRole: 'PAYMENT' });
  booked.bookingEntries.push({ account: '2000', text: 'Kort', debit: 0, credit: booked.totalAmount });
  const audit = { id: 491, companyId: 7, userId: 13, source: 'USER', action: 'BOOK_RECEIPT',
    parentEntityType: 'AiDetectedDocument', parentEntityId: booked.id, entityType: 'Receipt', entityId: booked.receiptId,
    metadata: { receiptId: booked.receiptId, detectedDocumentId: booked.id, totalAmount: booked.totalAmount,
      voucherNumber: booked.voucherNumber, bookingEntries: booked.bookingEntries }, afterData: { approvedAt: when.toISOString() } };
  const { serialize, deserialize } = await import('node:v8');
  const snapshot = serialize({ booked, audit });
  const next = fixture(options);
  const saved = deserialize(snapshot);
  fresh.receipt.company.accounts = structuredClone(saved.booked.receipt.company.accounts);
  fresh.extractionMetadata.canonicalExtraction.purchaseLineParserVersion = 'fixture-v2';
  next.state().docs = [saved.booked, fresh];
  next.state().audits = [saved.audit];
  assert.equal(next.state().patterns.length, 0);
  await next.api.applyConfirmedBookingSuggestions(102);
  const result = next.state().docs[1];
  assert.equal(result.extractionMetadata.confirmedRuleReuse.method, 'CONFIRMED_DECISIONS');
  assert.deepEqual(result.bookingEntries.map(e => e.account), ['4400','4400','2000']);
  assert.equal(result.approvedAt, null);
});
