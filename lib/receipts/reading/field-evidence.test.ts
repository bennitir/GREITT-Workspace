import assert from "node:assert/strict";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { readFieldEvidence, hasUnknownReceiptAmount } from "./field-evidence";
import { labelledDiscountInvoice, separatedHeaderInvoice } from "../fixtures/les02";
import { makeReadingDiagnostic } from "../reading-diagnostic";
import ReceiptReadingDiagnostic from "../../../components/ReceiptReadingDiagnostic";
import { extractTextPagesFromPdfBuffer } from "../../core/pdf-text";
import { syntheticOlisPdf } from "../fixtures/olis01-pdf";

test("partial labels reuse scalar readers independent of seller and company identity", () => {
  for (const seller of ["Gerviverslun ehf.", "Annar seljandi"]) {
    const r = readFieldEvidence(labelledDiscountInvoice.replace("Gerviverslun ehf.", seller));
    assert.equal(r.fields.number.value, "TEST-0997");
    assert.equal(r.fields.bookingDate.value, "2026-07-03");
    assert.equal(r.fields.date.value, null); // never silently reclassify booking date
    assert.equal(r.fields.dueDate.value, "2026-07-06");
    assert.equal(r.fields.total.value, 90000);
    assert.equal(r.fields.subtotal.value, 80646);
    assert.equal(r.fields.discount.value, 8065);
    assert.equal(r.fields.vat.value, 17419);
    assert.equal(r.derived?.derived, 90000);
    assert.equal(r.fields.total.candidates[0].line, 10);
    assert.match(r.limitations.join(" "), /Prósentuafsláttur/);
    assert.equal("bookingEntries" in r, false);
  }
});
test("separated headers are not guessed; dated payable total survives missing fields", () => {
  const r = readFieldEvidence(separatedHeaderInvoice);
  assert.equal(r.fields.total.value, 68402);
  assert.equal(r.fields.date.value, null);
  assert.equal(r.fields.number.value, null);
  assert.equal(r.fields.vat.value, null);
});
test("ambiguity, malformed numbers, missing and real zero remain distinct", () => {
  const r = readFieldEvidence("Samtals með VSK 0 kr.\nVSK 1.234 kr.\nVSK 2.345 kr.\nSamtals án VSK 12.34 kr.");
  assert.equal(r.fields.total.value, 0);
  assert.equal(r.fields.vat.status, "AMBIGUOUS"); assert.equal(r.fields.vat.candidates.length, 2);
  assert.equal(r.fields.vat.value, null); assert.equal(r.fields.subtotal.status, "MISSING");
  assert.equal(readFieldEvidence("óþekkt skjal 100").fields.total.value, null);
  assert.equal(readFieldEvidence("").textExtracted, false);
});
test("dates use aliases without substituting due date or statement periods", () => {
  for (const date of ["31.1.2025", "31/01/2025", "2025-01-31"]) {
    const r = readFieldEvidence(`Reikningsdagsetning ${date}\nEindagi 24.2.2025`);
    assert.equal(r.fields.date.value, "2025-01-31");
  }
  assert.equal(readFieldEvidence("Reikningsdagur 31.2.2025\nTímabil 1.1.2025 31.1.2025").fields.date.value, null);
});
test("arithmetic mismatch is visible without changing any printed amount", () => {
  const r = readFieldEvidence(labelledDiscountInvoice.replace("90.000", "91.000"));
  assert.equal(r.derived?.matches, false); assert.equal(r.derived?.difference, 1000);
  assert.equal(r.fields.total.value, 91000); assert.equal(r.fields.subtotal.value, 80646);
});
test("blocked reading retains field provenance in serializable diagnostic and old results render without mutation", () => {
  const evidence = readFieldEvidence(labelledDiscountInvoice);
  const diagnostic = makeReadingDiagnostic({startedAt:Date.now(),method:"LOCAL",template:null,reason:"UNSUPPORTED_LAYOUT",sourceHash:"synthetic",uploads:0,calls:0,fieldEvidence:evidence},"AI_OFF");
  assert.deepEqual(JSON.parse(JSON.stringify(diagnostic)).fieldEvidence, evidence);
  assert.equal(diagnostic.calls,0); assert.equal(diagnostic.uploads,0);
  for(const value of [diagnostic,{state:"AI_OFF",found:{total:false}}]) {
    const before=JSON.stringify(value);
    const html=renderToStaticMarkup(createElement(ReceiptReadingDiagnostic,{value,sourceText:labelledDiscountInvoice,currentAiMode:"OFF"}));
    assert.match(html,/03.07.2026/);assert.match(html,/90\.000/);assert.match(html,/Textalína/);
    assert.equal(JSON.stringify(value),before);
  }
});
test("unknown zero display never hides a real read zero or booked/manual amount",()=>{
  const base={amount:0,aiAmount:null,status:"NEW",documentCount:0,entryCount:0,readingDiagnostic:{state:"AI_OFF"}};
  assert.equal(hasUnknownReceiptAmount(base),true);
  for(const change of [{aiAmount:0},{status:"APPROVED"},{documentCount:1},{entryCount:1},{amount:100},{readingDiagnostic:{state:"READ"}}]) assert.equal(hasUnknownReceiptAmount({...base,...change}),false);
});
test("PDF text extraction and interpretation are independently reproducible",async()=>{
  const pages=await extractTextPagesFromPdfBuffer(syntheticOlisPdf([labelledDiscountInvoice]));
  assert.ok(pages[0].includes("Samtals með VSK"));
  assert.equal(readFieldEvidence(pages[0]).fields.total.value,90000);
});
