import test from "node:test";
import assert from "node:assert/strict";
import { indexed, indexedBreakdown, plain, payroll, notice, correction } from "../fixtures/les06";
import { syntheticOlisPdf } from "../fixtures/olis01-pdf";
import { extractTextPagesFromPdfBuffer } from "../../core/pdf-text";
import { financialFacts } from "../../insight/financial-facts";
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


test("LES-06.1 PDF keeps the installment even without issue date, binding or business decision",async()=>{
  const pages=await extractTextPagesFromPdfBuffer(syntheticOlisPdf([indexedBreakdown]));
  const d=readFinancial(pages)!.result.documents[0];
  const f=d.financialEvidence;
  assert.equal(d.merchantName,"Tilbúinn lánasjóður");
  assert.equal(f.collector,"Dæmainnheimta");
  assert.equal(d.date,null);
  assert.equal(f.bondDate,"2026-11-02");
  assert.equal(f.dueDate,"2026-12-01");
  assert.equal(f.occurrence?.sequenceText,"1");
  assert.equal(f.occurrence?.totalText,"480");
  assert.deepEqual(f.parts.map(p=>[p.role,p.amount]),[["principal",39009],["index",326],["interest",168300],["interestIndex",1405],["fee",474]]);
  assert.equal(f.balance,51386522);
  assert.equal(f.sum,209514);
  assert.equal(d.totalAmount,209514);
  assert.ok(f.check?.matches);
  assert.match(d.summary,/Sundurliðun stemmir/);
  assert.equal(d.documentRole,"REVIEW");
  assert.equal(d.paymentInfo,null);
  assert.deepEqual(d.bookingEntries,[]);
});

test("LES-06.1 observations survive a wrapped fee and an inconsistent total without posting",()=>{
  const d=doc(indexedBreakdown.replace("Tilkynningar- og","Tilkynningar-\nog").replace("209.514","209.515"));
  assert.equal(d.documentRole,"REVIEW");
  assert.doesNotMatch(d.summary,/Sundurliðun stemmir/);
  assert.deepEqual(d.bookingEntries,[]);
  const facts=financialFacts(d.financialEvidence);
  assert.deepEqual(facts.filter(f=>f.numberValue!=null).map(f=>[f.factType,f.numberValue]),[
    ["LOAN_PRINCIPAL_INDEXATION",326],["LOAN_INTEREST",168300],
    ["LOAN_INTEREST_INDEXATION",1405],["LOAN_PAYMENT_FEE",474],["LOAN_BALANCE",51386522],
  ]);
  assert.equal(facts.find(f=>f.factType==="LOAN_COLLECTOR")?.textValue,"Dæmainnheimta");
  assert.equal(facts.find(f=>f.factType==="LOAN_DUE_DATE")?.dateValue?.toISOString().slice(0,10),"2026-12-01");
  assert.equal(facts.find(f=>f.factType==="LOAN_BOND_DATE")?.dateValue?.toISOString().slice(0,10),"2026-11-02");
});

import { canDraftBooking, needsEnvironmentCheck, initialBookingRows, assertMileageAccounts } from "./booking-draft";

test("ordinary booking editor accepts incomplete financial readings without asserting business purpose",()=>{
  const d=doc(indexedBreakdown);
  const source={...d,extractionMetadata:{deterministicTemplateId:"LES-06-v1",canonicalExtraction:d}};
  assert.equal(canDraftBooking(source),true);
  assert.equal(needsEnvironmentCheck(source),false);
  assert.equal(doc(indexed).environmentReviewRequired,false);
  const old={...source,environmentReviewRequired:true,environmentReviewReason:"Staðfestu hvort lánið tilheyrir rekstri."};
  assert.equal(needsEnvironmentCheck(old),false);
  assert.equal(needsEnvironmentCheck({...old,environmentReviewReason:"Kennitala móttakanda er önnur"}),true);
  const rows=initialBookingRows(source);
  assert.deepEqual(rows.map(r=>[r.account,r.debit,r.credit]),[
    ["",39009,0],["",326,0],["",168300,0],["",1405,0],["",474,0],["",0,209514],
  ]);
  assert.equal(canDraftBooking({...source,documentRole:"SUPPORTING"}),false);
  assert.equal(canDraftBooking({...source,documentRole:"INSIGHT_SOURCE",documentType:"ACCOUNTING_DOCUMENT",extractionMetadata:null}),true);
  assert.equal(canDraftBooking({...source,extractionMetadata:{canonicalExtraction:doc(notice)}}),false);
  for(const guard of [{duplicateMarkedAt:new Date()},{disposedAt:new Date()},{approvedAt:new Date()},{voucherNumber:1},{reviewedAt:new Date()}]){
    assert.deepEqual(initialBookingRows({...source,...guard}),[]);
  }
  assert.deepEqual(initialBookingRows({...source,totalAmount:1}),[]);
  assert.deepEqual(initialBookingRows({...source,extractionMetadata:{canonicalExtraction:doc(indexedBreakdown.replace("209.514","209.515"))}}),[]);
});

import { bookingDateInput, proposedDueDate, proposedLoanIssueDate } from "./booking-date";

test("editor accepts pasted dates with whitespace and keeps a due date optional",()=>{
  const d = doc(indexedBreakdown);
  const metadata = {canonicalExtraction:d};
  assert.equal(bookingDateInput(" 01.12.2026"),"2026-12-01");
  assert.equal(bookingDateInput("\u00a001.12.2026\u00a0"),"2026-12-01");
  assert.equal(bookingDateInput("31.02.2026"),null);
  assert.equal(bookingDateInput(""),null);
  assert.equal(proposedDueDate(metadata),"2026-12-01");
  assert.equal(bookingDateInput("30.11.2026"),"2026-11-30");
  assert.equal(d.date,null);
  assert.equal(proposedDueDate({canonicalExtraction:{financialEvidence:{bondDate:"2026-11-02"}}}),null);
  assert.equal(proposedDueDate({canonicalExtraction:{financialEvidence:{dueDate:"2026-12-01",issues:["Ósamhljóða reitir: Gjalddagi"]}}}),null);
});

const sectionedLoan=`Greiðsluseðill
Lánveitandi: Dæmasjóður
Innheimtuaðili: Dæmainnheimta
Lánsnúmer: TEST-7
Útgáfudagur: 03.03.2024
Gjalddagi 2 af 12
Gjalddagi: 05.05.2024
Til greiðslu 135
HÖFUÐSTÓLL
Upphafleg fjárhæð 1.000
Uppreiknuð fjárhæð 1.025
Afborgun á nafnverði −100
Eftirstöðvar nafnverðs 900
Áfallnar verðbætur 23
Eftirstöðvar með verðbótum 923
GREIÐSLA
Afborgun á nafnverði +100
Afborgun verðbóta 2
Vextir 25
Verðbætur v/vaxta 3
Tilkynningar- og greiðslugjald 5
Til greiðslu 135`;
test("LES-07 separates capital movements, payment rows and the due date",()=>{
  const text=sectionedLoan;
  const d=doc(text);
  const metadata={canonicalExtraction:d};
  const rows=initialBookingRows({...d,extractionMetadata:metadata});
  assert.deepEqual(rows.map(r=>[r.account,r.debit,r.credit]),[
    ["",100,0],["",2,0],["",25,0],["",3,0],["",5,0],["",0,135],
  ]);
  assert.equal(d.date,null);
  assert.equal(proposedDueDate(metadata),"2024-05-05");
  assert.equal(d.loanInfo?.principalAmount,100);
  assert.equal(d.paymentInfo,null);
  assert.equal(d.paymentSchedule,null);
  assert.equal(d.merchantName,"Dæmasjóður");
  assert.equal(d.financialEvidence.collector,"Dæmainnheimta");
  assert.ok(d.financialEvidence.sequence);
  const facts=financialFacts(d.financialEvidence);
  assert.deepEqual(facts.filter(f=>f.numberValue!=null).map(f=>f.numberValue).sort((a,b)=>a!-b!),
    [2,3,5,23,25,900,923,1000,1025]);
  assert.equal(facts.find(f=>f.factType==="LOAN_ISSUE_DATE")?.dateValue?.toISOString().slice(0,10),"2024-03-03");
  const unidentified=doc(text.replace("Lánsnúmer: TEST-7",""));
  assert.equal(unidentified.documentRole,"REVIEW");
  assert.equal(unidentified.receiptNumber,null);
  assert.deepEqual(initialBookingRows({...unidentified,extractionMetadata:{canonicalExtraction:unidentified}}),rows);
  const conflict=doc(text.replace("135","136"));
  assert.deepEqual(initialBookingRows({...conflict,extractionMetadata:{canonicalExtraction:conflict}}),[]);
});

test("LES-07.1 lender uncertainty permits only balanced editable drafts",()=>{
  const source=(text:string)=>{
    const d=doc(text);
    return {...d,extractionMetadata:JSON.parse(JSON.stringify({canonicalExtraction:{financialEvidence:d.financialEvidence}}))};
  };
  const disputed=sectionedLoan.replace("Lánsnúmer: TEST-7","Lánveitandi: Annar sjóður");
  const layout=`Kröfuhafi: TEST-
ID Krafa nr: DEMO
SKULDABRÉF Gjalddagi: 05.05.2024
Eindagi: 10.05.2024
Lánveitandi: Dæmasjóður
Gjalddagi 2 af 12 Jafnar greiðslur
Innheimtubréf númer: BR-7
Upphafleg upphæð: 1.000
Uppreiknuð: 1.025
Útgáfudagur: 03.03.2024
HÖFUÐSTÓLL
Eftirstöðvar nafnverðs fyrir greiðslu: 1.000
Afborgun á nafnverði: -100
Eftirstöðvar nafnverðs eftir greiðslu: 900
Áfallnar verðbætur eftir greiðslu: 23
Samtals eftirstöðvar með verðbótum: 923
GREIÐSLA
Afborgun á nafnverði: 100
Afborgun verðbóta: 2
Vextir: 25
Verðbætur v/vaxta: 3
Tilkynningar- og greiðslugjald: 5
Til greiðslu: 135
Dráttarvextir reiknast frá og með gjalddaga
Til greiðslu: 135`;
  const loan=source(layout);
  assert.deepEqual(loan.financialEvidence.issues,["Tengsl kröfuhafa og lánveitanda óstaðfest",
    "Lánsnúmer óstaðfest","Dagsetning skjals óstaðfest"]);
  assert.equal(loan.financialEvidence.sequence,"2");
  assert.equal(proposedLoanIssueDate(loan.extractionMetadata),"2024-03-03");
  assert.equal(loan.merchantName,"Dæmasjóður");
  assert.equal(loan.receiptNumber,null);
  assert.equal(loan.financialEvidence.balance,923);
  assert.equal(loan.financialEvidence.stocks.nominalBalance?.amount,900);
  assert.equal(loan.financialEvidence.stocks.accruedIndexation?.amount,23);
  assert.equal(loan.financialEvidence.stocks.originalAmount?.amount,1000);
  assert.equal(loan.paymentSchedule,null);
  assert.equal(loan.paymentInfo,null);
  assert.equal(proposedDueDate(loan.extractionMetadata),"2024-05-05");
  assert.equal(initialBookingRows(loan).length,6);
  for(const text of [disputed,sectionedLoan.replace("Lánveitandi: Dæmasjóður",""),
    sectionedLoan+"\nKröfuhafi: Annar sjóður\nLánsnúmer: TEST-8"]){
    const d=source(text);
    assert.equal(d.documentRole,"REVIEW");
    assert.equal(d.financialEvidence.check?.matches,true);
    assert.equal(d.financialEvidence.sequence,"2");
    assert.equal(proposedDueDate(d.extractionMetadata),"2024-05-05");
    assert.equal(proposedLoanIssueDate(d.extractionMetadata),"2024-03-03");
    assert.equal(d.date,null);
    assert.deepEqual(initialBookingRows(d).map(r=>[r.account,r.debit-r.credit]),
      [["",100],["",2],["",25],["",3],["",5],["",-135]],d.financialEvidence.issues.join(", "));
    assert.deepEqual(initialBookingRows({...d,duplicateMarkedAt:new Date()}),[]);
  }
  assert.deepEqual(initialBookingRows(source(disputed+"\nTil greiðslu 136")),[]);
  assert.equal(proposedLoanIssueDate(source(disputed+"\nÚtgáfudagur: 04.03.2024").extractionMetadata),null);
  assert.deepEqual(initialBookingRows(source(disputed.replace("Vextir 25","Vextir 27"))),[]);
});

test("mileage fee reconciles distance and rate independently of the printed charge",()=>{
  const text=`Kílómetragjald
Útgefandi: Skatturinn
Reikningsnúmer: TEST-42
Dagsetning: 12.02.2025
Gjalddagi: 01.03.2025
Eindagi: 15.03.2025
Ökutæki: TES42, Dæmabíll 2
Tímabil: febrúar 2025
Akstur: 1.001,25 km
Gjald: 4,50 kr./km
Til greiðslu án VSK: 4.506 kr.`;
  const d=doc(text);
  assert.equal(d.merchantName,"Skatturinn");
  assert.equal(d.receiptNumber,"TEST-42");
  assert.equal(d.date,"2025-02-12");
  assert.equal(d.financialEvidence.dueDate,"2025-03-01");
  assert.equal(d.financialEvidence.finalDueDate,"2025-03-15");
  assert.equal(d.financialEvidence.mileage?.plate,"TES42");
  assert.equal(d.financialEvidence.mileage?.model,"Dæmabíll 2");
  assert.equal(d.financialEvidence.mileage?.period,"febrúar 2025");
  assert.equal(d.financialEvidence.mileage?.distanceKm,1001.25);
  assert.equal(d.financialEvidence.mileage?.ratePerKm,4.5);
  assert.equal(d.financialEvidence.mileage?.withoutVat,true);
  const facts=financialFacts(d.financialEvidence);
  assert.equal(facts.find(f=>f.factType==="MILEAGE_PLATE")?.textValue,"TES42");
  assert.equal(facts.find(f=>f.factType==="MILEAGE_PERIOD")?.textValue,"febrúar 2025");
  assert.equal(facts.find(f=>f.factType==="MILEAGE_DISTANCE_KM")?.numberValue,1001.25);
  assert.equal(facts.find(f=>f.factType==="MILEAGE_RATE_ISK_PER_KM")?.numberValue,4.5);
  const metadata={canonicalExtraction:d};
  for(const a of [{type:"VAT_INPUT"},{entryRole:"VAT_INPUT"}]){
    assert.throws(()=>assertMileageAccounts(metadata,[{account:"X"}],[{number:"X",...a}]),/innskatt/i);
  }
  assert.doesNotThrow(()=>assertMileageAccounts(metadata,[{account:"X"}],[{number:"X",type:"EXPENSE"}]));
  assert.deepEqual(financialEntries(1,d,null,accounts,[{...previous,bookingEntries:[
    {account:"1",text:"Kílómetragjald",debit:230,credit:0},{account:"2",text:"Krafa",debit:0,credit:230},
  ]}]).entries,[]);
  assert.equal(d.totalAmount,4506);
  assert.equal(d.financialEvidence.check?.matches,true);
  assert.deepEqual(d.financialEvidence.issues,[]);
  assert.equal(d.paymentInfo,null);
  assert.deepEqual(d.bookingEntries,[]);
  const drafts=(document:typeof d)=>initialBookingRows({...document,extractionMetadata:{canonicalExtraction:document}});
  assert.deepEqual(drafts(d).map(r=>[r.account,r.debit,r.credit]),[["",4506,0],["",0,4506]]);
  assert.deepEqual(drafts({...d,duplicateMarkedAt:new Date()} as typeof d),[]);
  const mismatch=doc(text.replace("4.506","4.507"));
  assert.equal(mismatch.totalAmount,4507);
  assert.equal(mismatch.financialEvidence.mileage?.amount,4507);
  assert.equal(mismatch.financialEvidence.check?.derived,4506);
  assert.equal(mismatch.financialEvidence.check?.matches,false);
  assert.equal(mismatch.documentRole,"REVIEW");
  assert.deepEqual(drafts(mismatch),[]);
  assert.equal(doc(text+"\nÖkutæki: ABC77").documentRole,"REVIEW");
  const notice=doc("Greiðsluseðill\n"+text);
  assert.notEqual(notice.documentRole,"BOOKABLE");
  assert.deepEqual(drafts(notice),[]);
});

test("LES-08.1 table with repeated printed total and split payment dates",()=>{
  const text=`Skatturinn
Heiti gjalds Fastanúmer Tegund Skýring Fjárhæð
Kílómetragjald TES42 DÆMI DÆMI 2 mar 2026 6,95 kr/km, 1.187,91 km 8.256
Samtals til greiðslu án vsk. 8.256

Gjalddagi
01.04.2026
Eindagi
15.04.2026

Til greiðslu á gjalddaga
8.256
Reikningsnúmer TEST-42
Seðilnúmer 000001
Dagsetning 26.03.2026`;
  const d=doc(text);
  const f=d.financialEvidence;
  const drafts=(v:typeof d)=>initialBookingRows({...v,extractionMetadata:{canonicalExtraction:v}});
  assert.equal(d.totalAmount,8256,JSON.stringify(f.issues));
  assert.equal(d.receiptNumber,"TEST-42");
  assert.equal(d.date,"2026-03-26");
  assert.equal(f.printed.total?.line,4);
  assert.deepEqual(f.parts.map(p=>[p.role,p.amount,p.line]),[["mileage",8256,3]]);
  assert.equal(f.mileage?.withoutVat,true);
  assert.deepEqual(f.issues,[]);
  assert.equal(d.documentRole,"BOOKABLE");
  const facts=financialFacts(f);
  assert.deepEqual(Object.fromEntries(facts.map(a=>[a.factType,a.textValue??a.numberValue??a.dateValue?.toISOString().slice(0,10)])),{
    MILEAGE_PLATE:"TES42",MILEAGE_MODEL:"DÆMI DÆMI 2",MILEAGE_PERIOD:"mar 2026",
    MILEAGE_DISTANCE_KM:1187.91,MILEAGE_RATE_ISK_PER_KM:6.95,
    MILEAGE_DUE_DATE:"2026-04-01",MILEAGE_FINAL_DUE_DATE:"2026-04-15",
  });
  assert.deepEqual(drafts(d).map(r=>[r.account,r.debit,r.credit]),[["",8256,0],["",0,8256]]);
  for(const partial of [text.replace("km 8.256","km"),text.replace("gjalddaga\n8.256","gjalddaga 8.257")]){
    const bad=doc(partial);
    assert.equal(bad.totalAmount,8256);
    assert.equal(bad.documentRole,"REVIEW");
    assert.deepEqual(drafts(bad),[]);
  }
});

test("LES-08.2 mileage changes, vehicle split and company-scoped suggestions / LES-08.3 verified issuer",async()=>{
  const invoice=(rows:string,total:string)=>doc(`Skatturinn
Reikningsnúmer TEST-KM
Dagsetning 12.04.2026
Gjalddagi 01.05.2026
Eindagi 15.05.2026
Heiti gjalds Fastanúmer Tegund Skýring Fjárhæð
${rows}
Samtals til greiðslu án vsk. ${total}`);
  const change="Kílómetragjald TES42 DÆMI 2 6,95 kr/km, breyting 1.200,00 km 8.340";
  const regular="Kílómetragjald ABC77 DÆMI 3 100,00 km, mar 2026 6,95 kr/km 695";
  const d=invoice(change,"8.340");
  assert.deepEqual(d.financialEvidence.issues,[]);
  const facts=financialFacts(d.financialEvidence);
  assert.equal(facts.find(f=>f.factType==="MILEAGE_DELTA_KM")?.numberValue,1200);
  assert.ok(!facts.some(f=>["MILEAGE_DISTANCE_KM","MILEAGE_PERIOD"].includes(f.factType)));
  const multi=invoice(change+"\n"+regular,"9.035");
  assert.deepEqual(multi.financialEvidence.issues,[]);
  assert.deepEqual(financialFacts(multi.financialEvidence).filter(f=>f.factType==="MILEAGE_PLATE")
    .map(f=>[f.textValue,f.metadata?.amountKr,f.metadata?.chargeType]),[["TES42",8340,"CHANGE"],["ABC77",695,"REGULAR"]]);
  const drafts=initialBookingRows({...multi,extractionMetadata:{canonicalExtraction:multi}});
  assert.deepEqual(drafts.map(r=>[r.debit,r.credit]),[[8340,0],[695,0],[0,9035]]);
  assert.equal(invoice(change+"\n"+regular,"9.036").documentRole,"REVIEW");
  assert.equal(invoice(change+"\n"+change,"16.680").documentRole,"REVIEW");
  const old=invoice(regular.replace("ABC77","TES42"),"695");
  const h={...previous,totalAmount:695,extractionMetadata:{canonicalExtraction:old},bookingEntries:[
    {account:"1",text:"Bifreiðar",debit:695,credit:0},{account:"2",text:"Krafa",debit:0,credit:695}]};
  const suggest=(history:typeof h[])=>financialEntries(1,d,null,accounts,history);
  assert.deepEqual(suggest([h]).entries.map(e=>[e.account,e.debit,e.credit]),[["1",8340,0],["2",0,8340]]);
  assert.deepEqual(suggest([h]).sources,[18]);
  assert.deepEqual(suggest([{...h,companyId:2}]).entries,[]);
  assert.deepEqual(suggest([h,{...h,id:19,bookingEntries:[h.bookingEntries[0],{...h.bookingEntries[1],account:"0"}]}]).entries,[]);
  assert.deepEqual(financialEntries(1,d,null,accounts.map(a=>({...a,entryRole:"VAT_INPUT"})),[h]).entries,[]);
  // Simulate a finalized LES-08.1 document, before per-vehicle arrays existed.
  // Product knowledge initializes a client on import. All operations use the fake tx below.
  const {attachFinancial,storedFinancialProposal}=await loadFinancialBooking();
  const approvedAt=new Date("2026-04-10T12:00:00Z");
  const issuerId="410100"+"00"+"2"+"0"; // synthetic issuer, checksum only
  const source={...h,merchantName:d.merchantName,merchantKennitala:null,entityLinks:[] as {entity:{identifierValue:string}}[],
    receipt:{companyId:1,documentCount:1,sourceText:"Kennitala útgefanda: "+issuerId},receiptId:44,approvedAt,contentRevision:1,reviewedContentRevision:1,
    extractionMetadata:{canonicalExtraction:{financialEvidence:{...old.financialEvidence,
      mileage:{plate:"TES42",amount:695,withoutVat:true}}}}};
  const audit={id:9,companyId:1,action:"BOOK_RECEIPT",userId:7,parentEntityId:h.id,entityType:"Receipt",entityId:44,
    metadata:{detectedDocumentId:h.id,receiptId:44,totalAmount:695,voucherNumber:4,bookingEntries:h.bookingEntries},
    afterData:{approvedAt:approvedAt.toISOString()}};
  const proposals:{account:string,debit:number,credit:number}[]=[];
  let history:{status:string,sources:{voucherNumber:number}[]}|undefined;
  const tx={
    insightEntity:{findMany:async()=>[]},
    documentEntityLink:{findMany:async()=>[],create:async()=>assert.fail("unexpected link")},financialEvent:{findFirst:async()=>null},
    aiDetectedDocument:{findMany:async()=>[source],update:async({data}: {data:{extractionMetadata?:{financialHistory:typeof history}}})=>{
      history=data.extractionMetadata?.financialHistory;
    }},
    account:{findMany:async()=>accounts}, auditEvent:{findMany:async()=>[audit]},
    aiDetectedDocumentEntry:{createMany:async({data}:{data:typeof proposals})=>proposals.push(...data)},
  } as unknown as Parameters<typeof attachFinancial>[0];
  const target={id:50,receiptId:55,extractionMetadata:{}};
  await attachFinancial(tx,1,target,d,"Kennitala kaupanda: "+issuerId);
  assert.equal(proposals.length,0);
  await attachFinancial(tx,1,target,d,"Kt. kröfuhafa: "+issuerId);
  assert.equal(history?.sources[0]?.voucherNumber,4);
  assert.deepEqual(proposals.map(e=>[e.account,e.debit,e.credit]),[["1",8340,0],["2",0,8340]]);
  const stored={...d,...target,extractionMetadata:{canonicalExtraction:d}} as unknown as Parameters<typeof storedFinancialProposal>[1];
  const retry=()=>storedFinancialProposal(tx,stored,source.receipt);
  assert.equal((await retry())?.historyInfo.sources[0]?.bookAuditId,9);
  source.entityLinks.push({entity:{identifierValue:"410100"+"01"+"0"+"0"}});
  assert.equal((await retry())?.entries.length,0);
  source.entityLinks.length=0;
  source.extractionMetadata.canonicalExtraction.financialEvidence.mileage.plate="ABC77";
  assert.equal((await retry())?.entries.length,0);
  source.extractionMetadata.canonicalExtraction.financialEvidence.mileage.plate="TES42";
  assert.equal((await storedFinancialProposal(tx,stored,{...source.receipt,companyId:2}))?.entries.length,0);
  assert.equal((await storedFinancialProposal(tx,stored,{...source.receipt,sourceText:"Kt. útgefanda: 0000000000"}))?.entries.length,0);
  proposals.length=0;
  audit.metadata.voucherNumber++;
  await attachFinancial(tx,1,target,d,"Kt. kröfuhafa: "+issuerId);
  assert.equal(proposals.length,0);
});

test("LES-09 vehicle fee cancellation reverses only a verified claim without payment or VAT",async()=>{
  const {attachFinancial}=await loadFinancialBooking();
  const issuer="410100"+"00"+"2"+"0", payer="410100"+"01"+"0"+"0";
  const text=["Greiðsluháttur Kreditreikningur","Tegund Fastanúmer Árgerð/Ár Eiginþyngd CO2 losun",
    "DÆMI DÆMI 2 2022 2217 kg 0 g/km","Heiti gjalds Skýring Fjárhæð",
    "Bifreiðagjald 1. janúar - 30. júní 2026 21.260","Skilagjald 1. janúar - 30. júní 2026 900",
    "Samtals niðurfellt 22.160","Sýslumaðurinn í Dæmishéraði","Dæmisgata 1","101 Dæmisbær",
    "Sími 555 0100","postur@example.invalid","Kennitala "+issuer,
    "Greiðandi: Dæmisgreiðandi","Kt. "+payer,"Kreditreikningur","Reikningsnúmer DEMO-2",
    "Dagsetning 03.06.2026","Bls. 1 af 1","Kröfunúmer kerfis DEMO-1"].join("\n");
  const d=doc(text);
  assert.equal(d.documentRole,"BOOKABLE",d.summary);
  assert.equal(d.documentType,"CREDIT_NOTE");
  assert.equal(d.merchantKennitala,issuer);
  assert.equal(d.merchantName,"Sýslumaðurinn í Dæmishéraði");
  assert.equal(d.date,"2026-06-03");
  assert.equal(d.receiptNumber,"DEMO-2");
  assert.equal(d.financialEvidence.original,"DEMO-1");
  assert.equal(d.financialEvidence.printed.total?.amount,22160);
  assert.equal(d.totalAmount,-22160);
  assert.equal(d.paymentInfo,null);
  const facts=financialFacts(d.financialEvidence);
  assert.ok(facts.some(f=>f.textValue==="DÆMI DÆMI 2"));
  assert.ok(facts.some(f=>f.factType==="VEHICLE_CO2_G_KM"&&f.numberValue===0));
  assert.ok(facts.some(f=>f.factType==="VEHICLE_WEIGHT_KG"&&f.numberValue===2217));
  assert.ok(!facts.some(f=>f.factType==="VEHICLE_PLATE"));
  assert.ok(facts.some(f=>f.textValue==="1. janúar - 30. júní 2026"));
  assert.ok(facts.some(f=>f.numberValue===-21260));
  const metadata={canonicalExtraction:d};
  const blank=initialBookingRows({...d,extractionMetadata:metadata});
  assert.deepEqual(blank.map(e=>[e.account,e.debit,e.credit]),[["",0,21260],["",0,900],["",22160,0]]);
  assert.throws(()=>assertMileageAccounts(metadata,[{account:"X"}],[{number:"X",type:"VAT_INPUT"}]),/innskatt/i);
  const approvedAt=new Date("2026-05-02T12:00:00Z");
  const prior={...previous,receiptId:44,receiptNumber:"DEMO-1",receipt:{companyId:1,documentCount:1,sourceText:null},
    merchantName:d.merchantName,merchantKennitala:issuer,entityLinks:[],contentRevision:2,reviewedContentRevision:2,
    approvedAt,totalAmount:22160,bookingEntries:[
      {account:"1",text:"Bifreiðagjald",debit:21260,credit:0},{account:"1",text:"Skilagjald",debit:900,credit:0},
      {account:"2",text:"Krafa",debit:0,credit:22160}]};
  const audit={id:9,companyId:1,action:"BOOK_RECEIPT",userId:7,parentEntityId:prior.id,entityType:"Receipt",entityId:prior.receiptId,
    metadata:{detectedDocumentId:prior.id,receiptId:prior.receiptId,totalAmount:prior.totalAmount,
      voucherNumber:prior.voucherNumber,bookingEntries:prior.bookingEntries},afterData:{approvedAt:approvedAt.toISOString()}};
  const before=JSON.stringify(prior);
  const rows:typeof prior.bookingEntries=[];
  const tx={insightEntity:{findMany:async()=>[]},financialEvent:{findFirst:async()=>null},
    aiDetectedDocument:{findMany:async()=>[prior],update:async({data}:{data:{extractionMetadata:{
      financialHistory:{sources:{documentId:number}[]}}}})=>{
      assert.equal(data.extractionMetadata.financialHistory.sources[0].documentId,prior.id);
    }},auditEvent:{findMany:async()=>[audit]},account:{findMany:async()=>accounts},
    aiDetectedDocumentEntry:{createMany:async({data}:{data:typeof rows})=>rows.push(...data)}
  } as unknown as Parameters<typeof attachFinancial>[0];
  await attachFinancial(tx,1,{id:50,receiptId:55,extractionMetadata:metadata},d,text);
  assert.deepEqual(rows.map(e=>[e.account,e.debit,e.credit]),[["1",0,21260],["1",0,900],["2",22160,0]]);
  assert.equal(JSON.stringify(prior),before);
});

test("LES-09.1 zero payable preserves both fees, a separate offset and audited account hints",async()=>{
  const {attachFinancial,allowFinancialEvent}=await loadFinancialBooking();
  const issuer="410100"+"00"+"2"+"0", payer="410100"+"01"+"0"+"0";
  const text=["Greiðandi Dæmisgreiðandi","Kennitala "+payer,"Greiðsluháttur Greiðsluseðill",
    "Tegund Fastanúmer Árgerð/Ár Eiginþyngd CO2 losun Eldsneyti",
    "DÆMI DÆMI 2 ZZ999 Óskilgreint 2217 kg 1 g/km Rafmagn","Heiti gjalds Skýring Fjárhæð",
    "Skilagjald 756","Bifreiðagjald 17.854","Samtals 18.610","Innborgun/skuldajöfnun -18.610",
    "Samtals til greiðslu án vsk. 0","Sýslumaðurinn í Dæmishéraði","Dæmisgata 1","101 Dæmisbær",
    "Sími 555 0100","postur@example.invalid","Kennitala "+issuer,"Reikningsnúmer DEMO123-3",
    "Seðilnúmer 123456","Keyrsludagur 03.06.2026","Gjalddagi 01.01.2026","Eindagi 16.02.2026",
    "Til greiðslu á gjalddaga 0","Bls. 1 af 1"].join("\n");
  const d=doc(text),f=d.financialEvidence,s=f.vehicleSettlement!;
  assert.equal(d.documentRole,"BOOKABLE",d.summary);
  assert.equal(d.merchantKennitala,issuer);
  assert.equal(d.paymentInfo,null);
  assert.deepEqual([d.totalAmount,s.amounts.offset?.amount,s.amounts.payable?.amount,s.amounts.atDue?.amount],[18610,-18610,0,0]);
  assert.deepEqual([d.date,s.runDate,f.dueDate,f.finalDueDate],[null,"2026-06-03","2026-01-01","2026-02-16"]);
  assert.equal(s.series,"DEMO123");
  assert.equal(f.original,null);
  const facts=financialFacts(f);
  assert.deepEqual(facts.filter(x=>x.factType==="VEHICLE_FEE_PAYABLE").map(x=>x.numberValue),[0]);
  assert.equal(facts.find(x=>x.factType==="VEHICLE_FEE_OFFSET")?.numberValue,-18610);
  for(const value of ["ZZ999","Óskilgreint","Rafmagn","DÆMI DÆMI 2","123456"])
    assert.ok(facts.some(x=>x.textValue===value),value);
  assert.equal(s.vehicleTable?.year,null);
  assert.equal(s.vehicleTable?.weightKg,2217);
  assert.equal(s.vehicleTable?.co2GramsPerKm,1);
  const metadata={canonicalExtraction:d};
  const blank=initialBookingRows({...d,extractionMetadata:metadata});
  assert.deepEqual(blank.map(e=>[e.account,e.debit,e.credit]),[["",756,0],["",17854,0],["",0,18610]]);
  assert.throws(()=>assertMileageAccounts(metadata,[{account:"X"}],[{number:"X",type:"VAT_INPUT"}]),/innskatt/i);
  const approvedAt=new Date("2026-05-02T12:00:00Z");
  const prior={...previous,receiptId:44,receiptNumber:"DEMO123-2",receipt:{companyId:1,documentCount:1,sourceText:null},
    merchantName:d.merchantName,merchantKennitala:issuer,entityLinks:[],contentRevision:2,reviewedContentRevision:2,
    documentType:"CREDIT_NOTE",extractionMetadata:{canonicalExtraction:{financialEvidence:{
      kind:"CREDIT",original:"DEMO123",vehicleCredit:{withoutVat:true},issues:[],check:{matches:true}}}},
    approvedAt,totalAmount:-22160,bookingEntries:[
      {account:"1",text:"Bifreiðagjald",debit:0,credit:21260},{account:"1",text:"Skilagjald",debit:0,credit:900},
      {account:"2",text:"Krafa",debit:22160,credit:0}]};
  const audit={id:9,companyId:1,action:"BOOK_RECEIPT",userId:7,parentEntityId:prior.id,entityType:"Receipt",entityId:prior.receiptId,
    metadata:{detectedDocumentId:prior.id,receiptId:prior.receiptId,totalAmount:prior.totalAmount,
      voucherNumber:prior.voucherNumber,bookingEntries:prior.bookingEntries},afterData:{approvedAt:approvedAt.toISOString()}};
  const before=JSON.stringify(prior);
  const rows:typeof prior.bookingEntries=[];
  const tx={insightEntity:{findMany:async()=>[]},financialEvent:{findFirst:async()=>null},
    aiDetectedDocument:{findMany:async()=>[prior],update:async({data}:{data:{summary:string,extractionMetadata:{
      financialHistory:{sources:{documentId:number}[]}}}})=>{
      assert.equal(data.extractionMetadata.financialHistory.sources[0].documentId,prior.id);
      assert.match(data.summary,/DEMO123-2/);
    }},auditEvent:{findMany:async()=>[audit]},account:{findMany:async()=>accounts},
    aiDetectedDocumentEntry:{createMany:async({data}:{data:typeof rows})=>rows.push(...data)}
  } as unknown as Parameters<typeof attachFinancial>[0];
  await attachFinancial(tx,1,{id:50,receiptId:55,extractionMetadata:metadata},d,text);
  assert.deepEqual(rows.map(e=>[e.account,e.debit,e.credit]),[["1",756,0],["1",17854,0],["2",0,18610]]);
  assert.equal(await allowFinancialEvent(tx,1,{extractionMetadata:metadata} as unknown as Parameters<typeof allowFinancialEvent>[2]),false);
  assert.equal(JSON.stringify(prior),before);
});

async function loadFinancialBooking(){
  const savedEnv=process.env;
    try{
      process.env={...savedEnv,DATABASE_URL:"postgresql://127.0.0.1:1/unused"};
      delete process.env.GLOGGT_PG_CA_PEM_B64;
      return await import("./financial-booking");
    }finally{process.env=savedEnv;}
}

test("LES-08.4 issuer block connects a new charge to an unchanged final booking",async()=>{
  const {attachFinancial}=await loadFinancialBooking();
  const issuer="410100"+"00"+"2"+"0", buyer="410100"+"01"+"0"+"0";
  const header=["Greiðandi","Kt. "+buyer,"Dæmi","Greiðsluseðilsnr.","","",
    "Útgefandi: Dæmisjóður","Dæmisgata 1","101 Dæmisbær","Sími 555 0100","www.daemisjodur.is",
    "Kennitala: "+issuer.slice(0,6)+"-"+issuer.slice(6),"Kaupandi","Dæmisgata 2","102 Dæmisbær"].join("\n");
  const text=header+"\nReikningsnúmer TEST-B\nDagsetning 12.04.2026\nGjalddagi 01.05.2026\nEindagi 15.05.2026"+
    "\nSkattkrafa\nHeiti gjalds Fastanúmer Tegund Skýring Fjárhæð"+
    "\nKílómetragjald TES42 DÆMI 2 6,95 kr/km, breyting 1.200,00 km 8.340\nSamtals til greiðslu án vsk. 8.340";
  const d=doc(text);
  assert.equal(d.merchantKennitala,issuer);
  assert.equal(d.documentRole,"BOOKABLE");
  for(const role of ["Kaupandi","Greiðandi","Innheimtuaðili","Móttakandi","Þjónustuaðili"])
    assert.equal(doc(text.replace("Kennitala:",role+"\nKennitala:")).merchantKennitala,null);
  assert.equal(doc(text+"\nKt. útgefanda: "+buyer).merchantKennitala,null);
  assert.equal(doc(text.replace("Kennitala:","Kt. kaupanda:")).merchantKennitala,null);
  const [expense,offset]=accounts.slice(1,3);
  const approvedAt=new Date("2026-04-10T12:00:00Z");
  const prior={...previous,receiptId:44,receipt:{companyId:1,documentCount:1,
    sourceText:header.replace("Útgefandi: ","").replace("Kennitala:","Kt.")},
    merchantName:d.merchantName,merchantKennitala:null,entityLinks:[],contentRevision:2,reviewedContentRevision:2,
    approvedAt,totalAmount:8256,bookingEntries:[
      {account:expense.number,text:"Gjald",debit:8256,credit:0},{account:offset.number,text:"Krafa",debit:0,credit:8256}],
    extractionMetadata:{canonicalExtraction:{financialEvidence:{kind:"CHARGE",issues:[],check:{matches:true},
      mileage:{plate:d.financialEvidence.mileage!.plate,amount:8256,withoutVat:true}}}}};
  const audit={id:9,companyId:1,action:"BOOK_RECEIPT",userId:7,parentEntityId:prior.id,entityType:"Receipt",entityId:prior.receiptId,
    metadata:{detectedDocumentId:prior.id,receiptId:prior.receiptId,totalAmount:prior.totalAmount,
      voucherNumber:prior.voucherNumber,bookingEntries:prior.bookingEntries},afterData:{approvedAt:approvedAt.toISOString()}};
  const before=JSON.stringify(prior);
  const tx={insightEntity:{findMany:async()=>[]},financialEvent:{findFirst:async()=>null},
    aiDetectedDocument:{findMany:async()=>[prior],update:async({where,data}:{
      where:{id:number},data:{extractionMetadata:{financialHistory:{sources:{receiptId:number}[]}}}
    })=>{
      assert.equal(where.id,50);
      assert.equal(data.extractionMetadata.financialHistory.sources[0].receiptId,prior.receiptId);
    }},auditEvent:{findMany:async()=>[audit]},account:{findMany:async()=>accounts},
    aiDetectedDocumentEntry:{createMany:async({data}:{data:typeof prior.bookingEntries})=>rows.push(...data)}
  } as unknown as Parameters<typeof attachFinancial>[0];
  const rows:typeof prior.bookingEntries=[];
  await attachFinancial(tx,1,{id:50,receiptId:55,extractionMetadata:{}},d,text);
  assert.deepEqual(rows.map(e=>[e.account,e.debit,e.credit]),[[expense.number,8340,0],[offset.number,0,8340]]);
  assert.equal(JSON.stringify(prior),before);
});
