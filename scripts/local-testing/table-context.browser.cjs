// Focused post-owner-test regression against the already running local app.
// Never starts a server, changes schema, or connects to a remote database.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {randomUUID}=require('node:crypto');
const {PrismaPg}=require('@prisma/adapter-pg');
const {PrismaClient}=require('../../app/generated/prisma/client.ts');
const {ruleScope,ruleKey}=require('../../lib/receipts/confirmed-rules.ts');
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'C:/Users/benni/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const url=new URL(process.env.DATABASE_URL||'invalid:');
assert.equal(url.hostname,'127.0.0.1');assert.equal(url.port,'55434');assert.equal(url.pathname,'/gloggt_table_receipts_20261205');
const db=new PrismaClient({adapter:new PrismaPg({connectionString:process.env.DATABASE_URL})});
const origin='http://127.0.0.1:3126';let browser;
async function poll(fn){for(let i=0;i<90;i++){if(await fn())return;await new Promise(r=>setTimeout(r,500));}throw Error('Timed out waiting for draft');}
async function main(){
 const posted=await db.aiDetectedDocument.findMany({where:{approvedAt:{not:null}},include:{bookingEntries:true},orderBy:{id:'asc'}});
 browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
 const ctx=await browser.newContext({viewport:{width:1440,height:1100}});const page=await ctx.newPage();page.setDefaultTimeout(60000);page.setDefaultNavigationTimeout(120000);
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 const access=JSON.parse(fs.readFileSync('.scratch/table-receipts/owner-access.json','utf8'));
 await page.goto(origin+'/innskraning');await page.locator('input[type=email]').fill(access.email);await page.locator('input[type=password]').fill(access.password);await page.locator('button[type=submit]').click();
 await page.waitForURL(u=>!u.pathname.includes('innskraning'));
 await page.goto(origin+'/fylgiskjol/2');const panel=page.getByRole('region',{name:'Töfluyfirferð'});
 await panel.getByRole('columnheader',{name:'Tímabil',exact:true}).waitFor();
 const sourceRow=panel.getByRole('row').filter({hasText:'Lína 5'});
 assert.match(await sourceRow.innerText(),/Skatturinn/);assert.match(await sourceRow.innerText(),/30\.531/);assert.match(await sourceRow.innerText(),/28\.09\.2026/);
 await sourceRow.getByRole('link',{name:'Yfirfara',exact:true}).click();
 await page.getByText('Lesið töflufrumskjal',{exact:true}).waitFor();
 const form=page.getByRole('region',{name:'Töfluyfirferð'});
 const merchant=form.locator('[name=merchant]');if(await merchant.count())assert.equal(await merchant.inputValue(),'Skatturinn');
 await form.getByText('Frumgildi og rekjanleiki',{exact:true}).click();assert.match(await form.innerText(),/4393/);
 await page.screenshot({path:'.scratch/table-receipts/context-owner.png',fullPage:true});
 // Isolated fixtures exercise real server actions; the owner's rows are read-only.
 const marker=randomUUID();const company=await db.company.create({data:{name:'Context regression',kennitala:marker,address:'Local',phone:'0',email:marker+'@example.invalid',contact:'Test',receiptEntryMode:'AI',vatRegistered:false}});
 const user=await db.user.create({data:{name:'Regression',email:'context-'+marker+'@example.invalid',role:'CLIENT'}});
 await db.userCompany.create({data:{userId:user.id,companyId:company.id,accessRole:'BOOKKEEPER',canPrepareBookkeeping:true,canReviewBookkeeping:true}});
 await db.companyModule.create({data:{companyId:company.id,moduleId:'bokhald',enabled:true}});
 await db.account.createMany({data:[{number:'4000',name:'Cost',type:'EXPENSE',entryRole:'EXPENSE'},{number:'2000',name:'Payable',type:'SHORT_TERM_LIABILITY',entryRole:'GENERAL'}].map(a=>({...a,companyId:company.id}))});
 const token=randomUUID();await db.session.create({data:{token,userId:user.id,expiresAt:new Date(Date.now()+3600000)}});
 await ctx.clearCookies();await ctx.addCookies([{name:'sessionToken',value:token,url:origin},{name:'activeCompanyId',value:String(company.id),url:origin},{name:'activeUserId',value:String(user.id),url:origin}]);
 const scope=ruleScope('Birgir prófs',[{description:'Þjónusta',lineTotal:1234}]);
 await db.accountingPattern.create({data:{companyId:company.id,patternType:'CONFIRMED_DECISION_V1',decisionRole:'COST_ACCOUNT',matchKey:scope+'|'+ruleKey('Þjónusta'),valueData:{account:'4000'},evidence:{create:{action:'CONFIRMED',userId:user.id}}}});
 await page.goto(origin+'/fylgiskjol/nytt');await page.locator('input[type=file]').setInputFiles({name:'context.csv',mimeType:'text/csv',buffer:Buffer.from('Dagsetning;Viðskiptaaðili;Lýsing;Upphæð;Tegund;Tímabil\n2026-12-01;Birgir prófs;Þjónusta;1234;Kostnaður;202612\n2026-12-02;Birgir prófs;Þjónusta;100;Greiðsla;202612')});
 await page.locator('form').filter({has:page.locator('input[type=file]')}).locator('button[type=submit]').click();await page.waitForURL(/\/fylgiskjol\/\d+$/);
 const receiptId=Number(new URL(page.url()).pathname.split('/').pop());await page.getByRole('button',{name:'Staðfesta dálka og hefja yfirferð'}).click();
 await poll(async()=>await db.aiDetectedDocument.count({where:{receiptId}})===2);await page.reload();
 const docs=await db.aiDetectedDocument.findMany({where:{receiptId},orderBy:{id:'asc'}});const sourceBefore=JSON.stringify((await db.receipt.findUnique({where:{id:receiptId}})).deterministicData);
 await page.goto(`${origin}/fylgiskjol/${receiptId}?document=${docs[0].id}`);
 await page.getByText('Tillaga úr staðfestum bókunarreglum',{exact:true}).waitFor();
 assert.equal(await page.locator('[name=debit]').inputValue(),'4000');assert.equal(await page.locator('[name=merchant]').inputValue(),'Birgir prófs');
 await page.locator('[name=credit]').selectOption('2000');await page.getByRole('button',{name:'Vista óbókuð drög'}).click();
 await poll(async()=>await db.aiDetectedDocumentEntry.count({where:{documentId:docs[0].id}})===2);
 const draft=await db.aiDetectedDocument.findUnique({where:{id:docs[0].id},include:{bookingEntries:true}});
 assert.equal(draft.approvedAt,null);assert.equal(draft.reviewedAt,null);assert.equal(draft.extractionMetadata.tableRuleSuggestion.used.length,1);assert.equal(draft.bookingEntries.reduce((s,e)=>s+e.debit,0),1234);
 assert.equal(JSON.stringify((await db.receipt.findUnique({where:{id:receiptId}})).deterministicData),sourceBefore);
 await page.goto(`${origin}/fylgiskjol/${receiptId}?document=${docs[1].id}`);
 assert.equal(await page.getByText('Tillaga úr staðfestum bókunarreglum',{exact:true}).count(),0,'payment does not inherit expense rule');
 assert.equal(await db.receiptEntry.count({where:{receiptId}}),0);assert.equal(await db.aiUsage.count({where:{companyId:company.id}}),0);
 assert.deepEqual(await db.aiDetectedDocument.findMany({where:{id:{in:posted.map(d=>d.id)}},include:{bookingEntries:true},orderBy:{id:'asc'}}),posted);
 assert.deepEqual(errors,[]);
 const result={status:'PASS',companyId:company.id,receiptId,checks:['existing owner login','existing XLSX row context','compact movement table','Icelandic dates and amounts','original cell lineage','correct table status','confirmed rule prefill and draft','payment excludes cost rule','no family module required','raw source unchanged','posted documents unchanged','no automatic posting or AI','no hydration errors']};
 fs.writeFileSync('.scratch/table-receipts/context-result.json',JSON.stringify(result,null,2));console.log(JSON.stringify(result));
}
main().catch(e=>{console.error(e);process.exitCode=1;}).finally(async()=>{await browser?.close();await db.$disconnect();});
