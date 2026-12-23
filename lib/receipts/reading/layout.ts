import type { PdfCell } from "../../core/pdf-text";
import { hasValidKennitalaChecksum, normalizeKennitala } from "../../core/kennitala";

export type Row = { page: number; line: number; cells: PdfCell[] };
type Table = { page: number; line: number; headers: string[]; rows: string[][] };
type Block = { page: number; start: number; end: number; lines: string[] };
type Party = { page: number; line: number; name: string; reason: string; registration?: string; vatId?: string };
function identifiers(text:string) {
  const registration=text.match(/(?:Kt\.?|Kennitala)\s*:?\s*(\d{6}[- ]?\d{4})(?!\d)/i)?.[1];
  const vatId=text.match(/VSK\s*(?:nr\.?|númer)?\s*:\s*(\d{3,7})(?!\d)/i)?.[1];
  return {...(registration && {registration}),...(vatId && {vatId})};
}

const issuerLabel=/^(?:útgefandi|kröfuhafi|seljandi)[: ]+/i;
const otherParty=/(?:^|[\s:])(?:kaupandi|greiðandi|gjaldandi|móttakandi|viðskiptavinur|innheimtuaðili|þjónustuaðili|lánveitandi|lánþegi|skuldari|eigandi)(?=$|[\s:])/i;
const registrationLabel=/^(?:kt\.?|kennitala)[: ]+/i;
const registrationValue=/^\d{6}[- ]?\d{4}$/;
const issuerIdLabel=/^(?:(?:kennitala|kt\.?)\s+(?:útgefanda|kröfuhafa|seljanda)|(?:útgefandi|kröfuhafi|seljandi)\s+(?:kennitala|kt\.?))(?=$|[\s:])[\s:]*(.*)$/i;

// Historical single-document text retains order but not coordinates. Start at
// the independently identified party, never at the first number on the page.
function issuerBlockIds(rows:string[],merchant:string){
  const values:string[]=[];
  const name=merchant.normalize("NFC").trim().replace(/\s+/g," ").toLowerCase();
  if(!name||otherParty.test(name))return values;
  for(const [i,row] of rows.entries()){
    const labelled=issuerLabel.test(row);
    if(row.replace(issuerLabel,"").toLowerCase()!==name)continue;
    const afterCancellation=/^samtals (?:niðurfellt|til greiðslu án vsk\.?)\s*:?\s*[-−]?[\d.,]+(?: kr\.?)?$/i.test(
      rows.slice(Math.max(0,i-3),i).filter(Boolean).slice(-2).join(" ").replace(/^.*?(?=samtals (?:niðurfellt|til greiðslu án vsk))/i,""));
    if(!labelled&&((i>10&&!afterCancellation)||otherParty.test(rows[i-1]??"")))continue;
    let address=false,postcode=false,contact=false;
    for(let j=i+1;j<=i+6&&j<rows.length;j++){
      const line=rows[j];
      if(!line||otherParty.test(line)||issuerIdLabel.test(line))break;
      if(registrationLabel.test(line)){
        if(!labelled&&!(address&&postcode&&contact))break;
        const raw=line.replace(registrationLabel,"");
        const id=identifiers(line).registration;
        if(!id||raw!==id)return null;
        values.push(id);
        if(registrationLabel.test(rows[j+1]??""))return null;
        break;
      }
      // Never cross a free-text line, a second party or an invoice/table field.
      if(/^\d{3} \p{L}/u.test(line)&&!postcode)postcode=true;
      else if(/^(?:(?:sími|símanúmer|tel\.?)[: ]+)?(?:\+354 )?\d{3}[- ]?\d{4}$/i.test(line)||
        /^(?:(?:vefur|vefsíða|netfang)[: ]+)?\S*(?:www\.|https?:\/\/|@|\.[a-z]{2,})\S*$/i.test(line))contact=true;
      else if(!address&&!postcode&&!contact&&/^[\p{L} .-]+ \d+[a-z]?(?:[-–]\d+)?$/iu.test(line))address=true;
      else break;
    }
  }
  return values;
}

export function issuerRegistration(stored:string|null,text:string|null,confirmedIds:string[]=[],merchant?:string|null){
  const rows=(text??"").normalize("NFC").split(/\r\n?|\n/).map(r=>r.trim().replace(/\s+/g," "));
  const values=stored?.trim()?[stored.trim()]:[];
  values.push(...confirmedIds);
  const blockIds=merchant?issuerBlockIds(rows,merchant):[];
  if(!blockIds)return null;
  values.push(...blockIds);
  for(const [i,row] of rows.entries()){
    const match=row.match(issuerIdLabel);
    if(match)values.push(match[1]||rows[i+1]||"");
  }
  const ids=new Set<string>();
  for(const value of values){
    if(!registrationValue.test(value)||!hasValidKennitalaChecksum(value))return null;
    const id=normalizeKennitala(value);
    if(/^0+$/.test(id))return null;
    ids.add(id);
  }
  return ids.size===1?[...ids][0]:null;
}
const heading = /^(?:Lýsing|Vara|Magn|Upphæð|Verð|VSK|Afsl\.|Samtals|Heild|Fjárhæð|\(án VSK\))/i;

// Only assign cells if their horizontal spans overlap a single best column.
function column(cell: PdfCell, headers: PdfCell[]) {
  const scores = headers.map(h => Math.min(h.x+h.width,cell.x+cell.width)-Math.max(h.x,cell.x));
  const best = Math.max(...scores);
  return best > 0 && scores.indexOf(best) === scores.lastIndexOf(best) ? scores.indexOf(best) : -1;
}

export function alignedValue(header: PdfCell, next: Row | undefined) {
  if (!next || header.y-next.cells[0].y > 2.4*Math.max(header.height,8)) return;
  const matches = next.cells.filter(c => column(c,[header]) === 0);
  if (matches.length === 1) return matches[0];
}

export function analyzeLayout(pages: PdfCell[][]) {
  const blocks: Block[] = [], tables: Table[] = [], rows: Row[] = [];
  const parties: Party[] = [];
  const tableLines = new Set<Row>();
  pages.forEach((page,index) => {
    const local: Row[] = [];
    for (const cell of [...page].sort((a,b)=>b.y-a.y || a.x-b.x)) {
      const last = local.at(-1);
      if (last && last.cells[0].y-cell.y <= Math.max(2,cell.height*0.4)) last.cells.push(cell);
      else local.push({page:index+1,line:local.length+1,cells:[cell]});
    }
    for (const row of local) row.cells.sort((a,b)=>a.x-b.x);
    for (const [i,row] of local.entries()) {
      rows.push(row);
      const prev=local[i-1]?.cells[0], first=row.cells[0];
      if (!prev || prev.y-first.y > 2*Math.max(first.height,prev.height,8)) {
        blocks.push({page:row.page,start:row.line,end:row.line,lines:[]});
      } else blocks[blocks.length-1].end=row.line;
      blocks[blocks.length-1].lines.push(row.cells.map(c=>c.str).join("  "));
      const headers=row.cells;
      if (headers.length<2 || headers.length>32 || !headers.every(c=>heading.test(c.str.trim()))) continue;
      const labels=headers.map(c=>c.str.trim());
      if (prev && prev.y-first.y < 20) {
        for (const above of local[i-1].cells) {
          const j=column(above,headers);
          if (j>=0 && labels[j].startsWith("(") && heading.test(above.str)) labels[j]=above.str+" "+labels[j];
        }
      }
      const table: Table={page:row.page,line:row.line,headers:labels,rows:[]};
      const prefixes: string[] = [];
      for (let n=i+1;n<local.length;n++) {
        const data=local[n].cells;
        if (local[n-1].cells[0].y-data[0].y > Math.max(28,3*first.height) || /^(Samtals|Til greiðslu)/i.test(data[0].str)) break;
        const previous=table.rows.at(-1);
        if (previous && data.length===1 && /^(Lýsing|Vara)$/i.test(labels[0]) &&
            Math.abs(data[0].x-first.x)<8 && local[n-1].cells[0].y-data[0].y<=1.6*Math.max(8,data[0].height) &&
            !/^(VSK|Afsláttur|Eindagi|Reiknings|Seljandi|Kaupandi|Nettó|Heild)/i.test(data[0].str)) {
          previous[0]+=" "+data[0].str.trim();
          tableLines.add(local[n]);
          continue;
        }
        const values=headers.map(()=> "");
        for (const c of data) {
          const j=column(c,headers);
          if(j>=0) values[j]=[values[j],c.str].filter(Boolean).join(" ");
        }
        if (values.filter(Boolean).length<2 || !values.some(v=>/\d/.test(v))) break;
        prefixes.push(data.filter(c=>c.x+c.width<=first.x).map(c=>c.str).join(" "));
        table.rows.push(values);
        tableLines.add(local[n]);
      }
      if(table.rows.length) {
        if(prefixes.some(Boolean)) {
          labels.unshift("Texti án hauss");
          table.rows.forEach((values,n)=>values.unshift(prefixes[n]));
        }
        tables.push(table);
        tableLines.add(row);
      }
    }
    // Keep contextual hints separate from explicitly labelled identities.
    for (const [i,row] of local.entries()) {
      const first=row.cells[0];
      const name=first.str.trim();
      const raw=row.cells.map(c=>c.str).join(" ");
      const add=(name:string,reason:string,text=raw)=>parties.push({page:row.page,line:row.line,name,reason,...identifiers(text)});
      if (tableLines.has(row)) {
        const match=name.match(/^(.+?),\s*Kennitala\s*:/i);
        if(match) add(match[1],"Aðili í töflu með kennitölumerkingu");
        continue;
      }
      const ids=identifiers(raw);
      if(ids.registration && ids.vatId) {
        const company=name.match(/^(.+?\s(?:ehf|hf|sf|slf)\.?)(?:\s|$)/i);
        if(company) add(company[1],"Mögulegur útgefandi · kt. og VSK í fyrirtækjahaus eða fæti");
        else if(/Reikningur:/i.test(raw) && !/\d/.test(name)) add(name,"Þjónustuaðili · kt. og VSK í hluta reiknings");
        continue;
      }
      if (i>10 || !/^\p{L}[\p{L}\d .&-]+$/u.test(name)) continue;
      const nearby=local.slice(i+1,i+5).filter(r=>first.y-r.cells[0].y<=70);
      const sameColumn=nearby.flatMap(r=>r.cells.filter(c=>
        Math.abs(c.x-first.x)<10 || Math.abs(c.x+c.width-first.x-first.width)<12));
      if (!sameColumn.some(c=>/^(Kt\.?|Kennitala)[:\s]/i.test(c.str))) continue;
      if (/\b(?:ehf|hf|sf|slf)\.?$/i.test(name) && sameColumn.some(c=>/^VSK\s*(?:nr|númer|:)/i.test(c.str))) {
        add(name,"Mögulegur seljandi · fyrirtækisheiti, kt. og VSK-númer í haus",sameColumn.map(c=>c.str).join(" "));
      } else if (row.cells.slice(1).some(c=>/^Reikningsnúmer|^Viðskiptanúmer/i.test(c.str))) {
        add(name,"Mögulegur kaupandi · nafn og kt. við hlið reikningshauss",sameColumn.map(c=>c.str).join(" "));
      }
    }
  });
  return { layout:{pages,blocks,tables,parties}, rows, tableLines };
}
