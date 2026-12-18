import test from "node:test";
import assert from "node:assert/strict";
import { indexed, plain, payroll, notice, correction } from "../fixtures/les06";
import { syntheticOlisPdf } from "../fixtures/olis01-pdf";
import { extractTextPagesFromPdfBuffer } from "../../core/pdf-text";
import { readFinancial } from "./financial";

const doc = (text:string) => readFinancial([text])!.result.documents[0];
test("separate debt, statement, installment and remaining balance",async()=>{
  const d = readFinancial(await extractTextPagesFromPdfBuffer(syntheticOlisPdf([indexed])))!.result.documents[0];
  assert.equal(d.date,"2026-09-15");
  assert.equal(d.loanInfo?.loanNumber,"880012");
  assert.equal(d.loanInfo?.collectionLetterNumber,"B-403");
  assert.equal(d.merchantName,"Dæmasjóður");
  assert.equal(d.financialEvidence.collector,"Gerviþjónusta");
  assert.equal(d.financialEvidence.sum,11520);
  assert.equal(d.financialEvidence.balance,200000);
  assert.equal(d.paymentInfo,null);
  assert.equal(doc(plain).financialEvidence.sum,10930);
  assert.notEqual(doc(plain).financialEvidence.sequence,d.financialEvidence.sequence);
  assert.deepEqual(doc(indexed),doc(indexed));
});
test("no inferred document date or fabricated obligation",()=>{
  assert.equal(doc(plain.replace("Dagsetning seðils","Annað")).date,null);
  for(const text of [plain.replace("10.930","10.931"),plain.replace("Lánveitandi","Annað"),plain.replace("Lánsnúmer","Annað")])
    assert.equal(doc(text).documentRole,"REVIEW");
});
test("payroll, existing liability and correction are distinct",()=>{
  assert.equal(doc(payroll).financialEvidence.sum,5750);
  assert.equal(doc(notice).documentRole,"SUPPORTING");
  assert.equal(doc(correction).totalAmount,-5750);
  assert.equal(doc(correction).financialEvidence.original,"SK-121");
  assert.equal(readFinancial([indexed,payroll]),null);
  assert.equal(readFinancial(["Kreditreikningur\nHeild 125"]),null);
});

import { financialEntries } from "./financial-entries";
import { sameFinancialOccurrence } from "./financial";
const accounts = ["SHORT_TERM_LIABILITY","EXPENSE","ACCOUNTS_PAYABLE","LONG_TERM_LIABILITY","BANK"].map(
  (type,i)=>({companyId:1,number:String(i),isActive:true,type}));
const previous={companyId:1,id:18,voucherNumber:4,totalAmount:230,bookingEntries:[
  {account:"0",text:"Staðgreiðsla",debit:200,credit:0},
  {account:"1",text:"Tryggingagjald",debit:30,credit:0},
  {account:"2",text:"Krafa",debit:0,credit:230},
]};
test("role-specific history changes amounts, reverses credits and isolates companies",()=>{
  const suggest=(text:string,companyId=1)=>financialEntries(companyId,doc(text),null,accounts,[previous]).entries;
  assert.deepEqual(suggest(payroll).map(e=>[e.account,e.debit,e.credit]),[["0",5000,0],["1",750,0],["2",0,5750]]);
  assert.deepEqual(suggest(correction).map(e=>[e.debit,e.credit]),[[0,5000],[0,750],[5750,0]]);
  assert.deepEqual(suggest(notice),[]);
  assert.deepEqual(suggest(payroll,2),[]);
  assert.deepEqual(financialEntries(1,doc(payroll),null,accounts,[{...previous,companyId:2}]).entries,[]);
});
test("loan binding required, bank credit never inferred",()=>{
  const h={...previous,bookingEntries:[{account:"1",text:"Vextir",debit:230,credit:0},
    {account:"4",text:"Banki",debit:0,credit:230}]};
  assert.deepEqual(financialEntries(1,doc(indexed),null,accounts,[h]).entries,[]);
  assert.deepEqual(financialEntries(1,doc(indexed),"3",accounts,[h]).entries.map(e=>[e.account,e.debit,e.credit]),
    [["3",10000,0],["1",900,0]]);
});
test("different installments and reissued collection letter",()=>{
  const a=doc(indexed).financialEvidence;
  assert.equal(sameFinancialOccurrence(a,doc(plain).financialEvidence),false);
  assert.equal(sameFinancialOccurrence(a,doc(indexed.replace("B-403","A-99")).financialEvidence),true);
  assert.equal(sameFinancialOccurrence(a,{}),null);
  assert.equal(sameFinancialOccurrence(doc(notice).financialEvidence,doc(payroll).financialEvidence),false);
  assert.equal(sameFinancialOccurrence(doc(notice).financialEvidence,{},true),false);
  assert.equal(sameFinancialOccurrence(doc(notice).financialEvidence,{}),null);
});
test("assessment schedule requires actual dates and full reconciliation",()=>{
  const plan=payroll.replace("Ný skattkrafa","Álagning").replace("Gjalddagi: 15.10.2026","Gjalddagi 1: 15.10.2026 3.000\nGjalddagi 2: 15.11.2026 2.750");
  assert.equal(doc(plan).paymentSchedule?.installments.length,2);
  assert.equal(doc(plan.replace("2.750","2.760")).documentRole,"REVIEW");
  assert.equal(doc(payroll).paymentSchedule,null);
});
test("VAT settlement and supporting proof retain separate meanings",()=>{
  for(const title of ["Endurgreiðsla","Greiðslustaðfesting"])
    assert.equal(doc(payroll.replace("Ný skattkrafa",title)).documentRole,"SUPPORTING");
  const vat=doc(payroll.replace("Ný skattkrafa","VSK-uppgjör").replace("Staðgreiðsla 5.000\nTryggingagjald 750","VSK 5.750"));
  assert.equal(vat.financialEvidence.kind,"VAT");
  assert.equal(vat.documentRole,"BOOKABLE");
});
