import type { FieldEvidence } from "@/lib/receipts/reading/field-evidence";
import { formatDocumentDate } from "@/lib/receipts/reading/core";

export default function ReadingFieldEvidence({ value, stored }: { value: FieldEvidence; stored: boolean }) {
  if (!value.textExtracted) return null;
  const layout = value.layout;
  const positioned = Boolean(layout?.pages.length);
  return <details className="rounded border p-3" open>
    <summary className="font-semibold">Lesin gögn og sannprófun — hlutaniðurstöður</summary>
    <p>{stored ? "Varðveittur hlutalestur síðustu tilraunar." : positioned ? "Forskoðun úr frumskjali. Engin gildi vistuð." : "Núverandi staðbundin túlkun vistaðs frumtexta. Breytir ekki síðustu lestrartilraun eða vistuðum reikningsgildum."}</p>
    {positioned && <div className="my-3 rounded bg-slate-50 p-3 text-sm">
      <strong>Uppbygging PDF</strong> · Síður {layout.pages.length} · Textablokkir {layout.blocks.length} · Töflur {layout.tables.length}
      <p>Hnit eru í PDF-punktum frá vinstra neðra horni síðu. Línur telja ofan frá.</p>
      {layout.parties.length > 0 && <div className="my-3 border-l-2 border-amber-500 pl-3">
        <strong>Vísbendingar um aðila · hlutverk óstaðfest</strong>
        {layout.parties.map(p=><p key={p.page+"-"+p.line}>{p.name} — {p.reason} · síða {p.page}, lína {p.line}
          {p.registration && <> · kt. {p.registration}</>}{p.vatId && <> · VSK-nr. {p.vatId}</>}</p>)}
      </div>}
      {layout.tables.map(t=><div key={t.page+"-"+t.line} className="my-3 overflow-x-auto">
        <table className="w-full text-right">
          <caption className="text-left font-medium">Síða {t.page}, lína {t.line} · Dálkar til yfirferðar</caption>
          <thead><tr>{t.headers.map((h,i)=><th className="p-1" key={i}>{h}</th>)}</tr></thead>
          <tbody>{t.rows.map((r,i)=><tr className="border-t" key={i}>{r.map((v,j)=><td className="p-1" key={j}>{v || "—"}</td>)}</tr>)}</tbody>
        </table>
      </div>)}
      <details><summary className="cursor-pointer">Skoða textablokkir eftir síðum</summary>
        <div className="max-h-64 overflow-auto">{layout.blocks.map(b=><div className="my-2" key={b.page+"-"+b.start}>
          <strong>Síða {b.page} · línur {b.start}–{b.end}</strong>
          <pre className="whitespace-pre-wrap">{b.lines.join("\n")}</pre>
        </div>)}</div>
      </details>
    </div>}
    <p>Textaútdráttur tókst. Heildartúlkun skjals er óstaðfest. Lesari: {value.reader}. {value.knowledge && <>Reglusafn {value.knowledge}</>}</p>
    <table className="w-full text-left text-sm"><thead><tr><th>Reitur</th><th>Lesið gildi</th><th>Stuðningur í frumtexta</th></tr></thead>
      <tbody>{Object.entries(value.fields).map(([key, field]) => <tr className="border-t" key={key}>
        <th scope="row">{field.label}</th><td>{field.status === "MISSING" ? "Óþekkt" : field.status === "AMBIGUOUS" ? "Ósamhljóða gildi — þarf yfirferð" : field.kind === "date" ? formatDocumentDate(field.value) : typeof field.value === "number" ? `${field.value.toLocaleString("is-IS")} kr.` : field.value}</td>
        <td>{field.candidates.map((c, i) => <p key={i}>
          {c.page && <>Síða {c.page} · </>}
          {c.x!=null && c.y!=null && <>x {Math.round(c.x)} / y {Math.round(c.y)} · </>}
          Textalína {c.labelLine && c.labelLine!==c.line ? c.labelLine+" → " : ""}{c.line}: {c.raw} {c.rule && <strong>· Regla {c.rule}</strong>}</p>)}</td>
      </tr>)}</tbody></table>
    {value.amounts?.sections.map(s=><p key={s.page+"-"+s.line}>Undirsamtala · síða {s.page}, lína {s.line} · {s.raw}</p>)}
    {value.amounts?.priceCheck && <p>Vikmörk magns og verðs ±{value.amounts.priceCheck.tolerance.toLocaleString("is-IS")} kr.</p>}
    {value.derived && <p>Afleidd reikningsprófun, ekki staðfest nettómerking: {value.derived.label} = {value.derived.derived.toLocaleString("is-IS")} kr. Prentað: {value.derived.printed.toLocaleString("is-IS")} kr. Mismunur: {value.derived.difference.toLocaleString("is-IS")} kr. Vikmörk reikningsprófunar: {value.derived.tolerance} kr. {value.derived.matches ? "Innan vikmarka; sannar ekki réttmæti línanna." : "Utan vikmarka — þarf yfirferð."}</p>}
    <ul className="list-disc pl-5">{value.limitations.map(message => <li key={message}>{message}</li>)}</ul>
  </details>;
}
