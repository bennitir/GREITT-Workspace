import test from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { readFieldEvidence } from "./field-evidence";
import { preserveReading, makeReadingDiagnostic } from "../reading-diagnostic";
import ReadingSuggestions from "../../../components/ReadingSuggestions";
import { readingStateLabel } from "../../../components/ReceiptReadingDiagnostic";

const row=(y:number,...texts:string[])=>texts.map((str,i)=>({str,x:10+100*i,y,width:80,height:10}));
const sections=[
 ...row(200,"Upphæð án VSK","VSK","Upphæð"),
 ...row(188,"14.486","3.477","17.963"),
 ...row(176,"29.418","3.236","32.654"),
 ...row(164,"14.343","3.442","17.785"),
 ...row(150,"Samtals til greiðslu","68.402"),
 ...row(100,"Söluupphæð: 14.486","Virðisaukaskattur: 3.477","SAMTALS: 17.963"),
 ...row(50,"Söluupphæð: 43.761","Virðisaukaskattur: 6.678","SAMTALS: 50.439"),
];
const discount=[
 ...row(200,"Lýsing","Magn","Upphæð (án VSK)","VSK","Afsl.","Samtals (án VSK)"),
 ...row(180,"Gervivara","1","80.645","24%","10%","72.581 kr."),
 ...row(168,"STÝRIBOX"),
 ...row(130,"Samtals án VSK","80.646 kr."),
 ...row(110,"Afsláttur án VSK","8.065 kr."),
 ...row(90,"VSK","17.419 kr."),
 ...row(70,"Samtals með VSK","90.000 kr."),
 ...row(40,"VSK 24%","72.581","17.419")
];
test("sections and repeated summaries corroborate one total",()=>{
 const r=readFieldEvidence("",[sections,sections]);
 assert.equal(r.amounts.net,58247);
 assert.equal(r.amounts.vat,10155);
 assert.equal(r.fields.vat.status,"SUPPORTED");
 assert.equal(r.amounts.sections.length,4);
 assert.equal(r.fields.total.value,68402);
});
test("a competing total prevents a combined suggestion",()=>{
 const r=readFieldEvidence("",[sections,row(100,"Til greiðslu 100")]);
 assert.equal(r.amounts.net,null);
 assert.equal(r.fields.total.status,"AMBIGUOUS");
});
test("unbalanced section totals do not silently pass",()=>{
 const r=readFieldEvidence("",[sections.map(c=>c.str==="SAMTALS: 50.439"?{...c,str:"SAMTALS: 50.438"}:c)]);
 assert.ok(r.amounts.warnings.length);
 assert.equal(r.amounts.net,null);
});
test("continuation, printed discount, net and one króna variance",()=>{
 const r=readFieldEvidence("",[discount]);
 assert.equal(r.layout.tables[0].rows[0][0],"Gervivara STÝRIBOX");
 assert.equal(r.amounts.net,72581);
 assert.equal(r.amounts.discountPercent,10);
 assert.equal(r.amounts.priceCheck?.difference,1);
 assert.equal(r.amounts.priceCheck?.printed,80646);
 assert.equal(r.amounts.priceCheck?.derived,80645);
 assert.equal(r.amounts.vat,17419);
});
test("larger discrepancies stay visible",()=>{
 const r=readFieldEvidence("",[discount.map(c=>c.str==="80.645"?{...c,str:"79.500"}:c)]);
 assert.equal(r.amounts.priceCheck?.matches,false);
 assert.ok(r.amounts.warnings.length);
});
test("issuer, seller, buyer and service provider are independent",()=>{
 const f=readFieldEvidence("Útgefandi: Próf A\nSeljandi: Próf B\nKaupandi: Próf C\nÞjónustuaðili: Próf D").fields;
 assert.deepEqual([f.issuer.value,f.seller.value,f.buyer.value,f.other.value],["Próf A","Próf B","Próf C","Próf D"]);
});
test("history stays flat and suggestions cannot replace existing values",()=>{
 const evidence=readFieldEvidence("Bókunardagur 3.7.2026\nSeljandi: Próf\nTil greiðslu 1.000");
 const d=makeReadingDiagnostic({method:"LOCAL",startedAt:Date.now(),sourceHash:"fixture",calls:0,uploads:0,reason:null,template:null,fieldEvidence:evidence},"AI_OFF");
 const old={state:"FAILED",sourceHash:"before"};
 const saved=JSON.parse(JSON.stringify(preserveReading(preserveReading(old,d),d)));
 assert.equal(saved.previousReadings.length,2);
 assert.deepEqual(saved.previousReadings[0],old);
 assert.equal(saved.previousReadings[1].previousReadings,undefined);
 assert.match(readingStateLabel(saved),/Lesið að hluta/);
 const html=renderToStaticMarkup(createElement(ReadingSuggestions,{value:saved.fieldEvidence}));
 assert.match(html,/Bókunardagur/);
 assert.doesNotMatch(html,/Reikningsdagur|<input|<form|<button/);
 assert.equal(evidence.fields.date.value,null);
});
test("reading status distinguishes empty, extracted, partial and complete outcomes",()=>{
 assert.equal(readingStateLabel(null),"Ekki lesið");
 assert.equal(readingStateLabel({state:"AI_OFF",fieldEvidence:readFieldEvidence("Óþekktur texti")}),"Textaútdráttur tókst");
 assert.equal(readingStateLabel({state:"AI_OFF",fieldEvidence:readFieldEvidence("VSK 0")}),"Lesið að hluta");
 assert.equal(readingStateLabel({state:"READ"}),"Lesið — bíður yfirferðar");
});
test("repeated section set on the same page cannot double a matching table",()=>{
 const copy=sections.filter(c=>c.y<=100).map(c=>({...c,y:c.y-110}));
 const r=readFieldEvidence("",[[...sections,...copy]]);
 assert.equal(r.amounts.sections.length,4);
 assert.equal(r.amounts.net,58247);
 assert.equal(r.amounts.vat,10155);
});
test("different people with equal amounts are still two lines",()=>{
 const r=readFieldEvidence("",[[...row(100,"Upphæð án VSK","VSK","Upphæð"),
   ...row(88,"100","24","124"),...row(76,"100","24","124"),...row(50,"Til greiðslu","248")]]);
 assert.equal(r.amounts.net,200);
 assert.equal(r.amounts.vat,48);
});
