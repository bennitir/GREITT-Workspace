import { parseDocumentDate } from "./core";
import type { FieldEvidence } from "./field-evidence";
import { confirmedObservation, publicProposal, type LearnableField } from "./knowledge";

export const confirmationAction="CONFIRM_READING_FIELD";
export function planConfirmation(evidence:FieldEvidence,source:string,
  saved:{receiptNumber:string|null;date:Date|null},field:LearnableField,input:string) {
  if(field!=="number" && field!=="date") throw new Error("Óþekktur reitur.");
  if((field==="number" ? saved.receiptNumber : saved.date)!==null)
    throw new Error("Reitur er þegar skráður. Endurhlaðið yfirferðinni.");
  const value=field==="date" ? parseDocumentDate(input.trim()) : input.trim();
  if(!value || (field==="number" && (!/^[\p{L}\d][\p{L}\d./_-]{0,79}$/u.test(value) ||
    !/\d/.test(value) || parseDocumentDate(value)))) throw new Error("Athugaðu gildi reitsins.");
  const prior=evidence.fields[field];
  const kind=prior.status==="SUPPORTED" && prior.value===value ? "ACCEPTED" : "CORRECTED";
  const observation=confirmedObservation(field,value,source);
  const data=field==="number" ? {receiptNumber:value} : {date:new Date(value+"T00:00:00.000Z")};
  return {data,value,kind,observation,proposal:publicProposal(observation)};
}
