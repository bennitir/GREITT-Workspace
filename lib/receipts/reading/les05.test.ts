import test from "node:test";
import assert from "node:assert/strict";
import {freeLines,freeUnits,credit} from "../fixtures/les05";
import {syntheticOlisPdf} from "../fixtures/olis01-pdf";
import {extractTextPagesFromPdfBuffer} from "../../core/pdf-text";
import {tryParseStructuredReceipt} from "./detailed-reader";
import {readFieldEvidence} from "./field-evidence";

test("PDF with two free choices retains every line, printed amounts and transaction date",async()=>{
 const pages=await extractTextPagesFromPdfBuffer(syntheticOlisPdf([freeLines]));
 const d=tryParseStructuredReceipt({pages})!.result.documents[0];
 assert.equal(d.documentRole,"BOOKABLE");
 assert.equal(d.merchantName,"Gervisala F");
 assert.equal(d.date,"2026-09-28");
 assert.equal(d.receiptNumber,"TEST-F40");
 assert.deepEqual(d.purchaseLines.map(l=>l.lineTotal),[1266,0,0,398]);
 assert.equal(d.purchaseLines[0].description,"Prufuvara með viðbót");
 assert.deepEqual(d.localReadingEvidence.printedTotals,{quantity:4,discountIncludingVat:245,netAmount:1499.1,vatAmount:164.9,totalAmount:1664});
});
test("quantity units and complete discount retain price, discount and zero independently",()=>{
 const d=tryParseStructuredReceipt({pages:[freeUnits]})!.result.documents[0];
 assert.equal(d.documentRole,"BOOKABLE");
 assert.deepEqual(d.purchaseLines.map(l=>l.unit),["stk","stk","stk","kg"]);
 const line=d.purchaseLines[1];
 assert.deepEqual([line.unitPrice,line.evidence.discountIncludingVat,line.lineTotal],[100,100,0]);
 assert.notEqual(tryParseStructuredReceipt({pages:[freeUnits.replace("kg","unknown")]})?.result.documents[0].documentRole,"BOOKABLE");
});
test("credit note preserves signed money, dates and separate parties",()=>{
 const e=readFieldEvidence(credit);
 assert.equal(e.documentKind,"CREDIT");
 assert.deepEqual([e.fields.seller.value,e.fields.buyer.value,e.fields.issuer.value,e.fields.other.value],["Test Shop","Example Client","Test Agent","Test Partner"]);
 assert.deepEqual([e.fields.number.value,e.fields.transactionDate.value,e.fields.date.value,e.fields.dueDate.value],["CN-34","2026-12-15",null,"2027-01-05"]);
 assert.deepEqual([e.amounts.net,e.fields.vat.value,e.fields.total.value],[-100,-24,-124]);
 const bad=readFieldEvidence(credit.replace("-124","124"));
 assert.ok(bad.amounts.warnings.length);
 assert.equal(bad.fields.total.value,124);
 assert.equal(bad.amounts.net,null);
 assert.equal(readFieldEvidence(credit+"\nSeller: Another").fields.seller.status,"AMBIGUOUS");
});
import {simulateProposal,verifyCandidate,localDifferences,sourceType} from "./assistance";
import {releaseEvidence,activeRules} from "./knowledge";
import {spawnSync} from "node:child_process";
import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import ReadingReviewForm from "../../../components/ReadingReviewForm";
import {reviewDefaults,planReview} from "./review-fields";

test("policy simulator proposes a code only, independent evidence checks meaning and no auto-publication occurs",()=>{
 const before=activeRules.filter(r=>r.id!=="RECEIPT_NO@1");
 let calls=0;
 const simulate=(request:unknown)=>{assert.deepEqual(request,{code:"RECEIPT_NO"});calls++;return "number";};
 assert.equal(simulateProposal("Receipt No.","OFF",true,simulate,before),null);
 assert.equal(simulateProposal("Receipt No.","ASK",false,simulate,before),null);
 assert.equal(simulateProposal("private words","AUTO",true,simulate,before),null);
 assert.equal(calls,0);
 const candidate=simulateProposal("Receipt No.","ASK",true,simulate,before)!;
 assert.equal(calls,1);
 assert.equal(verifyCandidate(candidate,["E"]).result,"REJECTED");
 assert.equal(verifyCandidate(candidate,["E","F"]).activation,"NONE");
 assert.equal(verifyCandidate(candidate,releaseEvidence["RECEIPT_NO@1"].proof).result,"PASS");
 const wrong=simulateProposal("Receipt No.","AUTO",false,()=>"date",before)!;
 assert.equal(verifyCandidate(wrong,["E","F"]).result,"REJECTED");
 assert.equal(simulateProposal("Receipt No.","AUTO",false,simulate),null);
 assert.equal(calls,1);
 const run=spawnSync(process.execPath,["--import","tsx","-e",
 "console.log(require('./lib/receipts/reading/field-evidence').readFieldEvidence('Seller: Other\\nReceipt No. S-775').fields.number.value)"],{encoding:"utf8",windowsHide:true});
 assert.equal(run.status,0,run.stderr);
 assert.equal(run.stdout.trim(),"S-775");
 assert.equal(readFieldEvidence("Original Receipt No. OLD-1").fields.number.value,null);
});
test("AI disagreements retain all local fields and never copy transaction date to invoice date",()=>{
 const e=readFieldEvidence(credit);
 const before=JSON.stringify(e);
 assert.deepEqual(localDifferences(e,{merchantName:"Test Shop",receiptNumber:"WRONG",date:"2026-01-01"}),["number","total"]);
 assert.equal(JSON.stringify(e),before);
});
test("empty pages, photographs, mixed text and failed extraction remain distinct",()=>{
 assert.equal(sourceType(".png",[]),"IMAGE");
 assert.equal(sourceType(".pdf",[3,2]),"TEXT_PDF");
 assert.equal(sourceType(".pdf",[0,2]),"MIXED_PDF");
 assert.equal(sourceType(".pdf",[0]),"NO_TEXT_PDF");
 assert.equal(sourceType(".pdf",[]),"UNKNOWN");
});
test("reviewer has one submit, preparation has none, saved date survives localized round trip",()=>{
 const saved={date:new Date("2026-05-03"),receiptNumber:null,merchantName:null,amount:0,aiAmount:null,aiDate:null};
 const e=readFieldEvidence(credit);
 const values=reviewDefaults(e,saved);
 const props={values,locked:{date:values.date},revision:"v1"};
 const html=renderToStaticMarkup(createElement(ReadingReviewForm,{...props,review:async()=>{}}));
 assert.equal(html.match(/<button/g)?.length,1);
 assert.match(html,/Merkja yfirfarið/);
 assert.match(html,/03.05.2026/);
 assert.match(html,/CN-34/);
 assert.doesNotMatch(renderToStaticMarkup(createElement(ReadingReviewForm,{...props,save:async()=>"v2"})),/<button/);
 const plan=planReview(e,saved,{...values,date:"03.05.2026",transactionDate:"15.12.2026"},credit);
 assert.equal(plan.data.date,undefined);
 assert.equal(plan.data.amount,-124);
 assert.deepEqual(plan.corrections,{});
});
test("PDF text runs split inside a labelled name retain the final word without crossing a column",()=>{
 const c=(str:string,x:number,width:number)=>({str,x,width,height:10,y:100});
 const label=c("Seller: Example",10,100);
 assert.equal(readFieldEvidence("",[[label,c("Trading",115,42)]]).fields.seller.value,"Example Trading");
 assert.equal(readFieldEvidence("",[[label,c("Trading",180,42)]]).fields.seller.value,"Example");
 assert.equal(readFieldEvidence("",[[label,c("Buyer: Other",115,80)]]).fields.seller.value,"Example");
});

import ReadingKnowledgeExample from "../../../components/ReadingKnowledgeExample";
import ReceiptReadingDiagnostic from "../../../components/ReceiptReadingDiagnostic";
import {readFileSync} from "node:fs";

test("synthetic example still exercises the reader but is absent from ordinary receipt diagnostics",()=>{
 const demo=renderToStaticMarkup(createElement(ReadingKnowledgeExample));
 assert.match(demo,/C-0009/);
 assert.match(demo,/EN_NO@1/);
 const diagnostic=renderToStaticMarkup(createElement(ReceiptReadingDiagnostic,{
   value:{state:"AI_OFF",fieldEvidence:readFieldEvidence(credit)},sourceText:credit,currentAiMode:"OFF"
 }));
 assert.match(diagnostic,/CN-34/);
 assert.doesNotMatch(diagnostic,/C-0009|REF-81|sameiginleg lestrarþekking/i);
});

test("automatic suggestions require edit and booking access even on an otherwise eligible document",()=>{
 const editor=readFileSync("components/DetectedDocumentEntriesEditor.tsx","utf8");
 const call=editor.indexOf("void applyConfirmedBookingSuggestions(documentId)");
 const start=editor.lastIndexOf("useEffect(() => {",call);
 assert.ok(start>=0 && call>start);
 // Execute the actual pre-request guard with no React, server action or database.
 const permitted=new Function("canEdit","canBook","entries","reviewedAt","approvedAt","voucherNumber",
   "suggestionAttemptedDocumentRef","documentId","manualDraft","localDraft",
   editor.slice(start+"useEffect(() => {".length,call)+"return true;");
 for(const edit of [false,true]) for(const book of [false,true]){
   assert.equal(Boolean(permitted(edit,book,[],null,null,null,{current:null},1)),edit&&book);
 }
 assert.equal(permitted(true,true,[],null,null,null,{current:1},1),undefined);
 assert.equal(permitted(true,true,[{}],null,null,null,{current:null},1),undefined);
 assert.equal(permitted(true,true,[],null,null,null,{current:null},1,true,false),undefined);
 assert.equal(permitted(true,true,[],null,null,null,{current:null},1,false,true),undefined);
});

test("one masked card and a matching printed payment survive a detailed receipt", () => {
 const parse = (s:string) => tryParseStructuredReceipt({pages:[freeLines+"\n"+s]})!.result.documents[0].paymentInfo;
 const line="Greiðslukort VISA **** **** **** 3141 1.664,00";
 const card=parse(line);
 assert.equal(card?.amount,1664);
 assert.equal(card?.lastFour,"3141");
 assert.equal(card?.network,"VISA");
 for(const bad of [line+"\n"+line,line.replace("664","663"),line.replace("VISA","???"),line.replace("3141","123")])
   assert.notEqual(parse(bad)?.verified,true);
});
