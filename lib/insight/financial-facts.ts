import { parseDocumentDate } from "../receipts/reading/core";

const partTypes = new Map([
  ["vehicleTax","VEHICLE_TAX"], ["recyclingFee","VEHICLE_RECYCLING_FEE"],
  ["index", "LOAN_PRINCIPAL_INDEXATION"], ["interest", "LOAN_INTEREST"],
  ["interestIndex", "LOAN_INTEREST_INDEXATION"], ["fee", "LOAN_PAYMENT_FEE"],
  ["collection", "LOAN_COLLECTION_FEE"], ["withholding", "TAX_WITHHOLDING"],
  ["insurance", "TAX_PAYROLL_LEVY"], ["vat", "TAX_VAT_SETTLEMENT"], ["assessment", "TAX_ASSESSMENT"],
]);

type SourceFact = {
  factType: string; label: string; numberValue?: number; textValue?: string;
  dateValue?: Date; metadata?: Record<string, unknown>;
};
function object(value:unknown):Record<string,unknown> {
  return value && typeof value==="object" && !Array.isArray(value) ? value as Record<string,unknown> : {};
}

// Observations from the document, independent of expense recognition.
// DOCUMENT_TOTAL and LOAN_PRINCIPAL already exist in receipt-derived.
export function financialFacts(input:unknown):SourceFact[] {
  const f=object(input);
  const facts:SourceFact[]=[];
  const vehicle=f.vehicleCredit??f.vehicleSettlement;
  if(!Array.isArray(f.parts))return facts;
  for(const item of f.parts){
    const part=object(item);
    const factType=partTypes.get(String(part.role));
    if(!factType || typeof part.amount!=="number" || !Number.isFinite(part.amount) || typeof part.label!=="string")continue;
    facts.push({factType,label:part.label,numberValue:f.kind==="CREDIT"?-Math.abs(part.amount):part.amount,
      metadata:{line:part.line,role:part.role,kind:f.kind,...(vehicle?{
        printedAmount:part.amount,original:f.original,plate:part.plate,model:part.model,period:part.period}: {})}});
    if(vehicle)for(const [key,type,title] of [["plate","VEHICLE_PLATE","Ökutækisnúmer"],
      ["model","VEHICLE_MODEL","Tegund ökutækis"],["period","VEHICLE_TAX_PERIOD","Gjaldtímabil"]]){
      const value=part[key];
      if(typeof value==="string" && value && !facts.some(x=>x.factType===type&&x.textValue===value))
        facts.push({factType:type,label:title,textValue:value,metadata:{line:part.line,original:f.original}});
    }
  }
  if(f.vehicleSettlement){
    const settlement=object(f.vehicleSettlement);
    const amounts=object(settlement.amounts);
    const verified=Array.isArray(f.issues)&&!f.issues.length&&object(f.check).matches===true;
    // DOCUMENT_TOTAL already holds the gross fees. Repeated due-day zero is evidence only.
    for(const [key,factType,label] of [["offset","VEHICLE_FEE_OFFSET","Innborgun/skuldajöfnun"],
        ["payable","VEHICLE_FEE_PAYABLE","Til greiðslu án VSK"]]){
      const item=object(amounts[key]);
      if(typeof item.amount==="number" && Number.isFinite(item.amount))
        facts.push({factType,label,numberValue:item.amount,metadata:{line:item.line,verified,bankPaymentConfirmed:false}});
    }
    for(const [value,factType,label] of [[settlement.runDate,"VEHICLE_FEE_RUN_DATE","Keyrsludagur"],
        [f.dueDate,"VEHICLE_FEE_DUE_DATE","Gjalddagi"],[f.finalDueDate,"VEHICLE_FEE_FINAL_DATE","Eindagi"]] as const){
      const date=typeof value==="string"?parseDocumentDate(value):null;
      if(date)facts.push({factType,label,dateValue:new Date(date)});
    }
    if(typeof settlement.slipNumber==="string")
      facts.push({factType:"VEHICLE_FEE_SLIP",label:"Seðilnúmer",textValue:settlement.slipNumber});
    if(typeof settlement.series==="string")
      facts.push({factType:"VEHICLE_FEE_SERIES",label:"Möguleg kröfuröð",textValue:settlement.series,
        metadata:{reconciled:false,possibleRelated:f.possibleRelated??[]}});
  }
  if(vehicle){
    const table=object(object(vehicle).vehicleTable);
    if(typeof table.fuel==="string")facts.push({factType:"VEHICLE_FUEL",label:"Eldsneyti",textValue:table.fuel});
    if(table.year==null && typeof table.yearPrinted==="string")
      facts.push({factType:"VEHICLE_YEAR",label:"Árgerð",textValue:table.yearPrinted});
    for(const [key,factType,label] of [["year","VEHICLE_YEAR","Árgerð"],
      ["weightKg","VEHICLE_WEIGHT_KG","Eiginþyngd (kg)"],
      ["co2GramsPerKm","VEHICLE_CO2_G_KM","CO₂ losun (g/km)"]]){
      const value=table[key];
      if(typeof value==="number" && Number.isFinite(value))
        facts.push({factType,label,numberValue:value,metadata:{original:f.original,plate:table.plate}});
    }
  }
  if(f.kind==="CHARGE" && f.mileage){
    const m=object(f.mileage);
    const fields=object(f.fields);
    const lines=Array.isArray(m.lines)&&m.lines.length?m.lines.map(object):[m];
    for(const [key,field,factType,label] of [
      ["plate","vehicle","MILEAGE_PLATE","Ökutækisnúmer"],
      ["model","vehicle","MILEAGE_MODEL","Tegund ökutækis"],
      ["dueDate","due","MILEAGE_DUE_DATE","Gjalddagi"],
      ["finalDueDate","finalDue","MILEAGE_FINAL_DUE_DATE","Eindagi"],
      ["period","period","MILEAGE_PERIOD","Gjaldtímabil kílómetragjalds"],
      ["distanceKm","distance","MILEAGE_DISTANCE_KM","Akstur (km)"],
      ["ratePerKm","rate","MILEAGE_RATE_ISK_PER_KM","Taxti (kr./km)"],
    ]){
      const isDate=key==="dueDate" || key==="finalDueDate";
      for(const item of isDate?[f]:lines){
        const value=item[key];
        const source=!isDate&&lines.length>1?item:object(fields[field]);
        if(typeof source.line!=="number" || !Array.isArray(f.issues) || f.issues.some(issue=>
          String(issue).toLowerCase()===("Ósamhljóða reitir: "+source.label).toLowerCase()))continue;
        const metadata={line:source.line,verified:f.issues.length===0 && object(f.check).matches===true,
          printedAmountISK:object(object(f.printed).total).amount??null,
          ...(isDate?{}:{plate:item.plate,chargeType:item.chargeType??"REGULAR",amountKr:item.amountKr??m.amount})};
        if(isDate){
          const date=typeof value==="string"?parseDocumentDate(value):null;
          if(date)facts.push({factType,label,dateValue:new Date(date),metadata});
          continue;
        }
        if(typeof value==="string" && value)facts.push({factType,label,textValue:value,metadata});
        if(typeof value==="number" && Number.isFinite(value)){
          const delta=key==="distanceKm" && item.chargeType==="CHANGE";
          facts.push({factType:delta?"MILEAGE_DELTA_KM":factType,label:delta?"Breyting á akstri (km)":label,numberValue:value,metadata});
        }
      }
    }
  }
  if(f.kind!=="LOAN")return facts;
  const stocks=object(f.stocks);
  for(const [key,factType] of [
    ["originalAmount","LOAN_ORIGINAL_AMOUNT"],["indexedAmount","LOAN_INDEXED_AMOUNT"],
    ["nominalBalance","LOAN_NOMINAL_BALANCE"],["accruedIndexation","LOAN_ACCRUED_INDEXATION"],
  ]){
    const stock=object(stocks[key]);
    if(typeof stock.amount==="number" && Number.isFinite(stock.amount) && typeof stock.label==="string")
      facts.push({factType,label:stock.label,numberValue:stock.amount,metadata:{line:stock.line}});
  }
  if(typeof f.balance==="number" && Number.isFinite(f.balance)){
    const printed=object(object(f.printed).balance);
    facts.push({factType:"LOAN_BALANCE",label:typeof printed.label==="string"?printed.label:"Eftirstöðvar",
      numberValue:f.balance,metadata:{line:printed.line,dueDate:f.dueDate}});
  }
  for(const [key,factType,label] of [
    ["dueDate","LOAN_DUE_DATE","Gjalddagi"],["bondDate","LOAN_BOND_DATE","Útgáfudagur skuldabréfs"],
    ["issueDate","LOAN_ISSUE_DATE","Útgáfudagur"],
  ]){
    const value=f[key];
    const date=typeof value==="string"?parseDocumentDate(value):null;
    if(date)facts.push({factType,label,dateValue:new Date(date)});
  }
  if(typeof f.collector==="string")facts.push({factType:"LOAN_COLLECTOR",label:"Innheimtuaðili",textValue:f.collector});
  const installment=object(f.occurrence).verbatimText;
  if(typeof installment==="string")facts.push({factType:"LOAN_INSTALLMENT_REFERENCE",label:"Afborgun",textValue:installment});
  return facts;
}
