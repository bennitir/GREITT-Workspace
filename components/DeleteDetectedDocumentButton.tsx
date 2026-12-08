"use client";

import { useRef, useState } from "react";
import { ActionSpinner } from "@/components/ui/ActionForm";
import { unstable_rethrow } from "next/navigation";

export default function DeleteDetectedDocumentButton({
  canDelete,
  reviewedAt,
  onDelete,
}: {
  canDelete: boolean;
  reviewedAt: Date | string | null;
  onDelete: () => Promise<void>;
}) {
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const lock = useRef(false);
  const [error, setError] = useState("");
  const [deleted, setDeleted] = useState(false);
  if (!canDelete) {
  return null;
}

  if (!confirming) {
    return (
      <button
        type="button"
        onClick={() => setConfirming(true)}
        className="rounded bg-red-600 px-4 py-2 font-semibold text-white hover:bg-red-700"
      >
        Eyða þessu greinda fylgiskjali
      </button>
    );
  }

  return (
    <div className="mt-3 rounded border border-red-300 bg-red-50 p-3">
      <p className="font-bold text-red-700">
        ⚠️ Ertu viss um að þú viljir eyða þessu greinda fylgiskjali?
      </p>

      {reviewedAt && (
        <p className="mt-2 font-bold text-red-700">
          Þetta fylgiskjal hefur þegar verið yfirfarið.
        </p>
      )}

      <div className="mt-3 flex gap-2">
        <button
          type="button"
          disabled={deleting || deleted}
          aria-busy={deleting}
          onClick={async () => {
            if (lock.current || deleted) return;
            lock.current = true;
            setError("");
            setDeleting(true);
            try { await onDelete(); setDeleted(true); }
            catch (error) { unstable_rethrow(error); setError("Ekki tókst að staðfesta eyðingu. Athugaðu stöðu fylgiskjals og reyndu aftur."); }
            finally { lock.current = false; setDeleting(false); }
          }}
          className="rounded bg-red-700 px-4 py-2 font-semibold text-white disabled:opacity-50"
        >
          {deleting ? <><ActionSpinner />Eyðing í gangi…</> : deleted ? "Eyðingu lokið" : "Já, eyða"}
        </button>

        <button
          type="button"
          disabled={deleting}
          onClick={() => setConfirming(false)}
          className="rounded border px-4 py-2"
        >
          Hætta við
        </button>
      </div>
      {error && <p role="alert" className="mt-2 text-red-700">{error}</p>}
      {deleted && <p role="status" className="mt-2">Eyðingu lokið.</p>}
    </div>
  );
}
