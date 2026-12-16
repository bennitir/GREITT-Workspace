import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { personalHints } from "./personal-hints";
import { readFieldEvidence } from "./field-evidence";
import { confirmedObservation, verifiedRules, releases, publicProposal } from "./knowledge";
import { planConfirmation } from "./confirmation";
import { practiceA, practiceB, unseenInvoice } from "../fixtures/les04";
import { labelledDiscountInvoice } from "../fixtures/les02";
import { syntheticOlisPdf } from "../fixtures/olis01-pdf";
import { extractPdfPositions } from "../../core/pdf-text";

test("a private correction produces only an enumerated proposal, never a shared value",()=>{
 const observation=confirmedObservation("number","TRAIN-01",practiceA);
 assert.deepEqual(publicProposal(observation),{code:"EN_NO",field:"number",relation:"INLINE"});
 assert.equal(publicProposal(confirmedObservation("number","A-42","Leyndarmál A-42")),null);
 assert.equal(publicProposal(confirmedObservation("date","2026-03-13","Eindagi 13.3.2026")),null);
 assert.equal(publicProposal(confirmedObservation("number","A-42","Invoice No. A-42\nInvoice No. A-42")),null);
});
test("a single example, wrong meaning, pending or revoked revision cannot activate",()=>{
 const first=releases[0];
 assert.equal(verifiedRules([{...first,proof:["A"]}]).length,0);
 assert.equal(verifiedRules([{...first,proof:["A","A"]}]).length,0);
 assert.equal(verifiedRules([{...first,field:"date"}]).length,0);
 assert.equal(verifiedRules([{...first,state:"PENDING"}]).length,0);
 assert.equal(verifiedRules([first,{...first,revision:2,state:"REVOKED"}]).length,0);
 assert.equal(verifiedRules([first,first]).length,0);
 assert.equal(verifiedRules([{...first,extra:"private"} as typeof first]).length,0);
});
test("verified mappings change later readings across suppliers and preserve provenance",async()=>{
 const before=readFieldEvidence(unseenInvoice,[],false);
 assert.equal(before.fields.number.value,null);
 assert.equal(before.fields.date.value,null);
 const pages=await extractPdfPositions(syntheticOlisPdf([unseenInvoice]));
 const after=readFieldEvidence(unseenInvoice,pages);
 assert.equal(after.fields.number.value,"C-0009");
 assert.equal(after.fields.date.value,"2026-03-13");
 assert.equal(after.fields.dueDate.value,"2026-04-01");
 assert.equal(after.fields.number.candidates[0].rule,"EN_NO@1");
 assert.equal(readFieldEvidence(practiceB).fields.number.value,"B-008");
 assert.equal(readFieldEvidence("Nr. reiknings: R-11").fields.number.value,"R-11");
});
test("conflicting printed values and negative controls remain unresolved",()=>{
 assert.equal(readFieldEvidence(unseenInvoice+"\nReikningsnúmer D-88").fields.number.status,"AMBIGUOUS");
 const r=readFieldEvidence("Reference X-444\nInvoice Date 31.02.2025\nProforma Invoice No. X-99\nDue Date 31.01.2026");
 assert.equal(r.fields.number.value,null);
 assert.equal(r.fields.date.value,null);
});
test("a fresh process loads the verified pack without AI, database or warm state",()=>{
 const result=spawnSync(process.execPath,["--import","tsx","-e",
   "const {readFieldEvidence}=require('./lib/receipts/reading/field-evidence.ts'); console.log(readFieldEvidence('Invoice No. NEW-73').fields.number.value)"],
   {encoding:"utf8",windowsHide:true});
 assert.equal(result.status,0,result.stderr);
 assert.equal(result.stdout.trim(),"NEW-73");
});
test("confirmation fills only blank values and never borrows booking date",()=>{
 const evidence=readFieldEvidence(labelledDiscountInvoice);
 const plan=planConfirmation(evidence,labelledDiscountInvoice,{receiptNumber:null,date:null},"number","TEST-0997");
 assert.deepEqual(plan.data,{receiptNumber:"TEST-0997"});
 assert.equal(plan.kind,"ACCEPTED");
 assert.throws(()=>planConfirmation(evidence,labelledDiscountInvoice,{receiptNumber:"MANUAL",date:null},"number","TEST-0997"));
 assert.throws(()=>planConfirmation(evidence,labelledDiscountInvoice,{receiptNumber:null,date:null},"date",""));
 assert.throws(()=>planConfirmation(evidence,labelledDiscountInvoice,{receiptNumber:null,date:new Date()},"date","2026-01-01"));
});
test("a missing invoice number can be corrected without activating a rule",()=>{
 const source="Reference X-444";
 const plan=planConfirmation(readFieldEvidence(source),source,{receiptNumber:null,date:null},"number","X-444");
 assert.equal(plan.kind,"CORRECTED");
 assert.equal(plan.observation?.line,1);
 assert.equal(readFieldEvidence(source).fields.number.value,null);
});

const userScope={companyId:1,userId:2,receiptId:99,sourceHash:"later"};
const example=(id:number,sourceHash:string,field:"number"|"date"="number")=>({
 id,companyId:1,userId:2,entityId:id,action:"CONFIRM_READING_FIELD",
 metadata:{version:1,scope:"COMPANY_ONLY",kind:"CORRECTED",sourceHash,
 observation:{field,relation:"INLINE",label:"Tilbúinn skjalalykill",line:2}}
});
test("two private corrections help only their author on a new document in the same company",()=>{
 const rows=[example(1,"a"),example(2,"b")];
 const source="Seljandi: Annar\nTilbúinn skjalalykill B-77";
 const hints=personalHints(userScope,rows,source,readFieldEvidence(source));
 assert.equal(hints[0].value,"B-77");
 assert.equal(hints[0].line,2);
 assert.deepEqual(personalHints({...userScope,userId:3},rows,source,readFieldEvidence(source)),[]);
 assert.deepEqual(personalHints({...userScope,companyId:3},rows,source,readFieldEvidence(source)),[]);
 assert.equal(readFieldEvidence(source).fields.number.value,null);
});
test("personal evidence rejects repetitions, contradictions, existing values and withdrawal",()=>{
 const s="Tilbúinn skjalalykill B-77";
 const a=example(1,"a"), b=example(2,"b");
 for(const rows of [[a],[a,example(3,"a")],[a,b,example(4,"d","date")],[a,b,{...b,id:3,action:"WITHDRAW_READING_HINT",metadata:{evidenceIds:[1,2]}}]])
   assert.deepEqual(personalHints(userScope,rows,s,readFieldEvidence(s)),[]);
 assert.deepEqual(personalHints(userScope,[a,b],s,readFieldEvidence("Reikningsnúmer A-44")),[]);
 assert.deepEqual(personalHints(userScope,[a,b],s+"\n"+s,readFieldEvidence(s)),[]);
});
test("serialized corrections survive a process boundary and never supply an old value",()=>{
 const rows=[1,2].map(id=>{
   const text="Seljandi: Próf "+id+"\nTilbúinn skjalalykill ORIG-"+id;
   const plan=planConfirmation(readFieldEvidence(text),text,{receiptNumber:null,date:null},"number","ORIG-"+id);
   const event=example(id,"source-"+id);
   return {...event,metadata:{...event.metadata,observation:plan.observation,kind:plan.kind}};
 });
 const run=spawnSync(process.execPath,["--import","tsx","-e",`
   const {personalHints}=require('./lib/receipts/reading/personal-hints.ts');
   const {readFieldEvidence}=require('./lib/receipts/reading/field-evidence.ts');
   const {scope,events}=JSON.parse(require('node:fs').readFileSync(0,'utf8'));
   const source="Seljandi: Þriðji aðili\\nTilbúinn skjalalykill NEW-92";
   console.log(JSON.stringify(personalHints(scope,events,source,readFieldEvidence(source))));
 `],{encoding:"utf8",input:JSON.stringify({scope:userScope,events:rows}),windowsHide:true});
 assert.equal(run.status,0,run.stderr);
 assert.equal(JSON.parse(run.stdout)[0].value,"NEW-92");
 assert.doesNotMatch(run.stdout,/ORIG-/);
});
test("a verified horizontal label cannot cross a page boundary",()=>{
 const cell=(str:string,x:number)=>({x,y:100,str,width:55,height:10});
 const label=cell("Invoice No.",10), value=cell("H-005",185);
 const paired=readFieldEvidence("",[[value,label]]);
 assert.equal(paired.fields.number.value,"H-005");
 assert.equal(paired.fields.number.candidates[0].rule,"EN_NO@1");
 assert.equal(readFieldEvidence("",[[label],[value]]).fields.number.value,null);
});
