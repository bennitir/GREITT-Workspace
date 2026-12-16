import { sourceNames, type SourceType } from "@/lib/receipts/reading/assistance";
import ReadingSuggestions from "./ReadingSuggestions";
import { readingReasons } from "@/lib/receipts/reading-diagnostic";
import ReadingEvidence, { PrintedSummary } from "./ReadingEvidence";
import ReadingFieldEvidence from "./ReadingFieldEvidence";
import { readFieldEvidence, type FieldEvidence } from "@/lib/receipts/reading/field-evidence";
import { formatDocumentDate } from "@/lib/receipts/reading/core";

export function partialReading(value: unknown, sourceText: string | null, preview?: FieldEvidence) {
  const data = value as {state?:string;fieldEvidence?:FieldEvidence} | null;
  if (!["AI_OFF","AI_ASK","AI_BLOCKED","FAILED"].includes(data?.state ?? "")) return null;
  if (preview) return preview;
  const stored=data?.fieldEvidence;
  if (stored?.fields && ["LABELLED_FIELDS_V1","LAYOUT_FIELDS_V2","LAYOUT_FIELDS_V3","LAYOUT_FIELDS_V4","LAYOUT_FIELDS_V5"].includes(stored.reader)) return stored;
  return readFieldEvidence(sourceText);
}

export { readingStateLabel } from "@/lib/receipts/reading-diagnostic";
import { readingStateLabel } from "@/lib/receipts/reading-diagnostic";

export default function ReceiptReadingDiagnostic({ value, sourceText, currentAiMode, preview }: { value: unknown; sourceText: string | null; currentAiMode: "OFF" | "ASK" | "AUTO"; preview?: FieldEvidence }) {
  const data = value && typeof value === "object" ? value as Record<string, unknown> : {};
  const found = data.found && typeof data.found === "object" ? data.found as Record<string, unknown> : {};
  const readingDocuments = Array.isArray(data.readingDocuments) && data.readingDocuments.length ? data.readingDocuments : data.olisDocuments;
  const hasReadingEvidence = Array.isArray(readingDocuments) && readingDocuments.length > 0;
  const local=data.fieldEvidence as FieldEvidence|undefined;
  const partialFields = data.state==="READ" && local?.fields ? local : !hasReadingEvidence ? partialReading(value,sourceText,preview) : null;
  const source=data.sourceType as SourceType|undefined;
  const reasonText = typeof data.reason === "string" ? readingReasons[data.reason] ?? "Nákvæm höfnunarástæða er ekki tiltæk." : null;
  return <section className="my-4 space-y-3 rounded-lg border p-4" aria-label="Lestrarstaða og frumgögn">
    {hasReadingEvidence && <PrintedSummary value={readingDocuments} />}
    {source && source!=="TEXT_PDF" && <p className="text-amber-900">{sourceNames[source]}</p>}
    {local?.fields && Array.isArray(data.localDifferences) && data.localDifferences.length>0 &&
      <details><summary>Staðbundinn lestur og AI gefa ólíkar tillögur · berðu saman við frumskjal</summary>
        <ReadingSuggestions value={local} compact />
      </details>}
    <details>
    <summary className="cursor-pointer font-semibold">Lestrargreining, heimildir og fyrri niðurstöður</summary>
    <p className="font-semibold">Núverandi AI-stilling: {currentAiMode === "OFF" ? "OFF — AI óvirkt" : currentAiMode === "ASK" ? "ASK — eftir ákvörðun bókara" : "AUTO — sjálfvirkt eftir þörfum"}</p>
    <div className="space-y-2 border-t pt-3">
    <h3 className="font-semibold">Síðasta lestrartilraun</h3>
    <p className="text-sm text-slate-600">Niðurstaðan hér að neðan lýsir síðustu tilraun. Breyting á AI-stillingu endurles ekki skjalið eða breytir eldri niðurstöðu.</p>
    {typeof data.finishedAt === "string" && <p className="text-sm text-slate-600">Lok tilraunar: <time dateTime={data.finishedAt}>{formatDocumentDate(data.finishedAt.slice(0, 10))} {data.finishedAt.slice(11, 19)} UTC</time></p>}
    {typeof data.state === "string" && <p className="font-semibold">{readingStateLabel(data,null,sourceText)}</p>}
    {!hasReadingEvidence && reasonText && <p>{reasonText}</p>}
    {typeof data.policyMessage === "string" && <p>{data.policyMessage}</p>}
    {typeof data.template === "string" && <p>Snið: {data.template}</p>}
    {Boolean(data.found) && <p>Fannst í niðurstöðu: {Object.entries({ merchant: "seljandi", date: "dagsetning", number: "númer", total: "samtala", lines: "vörulínur", payment: "greiðsluupplýsingar" }).filter(([key]) => found[key] === true).map(([, label]) => label).join(", ") || "engin fullnægjandi niðurstaða"}. VSK-meðferð staðfestir bókari.</p>}
    {!hasReadingEvidence && typeof data.validation === "string" && data.validation !== reasonText && <p>{data.validation}</p>}
    {typeof data.durationMs === "number" && <p className="text-sm text-slate-600">Tími: {(data.durationMs / 1000).toFixed(1)} sek. AI-köll: {String(data.calls ?? 0)}. AI-upphleðslur: {String(data.uploads ?? 0)}. {data.costIsk === 0 ? "Kostnaður: 0 kr." : "Kostnaður: sjá AI-notkun; óstaðfest svör geta kostað."}</p>}
    </div>
    {partialFields && <ReadingFieldEvidence value={partialFields} stored={!preview && partialFields===data.fieldEvidence} />}
    {hasReadingEvidence && <ReadingEvidence value={readingDocuments} />}
    {Array.isArray(data.previousReadings) && data.previousReadings.length>0 && <details className="mt-3 border-t pt-2">
      <summary className="cursor-pointer font-semibold">Lestrarsaga sama fylgiskjals · eldri tilraunir ({data.previousReadings.length})</summary>
      {[...data.previousReadings].reverse().map((prior,i)=>
      <details key={i}><summary className="cursor-pointer">Eldri lestur · {i+1} · {readingStateLabel(prior)} · {typeof prior?.finishedAt==="string" ? formatDocumentDate(prior.finishedAt.slice(0,10))+" "+prior.finishedAt.slice(11,19) : ""}</summary>
        {prior?.fieldEvidence?.fields && <ReadingFieldEvidence value={prior.fieldEvidence} stored />}
        <ReadingEvidence value={prior?.readingDocuments ?? prior?.olisDocuments} />
      </details>)}
    </details>}
    <details><summary className="cursor-pointer font-semibold">Frumtexti úr PDF</summary><pre className="mt-2 max-h-96 overflow-auto whitespace-pre-wrap text-sm">{sourceText || "Ekkert vistað PDF-textalag. Frumskjalið er áfram tiltækt."}</pre></details>
    <p className="text-sm text-slate-600">Frumtexti er heimild; lestur og AI-samantekt eru túlkun. Sannprófun lesara og AI-öryggistala koma ekki í stað staðfestingar bókara.</p>
    </details>
  </section>;
}
