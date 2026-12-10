/* eslint-disable @typescript-eslint/no-require-imports */
const assert=require('node:assert/strict'),fs=require('node:fs');const {randomUUID,createHash}=require('node:crypto');
const url=new URL(process.env.DATABASE_URL||'invalid:');assert.equal(url.hostname,'127.0.0.1');assert.equal(url.port,'55434');assert.equal(url.pathname,'/gloggt_table_receipts_20261205');
const {prisma:db}=require('../../lib/prisma.ts');const {lockReceiptAiPolicy}=require('../../lib/receipts/ai-policy.ts');
const {chromium}=require('C:/Users/benni/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const info=JSON.parse(fs.readFileSync('.scratch/ai02/integration-result.json','utf8')),prior=JSON.parse(fs.readFileSync('.scratch/ai02/browser-result.json','utf8'));
const origin='http://127.0.0.1:3126',mock='http://127.0.0.1:54326';let browser;
async function poll(fn){for(let i=0;i<160;i++){if(await fn())return;await new Promise(r=>setTimeout(r,250));}throw Error('Timed out');}
async function mode(value){await db.$transaction(async tx=>{await lockReceiptAiPolicy(tx,info.companyId);await tx.companyBookkeepingSettings.update({where:{companyId:info.companyId},data:{receiptAiMode:value,receiptAiPolicyVersion:{increment:1}}});});}
async function main(){
 const source=await db.receipt.findUniqueOrThrow({where:{id:prior.unknownId},select:{storagePath:true,fileHash:true,sourceText:true,sourceTextHash:true}});
 const receipt=await db.receipt.create({data:{...source,companyId:info.companyId,description:'Áður en bókari vinnur',amount:0,fileName:'AI02-samtími.pdf'}});
 const token=randomUUID();await db.session.create({data:{token,userId:info.adminId,expiresAt:new Date(Date.now()+3600000)}});
 browser=await chromium.launch({channel:'msedge',headless:true});const ctx=await browser.newContext();await ctx.addCookies([{name:'sessionToken',value:token,url:origin},{name:'activeCompanyId',value:String(info.companyId),url:origin},{name:'activeUserId',value:String(info.adminId),url:origin}]);
 const page=await ctx.newPage();page.setDefaultTimeout(90000);
 await mode('ASK');await page.goto(origin+'/fylgiskjol/'+receipt.id);
 fs.writeFileSync('.scratch/ai02/mock-control.json',JSON.stringify({delayMs:5000}));
 const before=await(await fetch(mock+'/test/metrics')).json();
 const form=page.getByRole('button',{name:'Lesa með AI',exact:true}).locator('xpath=ancestor::form');await form.locator('[name=confirmAi]').check();await form.getByRole('button').click();
 await poll(async()=>(await(await fetch(mock+'/test/metrics')).json()).responses>before.responses);
 await db.receipt.update({where:{id:receipt.id},data:{description:'Nýrri handvirk vinna bókara',amount:4321}});
 await poll(async()=>(await db.receipt.findUnique({where:{id:receipt.id}})).readingDiagnostic?.state==='FAILED');
 const after=await db.receipt.findUniqueOrThrow({where:{id:receipt.id},include:{aiDetectedDocuments:true}});assert.equal(after.description,'Nýrri handvirk vinna bókara');assert.equal(after.amount,4321);assert.equal(after.aiAmount,null);assert.equal(after.aiDetectedDocuments.length,0);
 fs.writeFileSync('.scratch/ai02/mock-control.json','{}');
 // A valid PDF with blank text objects exercises the actual upload boundary.
 const bytes=Buffer.from((await(await fetch(mock+'/storage/v1/object/fylgiskjol/'+source.storagePath)).arrayBuffer()));
 const blank=Buffer.from(bytes.toString('latin1').replace(/\([^)]*\) Tj/g,m=>'('+ ' '.repeat(m.length-5)+') Tj'),'latin1');assert.equal(blank.length,bytes.length);
 const storagePath=info.companyId+'/ai02/blank-'+randomUUID()+'.pdf';await fetch(mock+'/storage/v1/object/fylgiskjol/'+storagePath,{method:'POST',body:blank});
 const noText=await db.receipt.create({data:{companyId:info.companyId,description:'PDF án texta',amount:0,fileName:'AI02-án-texta.pdf',storagePath,fileHash:createHash('sha256').update(blank).digest('hex')}});
 await mode('OFF');const baseline=await(await fetch(mock+'/test/metrics')).json();await page.goto(origin+'/fylgiskjol');const panel=page.getByRole('region',{name:'Lestur ólesinna fylgiskjala'});await panel.getByRole('button',{name:'Lesa AI02-án-texta.pdf',exact:true}).click();await poll(async()=>(await db.receipt.findUnique({where:{id:noText.id}})).readingDiagnostic?.state==='AI_OFF');assert.deepEqual(await(await fetch(mock+'/test/metrics')).json(),baseline);
 assert.equal((await db.receipt.findUnique({where:{id:noText.id}})).readingDiagnostic.reason,'NO_TEXT_LAYER');
 await mode('ASK');await page.goto(origin+'/fylgiskjol/'+noText.id);const blankForm=page.getByRole('button',{name:'Lesa með AI',exact:true}).locator('xpath=ancestor::form');await blankForm.locator('[name=confirmAi]').check();await blankForm.getByRole('button').click();await poll(async()=>Boolean((await db.receipt.findUnique({where:{id:noText.id}})).lastAnalyzedAt));
 const metrics=await(await fetch(mock+'/test/metrics')).json();assert.equal(metrics.uploads-baseline.uploads,1);assert.equal(metrics.responses-baseline.responses,1);
 const checks=['delayed actual AI action cannot overwrite newer bookkeeper work','PDF without text: OFF invokes neither upload nor response','ASK on blank PDF: explicit consent permits one local mock upload and one mock response'];
 fs.writeFileSync('.scratch/ai02/concurrency-result.json',JSON.stringify({status:'PASS',checks,receiptId:receipt.id,noTextId:noText.id},null,2));console.log(JSON.stringify({status:'PASS',checks}));
}
main().catch(e=>{console.error(e.stack);process.exitCode=1}).finally(async()=>{fs.writeFileSync('.scratch/ai02/mock-control.json','{}');await mode('OFF');await browser?.close();await db.$disconnect()});
