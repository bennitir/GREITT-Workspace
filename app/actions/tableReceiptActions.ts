"use server";
import { prisma } from "@/lib/prisma";
import { Prisma } from "@/app/generated/prisma/client";
import { revalidatePath } from "next/cache";
import { getEffectiveUser, requireActiveCompanyPrepareBookkeepingAccess, requireActiveCompanyReviewBookkeepingAccess } from "@/lib/core/access-control";
import { lockDocumentIdentityCompany } from "@/lib/receipts/document-instance-service";
import { TABLE_KINDS, deriveTableRow, mappingSignature, tableSource, validateMapping, type TableMapping, type TableKind } from "@/lib/receipts/table-source";
import { assertTableDraft, assertTableBookingEntries, tableRowEvidence, tableRowFingerprint, tableRows, type TableRowEvidence } from "@/lib/receipts/table-workflow";
import { invalidateReviewedFinancialDerivationsForContentChange } from "@/lib/receipts/financial-event-materialization";
import { tableContext, tableCanonicalMetadata, tableBookingText, tableRuleEntryText } from "@/lib/receipts/table-context";
import { suggestTableBooking } from "@/lib/receipts/table-suggestions";
import { preserveHistoricalDecisions } from "@/lib/receipts/historical-accounting-decisions";

const json = (value: unknown) => JSON.parse(JSON.stringify(value)) as Prisma.InputJsonValue;
const refresh = (id: number) => { revalidatePath(`/fylgiskjol/${id}`); revalidatePath("/fylgiskjol"); };

export async function confirmTableMapping(receiptId: number, revision: number, mapping: TableMapping, reuseMapping: boolean) {
  const companyId = await requireActiveCompanyPrepareBookkeepingAccess();
  const user = await getEffectiveUser();
  if (!user) throw new Error("Innskráning er nauðsynleg.");
  await prisma.$transaction(async tx => {
    await lockDocumentIdentityCompany(tx, companyId);
    const receipt = await tx.receipt.findFirst({ where: { id: receiptId, companyId }, include: { aiDetectedDocuments: true } });
    const source = tableSource(receipt?.deterministicData);
    if (!receipt || !source || !receipt.fileHash || receipt.status === "APPROVED" || receipt.voucherNumber != null) throw new Error("Óbókað töflufylgiskjal fannst ekki.");
    if (source.revision !== revision || source.confirmedSheets?.includes(mapping.sheet)) throw new Error("Dálkatengingar þessa blaðs hafa þegar verið staðfestar. Unnar hreyfingar eru varðveittar; leiðréttu einstök drög í yfirferð.");
    validateMapping(source, mapping);
    const confirmed = { ...source, mapping, revision: source.revision + 1, confirmedAt: new Date().toISOString(), confirmedBy: user.id, reuseMapping, confirmedSheets: [...(source.confirmedSheets ?? []), mapping.sheet], confirmedMappings: {...source.confirmedMappings,[String(mapping.sheet)]:mapping} };
    const rows = tableRows(confirmed);
    if (!rows.length || rows.length > 1000) throw new Error("Veldu töflu með 1–1.000 hreyfingum.");
    // Materialize every row now: partial posting must never close the parent
    // while not-yet-visited rows remain outside the ordinary review workflow.
    const groups = mapping.documentType === "INVOICE" ? [rows] : rows.map(row => [row]);
    for (const group of groups) {
      const row = group[0];
      const derived = mapping.documentType === "INVOICE" ? { ...deriveTableRow(confirmed, row), amount: null, kind: "UNKNOWN" as const, description: "Reikningur úr töflu", hasFormula: group.some(r => r.cells.some(c => Boolean(c.formula))) } : deriveTableRow(confirmed, row);
      const fingerprint = mapping.documentType === "INVOICE" ? `TABLE_INVOICE_V1:${receipt.fileHash}:${mapping.sheet}` : tableRowFingerprint(confirmed, row);
      const duplicate = await tx.aiDetectedDocument.findFirst({ where: { receipt: { companyId }, OR: [{documentFingerprint: fingerprint}, {extractionMetadata:{path:["tableIdentity"],equals:fingerprint}}] }, select: { id: true, voucherNumber: true } });
      const evidence:TableRowEvidence={version:"TABLE_ROW_V1",sourceHash:receipt.fileHash,sheet:source.sheets[mapping.sheet].name,row:row.number,sourceRows:group.map(r=>r.number),mapping,raw:row,derived,kind:derived.kind};
      const context=tableContext(confirmed,evidence);
      await tx.aiDetectedDocument.create({ data: {
        receiptId, summary: `${derived.description || `Hreyfing ${row.number}`}\n${context.summary}`,merchantName:context.merchant||null,
        date: derived.date ? new Date(derived.date) : null, totalAmount: derived.amount === null ? null : Math.abs(derived.amount),
        documentType: "STATEMENT", documentRole: "REVIEW", classificationSource: "DETERMINISTIC_TABLE",
        // Include row position only for same-source duplicates. Both remain
        // visible; an exact cross-report match is held for explicit review.
        documentFingerprint: duplicate ? `${fingerprint}:${receipt.fileHash}:${mapping.sheet}:${row.number}` : fingerprint,
        processingVersion: "TABLE_SOURCE_V1", needsAttentionAt: derived.kind === "UNKNOWN" || derived.hasFormula ? new Date() : null,
        duplicateMarkedAt: duplicate ? new Date() : null, duplicateOfDocumentId: duplicate?.id ?? null, duplicateVoucherNumber: duplicate?.voucherNumber ?? null,
        extractionMetadata: json({tableRow:evidence,tableIdentity:fingerprint}),
      } });
    }
    await tx.receipt.update({ where: { id: receiptId }, data: { deterministicData: json({ ...(receipt.deterministicData as object), tableSource: confirmed }), documentCount: receipt.aiDetectedDocuments.length + groups.length, description: mapping.documentType === "INVOICE" ? "Reikningur úr töflu — bíður yfirferðar" : "Hreyfingayfirlit — bíður yfirferðar" } });
    await tx.auditEvent.create({ data: { companyId, userId: user.id, entityType: "Receipt", entityId: receiptId, action: "TABLE_MAPPING_CONFIRMED", source: "USER", description: "Dálkatengingar staðfestar; óbókaðar hreyfingar stofnaðar.", metadata: json({ mapping, reuseMapping, signature: mappingSignature(confirmed), rows: rows.length, sourceHash: receipt.fileHash }) } });
  }, { timeout: 30000 });
  refresh(receiptId);
}

export async function prepareTableRow(documentId: number, input: { kind: TableKind; amount: number; date: string; description: string; merchant: string; debitAccount: string; creditAccount: string; reason: string; cashDirection: "IN"|"OUT"|"NONE"; useRules?: boolean }) {
  const companyId = await requireActiveCompanyPrepareBookkeepingAccess();
  const user = await getEffectiveUser();
  if (!user) throw new Error("Innskráning er nauðsynleg.");
  if (!TABLE_KINDS.includes(input.kind)) throw new Error("Ógild hreyfingategund.");
  const receiptId = await prisma.$transaction(async tx => {
    await lockDocumentIdentityCompany(tx, companyId);
    const doc = await tx.aiDetectedDocument.findFirst({ where: { id: documentId, receipt: { companyId } }, include: { receipt: true, bookingEntries: true } });
    const evidence = tableRowEvidence(doc?.extractionMetadata);
    if (!doc || !evidence || evidence.sourceHash !== doc.receipt.fileHash) throw new Error("Frumheimild hreyfingar fannst ekki.");
    if (doc.approvedAt || doc.reviewedAt || doc.disposedAt || doc.duplicateMarkedAt || doc.bookingEntries.length || doc.receipt.status === "APPROVED" || doc.receipt.voucherNumber != null) throw new Error("Hreyfingin er þegar í vinnslu eða þarfnast tvíritayfirferðar. Opnaðu hana í yfirferð.");
    assertTableDraft(input, evidence);
    if (!["IN","OUT","NONE"].includes(input.cashDirection) || (["PAYMENT","REFUND"].includes(input.kind) && input.cashDirection === "NONE")) throw new Error("Staðfestu hvort greiðslan fór inn á eða út af banka. Formerki yfirlitsins eitt nægir ekki.");
    if (!input.merchant.trim() || input.merchant.length > 250 || input.description.length > 1000 || input.reason.length > 2000) throw new Error("Skráðu viðskiptaaðila og hæfilega stuttan texta.");
    const accounts = await tx.account.findMany({ where: { companyId, isActive: true, number: { in: [input.debitAccount, input.creditAccount] } }, select: { number: true, entryRole: true } });
    if (accounts.length !== 2) throw new Error("Reikningslyklar þurfa að tilheyra virka fyrirtækinu.");
    if (["PAYMENT", "REFUND"].includes(input.kind) && accounts.some(a => ["EXPENSE", "REVENUE", "INCOME"].includes(a.entryRole))) throw new Error("Greiðsla eða endurgreiðsla er uppgjör. Veldu efnahagslykla; skráðu kostnað eða leiðréttingu í sérstakri einingu.");
    const source=tableSource(doc.receipt.deterministicData);
    if(!source)throw new Error("Frumtafla fannst ekki.");
    const context=tableContext(source,evidence);
    const canonical=tableCanonicalMetadata(context,input.kind);
    let entries=[{account:input.debitAccount,text:input.description.trim(),debit:input.amount,credit:0},{account:input.creditAccount,text:input.description.trim(),debit:0,credit:input.amount}];
    let ruleMetadata:Record<string,unknown>={};
    if(input.useRules){
      if(evidence.mapping.documentType!=="STATEMENT"||input.merchant.trim()!==context.merchant||input.description.trim()!==tableBookingText(context,input.kind)||input.amount!==Math.abs(context.amount??NaN)||input.date!==context.date)throw new Error("Lesin gildi hafa verið leiðrétt. Taktu hakið af staðfestum reglum og staðfestu handvirka tillögu.");
      const proposed=await suggestTableBooking(tx,companyId,context,input.kind,input.amount);
      if(!proposed.suggestion)throw new Error("Engin ótvíræð staðfest regla fannst lengur. Endurhlaðið yfirferð.");
      entries=proposed.suggestion.entries.map(e=>({...e,text:tableRuleEntryText(input.description,context.description,e.text)}));
      if(entries.find(e=>e.debit>0)?.account!==input.debitAccount || (entries.some(e=>e.credit>0)&&entries.find(e=>e.credit>0)?.account!==input.creditAccount))throw new Error("Reikningslyklar víkja frá staðfestri tillögu. Taktu hakið af reglum fyrir handvirka breytingu.");
      const credit=entries.reduce((s,e)=>s+e.credit,0);
      if(credit===0)entries.push({account:input.creditAccount,text:input.description.trim(),debit:0,credit:input.amount});
      if(entries.reduce((s,e)=>s+e.debit,0)!==input.amount||entries.reduce((s,e)=>s+e.credit,0)!==input.amount)throw new Error("Staðfest tillaga er ekki í jafnvægi.");
      const used=await preserveHistoricalDecisions(tx,companyId,user.id,proposed.suggestion.used);
      ruleMetadata={tableRuleSuggestion:{used,vatStatus:proposed.suggestion.vatStatus,vehicle:proposed.vehicle,confirmedBy:user.id},...(proposed.suggestion.vatDeduction?{vatDeduction:proposed.suggestion.vatDeduction}:{})};
    }
    const metadata={...(doc.extractionMetadata as object),...canonical,...ruleMetadata,tableRow:{...evidence,kind:input.kind,draft:{amount:input.amount,date:input.date,description:input.description,reason:input.reason,cashDirection:input.cashDirection,userId:user.id,at:new Date().toISOString()}}};
    const allAccounts=await tx.account.findMany({where:{companyId,isActive:true},select:{number:true,entryRole:true}});
    assertTableBookingEntries(metadata,entries,allAccounts);
    const type = input.kind === "PAYMENT" || input.kind === "REFUND" ? "PAYMENT_CONFIRMATION" : "ACCOUNTING_DOCUMENT";
    await tx.aiDetectedDocument.update({ where: { id: doc.id }, data: {
      date: new Date(input.date), totalAmount: input.amount, summary: `${input.description.trim()}\n${context.summary}`, merchantName: input.merchant.trim(),
      documentType: type, documentRole: "BOOKABLE", classificationSource: "USER_TABLE", classifiedAt: new Date(), needsAttentionAt: null,
      contentRevision: { increment: 1 }, reviewedAt: null, reviewedContentRevision: null,
      extractionMetadata: json(metadata),
      bookingEntries: { create: entries },
    } });
    await tx.auditEvent.create({ data: { companyId, userId: user.id, entityType: "AiDetectedDocument", entityId: doc.id, parentEntityType: "Receipt", parentEntityId: doc.receiptId, action: "TABLE_DRAFT_PREPARED", source: "USER", description: "Bókari útbjó óbókuð drög úr töfluhreyfingu.", metadata: json({ ...input, sourceHash: evidence.sourceHash, sheet: evidence.sheet, row: evidence.row, derived: evidence.derived }) } });
    return doc.receiptId;
  }, {timeout:30000});
  refresh(receiptId);
}

export async function retainTableRowAsSource(documentId: number, reason: string) {
  const companyId = await requireActiveCompanyReviewBookkeepingAccess();
  const user = await getEffectiveUser();
  if (!user || !reason.trim() || reason.length > 1000) throw new Error("Skráðu ástæðu fyrir varðveislu án bókunar.");
  const receiptId = await prisma.$transaction(async tx => {
    await lockDocumentIdentityCompany(tx, companyId);
    const doc = await tx.aiDetectedDocument.findFirst({ where: { id: documentId, receipt: { companyId } }, include: { bookingEntries: true, receipt: true } });
    if (!doc || !tableRowEvidence(doc.extractionMetadata) || doc.approvedAt || doc.reviewedAt || doc.disposedAt || doc.bookingEntries.length || doc.receipt.status === "APPROVED") throw new Error("Hreyfingin er þegar afgreidd eða í bókunarvinnslu.");
    await tx.aiDetectedDocument.update({ where: { id: documentId }, data: { documentRole: "SUPPORTING", disposition: "SUPPORTING_RESOLVED", dispositionReason: reason.trim(), disposedAt: new Date(), disposedById: user.id, needsAttentionAt: null } });
    await tx.auditEvent.create({ data: { companyId, userId: user.id, entityType: "AiDetectedDocument", entityId: documentId, parentEntityType: "Receipt", parentEntityId: doc.receiptId, action: "TABLE_ROW_RETAINED", source: "USER", description: reason.trim() } });
    return doc.receiptId;
  });
  refresh(receiptId);
}

export async function correctTableClassification(documentId:number, revision:number, kind:TableKind, cashDirection:"IN"|"OUT"|"NONE", reason:string) {
  const companyId=await requireActiveCompanyPrepareBookkeepingAccess();
  const user=await getEffectiveUser();
  if(!user || !reason.trim() || reason.length>2000 || !TABLE_KINDS.includes(kind) || ["UNKNOWN","BALANCE"].includes(kind) || !["IN","OUT","NONE"].includes(cashDirection))throw new Error("Veldu tegund og skráðu skýringu á leiðréttingu.");
  if(["PAYMENT","REFUND"].includes(kind)&&cashDirection==="NONE")throw new Error("Staðfestu greiðslustefnu.");
  const receiptId=await prisma.$transaction(async tx=>{
    await lockDocumentIdentityCompany(tx,companyId);
    const doc=await tx.aiDetectedDocument.findFirst({where:{id:documentId,receipt:{companyId}},include:{bookingEntries:true,receipt:true}});
    const evidence=tableRowEvidence(doc?.extractionMetadata);
    if(!doc||!evidence?.draft||doc.approvedAt||doc.voucherNumber!==null||doc.disposedAt||doc.duplicateMarkedAt||doc.contentRevision!==revision||doc.receipt.status==="APPROVED")throw new Error("Ekki er hægt að leiðrétta þessa útgáfu. Endurhlaðið yfirferð.");
    const source=tableSource(doc.receipt.deterministicData);
    if(!source)throw new Error("Frumtafla fannst ekki.");
    const metadata={...(doc.extractionMetadata as object),...tableCanonicalMetadata(tableContext(source,evidence),kind),tableRow:{...evidence,kind,draft:{...evidence.draft,cashDirection}}};
    const accounts=await tx.account.findMany({where:{companyId,isActive:true},select:{number:true,entryRole:true}});
    assertTableBookingEntries(metadata,doc.bookingEntries,accounts);
    // Reuse the canonical guard: reconciled or paid evidence cannot change.
    await invalidateReviewedFinancialDerivationsForContentChange(tx,{companyId,documentId});
    const changed=await tx.aiDetectedDocument.updateMany({where:{id:documentId,contentRevision:revision,approvedAt:null,voucherNumber:null},data:{extractionMetadata:json(metadata),documentType:["PAYMENT","REFUND"].includes(kind)?"PAYMENT_CONFIRMATION":"ACCOUNTING_DOCUMENT",contentRevision:{increment:1},reviewedAt:null,reviewedContentRevision:null,classificationSource:"USER_TABLE",classifiedAt:new Date()}});
    if(changed.count!==1)throw new Error("Hreyfingin breyttist á meðan unnið var með hana.");
    await tx.auditEvent.create({data:{companyId,userId:user.id,entityType:"AiDetectedDocument",entityId:documentId,parentEntityType:"Receipt",parentEntityId:doc.receiptId,action:"TABLE_CLASSIFICATION_CORRECTED",source:"USER",description:reason.trim(),metadata:json({before:{kind:evidence.kind,cashDirection:evidence.draft.cashDirection},after:{kind,cashDirection},revision:revision+1})}});
    return doc.receiptId;
  });
  refresh(receiptId);
}
