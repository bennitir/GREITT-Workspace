import { activeRules, publicProposal, releases, verifiedRules, type LearnableField } from "./knowledge";
import type { FieldEvidence } from "./field-evidence";

// Offline simulator only. Production authorization remains in ai-policy.ts.
// Only a fixed code can leave the private observation boundary.
type Code=typeof releases[number]["code"];
export function simulateProposal(label:string,mode:"OFF"|"ASK"|"AUTO",consented:boolean,
  simulate:(request:{code:Code})=>unknown,known=activeRules) {
  const code=publicProposal({label,field:"number",line:1,relation:"INLINE"})?.code;
  if(!code || known.some(rule=>rule.id.startsWith(code+"@")) ||
    !(mode==="AUTO" || (mode==="ASK" && consented))) return null;
  const field=simulate({code});
  if(field!=="number" && field!=="date") return null;
  return {code,field:field as LearnableField,relation:"INLINE" as const};
}

export function verifyCandidate(candidate:NonNullable<ReturnType<typeof simulateProposal>>,proof:readonly string[]) {
  const record={...candidate,revision:1,proof,state:"VERIFIED" as const};
  return {origin:"LOCAL_SIMULATOR",scope:"PUBLIC_LABEL_ONLY",version:1,
    result:verifiedRules([record]).length===1?"PASS":"REJECTED",activation:"NONE"} as const;
}

// No replacement of model output or accounting entries. Keep local evidence
// alongside the interpretation, so disagreements can be reviewed in context.
export function localDifferences(e:FieldEvidence,document:Record<string,unknown>) {
  const keys={seller:"merchantName",number:"receiptNumber",date:"date",total:"totalAmount"} as const;
  return (Object.keys(keys) as (keyof typeof keys)[]).filter(k=>{
    const field=e.fields[k], value=document[keys[k]];
    return field.status==="SUPPORTED" && field.value!=null && field.value!==value;
  });
}

export type SourceType="IMAGE"|"TEXT_PDF"|"NO_TEXT_PDF"|"MIXED_PDF"|"UNKNOWN";
export function sourceType(extension:string,counts:number[]):SourceType {
  if(/^\.(png|jpe?g|webp)$/i.test(extension)) return "IMAGE";
  if(extension!==".pdf" || !counts.length) return "UNKNOWN";
  return counts.every(n=>n>0)?"TEXT_PDF":counts.some(n=>n>0)?"MIXED_PDF":"NO_TEXT_PDF";
}

export const sourceNames:Record<SourceType,string>={
  IMAGE:"Mynd · þarf myndlestur",
  TEXT_PDF:"PDF með textalagi",
  NO_TEXT_PDF:"PDF án lesanlegs textalags · mögulega skannað",
  MIXED_PDF:"Blandað PDF · athugaðu síður án lesanlegs textalags",
  UNKNOWN:"Óstaðfest gerð frumskjals",
};
