import { normalizeIdentityText } from "./ingestion";

export type ReceiptPromptContextDomain = "LOAN" | "INSURANCE";

export function hasReceiptPromptDomainSignal(
  sourceText: string | null | undefined,
  domain: ReceiptPromptContextDomain,
) {
  if (!sourceText?.trim()) return true;

  const text = normalizeIdentityText(sourceText);
  if (!text) return true;

  return domain === "LOAN"
    ? /\b(?:lan[a-z]*|afborg[a-z]*|hofudstol[a-z]*|verdbaet[a-z]*|vext[a-z]*|innheimt[a-z]*|skuld[a-z]*)\b/.test(
        text,
      )
    : /\b(?:trygg[a-z]*|skirteini[a-z]*|idgjald[a-z]*|premi[a-z]*|insurance|policy|polisa[a-z]*)\b/.test(
        text,
      );
}

export function selectRelevantReceiptContext<T>(
  sourceText: string | null | undefined,
  items: readonly T[],
  getEvidence: (item: T) => readonly (string | null | undefined)[],
) {
  if (!sourceText?.trim()) return [...items];

  const normalizedSource = normalizeIdentityText(sourceText);
  if (!normalizedSource) return [...items];
  const sourceTerms = new Set(normalizedSource.split(/\s+/));

  return items.filter((item) =>
    getEvidence(item).some((value) => {
      if (!value) return false;
      const normalizedEvidence = normalizeIdentityText(value);
      if (normalizedEvidence.length < 4) return false;
      if (normalizedSource.includes(normalizedEvidence)) return true;

      return normalizedEvidence
        .split(/\s+/)
        .some((term) => term.length >= 4 && sourceTerms.has(term));
    }),
  );
}
