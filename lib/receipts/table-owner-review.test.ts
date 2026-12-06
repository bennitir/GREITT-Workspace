import assert from "node:assert/strict";
import test from "node:test";
import {readTableSource} from "./table-reader";
import {deriveTableRow,tableAmountText} from "./table-source";
import {tableContext,tableBookingText,tableDateInput,tableVehicleContext,tableRuleEntryText} from "./table-context";
import {assertTableBookingEntries} from "./table-workflow";
function row(kind="Innlegg í banka",action="Álagning (Innsetning)",amount=3282,operator="Útborgun",description="Greiðsla",charge="Þjónustugjald"){
 const source=readTableSource("test.csv",Buffer.from(`Dagsetning;Framkvæmdaraðili;Þjónustuaðili;Gjaldflokkur;Lýsing;Gjaldgrunnur;Tímabil;Upphæð;Hreyfingaflokkur;Tegund;Aðgerðarflokkur;Tilvísun\n2026-11-04;${operator};Birgir;${charge};${description};ABC12;202609;${amount};Greiðslur;${kind};${action};Útborgun í banka`));
 const raw=source.sheets[0].rows[1],derived=deriveTableRow(source,raw);
 const evidence={version:"TABLE_ROW_V1" as const,sourceHash:"test",sheet:"CSV",row:2,mapping:source.mapping,raw,derived,kind:derived.kind};
 return {source,evidence,context:tableContext(source,evidence)};
}
test("bank deposit plus payout evidence overrides generic assessment; amount sign never decides direction",()=>{
 for(const amount of [3282,13922,-3282]){const f=row(undefined,undefined,amount);assert.equal(f.context.kind,"REFUND");assert.equal(f.context.cashDirection,"IN");assert.equal(f.context.amount,amount);}
});
test("correction of a refund is not another cash refund; ambiguous bank direction requires review",()=>{
 assert.equal(row("Endurgreiðsla","Leiðrétting endurgreiðslu").context.kind,"CORRECTION");
 const f=row("Innlegg í banka og úttekt úr banka");assert.equal(f.context.kind,"UNKNOWN");assert.equal(f.context.cashDirection,"NONE");
});
test("formulas cannot supply payout classification and source cells remain unchanged",()=>{
 const f=row();const before=JSON.stringify(f.source);tableContext(f.source,f.evidence);assert.equal(JSON.stringify(f.source),before);
 for(const i of [1,9,11])f.source.sheets[0].rows[1].cells[i].formula="A1";
 const c=tableContext(f.source,f.evidence);assert.notEqual(c.kind,"REFUND");assert.equal(c.cashDirection,"NONE");
});
test("operator alone supplies payout evidence and missing merchant fallback from source",()=>{
 const f=row();f.source.sheets[0].rows[1].cells[11].value="";
 assert.equal(tableContext(f.source,f.evidence).kind,"REFUND");
 f.source.sheets[0].rows[1].cells[1].value="Innheimtuaðili";f.source.sheets[0].rows[1].cells[2].value="";
 assert.equal(tableContext(f.source,f.evidence).merchant,"Innheimtuaðili");
});
test("descriptive text uses general charge, subject and period; accounting source identity stays separate",()=>{
 const f=row();assert.equal(tableBookingText(f.context),"Endurgreiðsla – Þjónustugjald – ABC12 – september 2026");
 assert.equal(f.context.description,"Greiðsla");
 const insurance=row("Greiðsla","Greiðsla",1500,"Birgir","Greiðsla","Ökutækjatrygging");
 assert.equal(tableBookingText(insurance.context),"Greiðsla – Ökutækjatrygging – ABC12 – september 2026");
});
test("Icelandic input validates leap years and does not change monetary amounts",()=>{
 assert.equal(tableDateInput("29.02.2024"),"2024-02-29");assert.equal(tableDateInput("04.11.2026"),"2026-11-04");
 for(const invalid of ["29.02.2026","31.04.2026","11/04/2026","2026-11-04"])assert.throws(()=>tableDateInput(invalid));
 assert.equal(tableAmountText(13922.49),"13.922,49");
});
test("enriched text preserves the existing VAT and deduction explanations",()=>{
 const text="Þjónusta – ABC12 – september 2026";
 assert.equal(tableRuleEntryText(text,"Þjónusta","Þjónusta"),text);
 for(const label of ["Innskattur · innskattsfrádráttur 75%","Ófrádráttarbær VSK 25%"])
   assert.equal(tableRuleEntryText(text,"Þjónusta",label),`${text} · ${label}`);
});
test("absent source VAT hides a warning without granting vehicle VAT rights",()=>{
 const f=row(undefined,undefined,3282,undefined,undefined,"Kílómetragjald");assert.equal(f.context.sourceVatAmount,null);
 assert.equal(tableVehicleContext(f.context,7,[],true).allowInputVat,false);
});
test("refund draft still rejects cost posting; source correction remains independent",()=>{
 const f=row();const meta={tableRow:{...f.evidence,draft:{amount:3282,date:"2026-11-04",description:"Refund",reason:"",cashDirection:"IN",userId:1,at:"2026-12-06"}}};
 assert.throws(()=>assertTableBookingEntries(meta,[{account:"4000",debit:3282,credit:0},{account:"1000",debit:0,credit:3282}],[{number:"4000",entryRole:"EXPENSE"},{number:"1000",entryRole:"GENERAL"}]));
});
