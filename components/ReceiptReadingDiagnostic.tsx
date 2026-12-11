import { readingReasons } from "@/lib/receipts/reading-diagnostic";

export function readingStateLabel(value: unknown) {
  const data = value && typeof value === "object" ? value as Record<string, unknown> : {};
  if (data.state === "AI_OFF") return "Að hluta — AI var óvirkt við lestur";
  if (data.state === "AI_ASK") return "Að hluta — bíður ákvörðunar bókara";
  if (data.state === "AI_BLOCKED") return "AI-vinnsla stöðvuð — athugaðu stöðu";
  if (data.state === "FAILED") return "Lestri lauk ekki — þarf athugun";
  if (data.state === "READ") return data.method === "AI" ? "AI-túlkun — þarf yfirferð" : "Staðbundið lesið — þarf yfirferð";
  return "Ólesið";
}

export default function ReceiptReadingDiagnostic({ value, sourceText, currentAiMode }: { value: unknown; sourceText: string | null; currentAiMode: "OFF" | "ASK" | "AUTO" }) {
  const data = value && typeof value === "object" ? value as Record<string, unknown> : {};
  const found = data.found && typeof data.found === "object" ? data.found as Record<string, unknown> : {};
  return <section className="my-4 space-y-3 rounded-lg border p-4" aria-label="Lestrarstaða og frumgögn">
    <h2 className="text-xl font-semibold">Lestrarstaða og frumgögn</h2>
    <p className="font-semibold">Núverandi AI-stilling: {currentAiMode === "OFF" ? "OFF — AI óvirkt" : currentAiMode === "ASK" ? "ASK — eftir ákvörðun bókara" : "AUTO — sjálfvirkt eftir þörfum"}</p>
    <div className="space-y-2 border-t pt-3">
    <h3 className="font-semibold">Síðasta lestrartilraun</h3>
    <p className="text-sm text-slate-600">Niðurstaðan hér að neðan lýsir síðustu tilraun. Breyting á AI-stillingu endurles ekki skjalið eða breytir eldri niðurstöðu.</p>
    {typeof data.finishedAt === "string" && <p className="text-sm text-slate-600">Lok tilraunar: <time dateTime={data.finishedAt}>{data.finishedAt}</time></p>}
    {typeof data.state === "string" && <p className="font-semibold">{readingStateLabel(data)}</p>}
    {typeof data.reason === "string" && <p>{readingReasons[data.reason] ?? "Nákvæm höfnunarástæða er ekki tiltæk."}</p>}
    {typeof data.policyMessage === "string" && <p>{data.policyMessage}</p>}
    {typeof data.template === "string" && <p>Snið: {data.template}</p>}
    {Boolean(data.found) && <p>Fannst í niðurstöðu: {Object.entries({ merchant: "seljandi", date: "dagsetning", number: "númer", total: "samtala", lines: "vörulínur", payment: "greiðsluupplýsingar" }).filter(([key]) => found[key] === true).map(([, label]) => label).join(", ") || "engin fullnægjandi niðurstaða"}. VSK-meðferð staðfestir bókari.</p>}
    {typeof data.validation === "string" && <p>{data.validation}</p>}
    {typeof data.durationMs === "number" && <p className="text-sm text-slate-600">Tími: {(data.durationMs / 1000).toFixed(1)} sek. AI-köll: {String(data.calls ?? 0)}. AI-upphleðslur: {String(data.uploads ?? 0)}. {data.costIsk === 0 ? "Kostnaður: 0 kr." : "Kostnaður: sjá AI-notkun; óstaðfest svör geta kostað."}</p>}
    </div>
    <details><summary className="cursor-pointer font-semibold">Frumtexti úr PDF</summary><pre className="mt-2 max-h-96 overflow-auto whitespace-pre-wrap text-sm">{sourceText || "Ekkert vistað PDF-textalag. Frumskjalið er áfram tiltækt."}</pre></details>
    <p className="text-sm text-slate-600">Frumtexti er heimild; lestur og AI-samantekt eru túlkun. Sannprófun lesara og AI-öryggistala koma ekki í stað staðfestingar bókara.</p>
  </section>;
}
