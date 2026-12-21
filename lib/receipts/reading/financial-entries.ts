import { financialRole, type FinancialDocument } from "./financial";
type Entry = {account:string,text:string,debit:number,credit:number};
type History = {companyId:number,id:number,voucherNumber:number|null,bookingEntries:Entry[],totalAmount:number|null};
type Account = {number:string,type:string,isActive:boolean,companyId:number};
export const liability=["SHORT_TERM_LIABILITY","LONG_TERM_LIABILITY","ACCOUNTS_PAYABLE"];

// Only explicit financial roles survive the transition from old amounts to new.
// A payment account, even if unanimous, never proves settlement of a new notice.
export function financialEntries(companyId:number,d:FinancialDocument,principal:string|null,accounts:Account[],history:History[]){
  const entries:(Entry & {entryRole:string})[]=[];
  const sources=new Set<number>();
  // Both mileage accounts are selected by the bookkeeper.
  if(d.financialEvidence.mileage)return {entries,sources:[]};
  const credit=d.documentType==="CREDIT_NOTE";
  if(d.documentRole!=="BOOKABLE"||d.financialEvidence.issues.length||d.loanInfo&&!principal)return {entries,sources:[]};
  const active=(number:string)=>accounts.find(a=>a.companyId===companyId&&a.isActive&&a.number===number);
  const eligible=history.filter(h=>h.companyId===companyId&&h.voucherNumber!=null&&h.totalAmount&&h.totalAmount>0&&
    h.bookingEntries.every(e=>e.debit>=0&&e.credit>=0&&!(e.debit&&e.credit))&&
    (["debit","credit"] as const).every(k=>Math.abs(h.bookingEntries.reduce((n,e)=>n+e[k],0)-h.totalAmount!)<0.001));
  function consensus(matches:(e:Entry)=>boolean,types:string[]){
    const rows=eligible.flatMap(h=>h.bookingEntries.filter(matches).map(e=>({id:h.id,number:e.account})));
    const number=rows[0]?.number;
    if(!number||rows.some(r=>r.number!==number)||!types.includes(active(number)?.type??""))return null;
    rows.forEach(r=>sources.add(r.id));
    return number;
  }
  for(const part of d.financialEvidence.parts){
    if(!part.amount)continue;
    const base=part.role==="principal";
    const types=part.role==="withholding"||part.role==="vat"?liability:["EXPENSE","FINANCE_EXPENSE","OPERATING_EXPENSE"];
    const account=base?(principal&&liability.includes(active(principal)?.type??"")?principal:null)
      :consensus(e=>e.debit>0&&financialRole(e.text)===part.role,types);
    if(!account)continue;
    entries.push({account,text:part.label,entryRole:base?"LOAN_PRINCIPAL":part.role.toUpperCase(),
      debit:credit?0:Math.abs(part.amount),credit:credit?Math.abs(part.amount):0});
  }
  if(!d.loanInfo&&entries.length&&d.totalAmount){
    const roles=d.financialEvidence.parts.filter(p=>p.amount).map(p=>p.role).sort().join(",");
    const same=eligible.filter(h=>h.bookingEntries.filter(e=>e.debit).map(e=>financialRole(e.text)).sort().join(",")===roles);
    const offsets=same.map(h=>h.bookingEntries.filter(e=>e.credit===h.totalAmount));
    const account=offsets[0]?.[0]?.account;
    if(account&&entries.length===d.financialEvidence.parts.filter(p=>p.amount).length&&
      offsets.every(o=>o.length===1&&o[0].account===account)&&!entries.some(e=>e.account===account)
      &&["ACCOUNTS_PAYABLE","SHORT_TERM_LIABILITY"].includes(active(account)?.type??"")){
      entries.push({account,text:credit?"Leiðrétting kröfu":"Skattkrafa",entryRole:"LIABILITY",
        debit:credit?Math.abs(d.totalAmount):0,credit:credit?0:d.totalAmount});
      same.forEach(h=>sources.add(h.id));
    }
  }
  return {entries,sources:[...sources]};
}

