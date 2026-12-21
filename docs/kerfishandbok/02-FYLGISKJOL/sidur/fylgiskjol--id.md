# /fylgiskjol/[id] — síðuskrá
**Staða: HLUTAHEIMILDIR.** Slóð er dregin úr skjalfestri source path, ekki lifandi staðfest route. Eldri routes may have been removed, renamed or retained for compatibility. Do not create missing pages based on this list.

- Documented file: `app/fylgiskjol/[id]/page.tsx`
- Module contract: [README](../README.md), [TAEKNILOGG](../TAEKNILOGG.md).
- Source docs record shared reader, original viewer, editable debit/credit booking lines, manual changes, review and explicit booking. Read booking and reader handbooks before edits. Missing date or uncertain business relationship must not hide ordinary booking editor.
## Source evidence
- [GLOGGT-AFHENDING-2026-12-07.md](../../../afhending/GLOGGT-AFHENDING-2026-12-07.md)
- [GLOGGT-BOKHALD-01-2026-12-15.md](../../../afhending/GLOGGT-BOKHALD-01-2026-12-15.md)
- [GLOGGT-BOKTH-01-02-2026-12-16.md](../../../afhending/GLOGGT-BOKTH-01-02-2026-12-16.md)
- [GLOGGT-LES-05-2026-12-16.md](../../../afhending/GLOGGT-LES-05-2026-12-16.md)
- [GLOGGT-LOKADAGUR-2026-12-18.md](../../../afhending/GLOGGT-LOKADAGUR-2026-12-18.md)
- [GLOGGT_ohad_heildaruttekt_2026-10-06.md](../../../arkitektur/eldri/GLOGGT_ohad_heildaruttekt_2026-10-06.md)
- [GLÖGGT-VINNULOG.md](../../../GLÖGGT-VINNULOG.md)
- [LESTU-FYLGISKJOL-FRUMSKJAL-INNAN-GLOGGT-20260923.txt](../../../fylgiskjol/eldri-rotarskrar/LESTU-FYLGISKJOL-FRUMSKJAL-INNAN-GLOGGT-20260923.txt)
- [LESTU-MIG-FRUMSKJAL-YFIRFERDARHAMUR-20260926.txt](../../../fylgiskjol/LESTU-MIG-FRUMSKJAL-YFIRFERDARHAMUR-20260926.txt)
## Required before exact rebuild
Current source and Git SHA; route and permissions; page components, data flow, exact UI tokens and screenshot, actions+schema, states and error handling, formulas and cross-module contracts. Follow [page template](../../SNIDMAT-SIDU.md).

## LES-07 — 19.12.2026 — Greiðsluseðill í venjulegum ritli
1. Slóð staðfest í kóða á main 242da89 með staðbundinni LES-07 breytingu. app/fylgiskjol/[id]/page.tsx:659–662, 2312–2313 notar canPrepare og aðgang fyrirtækis. Engin ný síða.
2. Þegar engar línur eru vistaðar og sundurliðun stenst birtir DetectedDocumentEntriesEditor greiðsluliði og eina mótlínu. Stöðutölur tilheyra Innsýn. Óstaðfest lánsnúmer heldur skjalinu í yfirferð.
3. PDF-texti → receiptActions → readFinancial → AiDetectedDocument.extractionMetadata.canonicalExtraction.financialEvidence → initialBookingRows og proposedDueDate. loanInfo varðveitir lánveitanda og höfuðstól. collector er innheimtuaðili.
4. Óskráður skjaldagur er auður. Veldu „Nota gjalddaga … sem dagsetningu skjals“ ef við á eða sláðu inn réttan dag. Veldu lykla og yfirfarðu debet og kredit áður en þú vistar. Greiðsla er óstaðfest og bókun er sérstök aðgerð.
5. Ósamhljóða heildir, óviss sundurliðun eða tvítekningarmerking hindra nýjar upphafslínur. Handvirkar línur hafa forgang. Við breytingu annars notanda þarf að endurhlaða skjalið áður en vistað er.
6. Endurbygging þessa hluta og afturhvarf samkvæmt [lesara](../../01-LESTRARVEL/TAEKNILOGG.md) og [bókun](../../03-BOKUNARKERFI/TAEKNILOGG.md). Engin breyting á stíl, vistun eða gagnalíkani. Staðfest í minni að endurgerð gefur fimm debetlínur og eina mótlínu. Útlit, raunskjal og vistun óstaðfest í vafra.

## LES-07.1 — 19.12.2026 — Val dags og auðkenning láns
- Í ritli með tóman dag má velja „Nota gjalddaga …“ eða „Nota útgáfudag …“ þegar samsvarandi dagur er ótvíræður. Athugaðu hvort útgáfudagur eigi við skuldabréfið áður en þú velur hann. Einnig má skrá dag handvirkt.
- Óvissa um lánveitanda eða lánsnúmer helst í túlkun lesara. Staðfest sundurliðun getur samt myndað óvistuð drög með auðum lyklum. Fyrirliggjandi færslur hafa forgang. Viðvaranir um greiðsluáætlun og fjárhæðir eru áfram virkar. Sjá LES-07.1 í tengdum tækniloggum hér að ofan. Staðbundin breyting á grunni 6c3cc68, raunprófun bíður.

## 21.12.2026 — Kílómetragjald
- LES-07.1 lánadrög staðfest af eiganda. Ný staðbundin breyting byggir á e4097a3. Í venjulegri túlkun lesara sjást ökutæki, gjaldtímabil, km, taxti, gjalddagi og eindagi þegar þessir reitir finnast. Berðu saman við heild án VSK. Bókari velur reikningslykla og meðferð í venjulegum ritli. Óvistuð drög eru ekki greiðslustaðfesting.
- Staðfest í minni fyrir einn bíl. Birting á raunsniði bíður. Kallakeðja og varnir í [lestrarloggi](../../01-LESTRARVEL/TAEKNILOGG.md) og [bókunarloggi](../../03-BOKUNARKERFI/TAEKNILOGG.md).

LES-08 felur innskattslykla við kílómetragjald. Bókari velur lykla og staðfestir í venjulegu ferli.
