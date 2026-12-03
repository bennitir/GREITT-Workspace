'use strict';
// Run only via local-testing/GLOGGT-G01-CONCURRENCY.ps1. Never loads .env.
const assert=require('node:assert/strict');
const {randomUUID}=require('node:crypto');
const fs=require('node:fs');
const ts=require('typescript');
const {PrismaClient}=require('../app/generated/prisma/client.ts');
const {PrismaPg}=require('@prisma/adapter-pg');
const {Client}=require('pg');
const COMPANY=1000000001, USER=1000000001;
const config={host:'127.0.0.1',port:55434,database:'gloggt_local_own_transfer_20261123',user:'restore_admin',password:process.env.PGPASSWORD,ssl:false};
assert.ok(config.password,'DPAPI password required');
const db=new PrismaClient({adapter:new PrismaPg(config)});
const peers=[new PrismaClient({adapter:new PrismaPg(config)}),new PrismaClient({adapter:new PrismaPg(config)})];
function load(file,stubs,env={}) {
  const output=ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.CommonJS}}).outputText;
  const m={exports:{}};
  new Function('require','module','exports','process',output)(n=>{if(Object.hasOwn(stubs,n))return stubs[n];throw Error('Forbidden import: '+n);},m,m.exports,{env});
  return m.exports;
}
const policy=load('lib/core/bookkeeping-access-policy.ts',{});
const keys=[];
async function run() {
  const identity=await db.$queryRawUnsafe('SELECT current_database() AS db, current_user AS usr, inet_server_port() AS port, host(inet_server_addr()) AS host');
  assert.deepEqual(identity,[{db:config.database,usr:config.user,port:55434,host:'127.0.0.1'}]);
  const user=await db.user.findUniqueOrThrow({where:{id:USER}});
  const company=await db.company.findUniqueOrThrow({where:{id:COMPANY}});
  const membership=await db.userCompany.findUniqueOrThrow({where:{userId_companyId:{userId:USER,companyId:COMPANY}}});
  assert.ok(user.isActive && company.isActive && membership.isActive);
  assert.ok(user.email.endsWith('@invalid.example'));
  const task=await db.companyTask.findFirstOrThrow({where:{companyId:COMPANY,status:'OPEN',dataRequestStatus:'REQUESTED'}});
  const settings=await db.companyDataRequestSettings.findUniqueOrThrow({where:{companyId:COMPANY}});
  assert.equal(settings.recipientUserId,USER);
  const preCount=await db.companyMessage.count({where:{companyId:COMPANY}});
  const errors=[], sends=[], pids=[];
  let internalOnly=false;
  let arrived=0, release;
  const barrier=new Promise(resolve=>{release=resolve;});
  const timeout=setTimeout(()=>release(),10000);
  const token=randomUUID(), key='manual:'+COMPANY+':'+task.id+':'+USER+':'+token;
  keys.push(key);
  const actions=peers.map(client=>{
    let first=true;
    const proxy=new Proxy(client,{get(target,prop){
      if(prop!=='$transaction')return target[prop];
      return async(callback,options)=>{
        try { return await client.$transaction(async tx=>{
          const gate=first;first=false;
          if(internalOnly) await tx.$executeRawUnsafe('SET LOCAL ROLE gloggt_local_own_transfer_app_20261123');
          if(gate)pids.push((await tx.$queryRawUnsafe('SELECT pg_backend_pid() AS pid'))[0].pid);
          const wrapped=new Proxy(tx,{get(t,p){
            if(p==='userCompany')return new Proxy(t.userCompany,{get(delegate,method){
              if(method!=='findUnique')return delegate[method];
              return async args=>{const row=await delegate.findUnique(args);
                // Only notification preference is a fixture override: no existing DB row is changed.
                // All identity, membership, email and capability reads remain real.
                return row && args.include?.user && !internalOnly ? {...row,emailNotificationsEnabled:true} : row;
              };
            }});
            if(p==='companyMessage')return new Proxy(t.companyMessage,{get(delegate,method){
              if(method!=='create')return delegate[method];
              return async args=>{
                assert.equal(args.data.companyId,COMPANY);assert.equal(args.data.createdByUserId,USER);assert.equal(args.data.recipientUserId,USER);assert.ok(keys.includes(args.data.requestKey));
                if(gate){arrived++;if(arrived===2)release();await barrier;assert.equal(arrived,2,'both real transactions must reach insert');}
                return delegate.create(args);
              };
            }});
            return t[p];
          }});
          return callback(wrapped);
        },{...options,timeout:20000});
        } catch(e){errors.push(e.code ?? e.name);throw e;}
      };
    }});
    return load('app/actions/messageActions.ts',{
      '@/lib/prisma':{prisma:proxy},
      '@/lib/core/access-control':{getEffectiveUser:async()=>user,getCompanyAccess:async id=>({allowed:id===COMPANY,canWrite:id===COMPANY && Object.values(policy.effectiveBookkeepingCapabilities(membership)).some(Boolean)})},
      '@/lib/core/bookkeeping-access-policy':policy,
      '@/lib/i18n/messages':{messagesText:()=>({noSendPermission:'permission',invalidCompany:'company',inactiveRecipient:'recipient'})},
      '@/lib/email':{sendCompanyMessageEmail:async input=>{sends.push(input);return {providerMessageId:'synthetic-'+randomUUID(),acceptedAt:new Date()};}},
      'next/cache':{revalidatePath(){}},
      'next/navigation':{redirect:url=>{throw Object.assign(Error('redirect'),{url});}},
    },{VERCEL_ENV:'production',GLOGGT_MESSAGE_EMAIL_ENABLED:'true',GLOGGT_MESSAGE_EMAIL_MODE:'TEST',GLOGGT_MESSAGE_EMAIL_TEST_RECIPIENT:user.email,RESEND_API_KEY:'synthetic-never-used'});
  });
  const form=()=>{const f=new FormData();for(const [k,v]of Object.entries({companyId:COMPANY,recipientUserId:USER,subject:'G01 concurrency synthetic '+token,body:'Synthetic concurrency test. No external email.',requestToken:token}))f.set(k,String(v));return f;};
  let results;
  try {results=await Promise.allSettled(actions.map(a=>a.createTaskDataRequestMessage(task.id,form())));} finally {clearTimeout(timeout);}
  const rows=await db.companyMessage.findMany({where:{requestKey:key}});
  assert.equal(rows.length,1,'exactly one saved row');
  assert.equal(new Set(pids).size,2,'independent PostgreSQL sessions');
  assert.equal(sends.length,1,'exactly one mocked provider call');
  assert.equal(rows[0].emailDeliveryStatus,'ACCEPTED');
  for(const r of results){assert.equal(r.status,'rejected');assert.equal(r.reason.url,'/verkefni/'+task.id+'?messageId='+rows[0].id);}
  assert.ok(errors.some(c=>c==='P2002'||c==='P2034'),'real conflict must be observed');
  await assert.rejects(actions[0].createTaskDataRequestMessage(task.id,form()),e=>e.url.endsWith('?messageId='+rows[0].id));
  assert.equal(sends.length,1,'subsequent repeat cannot send again');
  const foreign=form();foreign.set('companyId','1000000002');
  await assert.rejects(actions[0].createTaskDataRequestMessage(task.id,foreign),/permission/);
  assert.equal(await db.companyMessage.count({where:{companyId:COMPANY}}),preCount+1);
  // Verify the real unique constraint independently, without simulating a Prisma code.
  await assert.rejects(db.companyMessage.create({data:{companyId:COMPANY,recipientUserId:USER,createdByUserId:USER,taskId:task.id,requestKind:'MANUAL',requestKey:key,subject:rows[0].subject,body:rows[0].body}}),e=>{assert.equal(e.code,'P2002');return true;});
  internalOnly=true;
  const internalToken=randomUUID();
  const internalKey='manual:'+COMPANY+':'+task.id+':'+USER+':'+internalToken;
  keys.push(internalKey);
  const internalForm=form();internalForm.set('requestToken',internalToken);
  await assert.rejects(actions[0].createTaskDataRequestMessage(task.id,internalForm),e=>Boolean(e.url));
  const internalRow=await db.companyMessage.findUniqueOrThrow({where:{requestKey:internalKey}});
  assert.equal(internalRow.emailRecipient,null);
  assert.equal(internalRow.emailDeliveryStatus,'NOT_REQUESTED');
  assert.equal(sends.length,1);
  // Existing runtime RLS must reveal no foreign rows. No policy/grant changes.
  const runtime=new Client(config);await runtime.connect();
  try {
    await runtime.query('BEGIN');await runtime.query('SET LOCAL ROLE gloggt_local_own_transfer_app_20261123');
    for(const table of ['CompanyMessage','CompanyTask','CompanyDataRequestSettings']){
      const r=await runtime.query('SELECT count(*)::int AS n FROM "'+table+'" WHERE "companyId" <> $1',[COMPANY]);assert.equal(r.rows[0].n,0,'runtime isolation '+table);
    }
    await runtime.query('ROLLBACK');
  } finally {await runtime.end();}
  console.log(JSON.stringify({result:'PASS',database:config.database,port:55434,companyId:COMPANY,taskId:task.id,sessions:new Set(pids).size,concurrentRequests:2,rows:rows.length,mockedEmailCalls:sends.length,observedConflictCodes:errors,uniqueConstraintCode:'P2002',runtimeForeignRows:0,repeatEmailCalls:0,runtimeInternalInsert:'PASS'}));
}
run().catch(e=>{console.error('STOP: G01 integration failed',e.code ?? e.name,e.message);process.exitCode=1;}).finally(async()=>{
  try {
    if(keys.length){const result=await db.companyMessage.deleteMany({where:{companyId:COMPANY,createdByUserId:USER,recipientUserId:USER,requestKey:{in:keys}}});console.log('Removed only this run synthetic message rows: '+result.count);}
  } finally {await Promise.all([db,...peers].map(c=>c.$disconnect()));}
});
