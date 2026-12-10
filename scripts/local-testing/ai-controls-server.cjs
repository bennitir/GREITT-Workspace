/* eslint-disable @typescript-eslint/no-require-imports */
// Real GLÖGGT routes, isolated DB, localhost-only Storage and AI simulators.
// No customer source files are read. No external AI key or endpoint is used.
const assert=require('node:assert/strict');
const http=require('node:http');
const fs=require('node:fs');
const path=require('node:path');
const dbUrl=new URL(process.env.DATABASE_URL||'invalid:');
assert.equal(dbUrl.hostname,'127.0.0.1');assert.equal(dbUrl.port,'55434');assert.equal(dbUrl.pathname,'/gloggt_table_receipts_20261205');
const root=process.cwd(), dir=path.join(root,'.scratch/ai02/objects');fs.mkdirSync(dir,{recursive:true});
process.env.NEXT_PUBLIC_SUPABASE_URL='http://127.0.0.1:54326';
process.env.SUPABASE_SERVICE_ROLE_KEY='local-only';
process.env.OPENAI_API_KEY='local-simulator-not-a-real-key';
process.env.OPENAI_BASE_URL='http://127.0.0.1:54326/v1';
process.env.NEXT_TELEMETRY_DISABLED='1';
let uploads=0,responses=0,fail=false;
const mock=http.createServer(async(req,res)=>{
 const url=new URL(req.url,'http://127.0.0.1:54326');const pathname=decodeURIComponent(url.pathname);
 res.setHeader('content-type','application/json');
 if(pathname==='/test/metrics'){res.end(JSON.stringify({uploads,responses}));return;}
 if(pathname==='/test/failure'){fail=url.searchParams.get('on')==='1';res.end('{}');return;}
 if(pathname==='/v1/files'){uploads++;res.end(JSON.stringify({id:'file-local-simulator',object:'file'}));return;}
 if(pathname==='/v1/responses'){
  responses++;for await(const chunk of req)void chunk;
  const controlPath=path.join(root,'.scratch/ai02/mock-control.json');
  const control=fs.existsSync(controlPath)?JSON.parse(fs.readFileSync(controlPath,'utf8')):{};
  if(control.delayMs) await new Promise(resolve=>setTimeout(resolve,Math.min(15000,control.delayMs)));
  if(fail){res.statusCode=503;res.end(JSON.stringify({error:{message:'Local simulated failure'}}));return;}
  const document={merchantName:'Gerviseljandi AI-02',merchantKennitala:null,date:'2026-12-10',receiptNumber:'AI02-MOCK-'+responses,totalAmount:1000,summary:'Hermd AI-túlkun fyrir einangrað próf.',documentType:'ACCOUNTING_DOCUMENT',documentRole:'BOOKABLE',classificationConfidence:0.94,environmentReviewRequired:false,environmentReviewReason:null,purchaseLines:[],bookingEntries:[]};
  const result={documentCount:1,documents:[document],merchantName:document.merchantName,date:document.date,receiptNumber:document.receiptNumber,totalAmount:1000,confidence:0.94,summary:document.summary,suggestedDebitAccount:null,suggestedCreditAccount:null,suggestedBookingText:null,bookingEntries:[]};
  res.end(JSON.stringify({id:'resp-local-'+responses,object:'response',status:'completed',model:'local-simulator',output:[{type:'message',role:'assistant',content:[{type:'output_text',text:JSON.stringify(result),annotations:[]}]}],usage:{input_tokens:0,output_tokens:0,total_tokens:0}}));return;
 }
 if(pathname.startsWith('/storage/v1/object/')){
  const key=pathname.replace(/^\/storage\/v1\/object\/(?:sign\/)?/,'');const file=path.join(dir,Buffer.from(key).toString('hex'));
  if(pathname.includes('/object/sign/')&&req.method==='POST'){res.end(JSON.stringify({signedURL:'/object/sign/'+key+'?token=local'}));return;}
  if(req.method==='POST'){const chunks=[];for await(const chunk of req)chunks.push(chunk);fs.writeFileSync(file,Buffer.concat(chunks));res.end(JSON.stringify({Key:key}));return;}
  if(req.method==='GET'&&fs.existsSync(file)){res.setHeader('content-type',key.endsWith('.png')?'image/png':'application/pdf');res.end(fs.readFileSync(file));return;}
 }
 res.statusCode=404;res.end('{}');
});
mock.listen(54326,'127.0.0.1',async()=>{
 const next=require('next');
 const conf=require('../../next.config.ts').default;
 const app=next({dev:true,webpack:true,dir:root,hostname:'127.0.0.1',port:3126,conf});
 await app.prepare();
 http.createServer(app.getRequestHandler()).listen(3126,'127.0.0.1',()=>console.log('AI-02 owner UI: http://127.0.0.1:3126 — only synthetic local AI/storage.'));
});
