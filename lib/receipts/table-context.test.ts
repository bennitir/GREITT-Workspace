import assert from "node:assert/strict";
import test from "node:test";
import { readTableSource } from "./table-reader";
import { deriveTableRow } from "./table-source";
import { tableContext, tableCanonicalMetadata, tableDateText, tablePeriodText, tableVehicleContext } from "./table-context";
import { applyDecisions, ruleScope, ruleKey, type AvailableDecision } from "./confirmed-rules";
import { buildVehicleEvidenceReview } from "../insyn/vehicle-evidence-review";
import type { TableRowEvidence } from "./table-workflow";

function fixture(description="Kílómetragjald",kind="Álagning"){
 const source=readTableSource("test.csv",Buffer.from(`Dagsetning;Gildisdagur;Framkvæmdaraðili;Þjónustuaðili;Gjaldliður;Gjaldgrunnur;Tímabil;Upphæð;Tegund;Tilvísun\n2026-09-28;2026-10-01;Innheimtuaðili;Viðskiptaaðili;${description};ABC12;202609;30531;${kind};Gjald:6,95 / akstur:4393`));
 const row=source.sheets[0].rows[1];const derived=deriveTableRow(source,row);
 const evidence:TableRowEvidence={version:"TABLE_ROW_V1",sourceHash:"hash",sheet:"CSV",row:2,mapping:source.mapping,raw:row,derived,kind:derived.kind};
 return {source,evidence,context:tableContext(source,evidence)};
}
test("previously confirmed tables expose raw party, period, subject and calculations without rewriting evidence",()=>{
 const f=fixture(),before=JSON.stringify(f.source);const context=tableContext(f.source,f.evidence);
 assert.equal(context.merchant,"Viðskiptaaðili");assert.equal(context.period,"202609");assert.equal(context.subject,"ABC12");assert.equal(context.effectiveDate,"2026-10-01");
 assert.match(context.summary,/Gjald:6,95 \/ akstur:4393/);assert.equal(context.amount,30531);assert.equal(context.vatBreakdown,null);
 assert.equal(tableDateText(context.date),"28.09.2026");assert.equal(tablePeriodText(context.period),"09/2026");assert.equal(JSON.stringify(f.source),before);
});
test("missing merchant does not become an unrelated fallback and formula party is unconfirmed",()=>{
 const f=fixture();f.source.sheets[0].rows[1].cells[3].value="";f.source.sheets[0].rows[1].cells[2].value="";
 assert.equal(tableContext(f.source,f.evidence).merchant,"");
 f.source.sheets[0].rows[1].cells[3]={address:"D2",type:"s",value:"Unsafe",formula:"A2"};assert.equal(tableContext(f.source,f.evidence).merchant,"");
});
test("same canonical confirmed rules supply table costs; payments/refunds/corrections never inherit cost lines",()=>{
 const {context}=fixture();const metadata=tableCanonicalMetadata(context,"ASSESSMENT"),lines=metadata.canonicalExtraction.purchaseLines;
 const scope=ruleScope(context.merchant,lines)!;
 const decision:AvailableDecision={id:8,role:"COST_ACCOUNT",key:`${scope}|${ruleKey(context.description)}`,value:{account:"4100"},updatedAt:"2026-12-01",evidenceId:3,sourceDocumentId:2,sourceReceiptId:1,userId:1};
 const apply=(kind:string)=>{const m=tableCanonicalMetadata(context,kind);return applyDecisions({merchant:context.merchant,lines:m.canonicalExtraction.purchaseLines,total:30531,metadata:m,summary:context.summary,accounts:[{number:"4100",type:"EXPENSE",entryRole:"EXPENSE"}],vatRegistered:true,decisions:[decision]});};
 assert.equal(apply("ASSESSMENT")?.entries[0].account,"4100");assert.equal(apply("ASSESSMENT")?.entries[0].debit,30531);
 for(const kind of ["PAYMENT","REFUND","CORRECTION","BALANCE","UNKNOWN"])assert.equal(apply(kind),null);
 assert.equal(apply("ASSESSMENT")?.vatStatus,"REQUIRES_REVIEW");
});
test("vehicle matching reuses existing codes, company isolation and dated VAT permissions",()=>{
 const {context}=fixture();const v={id:1,companyId:7,code:"ABC12",name:"Bíll",vatEligibilityStatus:"VAT_ELIGIBLE",vatEligibilityValidFrom:new Date("2026-01-01")};
 assert.equal(tableVehicleContext(context,7,[v],false).matches[0].id,1);
 assert.equal(tableVehicleContext(context,7,[v],false).allowInputVat,true);
 assert.equal(tableVehicleContext(context,8,[v],false).matches.length,0);
 assert.equal(tableVehicleContext(context,8,[v],false).allowInputVat,false);
 assert.equal(tableVehicleContext(context,7,[v],true).allowInputVat,false);
 assert.equal(tableVehicleContext(context,7,[{...v,vatEligibilityValidFrom:new Date("2027-01-01")}],false).allowInputVat,false);
 assert.equal(tableVehicleContext(context,7,[{...v,vatEligibilityStatus:"UNCONFIRMED"}],false).allowInputVat,false);
});
test("table source summaries remain visible to existing vehicle insurance, loan and mileage evidence without family records",()=>{
 for(const [description,expected] of [["Tryggingar","INSURANCE"],["Kílómetragjald","MILEAGE_FEE"],["Bifreiðagjald","VEHICLE_TAX"],["Ergo lán 104907","LENDER"]]){
  const {context}=fixture(description);const result=buildVehicleEvidenceReview("ABC12",[{id:1,receiptId:2,summary:context.summary}],[],[{id:4,name:"Lán",identifierValue:"104907"}]);
  assert.equal(result.documents.length,1);assert.ok(result.documents[0].kinds.includes(expected as never));
  if(expected==="LENDER")assert.equal(result.documents[0].loanLeads[0].id,4);
 }
});
test("canonical source amounts do not change when bookkeeper later chooses a rounded draft amount",()=>{
 const {context}=fixture();context.amount=12.49;
 assert.equal(tableCanonicalMetadata(context,"COST").canonicalExtraction.purchaseLines[0].lineTotal,12.49);
});
