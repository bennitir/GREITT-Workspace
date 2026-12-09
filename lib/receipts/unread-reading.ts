import type { Prisma } from "@/app/generated/prisma/client";

/** A source is unread only before any analysis or manual accounting work. */
export function unreadReceiptWhere(companyId: number): Prisma.ReceiptWhereInput {
  return {
    companyId,
    status: { in: ["NEW", "NEEDS_ATTENTION"] },
    voucherNumber: null,
    aiApprovedAt: null,
    aiDetectedDocuments: { none: {} },
    aiBookingEntries: { none: {} },
    entries: { none: {} },
    AND: [
      // Older/partial writes can leave a timestamp without analysis output.
      // processingVersion is set during intake, so it is not evidence of a read.
      {
        OR: [
          { lastAnalyzedAt: null },
          {
            AND: [
              { lastAnalyzedAt: { not: null } },
              { merchantName: null },
              { merchantKennitala: null },
              { receiptNumber: null },
              { ocrText: null },
              { ocrConfidence: null },
              { ocrStatus: null },
              { aiDate: null },
              { aiAmount: null },
              { documentCount: null },
              { suggestedDebitAccount: null },
              { suggestedCreditAccount: null },
              { suggestedBookingText: null },
            ],
          },
        ],
      },
      { OR: [{ documentCount: null }, { documentCount: 0 }] },
      { OR: [{ storagePath: { not: null } }, { filePath: { not: null } }] },
      { OR: [".pdf", ".jpg", ".jpeg", ".png", ".webp"].map(extension => ({ fileName: { endsWith: extension, mode: "insensitive" as const } })) },
    ],
  };
}

// saveReceiptFile prefixes the original filename with Date.now() and a hyphen.
export function originalReceiptFileName(storedName: string | null) {
  return storedName?.replace(/^\d{13}-/, "") || "Fylgiskjal";
}

export type UnreadReceipt = { id: number; fileName: string; attention: boolean };
export type ReceiptReadResult = {
  receiptId: number;
  status: "READ" | "ATTENTION" | "SKIPPED" | "BUSY" | "FAILED";
  message: string;
};
