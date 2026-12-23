import { comparePrintedValue, formatDocumentDate, icelandicNumberPattern, parseDocumentDate, parseIcelandicNumber } from "./core";
import { findDeterministicOccurrenceEvidence } from "../document-instance-reviewed-evidence";
import { classifyHistoryEvidence } from "../../personal-finance/person-history-review";
import { extractSourceDocumentTemporalContext } from "../../financial-reconciliation/source-document-temporal";
import { issuerRegistration } from "./layout";

const labels = {
  principal: /^(?:afborgun á nafnverði|afborgun(?: af)?(?: nafnverðs?| höfuðstóls?)?|höfuðstóll)$/i,
  index: /^(?:afborgun verðbóta|verðbætur (?:af |á )?(?:höfuðstól[s]?|afborgun))$/i,
  interest: /^(?:vextir|lánsvextir)$/i,
  interestIndex: /^verðbætur (?:v\/ *vaxta|(?:af |á )?v(?:axta|exti))$/i,
  collection: /^innheimtugj(?:ald|öld)$/i,
  fee: /^(?:tilkynningar\s*[-–]?\s*og\s+)?greiðslugj(?:ald|öld)$/i,
  withholding: /^staðgreiðsla(?: launa)?$/i,
  insurance: /^tryggingagjald$/i,
  vehicleTax: /^bifreiðagjald(?: |$)/i,
  recyclingFee: /^skilagjald(?: |$)/i,
  vat: /^(?:vsk|virðisaukaskattur)(?:[ -]uppgjör)?$/i,
  assessment: /^(?:álagning|álagður skattur|tekjuskattur|skattkrafa)$/i,
  mileage: /^(?:kílómetragjald|km[- ]?gjald|vegnotkunargjald)$/i,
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
// Same plate/amountKr contract and exact split checks as vehicle-mileage-summary-lines
// (a89e1d83). The source here is a printed row, not a stored prose summary.
const mileageLabel=/^(kílómetragjald|breyting á kílómetragjaldi|km[- ]?gjald|vegnotkunargjald) ([a-z]{2,3}[- ]?\d{2,4}) (.+)$/i;
const rateToken=new RegExp("(?:^| )("+icelandicNumberPattern+") *kr\\.? */ *km$","i");
const distanceToken=new RegExp("(?:^| )("+icelandicNumberPattern+") *km$","i");
function mileageLine(match:RegExpMatchArray,printed:Amount){
  let rest=match[3],period:string|null=null,change=false;
  let rate:string|null=null,distance:string|null=null;
  // Consume complete units from the right, leaving digits in the model untouched.
  while(rest){
    const r=rest.match(rateToken),km=rest.match(distanceToken);
    const month=rest.match(/(?:^| )(\p{L}+\.? 20\d{2})$/iu);
    const delta=rest.match(/(?:^| )breyting$/i);
    const token=r??km??delta??month;
    if(!token)break;
    if(r && !rate)rate=r[1];
    else if(km && !distance)distance=km[1];
    else if(delta && !change)change=true;
    else if(month && !period && extractSourceDocumentTemporalContext({summary:month[1]}).periodStart)period=month[1];
    else return null;
    rest=rest.slice(0,token.index).replace(/[,; ]+$/,"");
  }
  if(!rest||!rate||!distance||/breyting|\/ *km|\bkm\b/i.test(rest))return null;
  if(/^breyting/i.test(match[1]))change=true;
  const distanceKm=parseIcelandicNumber(distance),ratePerKm=parseIcelandicNumber(rate);
  if(!distanceKm||!ratePerKm||distanceKm<0||ratePerKm<0)return null;
  const product=distanceKm*ratePerKm;
  return {...printed,label:change?"Breyting á kílómetragjaldi":match[1],plate:match[2].replace(/[- ]/g,"").toUpperCase(),model:rest,
    chargeType:change?"CHANGE":"REGULAR",period,rate,distance,ratePerKm,distanceKm,
    amountKr:printed.amount,calculatedAmount:Math.round(Number(product.toFixed(8)))};
}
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
// This table describes a vehicle, not kilometres driven. The plate may be
// absent from the extracted text; never infer one from the model or year.
function readVehicleTable(text:string) {
  const raw=text.replace(/\s+/g," ").match(/tegund fastanúmer árgerð\s*\/\s*ár eiginþyngd co[₂2] losun(?: eldsneyti)? (.{1,180}?) (?=heiti gjalds)/i)?.[1];
  const m=raw?.match(/^(.+?) ((?:19|20)\d{2}|óskilgreint) ([\d.,]+) kg ([\d.,]+) g\s*\/\s*km(?: (.+))?$/i);
  if(!m)return null;
  const id=m[1].match(/^(.+) ([a-z]{2,3}-?\d{2,4})$/i);
  return {raw,model:id?.[1]??m[1],plate:id?.[2].toUpperCase().replace("-","")??null,
    year:/^\d{4}$/.test(m[2])?Number(m[2]):null,yearPrinted:m[2],fuel:m[5]??null,
    weightKg:parseIcelandicNumber(m[3]),co2GramsPerKm:parseIcelandicNumber(m[4])};
}
function vehicleCorrection(text:string) {
  return /kreditreikningur/i.test(text) && /(?:bifreiðagjald|skilagjald)/i.test(text) && /samtals\s+niðurfellt/i.test(text);
}
const offsetLabel=/^innborgun\s*\/\s*skuldajöfnun$/i;
function vehicleOffset(text:string) {
  return /(?:bifreiðagjald|skilagjald)/i.test(text) && /innborgun\s*\/\s*skuldajöfnun/i.test(text)
    && /samtals\s+til\s+greiðslu\s+án\s+vsk/i.test(text);
}
export function recognizesFinancial(text:string) {
  const normalized=text.normalize("NFC").replace(/\u00ad/g,"");
  if(vehicleCorrection(normalized)||vehicleOffset(normalized))return true;
  return loanMarker.test(text) || /skattkrafa|skatturinn|ríkissjóður|staðgreiðsla|tryggingagjald|álagning|(?:vsk|virðisaukaskatts?)[ -]uppgjör/i.test(text);
}

export function readFinancial(pages:string[]) {
  if(pages.length!==1 || !recognizesFinancial(pages[0])) return null;
  const text=pages[0].normalize("NFC").replace(/\u00ad/g,"");
  const rows=text.split(/\r?\n/).map(s=>s.trim().replace(/\s+/g," "));
  const loan=loanMarker.test(text);
  const cancellation=!loan && vehicleCorrection(text);
  const offset=!loan && !cancellation && vehicleOffset(text);
  const vehicleDocument=cancellation||offset;
  if(!loan && !vehicleDocument && !/skattkrafa|skatturinn|ríkissjóður|tryggingagjald|álagning|(?:vsk|virðisaukaskatts?)[ -]uppgjör|staðgreiðsla launa/im.test(text)
    && !/^staðgreiðsla[: ]+[\d.-]+/im.test(text))return null;
  const vehicleTable=vehicleDocument?readVehicleTable(text):null;
  const headings: [Kind,RegExp][]=[
    ["CREDIT",/^kreditreikningur\b/i],["REFUND",/^endurgreiðsla(?: |$)/i],
    ["CONFIRMATION",/^(greiðslustaðfesting|staðfesting greiðslu)/i],
    ["NOTICE",/^(?:greiðsluseðill|innheimtubréf|greiðsluáskorun)(?: |$)/i],
    ["ASSESSMENT",/^álagning(?:arseðill| |$)/i],["CHARGE",/^(?:ný (?:skatt)?krafa|skattkrafa)(?: |$)/i],
    ["VAT",/^(?:vsk|virðisaukaskatts?)[ -]uppgjör/i],
    ["PAYROLL",/^(?:staðgreiðsla og tryggingagjald|launatengd gjöld)$/i],
  ];
  const found=headings.filter(([,re])=>rows.some(s=>re.test(s)));
  if(cancellation&&!found.some(([k])=>k==="CREDIT"))found.unshift(["CREDIT",/kreditreikningur/i]);
  if(offset)found.unshift(["CHARGE",offsetLabel]);
  const mileageInvoice=!loan && !vehicleDocument && /(?:\bkm\b|akstur)/i.test(text)
    && (classifyHistoryEvidence({text},"").includes("MILEAGE_FEE") ||
      (/^ökutæki[: ]/im.test(text) && /^akstur[: ]/im.test(text) && /kr\.? *\/ *km/i.test(text)));
  // A notice, correction or refund retains its original role.
  if(mileageInvoice && !found.length)found.push(["CHARGE",labels.mileage]);
  if(!found.length && !(loan && /afborgun/i.test(text))) return null;
  const kind:Kind=loan?"LOAN":found[0][0];
  const issues:string[]=[];
  const support=["NOTICE","REFUND","CONFIRMATION"].includes(kind);
  const credit=kind==="CREDIT";
  if(loan ? found.some(([k])=>k!=="NOTICE") : found.filter(([k],i)=>k!=="VAT"&&k!=="PAYROLL"&&!(offset&&(k==="NOTICE"||(i>0&&k==="CHARGE")))).length>1)
    issues.push("Óljóst hlutverk skjals");
  const fields:Record<string,{line:number,label:string,value:string}>={};
  function remember(key:string,line:number,label:string,value:string){
    if(fields[key] && fields[key].value!==value)issues.push("Ósamhljóða reitir: "+label);
    fields[key]={line,label,value};
  }
  function field(key:string,re:RegExp){
    rows.forEach((row,i)=>{
      const split=vehicleDocument && /^(?:keyrsludagur|gjalddagi|eindagi|seðilnúmer|útgefandi|kröfuhafi|greiðandi|gjaldandi|dagsetning|reikningsdagur|(?:kredit)?reikningsnúmer|(?:upprunalegt |upphaflegt )?kröfunúmer(?: kerfis)?|ökutæki|fastanúmer|tímabil):?$/i.test(row)
        ? rows[i+1] : mileageInvoice && /^(?:gjalddagi|eindagi|dagsetning|reikningsnúmer|ökutæki|tímabil|akstur|gjald|taxti):?$/i.test(row)
        && rows[i+1];
      const m=(split?row+" "+split:row).match(re);
      if(!m)return;
      remember(key,i+1,m[1],m[2]);
    });
    return fields[key]?.value ?? null;
  }
  // A payment claim can identify a collecting creditor separately from the lender.
  const creditor=loan?field("creditor",/^(kröfuhafi)[: ]+(.+)$/i):null;
  const payer=vehicleDocument?field("payer",/^(greiðandi|gjaldandi|kaupandi)[: ]+(.+)$/i):null;
  const authority=vehicleDocument?rows.find((r,i)=>/^(?:sýslumaður(?:inn)? |sveitarfélagið |ríki(?:ssjóður)? |skatturinn$)/i.test(r)
    && !/^(?:greiðandi|gjaldandi|kaupandi)/i.test(rows[i-1]??"")):null;
  const merchantName=loan?field("lender",/^(lánveitandi)[: ]+(.+)$/i)
    :field("issuer",/^(kröfuhafi|útgefandi|seljandi)[: ]+(.+)$/i)
      ?? authority ?? rows.find(s=>/^(ríkissjóður(?: Íslands)?|skatturinn)$/i.test(s)) ?? null;
  const collector=field("collector",/^(innheimtuaðili|innheimtuaðili láns)[: ]+(.+)$/i);
  if(creditor && merchantName && creditor!==merchantName)
    issues.push("Tengsl kröfuhafa og lánveitanda óstaðfest");
  const receiptNumber=loan?field("loan",/^(láns? ?(?:númer|nr\.?))[: ]+([\w./-]+)$/i)
    :vehicleDocument?field("reference",/^((?:kredit)?reiknings ?(?:númer|nr\.?)|kreditreikningur(?: nr\.?)?)[: ]+([\w./-]*\d[\w./-]*)$/i)
    :field("reference",/^((?:kröfu|reiknings|kreditreiknings|skjals?) ?(?:númer|nr\.?))[: ]+([\w./-]+)$/i);
  const letter=field("letter",/^(innheimtubréfs? ?(?:nr\.?|númer))[: ]+([\w./-]+)$/i);
  const original=vehicleDocument?field("original",/^((?:(?:upprunalegt|upphaflegt) )?kröfu ?(?:númer|nr\.?)(?: kerfis)?|(?:upprunaleg |upphafleg )?krafa(?: nr\.?)?|tilvísun í kröfu|vegna kröfu(?: nr\.?)?|(?:upprunalegt|upphaflegt) reikningsnúmer)[: ]+([\w./-]+)$/i)
    :field("original",/^(upprunaleg krafa|tilvísun í kröfu|upphaflegt kröfunúmer|vegna kröfu)[: ]+([\w./-]+)$/i);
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
  const runDate=offset?parseDocumentDate(field("runDate",/^(keyrsludagur)[: ]+(\S+)$/i)):null;
  const slipNumber=offset?field("slip",/^(seðilnúmer)[: ]+([\w./-]+)$/i):null;
  const finalDueDate=mileageInvoice||offset?parseDocumentDate(field("finalDue",/^(eindagi)[: ]+(\S+)$/i)):null;
  const sequence=occurrence?.sequenceText??null;
  const printed:Partial<Record<Role,Amount>>={};
  const stocks:Partial<Record<Stock,Amount>>={};
  const capitalMovements:Amount[]=[];
  const capital=/^höfuðstóll:?$/i, payment=/^greiðsla:?$/i;
  const sectioned=loan && rows.some(s=>capital.test(s)) && rows.some(s=>payment.test(s));
  let inCapital=false;
  const pattern=new RegExp("^(.+?)[: ]+("+icelandicNumberPattern+")(?: *kr\\.?)?$","i");
  const lines:NonNullable<ReturnType<typeof mileageLine>>[]=[];
  const vehicleLines: (Amount & {role:"vehicleTax"|"recyclingFee";plate:string|null;model:string|null;period:string|null})[]=[];
  const amounts:Partial<Record<"offset"|"payable"|"atDue",Amount>>={};
  const vehicle=vehicleDocument&&!vehicleTable?field("vehicle",/^(ökutæki|bílnúmer|skráningarnúmer|fastanúmer)[: ]+(.+)$/i):null;
  const period=vehicleDocument?field("period",/^(tímabil|gjaldtímabil)[: ]+(.+)$/i):null;
  const mileageTotal=/^(?:samtals )?til greiðslu án vsk\.?$/i;
  const mileageTable=mileageInvoice && rows.some(row=>/^heiti gjalds fastanúmer tegund skýring fjárhæð$/i.test(row));
  rows.forEach((row,i)=>{
    if(sectioned && (capital.test(row)||payment.test(row))){
      inCapital=capital.test(row);
      return;
    }
    const clean=(s:string)=>s.replaceAll("−","-").replace(/\s+kr\.?\s+(?=[+-]?\d)/i," ").replace(/([: ])\+(?=\d)/,"$1");
    let raw=row;
    let m=clean(row).match(pattern);
    // A PDF may wrap a label or place its amount on the next line.
    if(vehicleDocument && /^(?:bifreiðagjald|skilagjald)(?: |$)/i.test(row) &&
       new RegExp("^"+icelandicNumberPattern+"(?: *kr\\.?)?$","i").test(rows[i+1]??"")){
      raw=row+"\n"+rows[i+1];
      m=clean(row+" "+rows[i+1]).match(pattern);
    }
    if(!m && rows[i+1] && !financialRole(clean(rows[i+1]).match(pattern)?.[1]??"")){
      raw=row+"\n"+rows[i+1];
      m=clean(row+" "+rows[i+1]).match(pattern);
    }
    if(!m){
      if(mileageInvoice && mileageLabel.test(row))issues.push("Ófullgerð gjaldlína");
      return;
    }
    const amount=parseIcelandicNumber(m[2]);
    const table=mileageInvoice ? m[1].match(mileageLabel) : null;
    if(mileageTable && !table && /^(?:kílómetragjald|breyting á kílómetragjaldi) /i.test(row)){
      issues.push("Ófullgerð gjaldlína");
      return;
    }
    if(table){
      const item=amount===null?null:mileageLine(table,{line:i+1,label:table[1],raw,amount});
      if(!item)issues.push("Ófullgerð gjaldlína");
      else lines.push(item);
      return;
    }
    const label=m[1];
    if(offset){
      const component=offsetLabel.test(label)?"offset":mileageTotal.test(label)?"payable":
        /^til greiðslu á gjalddaga$/i.test(label)?"atDue":null;
      if(component){
        if(amount===null||amounts[component])issues.push("Athuga þarf "+label);
        else amounts[component]={line:i+1,label,raw,amount};
        return;
      }
    }
    const stock=loan && (Object.keys(stockLabels) as Stock[]).find(k=>stockLabels[k].test(label));
    const key=cancellation && /^samtals niðurfellt(?: án vsk\.?)?$/i.test(label)?"total":mileageInvoice && (mileageTotal.test(label)||/^til greiðslu á gjalddaga$/i.test(label))
      ?"total":financialRole(label);
    if(key==="mileage"&&!mileageInvoice)return;
    if(!key&&!stock)return;
    if(amount===null){issues.push("Athuga þarf "+label);return;}
    const evidence={line:i+1,label,raw,amount};
    if(key==="vehicleTax"||key==="recyclingFee"){
      if(!vehicleDocument)return;
      const detail=label.replace(/^\S+\s*/,"").trim();
      const range=detail.match(/(?:\d{1,2}\. *\p{L}+\.?(?: \d{4})? *[-–—] *\d{1,2}\. *\p{L}+\.? \d{4}|\d{1,2}\.\d{1,2}\.(?:\d{2,4})?\s*[-–]\s*\d{1,2}\.\d{1,2}\.\d{2,4}|(?:fyrri|seinni|[12]\.?) +(?:hluti|helmingur|misseri) +\d{4}|\d{4}[-/]\d{1,2}|[a-záéíóúýþæö]{3,9}\.? +\d{4})$/iu)?.[0];
      const spec=detail.slice(0,range?-range.length:undefined).trim()||vehicle||"";
      const match=spec.match(/^([a-z]{2,3}-?\d{2,4})(?: +(.+))?$/i);
      vehicleLines.push({...evidence,role:key,plate:match?.[1].toUpperCase().replace("-","")??vehicleTable?.plate??null,
        model:match?.[2]??vehicleTable?.model??null,period:range??period});
      return;
    }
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
    // Keep the VAT-free printed summary as the primary source regardless of order.
    if(mileageInvoice && key==="total" && printed.total){
      if(printed.total.amount!==amount)issues.push("Ósamhljóða heildir kílómetragjalds");
      if(!mileageTotal.test(label)||mileageTotal.test(printed.total.label))return;
    }else if(printed[key] && (key!=="total" || printed[key]?.amount!==amount)){
      issues.push("Athuga þarf "+m[1]);return;
    }
    printed[key]=evidence;
  });
  function mileageDetails(){
    const single=lines.length===1?lines[0]:null;
    if(single){
      remember("vehicle",single.line,"Fastanúmer og tegund",single.plate+" "+single.model);
      if(single.period)remember("period",single.line,"Tímabil",single.period);
      remember("rate",single.line,"Taxti",single.rate);
      remember("distance",single.line,"Akstur",single.distance);
    }
    const vehicle=field("vehicle",/^(ökutæki|bílnúmer|skráningarnúmer)[: ]+(.+)$/i);
    const match=vehicle?.match(/^([a-z]{2,3}[- ]?\d{2,4})(?:,? +(.+))?$/i);
    const plate=match?.[1].replace(/[- ]/g,"").toUpperCase()??null;
    const model=match?.[2]??null;
    const period=field("period",/^((?:gjald)?tímabil)[: ]+(.+)$/i)
      ??field("period",/^(kílómetragjald)(?: fyrir)?[: ]+(\p{L}+ 20\d{2})$/iu);
    const distanceKm=parseIcelandicNumber(field("distance",/^(akstur|vegalengd)[: ]+([\d.,]+) *km$/i)??"");
    const ratePerKm=parseIcelandicNumber(field("rate",/^(gjald|taxti)[: ]+([\d.,]+) *kr\.? *\/ *km$/i)??"");
    const withoutVat=mileageTotal.test(printed.total?.label??"");
    if(mileageTable && !lines.length)issues.push("Gjaldlína töflu óstaðfest");
    if(lines.length){
      if(printed.mileage || lines.length>12 || new Set(lines.map(l=>l.plate)).size!==lines.length ||
        lines.some(l=>!Number.isSafeInteger(l.amountKr)||l.amountKr<=0||l.amountKr!==l.calculatedAmount) ||
        lines.reduce((sum,l)=>sum+l.amountKr,0)!==printed.total?.amount)
        issues.push("Athuga þarf sundurliðun kílómetragjalds");
      if(single)printed.mileage={line:single.line,amount:single.amountKr,label:single.label,raw:single.raw};
    }
    const product=distanceKm!==null&&ratePerKm!==null?distanceKm*ratePerKm:null;
    // The source numbers carry at most four decimal places each. Round once to whole ISK.
    const calculatedAmount=lines.length?lines.reduce((sum,l)=>sum+l.calculatedAmount,0):
      product===null?null:Math.round(Number(product.toFixed(8)));
    if((lines.length<=1&&!plate)||(period&&!extractSourceDocumentTemporalContext({summary:period}).periodStart)||
      !dueDate||!finalDueDate||finalDueDate<dueDate||!withoutVat||!fields.reference?.label.match(/^reiknings/i))
      issues.push("Athuga þarf grunnupplýsingar kílómetragjalds");
    if((!lines.length&&(!distanceKm||distanceKm<0||!ratePerKm||ratePerKm<0))||!calculatedAmount||!Number.isSafeInteger(calculatedAmount))
      issues.push("Akstur eða taxti óstaðfestur");
    return {plate,model,period,distanceKm,ratePerKm,withoutVat,product,calculatedAmount,amount:printed.total?.amount??null,
      lines,chargeType:single?.chargeType??(lines.length?"MULTIPLE":"REGULAR")};
  }
  const mileage=mileageInvoice?mileageDetails():null;
  const parts=(Object.keys(printed) as Role[]).filter(k=>k!=="balance"&&k!=="total")
    .map(role=>({...printed[role]!,role}));
  if(vehicleDocument)parts.push(...vehicleLines);
  if(offset){
    const paid=amounts.offset?.amount, remaining=amounts.payable?.amount, gross=printed.total?.amount;
    if(!vehicleLines.length||parts.length!==vehicleLines.length||!gross||gross<=0||paid==null||paid>=0||
       remaining==null||remaining<0||gross+paid!==remaining||(amounts.atDue && amounts.atDue.amount!==remaining)||
       payer===merchantName||!/^samtals$/i.test(printed.total?.label??""))
      issues.push("Athuga þarf gjöld, skuldajöfnun og eftirstöðvar");
  }
  if(cancellation){
    if(!vehicleLines.length||parts.length!==vehicleLines.length||!original||original===receiptNumber||
       !/^samtals niðurfellt/i.test(printed.total?.label??"")||payer===merchantName)
      issues.push("Athuga þarf niðurfellingu og tilvísun í kröfu");
  }
  if(mileage && printed.total){
    if(lines.length>1)for(const l of lines)parts.push({role:"mileage",label:l.label+" "+l.plate,
      line:l.line,amount:l.amountKr,raw:l.raw});
    if(!mileageTable && !parts.length && kind==="CHARGE" && mileage.calculatedAmount===printed.total.amount)
      parts.push({...printed.total,role:"mileage",label:"Kílómetragjald"});
    if(!parts.length || parts.some(p=>p.role!=="mileage") || parts.reduce((s,p)=>s+p.amount,0)!==mileage.amount)
      issues.push("Athuga þarf sundurliðun kílómetragjalds");
  }
  const sum=parts.reduce((n,p)=>n+p.amount,0);
  const total=printed.total?.amount??null;
  const totalAmount=credit&&total!==null?-Math.abs(total):total;
  const check=total===null || (mileage && mileage.calculatedAmount===null)
    ? null : comparePrintedValue(Math.abs(total),mileage?.calculatedAmount??Math.abs(sum),0.001);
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
  if(!date&&!runDate)issues.push("Dagsetning skjals óstaðfest");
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
  // A shared series is a search hint, never a verified claim or payment.
  const series=offset?receiptNumber?.match(/^([a-z]+[0-9]+)-[0-9]+$/i)?.[1]??null:null;
  const financialEvidence={version:offset?6:cancellation?5:loan||mileage?4:3,kind,fields,parts,
    ...(offset?{vehicleSettlement:{lines:vehicleLines,withoutVat:true,payer,vehicle,vehicleTable,period,
      runDate,slipNumber,series,amounts}}:{}),
    ...(cancellation?{vehicleCredit:{lines:vehicleLines,withoutVat:true,payer,vehicle,vehicleTable,period}}:{}),balance,printed,stocks,capitalMovements,sum,check,collector,sequence,occurrence,bondDate,issueDate,dueDate,finalDueDate,mileage,original,issues};
  const summary=[titles[kind],collector&&"Innheimta: "+collector,letter&&"Innheimtubréf "+letter,
    issueDate&&"Útgáfudagur: "+formatDocumentDate(issueDate),
    bondDate&&"Skuldabréf "+formatDocumentDate(bondDate),occurrence?.verbatimText,dueDate&&"Gjalddagi: "+formatDocumentDate(dueDate),
    finalDueDate&&"Eindagi: "+formatDocumentDate(finalDueDate),
    ...lines.map(l=>[l.chargeType==="CHANGE"?"Kílómetragjald – breyting":"Kílómetragjald",l.plate,l.model,l.period,
      l.distance+" km × "+l.rate+" kr./km = "+l.amountKr.toLocaleString("is-IS")+" kr."].filter(Boolean).join(" ")),
    mileage&&!lines.length&&["Kílómetragjald",mileage.plate,mileage.model,mileage.period].filter(Boolean).join(" · "),
    mileage&&!lines.length&&fields.distance&&fields.rate&&fields.distance.value+" km × "+fields.rate.value+" kr./km",
    vehicleTable&&[vehicleTable.model,vehicleTable.plate,vehicleTable.yearPrinted,vehicleTable.fuel,
      vehicleTable.weightKg!=null&&vehicleTable.weightKg+" kg",
      vehicleTable.co2GramsPerKm!=null&&vehicleTable.co2GramsPerKm+" g/km"].filter(Boolean).join(" · "),
    offset&&"Gjöld "+total?.toLocaleString("is-IS")+" kr. · Innborgun/skuldajöfnun "+amounts.offset?.amount.toLocaleString("is-IS")+
      " kr. · Til greiðslu "+amounts.payable?.amount.toLocaleString("is-IS")+" kr. · Án innskatts · Bankagreiðsla og endurgreiðsla óstaðfestar",
    runDate&&"Keyrsludagur "+formatDocumentDate(runDate),slipNumber&&"Seðilnúmer "+slipNumber,
    offset&&series&&"Möguleg kröfuröð "+series+" · óafstemmt",
    cancellation&&"Niðurfelling kröfu · án innskatts · endurgreiðsla óstaðfest",
    mileage?.withoutVat&&"Án VSK",
    original&&"Vegna kröfu "+original,...parts.filter(p=>!lines.length||p.role!=="mileage").map(p=>(p.role==="mileage"?"Gjald":p.label)+" "+(credit?-Math.abs(p.amount):p.amount).toLocaleString("is-IS")+" kr."),
    balance!==null&&printed.balance!.label+" "+balance.toLocaleString("is-IS")+" kr.",
    reconciled&&"Sundurliðun stemmir",...issues,
    support?"Fylgigagn án nýs kostnaðar. Uppgjör óstaðfest.":loan?"Greiðsla óstaðfest.":null].filter(Boolean).join(" · ");
  const documentRole=issues.length?"REVIEW":support?"SUPPORTING":"BOOKABLE";
  const confidence=issues.length?0.5:1;
  const common={merchantName,date,receiptNumber,totalAmount,summary};
  // A collecting creditor's identifier is not proof of the lender's identity.
  const merchantKennitala=!loan&&merchantName&&!issues.some(issue=>issue.startsWith("Ósamhljóða reitir:"))
    ?issuerRegistration(null,text,[],merchantName):null;
  const document={...common,merchantKennitala,pageNumber:1,financialEvidence,documentRole,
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
