// Exercises the real app/routes/actions, not a fixture page. The only fake
// service is local object storage; database/schema/session are real PostgreSQL.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const { spawn } = require('node:child_process');
const { randomUUID, createHash } = require('node:crypto');
const { PrismaPg } = require('@prisma/adapter-pg');
const { PrismaClient } = require('../../app/generated/prisma/client.ts');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'C:/Users/benni/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const connection = new URL(process.env.DATABASE_URL || 'invalid:');
assert.equal(connection.hostname, '127.0.0.1'); assert.equal(connection.port, '55434');
assert.equal(connection.pathname, '/gloggt_table_receipts_20261205');
const db = new PrismaClient({adapter:new PrismaPg({connectionString:process.env.DATABASE_URL})});
const root=path.resolve(__dirname,'../..'), out=path.join(root,'.scratch','table-receipts');
fs.mkdirSync(out,{recursive:true});
const origin='http://127.0.0.1:3126', storageOrigin='http://127.0.0.1:54325';
const objects=new Map();let next,browser;const logs=[];
const storage=http.createServer(async(req,res)=>{
  const pathname=decodeURIComponent(new URL(req.url,storageOrigin).pathname);
  const parts=pathname.replace(/^\/storage\/v1\/object\/(?:sign\/)?/,'');
  if(pathname.startsWith('/storage/v1/object/sign/') && req.method==='POST') {res.setHeader('content-type','application/json');res.end(JSON.stringify({signedURL:`/object/sign/${parts}?token=local-only`}));return;}
  if(req.method==='GET') {const object=objects.get(parts);if(!object){res.statusCode=404;res.end();return;}res.setHeader('content-type',object.type);res.end(object.bytes);return;}
  if(req.method==='POST' && pathname.startsWith('/storage/v1/object/')) {const chunks=[];for await(const chunk of req)chunks.push(chunk);objects.set(parts,{bytes:Buffer.concat(chunks),type:req.headers['content-type']});res.setHeader('content-type','application/json');res.end(JSON.stringify({Key:parts,Id:randomUUID()}));return;}
  res.statusCode=400;res.end('Unsupported local storage operation');
});
async function extended(page,context,company) {
  const original=JSON.parse(fs.readFileSync(path.join(out,'result.json'),'utf8'));
  const before=JSON.stringify(await db.aiDetectedDocument.findUnique({where:{id:original.documentId},include:{bookingEntries:true}}));
  const requests=[];page.on('request',r=>{if(r.method()==='POST'&&r.headers()['next-action'])requests.push({url:r.url(),headers:r.headers(),data:r.postData()});});
  async function upload(name,csv){
    await page.goto(`${origin}/fylgiskjol/nytt`);await page.locator('input[type=file]').setInputFiles({name,mimeType:'text/csv',buffer:Buffer.from(csv)});
    await page.locator('form').filter({has:page.locator('input[type=file]')}).locator('button[type=submit]').click();await page.waitForURL(/\/fylgiskjol\/\d+$/);
    await page.getByRole('heading',{name:'Töfluyfirferð',exact:true}).waitFor();
    return Number(new URL(page.url()).pathname.split('/').pop());
  }
  const header='Dagsetning;Lýsing;Upphæð;Tegund;Tilvísun\n';
  const id1=await upload('statement-a.csv',header+'2026-12-01;Hlutagreiðsla;100;Greiðsla;PART-1\n2026-12-02;Endurgreiðsla;40;Endurgreiðsla;REF-1\n;Samtals;140;;');
  await page.getByRole('button',{name:'Staðfesta dálka og hefja yfirferð'}).click();
  await poll(async()=>await db.aiDetectedDocument.count({where:{receiptId:id1}})===3,'CSV rows materialized');
  const mappingRequest=requests.find(r=>r.data?.includes('STATEMENT')&&r.data?.includes('columns'));
  assert.ok(mappingRequest);
  const id2=await upload('statement-b.csv',header+'2026-12-01;Hlutagreiðsla;100;Greiðsla;PART-1\n2026-12-03;Greiðsla;50;Greiðsla;PART-2\n;Samtals;150;;');
  await page.getByRole('button',{name:'Nota fyrri staðfestar tengingar hjá þessu fyrirtæki'}).click();
  const headers={...mappingRequest.headers};delete headers.cookie;delete headers['content-length'];
  const args=JSON.parse(mappingRequest.data);args[0]=id2;args[1]=0;
  const responses=await Promise.all([1,2].map(()=>context.request.post(`${origin}/fylgiskjol/${id2}`,{headers,data:JSON.stringify(args)})));
  assert.equal(responses.filter(r=>r.status()<400).length,1,'only one concurrent mapping confirmation succeeds');
  assert.equal(await db.aiDetectedDocument.count({where:{receiptId:id2}}),3);
  assert.equal(await db.aiDetectedDocument.count({where:{receiptId:id2,duplicateMarkedAt:{not:null}}}),1,'overlapping exported movement is flagged');
  await page.reload();await page.getByText('Mögulegt tvírit',{exact:true}).first().waitFor();
  await page.screenshot({path:path.join(out,'03-overlap.png'),fullPage:true});
  await page.goto(`${origin}/fylgiskjol/${id1}`);
  const payment=page.locator('article').filter({has:page.getByText('CSV · Lína 2',{exact:true})});
  await payment.getByText('Útbúa bókunardrög',{exact:true}).click();
  await payment.locator('[name=kind]').selectOption('PAYMENT');
  await payment.locator('[name=cashDirection]').selectOption('OUT');
  await payment.locator('[name=merchant]').fill('Viðskiptaaðili prófs');
  await payment.locator('[name=debit]').selectOption('2000');await payment.locator('[name=credit]').selectOption('1000');
  await payment.getByRole('button',{name:'Vista óbókuð drög'}).click();
  await poll(async()=>await db.aiDetectedDocumentEntry.count({where:{document:{receiptId:id1}}})===2,'partial payment draft');
  await page.reload();await payment.getByText('Leiðrétta flokkun eða greiðslustefnu',{exact:true}).click();
  await payment.locator('[name=kind]').selectOption('REFUND');await payment.locator('[name=direction]').selectOption('IN');
  await payment.locator('[name=reason]').fill('Staðfest leiðrétting flokkunar í staðbundnu prófi');
  await payment.getByRole('button',{name:'Vista leiðréttingu'}).click();
  await poll(async()=>await db.auditEvent.count({where:{companyId:company.id,action:'TABLE_CLASSIFICATION_CORRECTED'}})===1,'classification audit');
  const corrected=await db.aiDetectedDocument.findFirstOrThrow({where:{receiptId:id1,bookingEntries:{some:{}}}});
  assert.equal(corrected.extractionMetadata.tableRow.kind,'REFUND');assert.equal(corrected.extractionMetadata.tableRow.draft.cashDirection,'IN');assert.equal(corrected.reviewedAt,null);
  const total=page.locator('article').filter({has:page.getByText('CSV · Lína 4',{exact:true})});
  await total.getByText('Varðveita án bókunar',{exact:true}).click();
  await total.getByLabel('Ástæða varðveislu án bókunar').fill('Samtala, ekki sjálfstæð hreyfing');
  await total.getByRole('button',{name:'Staðfesta',exact:true}).click();
  await poll(async()=>await db.aiDetectedDocument.count({where:{receiptId:id1,disposition:'SUPPORTING_RESOLVED'}})===1,'total retained without posting');
  const invoice=await upload('single-invoice.csv',header+'2026-12-04;Lína A;25;Kostnaður;INV-1\n2026-12-04;Lína B;75;Kostnaður;INV-1\n;Samtals;100;;');
  await page.getByLabel('Skjalagerð',{exact:true}).selectOption('INVOICE');
  await page.getByRole('button',{name:'Staðfesta dálka og hefja yfirferð'}).click();
  await poll(async()=>await db.aiDetectedDocument.count({where:{receiptId:invoice}})===1,'one invoice unit');
  const unit=await db.aiDetectedDocument.findFirstOrThrow({where:{receiptId:invoice}});
  assert.equal(unit.totalAmount,null,'invoice total is confirmed rather than summing detail and total twice');
  assert.deepEqual(unit.extractionMetadata.tableRow.sourceRows,[2,3,4]);
  assert.equal(await db.receiptEntry.count({where:{receiptId:{in:[id1,id2,invoice]}}}),0);
  assert.equal(JSON.stringify(await db.aiDetectedDocument.findUnique({where:{id:original.documentId},include:{bookingEntries:true}})),before,'previously posted test document unchanged');
  assert.equal(await db.aiUsage.count({where:{companyId:company.id}}),0);
  const result={status:'PASS',companyId:company.id,receiptIds:[id1,id2,invoice],checks:['CSV real UI upload','saved mapping reuse','concurrent mapping replay','overlapping statement duplicate','manual classification correction with audit','total retained without posting','single invoice versus statement','source row lineage','no duplicate total summation','prior posted document unchanged','no automatic posting','no AI']};
  fs.writeFileSync(path.join(out,'extended-result.json'),JSON.stringify(result,null,2));console.log(JSON.stringify(result));
}
async function poll(fn,label) {for(let i=0;i<120;i++){if(await fn())return;await new Promise(r=>setTimeout(r,500));}throw new Error(`Timeout: ${label}`);}
async function main(){
  const marker=randomUUID();
  const company=await db.company.create({data:{name:'GLÖGGT töflumóttaka — staðbundið próf',kennitala:marker,address:'Local only',phone:'0',email:`${marker}@example.invalid`,contact:'Test',receiptEntryMode:'AI',vatRegistered:false}});
  const foreign=await db.company.create({data:{name:'Annað staðbundið próffyrirtæki',kennitala:randomUUID(),address:'Local only',phone:'0',email:`other-${marker}@example.invalid`,contact:'Test'}});
  const user=await db.user.create({data:{name:'Staðbundinn bókari',email:`${marker}@example.invalid`,role:'CLIENT'}});
  await db.userCompany.create({data:{userId:user.id,companyId:company.id,accessRole:'BOOKKEEPER',canPrepareBookkeeping:true,canReviewBookkeeping:true,canReconcileBookkeeping:true,canBookEntries:true}});
  await db.companyModule.create({data:{companyId:company.id,moduleId:'bokhald',enabled:true}});
  await db.account.createMany({data:[{number:'4000',name:'Kostnaður',type:'EXPENSE',entryRole:'EXPENSE'},{number:'2000',name:'Viðskiptaskuld',type:'SHORT_TERM_LIABILITY',entryRole:'GENERAL'},{number:'1000',name:'Banki',type:'ASSET',entryRole:'GENERAL'}].map(a=>({...a,companyId:company.id}))});
  const token=randomUUID();await db.session.create({data:{token,userId:user.id,expiresAt:new Date(Date.now()+3600000)}});
  await new Promise(resolve=>storage.listen(54325,'127.0.0.1',resolve));
  next=spawn(process.execPath,[path.join(root,'node_modules/next/dist/bin/next'),'dev','--webpack','-p','3126','-H','127.0.0.1'],{cwd:root,windowsHide:true,env:{...process.env,NEXT_PUBLIC_SUPABASE_URL:storageOrigin,SUPABASE_SERVICE_ROLE_KEY:'local-only-storage-key',OPENAI_API_KEY:'',OPENAI_BASE_URL:'http://127.0.0.1:54325/ai-disabled',NEXT_TELEMETRY_DISABLED:'1'},stdio:['ignore','pipe','pipe']});
  for(const stream of [next.stdout,next.stderr])stream.on('data',b=>{const s=String(b);logs.push(s);fs.appendFileSync(path.join(out,'next.log'),s);});
  await poll(async()=>{try{return (await fetch(origin,{redirect:'manual'})).status<500;}catch{return false;}},'Next startup');
  browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true,args:['--disable-background-networking','--disable-component-update','--no-first-run']});
  const context=await browser.newContext({viewport:{width:1440,height:1100}});
  await context.addCookies([{name:'sessionToken',value:token,url:origin},{name:'activeCompanyId',value:String(company.id),url:origin},{name:'activeUserId',value:String(user.id),url:origin}]);
  const page=await context.newPage();page.setDefaultTimeout(45000);page.setDefaultNavigationTimeout(120000);
  if(process.env.GLOGGT_TABLE_TEST_PHASE==='extended'){await extended(page,context,company);return;}
  const browserErrors=[];page.on('pageerror',e=>browserErrors.push(e.message));
  const actionRequests=[];page.on('request',r=>{if(r.method()==='POST'&&r.headers()['next-action'])actionRequests.push({url:r.url(),headers:r.headers(),data:r.postData()});});
  const reference=process.env.GLOGGT_TABLE_REFERENCE_FILE || 'C:/Users/benni/OneDrive/Desktop/Stulli/reikningar sept-okt/reikningar sem bárust í pósti/Hreyfingar_02.12.2026_20_42.xlsx';
  const before=fs.readFileSync(reference), hash=createHash('sha256').update(before).digest('hex');
  await page.goto(`${origin}/fylgiskjol/nytt`);await page.locator('input[type=file]').setInputFiles(reference);
  await page.locator('form').filter({has:page.locator('input[type=file]')}).locator('button[type=submit]').click();
  await page.waitForURL(/\/fylgiskjol\/\d+$/);
  const receiptId=Number(new URL(page.url()).pathname.split('/').pop());
  await page.getByRole('heading',{name:'Töfluyfirferð',exact:true}).waitFor();
  await page.screenshot({path:path.join(out,'01-preview.png'),fullPage:true});
  const receipt=await db.receipt.findUniqueOrThrow({where:{id:receiptId}});
  assert.equal(receipt.fileHash,hash);assert.equal(await db.receiptEntry.count({where:{receiptId}}),0);
  assert.equal(await db.aiUsage.count({where:{receiptId}}),0);
  const stored=objects.get(`fylgiskjol/${receipt.storagePath}`);assert.ok(stored,'original uploaded to local storage');assert.deepEqual(stored.bytes,before);
  await page.getByRole('button',{name:'Staðfesta dálka og hefja yfirferð'}).click();
  await poll(async()=>await db.aiDetectedDocument.count({where:{receiptId}})===20,'twenty independent rows');
  await page.reload();
  await page.waitForLoadState('networkidle');
  const row=page.locator('article').filter({has:page.getByText('Hreyfingar · Lína 2',{exact:true})});
  await row.getByText('Útbúa bókunardrög',{exact:true}).click();
  await row.locator('[name=kind]').selectOption('REFUND');
  await row.locator('[name=cashDirection]').selectOption('IN');
  await row.locator('[name=merchant]').fill('Viðskiptaaðili prófs');
  await row.locator('[name=debit]').selectOption('1000');await row.locator('[name=credit]').selectOption('2000');
  await row.getByRole('button',{name:'Vista óbókuð drög'}).click();
  await poll(async()=>await db.aiDetectedDocumentEntry.count({where:{document:{receiptId}}})===2,'one row prepared');
  await page.reload();await row.getByRole('link',{name:'Opna yfirferð'}).click();
  await page.screenshot({path:path.join(out,'02-draft.png'),fullPage:true});
  const first=await db.aiDetectedDocument.findFirstOrThrow({where:{receiptId,bookingEntries:{some:{}}}});
  assert.equal(first.totalAmount,1877);assert.equal(first.reviewedAt,null);assert.equal(first.approvedAt,null);
  assert.equal(await db.aiDetectedDocument.count({where:{receiptId,bookingEntries:{none:{}}}}),19);
  assert.equal(await db.receiptEntry.count({where:{receiptId}}),0);
  // Explicit review and explicit posting through the established UI.
  await page.getByRole('button',{name:'Merkja yfirfarið',exact:true}).click();
  await poll(async()=>Boolean((await db.aiDetectedDocument.findUnique({where:{id:first.id}})).reviewedAt),'explicit review');
  assert.equal(await db.receiptEntry.count({where:{receiptId}}),0);
  await page.goto(`${origin}/fylgiskjol/${receiptId}?document=${first.id}`);
  await page.getByRole('button',{name:'Bóka fylgiskjal',exact:true}).click();
  await poll(async()=>Boolean((await db.aiDetectedDocument.findUnique({where:{id:first.id}})).approvedAt),'explicit posting');
  assert.equal(await db.receiptEntry.count({where:{receiptId}}),2);
  assert.notEqual((await db.receipt.findUnique({where:{id:receiptId}})).status,'APPROVED','nineteen remaining rows keep the statement open');
  // Persisted partial work is still visible after leaving and reopening.
  await page.goto(`${origin}/fylgiskjol`);await page.goto(`${origin}/fylgiskjol/${receiptId}`);
  await page.getByRole('heading',{name:'Töfluyfirferð',exact:true}).waitFor();
  assert.equal(await page.locator('article').count(),20);
  // Wrong-company cookie never reveals another company's source or actions.
  await context.addCookies([{name:'activeCompanyId',value:String(foreign.id),url:origin}]);
  await page.goto(`${origin}/fylgiskjol/${receiptId}`);
  assert.equal(await page.getByRole('heading',{name:'Töfluyfirferð',exact:true}).count(),0);
  const draftAction=actionRequests.find(r=>r.data?.includes('REFUND'));
  assert.ok(draftAction,'draft action captured for authorization replay');
  const replayHeaders={...draftAction.headers};delete replayHeaders.cookie;delete replayHeaders['content-length'];
  const pending=await db.aiDetectedDocument.findFirstOrThrow({where:{receiptId,bookingEntries:{none:{}}}});
  const replayArgs=JSON.parse(draftAction.data);replayArgs[0]=pending.id;const replayData=JSON.stringify(replayArgs);
  const replay=await context.request.post(draftAction.url,{headers:replayHeaders,data:replayData});
  assert.ok(replay.status()>=400,'wrong-company action rejected on the server');
  assert.equal(await db.receiptEntry.count({where:{receiptId}}),2);
  await context.addCookies([{name:'activeCompanyId',value:String(company.id),url:origin}]);
  // Identical upload is refused; no extra receipt and no background AI.
  await page.goto(`${origin}/fylgiskjol/nytt`);await page.locator('input[type=file]').setInputFiles(reference);
  await page.locator('form').filter({has:page.locator('input[type=file]')}).locator('button[type=submit]').click();
  await page.getByRole('alert').filter({hasText:'hefur þegar'}).waitFor();
  assert.equal(await db.receipt.count({where:{companyId:company.id}}),1);
  assert.equal(await db.aiUsage.count({where:{companyId:company.id}}),0);
  assert.equal(await db.insightProcessingItem.count({where:{receiptId}}),0);
  // A read-only membership cannot replay a prepare action even with stale flags.
  await db.userCompany.update({where:{userId_companyId:{userId:user.id,companyId:company.id}},data:{accessRole:'VIEWER'}});
  const denied=await context.request.post(draftAction.url,{headers:replayHeaders,data:replayData});
  assert.ok(denied.status()>=400,'viewer action rejected');
  assert.equal(await db.aiDetectedDocumentEntry.count({where:{documentId:pending.id}}),0,'denied actions cannot create draft entries');
  await db.userCompany.update({where:{userId_companyId:{userId:user.id,companyId:company.id}},data:{accessRole:'BOOKKEEPER'}});
  assert.equal(createHash('sha256').update(fs.readFileSync(reference)).digest('hex'),hash);
  assert.equal(browserErrors.filter(e=>/hydration|server rendered text/i.test(e)).length,0,'table number rendering hydrates consistently');
  const result={status:'PASS',companyId:company.id,receiptId,documentId:first.id,rows:20,prepared:1,unprepared:19,postings:1,automaticPostings:0,aiCalls:0,originalHash:hash,checks:['real receipt upload UI','automatic column detection','mapping confirmation','independent rows','manual draft','explicit review and posting','partial progress after reload','company isolation including server action','viewer server-action rejection','duplicate upload','no AI job','immutable original','number hydration']};
  fs.writeFileSync(path.join(out,'result.json'),JSON.stringify(result,null,2));console.log(JSON.stringify(result));
}
main().catch(e=>{console.error(e.message);console.error(logs.slice(-8).join(''));process.exitCode=1;}).finally(async()=>{await browser?.close();next?.kill();storage.close();await db.$disconnect();});
