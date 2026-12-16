import type { Prisma } from "@/app/generated/prisma/client";
import { confirmationAction } from "./confirmation";
import { knownFieldLabel, parseFieldValue, type FieldEvidence } from "./field-evidence";
import { splitLabelValue, type LearnableField } from "./knowledge";

export const withdrawAction="WITHDRAW_READING_HINT";
type Scope={companyId:number;userId:number;receiptId:number;sourceHash:string};
type Event={id:number;companyId:number;userId:number|null;entityId:number;action:string;metadata:unknown};
type Hint={field:LearnableField;value:string;line:number;label:string;evidenceIds:number[]};

export function personalHints(scope:Scope,events:Event[],text:string,evidence:FieldEvidence):Hint[] {
  const own=events.filter(e=>e.companyId===scope.companyId && e.userId===scope.userId);
  const excluded=new Set(own.filter(e=>e.action===withdrawAction).flatMap(e=>
    (e.metadata as {evidenceIds?:number[]}|null)?.evidenceIds ?? []));
  const supports=new Map<string,{id:number;receipt:number;hash:string;field:LearnableField}[]>();
  for(const e of own) {
    if(e.action!==confirmationAction || excluded.has(e.id) || e.entityId===scope.receiptId) continue;
    const m=e.metadata as {version:number;scope:string;kind:string;sourceHash:string;
      observation?:{field:LearnableField;relation:string;label:string}}|null;
    if(m?.version!==1 || m.scope!=="COMPANY_ONLY" || m.kind!=="CORRECTED" ||
       !m.sourceHash || m.sourceHash===scope.sourceHash || m.observation?.relation!=="INLINE") continue;
    const {field,label}=m.observation;
    if((field!=="number" && field!=="date") || !/^[\p{L} .-]{3,60}$/u.test(label)) continue;
    const key=label.toLowerCase();
    const list=supports.get(key) ?? [];
    list.push({id:e.id,receipt:e.entityId,hash:m.sourceHash,field});
    supports.set(key,list);
  }
  const hints:Hint[]=[];
  text.split(/\r?\n/).forEach((raw,i)=>{
    const pair=splitLabelValue(raw);
    if(!pair || knownFieldLabel(pair.label)) return;
    const entries=supports.get(pair.label.toLowerCase());
    if(!entries?.length || new Set(entries.map(e=>e.hash)).size<2 ||
       new Set(entries.map(e=>e.receipt)).size<2) return;
    const field=entries[0].field;
    if(entries.some(e=>e.field!==field) || evidence.fields[field].status!=="MISSING") return;
    // Never reinterpret a known date role or another printed field.
    if(Object.values(evidence.fields).some(f=>f.candidates.some(c=>c.raw.trim()===raw.trim()))) return;
    const value=parseFieldValue(field,pair.token);
    if(typeof value==="string") hints.push({field,value,label:pair.label,line:i+1,evidenceIds:entries.map(e=>e.id)});
  });
  return hints.filter(h=>hints.filter(x=>x.field===h.field).length===1);
}

// Read only at review time. Never persist these hints in a shared receipt diagnostic.
export async function loadPersonalHints(db:Pick<Prisma.TransactionClient,"auditEvent">,scope:Scope,text:string,evidence:FieldEvidence) {
  const events=await db.auditEvent.findMany({
    where:{companyId:scope.companyId,userId:scope.userId,entityType:"Receipt",source:"USER",
      action:{in:[confirmationAction,withdrawAction]}},
    select:{id:true,companyId:true,userId:true,entityId:true,action:true,metadata:true},
    orderBy:{id:"desc"},take:500,
  });
  return personalHints(scope,events,text,evidence);
}
