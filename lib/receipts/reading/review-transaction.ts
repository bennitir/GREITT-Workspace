import type { Prisma } from "@/app/generated/prisma/client";
import { confirmationAction } from "./confirmation";
import type { FieldEvidence } from "./field-evidence";
import { planReview, reviewKeys } from "./review-fields";

export async function reviewReadingFields(tx:Prisma.TransactionClient,companyId:number,userId:number,
  receiptId:number,revision:string,form:FormData,mode:"DRAFT"|"REVIEW") {
  const where={
    id:receiptId,companyId,status:"NEW",voucherNumber:null,aiApprovedAt:null,
    analysisLeaseUntil:null,entries:{none:{}},aiBookingEntries:{none:{}},aiDetectedDocuments:{none:{}},
  };
  const receipt=await tx.receipt.findFirst({where});
  const diagnostic=receipt?.readingDiagnostic as {
    state?:string;sourceHash?:string;fieldEvidence?:FieldEvidence;finishedAt?:string
  } | null;
  const evidence=diagnostic?.fieldEvidence;
  if(!receipt || !receipt.sourceText || !evidence?.fields || !evidence.textExtracted ||
     !["AI_OFF","AI_ASK","AI_BLOCKED","FAILED"].includes(diagnostic?.state ?? "") ||
     !diagnostic?.sourceHash || diagnostic.sourceHash!==(receipt.sourceTextHash ?? receipt.fileHash) ||
     receipt.updatedAt.toISOString()!==revision)
    throw new Error("Gögn hafa breyst eða frumheimild vantar. Endurhlaðið yfirferðinni.");
  const inputs=Object.fromEntries(reviewKeys.map(key=>[key,form.get(key)]));
  const plan=planReview(evidence,receipt,inputs as Parameters<typeof planReview>[2],receipt.sourceText);
  const reviewed=mode==="REVIEW";
  const updatedAt=new Date(Math.max(Date.now(),receipt.updatedAt.getTime()+1));
  const snapshot={version:1,userId,at:updatedAt.toISOString(),corrections:plan.corrections};
  const readingDiagnostic={...diagnostic,...(reviewed
    ? {review:{...snapshot,values:plan.values}}
    : {reviewDraft:snapshot})} as unknown as Prisma.InputJsonObject;
  const updated=await tx.receipt.updateMany({
    where:{...where,updatedAt:receipt.updatedAt},
    data:{updatedAt,readingDiagnostic,...(reviewed?{...plan.data,status:"REVIEWED"}:{})},
  });
  if(updated.count!==1) throw new Error("Skjalið breyttist á meðan. Ekkert vistað.");
  if(!reviewed) return updatedAt.toISOString();
  await tx.auditEvent.create({data:{
    companyId,userId,entityType:"Receipt",entityId:receiptId,action:"REVIEW_READING",source:"USER",
    description:"Yfirfór reiti fylgiskjals.",afterData:plan.values,
    metadata:{...snapshot,reader:evidence.reader,sourceHash:diagnostic.sourceHash,scope:"COMPANY_ONLY"},
  }});
  for(const field of ["number","date"] as const) {
    const item=plan.learning[field];
    if(!item) continue;
    // Company evidence only. Never a publication or a trusted rule input.
    await tx.auditEvent.create({data:{
      companyId,userId,entityType:"Receipt",entityId:receiptId,action:confirmationAction,source:"USER",
      description:(field==="number"?"Reikningsnúmer":"Reikningsdagur")+
        (item.kind==="ACCEPTED"?" staðfest úr lestri.":" leiðrétt við frumskjal."),
      beforeData:{field,registered:null,suggested:evidence.fields[field].value,status:evidence.fields[field].status},
      afterData:{field,registered:item.value},
      metadata:{version:1,scope:"COMPANY_ONLY",kind:item.kind,reader:evidence.reader,
        knowledge:evidence.knowledge ?? null,sourceHash:diagnostic.sourceHash,attempt:diagnostic.finishedAt ?? null,
        observation:item.observation,proposal:item.proposal,activation:"NONE",
        rules:evidence.fields[field].candidates.flatMap(c=>c.rule?[c.rule]:[])},
    }});
  }
  return updatedAt.toISOString();
}
