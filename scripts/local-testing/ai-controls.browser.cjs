/* eslint-disable @typescript-eslint/no-require-imports */
const assert=require('node:assert/strict');const fs=require('node:fs');const {randomUUID,createHash}=require('node:crypto');
const url=new URL(process.env.DATABASE_URL||'invalid:');assert.equal(url.hostname,'127.0.0.1');assert.equal(url.port,'55434');assert.equal(url.pathname,'/gloggt_table_receipts_20261205');
const {prisma:db}=require('../../lib/prisma.ts');
const {buildReceiptSourceSnapshot,tryParseDeterministicSinglePagePosReceipt}=require('../../lib/receipts/ingestion.ts');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'C:/Users/benni/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const info=JSON.parse(fs.readFileSync('.scratch/ai02/integration-result.json','utf8')),origin='http://127.0.0.1:3126',mock='http://127.0.0.1:54326';let browser;
async function poll(fn){for(let i=0;i<160;i++){if(await fn())return;await new Promise(r=>setTimeout(r,250));}throw Error('Timed out waiting for state');}
function pdf(text){const stream='BT /F1 11 Tf 50 780 Td '+text.split('\n').map(line=>'('+line.replace(/([\\()])/g,'\\$1')+') Tj 0 -16 Td').join('\n')+' ET';const bodies=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>','<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',`<< /Length ${Buffer.byteLength(stream,'latin1')} >>\nstream\n${stream}\nendstream`];let s='%PDF-1.4\n';const offsets=[];bodies.forEach((b,i)=>{offsets.push(Buffer.byteLength(s,'latin1'));s+=`${i+1} 0 obj\n${b}\nendobj\n`;});const x=Buffer.byteLength(s,'latin1');return Buffer.from(s+'xref\n0 6\n0000000000 65535 f \n'+offsets.map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')+`trailer << /Size 6 /Root 1 0 R >>\nstartxref\n${x}\n%%EOF\n`,'latin1');}
async function main(){
 const checks=[],errors=[];const initial=await (await fetch(mock+'/test/metrics')).json();
 const text='Prófsala ehf. Bls. 1/1\nKt.: 500269-0109\nKvittun nr.: AI02-LOCAL\nDags.: 10.12.2026\nVara Magn Eining Verð Samtals\nVara 20,00 L 300,00 6.000,00\nHeildar greiðsla: 6.000,00\nSamtals ISK án VSK 4.838,71\n24% VSK 1.161,29';
 assert.ok(tryParseDeterministicSinglePagePosReceipt({pages:[text]}));
 async function seed(name,content){const bytes=pdf(content),snapshot=await buildReceiptSourceSnapshot({fileName:name,buffer:bytes}),storagePath=info.companyId+'/ai02/'+randomUUID()+'/'+name;assert.ok((await fetch(mock+'/storage/v1/object/fylgiskjol/'+storagePath,{method:'POST',body:bytes,headers:{'content-type':'application/pdf'}})).ok);return db.receipt.create({data:{companyId:info.companyId,description:'Ólesið gerviskjal',amount:0,fileName:name,storagePath,fileHash:createHash('sha256').update(bytes).digest('hex'),...snapshot}});}
 const local=await seed('AI02-staðbundið.pdf',text),unknown=await seed('AI02-óþekkt.pdf','AI-02 isolated synthetic source, no known layout.'),failure=await seed('AI02-villa.pdf','AI-02 simulated failure source.');
 const token=randomUUID();await db.session.create({data:{token,userId:info.adminId,expiresAt:new Date(Date.now()+86400000)}});
 browser=await chromium.launch({channel:'msedge',headless:true});const ctx=await browser.newContext({viewport:{width:1440,height:1050}});
 await ctx.addCookies([{name:'sessionToken',value:token,url:origin},{name:'activeCompanyId',value:String(info.companyId),url:origin},{name:'activeUserId',value:String(info.adminId),url:origin}]);
 const page=await ctx.newPage();page.setDefaultTimeout(90000);page.on('pageerror',e=>errors.push(e.message));
 async function mode(value){await page.goto(origin+'/stjornbord/fyrirtaeki/'+info.companyId);const select=page.locator('[name=receiptAiMode]');await select.selectOption(value);await select.locator('xpath=ancestor::form').getByRole('button',{name:/Vista/}).click();await poll(async()=>(await db.companyBookkeepingSettings.findUnique({where:{companyId:info.companyId}})).receiptAiMode===value);}
 await mode('OFF');await page.goto(origin+'/fylgiskjol');const panel=page.getByRole('region',{name:'Lestur ólesinna fylgiskjala'});
 await panel.getByRole('button',{name:'Lesa AI02-staðbundið.pdf',exact:true}).click();await poll(async()=>Boolean((await db.receipt.findUnique({where:{id:local.id}})).lastAnalyzedAt));
 await poll(async()=>panel.getByRole('button',{name:'Lesa AI02-óþekkt.pdf',exact:true}).isEnabled());
 await panel.getByRole('button',{name:'Lesa AI02-óþekkt.pdf',exact:true}).click();await poll(async()=>(await db.receipt.findUnique({where:{id:unknown.id}})).readingDiagnostic?.state==='AI_OFF');
 assert.deepEqual(await(await fetch(mock+'/test/metrics')).json(),initial);
 await page.goto(origin+'/fylgiskjol/'+unknown.id);assert.equal(await page.getByRole('button',{name:'Lesa með AI',exact:true}).count(),0);assert.match(await page.getByRole('region',{name:'Lestrarstaða og frumgögn'}).innerText(),/AI óvirkt/);
 await page.getByText('Frumtexti úr PDF',{exact:true}).click();assert.match(await page.locator('main').last().innerText(),/isolated synthetic source/);
 checks.push('OFF actual app: local parser succeeds, unknown source blocked, 0 provider calls/uploads, canonical text visible');
 await mode('ASK');await page.goto(origin+'/fylgiskjol');await panel.getByRole('button',{name:'Lesa AI02-óþekkt.pdf',exact:true}).click();await poll(async()=>(await db.receipt.findUnique({where:{id:unknown.id}})).readingDiagnostic?.state==='AI_ASK');assert.deepEqual(await(await fetch(mock+'/test/metrics')).json(),initial);
 await page.goto(origin+'/fylgiskjol/'+unknown.id);let aiForm=page.getByRole('button',{name:'Lesa með AI',exact:true}).locator('xpath=ancestor::form');await aiForm.locator('[name=confirmAi]').check();await aiForm.getByRole('button').click();await poll(async()=>Boolean((await db.receipt.findUnique({where:{id:unknown.id}})).lastAnalyzedAt));
 const saved=await db.receipt.findUnique({where:{id:unknown.id}});assert.equal(saved.aiAmount,1000);assert.equal(saved.readingDiagnostic.method,'AI');assert.equal(saved.readingDiagnostic.calls,1);
 await page.reload();assert.match(await page.locator('main').last().innerText(),/AI-samantekt/);assert.match(await page.locator('main').last().innerText(),/sannar ekki réttmæti/);
 checks.push('ASK actual action: normal read 0 calls; explicit checkbox sends exactly one request to localhost simulator; summary separate from source');
 await fetch(mock+'/test/failure?on=1');await page.goto(origin+'/fylgiskjol/'+failure.id);aiForm=page.getByRole('button',{name:'Lesa með AI',exact:true}).locator('xpath=ancestor::form');await aiForm.locator('[name=confirmAi]').check();await aiForm.getByRole('button').click();await poll(async()=>(await db.receipt.findUnique({where:{id:failure.id}})).readingDiagnostic?.state==='FAILED');
 assert.equal((await db.receipt.findUnique({where:{id:failure.id}})).lastAnalyzedAt,null);await fetch(mock+'/test/failure?on=0');
 checks.push('simulated provider failure retains source and leaves unread status; no automatic retry');
 await mode('AUTO');const auto=await seed('AI02-auto.pdf','AI-02 unknown automatic synthetic source.');await page.goto(origin+'/fylgiskjol');await panel.getByRole('button',{name:'Lesa AI02-auto.pdf',exact:true}).click();await poll(async()=>Boolean((await db.receipt.findUnique({where:{id:auto.id}})).lastAnalyzedAt));
 await mode('OFF');
 // Prepare untouched synthetic sources for the owner's own acceptance clicks.
 const ownerLocal=await seed('Eigandapróf-AI02-staðbundið.pdf',text.replaceAll('AI02-LOCAL','AI02-OWNER'));
 const ownerAsk=await seed('Eigandapróf-AI02-ákvörðun.pdf','AI-02 owner acceptance synthetic unknown layout.');
 await page.goto(origin+'/fylgiskjol');for(const id of [failure.id,ownerLocal.id,ownerAsk.id])assert.equal(await page.locator(`a[href="/fylgiskjol/${id}"]`).count(),1);
 await page.screenshot({path:'.scratch/ai02/owner-worklist.png',fullPage:true});
 assert.equal(await db.receiptEntry.count({where:{receipt:{companyId:info.companyId}}}),0);
 assert.equal(await db.aiDetectedDocument.count({where:{receipt:{companyId:info.companyId},approvedAt:{not:null}}}),0);
 assert.deepEqual(errors,[]);
 const metrics=await(await fetch(mock+'/test/metrics')).json();assert.equal(metrics.responses-initial.responses,3);assert.equal(metrics.uploads-initial.uploads,0);
 checks.push('AUTO fallback through existing batch action; OFF restored; no approval or booking; worklist rows unique');
 const owner=JSON.parse(fs.readFileSync('.scratch/table-receipts/owner-access.json','utf8'));const ownerUser=await db.user.findUniqueOrThrow({where:{email:owner.email}});
 await db.user.update({where:{id:info.adminId},data:{passwordHash:ownerUser.passwordHash}});const admin=await db.user.findUniqueOrThrow({where:{id:info.adminId}});
 fs.writeFileSync('.scratch/ai02/EIGANDAPROF.txt',`GLÖGGT AI-02 — localhost eingöngu\nSlóð: ${origin}\nFyrirtæki: AI-02 próffyrirtæki (${info.companyId})\nStjórnandi: ${admin.email}\nLykilorð: sama staðbundna próflykilorð og í .scratch/table-receipts/EIGANDI-ADGANGUR.txt\nStillingar: ${origin}/stjornbord/fyrirtaeki/${info.companyId}\nVinnulisti: ${origin}/fylgiskjol\nOFF er valið. Prófaðu staðbundið skjal ${ownerLocal.id}; óþekkt skjal ${ownerAsk.id} bíður ákvörðunar. ASK sýnir Lesa með AI með skýru samþykki. AUTO notar hermingu þegar staðbundinn lestur dugar ekki.\nÖLL AI-SVÖR ERU HERMING Á LOCALHOST, 0 RAUNKOSTNAÐUR. Ekki nota raunskjöl. Eldri próffylgiskjöl geta vantað frumskrár í þessari afmörkuðu Storage-hermingu.\n`);
 fs.writeFileSync('.scratch/ai02/browser-result.json',JSON.stringify({status:'PASS',companyId:info.companyId,localId:local.id,unknownId:unknown.id,ownerLocalId:ownerLocal.id,ownerAskId:ownerAsk.id,checks,metrics},null,2));console.log(JSON.stringify({status:'PASS',checks,metrics}));
}
main().catch(async e=>{console.error(e.stack);const p=browser?.contexts()[0]?.pages()[0];if(p)await p.screenshot({path:'.scratch/ai02/failure.png',fullPage:true}).catch(()=>{});process.exitCode=1}).finally(async()=>{await browser?.close();await db.$disconnect()});
