import type { PdfCell } from "../../core/pdf-text";
import { analyzeLayout, alignedValue } from "./layout";
import { checkAmounts, sectionOf } from "./amounts";
import { knowledgeVersion, matchVerifiedLabel, splitLabelValue } from "./knowledge";
import { icelandicNumberPattern, parseIcelandicNumber, parseDocumentDate, comparePrintedValue } from "./core";

export type FieldCandidate = { value: string | number; raw: string; line: number; labelLine?: number; page?: number; x?: number; y?: number; rule?: string };
export type ReadingField = { label: string; kind: "text" | "date" | "amount"; status: "SUPPORTED" | "AMBIGUOUS" | "MISSING"; value: string | number | null; candidates: FieldCandidate[] };
const definitions = {
  seller: { label: "Seljandi", kind: "text", aliases: "Seljandi|Seller|Supplier" },
  issuer: { label: "Útgefandi", kind: "text", aliases: "Útgefandi|Issued by" },
  buyer: { label: "Kaupandi", kind: "text", aliases: "Kaupandi|Viðskiptavinur|Bill to|Buyer" },
  other: { label: "Annar aðili", kind: "text", aliases: "Þjónustuaðili|Service provider|Greiðandi|Viðtakandi" },
  number: { label: "Reiknings-/kvittunarnúmer", kind: "text", aliases: "Kvittunarnúmer|Reikningsnúmer|Reikningsnr\\.?|Reikningur\\s*(?:nr\\.?)?|Kvittun\\s*nr\\.?" },
  date: { label: "Reikningsdagur", kind: "date", aliases: "Reikningsdagsetning|Reikningsdagur|Dagsetning reiknings|Útgáfudagur|Dags\\.?" },
  transactionDate: { label:"Viðskiptadagur", kind:"date", aliases:"Viðskiptadagur|Transaction date" },
  printedNet: { label:"Prentað nettó", kind:"amount", aliases:"Nettó|Net amount" },
  bookingDate: { label: "Bókunardagur (prentað heiti)", kind: "date", aliases: "Bókunardagur" },
  dueDate: { label: "Eindagi", kind: "date", aliases: "Eindagi|Due date" },
  total: { label: "Heildarfjárhæð með VSK / til greiðslu", kind: "amount", aliases: "Grand total|Samtals með VSK|Samtals ISK með VSK|Samtals til greiðslu|Heildar greiðsla|Til greiðslu" },
  subtotal: { label: "Prentað samtals án VSK (staða afsláttar óstaðfest)", kind: "amount", aliases: "Samtals án VSK|Samtals ISK án VSK" },
  discount: { label: "Prentaður afsláttur án VSK", kind: "amount", aliases: "Afsláttur án VSK" },
  vat: { label: "Prentuð VSK-fjárhæð", kind: "amount", aliases: "VAT amount|VSK|Virðisaukaskattur" },
} as const;
export type FieldEvidence = ReturnType<typeof readFieldEvidence>;

type Key = keyof typeof definitions;
const entries = Object.entries(definitions) as [Key, typeof definitions[Key]][];
const labels = entries.map(([key,d]) => ({
  key, exact: new RegExp("^(?:"+d.aliases+")\\s*[:#]?$","i"),
  inline: new RegExp("^(?:"+d.aliases+")\\s*[:#]?\\s+(.+)$","i")
}));
function labelOf(raw: string) {
  return labels.find(l=>l.exact.test(raw.trim()))?.key;
}

export function knownFieldLabel(raw:string) {
  return Boolean(labelOf(raw) || matchVerifiedLabel(raw));
}
export function parseFieldValue(key: Key, token: string) {
  if (definitions[key].kind === "amount") {
    if (key === "total") token = token.replace(/^\d{1,2}[./-]\d{1,2}[./-]\d{4}\s+/, "");
    const money = token.match(new RegExp("^("+icelandicNumberPattern+")(?:\\s*(?:kr\\.?|ISK))?$","i"));
    return money ? parseIcelandicNumber(money[1]) : null;
  }
  if (definitions[key].kind === "date") return parseDocumentDate(token);
  if (key === "number") return /^[\p{L}\d][\p{L}\d/-]*$/u.test(token) && /\d/.test(token) && !parseDocumentDate(token) ? token : null;
  return /\p{L}/u.test(token) && !labelOf(token) && !labels.some(l=>l.inline.test(token)) ? token : null;
}

type Source = Omit<FieldCandidate,"value">;
export function readFieldEvidence(text: string | null | undefined, pages: PdfCell[][] = [], useKnowledge=true) {
  const lines = (text ?? "").split(/\r?\n/);
  const {layout,rows,tableLines}=analyzeLayout(pages);
  const fields = {} as Record<Key, ReadingField>;
  for(const [key,d] of entries) fields[key]={label:d.label,kind:d.kind,candidates:[],status:"MISSING",value:null};
  function add(key: Key, token: string, source: Source) {
    const value=parseFieldValue(key,token.trim());
    if(value!==null) fields[key].candidates.push({value,...source});
  }
  function inline(raw: string, source: Source) {
    const pair=useKnowledge && splitLabelValue(raw);
    if(pair) {
      const rule=matchVerifiedLabel(pair.label);
      if(rule) add(rule.field,pair.token,{...source,rule:rule.id});
    }
    for(const l of labels) {
      const m=raw.trim().match(l.inline);
      if(m) add(l.key,m[1],source);
    }
  }
  const sections=[];
  for(const [i,row] of rows.entries()) {
    if(tableLines.has(row)) continue;
    const section=sectionOf(row);
    if(section) {
      sections.push(section);
      continue;
    }
    const next=rows[i+1];
    for(const [j,c] of row.cells.entries()) {
      const source={page:row.page,line:row.line,x:c.x,y:c.y,raw:c.str};
      // PDF.js may emit the tail of a name as a separate run. Only join
      // adjacent words on a labelled party line, never a second label or ID.
      let raw=c.str;
      if(labels.some(l=>["seller","issuer","buyer","other"].includes(l.key) && l.inline.test(raw.trim()))) {
        let edge=c.x+c.width;
        for(const word of row.cells.slice(j+1)) {
          const gap=word.x-edge;
          if(gap<0 || gap>0.8*c.height || !/^[\p{L}.'-]+$/u.test(word.str) ||
             knownFieldLabel(word.str) || /^(kt\.?|kennitala|vat|vsk)$/i.test(word.str)) break;
          raw+=" "+word.str;
          edge=word.x+word.width;
        }
      }
      inline(raw,{...source,raw});
      const key=labelOf(c.str);
      const right=row.cells[j+1];
      const learned=useKnowledge && right && matchVerifiedLabel(c.str);
      if(learned && !labelOf(right.str)) add(learned.field,right.str,{
        ...source,rule:learned.id,raw:c.str+" → "+right.str,x:right.x,y:right.y
      });
      if(!key) {
        if(right && /^Samtals til greiðslu\s+\d{1,2}[./-]\d{1,2}[./-]\d{4}$/i.test(c.str.trim()))
          inline(c.str+" "+right.str,{...source,raw:c.str+" "+right.str,x:right.x,y:right.y});
        continue;
      }
      const below=next?.page===row.page && !tableLines.has(next) ? alignedValue(c,next) : undefined;
      const value=right && !labelOf(right.str) ? right : below;
      if(value && !labelOf(value.str)) add(key,value.str,{
        ...source,labelLine:row.line,line:value===right?row.line:next.line,
        x:value.x,y:value.y,raw:c.str+" → "+value.str
      });
    }
  }

  // Historical merged text has no page coordinates. Require a complete typed
  // sequence with distinct labels and no empty or surplus value slots.
  if(!rows.length) {
    lines.forEach((raw,i)=>inline(raw,{raw,line:i+1}));
    const slots=lines.map(line=>/^Reikningur$/i.test(line.trim()) ? undefined : /^(Viðskiptavinalykill|Pöntunarnúmer)$/i.test(line.trim()) ? "reference" as const : labelOf(line));
    for(let i=0;i<lines.length;i++) {
      if(!slots[i] || slots[i-1]) continue;
      let end=i;
      while(slots[end]) end++;
      const keys=slots.slice(i,end);
      const distinct=keys.filter(k=>k!=="reference");
      if(keys.length<2 || new Set(distinct).size!==distinct.length || !keys.includes("number") || !keys.includes("date")) continue;
      const values=lines.slice(end,end+keys.length).map(v=>v.trim());
      if(values.length!==keys.length || !keys.every((key,j)=>key==="reference"
        ? /^[\p{L}\d/-]+$/u.test(values[j]) && !parseDocumentDate(values[j])
        : key && ["number","date","bookingDate","dueDate"].includes(key) && parseFieldValue(key,values[j])!==null)) continue;
      keys.forEach((key,j)=>{
        if(key && key!=="reference") add(key,values[j],{line:end+j+1,labelLine:i+j+1,raw:lines[i+j]+" → "+lines[end+j]});
      });
    }
  }
  for(const field of Object.values(fields)) {
    const values=[...new Set(field.candidates.map(c=>c.value))];
    field.status=values.length===1?"SUPPORTED":values.length?"AMBIGUOUS":"MISSING";
    field.value=values.length===1?values[0]:null;
  }
  const amounts=checkAmounts(layout,sections,fields);
  const { subtotal, discount, vat, total } = fields;
  // This is explicitly a candidate calculation, not a declaration that subtotal means net-after-discount.
  const derived = pages.length <= 1 && [subtotal, discount, vat, total].every(f => typeof f.value === "number")
    ? { label: "Tilgáta: samtals án VSK − afsláttur + VSK", ...comparePrintedValue(total.value as number,
      (subtotal.value as number) - (discount.value as number) + (vat.value as number), 0.011) } : null;
  const documentKind=lines.some(line=>/^(kreditreikningur|credit note)$/i.test(line.trim()))?"CREDIT"
    : lines.some(line=>/^(leiðrétting|leiðréttingarreikningur|correction invoice)$/i.test(line.trim()))?"CORRECTION":"UNKNOWN";
  return { version: 5, reader: "LAYOUT_FIELDS_V5",documentKind, knowledge:useKnowledge ? knowledgeVersion : null, layout, amounts, textExtracted: Boolean(text?.trim() || rows.length), fields, derived,
    limitations: ["Hlutalestur staðfestir ekki seljanda, kaupanda, vörulínur eða bókunarhæfi.",
      "Reitir með mörgum ólíkum gildum eru óstaðfestir. Pörun reita er tillaga til yfirferðar.",
      amounts.priceCheck ? "Prósentuafsláttur og verð eru borin saman við prentuð gildi einnar línu." : "Prósentuafsláttur og samræmi einingarverðs við línusamtölur eru ekki sannprófuð í þessari leið."] };
}

export function hasUnknownReceiptAmount(input: { amount: number; aiAmount: number | null; status: string; documentCount: number; entryCount: number; readingDiagnostic: unknown }) {
  const diagnostic = input.readingDiagnostic as { state?: string; review?:{values?:{total?:string}} } | null;
  if(input.status==="REVIEWED" && diagnostic?.review && !diagnostic.review.values?.total)
    return input.amount===0 && input.aiAmount===null && !input.documentCount && !input.entryCount;
  return input.amount === 0 && input.aiAmount === null && input.status === "NEW" && input.documentCount === 0 && input.entryCount === 0
    && ["AI_OFF", "AI_ASK", "AI_BLOCKED", "FAILED"].includes(diagnostic?.state ?? "");
}
