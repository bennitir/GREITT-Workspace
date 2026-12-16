import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { parseDocumentDate, parseIcelandicNumber, formatDocumentDate, comparePrintedValue } from "./core";
import { tryParseStructuredReceipt } from "./detailed-reader";
import { DETAILED_TEMPLATE } from "./detailed-layout";
import { lesReceipt, lesReordered, lesMixedVat, lesMismatch } from "../fixtures/les01";
import { olisReceipt } from "../fixtures/olis01";
import { makeReadingDiagnostic } from "../reading-diagnostic";
import ReceiptReadingDiagnostic from "../../../components/ReceiptReadingDiagnostic";
import { extractDeterministicPurchaseLinesForTemplate, shouldRunDeepInsight } from "../ingestion";
import { syntheticOlisPdf } from "../fixtures/olis01-pdf";
import { extractTextPagesFromPdfBuffer } from "../../core/pdf-text";
const parse = (text: string) => tryParseStructuredReceipt({ pages: [text] })!;
test("shared scalars reject malformed numbers/dates and support consistent Icelandic presentation", () => {
  assert.equal(parseIcelandicNumber("12.345,6789"), 12345.6789);
  for(const raw of ["12.34,00", "1,2,3", "1e3", "Infinity", "", "12 kr."]) assert.equal(parseIcelandicNumber(raw), null);
  for(const raw of ["6.10.2026", "06/10/2026", "6-10-2026", "2026-10-06"]) {
    assert.equal(parseDocumentDate(raw), "2026-10-06"); assert.equal(formatDocumentDate(raw), "06.10.2026");
  }
  assert.equal(parseDocumentDate("31.02.2026"), null);
});
test("different sellers and reordered numeric columns use one layout and preserve seller identity", () => {
  for(const text of [lesReceipt, lesReordered, lesMixedVat]) {
    const bundle=parse(text), d=bundle.result.documents[0];
    assert.equal(bundle.templateId, DETAILED_TEMPLATE);
    assert.equal(d.documentRole,"BOOKABLE"); assert.notEqual(d.merchantName,"Olís");
    assert.notEqual(d.merchantName,"Gervikaupandi ehf.");
    assert.equal(d.date, text===lesMixedVat ? "2026-10-13":"2026-10-06");
    assert.deepEqual(d.bookingEntries,[]);
    assert.deepEqual(extractDeterministicPurchaseLinesForTemplate(text,DETAILED_TEMPLATE),d.purchaseLines);
    assert.equal(shouldRunDeepInsight({...d,extractionMetadata:{deterministicTemplateId:DETAILED_TEMPLATE}}),false);
  }
  assert.deepEqual(parse(lesReceipt).result.documents[0].purchaseLines,parse(lesReordered).result.documents[0].purchaseLines.map((line,i)=>({...line,evidence:{...line.evidence,raw:parse(lesReceipt).result.documents[0].purchaseLines[i].evidence.raw}})));
});
test("unknown, percent-discount, net-price and mileage layouts are not forced into product receipts",()=>{
  for(const text of ["Óþekkt skjal", "Seljandi: Gervi\nKílómetragjald\nBílnúmer Km Taxti Samtals\nTEST 100 6 600",
    lesReceipt.replace("Afsl.m/vsk","Afsl.%"),lesReceipt.replace("Verð Magn","Verð án VSK Magn")]) {
    assert.equal(tryParseStructuredReceipt({pages:[text]}),null);
  }
});
test("missing or contradictory seller evidence stays REVIEW and never adopts buyer identity",()=>{
  for(const text of [lesReceipt.replace("Seljandi: Gerviverslun LES ehf.\n", ""),lesReceipt.replace("Seljandi:","Kaupandi:"),lesReceipt.replace("Kaupandi: Gervikaupandi ehf.","Seljandi: Ósamræmd gervisala ehf.")]) {
    const d=parse(text).result.documents[0];assert.equal(d.merchantName,null);assert.equal(d.documentRole,"REVIEW");assert.ok(d.localReadingEvidence.issues.includes("LES_ISSUER"));
  }
});
test("legacy issuer may appear after table in extracted PDF order",()=>{
  const text=olisReceipt.replace("Olís ehf.\n", "")+"\nOlís Bls.\n";
  const d=parse(text).result.documents[0];
  assert.equal(d.merchantName,"Olís");assert.equal(d.documentRole,"BOOKABLE");
});
test("receipt numbers are scoped to supplier when reading a mixed-supplier bundle",()=>{
  const other=lesReceipt.replace("Gerviverslun LES ehf.","Önnur sala ehf.");
  const mixed=tryParseStructuredReceipt({pages:[lesReceipt,other]})!;
  assert.ok(mixed.result.documents.every(d=>d.documentRole==="BOOKABLE"));
  const repeated=tryParseStructuredReceipt({pages:[lesReceipt,lesReceipt]})!;
  assert.ok(repeated.result.documents.every(d=>d.localReadingEvidence.issues.includes("LES_DUPLICATE")));
  const withOlis=tryParseStructuredReceipt({pages:[olisReceipt,lesReceipt]})!;
  assert.equal(withOlis.templateId,DETAILED_TEMPLATE);
  assert.equal(withOlis.result.documents[1].merchantName,"Gerviverslun LES ehf.");
});
test("shared mismatch evidence preserves printed and derived values with precise reasons",()=>{
  const d=parse(lesMismatch).result.documents[0];
  assert.equal(d.documentRole,"REVIEW");assert.equal(d.localReadingEvidence.printedTotals?.discountIncludingVat,875);
  assert.equal(d.localReadingEvidence.derived.lineSums?.discountIncludingVat,874);
  assert.ok(d.localReadingEvidence.issueDetails.some(x=>x.message.includes("Afsláttur")));
  const mixed=parse(lesMixedVat).result.documents[0];
  assert.equal(mixed.purchaseLines[0].evidence.vatAmount,59.26);assert.equal(mixed.purchaseLines[1].evidence.vatAmount,3493.94);
  assert.equal(mixed.purchaseLines[0].evidence.vatRate,null);
});
test("shared evidence UI supports new sellers and historical olisDocuments without mutation",()=>{
  const result=parse(lesReordered).result;
  const value=makeReadingDiagnostic({startedAt:Date.now(),method:"LOCAL",template:DETAILED_TEMPLATE,reason:null,sourceHash:"synthetic",uploads:0,calls:0},"READ",result);
  const html=renderToStaticMarkup(createElement(ReceiptReadingDiagnostic,{value,sourceText:null,currentAiMode:"OFF"}));
  assert.match(html,/Lesin gögn og sannprófun/);assert.match(html,/Önnur gerviverslun/);assert.match(html,/06.10.2026/);assert.doesNotMatch(html,/Olís/);
  const old=parse(olisReceipt).result.documents[0];
  const legacy={olisDocuments:[{pageNumber:1,receiptNumber:old.receiptNumber,documentRole:old.documentRole,evidence:{parser:"OLIS_DETAILED_RECEIPT_V1",rawDate:"13.10.2026",validation:"RECONCILED",issues:[]},lines:old.purchaseLines}]};
  const before=JSON.stringify(legacy);
  const legacyHtml=renderToStaticMarkup(createElement(ReceiptReadingDiagnostic,{value:legacy,sourceText:null,currentAiMode:"OFF"}));
  assert.match(legacyHtml,/Olís/);assert.match(legacyHtml,/13.10.2026/);assert.match(legacyHtml,/59,26/);assert.equal(JSON.stringify(legacy),before);
});
test("shared PDF extraction preserves alternate layout, dates and seller evidence",async()=>{
  for(const text of [lesReceipt,lesReordered,lesMismatch]) {
    const pages=await extractTextPagesFromPdfBuffer(syntheticOlisPdf([text]));
    const d=tryParseStructuredReceipt({pages})!.result.documents[0];
    assert.equal(d.documentRole,parse(text).result.documents[0].documentRole);assert.equal(d.date,"2026-10-06");
  }
});
test("KM-01 can reuse scalar arithmetic without a product or VAT model",()=>{
  const km=parseIcelandicNumber("125,5")!,rate=parseIcelandicNumber("6,00")!,printed=parseIcelandicNumber("753,00")!;
  assert.equal(comparePrintedValue(printed,km*rate).matches,true);
  assert.equal(comparePrintedValue(754,km*rate).matches,false);
});
