import { comparePrintedValue, formatDocumentDate, icelandicNumberPattern, parseDocumentDate, parseIcelandicNumber } from "./core";
import { findDeterministicOccurrenceEvidence } from "../document-instance-reviewed-evidence";

const labels = {
  principal: /^(?:afborgun á nafnverði|afborgun(?: af)?(?: nafnverðs?| höfuðstóls?)?|höfuðstóll)$/i,
  index: /^(?:afborgun verðbóta|verðbætur (?:af |á )?(?:höfuðstól[s]?|afborgun))$/i,
  interest: /^(?:vextir|lánsvextir)$/i,
  interestIndex: /^verðbætur (?:v\/ *vaxta|(?:af |á )?v(?:axta|exti))$/i,
  collection: /^innheimtugj(?:ald|öld)$/i,
  fee: /^(?:tilkynningar\s*[-–]?\s*og\s+)?greiðslugj(?:ald|öld)$/i,
  withholding: /^staðgreiðsla(?: launa)?$/i,
  insurance: /^tryggingagjald$/i,
  vat: /^(?:vsk|virðisaukaskattur)(?:[ -]uppgjör)?$/i,
  assessment: /^(?:álagning|álagður skattur|tekjuskattur|skattkrafa)$/i,
  balance: /^(?:samtals )?eftirstöðvar(?: (?:láns|höfuðstóls))?(?: með verðbótum)?$/i,
  total: /^(?:samtals(?: til greiðslu)?|heild(?:arfjárhæð|arupphæð| til greiðslu)?|til greiðslu|alls|greiðslufjárhæð|upphæð til greiðslu)$/i,
};
const stockLabels = {
  originalAmount: /^upphafleg (?:fjárhæð|upphæð)(?: láns)?$/i,
  indexedAmount: /^uppreiknuð(?: fjárhæð)?(?: láns)?$/i,
  nominalBalance: /^eftirstöðvar nafnverðs(?: eftir greiðslu)?$/i,
  accruedIndexation: /^áfallnar verðbætur(?: eftir greiðslu)?$/i,
};
type Stock = keyof typeof stockLabels;
type Amount = {line:number,label:string,raw:string,amount:number};
type Role = keyof typeof labels;
export function financialRole(label:string) {
  return (Object.keys(labels) as Role[]).find(k=>labels[k].test(label.trim()));
}
const titles = {
  CREDIT:"Kreditreikningur", REFUND:"Endurgreiðsla", CONFIRMATION:"Greiðslustaðfesting",
  NOTICE:"Greiðsluseðill", ASSESSMENT:"Álagning", CHARGE:"Ný krafa", VAT:"VSK-uppgjör",
  PAYROLL:"Launatengd gjöld", LOAN:"Afborgun láns",
};
type Kind = keyof typeof titles;
export const financialTemplate = "LES-06-v1";
const loanMarker=/lánsnúmer|láns?nr\.|afborgun (?:nafnverðs|á nafnverði)|lánveitandi/i;
export function recognizesFinancial(text:string) {
  return loanMarker.test(text) || /skattkrafa|skatturinn|ríkissjóður|staðgreiðsla|tryggingagjald|álagning|(?:vsk|virðisaukaskatts?)[ -]uppgjör/i.test(text);
}

export function readFinancial(pages:string[]) {
  if(pages.length!==1 || !recognizesFinancial(pages[0])) return null;
  const text=pages[0].normalize("NFC").replace(/\u00ad/g,"");
  const rows=text.split(/\r?\n/).map(s=>s.trim().replace(/\s+/g," "));
  const loan=loanMarker.test(text);
  if(!loan && !/skattkrafa|skatturinn|ríkissjóður|tryggingagjald|álagning|(?:vsk|virðisaukaskatts?)[ -]uppgjör|staðgreiðsla launa/im.test(text)
    && !/^staðgreiðsla[: ]+[\d.-]+/im.test(text))return null;
  const headings: [Kind,RegExp][]=[
    ["CREDIT",/^kreditreikningur\b/i],["REFUND",/^endurgreiðsla(?: |$)/i],
    ["CONFIRMATION",/^(greiðslustaðfesting|staðfesting greiðslu)/i],
    ["NOTICE",/^(?:greiðsluseðill|innheimtubréf|greiðsluáskorun)(?: |$)/i],
    ["ASSESSMENT",/^álagning(?:arseðill| |$)/i],["CHARGE",/^(?:ný (?:skatt)?krafa|skattkrafa)(?: |$)/i],
    ["VAT",/^(?:vsk|virðisaukaskatts?)[ -]uppgjör/i],
    ["PAYROLL",/^(?:staðgreiðsla og tryggingagjald|launatengd gjöld)$/i],
  ];
  const found=headings.filter(([,re])=>rows.some(s=>re.test(s)));
  if(!found.length && !(loan && /afborgun/i.test(text))) return null;
  const kind:Kind=loan?"LOAN":found[0][0];
  const issues:string[]=[];
  const support=["NOTICE","REFUND","CONFIRMATION"].includes(kind);
  const credit=kind==="CREDIT";
  if(loan ? found.some(([k])=>k!=="NOTICE") : found.filter(([k])=>k!=="VAT"&&k!=="PAYROLL").length>1)
    issues.push("Óljóst hlutverk skjals");
  const fields:Record<string,{line:number,label:string,value:string}>={};
  function field(key:string,re:RegExp){
    rows.forEach((row,i)=>{
      const m=row.match(re);
      if(!m)return;
      if(fields[key] && fields[key].value!==m[2])issues.push("Ósamhljóða reitir: "+m[1]);
      fields[key]={line:i+1,label:m[1],value:m[2]};
    });
    return fields[key]?.value ?? null;
  }
  // A payment claim can identify a collecting creditor separately from the lender.
  const creditor=loan?field("creditor",/^(kröfuhafi)[: ]+(.+)$/i):null;
  const merchantName=loan?field("lender",/^(lánveitandi)[: ]+(.+)$/i)
    :field("issuer",/^(kröfuhafi|útgefandi)[: ]+(.+)$/i)
      ?? rows.find(s=>/^(ríkissjóður(?: Íslands)?|skatturinn)$/i.test(s)) ?? null;
  const collector=field("collector",/^(innheimtuaðili|innheimtuaðili láns)[: ]+(.+)$/i);
  if(creditor && merchantName && creditor!==merchantName)
    issues.push("Tengsl kröfuhafa og lánveitanda óstaðfest");
  const receiptNumber=loan?field("loan",/^(láns? ?(?:númer|nr\.?))[: ]+([\w./-]+)$/i)
    :field("reference",/^((?:kröfu|reiknings|kreditreiknings|skjals?) ?(?:númer|nr\.?))[: ]+([\w./-]+)$/i);
  const letter=field("letter",/^(innheimtubréfs? ?(?:nr\.?|númer))[: ]+([\w./-]+)$/i);
  const original=field("original",/^(upprunaleg krafa|tilvísun í kröfu|upphaflegt kröfunúmer|vegna kröfu)[: ]+([\w./-]+)$/i);
  // An unqualified issue date on a loan may describe the bond itself.
  const date=parseDocumentDate(field("date",loan
    ? /^(dagsetning(?: seðils| greiðsluseðils)?|útgáfudagur (?:seðils|greiðsluseðils))[: ]+(\S+)$/i
    : /^(dagsetning(?: seðils)?|útgáfudagur(?: seðils| greiðsluseðils)?|reikningsdagur)[: ]+(\S+)$/i));
  const bondDate=parseDocumentDate(field("bond",/^(útgáfudagur skuldabréfs)[: ]+(\S+)$/i));
  const issueDate=loan?parseDocumentDate(field("issue",/^(útgáfudagur)[: ]+(\S+)$/i)):null;
  const dueDate=parseDocumentDate(field("due",loan
    ? /^(?:skuldabréf +)?(gjalddagi)[: ]+(\S+)$/i
    : /^(gjalddagi)[: ]+(\S+)$/i));
  const occurrence=loan?findDeterministicOccurrenceEvidence(text):null;
  const sequence=occurrence?.sequenceText??null;
  const printed:Partial<Record<Role,Amount>>={};
  const stocks:Partial<Record<Stock,Amount>>={};
  const capitalMovements:Amount[]=[];
  const capital=/^höfuðstóll:?$/i, payment=/^greiðsla:?$/i;
  const sectioned=loan && rows.some(s=>capital.test(s)) && rows.some(s=>payment.test(s));
  let inCapital=false;
  const pattern=new RegExp("^(.+?)[: ]+("+icelandicNumberPattern+")(?: *kr\\.?)?$","i");
  rows.forEach((row,i)=>{
    if(sectioned && (capital.test(row)||payment.test(row))){
      inCapital=capital.test(row);
      return;
    }
    const clean=(s:string)=>s.replaceAll("−","-").replace(/\s+kr\.?\s+(?=[+-]?\d)/i," ").replace(/([: ])\+(?=\d)/,"$1");
    let raw=row;
    let m=clean(row).match(pattern);
    // A PDF may wrap a label or place its amount on the next line.
    if(!m && rows[i+1] && !financialRole(clean(rows[i+1]).match(pattern)?.[1]??"")){
      raw=row+"\n"+rows[i+1];
      m=clean(row+" "+rows[i+1]).match(pattern);
    }
    if(!m)return;
    const amount=parseIcelandicNumber(m[2]);
    const label=m[1];
    const stock=loan && (Object.keys(stockLabels) as Stock[]).find(k=>stockLabels[k].test(label));
    const key=financialRole(label);
    if(!key&&!stock)return;
    if(amount===null){issues.push("Athuga þarf "+label);return;}
    const evidence={line:i+1,label,raw,amount};
    if(stock){
      if(stocks[stock] && stocks[stock].amount!==amount)issues.push("Athuga þarf "+label);
      else stocks[stock]=evidence;
      return;
    }
    if(!key)return;
    // A reduction in outstanding capital is evidence, never another payment.
    if(inCapital && key!=="balance" && key!=="total"){
      capitalMovements.push(evidence);
      return;
    }
    if(printed[key] && (key!=="total" || printed[key]?.amount!==amount)){
      issues.push("Athuga þarf "+m[1]);return;
    }
    printed[key]=evidence;
  });
  const parts=(Object.keys(printed) as Role[]).filter(k=>k!=="balance"&&k!=="total")
    .map(role=>({...printed[role]!,role}));
  const sum=parts.reduce((n,p)=>n+p.amount,0);
  const total=printed.total?.amount??null;
  const totalAmount=credit&&total!==null?-Math.abs(total):total;
  const check=total===null?null:comparePrintedValue(Math.abs(total),Math.abs(sum),0.001);
  if(!total||(!loan&&(!merchantName||!receiptNumber)))issues.push("Vantar aðila, númer eða heild");
  if(loan&&!merchantName)issues.push("Lánveitandi óstaðfestur");
  if(loan&&!receiptNumber)issues.push("Lánsnúmer óstaðfest");
  if(!support && (!check?.matches||(!credit&&total!==null&&total<0)
    ||parts.some(p=>p.amount!==0&&Math.sign(p.amount)!==Math.sign(sum))||(!credit&&sum<0)))
    issues.push("Sundurliðun óstaðfest");
  if(loan&&(!printed.principal||!dueDate||!sequence))issues.push("Vantar höfuðstól, gjalddaga eða afborgunarnúmer");
  if(parts.some(p=>loan!==["principal","index","interest","interestIndex","fee","collection"].includes(p.role)))
    issues.push("Óljósir fjárhæðarliðir");
  if(/\b(?:EUR|USD|GBP|DKK)\b/i.test(text))issues.push("Gjaldmiðill óstaðfestur");
  const reconciled=check?.matches && !issues.length;
  if(!date)issues.push("Dagsetning skjals óstaðfest");
  const installments=rows.filter(r=>/^Gjalddagi \d+[: ]/i.test(r) &&
    !(loan && /^Gjalddagi \d+ (?:af|of) \d+(?: |$)/i.test(r))).map(row=>{
    const m=row.match(/^Gjalddagi (\d+)[: ]+(\S+) +([\d.,]+)(?: kr\.?)?$/i);
    return {sequence:Number(m?.[1]),dueDate:parseDocumentDate(m?.[2]),amount:parseIcelandicNumber(m?.[3]??""),externalReference:null};
  });
  if(installments.length && (kind!=="ASSESSMENT"||installments.some((p,i)=>p.sequence!==i+1||!p.dueDate||!p.amount)
    ||!comparePrintedValue(total??0,installments.reduce((n,p)=>n+(p.amount??0),0),0.001).matches))
    issues.push("Óstaðfest greiðsluáætlun");
  const paymentSchedule=!issues.length&&installments.length?{scheduleType:"ANNUAL_ASSESSMENT",totalAmount,currency:"ISK",confidence:1,installments}:null;
  const loanInfo=loan?{lenderName:merchantName,loanNumber:receiptNumber,loanNumberSourceLabel:fields.loan?.label??null,
    collectionLetterNumber:letter,collectionLetterNumberSourceLabel:fields.letter?.label??null,principalAmount:printed.principal?.amount??null}:null;
  const balance=printed.balance?.amount??null;
  const financialEvidence={version:loan?4:3,kind,fields,parts,balance,printed,stocks,capitalMovements,sum,check,collector,sequence,occurrence,bondDate,issueDate,dueDate,original,issues};
  const summary=[titles[kind],collector&&"Innheimta: "+collector,letter&&"Innheimtubréf "+letter,
    issueDate&&"Útgáfudagur: "+formatDocumentDate(issueDate),
    bondDate&&"Skuldabréf "+formatDocumentDate(bondDate),occurrence?.verbatimText,dueDate&&"Gjalddagi: "+formatDocumentDate(dueDate),
    original&&"Vegna kröfu "+original,...parts.map(p=>p.label+" "+(credit?-Math.abs(p.amount):p.amount).toLocaleString("is-IS")+" kr."),
    balance!==null&&printed.balance!.label+" "+balance.toLocaleString("is-IS")+" kr.",
    reconciled&&"Sundurliðun stemmir",...issues,
    support?"Fylgigagn án nýs kostnaðar. Uppgjör óstaðfest.":loan?"Greiðsla óstaðfest.":null].filter(Boolean).join(" · ");
  const documentRole=issues.length?"REVIEW":support?"SUPPORTING":"BOOKABLE";
  const confidence=issues.length?0.5:1;
  const common={merchantName,date,receiptNumber,totalAmount,summary};
  const document={...common,merchantKennitala:null,pageNumber:1,financialEvidence,documentRole,
    documentType:credit?"CREDIT_NOTE":loan||kind==="NOTICE"?"PAYMENT_NOTICE":
      kind==="CONFIRMATION"?"PAYMENT_CONFIRMATION":support?"UNKNOWN":"ACCOUNTING_DOCUMENT",classificationConfidence:confidence,
    environmentReviewRequired:false,environmentReviewReason:null,
    loanInfo,paymentSchedule,paymentInfo:null,purchaseLines:[],insurancePolicies:[],insuranceInfo:null,bookingEntries:[]};
  return {analysisSource:"DETERMINISTIC_TEMPLATE" as const,templateId:financialTemplate,result:{
    ...common,confidence,documentCount:1,documents:[document],suggestedDebitAccount:null,suggestedCreditAccount:null,suggestedBookingText:null,bookingEntries:[]}};
}
export type FinancialDocument = NonNullable<ReturnType<typeof readFinancial>>["result"]["documents"][number];

// Different numbers alone cannot relax duplicate protection. Both printed
// identities must be verified and both the sequence and due date must change.
export function sameFinancialOccurrence(current:FinancialDocument["financialEvidence"], previous:Record<string,unknown>, priorCharge=false){
  if(current.kind==="NOTICE" && priorCharge)return false;
  if(current.kind==="NOTICE" && ["CHARGE","ASSESSMENT","VAT","PAYROLL"].includes(String(previous.kind)))return false;
  if(current.kind!=="LOAN"&&previous.kind==="NOTICE"&&["CHARGE","ASSESSMENT","VAT","PAYROLL"].includes(current.kind))return false;
  if(current.kind!=="LOAN"||previous.kind!=="LOAN"||current.issues.length||
    !Array.isArray(previous.issues)||previous.issues.length||!current.sequence||!current.dueDate||
    typeof previous.sequence!=="string"||typeof previous.dueDate!=="string")return null;
  return Number(previous.sequence)===Number(current.sequence)||previous.dueDate===current.dueDate;
}
