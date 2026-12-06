import { deriveTableRow, normalizeHeading, tableNumber, tableDate, type SourceCell, type TableSource } from "./table-source";
import type { TableRowEvidence } from "./table-workflow";
import { classifyHistoryEvidence } from "../personal-finance/person-history-review";
import { companyBlocksVehicleInputVat, vehicleAllowsVatEvaluation } from "../core/vehicle-vat";

// Additional context is read from the original header/cells, including tables
// confirmed before these fields were introduced. It never rewrites source data.
const contextAliases = {
  merchant: ["vidskiptaadili", "soluadili", "birgir", "thjonustuadili", "supplier", "merchant", "vendor"],
  operator: ["framkvaemdaradili", "issuer"],
  period: ["timabil", "period"], subject: ["gjaldgrunnur", "bilnumer", "okutaeki", "registrationnumber", "subject"],
  charge: ["gjaldflokkur", "thjonusta", "service", "chargecategory", "tryggingategund"],
  effectiveDate: ["gildisdagur", "duedate", "gjalddagi"],
  net: ["nettoupphaed", "netto", "netamount", "fjarhaedanvsk"], vat: ["vsk", "vskfjarhaed", "vatamount"], rate: ["vskhlutfall", "vatrate"],
  paymentMethod: ["greidslumati", "paymentmethod"],
} as const;
export function tableContext(source: TableSource, evidence: TableRowEvidence) {
  const sheet=source.sheets[evidence.mapping.sheet];
  const header=sheet.rows.find(r=>r.number===evidence.mapping.header)!;
  const row=sheet.rows.find(r=>r.number===evidence.row)??evidence.raw;
  const find=(key:keyof typeof contextAliases):SourceCell|undefined=>{
    const matches=header.cells.flatMap((c,i)=>(contextAliases[key] as readonly string[]).includes(normalizeHeading(String(c.value??"")))?[i]:[]);
    return matches.length===1?row.cells[matches[0]]:undefined;
  };
  const text=(key:keyof typeof contextAliases)=>{const c=find(key);return c&&!c.formula?String(c.value??"").trim():"";};
  const derived=evidence.mapping.documentType==="INVOICE"?evidence.derived:deriveTableRow({...source,mapping:evidence.mapping},row);
  const merchant=text("merchant")||text("operator");
  const fields=row.cells.flatMap((c,i)=>c.value===null||c.value===""?[]:[{address:c.address,label:String(header.cells[i]?.value??c.address),value:String(c.value),formula:c.formula??null}]);
  const summary=fields.map(c=>`${c.label}: ${c.value}${c.formula?" (formúla, óstaðfest)":""}`).join("\n");
  const net=tableNumber(find("net"),evidence.mapping.numberFormat),vat=tableNumber(find("vat"),evidence.mapping.numberFormat),rate=tableNumber(find("rate"),evidence.mapping.numberFormat);
  const vatBreakdown=net!==null&&vat!==null&&rate!==null?{netAmount:net,vatAmount:vat,vatRate:rate}:null;
  return { ...derived,merchant,charge:text("charge"),period:text("period"),subject:text("subject"),effectiveDate:tableDate(find("effectiveDate"),source.date1904)??text("effectiveDate"),paymentMethod:text("paymentMethod"),fields,summary,vatBreakdown,sourceVatAmount:vat };
}
export type TableContext=ReturnType<typeof tableContext>;
export function tableDateText(value:string|null|undefined){return /^\d{4}-\d{2}-\d{2}$/.test(value??"")?`${value!.slice(8,10)}.${value!.slice(5,7)}.${value!.slice(0,4)}`:value||"—";}
export function tablePeriodText(value:string){return /^\d{4}(0[1-9]|1[0-2])$/.test(value)?`${value.slice(4)}/${value.slice(0,4)}`:value||"—";}
export function tableBookingText(context:TableContext,kind:string=context.kind){
  const months=["janúar","febrúar","mars","apríl","maí","júní","júlí","ágúst","september","október","nóvember","desember"];
  const period=/^\d{4}(0[1-9]|1[0-2])$/.test(context.period)?`${months[Number(context.period.slice(4))-1]} ${context.period.slice(0,4)}`:context.period;
  const prefix=({PAYMENT:"Greiðsla",REFUND:"Endurgreiðsla",CORRECTION:"Leiðrétting",INTEREST:"Vextir"} as Record<string,string>)[kind];
  const subject=context.charge||context.description;
  return [prefix,...(prefix&&/^(greidsla|endurgreidsla|payment|refund)$/.test(normalizeHeading(subject))||normalizeHeading(subject)===normalizeHeading(prefix??"")?[]:[subject]),context.subject,period].filter(Boolean).join(" – ");
}
export function tableDateInput(value:string){
  const match=/^(\d{2})\.(\d{2})\.(\d{4})$/.exec(value.trim());
  if(!match)throw new Error("Skráðu dagsetningu sem dd.mm.yyyy.");
  const iso=`${match[3]}-${match[2]}-${match[1]}`;
  const date=new Date(iso);
  if(!Number.isFinite(date.getTime())||date.toISOString().slice(0,10)!==iso)throw new Error("Dagsetning er ekki gild.");
  return iso;
}
export function tableRuleEntryText(bookingText:string,sourceDescription:string,entryText:string){
  return entryText===sourceDescription?bookingText.trim():`${bookingText.trim()} · ${entryText}`;
}
export function tableCanonicalMetadata(context:TableContext,kind:string){
  return {analysisSource:"DETERMINISTIC_TABLE",canonicalExtraction:{
    purchaseLines:["COST","ASSESSMENT","INTEREST"].includes(kind)&&context.amount!==null?[{description:context.description,lineTotal:Math.abs(context.amount)}]:[],
    paymentInfo:{method:context.paymentMethod},
    ...(context.vatBreakdown?{vatBreakdown:context.vatBreakdown}:{}),
  }};
}
export type TableVehicle={id:number;companyId:number;code:string|null;name:string;vatEligibilityStatus:string;vatEligibilityValidFrom:Date|null};
export function tableVehicleContext(context:TableContext,companyId:number,vehicles:TableVehicle[],blocked:boolean){
  // Reuse the existing plate matcher and VAT policy. No new vehicle registry,
  // family-member lookup or ownership inference is introduced here.
  const matches=vehicles.filter(v=>v.companyId===companyId&&v.code&&classifyHistoryEvidence({text:context.summary},"",v.code).includes("PLATE"));
  const kinds=classifyHistoryEvidence({text:context.summary},"");
  const vehicleRelated=matches.length>0||kinds.some(k=>["MILEAGE_FEE","VEHICLE_TAX","VEHICLE_SERVICE"].includes(k));
  const allowInputVat=!vehicleRelated||(!companyBlocksVehicleInputVat({vehicleVatDeductionBlocked:blocked})&&matches.length===1&&Boolean(context.date)&&vehicleAllowsVatEvaluation({status:matches[0].vatEligibilityStatus,validFrom:matches[0].vatEligibilityValidFrom,transactionDate:new Date(context.date!)}));
  return {matches:matches.map(v=>({id:v.id,code:v.code,name:v.name})),vehicleRelated,allowInputVat};
}
