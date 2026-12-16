import { readFieldEvidence } from "@/lib/receipts/reading/field-evidence";
import { formatDocumentDate } from "@/lib/receipts/reading/core";
import { activeRules, knowledgeVersion } from "@/lib/receipts/reading/knowledge";
import { unseenInvoice } from "@/lib/receipts/fixtures/les04";

// Exercise the actual reader on public synthetic data, independent of the open receipt.
export default function ReadingKnowledgeExample() {
  const example=unseenInvoice+"\nReference: REF-81";
  const baseline=readFieldEvidence(example,[],false);
  const current=readFieldEvidence(example);
  return <details className="my-2 rounded border p-3 text-sm">
    <summary className="cursor-pointer font-medium">Prófdæmi · sameiginleg lestrarþekking {knowledgeVersion}</summary>
    <p className="my-2">Tilbúið prófskjal frá öðrum seljanda. Hér eru engin gögn úr opnu fylgiskjali.</p>
    <pre className="whitespace-pre-wrap rounded bg-slate-50 p-2">{example}</pre>
    <table className="my-2 w-full text-left">
      <thead><tr><th>Reitur</th><th>Án safns</th><th>Með safni</th><th>Regla</th></tr></thead>
      <tbody>{(["number","date","dueDate"] as const).map(k=>{
        const display=(v:typeof current)=>v.fields[k].value==null?"Óþekkt":k==="number"?v.fields[k].value:formatDocumentDate(v.fields[k].value);
        return <tr key={k}><th scope="row">{current.fields[k].label}</th><td>{display(baseline)}</td>
          <td>{display(current)}</td><td>{current.fields[k].candidates[0]?.rule ?? "Grunnlestur"}</td></tr>;
      })}</tbody>
    </table>
    <p>Virkar reglur · {activeRules.map(r=>r.id).join(", ")}</p>
    <p>„Reference“ er óstaðfest og hefur engin áhrif. Leiðréttingar bókara eru ekki birtar öðrum fyrirtækjum.</p>
  </details>;
}
