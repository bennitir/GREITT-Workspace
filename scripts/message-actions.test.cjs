'use strict';
// Isolated synthetic fixtures. Imports are allowlisted: no DB, SDK or network.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
function load(file, stubs, env = {}) {
  const output = ts.transpileModule(fs.readFileSync(path.join(__dirname, '..', file), 'utf8'), {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  const module = { exports: {} };
  new Function('require', 'module', 'exports', 'process', output)(name => {
    if (Object.hasOwn(stubs, name)) return stubs[name];
    throw Error('Unexpected dependency: ' + name);
  }, module, module.exports, { env });
  return module.exports;
}
const policy = load('lib/core/bookkeeping-access-policy.ts', {});
const token = '00000000-0000-4000-8000-000000000001';
function form(overrides = {}) {
  const f = new FormData();
  for (const [k,v] of Object.entries({ companyId: 1, recipientUserId: 20, subject: 'Synthetic request', body: 'Synthetic checklist', requestToken: token, ...overrides })) f.set(k, String(v));
  return f;
}
function fixture(options = {}) {
  const rows = [], sent = [], mutations = [], paths = [];
  const state = { senderActive: true, memberActive: true, recipientActive: true, recipientMemberActive: true, companyActive: true, canWrite: true, role: 'BOOKKEEPER', taskOpen: true, ...options };
  const membership = () => ({ isActive: state.memberActive, accessRole: state.role, canPrepareBookkeeping: state.canWrite,
    canReviewBookkeeping: false, canReconcileBookkeeping: false, canApproveExpenses: false, canBookEntries: false, canManageCompanySettings: false });
  const matches = w => rows.find(r => r.id === w.id && r.recipientUserId === w.recipientUserId && state.recipientActive && state.companyActive && state.recipientMemberActive && r.companyId === 1);
  const db = {
    userSettings: { findUnique: async () => ({ interfaceLanguage: 'is' }) },
    user: { findUnique: async () => ({ id: 10, role: state.role, isActive: state.senderActive }) },
    userCompany: { findUnique: async ({where}) => {
      const key = where.userId_companyId;
      if (key.companyId !== 1) return null;
      return key.userId === 10 ? membership() : key.userId === 20 ? { isActive: state.recipientMemberActive, emailNotificationsEnabled: state.notifications !== false, user: { isActive: state.recipientActive, email: 'recipient@invalid.example' } } : null;
    } },
    company: { findUnique: async ({where}) => where.id === 1 ? { name: 'Synthetic company', isActive: state.companyActive } : null },
    companyTask: { findFirst: async ({where}) => where.id === 30 && where.companyId === 1 && state.taskOpen ? { id: 30 } : null },
    companyDataRequestSettings: { findUnique: async () => ({ recipientUserId: state.configuredRecipient ?? 20 }) },
    companyMessage: {
      findUnique: async ({where}) => rows.find(r => r.requestKey === where.requestKey) ?? null,
      create: async ({data}) => {
        const row = { id: rows.length + 1, ...data }; rows.push(row);
        if (state.p2002) { state.p2002 = false; if (state.collision) row.body = 'Other request'; throw Object.assign(Error('unique'), { code: state.conflictCode ?? 'P2002' }); }
        return row;
      },
      update: async ({where,data}) => { mutations.push(data); Object.assign(rows.find(r => r.id === where.id), data); },
      findFirst: async ({where}) => {
        assert.equal(where.recipient.isActive, true);
        assert.equal(where.company.users.some.isActive, true);
        const row = matches(where);
        if (state.revokeOnRead) state.recipientMemberActive = false;
        return row;
      },
      updateMany: async ({where,data}) => {
        assert.equal(where.recipient.isActive, true);
        assert.equal(where.company.users.some.userId, 20);
        const row = matches(where); if (!row) return { count: 0 };
        Object.assign(row,data); mutations.push(data); return { count: 1 };
      },
    },
    $transaction: async (cb, opts) => { assert.equal(opts.isolationLevel, 'Serializable'); return cb(db); },
  };
  const actions = load('app/actions/messageActions.ts', {
    '@/lib/prisma': { prisma: db },
    '@/lib/core/access-control': { getEffectiveUser: async () => ({ id: state.mailbox ? 20 : 10, role: state.role }), getCompanyAccess: async () => ({ allowed: true, canWrite: true }) },
    '@/lib/core/bookkeeping-access-policy': policy,
    '@/lib/i18n/messages': { messagesText: () => ({ invalidCompany: 'company', inactiveRecipient: 'recipient', noSendPermission: 'permission', messageNotFound: 'not found' }) },
    '@/lib/email': { sendCompanyMessageEmail: async input => { sent.push(input); if (state.unknown) throw Error('timeout'); return { providerMessageId: 'fake-id', acceptedAt: new Date() }; } },
    'next/cache': { revalidatePath: p => paths.push(p) },
    'next/navigation': { redirect: url => { throw Object.assign(Error('redirect'), { url }); } },
  }, { VERCEL_ENV: 'production', GLOGGT_MESSAGE_EMAIL_ENABLED: 'true', GLOGGT_MESSAGE_EMAIL_MODE: 'LIVE', RESEND_API_KEY: 'fake-not-a-key', ...options.env });
  const send = async (f = form(), task = 30) => {
    await assert.rejects(actions.createTaskDataRequestMessage(task, f), e => e.url === '/verkefni/' + task + '?messageId=' + rows.find(r => r.requestKey.endsWith(String(f.get('requestToken'))))?.id);
  };
  return { actions, state, rows, sent, mutations, paths, send };
}
test('same key twice reuses one message and calls email once; new key sends intentionally', async () => {
  const f=fixture(); await f.send(); await f.send(); assert.equal(f.rows.length,1); assert.equal(f.sent.length,1);
  await f.send(form({ requestToken: '00000000-0000-4000-8000-000000000002' }));
  assert.equal(f.rows.length,2); assert.equal(f.sent.length,2); assert.ok(f.paths.includes('/verkefni/30'));
});
test('P2002 reuses winner without calling provider', async () => { const f=fixture({p2002:true}); await f.send(); assert.equal(f.rows.length,1); assert.equal(f.sent.length,0); });
test('P2002 with conflicting content is rejected', async () => { const f=fixture({p2002:true,collision:true}); await assert.rejects(f.actions.createTaskDataRequestMessage(30,form()), /Sendingarlykill/); assert.equal(f.sent.length,0); });
for (const field of ['companyId','taskId','createdByUserId','recipientUserId','subject','body','requestKind']) {
  test('reuse verifies ' + field, async () => { const f=fixture(); await f.send(); f.rows[0][field] = typeof f.rows[0][field] === 'number' ? 999 : 'changed'; await assert.rejects(f.actions.createTaskDataRequestMessage(30,form()), /Sendingarlykill/); assert.equal(f.sent.length,1); });
}
for (const change of [{memberActive:false},{senderActive:false},{recipientActive:false},{recipientMemberActive:false},{companyActive:false},{canWrite:false},{role:'VIEWER'},{configuredRecipient:99},{taskOpen:false}]) {
  test('fresh transactional validation rejects ' + JSON.stringify(change), async () => { const f=fixture(change); await assert.rejects(f.actions.createTaskDataRequestMessage(30,form())); assert.equal(f.rows.length,0); assert.equal(f.sent.length,0); });
}
test('revoked sender cannot reuse old key', async () => { const f=fixture(); await f.send(); f.state.memberActive=false; await assert.rejects(f.actions.createTaskDataRequestMessage(30,form()), /permission/); assert.equal(f.sent.length,1); });
test('TEST wrong recipient is NOT_REQUESTED with explanation', async () => { const f=fixture({env:{GLOGGT_MESSAGE_EMAIL_MODE:'TEST',GLOGGT_MESSAGE_EMAIL_TEST_RECIPIENT:'other@invalid.example'}}); await f.send(); assert.equal(f.rows[0].emailDeliveryStatus,'NOT_REQUESTED'); assert.match(f.rows[0].emailError,/TEST/); assert.equal(f.sent.length,0); });
test('TEST approved normalized recipient can send', async () => { const f=fixture({env:{GLOGGT_MESSAGE_EMAIL_MODE:'TEST',GLOGGT_MESSAGE_EMAIL_TEST_RECIPIENT:' RECIPIENT@invalid.example '}}); await f.send(); assert.equal(f.rows[0].emailDeliveryStatus,'ACCEPTED'); assert.equal(f.sent.length,1); });
for (const env of [{VERCEL_ENV:'preview'},{GLOGGT_MESSAGE_EMAIL_ENABLED:'false'},{RESEND_API_KEY:''},{GLOGGT_MESSAGE_EMAIL_MODE:''}]) {
  test('disabled service never leaves PENDING ' + JSON.stringify(env), async () => { const f=fixture({env}); await f.send(); assert.equal(f.rows[0].emailDeliveryStatus,'NOT_REQUESTED'); assert.ok(f.rows[0].emailError); assert.equal(f.sent.length,0); });
}
test('UNKNOWN is retained on duplicate without retry', async () => { const f=fixture({unknown:true}); await f.send(); await f.send(); assert.equal(f.rows[0].emailDeliveryStatus,'UNKNOWN'); assert.equal(f.sent.length,1); });
test('company and task isolation', async () => { const f=fixture(); await assert.rejects(f.actions.createTaskDataRequestMessage(30,form({companyId:2}))); await assert.rejects(f.actions.createTaskDataRequestMessage(31,form())); assert.equal(f.rows.length,0); });
for (const action of ['markCompanyMessageRead','markCompanyMessageUnread','archiveCompanyMessage','restoreCompanyMessage','trashCompanyMessage']) {
  test(action + ' requires active membership at mutation', async () => {
    const f=fixture(); await f.send(); f.state.mailbox=true; await f.actions[action](1);
    const n=f.mutations.length; f.state.revokeOnRead=true;
    await assert.rejects(f.actions[action](1), /not found/); assert.equal(f.mutations.length,n);
    f.state.recipientMemberActive=true; f.state.recipientActive=false;
    await assert.rejects(f.actions[action](1), /not found/);
  });
}

test('serialization conflict reuses committed winner without email', async () => { const f=fixture({p2002:true,conflictCode:'P2034'}); await f.send(); assert.equal(f.sent.length,0); });
test('disabled recipient notifications remain internal only', async () => { const f=fixture({notifications:false}); await f.send(); assert.equal(f.rows[0].emailDeliveryStatus,'NOT_REQUESTED'); assert.equal(f.sent.length,0); });
test('duplicate after request deactivation still returns its saved result', async () => { const f=fixture(); await f.send(); f.state.taskOpen=false; await f.send(); assert.equal(f.sent.length,1); });
test('mailbox cannot mutate a message from another company or recipient', async () => { const f=fixture(); await f.send(); f.state.mailbox=true; f.rows[0].companyId=2; await assert.rejects(f.actions.trashCompanyMessage(1),/not found/); f.rows[0].companyId=1; f.rows[0].recipientUserId=99; await assert.rejects(f.actions.trashCompanyMessage(1),/not found/); });

async function renderTask({ mayEdit=true, confirmationCompany=1 }={}) {
  let historyReads=0, confirmationReads=0;
  const jsx=(type,props)=>({type,props});
  const page=load('app/verkefni/[id]/page.tsx', {
    'react/jsx-runtime': { jsx, jsxs: jsx },
    'node:crypto': { randomUUID: () => token },
    '@/app/actions/messageActions': { createTaskDataRequestMessage() {} },
    'next/link': { default: 'link' },
    'next/navigation': { redirect: () => { throw Error('unexpected redirect'); } },
    '@/components/tasks/TaskDataRequestFields': { default: 'fields' },
    '@/components/tasks/TaskScheduleFields': { default: 'schedule' },
    '@/app/actions/taskActions': { updateCompanyTask() {}, markTaskDataSubmitted() {}, reviewTaskData() {} },
    '@/lib/core/access-control': { getEffectiveUser: async () => ({id:10,role:'BOOKKEEPER'}), getCompanyAccess: async () => ({allowed:true,canWrite:mayEdit}) },
    '@/lib/i18n/tasks': { tasksText: () => ({}) },
    '@/lib/core/task-reminder-copy': { getTaskDataReminderCopy: () => { throw Error('disabled request'); } },
    '@/lib/prisma': { prisma: {
      companyTask: { findUnique: async () => ({id:30,companyId:1,company:{name:'Synthetic'},dataRequestStatus:'NONE',status:'OPEN'}) },
      userSettings: { findUnique: async () => ({interfaceLanguage:'is'}) },
      companyMessage: {
        findMany: async ({where,select}) => { historyReads++; assert.deepEqual(where,{companyId:1,taskId:30}); assert.equal(select.emailError,true); return [{id:1,createdAt:new Date(),subject:'Saved history',body:'Saved body',recipient:{name:'Synthetic recipient'},createdBy:{name:'Synthetic sender'},emailDeliveryStatus:'UNKNOWN',emailError:'Saved explanation'}]; },
        findFirst: async ({where}) => { confirmationReads++; assert.deepEqual(where,{id:1,companyId:1,taskId:30,createdByUserId:10,requestKind:'MANUAL'}); return where.companyId===confirmationCompany ? {emailDeliveryStatus:'UNKNOWN',emailError:'Saved explanation'} : null; },
      },
    } },
  });
  const tree=await page.default({params:Promise.resolve({id:'30'}),searchParams:Promise.resolve({messageId:'1'})});
  const serialized=JSON.stringify(tree);
  return {serialized,historyReads,confirmationReads};
}
test('disabled request preserves authorized history and DB-backed confirmation', async () => { const r=await renderTask(); assert.equal(r.historyReads,1); assert.equal(r.confirmationReads,1); assert.match(r.serialized,/Saved history/); assert.match(r.serialized,/Saved explanation/); assert.match(r.serialized,/"role":"status"/); });
test('read-only viewer gets neither history nor confirmation', async () => { const r=await renderTask({mayEdit:false}); assert.equal(r.historyReads,0); assert.equal(r.confirmationReads,0); assert.doesNotMatch(r.serialized,/Saved history|Saved explanation/); });
test('foreign confirmation ID does not produce success banner', async () => { const r=await renderTask({confirmationCompany:2}); assert.doesNotMatch(r.serialized,/"role":"status"/); });

for (const count of [0,1]) {
  test('company deletion protects message history, count=' + count, async () => {
    let deleted=false;
    const company={findUnique:async()=>({nextVoucherNumber:1}),delete:async()=>{deleted=true;}};
    const prisma={company,receipt:{count:async()=>0},$transaction:async(cb,options)=>{assert.equal(options.isolationLevel,'Serializable');return cb({company,companyMessage:{count:async({where})=>{assert.equal(where.companyId,1);return count;}}});}};
    const actions=load('app/actions/companyActions.ts',{
      openai:{},'next/navigation':{},'next/headers':{},'fs/promises':{},path:{},'next/cache':{revalidatePath(){}},
      '@/lib/prisma':{prisma},'@/lib/work10/location-format':{},'@/app/data/accounts':{},
      '@/lib/core/access-control':{getEffectiveUser:async()=>({role:'ADMIN'})},
    });
    if(count) await assert.rejects(actions.deleteCompany(1)); else await actions.deleteCompany(1);
    assert.equal(deleted,count===0);
  });
}
