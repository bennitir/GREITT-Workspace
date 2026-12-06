import type { Prisma } from "@/app/generated/prisma/client";
import { loadReviewedRules } from "./confirmed-rule-repository";
import { applyDecisions, ruleScope } from "./confirmed-rules";
import { deriveHistoricalDecisions } from "./historical-accounting-decisions";
import { tableCanonicalMetadata, tableVehicleContext, type TableContext } from "./table-context";

export async function suggestTableBooking(db:Pick<Prisma.TransactionClient,"company"|"workResource"|"accountingPattern"|"aiDetectedDocument"|"auditEvent">,companyId:number,context:TableContext,kind:string,amount:number){
  const [company,vehicles,decisions]=await Promise.all([
    db.company.findUniqueOrThrow({where:{id:companyId},select:{vatRegistered:true,vehicleVatDeductionBlocked:true,accounts:{where:{isActive:true}}}}),
    db.workResource.findMany({where:{companyId,kind:"VEHICLE",isActive:true},select:{id:true,companyId:true,code:true,name:true,vatEligibilityStatus:true,vatEligibilityValidFrom:true}}),
    loadReviewedRules(db,companyId),
  ]);
  const vehicle=tableVehicleContext(context,companyId,vehicles,company.vehicleVatDeductionBlocked);
  const metadata=tableCanonicalMetadata(context,kind);
  const lines=metadata.canonicalExtraction.purchaseLines;
  const scope=ruleScope(context.merchant,lines);
  if(!scope||!Number.isSafeInteger(amount)||amount<=0)return {suggestion:null,vehicle,metadata,conflicts:[] as string[]};
  const prior=await db.aiDetectedDocument.findMany({where:{receipt:{companyId},merchantName:{equals:context.merchant,mode:"insensitive"},approvedAt:{not:null},voucherNumber:{not:null},disposedAt:null,duplicateMarkedAt:null},select:{id:true},orderBy:{approvedAt:"desc"},take:100});
  const historical=await deriveHistoricalDecisions(db,{companyId,documentIds:prior.map(d=>d.id),scope,accounts:company.accounts});
  const suggestion=historical.conflicts.length?null:applyDecisions({merchant:context.merchant,lines,total:amount,metadata,summary:context.summary,accounts:company.accounts,vatRegistered:company.vatRegistered&&vehicle.allowInputVat,decisions:[...decisions,...historical.decisions]});
  return {suggestion,vehicle,metadata,conflicts:historical.conflicts};
}
