import { financialTemplate } from "./financial";

type Source = {
  documentRole: string | null;
  documentType: string | null;
  extractionMetadata: unknown;
  environmentReviewRequired: boolean | null;
  environmentReviewReason: string | null;
  environmentConfirmedAt?: Date | null;
  totalAmount: number | null;
  duplicateMarkedAt?: Date | null;
  disposedAt?: Date | null;
  disposition?: string | null;
  voucherNumber?: number | null;
  reviewedAt?: Date | null;
  approvedAt?: Date | null;
  summary?: string | null;
};

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
}

function evidence(d: Source) {
  return record(record(record(d.extractionMetadata).canonicalExtraction).financialEvidence);
}

// Only retire the two automatic LES loan prompts. Keep recipient/identity checks.
export function needsEnvironmentCheck(d: Source) {
  if (d.environmentConfirmedAt) return false;
  if (d.environmentReviewRequired) {
    return !(record(d.extractionMetadata).deterministicTemplateId === financialTemplate &&
      evidence(d).kind === "LOAN" && [
        "Staðfestu hvort lánið tilheyrir rekstri.",
        "Staðfestu umhverfi fyrir bókun. Lestur og varðveisla í Innsýn eru óháð bókun.",
      ].includes(d.environmentReviewReason ?? ""));
  }
  return d.documentRole === "REVIEW" && d.documentType === "ACCOUNTING_DOCUMENT" && !evidence(d).kind;
}

// Editing isn't approval. Keep supporting evidence and prior claims out of standalone drafts.
export function canDraftBooking(d: Source) {
  if (d.documentRole === "BOOKABLE") return true;
  if (d.documentRole !== "REVIEW" && d.documentRole !== "INSIGHT_SOURCE") return false;
  if (d.disposition || d.disposedAt || d.approvedAt || d.voucherNumber != null) return false;
  if (d.documentType === "PAYMENT_CONFIRMATION" || d.summary?.includes("Númer þegar skráð. Athugaðu eldri kröfu.")) return false;
  const f = evidence(d);
  if (["NOTICE","REFUND","CONFIRMATION"].includes(String(f.kind))) return false;
  if (d.documentType === "PAYMENT_NOTICE" && f.kind !== "LOAN") return false;
  return true;
}

type DraftRow = {id:number; account:string; text:string; debit:number; credit:number};

// Read existing LES-06/07 evidence without clearing its REVIEW flags. Unknown
// warnings still block drafts. The old missing-party warning also covered totals.
function allowsLoanDraft(issue: unknown, verifiedTotal: boolean) {
  if (issue === "Dagsetning skjals óstaðfest" || issue === "Lánsnúmer óstaðfest") return true;
  if (!verifiedTotal || typeof issue !== "string") return false;
  return issue === "Lánveitandi óstaðfestur" || issue === "Vantar aðila, númer eða heild" ||
    issue === "Tengsl kröfuhafa og lánveitanda óstaðfest" ||
    /^Ósamhljóða reitir: (?:lánveitandi|kröfuhafi|láns? ?(?:númer|nr\.?))$/i.test(issue);
}

// Editor-only rows. No account, payment or business classification is inferred.
export function initialBookingRows(d: Source): DraftRow[] {
  if (!canDraftBooking(d) || d.duplicateMarkedAt || d.disposedAt || d.disposition ||
      d.reviewedAt || d.approvedAt || d.voucherNumber != null || !d.totalAmount || d.totalAmount <= 0) return [];
  const f = evidence(d);
  const verifiedTotal = record(record(f.printed).total).amount === d.totalAmount;
  if (f.kind !== "LOAN" || !Array.isArray(f.parts) || !Array.isArray(f.issues) ||
      f.issues.some(issue => !allowsLoanDraft(issue,verifiedTotal)) ||
      record(f.check).matches !== true) return [];
  const rows: DraftRow[] = [];
  let sum = 0;
  for (const part of f.parts) {
    const {amount,label,role} = record(part);
    if (!["principal","index","interest","interestIndex","fee","collection"].includes(String(role)) ||
        typeof label !== "string" || typeof amount !== "number" || !Number.isFinite(amount) || amount < 0) return [];
    if (!amount) continue;
    sum += amount;
    rows.push({id: -(rows.length+1), account:"", text:label, debit:amount, credit:0});
  }
  if (!rows.length || Math.abs(sum-d.totalAmount) > 0.001) return [];
  rows.push({id: -(rows.length+1), account:"", text:"Mótbókun", debit:0, credit:d.totalAmount});
  return rows;
}
