/* eslint-disable @typescript-eslint/no-require-imports */
// OCR-01: real Next routes + existing reader + isolated PostgreSQL + local fake storage.
// No remote storage, real customer records, OpenAI calls or schema changes.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {randomUUID,createHash}=require('node:crypto');
const {PrismaPg}=require('@prisma/adapter-pg');
const {PrismaClient}=require('../../app/generated/prisma/client.ts');
const {buildReceiptSourceSnapshot,RECEIPT_PROCESSING_VERSION,tryParseDeterministicLabeledPurchaseInvoice}=require('../../lib/receipts/ingestion.ts');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'C:/Users/benni/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const connection=new URL(process.env.DATABASE_URL||'invalid:');
assert.equal(connection.hostname,'127.0.0.1');assert.equal(connection.port,'55434');assert.equal(connection.pathname,'/gloggt_table_receipts_20261205');
const db=new PrismaClient({adapter:new PrismaPg({connectionString:process.env.DATABASE_URL})});
const origin='http://127.0.0.1:3126',storage='http://127.0.0.1:54325',out='.scratch/ocr01';let browser;
fs.mkdirSync(out,{recursive:true});
async function poll(fn){for(let i=0;i<120;i++){if(await fn())return;await new Promise(r=>setTimeout(r,250));}throw Error('Timed out waiting for persisted result');}
function pdf(text){
 const stream='BT /F1 11 Tf 50 780 Td '+text.split('\n').map(line=>'('+line.replace(/([\\()])/g,'\\$1')+') Tj 0 -16 Td').join('\n')+' ET';
 const bodies=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>','<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',`<< /Length ${Buffer.byteLength(stream,'latin1')} >>\nstream\n${stream}\nendstream`];
 let s='%PDF-1.4\n';const offsets=[0];bodies.forEach((body,i)=>{offsets.push(Buffer.byteLength(s,'latin1'));s+=`${i+1} 0 obj\n${body}\nendobj\n`;});
 const xref=Buffer.byteLength(s,'latin1');s+='xref\n0 6\n0000000000 65535 f \n'+offsets.slice(1).map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')+`trailer << /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;return Buffer.from(s,'latin1');
}
async function main(){
 const marker=randomUUID();const checks=[];
 const posted=await db.aiDetectedDocument.findMany({where:{approvedAt:{not:null}},include:{bookingEntries:true},orderBy:{id:'asc'}});
 const company=await db.company.create({data:{name:'OCR-01 próffyrirtæki',kennitala:'101010'+String(Date.now()).slice(-4),address:'Local',phone:'0',email:marker+'@example.invalid',contact:'Próf',vatRegistered:false,receiptEntryMode:'AI'}});
 const user=await db.user.create({data:{name:'OCR-01 próf',email:'ocr-'+marker+'@example.invalid',role:'CLIENT'}});
 await db.userCompany.create({data:{companyId:company.id,userId:user.id,accessRole:'BOOKKEEPER',canPrepareBookkeeping:true}});
 await db.companyModule.create({data:{companyId:company.id,moduleId:'bokhald',enabled:true}});
 await db.account.createMany({data:[{number:'4400',name:'Þjónusta',type:'EXPENSE',entryRole:'EXPENSE'},{number:'2000',name:'Skuld',type:'SHORT_TERM_LIABILITY',entryRole:'GENERAL'}].map(a=>({...a,companyId:company.id}))});
 const token=randomUUID();await db.session.create({data:{token,userId:user.id,expiresAt:new Date(Date.now()+3600000)}});
 async function seed(name,invoice,fail=false,overrides={}){
  const text=`NOVA\nNova hf | Lágmúla 9 | 108 Reykjavík\nKennitala 531205-0810 | Vsk. númer 94181\n${company.name}\nKENNITALA ${company.kennitala}\nREIKNINGUR NR. OCR01-${invoice}\nTÍMABIL NOTKUNAR JÚLÍ 2026\nDAGS. 31.7.2026\nGJALDDAGI 26.8.2026\nEINDAGI 2.9.2026\nGREIÐSLUMÁTI Heimabanki\nÞjónusta Fjöldi Samtals\nFarsími 1 6.590 kr.\nStofnun kröfu í heimabanka 1 189 kr.\nSamtals 6.779 kr.\nSamantekt á VSK\nSkattstofn VSK% VSK Samtals m/VSK\n5.467 kr. 24 % 1.312 kr. 6.779 kr.\nOCR-01 EINANGRAÐ PRÓF ${name}`;
  const buffer=pdf(text),snapshot=await buildReceiptSourceSnapshot({fileName:name,buffer});
  assert.ok(tryParseDeterministicLabeledPurchaseInvoice({sourceText:snapshot.sourceText,companyName:company.name,companyKennitala:company.kennitala}),'fixture must use data-first parsing, without AI');
  const storagePath=`${company.id}/ocr01/${marker}/${name}`;
  if(!fail){const response=await fetch(storage+'/storage/v1/object/fylgiskjol/'+encodeURI(storagePath),{method:'POST',headers:{'content-type':'application/pdf'},body:buffer});assert.equal(response.ok,true);}
  return db.receipt.create({data:{companyId:company.id,description:'Ólesið fylgiskjal',amount:0,fileName:`1796800000000-${name}`,storagePath,fileHash:createHash('sha256').update(buffer).digest('hex'),...snapshot,processingVersion:RECEIPT_PROCESSING_VERSION,...overrides}});
 }
 const single=await seed('eitt-ólesið.pdf','A');
 const selectedA=await seed('valið-A.pdf','B');
 const selectedB=await seed('valið-B.pdf','C');
 const failed=await seed('bilað-frumskjal.pdf','D',true);
 const allLast=await seed('síðasta-skjal.pdf','E');
 const already=await seed('þegar-lesið.pdf','F');
 const foreignCompany=await db.company.create({data:{name:'Annað próffyrirtæki',kennitala:marker,address:'Local',phone:'0',email:'other-'+marker+'@example.invalid',contact:'Próf'}});
 const foreign=await seed('annað-fyrirtæki.pdf','G',false,{companyId:foreignCompany.id});
 browser=await chromium.launch({channel:'msedge',headless:true});const ctx=await browser.newContext({viewport:{width:1440,height:1000}});
 await ctx.addCookies([{name:'sessionToken',value:token,url:origin},{name:'activeCompanyId',value:String(company.id),url:origin},{name:'activeUserId',value:String(user.id),url:origin}]);
 const page=await ctx.newPage();page.setDefaultTimeout(60000);const errors=[];page.on('pageerror',e=>errors.push(e.message));
 let readActionId;
 page.on('request',request=>{if(request.headers()['next-action'] && /^\[\d+,\d+\]$/.test(request.postData()||''))readActionId=request.headers()['next-action'];});
 await page.goto(origin+'/fylgiskjol');
 const panel=page.getByRole('region',{name:'Lestur ólesinna fylgiskjala'});
 // A previously read fixture must have a real persisted result, not just a timestamp.
 await panel.getByRole('button',{name:'Lesa þegar-lesið.pdf',exact:true}).click();
 await poll(async()=>Boolean((await db.receipt.findUnique({where:{id:already.id}})).lastAnalyzedAt));
 await poll(async()=>await panel.getByRole('button',{name:'Lesa öll ólesin',exact:true}).isEnabled());
 already.lastAnalyzedAt=(await db.receipt.findUnique({where:{id:already.id}})).lastAnalyzedAt;
 const alreadyDocument=await db.aiDetectedDocument.findFirstOrThrow({where:{receiptId:already.id}});
 assert.equal(alreadyDocument.merchantName,'Nova hf');assert.equal(alreadyDocument.totalAmount,6779);
 await page.reload();
 const alreadyRow=page.locator(`a[href="/fylgiskjol/${already.id}?document=${alreadyDocument.id}"]`);
 assert.match(await alreadyRow.innerText(),/Nova hf/);assert.match(await alreadyRow.innerText(),/6\.779/);
 assert.equal(await page.locator(`a[href="/fylgiskjol/${single.id}"]`).count(),1,'unread source appears only in the reading list');
 assert.equal(await panel.locator('input[type=checkbox]').count(),5);
 assert.equal(await panel.getByRole('link',{name:'þegar-lesið.pdf',exact:true}).count(),0);
 assert.equal(await panel.getByRole('link',{name:'annað-fyrirtæki.pdf',exact:true}).count(),0);
 assert.match(await panel.innerText(),/eitt-ólesið.pdf/);assert.doesNotMatch(await panel.innerText(),/1796800000000/);
 const urlBefore=page.url();
 await panel.getByRole('button',{name:'Lesa eitt-ólesið.pdf',exact:true}).click();
 await poll(async()=>Boolean((await db.receipt.findUnique({where:{id:single.id}})).lastAnalyzedAt));
 await panel.getByText('Niðurstaða þessarar lotu',{exact:true}).waitFor();
 await poll(async()=>await panel.getByRole('button',{name:'Lesa öll ólesin',exact:true}).isEnabled());
 assert.equal(page.url(),urlBefore);checks.push('single read without opening; original filename; read and foreign sources excluded');
 // An existing lease prevents another tab or batch from starting the same engine.
 await db.receipt.update({where:{id:selectedA.id},data:{analysisLeaseUntil:new Date(Date.now()+60000)}});
 await panel.getByRole('button',{name:'Lesa valið-A.pdf',exact:true}).click();
 await panel.getByText('Lestur þegar í gangi. Enginn annar lestur ræstur.',{exact:false}).waitFor();
 assert.equal((await db.receipt.findUnique({where:{id:selectedA.id}})).lastAnalyzedAt,null);
 await db.receipt.update({where:{id:selectedA.id},data:{analysisLeaseUntil:null}});
 await panel.getByRole('checkbox',{name:'Velja valið-A.pdf',exact:true}).check();
 await panel.getByRole('checkbox',{name:'Velja valið-B.pdf',exact:true}).check();
 await panel.getByRole('button',{name:'Lesa valin skjöl (2)',exact:true}).click();
 await poll(async()=>await db.receipt.count({where:{id:{in:[selectedA.id,selectedB.id]},lastAnalyzedAt:{not:null}}})===2);
 await poll(async()=>await panel.getByRole('button',{name:'Lesa öll ólesin',exact:true}).isEnabled());
 assert.match(await panel.locator('[role=status]').innerText(),/Lestri lokið: 2 af 2/);
 checks.push('existing lease blocks duplicate read; selected batch completes with progress');
 // A missing source fails before AI; the following source must still be read.
 await panel.getByRole('button',{name:'Lesa öll ólesin',exact:true}).click();
 await poll(async()=>Boolean((await db.receipt.findUnique({where:{id:allLast.id}})).lastAnalyzedAt));
 await poll(async()=>await panel.getByRole('button',{name:'Lesa öll ólesin',exact:true}).isEnabled());
 assert.equal((await db.receipt.findUnique({where:{id:failed.id}})).status,'NEEDS_ATTENTION');
 assert.match(await panel.locator('[role=status]').innerText(),/Afgreitt í þessari lotu: 2 af 2/);
 assert.match(await panel.innerText(),/Ekki tókst að ljúka lestri/);
 assert.equal(await panel.locator('input[type=checkbox]').count(),1,'read items disappear immediately without a manual reload');
 await page.screenshot({path:out+'/batch-results.png',fullPage:true});
 checks.push('read-all continues after missing-source failure; per-file outcomes and refreshed worklist');
 assert.equal((await db.receipt.findUnique({where:{id:already.id}})).lastAnalyzedAt.getTime(),already.lastAnalyzedAt.getTime());
 assert.equal((await db.receipt.findUnique({where:{id:foreign.id}})).lastAnalyzedAt,null);
 const docs=await db.aiDetectedDocument.findMany({where:{receipt:{companyId:company.id}}});
 assert.equal(docs.length,5);assert.ok(docs.every(d=>!d.reviewedAt&&!d.approvedAt&&d.voucherNumber===null));
 assert.equal(await db.aiUsage.count({where:{companyId:company.id}}),0);
 assert.equal(await db.receiptEntry.count({where:{receipt:{companyId:company.id}}}),0);
 assert.deepEqual(await db.aiDetectedDocument.findMany({where:{id:{in:posted.map(d=>d.id)}},include:{bookingEntries:true},orderBy:{id:'asc'}}),posted);
 // Verify duplicate evidence and the actual HTTP authorization boundary, not just hidden buttons.
 const duplicate=await seed('tvítekið-próf.pdf','A');
 await page.reload();
 await panel.getByRole('button',{name:'Lesa tvítekið-próf.pdf',exact:true}).click();
 await poll(async()=>Boolean((await db.receipt.findUnique({where:{id:duplicate.id}})).lastAnalyzedAt));
 const duplicateDocs=await db.aiDetectedDocument.findMany({where:{receiptId:duplicate.id}});
 assert.ok(duplicateDocs.some(d=>d.duplicateMarkedAt),'existing reader must flag duplicate evidence');
 assert.ok(duplicateDocs.every(d=>!d.approvedAt&&!d.reviewedAt));
 assert.ok(readActionId,'capture real action ID from this build');
 const headers={'Next-Action':readActionId,'Content-Type':'text/plain;charset=UTF-8',Origin:origin,Accept:'text/x-component'};
 const previousRead=(await db.receipt.findUnique({where:{id:single.id}})).lastAnalyzedAt;
 const stale=await ctx.request.post(origin+'/fylgiskjol',{headers,data:JSON.stringify([single.id,company.id])});
 assert.match(await stale.text(),/SKIPPED/);
 assert.equal((await db.receipt.findUnique({where:{id:single.id}})).lastAnalyzedAt.getTime(),previousRead.getTime());
 const foreignResponse=await ctx.request.post(origin+'/fylgiskjol',{headers,data:JSON.stringify([foreign.id,company.id])});
 assert.equal(foreignResponse.status(),500);
 assert.equal((await db.receipt.findUnique({where:{id:foreign.id}})).lastAnalyzedAt,null);
 checks.push('real duplicate flagged; stale read skipped; forged foreign ID rejected by server');
 // UI and the action both reject read-only users.
 await db.userCompany.update({where:{userId_companyId:{userId:user.id,companyId:company.id}},data:{accessRole:'VIEWER',canPrepareBookkeeping:false}});
 await page.reload();assert.equal(await page.getByRole('button',{name:'Lesa öll ólesin',exact:true}).count(),0);
 const denied=await ctx.request.post(origin+'/fylgiskjol',{headers,data:JSON.stringify([failed.id,company.id])});
 assert.equal(denied.status(),500);
 assert.equal((await db.receipt.findUnique({where:{id:failed.id}})).lastAnalyzedAt,null);
 assert.deepEqual(errors,[]);
 checks.push('no re-read, approval, booking, AI calls or foreign changes; viewer controls hidden');
 const result={status:'PASS',companyId:company.id,receiptIds:[single.id,selectedA.id,selectedB.id,failed.id,allLast.id],checks};fs.writeFileSync(out+'/result.json',JSON.stringify(result,null,2));console.log(JSON.stringify(result));
}
main().catch(async e=>{console.error(e.stack);const p=browser?.contexts()[0]?.pages()[0];if(p){console.error((await p.locator('body').innerText()).slice(-3000));await p.screenshot({path:out+'/failure.png',fullPage:true}).catch(()=>{});}process.exitCode=1}).finally(async()=>{await browser?.close();await db.$disconnect()});
