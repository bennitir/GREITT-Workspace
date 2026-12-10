export type ReadingAttempt = {
  startedAt: number; method: string; template: string | null; reason: string | null;
  sourceHash: string | null; uploads: number; calls: number;
};
export const readingReasons: Record<string, string> = {
  NO_TEXT_LAYER: "Ekkert læsilegt PDF-textalag fannst.",
  UNSUPPORTED_LAYOUT: "Ekkert fyrirliggjandi lestrarsnið skilaði fullnægjandi niðurstöðu. Nákvæmari höfnunarástæða liggur ekki fyrir.",
  INCOMPLETE_HEADER: "Númer, dagsetning, seljandi eða samtala vantar í þekkt kvittunarsnið.",
  INCOMPLETE_LINE: "Ekki tókst að staðfesta vörulínur og samtölur með núverandi línulesara.",
  VAT_UNRESOLVED: "Prentuð VSK-sundurliðun fékkst ekki staðfest með núverandi lesara.",
  VAT_MISMATCH: "VSK-sundurliðun stenst ekki reikningsprófun.",
  MULTIPLE_RECEIPTS: "Fjöldi kvittana passar ekki einsíðna snið.",
  FAILED: "Lestri lauk ekki. Vistuð gögn haldast; athugaðu stöðu áður en þú reynir aftur.",
};
export function makeReadingDiagnostic(attempt: ReadingAttempt, state: string, raw?: unknown) {
  const result = raw && typeof raw === "object" ? raw as Record<string, unknown> : {};
  const documents = Array.isArray(result.documents) ? result.documents as Record<string, unknown>[] : [];
  return {
    version: 1, state, method: attempt.method, template: attempt.template, reason: attempt.reason,
    sourceHash: attempt.sourceHash, finishedAt: new Date().toISOString(), durationMs: Date.now() - attempt.startedAt,
    uploads: attempt.uploads, calls: attempt.calls, costIsk: attempt.uploads || attempt.calls ? null : 0,
    found: { merchant: Boolean(result.merchantName), date: Boolean(result.date), number: Boolean(result.receiptNumber),
      total: result.totalAmount != null, lines: documents.some(d => Array.isArray(d.purchaseLines) && d.purchaseLines.length > 0),
      vat: "Óstaðfest sérstaklega", payment: documents.some(d => Boolean(d.paymentInfo)) },
    validation: attempt.method === "LOCAL" && state === "READ" ? "Stóðst skilyrði lestrarsniðs; bókari staðfestir meðferð." : "Túlkun þarf yfirferð bókara; AI-öryggistala sannar ekki réttmæti.",
  };
}
