import type { FieldEvidence } from "@/lib/receipts/reading/field-evidence";
import { formatDocumentDate } from "@/lib/receipts/reading/core";

const kr = (n:number) => n.toLocaleString("is-IS")+" kr.";
const labels = {
  seller:"Seljandi", buyer:"Kaupandi", issuer:"Útgefandi", other:"Annar aðili",
  number:"Reiknings-/kvittunarnúmer",transactionDate:"Viðskiptadagur",date:"Reikningsdagur",bookingDate:"Bókunardagur",
  dueDate:"Eindagi",subtotal:"Prentað án VSK",discount:"Afsláttur",vat:"VSK",total:"Heild"
};

/** Deliberately read-only. Never supplies form defaults or booking values. */
export default function ReadingSuggestions({value,compact=false,detailsOnly=false}:{value:FieldEvidence;compact?:boolean;detailsOnly?:boolean}) {
  const {fields,amounts,layout}=value;
  const items: [string,string][]=[];
  const conflicts:string[]=[];
  for(const key of Object.keys(labels) as (keyof typeof labels)[]) {
    const f=fields[key];
    if(f?.status==="AMBIGUOUS") conflicts.push(labels[key]);
    if(!f || f.status!=="SUPPORTED" || f.value==null) continue;
    if(key==="vat" && amounts?.net!=null) items.push(["Nettó",kr(amounts.net)]);
    const text=f.kind==="date"?formatDocumentDate(f.value):typeof f.value==="number"?kr(f.value):f.value;
    const rate=key==="discount" && amounts?.discountPercent!=null ? " ("+amounts.discountPercent.toLocaleString("is-IS")+"%)" : "";
    items.push([labels[key],text+rate]);
  }
  const hints=layout?.parties?.filter((p,i,list)=>list.findIndex(q=>
    q.name===p.name && q.reason===p.reason && q.registration===p.registration)===i) ?? [];
  const check=amounts?.priceCheck;
  if(!items.length && !conflicts.length && !hints.length && !amounts?.warnings.length) return null;
  return <div className="space-y-2 text-sm">
    {(value.documentKind==="CREDIT" || value.documentKind==="CORRECTION") && <p className="font-semibold text-amber-900">{value.documentKind==="CREDIT"?"Kreditreikningur":"Leiðrétting"} · athugaðu formerki fjárhæða.</p>}
    {!detailsOnly && items.length>0 && <div className="rounded-md border border-teal-200 bg-teal-50 p-3 text-teal-950">
      <p className="mb-2 font-semibold">Lesnar tillögur · óstaðfest</p>
      <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1">
        {items.map(([label,text])=><div className="contents" key={label}>
          <dt>{label}</dt><dd className="break-words text-right font-semibold tabular-nums">{text}</dd>
        </div>)}
      </dl>
      {amounts?.net!=null && typeof amounts.vat==="number" && <p className="mt-2 border-t border-teal-200 pt-2">
        Nettó + VSK stemmir við heild. {amounts.sections.length>0 && "Reiknað úr sundurliðun."}
      </p>}
    </div>}
    {conflicts.length>0 && <p className="text-amber-900">Ósamhljóða gildi · {conflicts.join(", ")}</p>}
    {check && check.difference!==0 && <p>Magn × verð {kr(check.derived)} · prentað {kr(check.printed)} · mismunur {kr(check.difference)}</p>}
    {amounts?.warnings.map(w=><p className="text-amber-900" key={w}>{w}</p>)}
    {hints.length>0 && <div className="rounded-md bg-amber-50 p-2 text-amber-950">
      <p className="font-semibold">Óstaðfestar vísbendingar</p>
      {hints.map((p,i)=><p key={i}>{p.reason.split(" · ")[0]} — {p.name}</p>)}
    </div>}
    {!compact && layout?.tables.map((table,i)=>{
      const j=table.headers.findIndex(h=>/^(Lýsing|Vara)$/i.test(h));
      return j<0 ? null : <details key={i} open={table.rows.length<=3}>
        <summary className="cursor-pointer font-medium">Vörulýsingar · síða {table.page}</summary>
        {table.rows.map((row,n)=><p key={n}>{row[j]}</p>)}
      </details>;
    })}
    {!detailsOnly && !compact && <p className="text-xs text-slate-600">Tillögur breyta hvorki skráðum gildum né bókun. Staðfestu þær við frumskjal.</p>}
  </div>;
}
