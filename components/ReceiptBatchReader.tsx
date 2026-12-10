"use client";

import { readingStateLabel } from "@/components/ReceiptReadingDiagnostic";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { listUnreadReceipts } from "@/app/actions/receiptBatchActions";
import { readUnreadReceipt } from "@/app/actions/receiptActions";
import { ActionSpinner } from "@/components/ui/ActionForm";
import type { ReceiptReadResult, UnreadReceipt } from "@/lib/receipts/unread-reading";

type Outcome = ReceiptReadResult & { fileName: string };

export default function ReceiptBatchReader({ companyId, receipts, canRead }: {
  companyId: number;
  receipts: UnreadReceipt[];
  canRead: boolean;
}) {
  const router = useRouter();
  const lock = useRef(false);
  const mounted = useRef(true);
  const stop = useRef(false);
  const [selected, setSelected] = useState<number[]>([]);
  const [busy, setBusy] = useState(false);
  const [stopping, setStopping] = useState(false);
  const [total, setTotal] = useState(0);
  const [current, setCurrent] = useState<UnreadReceipt | null>(null);
  const [outcomes, setOutcomes] = useState<Outcome[]>([]);
  const [processedIds, setProcessedIds] = useState<number[]>([]);
  const [failedIds, setFailedIds] = useState<number[]>([]);
  const [error, setError] = useState("");
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; stop.current = true; }; }, []);

  async function run(ids: number[] | "ALL") {
    if (lock.current || !canRead) return;
    lock.current = true;
    stop.current = false;
    setBusy(true); setStopping(false); setError(""); setOutcomes([]); setTotal(0);
    try {
      const available = await listUnreadReceipts(companyId);
      if (!mounted.current) return;
      const queue = ids === "ALL" ? available : available.filter(receipt => ids.includes(receipt.id));
      setTotal(queue.length);
      if (!queue.length) setError("Engin ólesin skjöl eru eftir í þessu vali. Vinnulistinn hefur verið uppfærður.");
      for (const receipt of queue) {
        if (stop.current || !mounted.current) break;
        setCurrent(receipt);
        let result: ReceiptReadResult;
        try {
          result = await readUnreadReceipt(receipt.id, companyId);
        } catch {
          // No automatic retry: a lost response does not prove a failed save.
          result = { receiptId: receipt.id, status: "FAILED", message: "Lestur óstaðfestur. Athugaðu tengingu, heimildir og stöðu skjals áður en þú reynir aftur." };
        }
        if (!mounted.current) break;
        setOutcomes(previous => [...previous, { ...result, fileName: receipt.fileName }]);
        if (["READ", "ATTENTION", "SKIPPED"].includes(result.status)) {
          setProcessedIds(previous => [...previous, receipt.id]);
        } else if (result.status === "FAILED" || result.status === "BLOCKED") {
          setFailedIds(previous => [...previous, receipt.id]);
        }
        setSelected(previous => previous.filter(id => id !== receipt.id));
        router.refresh();
      }
    } catch {
      if (mounted.current) setError("Ekki tókst að sækja ólesin skjöl. Athugaðu virkt fyrirtæki, heimildir og tengingu og reyndu aftur.");
    } finally {
      lock.current = false;
      if (mounted.current) { setBusy(false); setCurrent(null); router.refresh(); }
    }
  }

  if (!receipts.length && !outcomes.length && !busy && !error) return null;
  // Reflect each confirmed result immediately, while the RSC refresh is in flight.
  const visibleReceipts = receipts.filter(receipt => !processedIds.includes(receipt.id));
  const selectedIds = selected.filter(id => visibleReceipts.some(receipt => receipt.id === id));
  const completed = outcomes.filter(item => item.status === "READ" || item.status === "ATTENTION").length;
  const attention = outcomes.filter(item => ["ATTENTION", "FAILED", "BUSY", "BLOCKED"].includes(item.status)).length;
  const buttonClass = "rounded bg-blue-700 px-3 py-2 font-medium text-white disabled:cursor-wait disabled:opacity-50";

  return <section aria-label="Lestur ólesinna fylgiskjala" className="mb-8 space-y-3">
    <h2 className="text-2xl font-bold">Ólesin fylgiskjöl ({visibleReceipts.length})</h2>
    {canRead && <div className="flex flex-wrap items-center gap-3">
      <button type="button" disabled={busy || !selectedIds.length} className={buttonClass} onClick={() => void run(selectedIds)}>Lesa valin skjöl ({selectedIds.length})</button>
      <button type="button" disabled={busy || !visibleReceipts.length} className={buttonClass} onClick={() => void run("ALL")}>Lesa öll ólesin</button>
      {busy && <button type="button" disabled={stopping} className="rounded border px-3 py-2" onClick={() => { stop.current = true; setStopping(true); }}>Stöðva eftir þetta skjal</button>}
    </div>}
    <p className="text-sm text-slate-600">Skjöl eru lesin eitt í einu. Engin sjálfvirk samþykkt eða bókun. Haltu síðunni opinni meðan lestur er í gangi.</p>
    {(busy || total > 0) && <div role="status" aria-live="polite" className="rounded border bg-slate-50 p-3">
      <p>{busy && <ActionSpinner />}Lestri lokið: {completed} af {total}. Afgreitt í þessari lotu: {outcomes.length} af {total}. Þarfnast athugunar: {attention}.</p>
      {current && <p className="break-all">Í lestri: {current.fileName}</p>}
      {stopping && <p>{busy ? "Hópurinn stöðvast þegar núverandi lestur lýkur." : "Hóplestur stöðvaður."}</p>}
      <progress aria-label="Framvinda hóplestrar" value={outcomes.length} max={Math.max(total, 1)} className="mt-2 w-full" />
    </div>}
    {error && <p role="alert" className="text-red-700">{error}</p>}
    {visibleReceipts.length > 0 && <div className="overflow-hidden rounded-lg border">
      {visibleReceipts.map(receipt => <div key={receipt.id} className="flex items-center gap-3 border-b px-3 py-2 last:border-b-0">
        {canRead && <input type="checkbox" aria-label={`Velja ${receipt.fileName}`} checked={selectedIds.includes(receipt.id)} disabled={busy} onChange={event => setSelected(previous => event.target.checked ? [...previous, receipt.id] : previous.filter(id => id !== receipt.id))} />}
        <div className="min-w-0 flex-1"><a href={`/fylgiskjol/${receipt.id}`} className="break-all font-semibold text-blue-700 hover:underline">{receipt.fileName}</a><p className="text-sm text-slate-600">{receipt.diagnostic ? readingStateLabel(receipt.diagnostic) : receipt.attention || failedIds.includes(receipt.id) ? "Ólesið — þarfnast athugunar" : "Ólesið"}</p></div>
        {canRead && <button type="button" className={buttonClass} disabled={busy} aria-label={`Lesa ${receipt.fileName}`} onClick={() => void run([receipt.id])}>{current?.id === receipt.id ? <><ActionSpinner />Lestur í gangi…</> : "Lesa"}</button>}
      </div>)}
    </div>}
    {outcomes.length > 0 && <div className="rounded-lg border p-3"><h3 className="font-semibold">Niðurstaða þessarar lotu</h3><ul className="mt-2 space-y-2">{outcomes.map(item => <li key={item.receiptId} className={item.status === "READ" ? "text-green-800" : "text-amber-800"}><a className="break-all underline" href={`/fylgiskjol/${item.receiptId}`}>{item.fileName}</a> — {item.message}</li>)}</ul></div>}
  </section>;
}
