import type { Prisma } from "@/app/generated/prisma/client";
import { sourceSelect, verifiedBooking } from "../historical-accounting-decisions";
import { ruleRecord } from "../confirmed-rules";
import { resolveCanonicalInsightEntity } from "../../insight/entity-identity";
import { financialEntries, liability } from "./financial-entries";
import type { FinancialDocument } from "./financial";

type Tx = Prisma.TransactionClient;
async function findClaim(tx:Tx,companyId:number,ref:string,orgId:number){
  const rows=await tx.financialEvent.findMany({where:{companyId,externalReference:ref,
    eventType:{in:["CHARGE","ANNUAL_ASSESSMENT"]},documentLinks:{some:{role:"PRIMARY",
      document:{receipt:{companyId},entityLinks:{some:{entityId:orgId}}}}}},
    select:{id:true,documentLinks:{where:{role:"PRIMARY"},select:{documentId:true}}},take:2});
  return rows.length===1&&rows[0].documentLinks.length===1?rows[0]:null;
}

export async function attachFinancial(tx:Tx,companyId:number,created:{id:number,receiptId:number,extractionMetadata:unknown},d:FinancialDocument){
  if(d.documentRole==="REVIEW"||!d.receiptNumber||!d.merchantName)return;
  const {id:documentId,receiptId}=created;
  const f=d.financialEvidence;
  const loan=!!d.loanInfo;
  const candidates=await tx.insightEntity.findMany({where:{companyId,status:"ACTIVE",
    ...(loan?{entityType:"LOAN",identifierType:"LOAN_NUMBER",identifierValue:d.receiptNumber,relationshipStatus:"CONFIRMED"}
      :{entityType:"ORGANIZATION",name:{equals:d.merchantName,mode:"insensitive" as const}})},
    include:{accountLinks:{where:{role:"LIABILITY_PRINCIPAL",status:"CONFIRMED",account:{companyId,isActive:true,type:{in:liability}}},
      select:{account:{select:{number:true}}}}},take:2});
  const entity=candidates.length===1?candidates[0]:null;
  const lender=String(ruleRecord(entity?.metadata).lenderName??entity?.name.split(" – ")[0]??"");
  const principal=entity?.accountLinks.length===1?entity.accountLinks[0].account.number:null;
  if(!entity||loan&&(!principal||lender.toLowerCase()!==d.merchantName.toLowerCase())){
    await tx.aiDetectedDocument.update({where:{id:documentId},data:{documentRole:"REVIEW",
      summary:d.summary+(loan?" · Vantar ótvíræða staðfesta lánatengingu og skuldareikning.":" · Staðfesta þarf kröfuhafa.")}});
    return;
  }
  const link={documentId,receiptId,source:"SYSTEM"};
  await tx.documentEntityLink.create({data:{...link,entityId:entity.id,role:loan?"LOAN":"COUNTERPARTY"}});
  const correction=f.kind==="CREDIT";
  const original=f.original??(f.kind==="NOTICE"?d.receiptNumber:null);
  const claim=!loan&&original?await findClaim(tx,companyId,original,entity.id):null;
  if(claim&&(correction||d.documentRole==="SUPPORTING")){
    await tx.documentFinancialEvent.create({data:{...link,eventId:claim.id,role:correction?"CORRECTION":"SUPPORTING"}});
  }
  if(d.documentRole!=="BOOKABLE")return;
  if(!loan&&await tx.financialEvent.findFirst({where:{companyId,externalReference:d.receiptNumber},select:{id:true}})){
    await tx.aiDetectedDocument.update({where:{id:documentId},data:{documentRole:"REVIEW",summary:d.summary+" · Númer þegar skráð. Athugaðu eldri kröfu."}});
    return;
  }
  const docs=await tx.aiDetectedDocument.findMany({where:{receipt:{companyId},receiptId:{not:receiptId},
    documentRole:"BOOKABLE",approvedAt:{not:null},reviewedAt:{not:null},voucherNumber:{not:null},disposedAt:null,duplicateMarkedAt:null,
    ...(correction?{id:claim?.documentLinks[0].documentId??-1}:{entityLinks:{some:{entityId:entity.id}}})},
    select:sourceSelect});
  const audits=docs.length?await tx.auditEvent.findMany({where:{companyId,source:"USER",userId:{not:null},action:"BOOK_RECEIPT",
    parentEntityType:"AiDetectedDocument",parentEntityId:{in:docs.map(doc=>doc.id)}}}):[];
  const history=docs.filter(doc=>doc.reviewedContentRevision===doc.contentRevision&&verifiedBooking(doc,audits,companyId))
    .map(doc=>({...doc,companyId:doc.receipt.companyId}));
  const accounts=await tx.account.findMany({where:{companyId,isActive:true},select:{companyId:true,number:true,type:true,isActive:true,entryRole:true}});
  const {entries,sources}=financialEntries(companyId,d,principal,accounts,history);
  const metadata=ruleRecord(created.extractionMetadata);
  const evidence={...f,sources,entityId:entity.id,claimId:claim?.id??null,reference:d.receiptNumber,amount:d.totalAmount,issuer:d.merchantName};
  await tx.aiDetectedDocument.update({where:{id:documentId},data:{
    summary:[d.summary,loan&&"Staðfestur skuldareikningur "+principal,
      sources.length?"Eldri bókunarskjöl: "+history.filter(h=>sources.includes(h.id)).map(h=>h.voucherNumber).join(", "):null,
      correction&&!claim&&"Tenging við fyrri kröfu óstaðfest"].filter(Boolean).join(" · "),
    extractionMetadata:{...metadata,canonicalExtraction:{...ruleRecord(metadata.canonicalExtraction),financialEvidence:evidence,
      bookingEntries:entries}} as Prisma.InputJsonValue}});
  if(entries.length)await tx.aiDetectedDocumentEntry.createMany({data:entries.map(({account,text,debit,credit})=>({documentId,account,text,debit,credit}))});
}

// Called under the existing company lock, only during the normal review action.
export async function allowFinancialEvent(tx:Tx,companyId:number,d:Prisma.AiDetectedDocumentGetPayload<true>){
  const f=ruleRecord(ruleRecord(ruleRecord(d.extractionMetadata).canonicalExtraction).financialEvidence);
  if(!f.kind)return true;
  if(!["ASSESSMENT","CHARGE","PAYROLL","VAT","CREDIT"].includes(String(f.kind))||
    d.documentRole!=="BOOKABLE"||d.classificationSource==="MANUAL"||!d.receiptNumber||
    f.reference!==d.receiptNumber||f.amount!==d.totalAmount||f.issuer!==d.merchantName||
    typeof f.entityId!=="number"||!Array.isArray(f.issues)||f.issues.length||d.duplicateMarkedAt)return false;
  const org=await tx.documentEntityLink.findFirst({where:{documentId:d.id,entityId:f.entityId,
    entity:{companyId,status:"ACTIVE",entityType:"ORGANIZATION"}}});
  if(!org)return false;
  const prior=await tx.financialEvent.findFirst({where:{companyId,externalReference:d.receiptNumber,
    documentLinks:{none:{documentId:d.id,role:{in:["PRIMARY","STALE_PRIMARY"]}}}}});
  if(prior)throw new Error("Krafa með sama númeri er þegar skráð. Athugaðu fyrri kröfu.");
  if(f.kind==="CREDIT"||d.paymentSchedule)return true;
  const {entity}=await resolveCanonicalInsightEntity(tx,{companyId,entityType:"INVOICE",
    name:d.merchantName+" · "+d.receiptNumber,identifierType:"CLAIM_"+f.entityId,identifierValue:d.receiptNumber});
  await tx.documentEntityLink.upsert({where:{documentId_entityId_role:{documentId:d.id,entityId:entity.id,role:"INVOICE"}},
    create:{documentId:d.id,receiptId:d.receiptId,entityId:entity.id,role:"INVOICE",source:"SYSTEM"},update:{}});
  return true;
}
