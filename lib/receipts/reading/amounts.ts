import { comparePrintedValue, icelandicNumberPattern, parseIcelandicNumber, productTolerance } from "./core";
import type { Row, analyzeLayout } from "./layout";
import type { ReadingField } from "./field-evidence";

type Triple = { net:number; vat:number; gross:number };
type Section = Triple & { page:number; line:number; raw:string };
const money=(text:string)=>parseIcelandicNumber(text.trim().replace(/\s*(?:kr\.?|ISK)$/i,""));
const amount="("+icelandicNumberPattern+")";
const summary=new RegExp("^Söluupphæð:?\\s+"+amount+"\\s+(?:Virðisaukaskattur|VSK):?\\s+"+amount+"\\s+Samtals:?\\s+"+amount+"$","i");

export function sectionOf(row:Row):Section|null {
  const raw=row.cells.map(c=>c.str.trim()).join(" ");
  const match=raw.match(summary);
  if(!match) return null;
  const [net,vat,gross]=match.slice(1).map(parseIcelandicNumber);
  return net===null || vat===null || gross===null ? null : {net,vat,gross,page:row.page,line:row.line,raw};
}
function sum(items:Triple[]) {
  return items.reduce((a,b)=>({net:a.net+b.net,vat:a.vat+b.vat,gross:a.gross+b.gross}),{net:0,vat:0,gross:0});
}
const equal=(a:number,b:number)=>comparePrintedValue(a,b).matches;
const balanced=(a:Triple)=>equal(a.net+a.vat,a.gross);

export function checkAmounts(layout:ReturnType<typeof analyzeLayout>["layout"], sections:Section[],
 fields:Record<"printedNet"|"subtotal"|"discount"|"total"|"vat"|"number",ReadingField>) {
  const warnings:string[]=[];
  const total=fields.total.value, subtotal=fields.subtotal.value, discount=fields.discount.value;
  const vat=fields.vat.value;
  let net:number|null=null, discountPercent:number|null=null;
  let priceCheck:ReturnType<typeof comparePrintedValue>|null=null;
  const layers:Triple[][]=[];
  const tables=layout.tables;
  for(const table of tables) {
    const h=table.headers.map(s=>s.toLowerCase().trim());
    const indices=["upphæð án vsk","vsk","upphæð"].map(label=>h.indexOf(label));
    if(indices.every(i=>i>=0)) {
      const items:Triple[]=[];
      for(const row of table.rows) {
        const [net,vat,gross]=indices.map(i=>money(row[i]));
        if(net!==null && vat!==null && gross!==null) items.push({net,vat,gross});
      }
      if(items.length===table.rows.length) layers.push(items);
      else warnings.push("Ekki tókst að lesa allar fjárhæðir töflunnar.");
    }
    // A document subtotal can be compared to one item only for a single line.
    if(tables.length!==1 || table.rows.length!==1 || layout.pages.length!==1) continue;
    const cell=(label:string)=>table.rows[0][h.indexOf(label)]?.trim() ?? "";
    const priceRaw=cell("upphæð (án vsk)"), qtyRaw=cell("magn");
    const price=money(priceRaw), qty=parseIcelandicNumber(qtyRaw);
    const printedNet=money(cell("samtals (án vsk)"));
    const rate=cell("afsl.").match(/^([\d,]+)\s*%$/);
    if(!rate || price===null || qty===null || printedNet===null) continue;
    const pct=parseIcelandicNumber(rate[1]);
    if(pct===null || pct<0 || pct>100) continue;
    discountPercent=pct;
    if(typeof subtotal!=="number" || typeof discount!=="number") continue;
    const tolerance=productTolerance(priceRaw,qtyRaw,"0",String(subtotal))-0.5;
    priceCheck=comparePrintedValue(subtotal,price*qty,tolerance);
    if(priceCheck.difference!==0) warnings.push(priceCheck.matches
      ? "Möguleg námundun innan vikmarka. Frumgildi haldast."
      : "Magn × verð er utan vikmarka prentaðrar samtölu.");
    if(!comparePrintedValue(discount,subtotal*pct/100,0.5).matches || !equal(subtotal-discount,printedNet)) {
      warnings.push("Prósenta, afsláttur og nettó stemma ekki.");
    } else if(typeof total==="number" && typeof vat==="number" && equal(printedNet+vat,total)) {
      net=printedNet;
    } else warnings.push("Nettó og VSK fást ekki staðfest með heild.");
  }

  // Summary rows and tables describe the same money at different levels.
  // Sum within a layer only. A repeated whole page must reconcile independently.
  const pages=[...new Set(sections.map(s=>s.page))];
  const groups=pages.map(p=>{
    const group=sections.filter(s=>s.page===p);
    // Only collapse an exact repeated sequence when a separate table also
    // attests to one copy. Equal amounts on different lines remain distinct.
    const half=group.length/2;
    if(Number.isInteger(half) && layers.length && sum(group.slice(0,half)).gross===total &&
        group.slice(0,half).every((s,i)=>s.raw===group[i+half].raw)) return group.slice(0,half);
    return group;
  });
  if(groups.length) {
    if(groups.every(g=>sum(g).gross===total)) layers.push(...groups);
    else layers.push(sections);
  }
  if(layers.length) {
    const result=sum(layers[0]);
    const valid=typeof total==="number" && fields.number.status!=="AMBIGUOUS" &&
      fields.vat.status!=="AMBIGUOUS" && (vat===null || vat===result.vat) &&
      !warnings.length && layers.every(layer=>{
        const t=sum(layer);
        return layer.every(balanced) && equal(t.gross,total) && equal(t.net,result.net) && equal(t.vat,result.vat);
      });
    if(valid) {
      net=result.net;
      if(vat===null) {
        const source=sections[0] ?? tables[0];
        fields.vat.value=result.vat;
        fields.vat.status="SUPPORTED";
        fields.vat.label="VSK samtals (afleitt)";
        fields.vat.candidates.push({value:result.vat,page:source.page,line:source.line,
          raw:"Afleitt úr sundurliðun · "+layers[0].map(s=>s.vat.toLocaleString("is-IS")).join(" + ")});
      }
    } else {
      net=null;
      warnings.push("Sundurliðun og heild fást ekki staðfest saman. Yfirfara þarf fjárhæðir.");
    }
  }
  const printed=fields.printedNet.value;
  if(typeof printed==="number" && typeof fields.vat.value==="number" && typeof total==="number") {
    if(!equal(printed+fields.vat.value,total) || (net!==null && !equal(printed,net))) {
      warnings.push("Prentað nettó og VSK stemma ekki við samtölur.");
      net=null;
    } else if(!warnings.length && fields.number.status!=="AMBIGUOUS") net=printed;
  }
  return {net,vat:fields.vat.value,discountPercent,priceCheck,sections,warnings};
}
