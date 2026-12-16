import test from "node:test";
import assert from "node:assert/strict";
import { readFieldEvidence } from "./field-evidence";
import { reviewDefaults, planReview } from "./review-fields";
import { labelledDiscountInvoice } from "../fixtures/les02";
import { readFileSync } from "node:fs";

const source=labelledDiscountInvoice+"\nReikningsdagur 2.7.2026";
const evidence=readFieldEvidence(source);
const saved={receiptNumber:null,date:null,merchantName:null,amount:0,aiAmount:null,aiDate:null};
test("one review consumes all supported values and only the changed field is corrected",()=>{
 const values=reviewDefaults(evidence,saved);
 assert.equal(values.number,"TEST-0997");
 assert.equal(values.date,"2026-07-02");
 assert.equal(values.total,"90.000");
 const plan=planReview(evidence,saved,{...values,number:"NEW-01"},source);
 assert.equal(plan.data.receiptNumber,"NEW-01");
 assert.equal(plan.data.date?.toISOString().slice(0,10),"2026-07-02");
 assert.equal(plan.learning.number?.kind,"CORRECTED");
 assert.equal(plan.learning.date?.kind,"ACCEPTED");
 assert.equal(evidence.fields.number.value,"TEST-0997");
 assert.equal("entries" in plan.data,false);
});
test("manual work takes precedence and cannot be replaced by posted suggestions",()=>{
 const prior={...saved,receiptNumber:"MAN-443",date:new Date("2025-04-05"),amount:123};
 const fields=reviewDefaults(evidence,prior);
 assert.equal(fields.number,"MAN-443");
 assert.equal(fields.date,"2025-04-05");
 assert.equal(fields.total,"123");
 const plan=planReview(evidence,prior,fields,source);
 assert.equal(plan.data.receiptNumber,undefined);
 assert.equal(plan.data.date,undefined);
 assert.equal(plan.data.amount,undefined);
 assert.deepEqual(plan.learning,{});
 assert.throws(()=>planReview(evidence,prior,{...fields,number:"FORGED-1"},source));
});
test("missing date stays empty and an unconfirmed draft is not a source of truth",()=>{
 const partial=readFieldEvidence(labelledDiscountInvoice);
 const fields=reviewDefaults(partial,saved);
 assert.equal(fields.date,"");
 assert.equal(fields.bookingDate,"2026-07-03");
 assert.equal(planReview(partial,saved,fields,labelledDiscountInvoice).data.date,undefined);
 assert.throws(()=>planReview(partial,saved,{...fields,date:"2026-02-31"},labelledDiscountInvoice));
});
test("no per-field action and review retains the existing authorization boundary",()=>{
 const actions=readFileSync("app/actions/receiptActions.ts","utf8");
 const review=actions.slice(actions.indexOf("export async function markReceiptReviewed("),actions.indexOf("export async function markReceiptNeedsAttention("));
 assert.match(review,/requireActiveCompanyReviewBookkeepingAccess/);
 assert.match(review,/reviewReadingFields/);
 const page=readFileSync("app/fylgiskjol/[id]/page.tsx","utf8");
 assert.doesNotMatch(page,/confirmReadingField|Skrá reikningsnúmer|Skrá reikningsdag/);
 assert.match(page,/markReceiptReviewed/);
});
