# GLÖGGT · LES-05 / BÓKHALD-01 · 15.12.2026

**Staða til eigandaprófunar.** Hlutalestur skilar nú breytanlegum reitum. Réttur til undirbúnings nægir til að gera drög. Staðfesting þarf yfirferðarheimild. Almenn lestrargeta er enn ófullnægjandi. Engin tenging við gloggt.is eða breyting á raunbókhaldi var gerð.

## 1. Hvað var smíðað

- Eitt form í aðalviðmóti fylgiskjals. Lesin gildi, drög og skráð gildi bera mismunandi merkingu. Færanlega spjaldið speglar innslátt. Grunnreitir eru seljandi, númer, reikningsdagur og heild. Aðrir studdir reitir fylgja eftir því sem þeir finnast. Tæknisaga og gögn lesara eru samanbrotin. Prentaðar samtölur sundurliðaðrar kvittunar sjást sér.
- Undirbúningsaðili vistar fyrirtækjadrög við breytingar. Yfirlesari notar „Merkja yfirfarið“ einu sinni. Yfirferð vistar staðfest gildi og leiðréttingar í sömu gagnagrunnsfærslu. Kerfið stofnar hvorki bókunarskjal né bókun við hlutayfirferð. Fyrirliggjandi bókunartillögur heilla skjala fylgja áfram gildandi reglum.
- Sameiginlegur lesari styður fleiri heiti aðila og dagsetninga, sérstakan viðskiptadag, einingardálk, formerki kreditreikninga, prentað nettó og samanburð við VSK og heild. Árekstrar fá viðvörun. Engin ný seljandaleið.
- LES-05.1 bætir við RECEIPT_NO@1. Lokaður orðaforði, útgáfusaga, prófdæmi E/F og afturköllun með hærri útgáfu. Staðbundinn hermir fær eingöngu kóða. Engin sjálfvirk útgáfa. Ósamræmi staðbundinna gilda við AI fyrir eitt túlkað skjal sést í greiningu ásamt staðbundnum tillögum. AI-02 sér áfram um heimildir.
- Greining við hlutalestur aðgreinir mynd, PDF með textalagi, síður án lesanlegs textalags og blandað PDF. Misheppnuð útdráttartilraun getur skilað óþekktri gerð. Windows OCR er afmörkuð staðbundin prófunarskrift.

## 2. Varðveisla

Byrjað á main við 12182f7 með ócommituðum LES-skrám. Staðbundið afrit 48 valinna skráa með SHA-256 var gert í .scratch/les05/backup-1797370068997. Leyniskrár, frumskjöl og gagnagrunnur voru utan afrits. Eldri greiningar, frumtexti, útgáfur og réttindi haldast. Á 47 voru bæði númer og dagsetning skráð við athugun um kvöldið. Á 49 voru þau auð. Fyrri gögn fengu forgang. Engin breyting á gerviauðkenni próffyrirtækis.

Einkavísbending krefst staðfestra leiðréttinga sama yfirlesara hjá sama fyrirtæki á ólíkum skjölum. Tvær leiðréttingar virkja enga almenna reglu. Hvorki bókhaldsákvarðanir né vöruþekking flytjast í reglupakkann.

## 3. Lagfæringar

Sérstakir skráningarhnappar hvers reits voru fjarlægðir. Úrelt útgáfa, önnur fyrirtæki, yfirskrift skráðra reita og endurlestur yfir handvirka vinnu eru varin. Bókunardagur fyllir aldrei reikningsdag. Tómt heildargildi er aðgreint frá skráðri núllheild. PDF-textaruna skar lokahluta nafns af í þróunardæmi. Aðliggjandi orð eru nú sameinuð með fjarlægðarmörkum. Í eldra prófumhverfi vantaði tvær háðar aðgerðir fyrir töflur og reglulærdóm. Raunveruleg töflugreining og hermt svar fyrir tómar bókunarlínur voru tengd inn án breytinga á væntum niðurstöðum.

## 4. Prófanir

| Prófun | Niðurstaða |
|---|---|
| node scripts/receipts/test-reading.cjs | 98/98, öll fyrri 86 með, engin sleppt |
| node --import tsx --test lib/core/bookkeeping-lifecycle-contract.test.ts lib/receipts/review-auxiliary.test.ts | 13/13 |
| Staðbundinn PostgreSQL á 127.0.0.1:55434, gloggt_table_receipts_20261205 | Tilbúin drög endurlesin, enginn lærdómur fyrir staðfestingu, úrelt útgáfa og rangt fyrirtæki stöðvuð. Staðfesting, endurlestur úr gagnagrunni innan færslu, engin fylgiskjöl til bókunar eða færslur, einangrun, afturköllun og lokarollback sannreynd. Prófið kallaði á vistunarlagið með gervigögnum. |
| Endurræsing | Nýtt Node-ferli las útgáfupakka og endurnýtti reglu á nýjum seljanda. Aðskilið próf endurhlóð raðaða atburðasögu. Engin endurræsing raungrunns. |
| Viðmót | HTML-próf á formi, íslenskri dagsetningu, einum staðfestingarhnappi eða engum eftir hlutverki. Engin ný gegnumkeyrsla í vafra með innskráðum yfirlesara. |
| AI-hermir | OFF og ASK án samþykkis gera ekkert. ASK með samþykki skilar tillögu. Röng AUTO-tillaga féll. Staðfest regla nýtist án endurtekins kalls. Engin ytri köll. |
| Windows OCR | en-US las báðar línur tilbúinnar myndar, þar á meðal 7345 og 124. Íslenska fannst ekki. |
| TypeScript og Git | tsc --noEmit --pretty false og git diff --check stóðust. Ekkert í index. |
| ESLint | Nýir lesarar, próf, höfuðþættir yfirferðarforms og mælingar án villna. Víðari athugun á eldri samþættingarskrám sýndi 26 villur og 6 viðvaranir, sama fjölda og sömu tegundir og við HEAD. |
| Heildarsmíð | Stóðst með 72/72 síðum. npm run build -- --webpack, Prisma generate og Next.js 16.3.0 í einangruðu afriti án .env, með staðbundinni Geist-leturhermun og óvirkum localhost-stillingum. Fyrri tilraunir stöðvuðust á möppuheimild og vöntun Supabase-breyta. Viðvaranir um PDF.js version, unpdf import.meta og DEP0190 í staðbundnum keyrsluhjúpi. Venjuleg útgáfusmíð óprófuð. |

## 5. Mæld lestrargeta án AI

Keyrsla með node --import tsx scripts/receipts/measure-reading.ts. Fjórir matsreitir eru seljandi, númer, reikningsdagur eða skýrt merktur viðskiptadagur og heild. „Allir“ merkir fjögur rétt gildi. Tóm eða tvíræð væntigildi telja ekki í nefnara réttra reita. Röng tillaga í slíkum reit myndi teljast villa. Mælingin nær til PDF-útdráttar og sameiginlegs kvittana- og reitalesara, án nets, upphleðslu, gagnagrunns og bókunar.

| Tilbúin PDF | Allir fjórir | Hluti | Enginn | Réttir reitir | Rangar tillögur | Vantar | Heilt kvittunarsnið |
|---|---:|---:|---:|---:|---:|---:|---:|
| Þekkt þróunardæmi | 4/6 (67%) | 2/6 (33%) | 0 | 22/22 | 0 | 0 | 4/6 |
| Sérstakt úrtak | 3/7 (43%) | 2/7 (29%) | 2/7 (29%) | 15/24 (62,5%) | 0 | 9 | 0/7 |

Tvö þekkt dæmi prenta enga heild. Fyrsta þróunarskjal tók 286,8 ms við kaldan lestur, önnur 4,2–19,0 ms. Aðskilda úrtakið tók 4,4–15,9 ms á skjal. Úrtakið var samið í þessari lotu fyrir breytingar á lesara og haldið utan þróunarprófa. Það er lítið og nú þekkt. Engin aðlögun að misheppnuðum dæmum þess. Niðurstöðurnar mæla ekki almennt árangur í rekstri.

**Raunskjöl úr staðbundnu þróunarsafni.** Bæði skiluðu gagnlegum hlutalestri (2/2), hvorugt öllum fjórum matsreitum (0/2). Hvorki seljandi né kaupandi fékk örugga merkingu. Staðfestar fjárhæðir 6/6, engin röng í þeim sex. Ekki er gefin heildarvillutala fyrir óstaðfesta reiti.

- 47 tók 807 ms á tveimur síðum. Númer, dagur og eindagi fengu stuðning. Nettó 58.247, VSK 10.155 og heild 68.402 kr. Undirsamtölur lögðust ekki aftur við heild.
- 49 tók 205 ms. Númer, eindagi, 10% afsláttur, 8.065 kr. afsláttur, nettó 72.581, VSK 17.419 og heild 90.000 kr. STÝRIBOX varðveittist. Mismunur ein króna sýnilegur. Reikningsdagur áfram óviss.
- 356 var ekki í tiltæku staðbundnu safni. Engin sókn í Production. Eldri kjarni réð strax við tvær gjaldfrjálsar línur í hreinsaðri endurgerð. Fjórar línur, magn 4, afsláttur 245, nettó 1.499,10, VSK 164,90 og heild 1.664 kr. Þetta staðfestir hvorki lestur frumskjalsins né orsök fyrri bilunar.

**Handtök eftir lestur.** Réttindi til yfirferðar og rétt gögn þurfa eina staðfestingu. Engar sérstakar aðgerðir vegna lærdóms. Undirbúningsaðili leiðréttir án staðfestingarhnapps og bíður vistunar. Fyrir aðskilda úrtakið vantaði níu vænt gildi. Það eru möguleg innsláttartilvik og fjöldi smella í heilli bókun var ekki mældur.

## 6. Takmarkanir

Óþekkt snið og óljós aðilahlutverk krefjast enn handavinnu. Heilt kvittunarsnið krefst studdra hausa, vörunúmera og samtalna. Almennur kreditlestur varðveitir formerki, en staðfestir ekki bókhaldsmeðferð. Engin sjálfvirk íslensk OCR-leið er virk í vefnum. Ný tungumálagögn eða önnur staðbundin vél og örugg myndvinnsla þarfnast sérstakrar ákvörðunar. Regluhermir breytir ekki raunköllum AI-02. Samanburður við AI er bundinn við eitt skjal og tekur ekki yfir bókunarlínur. Fylgja þarf skilaboðum um óvistuð drög áður en farið er af síðu. Bókari með undirbúningsheimild getur ekki staðfest yfirferð. Viðvarandi almenn þekking fylgir kóðaútgáfu og þarf síðar samþykkt commit og afhendingu.

## 7. Skrár og afmörkun

Afmörkuð skráaskrá kóðapakka gagnvart HEAD, með eldri ócommituðum LES-breytingum og prófum sem fylgja pakkanum.

- `app/actions/readingConfirmation.ts`
- `app/actions/receiptActions.ts`
- `app/actions/receiptBatchActions.ts`
- `app/fylgiskjol/[id]/page.tsx`
- `app/fylgiskjol/page.tsx`
- `components/OlisReadingEvidence.tsx`
- `components/ReadingEvidence.tsx`
- `components/ReadingFieldEvidence.tsx`
- `components/ReadingKnowledgeExample.tsx`
- `components/ReadingReviewForm.tsx`
- `components/ReadingSuggestions.tsx`
- `components/ReceiptBatchReader.tsx`
- `components/ReceiptReadingDiagnostic.tsx`
- `components/ReceiptReviewSourceViewer.tsx`
- `lib/core/pdf-text.ts`
- `lib/receipts/fixtures/les01.ts`
- `lib/receipts/fixtures/les02.ts`
- `lib/receipts/fixtures/les04.ts`
- `lib/receipts/fixtures/les05-holdout.ts`
- `lib/receipts/fixtures/les05.ts`
- `lib/receipts/fixtures/olis01-pdf.ts`
- `lib/receipts/fixtures/olis01.ts`
- `lib/receipts/ingestion.ts`
- `lib/receipts/olis.test.ts`
- `lib/receipts/olis.ts`
- `lib/receipts/reading-diagnostic.ts`
- `lib/receipts/reading/amounts.ts`
- `lib/receipts/reading/assistance.ts`
- `lib/receipts/reading/confirmation.ts`
- `lib/receipts/reading/core.ts`
- `lib/receipts/reading/detailed-layout.ts`
- `lib/receipts/reading/detailed-reader.ts`
- `lib/receipts/reading/field-evidence.test.ts`
- `lib/receipts/reading/field-evidence.ts`
- `lib/receipts/reading/knowledge.test.ts`
- `lib/receipts/reading/knowledge.ts`
- `lib/receipts/reading/layout.test.ts`
- `lib/receipts/reading/layout.ts`
- `lib/receipts/reading/les05.test.ts`
- `lib/receipts/reading/personal-hints.ts`
- `lib/receipts/reading/reading.test.ts`
- `lib/receipts/reading/review-fields.test.ts`
- `lib/receipts/reading/review-fields.ts`
- `lib/receipts/reading/review-transaction.ts`
- `lib/receipts/reading/review.test.ts`
- `lib/receipts/reading/suppliers.ts`
- `lib/receipts/review-auxiliary.test.ts`
- `lib/receipts/unread-reading.ts`
- `scripts/receipts/create-les01-fixtures.ts`
- `scripts/receipts/create-olis01-fixtures.ts`
- `scripts/receipts/measure-reading.ts`
- `scripts/receipts/test-reading.cjs`

Utan ZIP voru AGENTS.md, docs/GLÖGGT-VINNULOG.md, þessi skýrsla, docs/arkitektur/LES-04-LESTRARTHEKKING.md og docs/profunargogn/LESTRARSAFN.md uppfærð eða búin til. Við bættust scripts/receipts/local-ocr.ps1 og þrjú gerviskjöl undir docs/profunargogn/les05/. Afrit, staðbundin hjálparforrit og smíðaniðurstöður eru í Git-hunsaðri .scratch/les05/.

## 8. Migration

Engin schema-breyting eða migration þarf nú. Fyrirliggjandi Receipt.readingDiagnostic og AuditEvent duga. Möguleg miðlæg regluskrá er skjalfest í docs/arkitektur/LES-04-LESTRARTHEKKING.md. Óleyst eldri migration-saga stendur óbreytt. Ekki keyra almennt migrate deploy, reset eða resolve.

## 9. Útgáfuleið

Staðbundinn kóðapakki .scratch/les05/LES05-source.zip er tilbúinn til yfirferðar. Hann inniheldur 12 breytingaskrár miðað við HEAD, 40 nýjar skrár og manifest.json með SHA-256. Gátsummur lesnar aftur úr ZIP og staðfestar. SHA-256 pakkans er 0A31625643D52F9CD2F1D6154F0CAA0C119F9038A5D2A616E6A653295E82F8A7.

Aðeins kóði og prófanir fylgja. Engin .env, raunskjöl, PDF, gagnagrunnur, OCR-skrift eða smíðaúttak. Mynsturskoðun leynigilda, netfanga, kennitalna og frumauðkennis fann ekkert í pakkanum. Tíu stafa raðir í gervi-PDF voru staðsetningar í xref-töflum. Mynsturskoðun er takmörkuð. Ekki setja allt vinnutré í útgáfu.

Fyrir samþykkta útgáfu þarf að yfirfara skráarlistann gagnvart 12182f7, prófa réttindi í aðalviðmóti, staðfesta samsvarandi gagnasnið með fyrirliggjandi AI-02 ferli og endursmíða með venjulegum útgáfustillingum. Staðfesta í afmörkuðu prófunarumhverfi með AI OFF fyrir útgáfu. Aðeins eftir sérstakt samþykki eiganda má fara í Git-aðgerðir og síðar útgáfu. Ef vandamál kemur upp skal nota fyrri samþykkta forritsútgáfu og varðveita lestrarsögu. Engin gagnagrunnsafturfærsla er hluti pakkans.

## 10. Eigandaprófun

1. Nota staðbundna GLÖGGT-prófunarumhverfið, fyrirtæki 20 og staðfesta AI OFF. Ekki nota gloggt.is. Opna Fylgiskjöl og velja 47 án endurlestrar. Athuga skráð númer og dag, prentaðar fjárhæðir og samanbrotna greiningu.
2. Opna 49 og bera saman við frumskjal. Skoða mismun, afslátt og að bókunardagur fylli ekki reikningsdag. Halda raunskjölum óbreyttum.
3. Sækja inn docs/profunargogn/les05/01-null.pdf og 02-eining.pdf sitt í hvoru lagi og velja lestur. Athuga fjórar línur, heild 1.664 kr. og magn 4. Afsláttur er 245 á fyrra dæmi og 345 á seinna. Opna tæknigreiningu til að sjá verð og einingar.
4. Lesa 03-kredit.pdf. Bera saman seljanda, kaupanda, útgefanda, þjónustuaðila og −124 kr. Leiðrétta eingöngu á þessu gerviskjali, t.d. breyta númeri í DEMO-35. Bíða eftir „Drög vistuð“ og endurhlaða. Athuga að drög haldist og engin staðfesting sé möguleg með undirbúningsheimild.
5. Ef fyrirliggjandi aðgangur með yfirferðarheimild er tiltækur í sama próffyrirtæki skal opna gerviskjalið þar, leiðrétta númer aftur samkvæmt frumskjali og velja „Merkja yfirfarið“ einu sinni. Staðfesta stöðu eftir endurhleðslu, upprunalega tillögu í greiningu og að engin bókun, bókunarskjal eða fylgiskjalsnúmer bókunar hafi stofnast. Ekki breyta heimildum eða bóka prófgögn.

## 11. Mældur tími

15.12.2026, kl. 08:28:09–08:31:33 (3 mín 24 sek) og 21:27:17–21:57:34 (30 mín 17 sek). Samtals 33 mín 41 sek samkvæmt staðarklukku að lokaskráningu. Innifalin er bið eftir prófum, heimildum og smíð. Hlé frá morgni til kvölds er undanskilið. Fyrri skráðar LES-lotur eru ekki tvítaldar.

## 12. Næstu þrjú skref

1. Ljúka eigandaprófun með aðskildum heimildum og staðfesta vistun í vafra.
2. Yfirfara útgáfupakkann, staðfesta venjulega smíð og afmarkaða prófunarútgáfu eftir heimild.
3. Prófa fleiri óháð skjalasnið og bæta auðkenningu aðila áður en almennari árangri er lofað. Meta íslenskan myndlestur sérstaklega.
