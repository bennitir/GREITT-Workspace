# LES — sameiginleg lestrarvél

## LES-08.1 — Endurbygging kílómetragjalds fyrir eitt ökutæki

1. Fylgja financial.ts → readFinancial í lib/receipts/reading. Skattaleiðin nýtir classifyHistoryEvidence í lib/personal-finance/person-history-review.ts. Snið þarf að virka óháð fyrirtæki og bílnúmeri.
2. Nota sameiginlega talna- og dagsetningarlesara. Taflan geymir fastanúmer, tegund, mánuð, taxta, akstur og prentaða línufjárhæð í einni röð. Dagsetningar geta staðið á næstu línu. Geyma uppruna í financialEvidence.fields og printed.
3. Prentuð heild án VSK ræður. Endurtekin fjárhæð á gjalddaga er samanburðargildi. Nákvæm samsvörun línu og heildar og ótvíræð auðkenning eru sömu varnir og í eldri sundurliðun. Akstur × taxti er eingöngu reiknipróf. Misræmi eða ófullnægjandi tafla krefst REVIEW.
4. initialBookingRows í booking-draft.ts skilar tveimur línum án lykla. Enginn innskattur. financialFacts í lib/insight/financial-facts.ts tekur við financialEvidence. Geyma mileage.plate, model, period, distanceKm, ratePerKm og amount ásamt dueDate og finalDueDate á financialEvidence. Heildin er talin einu sinni. Fyrir síðari afstemmingu samsvara mileage.plate og printed.mileage.amount eldri {plate, amountKr} fyrir staðfesta línu. Varðveita uppruna úr PDF og auðkenni skjals innan sama fyrirtækis. Ekki álykta um greiðslu.
5. Viðmið er LES-08.1 table í lib/receipts/reading/les06.test.ts. Fjölbílaafstemming er sérverkefni.

### Varðveisla fjölskyldu- og ökutækjaafstemmingar 29.11.2026

Staðbundin Git-tilvísun `refs/archive/gloggt/fjolskylda-okutaeki-20261129` í C:\GLÖGGT vísar á b619dcec21afd11b889ae665eba095188eaffee7. Fyrsta foreldri er grunnur ee5dd0edb0ea38bb564ac1521599f991fe07508f, annað er index a711000a6b40512d2c833f126d71a65377e078c9 og þriðja er safn áður óraktra skráa a89e1d83aab1a57c0bf3963321c848401c6995e0. Tilvísunin ver Git-hlutina óháð stöðu stash-listans. Hún fylgir ekki venjulegu klóni af GitHub. Varðveita staðbundið Git-safn í heimilaðri afritun.

Slóðir í þriðja foreldri
- lib/personal-finance/vehicle-mileage-summary-lines.ts, vehicle-accounting-line-evidence.ts og vehicle-year-cost-overview.ts í sömu möppu. readVerifiedMileageSplit tekur vistaða samantekt með 2–12 ólíkum bílnúmerum og krefst nákvæmrar summu. singleVerifiedMileageSplit krefst einnar ótvíræðrar heimildar.
- app/banki/okutaeki/kostnadur/page.tsx, app/banki/einstaklingar/[id]/saga/bilar/page.tsx og app/banki/einstaklingar/[id]/saga/linur/page.tsx. Fyrri bókunarlínur hafa forgang.
- lib/vehicle/family-cost-allocation.ts, lib/vehicle/vehicle-family-cost-review.ts, lib/personal-finance/preview-family-transfer.ts, app/preview/afstemming/family-actions.ts og app/fyrirtaeki/[id]/okutaeki/[vehicleId]/family-cost-actions.ts.
- docs/GLOGGT-AFHENDING-2026-11-17-HEILD.md skráir 27/27 próf kílómetragjaldspakka og sýnilega þriggja bíla sundurliðun. Sjá scripts/vehicle-mileage-summary-lines.test.mjs, scripts/vehicle-mileage-summary-structure.test.cjs og scripts/vehicle-year-cost-overview.test.mjs. Söguleg niðurstaða, engin endurkeyrsla í LES-08.1.

Örugg skoðun í PowerShell

```powershell
$r = 'refs/archive/gloggt/fjolskylda-okutaeki-20261129'
git rev-parse $r "$r^1" "$r^2" "$r^3"
git diff --name-status "$r^1" $r
git ls-tree -r --name-only "$r^3"
git show "$r^3:lib/personal-finance/vehicle-mileage-summary-lines.ts"
```

Við síðar samþykkta endurheimt bera SHA saman við ofangreind gildi. Vinna í sérstöku tómu vinnueintaki á grunninum með git worktree add --detach og velja einungis yfirfarnar slóðir með git restore --source="$r^3" --worktree -- fyrir áður óraktar skrár eða --source="$r" fyrir raktar. Athuga persónuvernd, heimildir og háð áður en valdir hlutar eru tengdir. Ekki beita öllu safninu á main eða senda varðveislutilvísun á GitHub.

## LES-08.2 — Regluleg gjöld, breytingar og fleiri ökutæki (21.12.2026)

Þessi kafli uppfærir afmörkun LES-08.1 hér að ofan. Sama skattaleið gildir áfram. Fjölskylduafstemmingin sjálf er enn varðveitt utan main.

1. Í lib/receipts/reading/financial.ts les readFinancial prentaða línufjárhæð með sameiginlegum íslenskum talnalesara. mileageLine tekur skýringarliði frá hægri eftir einingum. Mánuður er valfrjáls. Röð taxta, aksturs, breytingar og tímabils er frjáls. Halda tölum í heiti tegundar. Ekki búa til tímabil úr dagsetningu skjals.
2. financialEvidence.mileage.lines geymir plate, model, period, chargeType (REGULAR eða CHANGE), distanceKm, ratePerKm, amountKr og frumheimild. Fyrir eina línu haldast eldri reitir. Nota prentaða fjárhæð, bera saman við reiknipróf og stemma prentaðar línur nákvæmlega við heild. Endurnýta snið og sannprófun úr a89e1d83, sjá varðveislukaflann. Fyrir 1–12 ólík bílnúmer er ein debetlína á ökutæki og ein mótlína. Óljósar, endurteknar og óstemmdar línur fara í yfirferð. Neikvæðar leiðréttingar krefjast yfirferðar.
3. lib/insight/financial-facts.ts merkir mælingar með bílnúmeri, fjárhæð og tegund. MILEAGE_DELTA_KM er breyting, aldrei heildarakstur. MILEAGE_DISTANCE_KM á við reglulegt gjald. Gjalddagi og eindagi eru sameiginlegir. Ekki leggja fjárhæðir í lýsigögnum við DOCUMENT_TOTAL.
4. Í lib/receipts/reading/financial-booking.ts notar attachFinancial tengingu við útgefanda og verifiedBooking úr lib/receipts/historical-accounting-decisions.ts. financial-entries.ts nýtir samhljóða staðfestar lokabókanir sama fyrirtækis og ökutækis með stemmandi kílómetragjaldi án VSK. Gömul gögn með mileage.plate virka án lines. Einungis virkir kostnaðar- og skuldalyklar, enginn innskattur eða ályktun um greiðslu. Ef ekki fæst ein studd heildartillaga heldur booking-draft.ts lyklum opnum fyrir bókara. Fyrri fylgiskjalsnúmer birtast í samantekt þegar heimildir nýtast. Ekki nota eingöngu heiti útgefanda eða almennan bókunartexta.
5. Afmarkað viðmið í lib/receipts/reading/les06.test.ts er LES-08.2 mileage changes. Prófið notar tilbúna færslusögu, skráða staðfestingu og eftirlíkingu af gagnagrunnsfærslu í minni. Raunprófun þarf að staðfesta fyrri heimild og birtingu í ritli.

### 21.12.2026 — LES-08.3 · Lokabókanir fjárhagsskjala

LES-08.2 las breytingargjald rétt samkvæmt eiganda. Eldri sambærileg lokabókun hafði staðfesta yfirferð og bókunarsögu. Leit stöðvaðist án útgefandatengingar. Almenna tillöguaðgerðin útilokaði fjárhagsskjöl og ritill sleppti leit við óvistuð fjárhæðardrög. Reglusafnið sýndi eingöngu vörulínureglur. Mismunandi heiti gjaldanna voru ekki orsökin.

Í `app/actions/receiptActions.ts` fara lestur og tillöguaðgerð í `lib/receipts/reading/financial-booking.ts` (attachFinancial og storedFinancialProposal → financialProposal). `lib/receipts/historical-accounting-decisions.ts` sér um financialIssuerId, sourceSelect og verifiedBooking úr BÓKÞ. Nota kennitölu með réttri vartölu úr útgefandareit, skýrt merktri línu útgefanda, seljanda eða kröfuhafa í stakri lestrareiningu eða staðfestri mótaðilatengingu. Nafn, bílnúmer og kennitala kaupanda nægja ekki. Ósamræmi útilokar auðkenningu. Engin krafa um nýja tengingu eða sérreglu.

`lib/receipts/reading/financial-entries.ts` ber saman hlutverk innan sama fyrirtækis. Nýjar kröfur, álagning, launatengd gjöld og VSK-uppgjör þurfa staðfesta sundurliðun, samhljóða virka lykla og jafnvægi. Við kílómetragjald þarf sama bílnúmer fyrir hvern lið, án innskatts. Eldra mileage.plate og nýrra mileage.lines gilda fyrir reglulegt gjald og breytingu. Engin sjálfvirk greiðsla eða bókun. Lán, kredit og fylgigögn halda sérvörnum.

`app/fylgiskjol/[id]/page.tsx` og `components/DetectedDocumentEntriesEditor.tsx` heimila tillöguleit með óbreyttum fjárhæðardrögum kílómetragjalds. Handvirk vinna, endurskoðunarnúmer, yfirferð og tvítekningar halda vörnum. `components/AccountingRuleDetails.tsx` aðgreinir vörulínureglur og lokabókanir. extractionMetadata.financialHistory geymir niðurstöðu, fylgiskjal, skjal, bókunarnúmer og auðkenni staðfestingar. Engin afturvirk uppfærsla eldri gagna.

Afmörkuð staðfesting með gervigögnum og hermdum færslum í `lib/receipts/reading/les06.test.ts` stóðst. Keyrsla með `node --import tsx --test --test-name-pattern='LES-08.3' lib/receipts/reading/les06.test.ts`. Staðfestir báða lykla úr eldri reglulegri bókun á breytingargjald, án útgefandatengingar. Önnur kennitala, annað fyrirtæki, annað bílnúmer, ósamhljóða lyklar og röng staðfesting gefa enga heildartillögu. TypeScript á átta breyttum skrám og git diff --check á kóða staðist. Engin vafra- eða gagnagrunnsprófun. Óstaðfest hvort bæði raunskjöl hafi fullnægjandi auðkenni útgefanda.

### 22.12.2026 — LES-08.4 · Kennitala útgefanda úr aðilakafla

Eigandapróf LES-08.3 í Production staðfesti réttar fjárhæðir en auða lykla. Skrifvarin athugun á tveimur heimiluðum skjölum staðfesti sama auðkenni í frumtexta og tóma merchantKennitala á báðum stigum. Fjárhagslesarinn skilaði null og LES-08.3 leitaði aðeins að kennitölu með beinni hlutverksmerkingu. ISSUER_UNVERIFIED stöðvaði tillögu áður en leitað var í bókunarsögu.

Í `lib/receipts/reading/layout.ts` nýtir issuerRegistration fyrri identifiers-greiningu, línuröð og vartölu úr `lib/core/kennitala.ts`. Byrja við þekkt nafn útgefanda. Fyrir ómerkt nafn í haus þarf götuheiti og númer, póststað og samskiptaupplýsingar fyrir almenna kennitölulínu í sama afmarkaða kafla. Beint merktur seljandi, útgefandi eða kröfuhafi getur haft kennitölu í næstu línu. Hætta við nýtt hlutverk, rof eða óþekkta línu. Ekki velja fyrstu kennitölu skjals. Ósamhljóða auðkenni eru ekki sameinuð.

`lib/receipts/reading/financial.ts` og `lib/receipts/reading/detailed-reader.ts` skila stöðluðu gildi í merchantKennitala. Fyrirliggjandi vistun í `app/actions/receiptActions.ts` notar gildið í Receipt og AiDetectedDocument. Lánveitandi fær ekki sjálfkrafa auðkenni innheimtuaðila. Fyrri skjöl eru óbreytt.

`lib/receipts/historical-accounting-decisions.ts` vísar financialIssuerId í sömu greiningu. Í `lib/receipts/reading/financial-booking.ts` nota attachFinancial, storedFinancialProposal og financialProposal nafn viðkomandi skjals, auðkenni og varðveittan texta. Við sögulegan samanburð er texti aðeins notaður fyrir eitt skjal á fylgiskjali. Fyrirtækjamörk, staðfest yfirferð, BOOK_RECEIPT, fjárhagslegt hlutverk, bílnúmer, samhljóða virkir lyklar og jafnvægi gilda áfram í BÓKÞ og `lib/receipts/reading/financial-entries.ts`. Engin endurritun eða endurlestur eldri lokabókunar. financialHistory.sources birtist í `components/AccountingRuleDetails.tsx` gegnum `app/fylgiskjol/[id]/page.tsx`. Bókari ræður.

Nýtt afmarkað próf í `lib/receipts/reading/les06.test.ts` stóðst (node --import tsx --test --test-name-pattern=LES-08.4 lib/receipts/reading/les06.test.ts). Aðskilin hermun í minni með staðfestu sniði, fyrri lyklum og fjárhæðum gaf APPLIED, báðar hliðar og tilvísun í eldri bókun. Gerðaskoðun á sex breyttum skrám og receiptActions.ts stóðst. Engin endurkeyrsla fyrri prófasafna. Raunpróf eftir virkjun þarf nýjan lestur breytingarskjalsins sem er í REVIEW. Staðfesta uppruna og báðar hliðar í ritli án sjálfvirkrar bókunar.

## LES-09 · Kreditreikningar opinberra ökutækjagjalda · 22.12.2026
- Venjuleg móttaka í app/actions/receiptActions.ts → recognizesFinancial og readFinancial í lib/receipts/reading/financial.ts. Sameiginlega sniðið þekkist á kreditreikningi, bifreiðagjaldi eða skilagjaldi og „Samtals niðurfellt“. Aðgreina reikningsnúmer og upphaflega kröfu. Vinna með útgefandahlutverk og issuerRegistration í lib/receipts/reading/layout.ts án þess að álykta út frá kennitölu greiðanda.
- Varðveita printed.total, parts og vehicleCredit.lines með upprunalegu formerki og hráum línum. Skjalafjárhæð er neikvæð, leiðrétting gjalds í kredit og lækkun skuldar í debet. Engin ályktun um endurgreiðslu. lib/insight/financial-facts.ts skilar leiðréttingum og lesnum ökutækja- og tímabilsgögnum.
- lib/receipts/reading/financial-booking.ts → financialProposal leitar í sama fyrirtæki með staðfestu útgefandaauðkenni, frumkröfu eða tilvísun, lokabókun og BOOK_RECEIPT. lib/receipts/reading/financial-entries.ts krefst viðeigandi gjaldahlutverka og skuldar. financialHistory geymir heimildina fyrir components/AccountingRuleDetails.tsx. Engin breyting á eldri bókun.
- lib/receipts/reading/booking-draft.ts → initialBookingRows gefur ritli auða lykla við staðfesta sundurliðun án öruggrar sögu. Innskattsvörn í app/fylgiskjol/[id]/page.tsx og app/actions/receiptActions.ts. Ósamræmi til yfirferðar. Bókari velur og bókar sjálfur.
- Afmarkað próf í lib/receipts/reading/les06.test.ts með node --import tsx --test --test-name-pattern=LES-09 lib/receipts/reading/les06.test.ts. Við raunpróf bera útgefanda, dag, bæði númer, ökutæki, tímabil og formerki saman við frumtexta og skoða heimild lykla.

## LES-09 · Frumtexti og tafla ökutækis
Lesa „Kröfunúmer kerfis“ sem upprunalegt auðkenni. Ekki leiða það af viðskeyti kreditreiknings. Í lib/receipts/reading/financial.ts les readVehicleTable töfluna milli tegundarhauss og heitis gjalds. Varðveita tegund, fastanúmer ef lesið, árgerð, kg og g/km með núllgildum. CO₂ í g/km er ekki akstur. Liðir varðveita tímabil með mánaðarheitum. lib/receipts/reading/layout.ts þekkir einnig aðilakafla strax á eftir „Samtals niðurfellt“ með fyrri skilyrðum um heimilisfang, póstnúmer, samskiptaupplýsingar og kennitölu. lib/insight/financial-facts.ts myndar staðreyndir fyrir Innsýn.

## LES-09.1 · 22.12.2026 · Ökutækjagjöld og skuldajöfnun
- lib/receipts/reading/financial.ts notar LES-09 töflu, gjaldahlutverk og LES-08.4 aðilagreiningu í layout.ts. Bifreiðagjald eða skilagjald ásamt innborgun/skuldajöfnun og samtölu til greiðslu án VSK gefur CHARGE með financialEvidence.vehicleSettlement. Skráð gjald er printed.total og totalAmount. Liðirnir tveir mynda þá heild. amounts.offset er neikvæð og amounts.payable jafngildir gjöldum að viðbættri þeirri tölu. amounts.atDue er aukasannprófun ef prentuð. Aldrei leggja eftirstöðvar eða jöfnun aftur við bókun.
- lib/receipts/reading/booking-draft.ts býr til breytanleg debetdrög og eina mótbókun fyrir heild gjalda þegar lestur stemmir. excludesInputVat verndar ritil, vistun og lokabókun. app/fylgiskjol/[id]/page.tsx og components/DetectedDocumentEntriesEditor.tsx bjóða keyrsludag sérstaklega. Bókari velur dagsetningu.
- lib/receipts/reading/financial-booking.ts og financial-entries.ts bera saman útgefanda, fyrirtæki, endurskoðaða útgáfu og BOOK_RECEIPT. Samanburður við fyrri kredit snýr hliðum eingöngu í minni eftir sannprófun. Aðeins samsvarandi hlutverk, ótvíræðir virkir kostnaðar- og skuldalyklar. Númeraröð er vísbending um tengsl. Engin sjálfvirk afstemming, bankagreiðsla, endurgreiðsla eða ný opin krafa.
- lib/insight/financial-facts.ts skilar gjöldum, jöfnun, eftirstöðvum, dagsetningum, seðilnúmeri, ökutæki og mögulegri kröfuröð. Árgerð „Óskilgreint“ er texti án tölugildis. Hreinsað próf í lib/receipts/reading/les06.test.ts, sía LES-09.1.
