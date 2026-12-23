import type { Prisma } from "@/app/generated/prisma/client";
import { financialIssuerId, sourceSelect, verifiedBooking } from "../historical-accounting-decisions";
import { ruleRecord } from "../confirmed-rules";
import { resolveCanonicalInsightEntity } from "../../insight/entity-identity";
import { financialEntries, liability, type FinancialTarget } from "./financial-entries";
import type { FinancialDocument } from "./financial";

type Tx = Prisma.TransactionClient;
async function findClaim(tx:Tx,companyId:number,ref:string,orgId:number){
  const rows=await tx.financialEvent.findMany({where:{companyId,externalReference:ref,
    eventType:{in:["CHARGE","ANNUAL_ASSESSMENT"]},documentLinks:{some:{role:"PRIMARY",
      document:{receipt:{companyId},entityLinks:{some:{entityId:orgId}}}}}},
    select:{id:true,documentLinks:{where:{role:"PRIMARY"},select:{documentId:true}}},take:2});
  return rows.length===1&&rows[0].documentLinks.length===1?rows[0]:null;
}

type Target={id:number,receiptId:number,extractionMetadata:unknown};
const ordinaryKinds=["CHARGE","ASSESSMENT","PAYROLL","VAT"];
function confirmedIssuerLink(companyId:number){
  return {role:"COUNTERPARTY",confirmedAt:{not:null},confirmedBy:{not:null},
    entity:{companyId,status:"ACTIVE",entityType:"ORGANIZATION",identifierType:"KENNITALA"}};
}

// Both ingestion and the standard suggestion action use this audited history.
// Identity for learning is independent of the graph used to create claims.
async function financialProposal(tx:Tx,companyId:number,receiptId:number,d:FinancialTarget,
  issuerId:string|null,principal:string|null=null,entityId?:number,claimDocumentId?:number|null){
  const f=d.financialEvidence;
  const correction=!!f.vehicleCredit && f.kind==="CREDIT";
  const ordinary=ordinaryKinds.includes(f.kind)||correction;
  const empty=(status:string)=>({entries:[],sources:[],historyInfo:{status,sources:[]}});
  if(ordinary&&!issuerId)return empty("ISSUER_UNVERIFIED");
  if(ordinary&&(f.check?.matches!==true||f.issues.length))return empty("NO_MATCH");
  if(!ordinary&&!entityId)return empty("ISSUER_UNVERIFIED");
  const confirmedIssuer=confirmedIssuerLink(companyId);
  const ids=issuerId?["","-"," "].map(sep=>issuerId.slice(0,6)+sep+issuerId.slice(6)):[];
  const settlement=f.vehicleSettlement;
  const root=settlement && (f.original || settlement.series);
  const docs=await tx.aiDetectedDocument.findMany({where:{receipt:{companyId},receiptId:{not:receiptId},
    documentRole:"BOOKABLE",approvedAt:{not:null},reviewedAt:{not:null},voucherNumber:{not:null},disposedAt:null,duplicateMarkedAt:null,
    ...(ordinary?{
      ...(settlement ? {AND:[{OR:[
        {extractionMetadata:{path:["canonicalExtraction","financialEvidence","kind"],equals:"CHARGE"}},
        ...(root?[{receiptNumber:root},{receiptNumber:{startsWith:root+"-"}}]:[]),
      ]}]} : correction ? (claimDocumentId ? {id:claimDocumentId} : {receiptNumber:f.original ?? ""})
        : {extractionMetadata:{path:["canonicalExtraction","financialEvidence","kind"],equals:f.kind}}),
      OR:[{merchantKennitala:{in:ids}},
        {entityLinks:{some:{...confirmedIssuer,entity:{...confirmedIssuer.entity,identifierValue:{in:ids}}}}},
        ...ids.map(id=>({receipt:{companyId,documentCount:1,sourceText:{contains:id}}}))]
    }:f.kind==="CREDIT"?{id:claimDocumentId??-1}:{entityLinks:{some:{entityId}}})},
    select:{...sourceSelect,merchantKennitala:true,receiptNumber:true,documentType:true,
      entityLinks:{where:confirmedIssuer,select:{entity:{select:{identifierValue:true}}}},
      receipt:{select:{companyId:true,...(ordinary?{documentCount:true,sourceText:true}:{})}}}});
  const eligible=docs.filter(doc=>{
    if(doc.receipt.companyId!==companyId||doc.receiptId===receiptId||doc.reviewedContentRevision!==doc.contentRevision)return false;
    if(!ordinary)return true;
    const old=ruleRecord(ruleRecord(ruleRecord(doc.extractionMetadata).canonicalExtraction).financialEvidence);
    if(settlement){
      if(!doc.totalAmount || doc.receiptNumber===ruleRecord(ruleRecord(f.fields).reference).value ||
          financialIssuerId(doc.merchantKennitala,doc.receipt.documentCount===1?doc.receipt.sourceText:null,
            doc.entityLinks.map(link=>link.entity.identifierValue??""),doc.merchantName)!==issuerId)return false;
      const plate=settlement.vehicleTable?.plate;
      const priorPlate=ruleRecord(ruleRecord(old.vehicleCredit??old.vehicleSettlement).vehicleTable).plate;
      if(plate && priorPlate && plate!==priorPlate)return false;
      if(root && doc.receiptNumber===root && doc.totalAmount>0 && doc.documentType!=="CREDIT_NOTE")return true;
      if(!Array.isArray(old.issues)||old.issues.length||ruleRecord(old.check).matches!==true)return false;
      if(old.kind==="CREDIT")return !!root && old.original===root && !!old.vehicleCredit &&
        doc.documentType==="CREDIT_NOTE" && doc.totalAmount<0;
      return old.kind==="CHARGE" && !!old.vehicleSettlement && !!plate && plate===priorPlate && doc.totalAmount>0;
    }
    if(correction){
      if(!f.original || (claimDocumentId ? doc.id!==claimDocumentId : doc.receiptNumber!==f.original) ||
          doc.documentType==="CREDIT_NOTE" || !doc.totalAmount || doc.totalAmount<=0)return false;
      return financialIssuerId(doc.merchantKennitala,doc.receipt.documentCount===1?doc.receipt.sourceText:null,
        doc.entityLinks.map(link=>link.entity.identifierValue??""),doc.merchantName)===issuerId;
    }
    if(old.kind!==f.kind||!!old.mileage!==!!f.mileage||!Array.isArray(old.issues)||old.issues.length||
      ruleRecord(old.check).matches!==true)return false;
    if(!f.mileage&&(!Array.isArray(old.parts)||old.parts.map(p=>ruleRecord(p).role).sort().join(",")!==
      f.parts.map(p=>p.role).sort().join(",")))return false;
    return financialIssuerId(doc.merchantKennitala,doc.receipt.documentCount===1?doc.receipt.sourceText:null,
      doc.entityLinks.map(link=>link.entity.identifierValue??""),doc.merchantName)===issuerId;
  });
  if(correction && eligible.length>1)return empty("NO_CONSENSUS");
  const audits=eligible.length?await tx.auditEvent.findMany({where:{companyId,source:"USER",userId:{not:null},action:"BOOK_RECEIPT",
    parentEntityType:"AiDetectedDocument",parentEntityId:{in:eligible.map(doc=>doc.id)}}}):[];
  const history=eligible.flatMap(doc=>{
    const audit=verifiedBooking(doc,audits,companyId);
    if(!audit)return [];
    // Verify the original signed booking first. Reverse only the in-memory
    // comparison view of a linked credit, never the stored entries.
    const source={...doc,companyId,bookAuditId:audit.id};
    if(settlement && doc.totalAmount && doc.totalAmount<0)
      return [{...source,totalAmount:-doc.totalAmount,bookingEntries:doc.bookingEntries.map(e=>
        ({...e,debit:e.credit,credit:e.debit}))}];
    return [source];
  });
  const accounts=await tx.account.findMany({where:{companyId,isActive:true},select:{companyId:true,number:true,type:true,isActive:true,entryRole:true}});
  const {entries,sources}=financialEntries(companyId,d,principal,accounts,history);
  if(ordinary&&(!entries.length||(["debit","credit"] as const).some(side=>
    entries.reduce((sum,e)=>sum+e[side],0)!==Math.abs(d.totalAmount??0))))return empty(history.length?"NO_CONSENSUS":"NO_MATCH");
  const used=history.filter(h=>sources.includes(h.id)).map(h=>({
    receiptId:h.receiptId,documentId:h.id,voucherNumber:h.voucherNumber,bookAuditId:h.bookAuditId
  }));
  return {entries,sources,historyInfo:{status:used.length?"APPLIED":history.length?"NO_CONSENSUS":"NO_MATCH",sources:used}};
}

// Never infer product, payment or VAT rules from an unrecognised financial record.
export async function storedFinancialProposal(tx:Tx,doc:Prisma.AiDetectedDocumentGetPayload<true>,
  receipt:{companyId:number,sourceText:string|null,documentCount:number|null}){
  const f=ruleRecord(ruleRecord(ruleRecord(doc.extractionMetadata).canonicalExtraction).financialEvidence);
  const credit=doc.documentType==="CREDIT_NOTE"&&f.kind==="CREDIT"&&ruleRecord(f.vehicleCredit).withoutVat===true;
  if(doc.documentRole!=="BOOKABLE"||!doc.documentType||doc.classificationSource==="MANUAL"||
    (!credit&&(doc.documentType!=="ACCOUNTING_DOCUMENT"||!ordinaryKinds.includes(String(f.kind))))||
    !doc.receiptNumber||!doc.merchantName||!doc.totalAmount||(credit?doc.totalAmount>=0:doc.totalAmount<=0)||
    (f.reference!=null&&f.reference!==doc.receiptNumber)||(f.issuer!=null&&f.issuer!==doc.merchantName)||
    (credit ? -Math.abs(Number(ruleRecord(ruleRecord(f.printed).total).amount)) :
      ruleRecord(ruleRecord(f.printed).total).amount)!==doc.totalAmount||!Array.isArray(f.issues)||f.issues.length||
    ruleRecord(f.check).matches!==true||!Array.isArray(f.parts)||!f.parts.length||
    f.parts.some(p=>!p||typeof p.label!=="string"||typeof p.role!=="string"||!Number.isFinite(p.amount)||(!credit&&p.amount<0))||
    f.parts.reduce((sum,p)=>sum+Math.abs(p.amount),0)!==Math.abs(doc.totalAmount))return null;
  if(await tx.financialEvent.findFirst({where:{companyId:receipt.companyId,externalReference:doc.receiptNumber},select:{id:true}}))return null;
  const links=await tx.documentEntityLink.findMany({where:{...confirmedIssuerLink(receipt.companyId),
    documentId:doc.id,receiptId:doc.receiptId},select:{entity:{select:{identifierValue:true}}}});
  const issuer=financialIssuerId(doc.merchantKennitala,receipt.documentCount===1?receipt.sourceText:null,
    links.map(link=>link.entity.identifierValue??""),doc.merchantName);
  return financialProposal(tx,receipt.companyId,doc.receiptId,{
    merchantName:doc.merchantName,documentRole:doc.documentRole,documentType:doc.documentType,
    totalAmount:doc.totalAmount,loanInfo:null,financialEvidence:f as FinancialDocument["financialEvidence"]
  },issuer);
}

export async function attachFinancial(tx:Tx,companyId:number,created:Target,d:FinancialDocument,sourceText:string|null=null){
  if(d.documentRole==="REVIEW"||!d.receiptNumber||!d.merchantName)return;
  const {id:documentId,receiptId}=created;
  const f=d.financialEvidence;
  const loan=!!d.loanInfo;
  const ordinary=ordinaryKinds.includes(f.kind)||!!f.vehicleCredit;
  const issuerId=ordinary?financialIssuerId(d.merchantKennitala,sourceText,[],d.merchantName):null;
  const candidates=await tx.insightEntity.findMany({where:{companyId,status:"ACTIVE",
    ...(loan?{entityType:"LOAN",identifierType:"LOAN_NUMBER",identifierValue:d.receiptNumber,relationshipStatus:"CONFIRMED"}
      :{entityType:"ORGANIZATION",name:{equals:d.merchantName,mode:"insensitive" as const}})},
    include:{accountLinks:{where:{role:"LIABILITY_PRINCIPAL",status:"CONFIRMED",account:{companyId,isActive:true,type:{in:liability}}},
      select:{account:{select:{number:true}}}}},take:2});
  const candidate=candidates.length===1?candidates[0]:null;
  const entity=(f.vehicleCredit||f.vehicleSettlement)&&(!issuerId||candidate?.identifierType!=="KENNITALA")?null:
    issuerId&&candidate?.identifierType==="KENNITALA"&&
    financialIssuerId(candidate.identifierValue,null)!==issuerId?null:candidate;
  const lender=String(ruleRecord(entity?.metadata).lenderName??entity?.name.split(" – ")[0]??"");
  const principal=entity?.accountLinks.length===1?entity.accountLinks[0].account.number:null;
  if((!entity&&!ordinary)||loan&&(!principal||lender.toLowerCase()!==d.merchantName.toLowerCase())){
    await tx.aiDetectedDocument.update({where:{id:documentId},data:{documentRole:"REVIEW",
      summary:d.summary+(loan?" · Vantar ótvíræða staðfesta lánatengingu og skuldareikning.":" · Staðfesta þarf kröfuhafa.")}});
    return;
  }
  const link={documentId,receiptId,source:"SYSTEM"};
  if(entity)await tx.documentEntityLink.create({data:{...link,entityId:entity.id,role:loan?"LOAN":"COUNTERPARTY"}});
  const correction=f.kind==="CREDIT";
  const original=f.original??(f.kind==="NOTICE"?d.receiptNumber:null);
  const claim=!loan&&original&&entity?await findClaim(tx,companyId,original,entity.id):null;
  if(claim&&(correction||d.documentRole==="SUPPORTING")){
    await tx.documentFinancialEvent.create({data:{...link,eventId:claim.id,role:correction?"CORRECTION":"SUPPORTING"}});
  }
  if(d.documentRole!=="BOOKABLE")return;
  if(!loan&&await tx.financialEvent.findFirst({where:{companyId,externalReference:d.receiptNumber},select:{id:true}})){
    await tx.aiDetectedDocument.update({where:{id:documentId},data:{documentRole:"REVIEW",summary:d.summary+" · Númer þegar skráð. Athugaðu eldri kröfu."}});
    return;
  }
  const series=f.vehicleSettlement && (f.original||f.vehicleSettlement.series);
  const related=series && issuerId ? (await tx.aiDetectedDocument.findMany({
    where:{receipt:{companyId},receiptId:{not:receiptId},disposedAt:null,duplicateMarkedAt:null,
      OR:[{receiptNumber:series},{receiptNumber:{startsWith:series+"-"},documentType:"CREDIT_NOTE"}]},
    select:{id:true,receiptId:true,receiptNumber:true,merchantKennitala:true},take:12,
  })).filter(prior=>prior.receiptNumber!==d.receiptNumber &&
    financialIssuerId(prior.merchantKennitala,null)===issuerId)
    .map(({id,receiptId,receiptNumber})=>({documentId:id,receiptId,receiptNumber})) : [];
  const {entries,sources,historyInfo}=await financialProposal(tx,companyId,receiptId,d,issuerId,principal,entity?.id,claim?.documentLinks[0].documentId);
  const metadata=ruleRecord(created.extractionMetadata);
  const evidence={...f,...(series?{possibleRelated:related}:{}),sources,entityId:entity?.id??null,claimId:claim?.id??null,reference:d.receiptNumber,amount:d.totalAmount,issuer:d.merchantName};
  await tx.aiDetectedDocument.update({where:{id:documentId},data:{
    ...(!entity&&!issuerId?{documentRole:"REVIEW"}:{}),
    summary:[d.summary,loan&&"Staðfestur skuldareikningur "+principal,
      !entity&&!issuerId&&"Staðfesta þarf kröfuhafa.",
      sources.length?"Eldri bókunarskjöl: "+historyInfo.sources.map(h=>h.voucherNumber).join(", "):null,
      related.length?"Möguleg tengsl, óafstemmt: "+related.map(r=>r.receiptNumber+" (fylgiskjal "+r.receiptId+")").join(", "):null,
      correction&&!claim&&"Tenging við fyrri kröfu óstaðfest"].filter(Boolean).join(" · "),
    extractionMetadata:{...metadata,financialHistory:historyInfo,canonicalExtraction:{...ruleRecord(metadata.canonicalExtraction),financialEvidence:evidence,
      bookingEntries:entries}} as Prisma.InputJsonValue}});
  if(entries.length)await tx.aiDetectedDocumentEntry.createMany({data:entries.map(({account,text,debit,credit})=>({documentId,account,text,debit,credit}))});
}

// Called under the existing company lock, only during the normal review action.
export async function allowFinancialEvent(tx:Tx,companyId:number,d:Prisma.AiDetectedDocumentGetPayload<true>){
  const f=ruleRecord(ruleRecord(ruleRecord(d.extractionMetadata).canonicalExtraction).financialEvidence);
  if(!f.kind)return true;
  // The offset is not evidence of a new open liability or a bank transaction.
  if(f.vehicleSettlement)return false;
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
