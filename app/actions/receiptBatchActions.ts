"use server";

import { prisma } from "@/lib/prisma";
import { readingStateLabel } from "@/lib/receipts/reading-diagnostic";
import { requireActiveCompanyPrepareBookkeepingAccess } from "@/lib/core/access-control";
import { originalReceiptFileName, unreadReceiptWhere, type UnreadReceipt } from "@/lib/receipts/unread-reading";

/** Snapshot at the explicit start of a batch, never an automatically growing queue. */
export async function listUnreadReceipts(expectedCompanyId: number): Promise<UnreadReceipt[]> {
  const companyId = await requireActiveCompanyPrepareBookkeepingAccess();
  if (companyId !== expectedCompanyId) throw new Error("Virkt fyrirtæki hefur breyst. Endurhlaðið vinnulistanum.");
  const receipts = await prisma.receipt.findMany({
    where: unreadReceiptWhere(companyId),
    select: { id: true, fileName: true, status: true, readingDiagnostic: true },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
  });
  return receipts.map(receipt => ({ id: receipt.id, fileName: originalReceiptFileName(receipt.fileName), attention: receipt.status === "NEEDS_ATTENTION", readingLabel: receipt.readingDiagnostic ? readingStateLabel(receipt.readingDiagnostic) : undefined }));
}
