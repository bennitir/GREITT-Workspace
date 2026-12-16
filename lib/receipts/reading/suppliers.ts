/** Issuer evidence is separate from layout recognition. Never use a buyer or product name. */
export function isOlisText(text: string) {
  return /^\s*(?:Olís(?:\s+ehf\.?)?|Olíuverzlun Íslands(?:\s+hf\.?)?)(?:\s+Bls\..*)?\s*$/im.test(text);
}
export function readSupplier(text: string): { name: string | null; raw: string | null; ambiguous: boolean } {
  const prefix = text.split(/Vörunr\.?/i)[0];
  const labels = [...prefix.matchAll(/^[\t ]*Seljandi[\t ]*:[\t ]*([^\n]+)$/gim)].map(m => m[1].trim());
  const names = [...new Set(labels)];
  if (names.length > 1 || (names.length === 1 && isOlisText(text) && !/^Olís(?: ehf\.?)?$/i.test(names[0])))
    return { name: null, raw: labels.join(" | "), ambiguous: true };
  if (names.length === 1) return { name: names[0], raw: `Seljandi: ${names[0]}`, ambiguous: false };
  // PDF extraction can place the printed issuer header after the table.
  if (isOlisText(text)) return { name: "Olís", raw: text.match(/^\s*(?:Olís|Olíuverzlun Íslands).*$/im)?.[0]?.trim() ?? null, ambiguous: false };
  return { name: null, raw: null, ambiguous: false };
}
