import test from "node:test";
import assert from "node:assert/strict";
import { extractPdfPositions } from "../../core/pdf-text";
import { syntheticOlisPdf } from "../fixtures/olis01-pdf";
import { separatedHeaderInvoice } from "../fixtures/les02";
import { readFieldEvidence } from "./field-evidence";

const cell = (str: string, x: number, y: number) => ({str,x,y,width:50,height:10});
test("complete label block retains both line references, incomplete block stays unknown",()=>{
  const r=readFieldEvidence(separatedHeaderInvoice.replace("GERVI","GERVI\nP-55"));
  assert.equal(r.fields.number.value,"TEST-004031195");
  assert.equal(r.fields.date.value,"2025-01-31");
  assert.equal(r.fields.date.candidates[0].labelLine,4);
  assert.equal(r.fields.date.candidates[0].line,9);
  assert.equal(readFieldEvidence(separatedHeaderInvoice).fields.number.value,null);
});
test("PDF coordinates and source pages survive serialization without cross-page pairing",async()=>{
  const pages=await extractPdfPositions(syntheticOlisPdf(["Reikningsnúmer","A-42\nEindagi 2.1.2026"]));
  const r=readFieldEvidence("",pages);
  assert.equal(r.fields.number.value,null);
  assert.equal(r.fields.dueDate.candidates[0].page,2);
  assert.equal(JSON.parse(JSON.stringify(r)).layout.pages[0][0].x,24);
});
test("shuffled columns, aligned values and unrelated left block",()=>{
  const r=readFieldEvidence("",[[cell("3.2.2026",300,90),cell("Reikningsnúmer",150,100),
    cell("Óskylt",10,100),cell("Eindagi",300,100),cell("A-7",150,90)]]);
  assert.equal(r.fields.number.value,"A-7");
  assert.equal(r.fields.dueDate.value,"2026-02-03");
  assert.ok(r.layout.blocks.length);
});
test("unknown parties and competing issuers stay separate",()=>{
  const r=readFieldEvidence("Seljandi: Gervifoss ehf.\nKaupandi: Dæmi B\nÞjónustuaðili: Dæmi C\nSeljandi: Dæmi D");
  assert.equal(r.fields.seller.status,"AMBIGUOUS");
  assert.equal(r.fields.buyer.value,"Dæmi B");
  assert.equal(r.fields.other.value,"Dæmi C");
});
test("table preserves column order, line VAT is not document VAT",()=>{
  const r=readFieldEvidence("",[[cell("VSK",150,100),cell("Lýsing",10,100),cell("Magn",260,100),
    cell("Vara",10,86),cell("240",150,86),cell("2",260,86)]]);
  assert.deepEqual(r.layout.tables[0].headers,["Lýsing","VSK","Magn"]);
  assert.deepEqual(r.layout.tables[0].rows[0],["Vara","240","2"]);
  assert.equal(r.fields.vat.value,null);
});
test("same-row pairs survive reordered PDF runs and conflicts",()=>{
  const r=readFieldEvidence("",[[cell("1.000",310,80),cell("Til greiðslu",150,80),cell("A",10,80)],
    [cell("Til greiðslu 2.000",10,100)]]);
  assert.equal(r.fields.total.status,"AMBIGUOUS");
  assert.deepEqual(r.fields.total.candidates.map(c=>c.page),[1,2]);
});
test("unlabelled company and counterparty blocks are hints only",()=>{
  const r=readFieldEvidence("",[[cell("Nýbúð ehf.",300,320),cell("Kt. GERVI",300,308),
    cell("VSK númer: TEST",300,296),cell("Gervikaupandi",10,240),cell("Reikningsnúmer",250,240),
    cell("X-1",350,240),cell("Kt. TEST",10,226)]]);
  assert.equal(r.fields.seller.value,null);
  assert.equal(r.fields.buyer.value,null);
  assert.deepEqual(r.layout.parties.map(p=>p.name),["Nýbúð ehf.","Gervikaupandi"]);
});
test("unnamed leading table cells retain party and description",()=>{
  const r=readFieldEvidence("",[[cell("VSK",200,100),cell("Upphæð",300,100),
    cell("Próf, Kennitala: TEST",10,86),cell("Vara",90,86),cell("20",200,86),cell("120",300,86)]]);
  assert.match(r.layout.tables[0].rows[0][0],/Próf.*Vara/);
  assert.equal(r.layout.parties[0].name,"Próf");
  assert.equal(r.fields.seller.value,null);
});
test("partial totals from separate pages never produce one arithmetic check",()=>{
  const r=readFieldEvidence("",[[cell("Samtals án VSK 100",10,90),cell("Afsláttur án VSK 10",10,70)],
    [cell("VSK 20",10,90),cell("Samtals með VSK 110",10,70)]]);
  assert.equal(r.derived,null);
});
test("a distant value or a different field cannot become an unnamed party",()=>{
  const r=readFieldEvidence("",[[cell("Seljandi",10,300),cell("Kaupandi: B",200,300),cell("C",10,100)]]);
  assert.equal(r.fields.seller.value,null);
  assert.equal(r.fields.buyer.value,"B");
});
