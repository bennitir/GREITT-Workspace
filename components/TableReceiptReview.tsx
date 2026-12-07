"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { confirmTableMapping, prepareTableRow, retainTableRowAsSource, correctTableClassification } from "@/app/actions/tableReceiptActions";
import { TABLE_KINDS, tableKindLabels, tableAmountText, detectMapping, mappingSignature, type TableSource, type TableMapping, type TableColumn, type TableKind } from "@/lib/receipts/table-source";
import type { TableRowEvidence } from "@/lib/receipts/table-workflow";
import { tableDateText, tablePeriodText, tableBookingText, tableDateInput, type TableContext } from "@/lib/receipts/table-context";

export type TableReviewDocument = { id: number; revision: number; evidence: TableRowEvidence; context:TableContext; merchant:string; date:string|null; suggestion?:{entries:{account:string;text:string;debit:number;credit:number}[];vatStatus:string;sources:{id:number|null;documentId:number|null;receiptId:number|null;role:string}[]}|null; vehicles?:{id:number;code:string|null;name:string}[]; vatBlocked?:boolean; status: string; drafted: boolean; finished: boolean; duplicate: boolean; voucher: number | null; entries: { account: string; debit: number; credit: number }[]; reconciled: boolean };
type Props = { companyId:number; receiptId: number; source: TableSource; documents: TableReviewDocument[]; accounts: { number: string; name: string }[]; canPrepare: boolean; canReview: boolean; selectedDocumentId?: number | null; savedMappings: { signature: string; mapping: TableMapping }[] };
const fieldClass = "block w-full rounded border border-slate-300 bg-white px-2 py-2 text-sm";
const columns: Record<TableColumn,string> = { date: "Dagsetning", description: "Lýsing", amount: "Fjárhæð", debit: "Debet", credit: "Kredit", kind: "Tegund", category: "Flokkur", action: "Aðgerð", reference: "Tilvísun" };

function RowDraft({ companyId, receiptId, document, accounts, canPrepare, canReview }: Pick<Props,"companyId"|"receiptId"|"accounts"|"canPrepare"|"canReview"> & { document: TableReviewDocument }) {
  const router = useRouter(); const [error,setError] = useState(""); const [busy,start] = useTransition();
  const e = document.evidence, d = document.context;
  const kind=document.drafted||document.finished?e.kind:d.kind;
  const [useRules,setUseRules]=useState(Boolean(document.suggestion));
  const debitSuggestion=document.suggestion?.entries.find(x=>x.debit>0)?.account??"";
  const creditSuggestion=document.suggestion?.entries.find(x=>x.credit>0)?.account??"";
  function run(fn: () => Promise<void>) { start(async () => { setError(""); try { await fn(); router.refresh(); } catch (err) { setError(err instanceof Error ? err.message : "Aðgerð mistókst."); } }); }
  return <article className="rounded border border-slate-200 bg-white p-4">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><strong>{e.sheet} · {e.mapping.documentType === "INVOICE" ? "Reikningur" : `Lína ${e.row}`}</strong><p>{d.description}</p></div>
      <div className="text-right"><span className="rounded bg-slate-100 px-2 py-1 text-sm">{document.status}{document.voucher !== null ? ` · #${document.voucher}` : ""}{document.reconciled ? " · Afstemmt" : ""}</span><br/><Link href={`/fylgiskjol/${receiptId}?document=${document.id}#bokun`} className="text-sm text-blue-700 underline">Opna yfirferð</Link></div>
    </div>
    <div className="mt-3 grid gap-2 text-sm md:grid-cols-3">
      <p>Lesin fjárhæð: <strong>{d.amount === null ? "Óviss / þarf staðfestingu" : tableAmountText(d.amount)}</strong></p>
      <p>Tillaga að flokkun: {tableKindLabels[d.kind]}</p><p>Bókunarfjárhæð: {document.entries.length ? tableAmountText(document.entries.reduce((sum,x)=>sum+x.debit,0)) + " kr." : "Óákveðin"}</p>
    </div>
    <dl className="mt-3 grid gap-2 text-sm md:grid-cols-3"><div><dt>Dagsetning</dt><dd>{tableDateText(document.date)}</dd></div><div><dt>Tímabil</dt><dd>{tablePeriodText(d.period)}</dd></div><div><dt>Viðskiptaaðili</dt><dd>{document.merchant||"Þarf staðfestingu"}</dd></div><div><dt>Gjaldgrunnur / tilvísun</dt><dd>{d.subject||"—"}</dd></div><div><dt>Gildisdagur</dt><dd>{tableDateText(d.effectiveDate)}</dd></div></dl>
    {document.vehicles?.map(v=><p key={v.id} className="mt-2 text-sm"><Link className="text-blue-700 underline" href={`/fyrirtaeki/${companyId}/okutaeki`}>{v.code} · {v.name} — fyrirliggjandi ökutækjaskrá</Link></p>)}
    {document.vatBlocked&&<p className="mt-2 text-sm text-amber-800">Ekki liggur fyrir gilt innskattsleyfi ökutækis. Tillaga reiknar ekki innskattsfrádrátt.</p>}
    {!document.drafted&&!document.finished&&<div className="mt-3 rounded border bg-slate-50 p-3 text-sm">{document.suggestion?<><p className="font-semibold">Tillaga úr staðfestum bókunarreglum</p><ul>{document.suggestion.entries.map((x,i)=><li key={i}>{x.account} · {x.text} · Debet {tableAmountText(x.debit)} / Kredit {tableAmountText(x.credit)}</li>)}</ul><p>VSK: {document.suggestion.vatStatus==="RULE_APPLIED"?"Staðfest regla og lesinn VSK-stofn nýtt.":"Þarf yfirferð; enginn innskattur reiknaður án staðfests grunns."}</p><p>Heimildir: {document.suggestion.sources.map((r,i)=><span key={i}>{i>0?", ":""}{r.receiptId&&r.documentId?<Link className="text-blue-700 underline" href={`/fylgiskjol/${r.receiptId}?document=${r.documentId}`}>Yfirferð #{r.documentId}</Link>:"staðfest regla"}</span>)}</p></>:<p>Engin ótvíræð staðfest bókunarregla fannst. Lesin gildi eru forútfyllt; staðfestu þá reikningslykla sem vantar.</p>}</div>}
    <details className="mt-3 text-sm"><summary className="cursor-pointer text-slate-600">Frumgildi og rekjanleiki</summary>
      <p className="my-2">Frumlínur: {(e.sourceRows ?? [e.row]).join(", ")}. Útreikningur: {e.mapping.columns.amount !== undefined ? "gildi fjárhæðardálks" : "debet − kredit"}. Formerki frumgildis er varðveitt.</p>
      <dl className="grid gap-1 sm:grid-cols-2">{d.fields.map(c=><div key={c.address}><dt className="inline font-semibold">{c.label} ({c.address}): </dt><dd className="inline break-words">{c.value}{c.formula ? ` · Formúla: ${c.formula} (ekki keyrð)` : ""}</dd></div>)}</dl>
      {e.draft && <p className="mt-2">Upphafleg drög: {tableAmountText(e.draft.amount)} kr. · {tableDateText(e.draft.date)}. Skýring: {e.draft.reason || "Sama fjárhæð og í lesnum gögnum."}</p>}
    </details>
    {document.drafted && !document.finished && !document.duplicate && !document.reconciled && canPrepare && <details className="mt-3"><summary className="cursor-pointer text-sm text-blue-700">Leiðrétta flokkun eða greiðslustefnu</summary>
      <form className="mt-3 grid gap-3 md:grid-cols-3" onSubmit={event=>{event.preventDefault();const f=new FormData(event.currentTarget);run(()=>correctTableClassification(document.id,document.revision,String(f.get("kind")) as TableKind,String(f.get("direction")) as "IN"|"OUT"|"NONE",String(f.get("reason"))));}}>
        <label>Tegund<select name="kind" defaultValue={kind} className={fieldClass}>{TABLE_KINDS.filter(k=>!["UNKNOWN","BALANCE"].includes(k)).map(k=><option key={k} value={k}>{tableKindLabels[k]}</option>)}</select></label>
        <label>Greiðslustefna<select name="direction" defaultValue={e.draft?.cashDirection??"NONE"} className={fieldClass}><option value="NONE">Á ekki við</option><option value="IN">Inn á banka</option><option value="OUT">Út af banka</option></select></label>
        <label>Skýring<input name="reason" required maxLength={2000} className={fieldClass}/></label>
        <p className="text-sm md:col-span-3">Leiðrétting krefst nýrrar yfirferðar. Bókuðum eða afstemmdum hreyfingum er ekki breytt.</p>
        <button disabled={busy} className="rounded border px-3 py-2">Vista leiðréttingu</button>
      </form>
    </details>}
    {!document.drafted && !document.finished && !document.duplicate && canPrepare && <details open className="mt-3"><summary className="cursor-pointer font-semibold text-blue-700">Útbúa bókunardrög</summary>
      <form className="mt-3 space-y-3" onChange={event=>{const target=event.target;if((target instanceof HTMLInputElement||target instanceof HTMLSelectElement)&&(["kind","date","amount","merchant","description","debit"].includes(target.name)||(target.name==="credit"&&Boolean(creditSuggestion))))setUseRules(false);}} onSubmit={event=>{ event.preventDefault(); const f=new FormData(event.currentTarget); run(()=>prepareTableRow(document.id,{kind:String(f.get("kind")) as TableKind,amount:Number(f.get("amount")),date:tableDateInput(String(f.get("date"))),description:String(f.get("description")),merchant:String(f.get("merchant")),debitAccount:String(f.get("debit")),creditAccount:String(f.get("credit")),reason:String(f.get("reason")),cashDirection:String(f.get("cashDirection")) as "IN"|"OUT"|"NONE",useRules})); }}>
        <p className="text-sm text-slate-600">Veldu reikningslykla og staðfestu tegund hreyfingar. Greiðsla eða endurgreiðsla á að færast sem uppgjör; bankatenging má ekki mynda aðra bókun sömu hreyfingar.</p>
        <div className="grid gap-3 md:grid-cols-3">
          <label>Tegund<select name="kind" defaultValue={kind} className={fieldClass}>{TABLE_KINDS.filter(k=>k!=="BALANCE").map(k=><option key={k} value={k}>{tableKindLabels[k]}</option>)}</select></label>
          <label>Bókunardagur<input name="date" type="text" inputMode="numeric" placeholder="dd.mm.yyyy" pattern="[0-9]{2}[.][0-9]{2}[.][0-9]{4}" defaultValue={d.date?tableDateText(d.date):""} required className={fieldClass}/></label>
          <label>Bókunarfjárhæð (ISK)<input name="amount" type="number" min="1" step="1" defaultValue={d.amount===null?"":Math.abs(d.amount)} required className={fieldClass}/></label>
          <label>Greiðslustefna<select name="cashDirection" defaultValue={d.cashDirection??"NONE"} className={fieldClass}><option value="NONE">Á ekki við / óstaðfest</option><option value="IN">Inn á banka</option><option value="OUT">Út af banka</option></select></label>
          <label>Viðskiptaaðili<input name="merchant" defaultValue={document.merchant} required maxLength={250} className={fieldClass}/></label>
          <label className="md:col-span-2">Bókunartexti<input name="description" defaultValue={tableBookingText(d,kind)} required maxLength={1000} className={fieldClass}/></label>
          {(["debit","credit"] as const).map(side=><label key={side}>{side==="debit"?"Debetlykill":"Kreditlykill"}<select name={side} defaultValue={side==="debit"?debitSuggestion:creditSuggestion} required className={fieldClass}><option value="">Veldu lykil</option>{accounts.map(a=><option key={a.number} value={a.number}>{a.number} — {a.name}</option>)}</select></label>)}
          <label>Skýring á fráviki / óvissu<input name="reason" maxLength={2000} className={fieldClass}/></label>
        </div>
        {document.suggestion&&<label className="block text-sm"><input type="checkbox" checked={useRules} onChange={event=>setUseRules(event.target.checked)}/> Nota staðfesta tillögu hér að ofan með VSK-meðferð hennar. Veldu kreditlykil ef hann vantar.</label>}
        <button disabled={busy} className="rounded bg-blue-700 px-4 py-2 text-white disabled:opacity-50">Vista óbókuð drög</button>
      </form>
    </details>}
    {!document.drafted && !document.finished && canReview && <details className="mt-3"><summary className="cursor-pointer text-sm">Varðveita án bókunar</summary><form className="mt-2 flex gap-2" onSubmit={event=>{event.preventDefault();const f=new FormData(event.currentTarget);run(()=>retainTableRowAsSource(document.id,String(f.get("reason"))));}}><input name="reason" aria-label="Ástæða varðveislu án bókunar" placeholder="T.d. staða, samtala eða þegar bókuð hreyfing" required maxLength={1000} className={fieldClass}/><button disabled={busy} className="shrink-0 rounded border px-3">Staðfesta</button></form></details>}
    {document.duplicate && <p className="mt-2 text-sm text-amber-800">Mögulegt tvírit. Skoðaðu tengda hreyfingu í yfirferð áður en þú heldur áfram.</p>}
    {error && <p role="alert" className="mt-2 text-red-700">{error}</p>}
  </article>;
}

export default function TableReceiptReview(props: Props) {
  const { source }=props; const router=useRouter(); const [mapping,setMapping]=useState(source.mapping); const [page,setPage]=useState(0); const [error,setError]=useState(""); const [busy,start]=useTransition();
  const sheet=source.sheets[mapping.sheet], header=sheet.rows.find(r=>r.number===mapping.header);
  const confirmed=source.confirmedSheets?.includes(mapping.sheet)??false;
  const saved=props.savedMappings.find(s=>s.signature===mappingSignature(source,mapping));
  const update=(next:TableMapping)=>{setMapping(next);setError("");};
  return <section aria-label="Töfluyfirferð" className="my-5 space-y-4 rounded-xl border border-slate-300 bg-slate-50 p-4 md:p-6">
    <div><h2 className="text-xl font-bold">Töfluyfirferð</h2><p className="mt-1 text-sm text-slate-600">Frumskrá og frumugildi eru óbreytt. Hver hreyfing hefur eigin vinnustöðu. Þú getur afgreitt hluta og haldið áfram síðar.</p></div>
    <div className="grid gap-3 md:grid-cols-3">
      <label>Vinnublað<select value={mapping.sheet} onChange={e=>{const sheetIndex=Number(e.target.value);const detected=detectMapping([source.sheets[sheetIndex]]);update(source.confirmedMappings?.[String(sheetIndex)]??{...detected,sheet:sheetIndex});setPage(0);}} className={fieldClass}>{source.sheets.map((s,i)=><option key={s.name} value={i}>{s.name}{source.confirmedSheets?.includes(i)?" — staðfest":""}</option>)}</select></label>
      <label>Fyrirsagnarlína<input type="number" min={1} max={sheet.rows.length} disabled={confirmed} value={mapping.header} onChange={e=>update({...mapping,header:Number(e.target.value)})} className={fieldClass}/></label>
      <label>Skjalagerð<select aria-label="Skjalagerð" disabled={confirmed} value={mapping.documentType} onChange={e=>update({...mapping,documentType:e.target.value as TableMapping["documentType"]})} className={fieldClass}><option value="STATEMENT">Hreyfingayfirlit — margar sjálfstæðar færslur</option><option value="INVOICE">Einn reikningur — ein bókunareining</option></select></label>
    </div>
    <details open={!confirmed}><summary className="cursor-pointer font-semibold">Dálkatengingar {confirmed?"— staðfestar":"— tillaga til staðfestingar"}</summary>
      <div className="mt-3 grid gap-3 md:grid-cols-3">{(Object.keys(columns) as TableColumn[]).map(key=><label key={key} className="text-sm">{columns[key]}<select disabled={confirmed} className={fieldClass} value={mapping.columns[key]??""} onChange={e=>{const next={...mapping.columns};if(e.target.value==="")delete next[key];else next[key]=Number(e.target.value);update({...mapping,columns:next});}}><option value="">Ekki tengdur</option>{header?.cells.map((c,i)=><option key={i} value={i}>{i+1}: {String(c.value??"")}</option>)}</select></label>)}
      <label className="text-sm">Talnasnið textagilda<select disabled={confirmed} value={mapping.numberFormat} onChange={e=>update({...mapping,numberFormat:e.target.value as "IS"|"EN"})} className={fieldClass}><option value="IS">1.234,56</option><option value="EN">1,234.56</option></select></label></div>
      {!confirmed && saved && <button type="button" className="mt-3 text-blue-700 underline" onClick={()=>update({...saved.mapping,sheet:mapping.sheet,header:mapping.header})}>Nota fyrri staðfestar tengingar hjá þessu fyrirtæki</button>}
      {!confirmed && props.canPrepare && <form className="mt-4 space-y-3" onSubmit={e=>{e.preventDefault();const reuse=new FormData(e.currentTarget).get("reuse")==="on";start(async()=>{setError("");try{await confirmTableMapping(props.receiptId,source.revision,mapping,reuse);router.refresh();}catch(err){setError(err instanceof Error?err.message:"Staðfesting mistókst.");}});}}>
        <label className="block text-sm"><input type="checkbox" name="reuse" defaultChecked/> Bjóða þessar tengingar aftur fyrir sambærileg yfirlit hjá þessu fyrirtæki</label>
        <p className="text-sm text-slate-600">Staðfesting stofnar óbókaðar einingar. Dálkatenging þessa blaðs læsist; einstök bókunardrög má leiðrétta í yfirferð.</p>
        <button disabled={busy} className="rounded bg-blue-700 px-4 py-2 text-white disabled:opacity-50">Staðfesta dálka og hefja yfirferð</button>
      </form>}
    </details>
    {error&&<p role="alert" className="text-red-700">{error}</p>}
    <details open={!confirmed}><summary className="cursor-pointer font-semibold">Frumgildi — {sheet.rows.length} línur</summary><div className="mt-3 max-h-96 overflow-auto"><table className="w-full border-collapse text-left text-sm"><thead><tr><th className="border bg-slate-100 p-2">Lína</th>{header?.cells.map((c,i)=><th key={i} className="whitespace-nowrap border bg-slate-100 p-2">{String(c.value??i+1)}</th>)}</tr></thead><tbody>{sheet.rows.slice(page*20,page*20+20).map(row=><tr key={row.number}><th className="border p-2">{row.number}</th>{row.cells.map(c=><td key={c.address} className="max-w-72 whitespace-pre-wrap break-words border p-2" title={`${c.address}${c.formula?` · ${c.formula}`:""}`}>{String(c.value??"")}{c.formula&&<span className="block text-amber-800">Formúla — þarf staðfestingu</span>}</td>)}</tr>)}</tbody></table></div><div className="mt-2 flex gap-4 text-sm"><button disabled={page===0} onClick={()=>setPage(page-1)}>← Fyrri línur</button><span>{page*20+1}–{Math.min(page*20+20,sheet.rows.length)}</span><button disabled={(page+1)*20>=sheet.rows.length} onClick={()=>setPage(page+1)}>Næstu línur →</button></div></details>
    <div className="space-y-3"><h3 className="font-semibold">Eitt frumskjal · {props.documents.length} bókunareiningar · {props.documents.filter(d=>d.finished).length} afgreiddar</h3>
      {props.selectedDocumentId ? <><Link className="inline-block text-blue-700 underline" href={`/fylgiskjol/${props.receiptId}`}>← Allar hreyfingar yfirlitsins</Link>{props.documents.filter(d=>d.id===props.selectedDocumentId).map(document=><div key={document.id}><RowDraft key={`${document.id}:${document.revision}:${document.status}`} {...props} document={document}/>{document.context.merchant&&document.context.subject&&document.context.period&&<p className="mt-3 text-sm">Aðrar hreyfingar með sama viðskiptaaðila, gjaldgrunn og tímabil (vísbending, ekki staðfest uppgjör): {props.documents.filter(other=>other.id!==document.id&&other.context.merchant===document.context.merchant&&other.context.subject===document.context.subject&&other.context.period===document.context.period).map(other=><Link key={other.id} className="mt-2 block rounded border border-slate-200 bg-white p-2 text-blue-700 underline" href={`/fylgiskjol/${props.receiptId}?document=${other.id}`}>{tableDateText(other.date)} · {tablePeriodText(other.context.period)} · {tableKindLabels[other.drafted||other.finished?other.evidence.kind:other.context.kind]} · {other.context.amount===null?"Óviss":tableAmountText(other.context.amount)+" kr."} · {other.status} · Lína {other.evidence.row}</Link>)}</p>}</div>)}</> :
      <div className="overflow-auto"><table className="w-full border-collapse text-left text-sm"><thead><tr className="bg-slate-100">{["Dagsetning","Tímabil","Viðskiptaaðili","Lýsing / gjaldgrunnur","Tegund","Fjárhæð","Vinnustaða",""].map((name,i)=><th key={i} className="border-b p-2">{name}</th>)}</tr></thead><tbody>{props.documents.map(document=><tr key={document.id} className="border-b align-top hover:bg-blue-50"><td className="whitespace-nowrap p-2">{tableDateText(document.date)}</td><td className="whitespace-nowrap p-2">{tablePeriodText(document.context.period)}</td><td className="p-2">{document.merchant||"Þarf staðfestingu"}</td><td className="p-2">{document.context.description}<span className="block text-xs text-slate-500">{document.context.subject} · Lína {document.evidence.row}</span></td><td className="p-2">{tableKindLabels[document.drafted||document.finished?document.evidence.kind:document.context.kind]}</td><td className="whitespace-nowrap p-2 text-right tabular-nums">{document.context.amount===null?"Óviss":tableAmountText(document.context.amount)}</td><td className="p-2">{document.status}{document.reconciled?" · Afstemmt":""}</td><td className="p-2"><Link className="text-blue-700 underline" href={`/fylgiskjol/${props.receiptId}?document=${document.id}#bokun`}>Yfirfara</Link></td></tr>)}</tbody></table></div>}
    </div>
  </section>;
}
