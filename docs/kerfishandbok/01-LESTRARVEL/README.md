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
