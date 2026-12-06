import { prisma } from "@/lib/prisma";
import { tableSource, type TableMapping } from "@/lib/receipts/table-source";
import { tableRowEvidence } from "@/lib/receipts/table-workflow";
import TableReceiptReview, { type TableReviewDocument } from "./TableReceiptReview";

export default async function TableReceiptPanel({ receiptId, companyId, canPrepare, canReview, selectedDocumentId }: {receiptId:number;companyId:number;canPrepare:boolean;canReview:boolean;selectedDocumentId?:number|null}) {
  // Caller has already checked company read access; every query is scoped too.
  const receipt=await prisma.receipt.findFirst({where:{id:receiptId,companyId},include:{aiDetectedDocuments:{orderBy:{id:"asc"},include:{bookingEntries:true}}}});
  const source=tableSource(receipt?.deterministicData);
  if(!receipt||!source)return null;
  const [accounts,history,reconciliations]=await Promise.all([
    prisma.account.findMany({where:{companyId,isActive:true},select:{number:true,name:true},orderBy:{number:"asc"}}),
    prisma.auditEvent.findMany({where:{companyId,action:"TABLE_MAPPING_CONFIRMED",metadata:{path:["reuseMapping"],equals:true}},select:{metadata:true},orderBy:{createdAt:"desc"},take:100}),
    prisma.financialReconciliationParticipant.findMany({where:{sourceType:"AI_DETECTED_DOCUMENT",sourceKey:{in:receipt.aiDetectedDocuments.map(d=>String(d.id))},reconciliation:{companyId,status:"CONFIRMED"}},select:{sourceKey:true}}),
  ]);
  const savedMappings=history.flatMap(h=>{const m=h.metadata as {signature?:string;mapping?:TableMapping}|null;return m?.signature&&m.mapping?[{signature:m.signature,mapping:m.mapping}]:[];});
  const documents:TableReviewDocument[]=receipt.aiDetectedDocuments.flatMap(d=>{
    const evidence=tableRowEvidence(d.extractionMetadata);if(!evidence)return [];
    return [{id:d.id,revision:d.contentRevision,evidence,status:d.voucherNumber!==null?"Bókað":d.disposedAt?"Varðveitt án bókunar":d.duplicateMarkedAt?"Mögulegt tvírit":d.reviewedAt?"Yfirfarið":d.bookingEntries.length?"Drög":"Óunnið",drafted:d.bookingEntries.length>0,finished:Boolean(d.approvedAt||d.disposedAt),duplicate:Boolean(d.duplicateMarkedAt),voucher:d.voucherNumber,entries:d.bookingEntries.map(e=>({account:e.account,debit:e.debit,credit:e.credit})),reconciled:reconciliations.some(r=>r.sourceKey===String(d.id))}];
  });
  return <TableReceiptReview key={`${receipt.id}:${source.revision}`} receiptId={receipt.id} source={source} documents={documents} accounts={accounts} canPrepare={canPrepare} canReview={canReview} savedMappings={savedMappings} selectedDocumentId={selectedDocumentId}/>;
}
