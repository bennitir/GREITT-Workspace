/** Reproducible, offline. The four fields are seller, number, document date and gross.
 * null means no unambiguous value is expected. Missing answers count separately. */
import {performance} from "node:perf_hooks";
import {holdout} from "../../lib/receipts/fixtures/les05-holdout";
import {freeLines,freeUnits} from "../../lib/receipts/fixtures/les05";
import {lesReceipt,lesReordered} from "../../lib/receipts/fixtures/les01";
import {practiceA,practiceB} from "../../lib/receipts/fixtures/les04";
import {readFieldEvidence} from "../../lib/receipts/reading/field-evidence";
import {tryParseStructuredReceipt} from "../../lib/receipts/reading/detailed-reader";
import {syntheticOlisPdf} from "../../lib/receipts/fixtures/olis01-pdf";
import {extractPdfPositions,extractTextPagesFromPdfBuffer} from "../../lib/core/pdf-text";

type Sample=readonly [string,string|null,string|null,string|null,number|null];
const known:Sample[]=[
 [lesReceipt,"Gerviverslun LES ehf.","LES01-A","2026-10-06",2826],
 [lesReordered,"Önnur gerviverslun ehf.","LES01-B","2026-10-06",2826],
 [practiceA,"Gervibúð A","TRAIN-01","2024-02-29",null],
 [practiceB,"Tilbúningur B","B-008","2025-12-31",null],
 [freeLines,"Gervisala F","TEST-F40","2026-09-28",1664],
 [freeUnits,"Gervisala F","TEST-F40","2026-09-28",1664]
];

async function measure(group:string,rows:readonly Sample[]) {
  let full=0,partial=0,none=0,correct=0,expected=0,wrong=0,missing=0,structured=0;
  const ms:number[]=[];
  for(const [text,...truth] of rows) {
    const buffer=syntheticOlisPdf([text]);
    const start=performance.now();
    const pages=await extractTextPagesFromPdfBuffer(buffer);
    const d=tryParseStructuredReceipt({pages})?.result.documents[0];
    const f=d?null:readFieldEvidence(pages.join("\n"),await extractPdfPositions(buffer)).fields;
    const predictions=d?[d.merchantName,d.receiptNumber,d.date,d.totalAmount]:
      [f!.seller.value,f!.number.value,f!.date.value??f!.transactionDate.value,f!.total.value];
    ms.push(+(performance.now()-start).toFixed(1));
    if(d?.documentRole==="BOOKABLE") structured++;
    let hits=0;
    truth.forEach((value,i)=>{
      if(value!==null) expected++;
      if(predictions[i]!=null) {
        if(predictions[i]===value) hits++;
        else wrong++;
      } else if(value!==null) missing++;
    });
    correct+=hits;
    if(hits===4) full++;
    else if(hits) partial++;
    else none++;
  }
  console.log({group,n:rows.length,full,partial,none,structured,correct,expected,wrong,missing,ms});
}
async function main(){
  await measure("known",known);
  await measure("separate",holdout);
}
main().catch(error=>{console.error(error);process.exitCode=1});
