# Bókunarkerfi — tæknilogg (19.12.2026)
Historical sources, verify exact current code before edits. Do not repeat test case to recreate previous solution.

| ID | Previous solution and scope | Source |
|---|---|---|
| Booking guard / document instance (27 Sep / 5 Oct) | Preserve original document instance and one canonical booking; review and booking distinct, don't confuse payment and receipt. | `fylgiskjol/LESTU-MIG-BOOKING-GUARD-RESULT-20260927.txt`, `LESTU-MIG-FESTA-DOCUMENT-INSTANCE-BOOKING-20261005.txt`, canonical evidence notes. |
| BÓKHALD-01 (15 Dec) | Review/booking separation and documented workflow. | `afhending/GLOGGT-BOKHALD-01-2026-12-15.md` |
| BÓKÞ-01/02 (16 Dec, 799a0d3 per Dec 18 report) | Historical finalized postings per company, each unresolved line separately; manual overrides and zero lines preserved; counter-account suggestion doesn't confirm payment or settlement. | `afhending/GLOGGT-BOKTH-01-02-2026-12-16.md`; `confirmed-rules.ts`, `historical-accounting-decisions.ts`, `ingestion.ts`, `product-knowledge.ts`. |
| LES-06.1 (18 Dec, 242da89) | Missing date must not hide ordinary draft editor; trim date before validation; show actionable error. Let user choose date and ledger accounts, due date only suggestion. Individual enterprise normal flow irrespective of business classification; separate loan principal, interest, fee, balance. | `afhending/GLOGGT-LOKADAGUR-2026-12-18.md`; `receiptActions.ts`, `app/fylgiskjol/[id]/page.tsx`, `DetectedDocumentEntriesEditor.tsx`, `booking-date.ts`, `booking-draft.ts`, `financial.ts`. |
| Current unresolved | Real original loan not verified in LES-06.1; last synthetic final booking blocked by an older unbooked doc, not a completed production transaction. | Same handoff and canonical log. |

Future entry format: [SNIDMAT-TAEKNILOGGS](../SNIDMAT-TAEKNILOGGS.md). Full reconstruction requires current source and schema; do not redesign from these summaries alone.

## LES-07 — 19.12.2026 — Breytanleg drög eftir sundurliðun
- EIGANDI vantaði dag og línur á greiðsluseðli. KÓÐI sýnir að initialBookingRows hafnaði bæði ósamræmi í summu og rangri áætlunarviðvörun. Sjá [túlkun](../01-LESTRARVEL/TAEKNILOGG.md) í lib/receipts/reading/financial.ts og stöður í lib/insight/financial-facts.ts.
- lib/receipts/reading/booking-draft.ts:55–75 tekur við canonicalExtraction.financialEvidence. Ný sérstök viðvörun um óstaðfest lánsnúmer leyfir sömu breytanlegu drög og óstaðfestur skjaldagur. Þetta er afmörkuð ákvörðun þar sem lánsnúmer kom ekki fram í lýsingu. REVIEW helst, financial-booking.ts attachFinancial sleppir sjálfvirkri tengingu. Vanti lánveitanda eða sé sundurliðun ótrygg verða engar upphafslínur.
- Aðeins jákvæðir greiðsluliðir á leyfðum lista verða debet með auðum lyklum og neikvæðum tímabundnum auðkennum. Summa verður að stemma innan 0,001 án endurnámundunar. Ein kreditmótlína. Bókari velur dag, lykla og meðferð. Engin ályktun um greiðslu eða rekstrartengsl.
- app/fylgiskjol/[id]/page.tsx:659–662 og 2312–2313 → components/DetectedDocumentEntriesEditor.tsx:560–568. booking-date.ts proposedDueDate notar aðeins ótvíræðan gjalddaga. Fyrirliggjandi línur hafa forgang. app/actions/receiptActions.ts:9226–9234 endurmetur revision, línur og dag við vistun. Óbreyttar fyrirtækja-, heimilda-, tvítekningar- og bókunarvarnir.
- Grunnur main `242da89dbc0745aa8b75dd354eb660bd92cdd41c` (LES-06.1), LES-06 `3915a79`. Staðbundinn munur án nýs SHA. Samanburður við 1.9 á ekki við um þessa desemberleið.
- Staðfesting með `node --import tsx --test --test-name-pattern=LES-07 lib/receipts/reading/les06.test.ts`. Nýtt hreinsað tilvik féll fyrst með tóm drög, stóðst eftir breytingu, einnig án lánsnúmers og með höfnun ósamhljóða heilda. Endurgerð úr lýsingu eiganda í minni fór gegnum JSON og gaf sex línur í jafnvægi. Engin AI-köll.
- Sjá [síðulýsingu](../02-FYLGISKJOL/sidur/fylgiskjol--id.md), [stöðu](../../04-VERKEFNASTADA.md) og [vinnulóg](../../GLÖGGT-VINNULOG.md). Afturhvarf með fyrri fjórum TS-skrám úr grunni, engin gagnabreyting. Eldri lestur uppfærist ekki sjálfkrafa.
- Gátlisti fyrir og meðan OK, farið yfir leiðbeiningar, Git, kóða, aðgang og gagnaleið. Eftir OK fyrir afmarkaða staðfestingu. Frum-PDF, vafri, gagnavistun og raunumhverfi ÓSTAÐFEST. Eldri prófum sleppt að beiðni eiganda. Næst er heimilaður endurlestur með AI OFF.
