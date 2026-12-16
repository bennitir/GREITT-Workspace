"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getEffectiveUser, requireActiveCompanyPrepareBookkeepingAccess } from "@/lib/core/access-control";
import { reviewReadingFields } from "@/lib/receipts/reading/review-transaction";
import type { LearnableField } from "@/lib/receipts/reading/knowledge";
import { loadPersonalHints, withdrawAction } from "@/lib/receipts/reading/personal-hints";
import type { FieldEvidence } from "@/lib/receipts/reading/field-evidence";

export async function saveReadingDraft(receiptId:number,revision:string,form:FormData) {
  const companyId=await requireActiveCompanyPrepareBookkeepingAccess();
  const user=await getEffectiveUser();
  if(!user || !Number.isSafeInteger(receiptId)) throw new Error("Ógild aðgerð.");
  return prisma.$transaction(tx=>reviewReadingFields(tx,companyId,user.id,receiptId,revision,form,"DRAFT"),
    {isolationLevel:"Serializable"});
}

export async function withdrawReadingHint(receiptId:number,revision:string,field:LearnableField) {
  const companyId=await requireActiveCompanyPrepareBookkeepingAccess();
  const user=await getEffectiveUser();
  if(!user || !Number.isSafeInteger(receiptId)) throw new Error("Ógild aðgerð.");
  await prisma.$transaction(async tx=>{
    const r=await tx.receipt.findFirstOrThrow({where:{id:receiptId,companyId,status:"NEW"}});
    const d=r.readingDiagnostic as {fieldEvidence?:FieldEvidence;sourceHash?:string}|null;
    if(!d?.fieldEvidence || !r.sourceText || !d.sourceHash || revision!==r.updatedAt.toISOString())
      throw new Error("Endurhlaðið yfirferð.");
    const hints=await loadPersonalHints(tx,{companyId,userId:user.id,receiptId,sourceHash:d.sourceHash},r.sourceText,d.fieldEvidence);
    const hint=hints.find(h=>h.field===field);
    if(!hint) throw new Error("Vísbending er ekki lengur virk.");
    await tx.auditEvent.create({data:{companyId,userId:user.id,entityType:"Receipt",entityId:receiptId,
      action:withdrawAction,source:"USER",description:"Slökkt á persónulegri lestrarvísbendingu.",
      metadata:{version:1,evidenceIds:hint.evidenceIds}}});
  },{isolationLevel:"Serializable"});
  revalidatePath("/fylgiskjol/"+receiptId);
}
