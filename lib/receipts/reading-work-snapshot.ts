import type { Prisma } from "@/app/generated/prisma/client";

/** Compare authoritative user work before saving a slow reading result. Source extraction and diagnostics are excluded. */
export async function readingWorkSnapshot(db: Pick<Prisma.TransactionClient, "receipt">, receiptId: number) {
  return JSON.stringify(await db.receipt.findUniqueOrThrow({ where: { id: receiptId }, select: {
    fileHash: true, companyId: true, status: true, date: true, amount: true, description: true,
    merchantName: true, receiptNumber: true, aiAmount: true, aiDate: true, voucherNumber: true, aiApprovedAt: true,
    entries: { orderBy: { id: "asc" } }, aiBookingEntries: { orderBy: { id: "asc" } },
    aiDetectedDocuments: { orderBy: { id: "asc" }, select: { id: true, contentRevision: true, reviewedAt: true, approvedAt: true,
      disposedAt: true, disposition: true, duplicateMarkedAt: true, voucherNumber: true, bookingEntries: { orderBy: { id: "asc" } } } },
  } }));
}
