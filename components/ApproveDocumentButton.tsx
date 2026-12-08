"use client";

import {
  formatDate,
  formatNumber,
} from "@/lib/locale";
import { useRef, useState } from "react";
import { ActionSpinner } from "@/components/ui/ActionForm";
import { useRouter } from "next/navigation";
import { approveDetectedDocument } from "@/app/actions/receiptActions";

export default function ApproveDocumentButton({
  documentId,
}: {
  documentId: number;
}) {
  const router = useRouter();

  const [error, setError] = useState("");
const [olderDocumentUrl, setOlderDocumentUrl] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [canBookAnyway, setCanBookAnyway] = useState(false);
  const bookingLock = useRef(false);
  const [booked, setBooked] = useState(false);

  function applyBookingResult(
    result: Awaited<ReturnType<typeof approveDetectedDocument>>
  ) {
    if (result.status === "BOOKED") {
      setBooked(true);
      setError("");
      setOlderDocumentUrl("");
      setCanBookAnyway(false);
      return true;
    }

    if (result.status === "OLDER_UNBOOKED") {
      setError(
        `Bókun stöðvuð. Eldra óbókað fylgiskjal er til frá ${formatDate(
          new Date(result.date)
        )}.`
      );
      setOlderDocumentUrl(
        `/fylgiskjol/${result.receiptId}?document=${result.documentId}`
      );
      setCanBookAnyway(false);
      return false;
    }

    setError(
      `Möguleg tvíbókun: ${result.merchantName} – ${formatNumber(
        result.totalAmount
      )} kr.` +
        (result.voucherNumber
          ? ` Fannst áður sem fylgiskjal ${result.voucherNumber}.`
          : " Sambærilegt fylgiskjal fannst áður.")
    );
    setOlderDocumentUrl(
      `/fylgiskjol/${result.receiptId}?document=${result.documentId}`
    );
    setCanBookAnyway(true);
    return false;
  }

  async function handleBook(force = false) {
    if (bookingLock.current || booked) return;
    bookingLock.current = true;
    try {
      setError("");
      setIsLoading(true);
      setCanBookAnyway(false);

      const result = await approveDetectedDocument(documentId, undefined, force);

      if (applyBookingResult(result)) {
        router.refresh();
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Ekki tókst að bóka fylgiskjalið."
      );
      setOlderDocumentUrl("");
      setCanBookAnyway(false);
    } finally {
      bookingLock.current = false;
      setIsLoading(false);
    }
  }

  return (
  <div className="mt-3">
    <button
      type="button"
      onClick={() => handleBook()}
      disabled={isLoading || booked}
      aria-busy={isLoading}
      className="rounded bg-blue-700 px-4 py-2 text-white disabled:opacity-50"
    >
      {isLoading ? <><ActionSpinner />Bókun í gangi…</> : booked ? "Fylgiskjal bókað" : "Bóka fylgiskjal"}
    </button>

    {booked && <p role="status" className="mt-2 text-emerald-700">Fylgiskjal bókað.</p>}
    {error && (
      <div role="alert" className="mt-3 rounded border border-yellow-300 bg-yellow-50 p-3 text-yellow-800">
        <div>⚠ {error}</div>

        <div className="mt-3 flex flex-wrap gap-2">
          {olderDocumentUrl && (
            <a
              href={olderDocumentUrl}
              className="inline-block rounded bg-yellow-700 px-3 py-2 text-white"
            >
              Opna eldra fylgiskjal
            </a>
          )}

          {canBookAnyway && (
            <button
              type="button"
              disabled={isLoading}
              onClick={() => handleBook(true)}
              className="rounded bg-orange-700 px-3 py-2 text-white disabled:opacity-50"
            >
              Bóka samt
            </button>
          )}
        </div>
      </div>
    )}
  </div>
    );
}
