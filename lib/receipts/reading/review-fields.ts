import { parseDocumentDate, parseIcelandicNumber } from "./core";
import type { FieldEvidence } from "./field-evidence";
import { planConfirmation } from "./confirmation";
import type { LearnableField } from "./knowledge";

export const fieldLabels={
  seller:"Seljandi",buyer:"Kaupandi",issuer:"Útgefandi",other:"Annar aðili",
  number:"Reiknings-/kvittunarnúmer",transactionDate:"Viðskiptadagur",date:"Reikningsdagur",bookingDate:"Bókunardagur",dueDate:"Eindagi",
  subtotal:"Prentað án VSK",discount:"Afsláttur",net:"Nettó",vat:"VSK",total:"Heild"
};
export type ReviewKey=keyof typeof fieldLabels;
export type ReviewValues=Partial<Record<ReviewKey,string>>;
export const reviewKeys=Object.keys(fieldLabels) as ReviewKey[];
export const isDate=(key:ReviewKey)=>["date","transactionDate","bookingDate","dueDate"].includes(key);
export const isMoney=(key:ReviewKey)=>["subtotal","discount","net","vat","total"].includes(key);
type Saved={receiptNumber:string|null;date:Date|null;merchantName:string|null;amount:number;aiAmount:number|null;aiDate:Date|null};
const money=(n:number)=>n.toLocaleString("is-IS",{maximumFractionDigits:4});

export function protectedFields(saved:Saved):ReviewValues {
  const fields:ReviewValues={};
  if(saved.receiptNumber!==null) fields.number=saved.receiptNumber;
  if(saved.date) fields.date=saved.date.toISOString().slice(0,10);
  if(saved.merchantName!==null) fields.seller=saved.merchantName;
  if(saved.amount!==0 || saved.aiAmount!=null) fields.total=money(saved.amount || saved.aiAmount || 0);
  return fields;
}
export function reviewDefaults(evidence:FieldEvidence,saved:Saved,draft:ReviewValues={}):ReviewValues {
  const fields:ReviewValues={seller:"",number:"",date:"",total:""};
  for(const key of reviewKeys) {
    const f=key==="net"?null:evidence.fields[key];
    const value=key==="net"?evidence.amounts?.net ?? evidence.fields.printedNet?.value:f?.status==="SUPPORTED"?f.value:null;
    if(value!=null) fields[key]=typeof value==="number"?money(value):value;
  }
  return {...fields,...draft,...protectedFields(saved)};
}

export function planReview(evidence:FieldEvidence,saved:Saved,inputs:ReviewValues,source:string) {
  const original=reviewDefaults(evidence,saved);
  const locked=protectedFields(saved);
  const learning:Partial<Record<LearnableField,ReturnType<typeof planConfirmation>>>={};
  const data:{receiptNumber?:string;date?:Date;merchantName?:string;amount?:number}={};
  const values:ReviewValues={};
  const corrections:ReviewValues={};
  for(const key of reviewKeys) {
    if(original[key]===undefined) continue;
    const input=inputs[key];
    if(typeof input!=="string" || input.length>250) throw new Error("Reiti vantar eða gildi er of langt.");
    const raw=input.trim();
    if(locked[key]!==undefined) {
      if((isDate(key)?parseDocumentDate(input):input)!==locked[key]) throw new Error("Skráð gildi hefur forgang.");
      values[key]=input;
      continue;
    }
    let value=raw;
    if(raw && isDate(key)) {
      const date=parseDocumentDate(raw);
      if(!date) throw new Error("Ógild dagsetning.");
      value=date;
    }
    if(raw && isMoney(key)) {
      const amount=parseIcelandicNumber(raw);
      if(amount===null) throw new Error("Ógild fjárhæð.");
      value=money(amount);
      if(key==="total") data.amount=amount;
    }
    if(raw && key==="seller") data.merchantName=raw;
    if(raw && (key==="number" || key==="date")) {
      const plan=planConfirmation(evidence,source,saved,key,value);
      Object.assign(data,plan.data);
      learning[key]=plan;
    }
    values[key]=value;
    if(original[key]!==value) corrections[key]=value;
  }
  return {data,values,corrections,learning};
}
