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

export function isMileageCharge(metadata: unknown) {
  const f=record(record(record(metadata).canonicalExtraction).financialEvidence);
  return f.kind==="CHARGE" && !!f.mileage;
}

export function isVehicleCredit(metadata: unknown) {
  const f=record(record(record(metadata).canonicalExtraction).financialEvidence);
  return f.kind==="CREDIT" && record(f.vehicleCredit).withoutVat===true;
}

export function excludesInputVat(metadata: unknown) {
  const f=record(record(record(metadata).canonicalExtraction).financialEvidence);
  return isMileageCharge(metadata) || isVehicleCredit(metadata) ||
    (f.kind==="CHARGE" && record(f.vehicleSettlement).withoutVat===true);
}

type PostingAccount = {number:string; type?:string|null; entryRole?:string|null};
export function isInputVatAccount(a:PostingAccount) {
  return a.type==="VAT_INPUT" || a.entryRole==="VAT_INPUT";
}

export function assertMileageAccounts(metadata:unknown, entries:{account:string}[], accounts:PostingAccount[]) {
  if(!excludesInputVat(metadata))return;
  const input=new Set(accounts.filter(isInputVatAccount).map(a=>a.number));
  if(entries.some(e=>input.has(e.account.trim())))throw new Error("Ekki má bóka innskatt af þessu gjaldi.");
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
      d.reviewedAt || d.approvedAt || d.voucherNumber != null || !d.totalAmount) return [];
  const f = evidence(d);
  const verifiedTotal = record(record(f.printed).total).amount === d.totalAmount;
  if (!Array.isArray(f.parts) || !Array.isArray(f.issues) || record(f.check).matches !== true) return [];
  if (isVehicleCredit(d.extractionMetadata)) {
    if (d.documentType !== "CREDIT_NOTE" || d.totalAmount >= 0 || f.issues.length ||
        Math.abs(Number(record(record(f.printed).total).amount)) !== -d.totalAmount) return [];
    const rows: DraftRow[] = [];
    for (const part of f.parts) {
      const {role,label,amount}=record(part);
      if (!["vehicleTax","recyclingFee"].includes(String(role)) || typeof label!=="string" ||
          typeof amount!=="number" || !Number.isFinite(amount)) return [];
      if (amount) rows.push({id:-rows.length-1,account:"",text:label,debit:0,credit:Math.abs(amount)});
    }
    if (rows.reduce((s,e)=>s+e.credit,0)!==-d.totalAmount) return [];
    return [...rows,{id:-rows.length-1,account:"",text:"Niðurfelling kröfu",debit:-d.totalAmount,credit:0}];
  }
  if (d.totalAmount < 0) return [];
  const mileage = f.kind === "CHARGE" && verifiedTotal && record(f.mileage).amount === d.totalAmount &&
    f.parts.length > 0 && !f.issues.length;
  const settlement = f.kind === "CHARGE" && verifiedTotal && !f.issues.length &&
    record(f.vehicleSettlement).withoutVat === true;
  if (!settlement && !mileage && (f.kind !== "LOAN" || f.issues.some(issue => !allowsLoanDraft(issue,verifiedTotal)))) return [];
  const roles = settlement ? ["vehicleTax","recyclingFee"] : mileage ? ["mileage"] : ["principal","index","interest","interestIndex","fee","collection"];
  const rows: DraftRow[] = [];
  let sum = 0;
  for (const part of f.parts) {
    const {amount,label,role} = record(part);
    if (!roles.includes(String(role)) ||
        typeof label !== "string" || typeof amount !== "number" || !Number.isFinite(amount) || amount < 0) return [];
    if (!amount) continue;
    sum += amount;
    rows.push({id: -(rows.length+1), account:"", text:label, debit:amount, credit:0});
  }
  if (!rows.length || Math.abs(sum-d.totalAmount) > 0.001) return [];
  rows.push({id: -(rows.length+1), account:"", text:settlement?"Mótbókun gjalda · óafstemmt":"Mótbókun", debit:0, credit:d.totalAmount});
  return rows;
}
