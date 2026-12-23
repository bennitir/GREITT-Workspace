import { financialRole, type FinancialDocument } from "./financial";
import { ruleRecord } from "../confirmed-rules";
import { isInputVatAccount } from "./booking-draft";
type Entry = {account:string,text:string,debit:number,credit:number};
type History = {companyId:number,id:number,voucherNumber:number|null,bookingEntries:Entry[],totalAmount:number|null,extractionMetadata?:unknown};
type Account = {number:string,type:string,isActive:boolean,companyId:number,entryRole?:string|null};
export const liability=["SHORT_TERM_LIABILITY","LONG_TERM_LIABILITY","ACCOUNTS_PAYABLE"];

// Only explicit financial roles survive the transition from old amounts to new.
// A payment account, even if unanimous, never proves settlement of a new notice.
export type FinancialTarget=Pick<FinancialDocument,"merchantName"|"documentRole"|"documentType"|"financialEvidence"|"totalAmount"|"loanInfo">;
export function financialEntries(companyId:number,d:FinancialTarget,principal:string|null,accounts:Account[],history:History[]){
  const entries:(Entry & {entryRole:string})[]=[];
  const sources=new Set<number>();
  const credit=d.documentType==="CREDIT_NOTE";
  if(d.documentRole!=="BOOKABLE"||d.financialEvidence.issues.length||d.loanInfo&&!principal)return {entries,sources:[]};
  const active=(number:string)=>accounts.find(a=>a.companyId===companyId&&a.isActive&&a.number===number);
  const eligible=history.filter(h=>h.companyId===companyId&&h.voucherNumber!=null&&h.totalAmount&&h.totalAmount>0&&
    h.bookingEntries.every(e=>e.debit>=0&&e.credit>=0&&!(e.debit&&e.credit))&&
    (["debit","credit"] as const).every(k=>Math.abs(h.bookingEntries.reduce((n,e)=>n+e[k],0)-h.totalAmount!)<0.001));
  function consensus(matches:(e:Entry)=>boolean,types:string[],scope=eligible){
    const rows=scope.flatMap(h=>h.bookingEntries.filter(matches).map(e=>({id:h.id,number:e.account})));
    const number=rows[0]?.number;
    if(!number||rows.some(r=>r.number!==number)||!types.includes(active(number)?.type??""))return null;
    rows.forEach(r=>sources.add(r.id));
    return number;
  }
  if(d.financialEvidence.vehicleSettlement){
    const none={entries:[],sources:[]};
    const parts=d.financialEvidence.parts;
    const roles=parts.map(p=>p.role).sort().join(",");
    if(credit||!d.totalAmount||d.totalAmount<=0||!d.financialEvidence.check?.matches||
       parts.some(p=>!["vehicleTax","recyclingFee"].includes(p.role)||p.amount<=0)||
       parts.reduce((s,p)=>s+p.amount,0)!==d.totalAmount)return none;
    const comparable=eligible.filter(h=>h.bookingEntries.filter(e=>e.debit>0)
      .map(e=>financialRole(e.text)).sort().join(",")===roles);
    if(!comparable.length||comparable.some(h=>h.bookingEntries.some(e=>!active(e.account)||isInputVatAccount(active(e.account)!))))return none;
    for(const part of parts){
      const account=consensus(e=>e.debit>0 && financialRole(e.text)===part.role,["EXPENSE","OPERATING_EXPENSE"],comparable);
      if(!account)return none;
      entries.push({account,text:part.label,entryRole:part.role.toUpperCase(),debit:part.amount,credit:0});
    }
    const contra=consensus(e=>e.credit>0,["ACCOUNTS_PAYABLE","SHORT_TERM_LIABILITY"],comparable);
    if(!contra||comparable.some(h=>h.bookingEntries.filter(e=>e.credit>0).length!==1))return none;
    entries.push({account:contra,text:"Mótbókun gjalda · óafstemmt",entryRole:"LIABILITY",debit:0,credit:d.totalAmount});
    return {entries,sources:[...sources]};
  }
  if(d.financialEvidence.vehicleCredit){
    const none={entries:[],sources:[]};
    if(!credit||!d.totalAmount||d.totalAmount>=0||eligible.length!==1||!d.financialEvidence.original||
       d.financialEvidence.check?.matches!==true)return none;
    const source=eligible[0];
    const prior=source.bookingEntries;
    const offsets=prior.filter(e=>e.credit>0);
    const offset=offsets[0];
    const contra=offset && active(offset.account);
    if(offsets.length!==1||!contra||isInputVatAccount(contra)||
       !["ACCOUNTS_PAYABLE","SHORT_TERM_LIABILITY"].includes(contra.type)||
       -d.totalAmount>source.totalAmount! || prior.some(e=>!active(e.account)||isInputVatAccount(active(e.account)!)))return none;
    const totals=new Map<string,number>();
    for(const part of d.financialEvidence.parts){
      if(!["vehicleTax","recyclingFee"].includes(part.role))return none;
      if(!part.amount)continue;
      const matches=prior.filter(e=>e.debit>0 && financialRole(e.text)===part.role);
      const account=consensus(e=>e.debit>0&&financialRole(e.text)===part.role,["EXPENSE","OPERATING_EXPENSE"]);
      const amount=Math.abs(part.amount);
      totals.set(part.role,(totals.get(part.role)??0)+amount);
      if(!account||totals.get(part.role)!>matches.reduce((sum,e)=>sum+e.debit,0))return none;
      entries.push({account,text:part.label,entryRole:part.role.toUpperCase(),debit:0,credit:amount});
    }
    if(entries.reduce((s,e)=>s+e.credit,0)!==-d.totalAmount)return none;
    entries.push({account:contra.number,text:"Niðurfelling kröfu",entryRole:"LIABILITY",debit:-d.totalAmount,credit:0});
    return {entries,sources:[source.id]};
  }
  const fee=d.financialEvidence.mileage;
  if(fee){
    const none={entries:[],sources:[]};
    if(credit||d.financialEvidence.kind!=="CHARGE"||!fee.withoutVat||!d.totalAmount||
      fee.amount!==d.totalAmount||!d.financialEvidence.check?.matches)return none;
    // attachFinancial has already verified the issuer, audit and final revision.
    // A generic expense label or a matching tax authority alone is insufficient.
    const prior=eligible.map(h=>{
      const f=ruleRecord(ruleRecord(ruleRecord(h.extractionMetadata).canonicalExtraction).financialEvidence);
      const m=ruleRecord(f.mileage);
      const plates=Array.isArray(m.lines)&&m.lines.length?m.lines.map(l=>ruleRecord(l).plate):[m.plate];
      return {h,f,m,plates};
    }).filter(({h,f,m})=>f.kind==="CHARGE"&&m.withoutVat===true&&m.amount===h.totalAmount&&
      Array.isArray(f.issues)&&!f.issues.length&&ruleRecord(f.check).matches===true);
    const vehicles=fee.lines?.length?fee.lines:[fee];
    const parts=d.financialEvidence.parts;
    if(vehicles.length!==parts.length||parts.some(p=>p.role!=="mileage"||p.amount<=0)||
      parts.reduce((sum,p)=>sum+p.amount,0)!==d.totalAmount)return none;
    let offset:string|null=null;
    for(const [i,vehicle] of vehicles.entries()){
      const scope=prior.filter(p=>vehicle.plate&&p.plates.includes(vehicle.plate)).map(p=>p.h);
      const debit=consensus(e=>e.debit>0,["EXPENSE","OPERATING_EXPENSE"],scope);
      const contra=consensus(e=>e.credit>0,["ACCOUNTS_PAYABLE","SHORT_TERM_LIABILITY"],scope);
      if(!debit||!contra||debit===contra||(offset&&offset!==contra)||
        isInputVatAccount(active(debit)!)||isInputVatAccount(active(contra)!)||
        scope.some(h=>h.bookingEntries.filter(e=>e.credit>0).length!==1))return none;
      offset=contra;
      entries.push({account:debit,text:parts[i].label,entryRole:"MILEAGE",debit:parts[i].amount,credit:0});
    }
    if(!offset)return none;
    entries.push({account:offset,text:"Kílómetragjald",entryRole:"LIABILITY",debit:0,credit:d.totalAmount});
    return {entries,sources:[...sources]};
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

