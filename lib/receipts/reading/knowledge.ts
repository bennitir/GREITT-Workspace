import { parseDocumentDate } from "./core";
import { practiceA, practiceB } from "../fixtures/les04";

// Closed public vocabulary. Untrusted input can only select a code; it cannot
// provide a pattern, a company identifier, a value or an executable rule.
const vocabulary = {
  EN_NO: "Invoice No.",
  EN_DATE: "Invoice Date",
  IS_NO: "Nr. reiknings",
  RECEIPT_NO: "Receipt No.",
  REFERENCE: "Reference",
} as const;
type Code = keyof typeof vocabulary;
export type LearnableField = "number" | "date";
type Proposal = {code:Code; field:LearnableField; relation:"INLINE"};
type Observation = {field:LearnableField;label:string;line:number;relation:"INLINE"};
type Release = Proposal & {
  revision:number; state:"PENDING"|"VERIFIED"|"REVOKED"; proof:readonly string[];
};
export const knowledgeVersion = "LES-05.1";

function normalize(label:string) {
  return label.trim().normalize("NFC").replace(/\s+/g," ").toLowerCase();
}

export function splitLabelValue(raw:string) {
  const m=raw.trim().match(/^(.{1,72}?)\s*[:#]?\s+(\S+)$/u);
  return m ? {label:m[1],token:m[2]} : null;
}
// The raw label is private evidence. Ambiguous positions cannot teach a mapping.
export function confirmedObservation(field:LearnableField,value:string,text:string):Observation|null {
  const matches:Observation[]=[];
  text.split(/\r?\n/).forEach((raw,i)=>{
    const pair=splitLabelValue(raw);
    if(!pair || (field==="date"?parseDocumentDate(pair.token):pair.token)!==value) return;
    matches.push({field,label:pair.label,line:i+1,relation:"INLINE"});
  });
  return matches.length===1 ? matches[0] : null;
}
export function publicProposal(observation:Observation|null):Proposal|null {
  if(!observation || observation.relation!=="INLINE" ||
     !["number","date"].includes(observation.field)) return null;
  const code=(Object.keys(vocabulary) as Code[]).find(k=>normalize(vocabulary[k])===normalize(observation.label));
  return code ? {code,field:observation.field,relation:"INLINE"} : null;
}

// No runtime promotion from an audit event. These independent, synthetic
// confirmations are recreated through the same boundary as a private correction.
const proofs:Record<string,{source:string;number:string;date:string}>={
  E:{source:"Seller: Mock South\nReceipt No. MOCK-48",number:"MOCK-48",date:""},
  F:{source:"Receipt No.: DEMO-50\nSeller: Mock West",number:"DEMO-50",date:""},
  A:{source:practiceA,number:"TRAIN-01",date:"2024-02-29"},
  B:{source:practiceB,number:"B-008",date:"2025-12-31"},
  C:{source:"Seljandi: Tilbúið C\nNr. reiknings: PR-17",number:"PR-17",date:""},
  D:{source:"Seljandi: Tilbúið D\nNr. reiknings D-101",number:"D-101",date:""},
};

// Append a higher revision to correct or revoke. Never silently resurrect an
// older version if the current revision is invalid or awaiting review.
export const releaseEvidence={
  "RECEIPT_NO@1":{origin:"LOCAL_SIMULATOR",scope:"PUBLIC_LABEL_ONLY",proof:["E","F"],result:"PASS"},
} as const;
export const releases:readonly Release[]=[
  {code:"EN_NO",field:"number",relation:"INLINE",revision:1,state:"VERIFIED",proof:["A","B"]},
  {code:"EN_DATE",field:"date",relation:"INLINE",revision:1,state:"VERIFIED",proof:["A","B"]},
  {code:"IS_NO",field:"number",relation:"INLINE",revision:1,state:"VERIFIED",proof:["C","D"]},
  {code:"RECEIPT_NO",field:"number",relation:"INLINE",revision:1,state:"VERIFIED",proof:["E","F"]},
  {code:"REFERENCE",field:"number",relation:"INLINE",revision:1,state:"PENDING",proof:[]},
];
export function verifiedRules(history:readonly Release[]) {
  return history.filter(r=>{
    if(Object.keys(r).sort().join()!=="code,field,proof,relation,revision,state" ||
       r.state!=="VERIFIED" || r.relation!=="INLINE" || !Object.hasOwn(vocabulary,r.code) ||
       !["number","date"].includes(r.field) || !Number.isSafeInteger(r.revision) || r.revision<1 ||
       !Array.isArray(r.proof) || new Set(r.proof).size<2) return false;
    const revisions=history.filter(v=>v.code===r.code);
    if(revisions.some(v=>v.revision>r.revision) || revisions.filter(v=>v.revision===r.revision).length!==1) return false;
    const sources=new Set<string>();
    for(const id of r.proof) {
      if(!Object.hasOwn(proofs,id)) return false;
      const example=proofs[id];
      const value=example[r.field];
      if(!value || sources.has(example.source)) return false;
      sources.add(example.source);
      const proposal=publicProposal(confirmedObservation(r.field,value,example.source));
      if(proposal?.code!==r.code) return false;
    }
    return true;
  }).map(r=>({id:r.code+"@"+r.revision,field:r.field,label:vocabulary[r.code]}));
}
export const activeRules=verifiedRules(releases);
export function matchVerifiedLabel(raw:string) {
  const label=normalize(raw.replace(/[:#]\s*$/,""));
  return activeRules.find(rule=>normalize(rule.label)===label);
}
