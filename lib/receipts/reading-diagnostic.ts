import type { FieldEvidence } from "./reading/field-evidence";
export function readingStateLabel(value: unknown, evidence?: FieldEvidence | null, text?: string | null) {
  const data = value && typeof value === "object" ? value as Record<string, unknown> : {};
  const partial=evidence ?? data.fieldEvidence as FieldEvidence | undefined;
  if (data.state === "READ") return "Lesið — bíður yfirferðar";
  if (partial?.fields && (Object.values(partial.fields).some(f=>f.status!=="MISSING") ||
    partial.layout?.tables?.length || partial.layout?.parties?.length)) return "Lesið að hluta";
  if (partial?.textExtracted || text?.trim()) return "Textaútdráttur tókst";
  if (data.state === "AI_BLOCKED") return "AI-vinnsla stöðvuð — athugaðu stöðu";
  if (data.state === "FAILED") return "Lestri lauk ekki — þarf athugun";
  return "Ekki lesið";
}

export type ReadingAttempt = {
  startedAt: number; method: string; template: string | null; reason: string | null;
  sourceHash: string | null; uploads: number; calls: number;
  sourceType?: import("./reading/assistance").SourceType;
  localDifferences?:string[];
  fieldEvidence?: FieldEvidence;
  leaseUntil?: Date | null;
};
type DiagnosticJson = null | string | number | boolean | DiagnosticJson[] | { [key: string]: DiagnosticJson };
function diagnosticJson(value: unknown): DiagnosticJson {
  if (value === null || typeof value === "string" || typeof value === "boolean") return value;
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (Array.isArray(value)) return value.map(diagnosticJson);
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, diagnosticJson(item)]));
  return null;
}
export const readingReasons: Record<string, string> = {
  OLIS_DATE: "Viðskiptadagsetningu á Dags.-línu vantar eða hún er ógild. Útprentunardagur er ekki notaður í staðinn.",
  OLIS_RECEIPT_NUMBER: "Kvittunarnúmer vantar eða er ólæsilegt.",
  OLIS_PAYMENT_TOTAL: "Heildar greiðsla vantar eða talnasnið hennar er ólæsilegt.",
  OLIS_MULTIPLE_RECEIPTS: "Fleiri en ein kvittun er á sömu síðu; sniðið þarf yfirferð.",
  OLIS_TOTALS_MISSING: "Samtölulínu á eftir vörulínum vantar.",
  OLIS_LINES_MISSING: "Engin heil vörulína fékkst lesin úr skjalinu.",
  OLIS_ISSUER: "Ekki tókst að staðfesta Olís sem seljanda á öllum síðum.",
  OLIS_STATEMENT: "Olís-yfirlit er stuðningsskjal; ekki tvítelja undirliggjandi reikninga.",
  OLIS_LAYOUT: "Olís-sniðið þarfnast yfirferðar; aðeins sundurliðuð kvittun er studd.",
  OLIS_AMOUNTS: "Olís: línufjárhæðir, afslættir, VSK eða samtölur stemma ekki.",
  OLIS_TOTALS_LAYOUT: "Samtölulína er ólæsileg: vænst er nettó, VSK og heildar eða magns, afsláttar, nettó, VSK og heildar í þeirri röð.",
  OLIS_DUPLICATE: "Sama Olís-kvittunarnúmer kemur oftar en einu sinni fyrir í skjalinu.",
  NO_TEXT_LAYER: "Ekkert læsilegt PDF-textalag fannst.",
  UNSUPPORTED_LAYOUT: "Ekkert fyrirliggjandi lestrarsnið skilaði fullnægjandi niðurstöðu. Nákvæmari höfnunarástæða liggur ekki fyrir.",
  INCOMPLETE_HEADER: "Númer, dagsetning, seljandi eða samtala vantar í þekkt kvittunarsnið.",
  INCOMPLETE_LINE: "Ekki tókst að staðfesta vörulínur og samtölur með núverandi línulesara.",
  VAT_UNRESOLVED: "Prentuð VSK-sundurliðun fékkst ekki staðfest með núverandi lesara.",
  VAT_MISMATCH: "VSK-sundurliðun stenst ekki reikningsprófun.",
  MULTIPLE_RECEIPTS: "Fjöldi kvittana passar ekki einsíðna snið.",
  FAILED: "Lestri lauk ekki. Vistuð gögn haldast; athugaðu stöðu áður en þú reynir aftur.",
};
// Historical OLIS codes remain readable; shared readers use neutral codes.
for (const [code, message] of Object.entries(readingReasons)) {
  if (code.startsWith("OLIS_")) readingReasons[code.replace("OLIS_", "LES_")] = message.replaceAll("Olís-", "").replaceAll("Olís: ", "").replace("Olís sem seljanda", "ótvíræðan seljanda");
}
readingReasons.LES_ISSUER = "Seljanda vantar eða auðkenning hans er mótsagnakennd. Kaupandi er ekki notaður sem seljandi.";
readingReasons.LES_LAYOUT = "Skjalið passar ekki við studda uppbyggingu og merkingu dálka.";
export function makeReadingDiagnostic(attempt: ReadingAttempt, state: string, raw?: unknown) {
  const result = raw && typeof raw === "object" ? raw as Record<string, unknown> : {};
  const documents = Array.isArray(result.documents) ? result.documents as Record<string, unknown>[] : [];
  const readingDocuments = documents.filter(d => {
    const evidence = d.localReadingEvidence as Record<string, unknown> | undefined;
    return typeof evidence?.parser === "string";
  }).map(d => ({ pageNumber: diagnosticJson(d.pageNumber), receiptNumber: diagnosticJson(d.receiptNumber),
    merchantName: diagnosticJson(d.merchantName), date: diagnosticJson(d.date),
    documentRole: diagnosticJson(d.documentRole), evidence: diagnosticJson(d.localReadingEvidence), lines: diagnosticJson(d.purchaseLines) }));
  const olisDocuments = readingDocuments.filter(d => (d.evidence as Record<string, DiagnosticJson>)?.parser === "OLIS_DETAILED_RECEIPT_V1");
  return {
    ...(attempt.sourceType ? {sourceType:attempt.sourceType}:{}),
    ...(attempt.localDifferences?.length ? {localDifferences:attempt.localDifferences}:{}),
    ...(attempt.fieldEvidence ? { fieldEvidence: diagnosticJson(attempt.fieldEvidence) } : {}),
    ...(readingDocuments.length ? { readingDocuments } : {}),
    ...(olisDocuments.length ? { olisDocuments } : {}),
    version: 1, state, method: attempt.method, template: attempt.template, reason: attempt.reason,
    sourceHash: attempt.sourceHash, finishedAt: new Date().toISOString(), durationMs: Date.now() - attempt.startedAt,
    uploads: attempt.uploads, calls: attempt.calls, costIsk: attempt.uploads || attempt.calls ? null : 0,
    found: { merchant: Boolean(result.merchantName), date: Boolean(result.date), number: Boolean(result.receiptNumber),
      total: result.totalAmount != null, lines: documents.some(d => Array.isArray(d.purchaseLines) && d.purchaseLines.length > 0),
      vat: "Óstaðfest sérstaklega", payment: documents.some(d => Boolean(d.paymentInfo)) },
    validation: attempt.reason ? (readingReasons[attempt.reason] ?? "Lestur þarfnast yfirferðar bókara.") : attempt.method === "LOCAL" && state === "READ" ? "Stóðst skilyrði lestrarsniðs; bókari staðfestir meðferð." : "Túlkun þarf yfirferð bókara; AI-öryggistala sannar ekki réttmæti.",
  };
}

/** Keep historical results in the existing receipt-owned JSON. No recursive history. */
export function preserveReading(previous: unknown, current: ReturnType<typeof makeReadingDiagnostic>) {
  if (!previous || typeof previous !== "object" || Array.isArray(previous)) return current;
  const { previousReadings, ...last } = previous as Record<string, unknown>;
  const history = Array.isArray(previousReadings) ? previousReadings : [];
  const draft=last.sourceHash && last.sourceHash===current.sourceHash && !last.review && last.reviewDraft;
  return { ...current, ...(draft?{reviewDraft:diagnosticJson(draft)}:{}), previousReadings: [...history, last].map(diagnosticJson) };
}
