import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getCompanyAccess } from "@/lib/core/access-control";
import { supabaseAdmin } from "@/lib/supabase";
import { formatDate, formatNumber } from "@/lib/locale";
import { compareDuplicateFields, duplicateDocumentStatus } from "@/lib/receipts/duplicate-comparison";
import ReceiptReviewSourceViewer from "./ReceiptReviewSourceViewer";

export default async function ReceiptDuplicateEvidence({ companyId, documentId, language }: {
  companyId: number; documentId: number; language: "is" | "en" | "pl" | "sr";
}) {
  if (!(await getCompanyAccess(companyId)).allowed) return null;
  const current = await prisma.aiDetectedDocument.findFirst({
    where: { id: documentId, receipt: { companyId } },
    include: { receipt: true },
  });
  if (!current?.duplicateMarkedAt) return null;
  if (!current.duplicateOfDocumentId) {
    return <p className="mt-3 text-sm">Tenging við eldra skjal var ekki varðveitt. Ekki er hægt að sýna hvaða skjal olli viðvöruninni.</p>;
  }
  // Resolve the stored link only, within the authorized company. Never broaden
  // discovery or sign a Storage URL for a document outside this boundary.
  const older = await prisma.aiDetectedDocument.findFirst({
    where: { id: current.duplicateOfDocumentId, receipt: { companyId } },
    include: { receipt: true },
  });
  if (!older) {
    return <p className="mt-3 text-sm">Tengda eldra skjalið er ekki tiltækt innan þessa fyrirtækis. Forsendur eru ekki endurgerðar.</p>;
  }
  const event = await prisma.auditEvent.findFirst({
    where: {
      companyId, entityType: "AiDetectedDocument", entityId: current.id,
      parentEntityType: "AiDetectedDocument", parentEntityId: older.id,
      action: "POSSIBLE_DUPLICATE_DETECTED_ON_INGEST",
    },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    select: { createdAt: true, description: true },
  });
  async function sourceUrl(receipt: NonNullable<typeof older>["receipt"]) {
    if (!receipt.storagePath) return receipt.filePath;
    const { data } = await supabaseAdmin.storage.from("fylgiskjol")
      .createSignedUrl(receipt.storagePath, 60 * 10);
    return data?.signedUrl ?? null;
  }
  const urls = await Promise.all([sourceUrl(current.receipt), sourceUrl(older.receipt)]);
  const rows = compareDuplicateFields(current, older);
  const display = (value: string | number | Date | null) => value === null || value === ""
    ? "Ekki skráð" : value instanceof Date ? formatDate(value)
      : typeof value === "number" ? formatNumber(value) : value;

  return <div className="mt-3 space-y-4 text-sm">
    <div>
      <p className="font-semibold">Varðveitt tenging við eldra skjal</p>
      <p>Fylgiskjal #{older.receiptId} · undirskjal #{older.id} · fylgiskjalsnúmer {older.voucherNumber ?? older.receipt.voucherNumber ?? "ekki úthlutað"}</p>
      <p>Staða: {duplicateDocumentStatus({ ...older,
        voucherNumber: older.voucherNumber ?? older.receipt.voucherNumber })}</p>
      {event ? <p className="mt-2">Skráð við innlestur {formatDate(event.createdAt)}: {event.description ?? "Mögulegt tvírit greint."}</p>
        : <p className="mt-2">Enginn varðveittur innlestraratburður fannst fyrir þessa tengingu.</p>}
      <p>Nákvæmar samsvörunarforsendur við merkingu voru ekki varðveittar. Kerfið geymir eina tengingu fyrir þessa viðvörun; hér eru ekki áætluð önnur möguleg tvírit.</p>
    </div>
    <div className="overflow-x-auto">
      <table className="w-full text-left">
        <caption className="mb-2 text-left font-semibold">Núverandi gögn – samanburður, ekki varðveittar forsendur viðvörunar</caption>
        <thead><tr><th className="p-2">Atriði</th><th className="p-2">Þetta skjal #{current.receiptId} / #{current.id}</th><th className="p-2">Eldra skjal #{older.receiptId} / #{older.id}</th><th className="p-2">Samanburður</th></tr></thead>
        <tbody>{rows.map(row => <tr key={row.label} className="border-t border-amber-200">
          <th scope="row" className="p-2">{row.label}</th>
          <td className="max-w-64 break-words p-2">{display(row.current)}</td>
          <td className="max-w-64 break-words p-2">{display(row.older)}</td>
          <td className="p-2">{row.comparison}</td>
        </tr>)}</tbody>
      </table>
      <p className="mt-2">Nöfn og númer eru borin saman með sömu stöðlun og við innlestur. Vantar gögn merkir að samanburður er ófullnægjandi.</p>
    </div>
    <div className="flex flex-wrap gap-3">
      <Link href={`/fylgiskjol/${older.receiptId}?document=${older.id}`} target="_blank" rel="noopener noreferrer" className="underline">Opna eldra fylgiskjal í nýjum flipa</Link>
      {urls[1] && <a href={urls[1]} target="_blank" rel="noopener noreferrer" className="underline">Opna eldra frumskjal</a>}
    </div>
    <details className="rounded border border-amber-300 bg-white p-3">
      <summary className="cursor-pointer font-semibold">Bera saman bæði frumskjöl</summary>
      <div className="mt-3 grid gap-4 xl:grid-cols-2">
        {[current, older].map((doc, index) => <div key={doc.id}>
          <h4 className="mb-2 font-semibold">{index === 0 ? "Þetta skjal" : "Eldra skjal"} #{doc.receiptId} / #{doc.id}</h4>
          {urls[index] ? <ReceiptReviewSourceViewer sourceUrl={urls[index]!}
            isPdf={(doc.receipt.fileName ?? doc.receipt.storagePath ?? doc.receipt.filePath ?? "").toLowerCase().includes(".pdf")}
            language={language} compact info={{
              merchant: doc.merchantName ?? "Ekki skráð", documentId: doc.id,
              canEditMerchant: false, dateLabel: display(doc.date), amountLabel: display(doc.totalAmount),
              receiptNumber: doc.receiptNumber, voucherNumber: doc.voucherNumber,
              pageNumber: doc.pageNumber, documentPosition: null, bookingLines: [],
            }} /> : <p>Frumskjal er ekki tiltækt.</p>}
        </div>)}
      </div>
    </details>
  </div>;
}
