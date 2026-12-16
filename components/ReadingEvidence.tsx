import { readingReasons } from "@/lib/receipts/reading-diagnostic";
import { formatDocumentDate, parseDocumentDate } from "@/lib/receipts/reading/core";

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
}
const amount = (value: unknown) => typeof value === "number" && Number.isFinite(value)
  ? value.toLocaleString("is-IS", { maximumFractionDigits: 4 }) : "—";

export function PrintedSummary({value}:{value:unknown}) {
  if(!Array.isArray(value) || value.length!==1) return null;
  const document=record(value[0]);
  const totals=record(record(document.evidence).printedTotals);
  if(typeof totals.totalAmount!=="number") return null;
  return <div className="text-sm">
    <p className="font-semibold">Prentaðar samtölur · {Array.isArray(document.lines)?document.lines.length:0} vörulínur</p>
    <p>{Object.entries({quantity:"Magn",discountIncludingVat:"Afsláttur m/VSK",netAmount:"Nettó",vatAmount:"VSK",totalAmount:"Heild"})
      .filter(([key])=>typeof totals[key]==="number")
      .map(([key,label])=>label+" "+amount(totals[key])+(key==="quantity"?"":" kr.")).join(" · ")}</p>
    {document.documentRole==="REVIEW" && <p className="text-amber-900">Athugaðu ósamræmi í lestrargreiningu fyrir yfirferð.</p>}
  </div>;
}

export default function ReadingEvidence({ value }: { value: unknown }) {
  if (!Array.isArray(value) || !value.length) return null;
  return <details className="rounded border p-3" open>
    <summary className="cursor-pointer font-semibold">Lesin gögn og sannprófun</summary>
    <p className="my-2 text-sm">Prentuð gildi og afleiddir útreikningar eru aðgreind. Bókari staðfestir meðferð; VSK-hlutfall og frádráttarbærni eru ekki áætluð. Engin sjálfvirk bókun.</p>
    {value.map((item, index) => {
      const document = record(item);
      const evidence = record(document.evidence);
      const supplier = record(evidence.supplier);
      const merchant = document.merchantName ?? supplier.name ?? (evidence.parser === "OLIS_DETAILED_RECEIPT_V1" ? "Olís" : "Óstaðfestur seljandi");
      const transactionDate = document.date ?? evidence.transactionDate ?? (typeof evidence.rawDate === "string" ? parseDocumentDate(evidence.rawDate) : null);
      const lines = Array.isArray(document.lines) ? document.lines : [];
      const issues = Array.isArray(evidence.issues) ? evidence.issues : [];
      const details = Array.isArray(evidence.issueDetails) ? evidence.issueDetails.map(record) : [];
      const messages = [...new Set(issues.flatMap(issue => {
        const specific = details.filter(d => d.code === issue && typeof d.message === "string").map(d => String(d.message));
        return specific.length ? specific : [readingReasons[String(issue)] ?? "Óstaðfest gögn"];
      }))];
      const printed = record(evidence.printedTotals);
      const sums = record(record(evidence.derived).lineSums);
      return <div key={index} className="my-3 space-y-2">
        <h4 className="font-semibold">Síða {String(document.pageNumber ?? index + 1)} · {String(document.receiptNumber ?? "Númer ólesið")}</h4>
        <p>Seljandi: {String(merchant)} · Viðskiptadagur: {formatDocumentDate(transactionDate)}</p>
        <p className="text-sm">Skjalasnið: {String(evidence.parser ?? "Óþekkt")}</p>
        <p>{document.documentRole === "SUPPORTING" ? "Yfirlit / stuðningsskjal — ekki sjálfstæður kostnaður" : evidence.validation === "RECONCILED" ? "Línur, VSK-fjárhæðir og samtölur stemma" : "Þarf yfirferð bókara"}</p>
        {messages.length > 0 && <ul className="list-disc pl-5 text-sm">{messages.map(message => <li key={message}>{message}</li>)}</ul>}
        {!!lines.length && <div className="overflow-x-auto"><table className="w-full text-left text-sm">
          <caption className="text-left">Prentuð gögn úr skjali, fjárhæðir í krónum</caption>
          <thead><tr>{["Vara", "Magn", "Verð", "Afsl. m/VSK", "Nettó", "VSK", "Samtals"].map(label => <th className="p-2" key={label} scope="col">{label}</th>)}</tr></thead>
          <tbody>{lines.map((item, i) => {
            const line = record(item); const source = record(line.evidence);
            return <tr key={i} className="border-t"><td className="p-2">{String(line.supplierItemCode ?? "")} {String(line.description ?? "")}</td>
              {[line.quantity, line.unitPrice, source.discountIncludingVat, source.netAmount, source.vatAmount, line.lineTotal].map((v, j) => <td className="p-2" key={j}>{amount(v)}{j===0 && typeof line.unit==="string"?" "+line.unit:""}</td>)}
            </tr>;
          })}</tbody>
        </table></div>}
        {Object.keys(printed).length > 0 && <div className="overflow-x-auto"><table className="w-full text-left text-sm">
          <caption className="text-left">Samtölulína — prentuð gildi og afleiddar summur vörulína</caption>
          <thead><tr><th scope="col">Dálkur</th><th scope="col">Prentað</th><th scope="col">Summa vörulína (afleitt)</th></tr></thead>
          <tbody>{Object.entries({ quantity: "Magn", discountIncludingVat: "Afsláttur m/VSK", netAmount: "Nettó", vatAmount: "VSK", totalAmount: "Samtals" }).map(([key, label]) =>
            <tr key={key}><th scope="row">{label}</th><td>{amount(printed[key])}</td><td>{amount(sums[key])}</td></tr>)}</tbody>
        </table></div>}
        {typeof evidence.rawTotalsRow === "string" && <p className="text-sm">Frumtexti samtölulínu: {evidence.rawTotalsRow}</p>}
        {typeof evidence.rawTotal === "string" && <p className="text-sm">Heildar greiðsla á frumskjali: {evidence.rawTotal} kr.</p>}
      </div>;
    })}
  </details>;
}
