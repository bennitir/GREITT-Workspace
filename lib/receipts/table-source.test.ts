import assert from "node:assert/strict";
import test from "node:test";
import * as XLSX from "xlsx";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { readTableSource } from "./table-reader";
import { validateReceiptUpload } from "./file-content";
import { deriveTableRow, detectMapping, tableDate, tableNumber, validateMapping } from "./table-source";
import { assertTableDraft, tableRowFingerprint, tableRows, type TableRowEvidence } from "./table-workflow";

const csv=(s:string)=>readTableSource("source.csv",Buffer.from(s));
function workbook(rows:unknown[][], mutate?:(sheet:XLSX.WorkSheet)=>void) {
  const book=XLSX.utils.book_new(),sheet=XLSX.utils.aoa_to_sheet(rows);mutate?.(sheet);XLSX.utils.book_append_sheet(book,sheet,"Source");
  return XLSX.write(book,{bookType:"xlsx",type:"buffer",compression:true}) as Buffer;
}
test("XLSX preserves typed raw numbers, formatted values, formulas and leading zeros",()=>{
  const bytes=workbook([["Dagsetning","Lýsing","Upphæð","Tilvísun"],[46360,"Texti",5395.51,"0012"]],s=>{s.C3={t:"n",v:11,f:"SUM(C2)"};s["!ref"]="A1:D3";});
  const before=Buffer.from(bytes),source=readTableSource("source.xlsx",bytes);
  assert.deepEqual(source.mapping.columns,{date:0,description:1,amount:2,reference:3});
  assert.equal(source.sheets[0].rows[1].cells[2].value,5395.51);
  assert.equal(source.sheets[0].rows[1].cells[3].value,"0012");
  assert.equal(source.sheets[0].rows[2].cells[2].formula,"SUM(C2)");
  assert.equal(deriveTableRow(source,source.sheets[0].rows[2]).amount,null);
  assert.deepEqual(bytes,before);
});
test("CSV separator detection respects quoted delimiters, quotes and multiline fields",()=>{
  const s=csv('Dagsetning;Lýsing;Upphæð\r\n2026-12-01;"Texti, með ; og ""gæsalöppum""\nönnur lína";"1.234,56"');
  assert.equal(s.sheets[0].rows.length,2);assert.equal(deriveTableRow(s,s.sheets[0].rows[1]).amount,1234.56);
  assert.equal(s.sheets[0].rows[1].cells[1].value,'Texti, með ; og "gæsalöppum"\nönnur lína');
  assert.throws(()=>csv('A;B\n"unterminated;1'));
});
test("CSV retains formula-like strings as inert literal text",()=>{
  const s=csv('Lýsing,Upphæð\n=1+2,12');assert.equal(s.sheets[0].rows[1].cells[0].value,'=1+2');
});
test("invalid encodings, renamed files, MIME mismatches and oversize inputs fail closed",()=>{
  assert.throws(()=>readTableSource("a.csv",Buffer.from([0xff,0xfe,0x41])));
  assert.throws(()=>csv('<script>alert(1)</script>,2'));
  assert.throws(()=>readTableSource("a.xlsx",Buffer.from("PK\x03\x04not a workbook")));
  const b=workbook([["A","B"],[1,2]]);
  assert.throws(()=>validateReceiptUpload({name:"a.xlsx",size:b.length,type:"text/html"},b));
  assert.throws(()=>validateReceiptUpload({name:"a.xlsx",size:b.length-1,type:""},b));
  assert.throws(()=>readTableSource("a.csv",new Uint8Array(3*1024*1024+1)));
});
test("XLSX resource bounds reject huge sheet ranges and external relationships",()=>{
  const huge=workbook([[1]],s=>{s["!ref"]="A1:A10001";});assert.throws(()=>readTableSource("a.xlsx",huge));
  const linked=workbook([["Link"]],s=>{s.A1.l={Target:"https://example.invalid/external"};});assert.throws(()=>readTableSource("a.xlsx",linked));
});
test("locale and date parsing reject ambiguous or impossible values",()=>{
  const c=(value:string|number)=>({address:"A1",type:typeof value==="number"?"n":"s",value});
  assert.equal(tableNumber(c("1.234,56"),"IS"),1234.56);assert.equal(tableNumber(c("1,234.56"),"IS"),null);
  assert.equal(tableNumber(c(""),"IS"),null);assert.equal(tableNumber(c(0),"IS"),0);
  assert.equal(tableDate(c("31.02.2026"),false),null);assert.equal(tableDate(c(60),false),null);
  assert.equal(tableDate(c(61),false),"1900-03-01");assert.equal(tableDate(c(1),true),"1904-01-02");
});
test("mapping detection scans title rows; duplicate headers remain unassigned",()=>{
  const s=csv('Yfirlit;;\nDagsetning;Lýsing;Upphæð\n2026-12-01;Kostnaður;12');assert.equal(s.mapping.header,2);validateMapping(s,s.mapping);
  assert.throws(()=>validateMapping(s,{...s.mapping,columns:{description:0,amount:0}}));
  assert.throws(()=>validateMapping(s,{...s.mapping,sheet:"0" as unknown as number}));
  assert.throws(()=>validateMapping(s,{...s.mapping,header:1.5}));
  const duplicate=csv('Lýsing;Upphæð;Upphæð\nx;1;2');assert.equal(detectMapping(duplicate.sheets).columns.amount,undefined);
});
test("debit minus credit is derived without changing source cells; invalid numbers do not become zero",()=>{
  const s=csv('Lýsing;Debet;Kredit\na;100;40\nb;óljóst;40');
  assert.equal(deriveTableRow(s,s.sheets[0].rows[1]).amount,60);
  assert.equal(s.sheets[0].rows[1].cells[1].value,"100");
  assert.equal(deriveTableRow(s,s.sheets[0].rows[2]).amount,null);
});
test("movement classification uses labels, not amount sign",()=>{
  const s=csv('Lýsing;Upphæð;Tegund;Aðgerð\nReikningur;-12;Álagning;Breyting\nGreiðsla;12;Greiðsla;\nGreiðsla;-12;Greiðsla;\nSamtals;12;;');
  assert.deepEqual(tableRows(s).map(r=>deriveTableRow(s,r).kind),["CORRECTION","PAYMENT","PAYMENT","BALANCE"]);
});
test("cross-report row identity survives row/column reorder and includes all original values",()=>{
  const a=csv('Dagsetning;Lýsing;Upphæð;Tilvísun\n2026-12-01;x;12;001');
  const b=csv('Tilvísun;Upphæð;Lýsing;Dagsetning\n001;12;x;2026-12-01');
  assert.equal(tableRowFingerprint(a,tableRows(a)[0]),tableRowFingerprint(b,tableRows(b)[0]));
  b.sheets[0].rows[1].cells[0].value="002";assert.notEqual(tableRowFingerprint(a,tableRows(a)[0]),tableRowFingerprint(b,tableRows(b)[0]));
});
test("draft validation never silently rounds or guesses missing values",()=>{
  const source=csv('Dagsetning;Lýsing;Upphæð\n2026-12-01;x;12,49');const row=tableRows(source)[0];
  const evidence={version:"TABLE_ROW_V1",sourceHash:"x",sheet:"CSV",row:2,mapping:source.mapping,raw:row,derived:deriveTableRow(source,row),kind:"COST"} as TableRowEvidence;
  const draft={kind:"COST" as const,amount:12,date:"2026-12-01",description:"x",debitAccount:"4000",creditAccount:"2000",reason:""};
  assert.throws(()=>assertTableDraft(draft,evidence));assert.doesNotThrow(()=>assertTableDraft({...draft,reason:"Staðfest námundun"},evidence));
  assert.throws(()=>assertTableDraft({...draft,amount:12.49,reason:"x"},evidence));
  assert.equal(evidence.derived.amount,12.49);
});
test("owner-provided workbook: read only, generic mapping, twenty independent source rows",{skip:!process.env.GLOGGT_TABLE_REFERENCE_FILE},()=>{
  const path=process.env.GLOGGT_TABLE_REFERENCE_FILE!;const before=readFileSync(path);const hash=createHash("sha256").update(before).digest("hex");
  const s=readTableSource(path,before);validateMapping(s,s.mapping);
  assert.equal(s.mapping.header,1);assert.equal(s.mapping.columns.amount,8);assert.equal(tableRows(s).length,20);
  assert.equal(deriveTableRow(s,tableRows(s)[3]).amount,30531);
  assert.equal(deriveTableRow(s,tableRows(s)[6]).kind,"CORRECTION");
  assert.equal(createHash("sha256").update(readFileSync(path)).digest("hex"),hash);
});
