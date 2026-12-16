"use client";

import { useEffect, useRef, useState } from "react";
import { fieldLabels, isDate, reviewKeys, type ReviewValues } from "@/lib/receipts/reading/review-fields";
import { formatDocumentDate } from "@/lib/receipts/reading/core";

type Props={
  values:ReviewValues;
  locked:ReviewValues;
  corrections?:ReviewValues;
  revision:string;
  review?:(form:FormData)=>Promise<void>;
  save?:(revision:string,form:FormData)=>Promise<string>;
  confirmed?:boolean;
  discountPercent?:number|null;
};

export default function ReadingReviewForm({values,locked,corrections,revision,review,save,confirmed,discountPercent}:Props) {
  const version=useRef(revision);

  const queue=useRef(Promise.resolve());
  const changes=useRef(0);
  const [message,setMessage]=useState("");
  const [pending,setPending]=useState(false);
  const [edited,setEdited]=useState<ReviewValues>(corrections??{});
  return <form id="reading-review" className="space-y-3 text-sm" onChange={event=>{
    const input=event.target;
    if(!(input instanceof HTMLInputElement)) return;
    setEdited(old=>({...old,[input.name]:input.value}));
    if(!save) return;
    const sequence=++changes.current;
    const data=new FormData(event.currentTarget);
    setMessage("Vista drög…");
    queue.current=queue.current.then(async()=>{
      if(changes.current!==sequence) return;
      await new Promise(resolve=>setTimeout(resolve,250));
      if(changes.current!==sequence) return;
      try {
        version.current=await save(version.current,data);
        if(changes.current===sequence) setMessage("Drög vistuð · bíða yfirferðar");
      } catch {
        if(changes.current===sequence) setMessage("Drög óvistuð. Athugaðu snið reita og hvort skjalið hafi breyst.");
      }
    });
  }} onSubmit={async event=>{
    event.preventDefault();
    if(!review || pending) return;
    const data=new FormData(event.currentTarget);
    setPending(true);
    try { await review(data); }
    catch {setMessage("Yfirferð mistókst. Athugaðu gildi og hvort skjalið hafi breyst.");}
    finally {setPending(false);}
  }}>
    <p>{confirmed?"Staðfest við yfirferð":"Berðu saman við frumskjalið og leiðréttu eftir þörfum."}</p>
    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
      {reviewKeys.map(key=>{
        const value=values[key];
        if(value===undefined || (confirmed && !value)) return null;
        const text=value && isDate(key)?formatDocumentDate(value):value;
        const fixed=locked[key]!==undefined;
        const status=confirmed?"":fixed?"Skráð":edited[key]!==undefined?"Drög":value?"Tillaga":"Vantar";
        return <label key={key} className="min-w-0">
          <span className="block font-medium">{fieldLabels[key]}{key==="discount" && discountPercent!=null?" ("+discountPercent.toLocaleString("is-IS")+"%)":""}</span>
          {confirmed?<strong className="break-words">{text}</strong>:<>
            <span className="text-xs text-slate-600">{status}</span>
            <input name={key} defaultValue={text} readOnly={fixed || pending} maxLength={key==="number"?80:250}
              placeholder={isDate(key)?"dd.mm.áááá":undefined}
              className="block w-full rounded border bg-teal-50 px-2 py-1.5 tabular-nums read-only:bg-slate-100"/>
          </>}
        </label>;
      })}
    </div>
    {review && <button disabled={pending} type="submit" className="rounded bg-teal-800 px-3 py-2 font-semibold text-white">
      {pending?"Vista yfirferð…":"Merkja yfirfarið"}
    </button>}
    {save && <p className="text-xs">Breytingar vistast sem drög. Yfirferðarheimild þarf til staðfestingar.</p>}
    {!confirmed && <p className="text-xs">Yfirferð hlutalestrar stofnar hvorki bókunarskjal né bókun.</p>}
    <p role="status">{message}</p>
  </form>;
}

/** Mirror the actual form in the movable source panel, including unsaved edits.
 * Only the main form owns edits and submission. */
export function ReadingReviewSummary({initial}:{initial:ReviewValues}) {
  const [values,setValues]=useState(initial);
  useEffect(()=>{
    const form=document.getElementById("reading-review");
    if(!(form instanceof HTMLFormElement)) return;
    const sync=()=>setValues(Object.fromEntries(new FormData(form)) as ReviewValues);
    sync();
    form.addEventListener("input",sync);
    return ()=>form.removeEventListener("input",sync);
  },[]);
  return <><p className="mb-2 font-medium">Gildi í yfirferð · óstaðfest</p>
    <dl className="space-y-1">{reviewKeys.map(key=>values[key] &&
      <div key={key} className="flex justify-between gap-2"><dt>{fieldLabels[key]}</dt>
        <dd className="break-words text-right font-semibold">{isDate(key)?formatDocumentDate(values[key]):values[key]}</dd>
      </div>)}</dl></>;
}
