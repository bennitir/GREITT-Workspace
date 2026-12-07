"use client";

import { useState } from "react";
import { loadImageForCanvas } from "@/lib/documents/image-cleanup";
import { readImageCrop, saveImageCrop } from "@/lib/documents/image-crop-preference";

export default function ReceiptCropControl({ sourceUrl, onChange }: { sourceUrl: string; onChange: () => void }) {
  const [open, setOpen] = useState(false);
  const [edges, setEdges] = useState([0, 0, 0, 0]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function openControl() {
    setError("");
    setBusy(true);
    try {
      const image = await loadImageForCanvas(sourceUrl);
      const crop = readImageCrop(sourceUrl, image.naturalWidth, image.naturalHeight);
      if (crop) {
        setEdges([
          crop.y * 100 / image.naturalHeight,
          (image.naturalWidth - crop.x - crop.width) * 100 / image.naturalWidth,
          (image.naturalHeight - crop.y - crop.height) * 100 / image.naturalHeight,
          crop.x * 100 / image.naturalWidth,
        ]);
      } else {
        setEdges([0, 0, 0, 0]);
      }
      setOpen(true);
    } catch { setError("Ekki tókst að opna myndmörk í þessum vafra."); }
    finally { setBusy(false); }
  }
  async function apply(reset = false) {
    setBusy(true);
    setError("");
    try {
      const image = await loadImageForCanvas(sourceUrl);
      const [top, right, bottom, left] = edges;
      const x = Math.floor(image.naturalWidth * left / 100);
      const y = Math.floor(image.naturalHeight * top / 100);
      saveImageCrop(sourceUrl, image.naturalWidth, image.naturalHeight, reset ? null : {
        x, y,
        width: Math.floor(image.naturalWidth * (1 - right / 100)) - x,
        height: Math.floor(image.naturalHeight * (1 - bottom / 100)) - y,
      });
      onChange();
      setOpen(false);
    } catch { setError("Ekki tókst að vista snyrtingu í þessum vafra. Prentun notar fyrri myndmörk."); }
    finally { setBusy(false); }
  }
  return <div className="border-b border-slate-200 px-3 py-2 text-sm">
    <button type="button" disabled={busy} className="text-blue-700 underline" onClick={() => open ? setOpen(false) : void openControl()}>{open ? "Loka myndmörkum" : "Stilla myndmörk fyrir prentun"}</button>
    {open && <div className="mt-2 space-y-3">
      <p>Stilltu mörkin utan um allan strimilinn. Allur texti þarf að vera innan rammans. Snyrting gildir í þessum vafra, einnig við prentun. Frumskrá breytist ekki.</p>
      <div className="relative mx-auto w-fit max-w-full overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={sourceUrl} alt="Óbreytt frumrit — staðfesta myndmörk" className="max-h-[480px] max-w-full" />
        <div className="pointer-events-none absolute border-2 border-blue-600" style={{ top: `${edges[0]}%`, right: `${edges[1]}%`, bottom: `${edges[2]}%`, left: `${edges[3]}%`, boxShadow: "0 0 0 999px rgb(255 255 255 / 0.55)", clipPath: "inset(-480px)" }} />
      </div>
      <div className="grid grid-cols-2 gap-3">
        {["Efri brún", "Hægri brún", "Neðri brún", "Vinstri brún"].map((label, index) => <label key={label}>{label}: {edges[index]}%
          <input className="block w-full" type="range" min="0" max="45" step="0.5" value={edges[index]} onChange={event => setEdges(edges.map((value, i) => i === index ? Number(event.target.value) : value))} />
        </label>)}
      </div>
      <div className="flex gap-3">
        <button type="button" disabled={busy} className="rounded bg-blue-700 px-3 py-2 text-white" onClick={() => void apply()}>Nota í sýn og prentun</button>
        <button type="button" disabled={busy} onClick={() => void apply(true)}>Nota sjálfvirk myndmörk</button>
        <button type="button" onClick={() => setOpen(false)}>Hætta við</button>
      </div>
      {error && <p role="alert" className="text-red-700">{error}</p>}
    </div>}
  </div>;
}
