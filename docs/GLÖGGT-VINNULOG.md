# GLÖGGT – vinnudagbók

## 2026-12-15 — LES-04 — varanleg lestrarþekking

- Mældur tími 07:53:08–08:23:17 UTC, 30 mín. 9 sek. með verkfærabið að lokaskráningu. TypeScript, afmarkað ESLint og git diff --check stóðust. Git gaf viðvörun um línuendingar í AGENTS.md og reading-diagnostic.ts.

- Fyrsti mælipunktur 07:53:08 UTC. Fyrri vinna og 75 próf varðveitt. Aðalverkefni C:\GLÖGGT, main 12182f7. Engin staging, commit, push, ný áskrift, migration, Production, greitt AI eða sjálfvirk bókun.
- Varanlegt fyrirtækjalag nýtir Receipt og AuditEvent. Staðfesting eða leiðrétting á númeri eða reikningsdegi fyllir einn tóman reit og varðveitir frumheimild, stöðu, fyrri tillögu, notanda og útgáfu. Færslan er atómísk og varin fyrir samtímaskrifum. Fyrirliggjandi AccountingPattern og GlobalProductKnowledge eru óbreytt. Ný lestrarþekking fær hvorki reikningslykla né bókhaldsákvarðanir. Engin migration nauðsynleg.
- Vísbending byggð á tveimur samhljóða leiðréttingum frá sama notanda í sama fyrirtæki á ólíkum skjölum og höshum er lesin við yfirferð nýrrar heimildar. Gildið kemur úr nýja skjalinu. Vísbendingin er óstaðfest, afturkallanleg og fyllir ekkert út. Síðustu 500 viðeigandi atburðir mynda leitarsviðið. Varanleg saga í grunni er óháð þeirri afmörkun.
- Almennt safn LES-04.1 fylgir kóða. LAYOUT_FIELDS_V4 notar sannprófaðar og útgáfumerktar reglur fyrir Invoice No., Invoice Date og Nr. reiknings. Reference óvirkt. Lokaður orðaforði og tilbúin óháð dæmi halda fyrirtækjagögnum utan safns. Engin sjálfvirk birting úr atburðaskrá. Ný almenn merking eða afturköllun krefst yfirfarinnar útgáfu, án nýs seljandalesara. Eldri V1–V3 gögn halda merkingu. Sjá [hönnun og afturköllun](arkitektur/LES-04-LESTRARTHEKKING.md).
- Prófanir 86/86 PASS. Ellefu ný tilvik, m.a. tilbúið PDF annars seljanda, neikvæð dæmi, mótsagnir, síðuskil, afturköllun, handvirk gildi og einangrun. Nýr Node-ferill staðfesti almenna reglusafnið. Annar tók við raðgreindum tilbúnum leiðréttingum og las NEW-92 í stað eldri númera.
- Staðbundin Prisma-prófun í einangruðum prófgrunni með gerviskjölum og rollback staðfesti vistun og endurheimt AuditEvent innan færslu, höfnun úreltrar útgáfu, annars fyrirtækis og yfirskriftar. Ein leiðrétting dugði ekki. Tvær gáfu NEW-19 á skjali annars seljanda, hvorki öðrum notanda né öðru fyrirtæki. Afturköllun stöðvaði vísbendingu. Rollback staðfest. Engin varanleg prófleiðrétting gerð á 47 eða 49. Endurræsing PostgreSQL með nýjum vistuðum atburðum var ekki prófuð.
- Prófviðmót svaraði ekki og var ræst aftur með fyrirliggjandi prófgrunni og staðbundnum hermum á 3126/54326. Next.js gaf viðvörun um import.meta í unpdf. Innskráður bókari sá sýnidæmi C-0009 með EN_NO@1 og EN_DATE@1 við hlið eldri niðurstöðu 47. Fyrsta útgáfa krafðist bókunarheimildar sem faldi skráningu fyrir bókara. Samræmt við undirbúning fylgiskjals í viðmóti og aðgerð. Engum notanda veittar heimildir. Staðfest í viðmóti að [47](http://127.0.0.1:3126/fylgiskjol/47) býður númer og 31.01.2025 og [49](http://127.0.0.1:3126/fylgiskjol/49) númer með núllum og auðan reikningsdag þrátt fyrir bókunardag. Hnappar ekki notaðir til að staðfesta raunskjöl.

## 2026-12-15 — LES-03B — frá lestrarvél til bókara

- Mældur tími 07:32:00–07:45:57 UTC, 13 mín. 57 sek. með verkfærabið að lokaskráningu. TypeScript, afmarkað ESLint og git diff --check stóðust. Git gaf línuendingaviðvaranir fyrir AGENTS.md og reading-diagnostic.ts.

- Upphafsmæling 07:32:00 UTC. Fyrri ócommituð vinna varðveitt. Aðalverkefni C:\GLÖGGT á main 12182f7. Engin staging, commit, push, Production, migration, áskrift, greitt AI eða sjálfvirk bókun.
- Yfirferðargögn og Tillaga GLÖGGT sýna lesnar tillögur og óstaðfestar aðilavísbendingar aðskildar frá skráðum gildum. Tillögur hafa enga vistunar- eða bókunaraðgerð og fylla ekki inn í leiðréttingar. Bókunardagur er sjálfstæður reitur. Yfirfarin gögn hafa forgang. Lestrarstaða ræðst af niðurstöðu, ekki eingöngu OCR eða AI-stefnu. Lestrargreining, hnit og eldri tilraunir eru samanbrotin. Hóplestur fær stöðutexta án frumgagna í biðlista vafrans.
- LAYOUT_FIELDS_V3 greinir útgefanda, seljanda, kaupanda og þjónustuaðila með merkingum og vísbendingum úr staðsetningu, kt. og VSK-númerum. Ómerkt hlutverk eru óstaðfest. Engin breyting á fyrirtækjaheimildum eða kröfum um kennitölu. Ekki ályktað um kaupanda 47 út frá viðskiptavinalykli einum.
- Sjálfstætt reiknipróf fyrir fjárhæðatöflu og merktar undirsamtölur. Þær eru bornar saman við sömu heild og ekki lagðar hvorar við aðrar. Jafnháar vörulínur haldast. Afsláttur og verð prófuð á einnar línu töflu með þekktum dálkum. Framhaldslína við vinstri jaðar lýsingar tengd fyrri línu. Sömu sameiginlegu reglur gilda óháð seljanda.
- Vistun staðfest sem bókari með „Lesa fylgiskjal“ í staðbundnu AI-02 próffyrirtæki 20, OFF. Báðar venjulegar síður endurhlaðnar án layout-forskoðunar. [47](http://127.0.0.1:3126/fylgiskjol/47) sýndi 58.247 nettó, 10.155 VSK (3.477 + 6.678), 68.402 heild og mögulegan útgefanda. [49](http://127.0.0.1:3126/fylgiskjol/49) sýndi 10% afslátt, 72.581 nettó, 17.419 VSK, 90.000 heild, STÝRIBOX, mögulegan seljanda og kaupanda. Magn × einingarverð 80.645 og prentað 80.646 haldast. Mismunur 1 kr. innan vikmarka, möguleg námundun.
- Skrifvarinn samanburður í staðbundnum prófgrunni fyrir og eftir lestur staðfesti fyrri niðurstöður, óbreyttan fjölda greindra skjala og óbreytta aðra Receipt-reiti utan lestrargreiningar, vinnulæsingar og uppfærslutíma. 46 óbreytt. 47 og 49 áfram NEW, hvorugt með greint bókunarskjal, bæði AI_OFF með 0 köllum og 0 upphleðslum. V3 og ein eldri tilraun á hvoru skjali. Samanburðarhösh í Git-hunsaðri .scratch/les03/beforeB.json.
- 75/75 próf stóðust, öll 65 fyrri og tíu ný. Þróunarsýni, ekki blindpróf. Ekki almennt OCR, sannprófun allra töflusniða eða sjálfvirk aðilastaðfesting. Fyrri lestrartilraunir geymdar flatt í núverandi JSON fylgiskjals sem vex með tilraunum. Varanleg þekking og endurnýting bíður LES-04.

## 2026-12-15 — LES-03 — uppbygging PDF og forskoðun

- Mældur tími 07:03:32–07:22:20 UTC, 18 mín. 48 sek. með verkfærabið að síðasta mælipunkti. Stuttur frágangur á eftir. TypeScript, afmarkað ESLint og git diff --check stóðust. Git varaði við línuendingum í AGENTS.md.

- Fyrsti mælipunktur 07:03:32 UTC eftir upphafslestur. Main og origin/main 12182f7. Átta breyttar skrár og fyrri óskráðar skrár/möppur varðveittar. Engin staging, commit, push, Production, migration, bókun, áskrift eða greidd AI-vinnsla.
- Sameiginlegur unpdf-útdráttur varðveitir síður, textabrot, x/y og stærð. LES-03 raðar afriti eftir staðsetningu, hópar línur og textablokkir og ber saman dálka eftir skörun. Reitaheiti og gildi eru pöruð lárétt eða lóðrétt. Vistaður texti án hnita styður afmarkaðar raðir með númeri, dagsetningu og samsvarandi gildum. Sameiginlegar tölu- og dagsetningarreglur gilda áfram.
- LAYOUT_FIELDS_V2 fylgir hlutalestri áður en AI-stefna er metin. Eldri heildarlesarar ganga fyrir. Prentuð hlutverk eru aðskilin frá vísbendingum um aðila. Mótsagnir varðveita heimildir. Engin sameiginleg afsláttarprófun þvert á PDF-síður. Ekki ný söluaðilavél eða OCR.
- Í yfirferð opnar „Greina uppbyggingu PDF án vistunar“ frumskjal með aðgangi viðkomandi fylgiskjals og SHA-256 samanburði. Síðasta tilraun er varðveitt. Skrifvarin forskoðun var prófuð í innskráðu aðalviðmóti sem bókari í AI-02 próffyrirtæki, OFF. Staðbundnir þjónar voru þegar virkir utan sandkassa. Ræsingartilraun PostgreSQL stöðvaðist við gilda læsingu, engu eytt.
- [47](http://127.0.0.1:3126/fylgiskjol/47?layout=1) sýndi 31.01.2025, 24.02.2025, 68.402 kr. og töflu. Endurspilun staðfesti einnig númer og þrjár línur. Engin staðfest VSK-heild fyrir marga aðila. [49](http://127.0.0.1:3126/fylgiskjol/49?layout=1) sýndi sex dálka, 10%, 72.581 kr. og 90.000 kr. Línureikningur og afsláttur ekki fullsannprófuð. Lokaviðbót með vísbendingum um seljanda/kaupanda á 49 og töfluaðila á 47 prófuð með staðbundinni endurspilun eftir vafraathugun.
- Prófunarsafn 65/65 PASS, 55 fyrri og 10 ný. Ný tilvik á tilbúnum gögnum í reading/layout.test.ts. Frumskjöl lesin úr varðveittri staðbundinni prófgeymslu, án nýrrar upphleðslu eða vistunar lestrartilraunar. Ný DB-vistun og blindprófun óþekkts raunskjals óstaðfest. Takmörk eru einkum óvenjuleg eða snúin uppsetning, marglínureitir og ómerkt hlutverk.

## 2026-12-14 — LES-02: varðveisla lestrarþekkingar og hlutaniðurstöður

- **Upphaf:** fyrsti klukkumælipunktur eftir endurkomu **12:38:01 UTC**; lestur nýrra fyrirmæla og staðbundins viðmóts hófst rétt á undan. Hlé frá morgunlotu er ekki virkur vinnutími.
- **Heimild:** varðveita LES-01, rekja fyrri lestrarþekkingu og afmarkaða rót bilunar í skjölum 47/49; afmarkaðar staðbundnar lagfæringar heimilar. Engir sérlesarar fyrir HS Veitur/L15, engin Production, migrations, AI-köll, bókun, staging/commit/push; KM-01 bíður.
- **Upphafssönnun:** eigandi skráði 46 sem PASS, 47/49 með læsilegu PDF-textalagi en engum túlkuðum upplýsingum og 0 AI-köllum. Skrifvarin skoðun viðmóts skjals 49 staðfesti OFF/AI_OFF, UNSUPPORTED_LAYOUT, óþekktar upplýsingar og 0 kr. birtingu þrátt fyrir tiltækan frumtexta. Skjöl ekki endurlesin eða yfirskrifuð við upphaf.

- **Staðfest rót LES-02:** PDF-textalag tiltækt (47: 2327 stafir, 49: 834); labeled-heilestur krefst gildrar kennitölu fyrirtækis en fyrirtæki 20 hefur UUID-gerviauðkenni. Sjálfstæðir frekari þröskuldar: aðskildar haus/gildablokkir og margir veituaðilar á 47; Bókunardagur, Samtals með VSK, aðskildar KT/VSK-línur og prósentuafsláttur á 49. Allt-eða-ekkert null úr eldri leið tapaði hlutaupplýsingum í birtingu; OFF stöðvaði AI-varaleið.
- **Varðveisla/sögusönnun:** upphafssnapshot utan Git í `.scratch/les02/initial-local-snapshot.json`, frumskjöl áfram í staðbundinni geymslu. Skrifvarinn samanburður staðfesti óbreytt Receipt-gögn 46/47/49; enginn endurlestur eða mutation þeirra. AST-samanburður fimm labeled/Konto lykilfalla fyrir/eftir AI-02 og við main/vinnueintak sýndi sömu útfærslur. Helstu eldri selector-leiðir enn virkar. Ekki sannað að 47/49 hafi áður lesist staðbundið.
- **Gagnagrunnsþekking:** staðbundið 10 AccountingPatternEvidence, 0 GlobalProductKnowledge og 0 GlobalProductKnowledgeEvidence; sex REVIEW_LEARNING_COMPLETED. Fyrirtæki 20 hefur engin bókunarmynstur. Lærdómur bókara varðveitir staðfestar bókunar-/vöruákvarðanir og audit, ekki sjálfvirkar nýjar OCR-/reitamerkingarreglur. Engin ályktun um Production-tölur.
- **Afmörkuð smíði:** sameiginlegt `reading/field-evidence.ts`, merkt reitagildi með hráum textalínum, óvissu og útgáfu; diagnostic varðveitir þau áður en AI-hlið lokar næstu tilraun. Eldri niðurstöður fá sérstaklega merkta núverandi túlkun texta án endurskrifunar. Almenn `ReadingFieldEvidence` birting og óþekkt fjárhæð í stað tilbúins núlls í yfirferð/lista. Engin ný söluaðilavél, engin BOOKABLE/bókunarbreyting; ekki slakað á seljanda-/kaupandavörnum.
- **Sýnileg niðurstaða:** staðfest í aðalviðmóti 49: númer, bókunardagur 03.07.2026, eindagi 06.07.2026, 90.000 heild, 17.419 VSK, 8.065 afsláttur og 80.646 prentað samtals án VSK með heimildum. Á 47: 68.402 heild með heimild. OFF og upprunalegir tilraunatímar haldast. Seljandi/dálkapörun/nettó/VSK fyrir 47 og full prósentuafsláttar-/eins krónu línusannprófun fyrir 49 eru **ekki fullleyst**. Hlutalestur ekki kynntur sem almenn full PDF/OCR-geta.
- **Próf:** `node scripts/receipts/test-reading.cjs` **55/55 PASS**; eldri OLÍS/POS/labeled og LES-01 varðveitt, átta LES-02 tilvik og staðfestar bókunarreglur. TypeScript PASS. Nýtt reitalag/components/diagnostic afmarkað ESLint PASS; útvíkkuð lint-keyrsla á lista fann tvær óbreyttar HEAD-villur um eldri `<a>` tengla (no-html-link-for-pages). Git diff check PASS. Rauntexti 47/49 endurspilaður án DB-skrifa/AI og gaf væntar heildir. Vistun nýrrar raunlestrartilraunar ekki endurprófuð; JSON-vistun og diagnostic-smíði prófuð. AI-02 afhendingarprófanir ekki endurteknar.
- **Afhending/hönnunarregla:** `docs/afhending/GLOGGT-LES-02-2026-12-14.md` svarar átta spurningum með takmörkunum. `docs/profunargogn/LESTRARSAFN.md`, hreinsuð `fixtures/les02.ts` og sameiginleg prófkeyrsla varðveita þekkingu. AGENTS.md og LES-01 arkitektúr vísa á safnið. Næst sameiginleg haus/gildapörun, seljandasönnun og prósentuafsláttur í litlum prófuðum áföngum. KM-01 bíður. Eigandi getur endurhlaðið 47/49 án nýrrar upphleðslu og séð hlutaniðurstöður; fyrri 46 árangur varðveittur.
- **Mældur tími:** **12:38:01–12:56:35 UTC**, **18 mín. 34 sek.**, að mælipunkti lokaskráningar, með verkfærabið; stuttur lestur fyrirmæla fyrir upphafsmælipunkt ekki nákvæmlega mældur. Morgunlotan og hlé ekki talin aftur. Main/origin/main áfram 12182f7; engin staging/commit/push, migration, Production, greitt AI eða bókun.

## 2026-12-14 — LES-01: sameiginleg lestrarvél

- **Upphaf:** 08:03:29 UTC. Samþykkt sameining í aðalverkefni; fyrri OLÍS-01 vinna varðveitt. Eigandi hefur staðfest góða niðurstöðu raunendurlesturs Olís eftir lagfæringu.
- **Hönnunarregla:** sameiginlegur lestrarkjarni, skýr sniðþekking aðskilin frá seljanda og sameiginlegt viðmót frumgilda/sannprófunar. Engin sjálfvirk bókun, frádráttarákvörðun eða AI-vinnsla vegna sameiningarinnar. Niðurstöður og lokatími fylgja.
- **Frágangur eftir hlé:** `reading/core.ts`, `detailed-layout.ts`, `suppliers.ts` og `detailed-reader.ts` varðveitt; Olís-wrapper notar sameiginlegan kjarna. Almenn action-tenging, canonical evidence, endurlestur og no-deep-AI vörn tengd. `ReadingEvidence` með eldri olisDocuments-samhæfni; dd.mm.yyyy í lestrarramma og fylgiskjalayfirferð. Hönnunarskjal í docs/arkitektur og regla í AGENTS.md.
- **Próf morguns:** lokasvīta **31/31 PASS** (fyrri 21 tilvik varðveitt og 10 LES-tilvik; eldri UI-væntingar aðlagaðar almennu heiti). TypeScript PASS; afmarkað ESLint PASS. Gervi-PDF 01–04 og leiðbeiningar í docs/profunargogn/les01. Þetta sannar studda sniðfjölskyldu með gerviseljendum, ekki almenna getu á óþekktum raunreikningum.
- **Sjónræn sönnun:** fyrirliggjandi skjal 46 birtist í almenna rammanum með dagsetningu 06.10.2026, þremur línum, prentuðum/afleiddum samtölum, OFF og 0 AI. Raunskjal ekki endurlesið. Tilraun til að velja LES-gervi-PDF í native skráarvali mistókst í tölvustýringunni (element-cache/hnit); engin innhleðsla eða vistun staðfest. Nýr seljandi í gagnagrunnstengdu UI var því **ekki** fullstaðfestur í morgunlotunni.
- **Tími morguns:** 08:03:29–08:16:01 UTC að síðasta skráða klukkumælipunkti = **12 mín. 32 sek.**, með verkfærabið; síðari stutt UI-tilraun til um 08:17 og notkunartakmarkanahlé ekki nákvæmlega mæld. Ekki telja hlé til 12:38 sem vinnu. Niðurstöður færðar í lóg við upphaf LES-02.

## 2026-12-14 — OLÍS-01: dagsetning og samtölur eftir fyrsta raunpróf

- **Upphaf:** 07:48:18 UTC. Eigandi heimilaði afmarkaða lagfæringu eftir raunpróf sem bókari á staðbundnu fylgiskjali **46**, fyrirtæki 20. Samkvæmt eiganda stóðust seljandi, kvittunarnúmer, allar þrjár vörulínur með fjárhæðum og 2.826 kr. heild; lestur 0,6 sek., 0 AI-köll/upphleðslur, 0 kr. og engin sjálfvirk bókun. Þetta er niðurstaða eiganda, ekki endurkeyrt raunpróf þessarar lotu.
- **Rót vandans:** Dags.-reglan hafnaði klukku með `f.h.` og samtölulesarinn studdi aðeins nettó/VSK/heild. Sameiginlegur diagnostic sýndi sömu almennu ástæðu bæði sem reason og validation og síðan aftur í Olís-ramma.
- **Dagsetning:** Dags.-lína styður nú klukku með f.h./e.h., líka bili á milli skammstafana. `Dags. 6.10.2026 11:42 f.h.` verður 2026-10-06; útprentunardagur 08.12.2026 aldrei notaður í staðinn. Ógildur/vantaður viðskiptadagur heldur REVIEW. Heil hrá Dags.-lína varðveitt ásamt hráu dagsetningargildi. Engin regla bundin við kvittunarnúmer.
- **Samtölur:** tvö skýr snið, eldra nettó/VSK/heild og nýtt magn/afsláttur/nettó/VSK/heild. Hver prentaður dálkur borinn við vörulínusummu; nettó + VSK borið við heild samtölulínu og hún við Heildar greiðslu. Talnasnið/fjöldi dálka sem passa ekki fara í yfirferð. Ekkert prentað gildi leiðrétt eða giskað. `printedTotals` og hrá `rawTotalsRow` aðskilin frá `derived.lineSums`; fyrri línuuppruni, margfeldi og vikmörk haldast.
- **Viðmót:** ný samtölutafla sýnir prentað gildi við hlið afleiddrar línusummu. Yfirferðarástæður aðgreina dagsetningu, númer, heildargreiðslu, vantaðar línur/samtölur og tilgreinda vörulínu eða samtöludálk við ósamræmi. Sama ástæða birtist einu sinni í Olís-ramma; almenn endurtekning reason/validation falin þegar Olís-gögn eru til. Eldri vistaðar niðurstöður haldast þar til eigandi endurles.
- **Hreinsuð prófunargögn:** `olisFiveColumnTotals` hefur tilbúið kvittunarnúmer, vörunúmer og vörur, engin viðskiptavina-/kortagögn. Þrjár tilbúnar vörulínur stemma við magn 3, afslátt 874,00, nettó 2.545,95, VSK 280,05 og heild 2.826,00. Raun-PDF ekki afritað í Git.
- **Sannprófun:** `node --import tsx --test lib/receipts/olis.test.ts lib/receipts/ingestion-pos-receipt.test.ts lib/receipts/ai-local-insight.test.ts` **21/21 PASS** (fyrri 18 og þrjú ný próf með fleiri tilvikum). Nýju tilvikin ná til f.h./e.h./án viðskeytis, ógilds/vantaðs dags án print-date fallback, hvers samtöludálks sérstaklega, rangs dálkafjölda/talnasniðs, heildargreiðslumismunar og birtingar nákvæmra ástæðna einu sinni. Nýja hreinsaða sniðið fer einnig í raunverulegan PDF-textaútdrátt og afmarkað selector-próf án AI-undirbúnings. TypeScript `--noEmit --incremental false` **PASS**; `git diff --check` **PASS**.
- **Keyrandi umhverfi:** núverandi þjónn áfram í C:\GLÖGGT á 3126, AI-/Storage-hermir á 54326. Skrifvarin HTTP-athugun á /fylgiskjol/46 án innskráningar fer rétt á innskráningarsíðu og svarar 200; ekki staðfest innskráð síðubirting. AI-teljarar staðfestir 0/0. Engin DB-skrif eða raunskjalaendurlestur framkvæmd í lotunni. Núverandi hnappur og action fyrir „Lesa fylgiskjal aftur“ yfirfarin í kóða, óbreytt.
- **Afhending:** eigandi endurhleður /fylgiskjol/46, heldur OFF og velur **Lesa fylgiskjal aftur** á sama skjali; engin ný upphleðsla. Staðfesta dag 06.10.2026, samtölurnar hér að ofan, birtingu/vistun eftir F5 og áfram 0 AI-köll/upphleðslur. Ekki samþykkja eða bóka. Niðurstaða endurlesturs raunskjals eftir lagfæringu bíður eiganda; próf með hreinsuðum gögnum eru ekki fullyrðing um lokastaðfest raunlayout.
- **Varðveisla / afmörkun:** fyrri ócommituð OLÍS-01 vinna og ÚTGÁFA-01 skjöl varðveitt; engin migration, commit, push, Production-aðgerð, ný áskrift, AI-kall eða sjálfvirk bókun. AI-02 afhendingarprófanir ekki endurteknar. Lesin viðeigandi Next-leiðbeining um Server/Client Components fyrir viðmótsbreytingu.
- **Tími:** 07:48:18–07:52:20 UTC, **4 mín. 2 sek.** að mældum lokaprófapunkti, með verkfærabið. Lokaskráning á eftir; virkur tími án biðar ekki sérstaklega mældur.

## 2026-12-14 — OLÍS-01: undirbúningur eigandaprófunar

- **Upphaf:** 07:13:40 UTC (Atlantic/Reykjavik). Ræsa aðalverkefni og endurnýta einangrað staðbundið umhverfi fyrir raunverulegt Olís-PDF með AI OFF.
- **Afmörkun:** varðveita alla ócommitaða vinnu; engar Production-aðgerðir, áskriftir, migrations, commit/push eða sjálfvirk bókun. AI-02 afhendingarpróf ekki endurtekin.
- **Lestur / grunnur:** nýjustu canonical OLÍS-01/ÚTGÁFA-01 færslur, gervigagnaleiðbeiningar og afhending 13.12. lesnar; uppsettar Next custom-server/umhverfisleiðbeiningar yfirfarnar. Main og origin/main staðfest á `12182f7345eacf8aae151c811e0be7eea15a34fe`.
- **Ræsing:** fyrirliggjandi PostgreSQL 17 gagnamappa endurræst á `127.0.0.1:55434`; sjálfvirk crash-recovery eftir fyrri stöðvun lauk og grunnur varð ready 07:24:35 UTC. Ræsing krafðist heimildar utan sandkassa vegna gagnamöppu utan C:\GLÖGGT. Fyrirliggjandi DPAPI-aðgangur virkaði ekki innan sandkassa; heimiluð ræsing utan hans endurnýtti hann án birtingar lykilorðs. Enginn nýr grunnur stofnaður og engin migration/schema-uppsetning keyrð.
- **Einangrun / þjónn:** aðalverkefni `C:\GLÖGGT`, núverandi `scripts/local-testing/ai-controls-server.cjs`, UI `http://127.0.0.1:3126`, staðbundin Storage-/AI-herming `127.0.0.1:54326`; gagnagrunnur `gloggt_table_receipts_20261205`. Ný hunsuð ræsing `.scratch/olis01/start-owner.ps1` undirbýr aðeins fyrirliggjandi próffyrirtæki og ræsir þjóninn; engin prófsvíta keyrð. Raunskjal frá eiganda geymist staðbundið í núverandi objects-möppu, ekki Production Storage.
- **OFF undirbúningur:** fyrirtæki **20 — AI-02 próffyrirtæki** var AUTO eftir eldri prófun. Sett OFF og policyVersion hækkað samkvæmt undirbúningsheimild. Staðfest grunnlína 07:26:18 UTC: 12 fylgiskjöl, 0 bókunarlínur, 6 eldri AiUsage-færslur. Grunnlína í hunsuðu `.scratch/olis01/owner-baseline.json`. Engin eldri skjöl endurlesin eða bókuð.
- **Tiltækileiki:** raunveruleg innskráningarsíða svarar HTTP 200 og inniheldur innskráningarform. AI-hermir staðfestur með `uploads=0`, `responses=0`. Innskráning notanda og raunskjalalestur ekki framkvæmd hér; þau bíða eiganda. Þjónn skilinn eftir í gangi.
- **Afhending eigandaprófs:** `docs/profunargogn/olis01/EIGANDAPROF-2026-12-14.md`: slóð, fyrirtæki 20, tilvísun í fyrirliggjandi staðbundna aðganga, eitt raun-PDF, samanburður allra dálka/samtalna, REVIEW, F5/vistun og óbreyttir AI-teljarar. Raunverulegt Olís-snið enn óstaðfest; ekkert útgáfusamþykki gefið.
- **Varðveisla / lok:** fyrri ócommitaður forritskóði, próf, PDF-gervigögn og ÚTGÁFA-01 skjöl óhreyfð. Aðeins þessi færsla, nýjar eigandaleiðbeiningar og hunsuð staðbundin ræsihjálp bætt við. `git diff --check` PASS. Engin Production-aðgerð, áskrift, migration, AI-02 afhendingarpróf, sjálfvirk bókun, staging, commit eða push.
- **Tími:** 07:13:40–07:28:08 UTC, 14 mín. 28 sek. að síðasta mælipunkti við lokaskráningu, með heimilda-/ræsingar-/verkfærabið. Virkur tími án biðar ekki sérstaklega mældur; eigandaprófið sjálft bíður.

## 2026-12-13 — ÚTGÁFA-01: úttekt uppsafnaðrar virkni

- **Skil:** ein stöðuskýrsla, `docs/afhending/GLOGGT-UTGAFA-01-2026-12-13.md`, með A–F flokkun umbeðinna sviða, kóðastöðum, fyrri sönnunum, hindrunum, migration-/eigandaprófsþörf og umfangi. Enginn óútgefinn pakki staðfestur B án fyrirvara. Næstu þrjár raunhæfu afhendingar: **1. OLÍS-01, 2. skrifvarið ökutækja-/km-heimildayfirlit, 3. G01-gagnainnköllun og verkefnasaga.** Allt C með nákvæmum lokaskilyrðum í skýrslu, ekki heimild til útgáfu.
- **Grunnur:** main og staðbundin origin/main `12182f7`; source-viðmið Production `8b46e70` samkvæmt afhendingu 13.12. Enginn munur í app/lib/components/prisma milli þessara commit-a. Tveir síðari commit aðeins skjöl/afhendingarskriftur. Engin Production-staða endurlesin eða próf endurkeyrð.
- **Mikilvæg aðgreining:** eldri afstemmingargreinar hafa þegar samþættar skjalatillögur/forskoðun þrátt fyrir ólíka SHA. Núverandi A01–A03 kóði er afhentur í source en **vistun er enn læst í Production**. G01.3–.6 er áfram á `0f1dcbe`, með tveimur óinnleiddum schema-breytingum. Sala-NY og launaforskoðun eru raunveruleg varðveitt smíð en ekki full rekstrarútgáfa. Mætingarhluti Vinnustunda er ekki sami hlutur og afhentur þjónustutími bókara.
- **Km-lesari fundinn:** `stash@{0}^3:lib/personal-finance/vehicle-mileage-summary-lines.ts`. Les **vistaða samantekt**, ekki PDF; sundurliðar bílnúmer/heilar krónur með nákvæmri summuvörn og upprunamerkingu. Eldri 27/27 próf og vafrayfirferð skráð 17.11.; prófskrár skoðaðar, ekki keyrðar. Ekki tengdur AI-02 og vantar í main. PDF↔Excel tvítalningarvörn er ekki fullleyst af þessum helper. Olís og þessi skrifvarða km-sýn geta fylgst að eftir samþættingu, en ekki kynnt sem tveir staðfestir AI-lausir PDF-lesarar.
- **Varðveisla:** stash `b619dcec21afd11b889ae665eba095188eaffee7`, órakta tré `a89e1d83aab1a57c0bf3963321c848401c6995e0`. Afmarkað kóðasafn: 17 sama blob og HEAD, 19 aðrar útgáfur á sömu slóð, 59 slóðir ekki í núverandi vinnumöppu; ekki jafngildi 59 eiginleika. Fimm varðveitt worktree skráð. Git-status þar hafnað vegna eigendavarnar; engin undanþága sett. Varðveitt STATUS-skjöl og afmarkaður kóði lesin í staðinn, lifandi Git-staða þeirra merkt óstaðfest. .local-archive og eldri skýrslur einnig yfirfarnar afmarkað. C1/F1/V3-pakkar sem aðeins hafa skjalasönnun eru ekki kynntir sem tilbúnir.
- **Óhreyft:** OLÍS-01 forritskóði, próf og prufugögn; öll eldri vinnueintök/stash/greinar. Aðeins nýja skýrslan og þessi canonical færsla skrifuð. Engin próf, smíð, migration, afritun, leynigildalestur, net-/Production-/AI-köll, nýr kostnaður, staging, commit, push eða greinarskipti.
- **Næsta skref:** eigandi velur afhendingu úr kafla 3; ráðlagt OLÍS-01 raunskjalapróf og afmörkuð UI/vistunarstaðfesting í núverandi prófunarumhverfi. Ekki hefja nýja almenna stöðurannsókn eða endurprófa AI-02.
- **Mældur vinnutími:** **19:32:06–19:41:55 UTC**, **9 mín. 49 sek.** með verkfærabið, til loka úttektar/skýrslu og þessarar skráningar. Virkur tími án biðar ekki sérstaklega mældur; fyrri OLÍS-01/AI-02 vinna ekki talin aftur.


## 2026-12-13 — OLÍS-01: staðbundin virkni til yfirferðar

- **Heimild / grunnur:** sjálfstæð smíðalota samkvæmt fyrirmælum eiganda. Main `12182f7`; AI-02 lokað og Production-afhending/eigandapróf ekki endurtekin. Nýjasta afhending 13.12., viðeigandi canonical færslur, Olís-lýsing 09.12. og fyrirliggjandi lestrarkóði lesin. Next-leiðbeiningar í uppsettum pakka lesnar. Engin staging, commit, push, ný grein, uppsetning pakka eða aukin heimild.
- **Prufugögn:** engin raunveruleg Olís-prufugögn fundust í afmarkaðri leit innan vinnusvæðis; staðbundinn PDF-textalestur 176 skráa í `public/uploads` fann 0 Olís-samsvaranir, 0 útdráttarvillur. Önnur fyrirliggjandi Olís-skriftubrot reyndust vísa í gagnagrunn; þau ekki keyrð. Gervigögn byggð á skjalfestri dálkaröð og dæmafjárhæðum, ekki kynnt sem raunveruleg sýni. Scratch-leit og tóm niðurstaða í `.scratch/olis01-find.cjs` / `.scratch/olis01/local-candidates.json`, utan Git.
- **Smíð:** sérhæfður `OLIS_DETAILED_RECEIPT_V1` fyrir sundurliðaða Olís-kvittun. Les seljanda, viðskiptadag, kvittunarnúmer, vörunúmer/lýsingar, magn, verð, afslátt m/VSK, nettó, VSK-fjárhæð, línuheild og valkvæðan afslátt á lítra. Prentdagur kemur ekki í stað viðskiptadags. Kennitala kaupanda ekki notuð sem seljandakenni. Núllverð/fullur afsláttur varðveitt. Yfirlit verða STATEMENT/SUPPORTING án kostnaðarsamtölu; önnur óstudd Olís-snið og ósamræmi verða REVIEW.
- **Sameiginlegt ferli:** notar fyrirliggjandi PDF-textaútdrátt og síðuvísanir, fylgiskjalainnlestrar-/vistunarferli, canonical extraction, endurlestur vörulína eftir template, hash-/skjalatvítekningarvarnir og lestrargreiningar AI-02. Engin önnur lestrargeymsla eða ný gagnagrunnsskipan. Endurtekið númer í sama PDF setur allar viðkomandi síður í REVIEW áður en núverandi skjaladedupe sameinar nákvæmlega sömu niðurstöðu. Eldri staðfest/bókuð skjöl og aðgangsvarnir halda fyrri reglum.
- **Fjárhæðir / uppruni:** hrá lína og prentaðar fjárhæðir í `purchaseLines[].evidence`, hrá dagsetning, heild og samtölulína í `canonicalExtraction.localReadingEvidence`; margfeldi og nákvæmnivikmörk sérstaklega undir `derived`. Línur bera saman verð × magn − afslátt við prentaða línuheild og nettó + VSK við heild. Samtölur allra lína bornar við prentaða nettó/VSK/heild og Heildar greiðslu. Magn án aukastafa talið nákvæmt; vikmörk aukastafamagns leidd af sýndri nákvæmni. Strangur íslenskur tölulestur hafnar gölluðum tölum; eldri lausari tölulesari var ekki breyttur fyrir önnur snið. Engin bakreiknuð VSK-prósenta eða tilbúin leiðrétting.
- **Bókari / AI:** engar bókunarlínur eða endanlegir lyklar, engin ákvörðun um frádráttarbærni kostnaðar/innskatts eða ökutækjameðferð. Orðið „Bókað“ á Olís-kvittun bókar ekkert í GLÖGGT. Þekkt Olís-skjal fer ekki í almennan/AI-varalestur vegna ófullnægjandi lesturs; jafnframt afmörkuð vörn gegn sjálfvirkum dýpri Innsýn-lestri fyrir þennan template, líka í AUTO. Handvirkar AI-aðgerðir lúta áfram AI-02 heimildum. Óþekkt snið/ekkert textalag fara áfram í fyrirliggjandi ferli með OFF-vörn óbreyttri. Engin gjaldskyld AI-köll í lotunni.
- **Sýnileg virkni:** núverandi „Lestrarstaða og frumgögn“ á aðal-fylgiskjalasíðu sýnir nýjan Olís-ramma með vörulínum, afslætti, nettó, VSK, samtölum og yfirferðarástæðum. Sýnileg merking um að sannprófun með raunverulegum Olís-skjölum bíði. Ósamræmi fær ekki lengur almenna staðhæfingu um að skilyrði lestrarsniðs hafi staðist.
- **Skrár:** breytt `app/actions/receiptActions.ts`, `lib/receipts/ingestion.ts`, `lib/receipts/reading-diagnostic.ts`, `components/ReceiptReadingDiagnostic.tsx` og þessi vinnulógur. Nýjar `lib/receipts/olis.ts`, `lib/receipts/olis.test.ts`, `lib/receipts/fixtures/olis01.ts`, `lib/receipts/fixtures/olis01-pdf.ts`, `components/OlisReadingEvidence.tsx`, `scripts/receipts/create-olis01-fixtures.ts`, `docs/profunargogn/olis01/README.md` og fimm merkt gervi-PDF í sömu möppu. Tvö eldri órakin afhendingarskjöl varðveitt ósnert.
- **Próf:** `node --import tsx --test lib/receipts/olis.test.ts lib/receipts/ingestion-pos-receipt.test.ts lib/receipts/ai-local-insight.test.ts` — **18/18 PASS**. Inniheldur réttar fjárhæðir/blandaðan VSK, afslætti, núll/fullan afslátt, íslenskar tölur/dagsetningar, brotnar línur, vantað/gallað efni, ósamræmi, yfirlit, annan seljanda, tvítekningar, canonical endurlestur, sameiginlegan raunverulegan PDF-útdrátt og statíska React-birtingu aðal-lestrarramma. Raunverulegur selector úr action prófaður með hermdum jaðaraðgerðum: þekkt Olís kallar aldrei á AI-undirbúning, óþekkt efni fer í óbreytt heimildahlið. Engin lifandi DB-/AI-þjónusta notuð. TypeScript-lokaathugun skráð við lok hér fyrir neðan.
- **Óstaðfest / afmörkun:** ein sjálfstæð kvittun á síðu og skjalfest dálkaröð; samtölulína nettó/VSK/heild. Ekki raunveruleg 13 skjöl/28 línur, önnur Olís-snið, skannaðar myndir/OCR eða framhaldsreikningar. Enginn innlestur í keyrandi gagnagrunn og engin gagnagrunnstengd vafra-/eigandaprófun; UI staðfest með React-renderprófi. Engin Production-tenging, migration, WAF/Vercel/umhverfisbreyting eða nýr kostnaður.
- **Nákvæmt næsta skref:** eigandi getur í staðbundnu prófunarumhverfi með OFF farið í Fylgiskjöl og notað PDF 01–05 samkvæmt `docs/profunargogn/olis01/README.md`. Ekki hlaða gervigögnum í Production. Fá síðan raunverulegt Olís-PDF innan heimilaðs vinnusvæðis og sannreyna dálkaútdrátt og línur áður en útgáfa er samþykkt. Öll smíð varðveitt unstaged til yfirferðar; engin útgáfa framkvæmd.
- **Lokastaðfesting / tími:** `node node_modules/typescript/bin/tsc --noEmit --incremental false` **PASS**, `git diff --check` **PASS**. Fyrri TypeScript-athugun fann JSON-týpumál í nýjum greiningargögnum; leiðrétt með JSON-öruggri vörpun og lokakeyrsla stóðst. Upphaf **14:25:32 UTC**, lokapróf og vinnulógsskráning **14:37:29 UTC**, **11 mín. 57 sek.** með verkfærabið; örstuttur lokafrágangur á eftir. Virkur tími án biðar ekki sérstaklega mældur. AI-02 tími ekki talinn aftur.

## 2026-12-13 — AI-02 formleg lokaafhending og Git-frágangur

- **Ný gild staða:** AI-02 er afhent. Fyrirmæli eiganda kl. 14:01 UTC og Production-færslan hér fyrir neðan leysa af hólmi morgunáætlun um ólokna afhendingu. Engin smíð, migration, afritun, eigandapróf eða Production-athugun endurkeyrð í þessari skjalalotu. Aðeins eldri lokaniðurstöður úr þegar ræstum morgunverkfærum sóttar; það ræsti ekki nýjar keyrslur.
- **Git lesið einu sinni:** main á `a73a4683034af7e7d97d5aa92b492d5d965044f2`, samstillt við staðbundna origin/main-vísun; engar staged/unstaged breytingar við upphaf, tvö eldri afhendingarskjöl órakin. Fyrri fast-forward og push main/AI-02 á sama SHA staðfest samkvæmt eiganda. Staðbundinn samanburður við virkt Production-source `8b46e70` sýnir eingöngu þennan vinnulóg og fjórar `scripts/release/ai02-*` skriftur. Engin þörf á endurútgáfu vegna þess.
- **Vercel-frágangur samkvæmt eiganda:** Firewall Audit Log #2/#3/#4 birt. Lokastaða #4: dev-bridge Deny virk, AI-02 Maintenance óvirk, Approved domains only Deny virk fyrir önnur hostname en gloggt.is/www.gloggt.is. Eldri Production-slóð 403 eftir opnun; bein Preview-lén einnig lokuð. Engin bypass-regla. Main Preview Ready / 27 sek.; AI-02 greinar-Preview Error hindrar ekki afhenta útgáfu. Ekki ný lifandi Vercel-prófun í þessari lotu.
- **Production-grein bíður:** Tracking áfram `utgafa/samstaeda-forskodun-20261106`; Auto-assign Custom Production Domains Disabled, handvirkt Promote áfram. Vercel hafnaði main vegna branch-specific Preview-breytanna DATABASE_URL, DIRECT_URL, GLOGGT_PG_CA_PEM_B64, NEXT_PUBLIC_SUPABASE_URL og SUPABASE_SERVICE_ROLE_KEY. Engum breytum/gildum eytt eða breytt. Production-listi hafði eigin DATABASE_URL/NEXT_PUBLIC_SUPABASE_URL/SUPABASE_SERVICE_ROLE_KEY; fjarvera hinna tveggja í sýndum lista sannar ekki ranga stillingu. Undirbúa örugga leið síðar, ekki breyta nú.
- **Eldri grein varðveitt:** `ec62d637b30a343ab818ef132ceaa065c2d15040`. Fyrri samanburður eiganda: 10 commit aðeins í eldri sögu / 76 aðeins í nýju; ein bein patch-samsvörun og níu án samsvörunar. Ekki sönnun um vantaða virkni. Engin merge/cherry-pick/reset/force-push/eyðing.
- **Skjalayfirferð:** órakta 09.12. eintakið er efnislega eins og þegar rekta afhendingin, með öðrum línuendum; ekkert nýtt tvítekið eintak sett í Git. Órakta 12.12. skýrslan inniheldur úrelt stöðufyrirmæli og viðkvæm/óskyld persónu- og fjárhagsatriði. Viðeigandi tækniminni fært í `docs/afhending/GLOGGT-AFHENDING-2026-12-13.md`; bæði frumrit varðveitt ósnert utan breytingasafns. Afmörkuð leit að raunlykla-/tengistrengsmynstrum gaf 0 samsvaranir; ekki heildarvottun. Endurheimtarkóðar ekki opnaðir, lesnir eða færðir af Östru.
- **Næst:** örugg samræming útgáfuferlis og greinaskiptra Preview-stillinga án Production-breytingar nema sérstaklega samþykkt. Eldri migration-saga (fyrst message-email-delivery), SEC-01, Frankfurt-vinnslusvæði, eldri afstemmingargrein, Olís-parser, ÁRS-01 og raunnotkun eiganda varðveitt í nýju afhendingunni. Engin ný virkniþróun nú.
- **Tími:** fyrsta klukkumæling nýrrar frágangslotu **14:04:32 UTC**; lestur fyrirmæla hófst skömmu áður. Skjölun og `git diff --check` lokið **14:06:59 UTC**, **2 mín. 27 sek.** með verkfærabið. Git-frágangur/bið kemur á eftir; endanleg mæling fylgir verklokasvari. Virkur tími án verkfærabiðar ekki sérstaklega mældur. Morgunundirbúningur frá 08:53:49 og bið fram að endurkomu eru ekki talin sem samfelld vinna. Morgunrannsókn 8:03 ekki talin aftur; virkur tími eiganda/ChatGPT til um 13:06 ófullmældur.

## 2026-12-13 — AI-02: Production-afhending lokið

- **NIÐURSTAÐA:** AI-02 komið í Production. GLÖGGT opið og ný innskráning staðfest.
- **Source:** 8b46e706c22f83d6666656712ca6eca072bd029e, codex/ai-02-controls-diagnostics.
- **Vercel deployment:** 5KbMvxfVd, greitt-workspace-28dsz8lp5-glo-e-ggt.vercel.app.
- Staðbundin Webpack-smíð PASS kl. 09:06:25. Vercel Turbopack Production-smíð PASS kl. 09:49:24. Prisma Client og TypeScript stóðust; 72 síður myndaðar.
- Astra náði notkunarmörkum. Copilot einnig kvótalaus. Afhendingu lokið með eiganda, ChatGPT, PowerShell, Vercel og skrifvörðum Supabase-athugunum.
- **Öryggi:** Vercel WAF viðhaldslokun virkjuð og staðfest á núverandi og eldri deployment-slóðum. Engar samsvarandi Windows-tímastýringar, worker-ferlar eða GitHub-tímastýringar fundust í afmörkuðum athugunum. Vercel og DB-athuganir studdu kyrrstöðu.
- WAF útgáfa 2: AI-02 Maintenance. Útgáfa 3: Approved domains only. Aðeins gloggt.is og www.gloggt.is falla utan nýju lénalokunarinnar. Engin bypass-regla stofnuð.
- Eldri dev-bridge öryggisregla varðveitt. Viðhaldsregla gerð óvirk eftir Promote, ekki eytt. Eldri Production-slóð staðfest áfram lokuð með 403 eftir opnun.
- **Afrit:** LOCALAPPDATA/GLOGGT/backups/AI02-20261213-114505Z/public.dump, 9511629 bytes. TLS verify-full, CA og SHA256 PASS. Public-schema afrit, ekki heildarafrit af Storage.
- Fyrsta endurheimt stöðvaðist vegna fyrirliggjandi public schema. Endurheimtarskripta leiðrétt með afmarkaðri TOC-síun; upprunaleg skripta varðveitt í .scratch.
- Endurheimt PASS á localhost:55434, ai02_release_20261213114705. 325 fylgiskjöl, 3 fyrirtækjastillingar og 81 eldri migration-færsla.
- Migration á endurheimtu afriti PASS. Framkölluð villa, rollback og tvíkeyrsluvörn PASS. Prisma migrate status viðurkenndi AI-02 færslu.
- **Production migration:** samþykkt sérstaklega af eiganda. COMMIT kl. 12:02:56 UTC, PASS kl. 12:02:57.
- Migration: 20261210082532_receipt_ai_controls.
- SHA256: 36b153632a19663b2b5d8e481a817afe3653984817fca62e685d6906f9aed5e1.
- ReceiptAiMode OFF/ASK/AUTO, receiptAiPolicyVersion 0 og readingDiagnostic JSONB staðfest.
- Sjálfstæð Supabase-sannprófun kl. 12:03:33: 325 fylgiskjöl, 3 stillingaraðir, 82 migration-færslur, engar óloknar migrations.
- **Promote:** samþykkt AI-02 útgáfa virkjuð hjá Vercel. Rétt Production deployment og www.gloggt.is staðfest kl. 12:08.
- GLÖGGT aftur opið kl. 12:10. Fyrri innskráningarlota varðveitt. Ný innskráning í huliðsglugga PASS kl. 12:18.
- Eigandi staðfesti OFF/ASK/AUTO valkosti á ADMIN fyrirtækjaspjaldi Sturlu. OFF sjálfgefið. Engum bókhaldsstillingum Sturlu breytt í prófun.
- **Lokastaðfesting kl. 12:19:13:** 325 fylgiskjöl, 3 stillingaraðir allar OFF, 82 migration-færslur, engar óloknar migrations. Engin ný skráð AiUsage frá 11.12. Engin gjaldskyld AI-prófun framkvæmd. ASK/AUTO áður prófað staðbundið með hermi.
- **Kostnaður:** engin ný áskrift eða viðbótarinneign keypt.

### Opin framhaldsverkefni

- Samræma eldri migration 20261202080000_add_message_email_delivery. Ekki keyra almennt migrate deploy.
- Vercel Function Region er iad1. Undirbúa flutning keyrslu til Frankfurt sem sjálfstætt verkefni vegna EES-markmiða.
- SEC-01 og Olís-parser áfram óhafin.
- Varðveita afhendingarskriptur og skjöl í Git með afmörkuðu commit. Engin sjálfvirk Production-endurútgáfa.
- Samræma main, þróunargrein og Production-grein án þess að yfirskrifa nýrri virkni.
- Varðveita afrit og staðbundin endurheimtargögn örugglega utan Git.
- Ný lénaregla lokar einnig Preview-slóðum. Taka tillit til hennar við framtíðarútgáfur.
- OFF-rofi nær ekki til banka-AI, reikningslyklatillagna eða þýðinga. Ekki túlka sem almenna lokun allrar AI-notkunar.

### Vinnutími

- Fyrsta skráða rannsókn Östru: 08:44:23–08:52:26, 8 mín. 3 sek., áður skráð.
- Heildarframvinda dagsins frá 08:44 til 12:19: um 3 klst. 35 mín. að liðnum klukkutíma, með hléum og bið.
- Raunverulegur virkur vinnutími aðskilinn frá heildartíma er ekki fullmældur. Ekki tvítelja fyrri mælingu.


## 2026-12-13 — AI-02 Production: skrifvarin stöðustaðfesting og stöðvunarhindrun

- **Heimild og afmörkun:** lesin nýjasta afhending 12.12., Production-áætlun 11.12. og viðeigandi færslur þessa canonical vinnulógs. Eigandi heimilaði athugun, ekki Production-breytingar. Engin eigandapróf endurtekin, engin AI-köll, migration, redeploy, Promote, Git-push eða breyting öryggisvarna. Aðeins þessi vinnulógsfærsla skrifuð staðbundið. Fyrirliggjandi þrjár óraktar skrár varðveittar ósnertar; aðgangs-/endurheimtarskrá ekki opnuð eða tekin í Git.
- **Git staðfest lifandi:** HEAD og GitHub þróunargrein `codex/ai-02-controls-diagnostics` = `8b46e706c22f83d6666656712ca6eca072bd029e`. Staðbundið main og GitHub main = `c7e49a865e8ac6401e6986e6f4212ea5bd062eda`. Enginn munur á skráðum skrám við upphaf. `git ls-remote` þurfti netaðgang utan sandkassa; engin remote-vísun eða grein breytt.
- **Production staðfest í Vercel:** deployment `4SVqm7QuMfTUYM5Ld4Z1oJ7cxrV9`, `greitt-workspace-nf5am6en9-glo-e-ggt.vercel.app`, **Production / Current / Ready**, source `e433526cc55edebe726a663dc7d571ec150e4d22`, smíð 09.12. kl. 10:04 UTC / 1:53. `www.gloggt.is` tengt þessari útgáfu. AI-02 `8b46e70` birtist enn sem Preview Error frá 11.12.; engin full AI-02 Production-smíð staðfest. Heimild: https://vercel.com/glo-e-ggt/greitt-workspace/4SVqm7QuMfTUYM5Ld4Z1oJ7cxrV9 .
- **Migration staðfest í lifandi GLÖGGT Supabase** (`wjobcdjhqjirgyfbeuze`, ACTIVE_HEALTHY, eu-central-1), með metadata/SELECT-lestri: enum `ReceiptAiMode` vantar og allir þrír AI-02 reitir vantar. Engin `_prisma_migrations` færsla fyrir `20261210082532_receipt_ai_controls`; engin ólokin/óafturkölluð Prisma migration færsla. Nýjasta Prisma-færsla er `20261006183000_add_document_review_content_revision`; nýjasta sýnda Supabase-færsla `20261121194235 / gloggt_bank_claim_v3_20261121`. Saga er því ekki samræmd öllum síðari handvirkum uppfærslum; ekki keyra allar repo-migrations. SHA256 fyrir AI-02 SQL: `36B153632A19663B2B5D8E481A817AFE3653984817FCA62E685D6906F9AED5E1`.
- **Viðhald/kyrrstaða:** opinber `https://www.gloggt.is/innskraning` sýndi venjulegt innskráningarform, ekki viðhald/503; engin innskráning framkvæmd. Vercel Firewall virkur, ein virk sérregla: `Block hosted dev-bridge diagnostics` / Deny. Engin AI-viðhaldsregla í reglulistanum. Enginn Pause/Resume-hluti sást í lesnum General-stillingum; ekki álykta af því að API-stýring sé ótiltæk. Nákvæm cron-/utanaðkomandi keyrslustaða og allar eldri útgáfuslóðir ekki fullstaðfestar.
- **Afmörkuð DB-skyndimynd kl. 08:51:12 UTC:** InsightProcessingItem: 135 COMPLETED, 1 FAILED, engin PENDING/PROCESSING eða önnur staða. Síðasta AiUsage `2026-12-09T10:11:05.364`; 0 færslur frá 11.12. Þetta sannar ekki að engin ósýnileg/hafin beiðni sé til staðar eða að gamlir keyrsluaðilar geti ekki ræst aftur. Engin viðskiptaskjöl eða frumtexti lesin.

### Stöðvun eldri keyrsluaðila — niðurstaða og næsta skref

- Kóði útgefins `e433526` lesinn beint úr Git: móttaka og Innsýn nota `after()`; worker keyrist einnig úr þjónsaðgerðum. `/api/insight/scheduler` tekur GET/POST með CRON_SECRET og `maxDuration=300`; `/api/insight/worker` tekur GET/POST með INSIGHT_WORKER_SECRET. Proxy undanskilur þessar tvær leiðir frá cookie-kröfu en leiðirnar hafa eigin leyndarmálsvörn. Enginn sameiginlegur viðhaldsrofi í yfirfarinni proxy/worker/scheduler-leið. Að loka aðeins innskráningu eða aðeins cron dugar ekki; OFF í nýju schema stöðvar ekki gamla kóðann.
- **Fýsileg leið til útfærsluáætlunar, ekki virkjuð:** Vercel WAF Deny-lokun sem nær yfir alla viðeigandi innganga (þjónsaðgerðir, móttöku, worker/scheduler), án undantekningar fyrir stjórnanda sem gæti ræst gamla AI-vinnu. Opinber skjöl staðfesta tafarlausa virkni án redeploy og að WAF geti stöðvað Vercel cron áður en function er kölluð: https://vercel.com/docs/vercel-firewall/vercel-waf/custom-rules . Staðfesta þarf raunverulegt umfang gagnvart öllum gömlum deployment-/branch-/custom-domain slóðum og mögulegum bypass áður en þessi leið telst örugg. Ekki prófa með gjaldskyldu AI-kalli.
- Vercel lýsir einnig Pause Project sem 503-lokun Production: https://vercel.com/docs/projects/managing-projects . Skjölin ein sanna hvorki stöðvun Preview/eldri slóða né afturköllun hafinnar AI-vinnu. Ekki velja Pause eitt og sér sem fullnægjandi tryggingu án þeirrar staðfestingar.
- Eftir samþykkta lokun þarf að stöðva/staðfesta alla ytri schedulera og sjálfstæða workera, staðfesta raunveruleg hýsingartímamörk fyrir allar AI-leiðir (300 sek. scheduler er ekki almenn sönnun), bíða eftir lokum hafinna beiðna/after-vinnu og sannreyna kyrrstöðu með runtime-logs og DB. Halda gömlum slóðum lokuðum eftir Promote; ekki opna þær aftur samhliða nýja OFF-kóðanum. Umhverfisbreyting ein á nýrri útgáfu er ekki afturvirk stöðvun gamalla eintaka.
- **Hindranir áður en afhending kemur til samþykktar:** fullsönnuð lokunar-/tæmingarleið og keyrsluaðilaskrá; full smíð nákvæms AI-02 source án veiktrar Preview-varnar; endurheimtanlegt afrit; afmörkuð ákvörðun um migration-sögu. Næsta framkvæmdarskref er að fullgera lokunaráætlun með slóðaskrá, cron/worker-uppruna, tímamörkum og mælanlegum opnunarskilyrðum. Engin Production-aðgerð heimiluð í þessari lotu.
- **Vinnutími:** fyrsta mæling **08:44:23 UTC**, rannsókn lokið **08:51:31 UTC**, **7 mín. 8 sek.**, með verkfærabið. Lokaskráning/diff-yfirferð bætist við og er mæld í lok lotu; ekki heildartími dags eða endurtalning fyrri vinnu. Vikukvóti ekki mælanlegur hér; engin ný áskrift, viðbótarkaup eða gjaldskyld AI-köll framkvæmd.

- **Lokamæling 13.12.:** skráning og `git diff --check` staðfest **08:52:26 UTC**, samtals **8 mín. 3 sek.** frá fyrstu mælingu, með verkfærabið, auk örstutts lokafrágangs. Ofangreindar 7:08 eru hluti þessarar heildar. Aðeins canonical vinnulógur breyttur; engin commit/push.

## 2026-12-11 — AI-02: eigandapróf lokið, rekjanleiki og afhendingarundirbúningur

- **Eigandastaðfesting:** aðalviðmót localhost:3126, fyrirtæki 20, aðskildir ADMIN-/bókaraaðgangar. OFF/skjal 40: **6.000 kr., 0,7 sek., 0 AI-köll**. OFF/skjal 41: **ófullnægjandi, 0,3 sek., 0 köll**. ASK án samþykkis: **0,2 sek., 0 köll**. ASK með samþykki: **0,3 sek., 1 hermt kall**. AUTO/nýtt `AI02-Eigandaprof-AUTO.pdf`, innra id **44**: **1,2 sek., 1 hermt kall**. Endurupphleðsla stöðvuð af tvítekningarvörn; engin sjálfvirk bókun. Þetta eru niðurstöður eiganda, ekki endurkeyrð próf aðstoðarmanns.
- **Skrifvarinn rekjanleiki staðfestur:** AUTO útgáfa 14 í AuditEvent **71**, kl. **09:30:59.420 UTC**; skjal 44 stofnað **09:41:14.540**; READ/RESPONSE **72** kl. **09:41:16.728**, `consentId=null`, sama policyVersion 14, bókari 17. AiUsage **6** kl. **09:41:16.764**, `RECEIPT_INGEST`, success, 0 kr. Diagnostic lok **09:41:16.798**, AI/READ, **1203 ms**, eitt kall og engin upphleðsla. Móttökuleiðin ræsir `analyzeReceiptWithAI` í `after()` og gögnin samræmast sjálfvirkum AUTO-lestri við móttöku sem eigandi lýsir. Audit eitt sér geymir ekki sérstakt heiti UI-kveikjunnar; niðurstaðan byggir á tímaröð, kóða og eigandastaðfestingu saman.
- **AI-Innsýn:** engin InsightProcessingItem fyrir 40/41/44, engin INSIGHT-heimild í AI-audit fyrir þau; AiUsage aðeins fyrir READ á 41/44, eitt á hvort. ASK/41 tengist samþykki **68** og RESPONSE **69**. Engin óheimil AI-Innsýn fannst í þessum gögnum. Staðbundin afleidd Innsýn getur verið til án AI. Model-heiti í AiUsage er beiðniheiti forritsins, ekki sönnun um ytra kall; keyrslan notar hermi. Afmarkaður gagnalestur varðveittur í hunsuðu `.scratch/ai02/owner-trace-20261211.json`.
- **Viðmótsábending leyst:** núverandi stilling úr fyrirliggjandi þjónslestri birtist sér í skjalasýn, ofan við „Síðasta lestrartilraun“, tíma og skýringu um að stillingabreyting endurlesi ekki skjal. Eldri OFF-staða heitir nú „AI var óvirkt við lestur“, einnig í vinnulista. Engin gögn, AI-stilling, heimild eða lestrarregla breytt vegna framsetningarinnar.
- **Nauðsynleg sannprófun:** afmarkað React-birtingarpróf með núverandi ASK og eldri OFF PASS; engin net-/AI-köll. TypeScript `--noEmit --incremental false` PASS og ESLint á breyttum viðmótsþætti PASS. PowerShell hafnaði npx-wrapper áður en próf hófust; sömu tól keyrð beint með node. `git diff --check` PASS. Fyrri samþykkispróf og eigandapróf ekki endurtekin; full Production-smíð ekki framkvæmd.
- **Afhending undirbúin:** `docs/afhending/GLOGGT-AI02-PRODUCTION-UNDIRBUNINGUR-2026-12-11.md` tilgreinir umfang, rekjanleika, eina migration, OFF sjálfgefið, preflight/migration-sögu, transaction, samræmda skiptingu vefþjóna/workera, sannprófun og örugga stöðvun. Lifandi Production-schema, smíð og afrit eru ekki staðfest í þessari lotu. Production bíður endanlegs samþykkis eiganda; engin migration, Promote, main-sameining eða gjaldskylt kall nú. SEC-01 og Olís-parser óhafin; öryggisskýrsla varðveitt.
- **Git og tími:** grunnur `3ca6eda` á `codex/ai-02-controls-diagnostics`; fyrri ócommit-aðar aðgangsleiðbeiningar teknar með í lokafrágang, ásamt tveimur afmörkuðum UI-skrám og afhendingarskjali. Óraktar óskyldar skrár/leyndarmál ekki tekin með. Upphaf **10:01:55 UTC**, niðurstöður/próf og diff-yfirferð **10:05:47 UTC**, **3 mín. 52 sek.** að þeim punkti; lokaskjölun og commit/push-bið fylgja í verklokasvari.

## 2026-12-11 — AI-02: ADMIN- og bókaraaðgangur fyrir eigandapróf

- Eigandi komst ekki í fyrirtækjastillingar með núverandi bókaralotu. Fyrirliggjandi ADMIN-prófanotandi **16** staðfestur virkur og staðbundið próflykilorð hans sannreynt með bcrypt-samanburði. Engin uppfærsla á ADMIN eða almennum heimildum.
- Fyrirliggjandi prófanotandi **17** hafði virka **BOOKKEEPER**-aðild og `canPrepareBookkeeping=true` hjá fyrirtæki **20**, en ekkert lykilorð. Aðeins lykilorðshash þessa gervinotanda var sett á einangraða grunninum `127.0.0.1:55434/gloggt_table_receipts_20261205`, með fyrirliggjandi staðbundnu próflykilorði. Hlutverk, aðild og heimildir óbreytt; engin skjöl eða AI-stilling endurstillt.
- Aðgangar og lykilorð í `.scratch/ai02/ADGANGAR.txt`; staðfest hunsuð í Git. ADMIN: `http://127.0.0.1:3126/stjornbord/fyrirtaeki/20`. Bókari: `http://127.0.0.1:3126/fylgiskjol`. Leiðbeiningar uppfærðar um útskráningu/innskráningu og aðskilda vafra eða InPrivate-glugga; venjulegir flipar deila lotu. Eftir vistun ADMIN endurhleður bókari síðuna og getur prófað ASK með núverandi undirbúningsheimild.
- Engin forritskóðabreyting, breyting almennra heimilda, Production-aðgerð, AI-kall eða endurtekning fyrri prófa. Öryggisskýrsla og fyrri AI-02-vinna varðveitt. Staðbundin undirbúningsskrift þurfti fyrirliggjandi DPAPI-aðgang utan sandkassa; engin leyndarmál prentuð í niðurstöður eða tekin í Git.
- Tími: undirbúningur um **08:35–08:37 UTC**, um **2 mínútur**; fyrsta varðveitta klukkumæling **08:35:37**, aðgangar staðfestir fyrir **08:36:48**. Git-grunnur `3ca6eda`; aðeins vinnulógur og eigandaprófsleiðbeiningar breyttar, án commit/push í þessari afmörkuðu aðgangslotu.

## 2026-12-11 — AI-02.1–AI-02.2: framhaldsstaðfesting og eigandapróf tilbúið

- **Framhald frá fyrirliggjandi stöðu:** HEAD `f2d88f9` á `codex/ai-02-controls-diagnostics`; staðbundin remote-vísun á sama commit. Main áfram `c7e49a8`. Innleiðing og áður ólokið samtímapróf voru þegar fullunnin, eins og færsla 10.12. og varðveitt `integration-result.json`, `browser-result.json` og `concurrency-result.json` staðfesta (öll PASS). Engin ný kóðabreyting nauðsynleg. Fyrri TypeScript-/lint-/aðgerðapróf standa samkvæmt færslunni; ekki endurkeyrð.
- **Lokið:** OFF/ASK/AUTO, þjónshliðarvarnir, lestrarskýringar, staðbundin migration, aðgreindur frumtexti/túlkun, vernd nýrri bókaravinnu og einangruð eigandaprófsgögn. Fyrri samtímaprófið er ekki lengur óafgreitt verkefni. Eftir stendur raunverulegt **eigandapróf** og síðan sérstök ákvörðun um Production; engin afhending eða migration á Production heimiluð hér.
- **Tiltækileiki staðfestur nú:** fyrirliggjandi aðalviðmót í C:\GLÖGGT svaraði HTTP 200 á `http://127.0.0.1:3126/innskraning` með innskráningarformi. Hermirinn á `http://127.0.0.1:54326/test/metrics` svaraði HTTP 200. Teljarar voru 1 hermd upphleðsla / 2 hermd svör frá fyrri vinnu, ekki ný köll þessarar lotu. Aðeins lesnar þessar tvær slóðir; engin skjalalestur, bókun eða endurkeyrsla samþykkisprófa. Fyrsta tilraun að tiltækileikaskrift stöðvaðist í staðbundinni gæsalappasetningu áður en HTTP-kall hófst; leiðrétt skrift stóðst.
- **Eigandapróf:** fylgja `docs/afhending/GLOGGT-AI02-EIGANDAPROF-2026-12-10.md`, fyrirtæki **20**, fyrirliggjandi gerviskjöl **40/41**, OFF sem undirbúin upphafsstilling. Stilling og ólesin gögn voru staðfest við afhendingu 10.12.; þau voru ekki endurstillt eða endurlesin nú. Aðgangsleiðbeiningar áfram í hunsuðu `.scratch/ai02/EIGANDAPROF.txt`. Öll AI-vinnsla þessa sérkeyrða localhost-þjóns fer í staðbundna hermingu; engin gjaldskyld köll framkvæmd.
- **Varðveisla og mörk:** öryggisskýrsla dagsins varðveitt óbreytt hér fyrir neðan. SEC-01, Olís-parser, PRINT-06 og önnur verkefni ekki hafin. Aðeins canonical vinnulógur breyttur í þessari lotu; óraktar skrár ekki teknar með í Git. Skjölun varðveitt í sérstöku commit á sömu þróunargrein; lokaauðkenni og push-staða fylgja verklokasvari. Main ekki sameinuð eða uppfærð.
- **Vinnutími:** upphaf mælt **08:23:14 UTC** 11.12.2026; yfirferð og tiltækileikastaðfesting lokið **08:24:11 UTC** (57 sek.). Skjölun og yfirferð Git-breytinga lokið **08:24:58 UTC**, samtals **1 mín. 44 sek.** að þeim punkti; commit/push-bið bætist við í verklokasvari. Fyrri AI-02-vinna og öryggisyfirferð eru ekki taldar aftur. `git diff --check` stóðst og aðeins canonical vinnulógur er í breytingasafninu.

## 2026-12-11 — Afmörkuð yfirferð innskráningaröryggis

- **Umfang:** skrifvarin kóðayfirferð; aðeins þessi færsla bætt við. Fyrri niðurstöður í `docs/KERFISUTTEKT-2026-10-06.md` (C1 og öryggiskafli), `docs/GLOGGT_ohad_heildaruttekt_2026-10-06.md`, sameiginlegri niðurstöðu 06.10. og canonical vinnulóg hafðar til hliðsjónar. Engin eldri próf endurtekin, engar innskráningartilraunir, Production-köll, gagnagrunnsfyrirspurnir, AI-köll eða kostnaður. Þetta er ekki heildaröryggisvottun eða ný rannsókn á hugsanlegu innbroti. Núverandi staðbundinn kóði yfirfarinn; ekki sjálfstætt staðfest að sérhver lína sé á virku Production.
- **Varðveisla:** vinnugrein `codex/ai-02-controls-diagnostics`, upphafsstaða `f2d88f9`; AI-02 óbreytt og bíður eigandaprófs/afhendingarákvörðunar. Órakta afhendingareintakið varðveitt. Engin greinaskipti, commit, push eða útgáfa í þessari lotu.

### Staðfestar niðurstöður úr kóða

| Svið | Fyrirliggjandi vörn | Það sem vantar / takmörkun |
| --- | --- | --- |
| Lykilorð | `userActions.ts` og `passwordActions.ts` vista bcrypt-hash með kostnaðarstuðli 12; lykilorð eru ekki vistuð sem endurkræf dulkóðun. Ný lykilorð þurfa minnst 10 stafi. Tilviljunarkennt tímabundið lykilorð og skylduskipti eru til staðar. | Tímabundið lykilorð er sent í tölvupósti. Aðgangsboð með skammlífum einnota hlekk væri betri næsta leið. Dulkóðun disks/afrita og flutningsstillingar hýsingar voru ekki sannreyndar hér. |
| Ítrekaðar tilraunir | Eigandi staðfestir Vercel-DDoS-vörn, sjá neðar. | `loginUser` hefur enga eigin tilraunateljara, bið eða takmörkun eftir reikningi/IP. Sama á við endurheimtarbeiðnir. `inactive` svar kemur fyrir lykilorðaprófun; aðgreind svör og mismunandi vinnsla geta gefið vísbendingar um skráða reikninga. Vercel-DDoS-vörn sannar ekki vörn gegn hægfara lykilorðagiskun. |
| Innskráningarskrá | `Session.createdAt` gefur stofnunartíma núverandi lotu. Almenn `AuditEvent`-tafla er til. | Innskráningarleiðin skráir ekki sérstaka árangurs-/villuatburði; útskráning eyðir lotu. Þetta er því ekki varanleg innskráningarsaga. `AuditEvent` krefst fyrirtækis og hentar ekki óbreytt fyrir óþekktan innskráningaraðila. |
| Lotur | 32 tilviljanabæti, 30 daga gildistími í DB, HttpOnly/SameSite=Lax og Secure í Production. `getRequestAuthContext` sannreynir gildistíma og virkan notanda á þjónshlið. Útskráning afturkallar núverandi lotu; óvirkjun notanda og venjuleg endurstilling lykilorðs afturkalla allar lotur. | Tákn geymt óhashað í Session. Enginn aðgerðaleysisfrestur eða lotuyfirlit/„loka öllum lotum“ fannst í yfirfarinni innskráningarútfærslu. `updateUserEmailAndResendAccess` breytir lykilorði án þess að afturkalla eldri lotur eða reset-tákn. Skylduskipti afturkalla aðrar lotur en halda núverandi tákni. |
| Endurheimt | Samræmt sent-svar, 32 tilviljanabæti, SHA-256 hash tákns í DB, einnar klukkustundar gildistími og `usedAt`. Fyrri ónotuð tákn felld niður við nýja beiðni. Endurstilling afturkallar lotur í sömu transaction og lykilorðsbreyting. | Athugun á `usedAt` fer fram fyrir transaction og síðari update notar aðeins id. Tvær samhliða beiðnir geta því báðar komist framhjá upphafsathugun; einnota notkun þarf skilyrt atómískt claim. Þetta er niðurstaða kóðalesturs, ekki nýtt árásarpróf. Tímasvör eru ekki jöfnuð og tilraunatakmörkun vantar. |
| Aðgangur/fyrirtæki | Sameiginlegt `access-control.ts`, virk UserCompany-aðild, aðgerðarheimildir og hörð VIEWER-lesvörn. ADMIN hefur víðtækan aðgang. Tilvist cookie í proxy er aðeins fyrsta hlið; raunveruleg staðfesting er á þjónshlið. | `mustChangePassword` er stöðvað í layout, en sameiginlegt auth-context útilokar ekki slíkan notanda frá actions. Færa þarf þá skyldu í sameiginlega þjónshliðarvörn. Ekki staðfest að allar einingar noti réttar varnir; engin ný heildarheimildaúttekt gerð. |
| TOTP / stjórnborð | Núverandi notenda-, lotu- og ADMIN-kerfi getur verið grunnur. | Engin TOTP-skráning, TOTP-staðfesting eða endurheimtarkóðakerfi fannst í innskráningarleið/schema. Ekkert sérstakt yfirlit innskráningaröryggis/umferðar fannst í yfirförnu stjórnborði. |

**Eldri niðurstöður ekki endurmerktar sem núverandi gallar:** C1 frá 06.10. nefndi `addDetectedDocumentEntry`, `deleteDetectedDocumentEntry`, `deleteReceipt`, `approveManualReceipt` og `createVatPeriod`. Afmarkaður samanburður sýnir nú aðgerðarheimild og fyrirtækisskorðun við þessar aðgerðir. Eldri niðurstaða um þessar tilteknu gloppur er því ekki færð óbreytt fram. Engin eldri samþykkispróf endurtekin. Fyrri stefna í vinnulóg um samþykktan, tímabundinn og rekjanlegan stuðningsaðgang stendur; núverandi `setActiveUser` sannreynir raunverulegan ADMIN en sýnir ekki slíkt samþykkis-/tímatakmarkaferli eða eigin audit-skráningu.

**Kóðatilvísanir:** `app/actions/userActions.ts:126` (endursending), `:184` (óvirkjun), `:390` (impersonation), `:531` (innskráning), `:702` (útskráning); `app/actions/passwordActions.ts:11`, `:118`, `:178`; `lib/core/request-context.ts:23`; `lib/core/access-control.ts:55`; `app/layout.tsx:92`; `prisma/schema.prisma:680`, `:1476`, `:3715`. Tilvísanir miðast við yfirfarna vinnugrein.

### Staðfestingar eiganda 10.–11.12.2026

- Vercel greindi sjálfvirka umferð sem leitaði að viðkvæmum kerfisskrám og DDoS-vörn Vercel brást við.
- Engin staðfest merki um innbrot fundust í þeirri afmörkuðu athugun. Þetta jafngildir ekki sönnun um að innbrot hafi aldrei átt sér stað.
- Google Authenticator virkjaður á Vercel-reikningi eiganda **11.12.2026**. Vercel Security Dashboard sýnir **“All recommended protections in place”**. Enginn aukinn áskriftarkostnaður.
- Þetta eru staðfestingar eiganda, ekki nýjar athuganir aðstoðarmanns í Vercel. MFA á Vercel-reikningi verndar ekki sjálfkrafa notendainnskráningu GLÖGGT.
- Git-yfirlit sýndi órakta textaskrá í verkefnisrót með heiti sem vísar til Vercel-endurheimtarkóða. Innihald hennar var **ekki opnað**, ekki tekið í Git og ekki breytt. Ráðlegging: eigandi varðveiti kóða í öruggri geymslu utan verkefnis og tryggi að þeir fari ekki í Git. Skráarnafnið eitt sannar ekki innihald eða leka.

### Tillaga að forgangsröð — engin framkvæmd heimiluð með þessari skráningu

1. **Brýnt:** tryggja örugga geymslu endurheimtarkóða; loka gloppum í afturköllun við endursendingu aðgangs, samhliða reset-notkun og þjónshliðarvörn skylduskipta. Bæta sameiginlegri, varanlegri tilraunatakmörkun fyrir innskráningu og endurheimt, eftir reikningi og uppruna, með tímabundinni bið og öruggri endurtilraun. Samræma ytri villusvör. Sjá [OWASP Authentication](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html) og [Forgot Password](https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html).
2. **Næsti afmarkaði áfangi:** TOTP samhæft Google Authenticator, **skyldubundið ADMIN, valkvætt öðrum**. Staðfesta uppsetningu með kóða; engin fullgild lota fyrr en báðir þættir standast. Dulkóða TOTP-fræ með lykli aðskildum frá DB, takmarka tilraunir og hafna endurnotkun sama tímakóða. Gefa einnota endurheimtarkóða, varðveita aðeins hash þeirra, sýna einu sinni og krefjast öruggrar varðveislu. Endurheimt án kóða krefjist skjalfestrar auðkennisstaðfestingar, rekjanleika og afturköllunar eldri þátta/lota; venjulegur password-reset má ekki slökkva á MFA. Endurstaðfesting fyrir breytingu/afvirkjun MFA. TOTP krefst ekki SMS-gjalda en þarf þróun og örugga lyklavörslu; engin ný áskrift valin. Sjá [OWASP MFA](https://cheatsheetseries.owasp.org/cheatsheets/Multifactor_Authentication_Cheat_Sheet.html).
3. **Rekjanleiki og yfirlit:** sérstök kerfisbundin öryggisatburðaskrá fyrir heppnaðar/misheppnaðar innskráningar, takmarkanir, reset, MFA, lotuafturköllun og ADMIN-stuðningsaðgang. Skrá tíma, raunverulegan actor, niðurstöðu og lágmarks upprunaupplýsingar; aldrei lykilorð, session/reset-tákn eða TOTP-fræ/kóða. ADMIN-yfirlit með talningum, frávikum og virkum lotum; setja varðveislutíma og aðgangsreglur. Nota núverandi Vercel-yfirlit fyrir jaðarumferð/DDoS samhliða; aðgangur að API/útflutningi innan núverandi áskriftar er óstaðfestur og ekki forsenda fyrsta áfanga.

- **Vinnutími:** 11.12.2026 **07:33:06–07:37:12 UTC**, **4 mín. 6 sek.** að lokinni skráningu og diff-staðfestingu, auk fáeinna sekúndna í lokafrágang. Tíminn nær yfir kóðalestur, samanburð heimilda og skráningu, ekki fyrri AI-02-vinnu. `git diff --check` stóðst; eina rekta skráin sem breyttist er canonical vinnulógur. HEAD áfram `f2d88f9`.

## 2026-12-10 — AI-02.1–AI-02.2: AI-stýring, lestrarskýring og localhost-eigandapróf

- **Heimild og grein:** eigandi samþykkti tillöguna frá 10.12., OFF/ASK/AUTO, OFF fyrir núverandi og ný fyrirtæki, þrjá schema-reiti og migration á einangruðum þróunargrunni. Unnið frá `c7e49a8` á `codex/ai-02-controls-diagnostics`. Main og Production ekki uppfærð. Fyrirliggjandi breytingar varðveittar við framhald eftir notkunarmörk; verkefnið ekki endurræst.
- **Stýring:** núverandi ADMIN-stillingasíða geymir `receiptAiMode` og hækkandi `receiptAiPolicyVersion`; breytingar skráðar í AuditEvent. OFF er gagnagrunnssjálfgefið, vöntun stillingar heimilar ekki AI. ASK krefst sérstakrar ákvörðunar bókara fyrir eitt skjal og einn tilgang; venjulegur Lesa/hóplestur heimilar ekki AI. AUTO notar staðbundna leið fyrst. Handskráning, bókun, afstemming og staðbundin afleidd Innsýn haldast virk með fyrirliggjandi heimildum.
- **Þjónsvörn:** móttaka/einstaklingslestur/hóplestur/endurlestur nýta sameiginlega vörn fyrir bæði `files.create` og `responses.create`; sama vörn í Innsýn, biðvinnu og worker. Fyrirtækjaröðulæsing samræmir stefnubreytingu og heimild til upphafs hverrar ytri aðgerðar. Endurathugar notanda, fyrirtæki, frumgagnahash og stefnuútgáfu. ASK-samþykki er tilgangsbundið, tímabundið (30 mín.), ekki endurnýtanlegt og felur ekki í sér heimild fyrir dýpri Innsýn. Worker-tilraun hefur stöðugt auðkenni svo endurheimt hennar geti ekki sjálfkrafa endursent sama ytra kall. OFF stöðvar nýjar aðgerðir; þegar heimiluð aðgerð getur lokið og kostað.
- **Vinna bókara vernduð:** lestur geymir viðmið um fyrri bókaravinnu og ber saman í vistunarfærslu undir fyrirliggjandi fyrirtækjalæsingu; breyting eða útrunnin/lost lestrarlæsing stöðvar vistun. Innsýn ber einnig saman áður en hún vistar afleidda greiningu. Sýnileg skýring á stöðvuðu AI-samþykki greinir það frá OFF. Staðbundin Innsýn er sérstaklega varðveitt þegar sjálfvirk dýpri AI-vinnsla er stöðvuð.
- **Lestrargögn:** nýtt `Receipt.readingDiagnostic` varðveitir stöðu síðustu tilraunar, aðferð, snið, ástæðukóða, fundin atriði, tíma og fjölda AI-kalla/upphleðslna. Ekkert ytra kall gefur 0 kr.; mögulegur kostnaður eftir óstaðfest svar er ekki sýndur sem 0. Frumtexti úr PDF er aðskilinn frá AI-samantekt/túlkun, birtur sem texti með venjulegum skjalheimildum. Fundin gögn, sannprófun lestrarsniðs og staðfesting bókara eru aðgreind. 94% AI-öryggi jafngildir ekki staðfestri fjárhæð.
- **Ástæður og umfang:** núverandi einsíðna lesari skilar raunverulegri höfnun vegna hauss, lína eða VSK án þess að breyta lestrarreglum. Ef önnur leið skilar ekki nánari ástæðu er það sagt skýrt, ekki ágiskað. Olís-dálkalesari var ekki hafinn. Banka-AI, reikningslyklatillögur, Work10-þýðingar, PRINT-06 og hliðarverkefni eru utan breytingarinnar.
- **Vinnulisti:** tímastimpill, OCR-öryggistala, villutexti og diagnostic ein sér teljast ekki varanleg lestrarniðurstaða. Gildar eldri scalar-niðurstöður, greind undirskjöl, drög og lokastaða verja gegn hópendurlestri. Ófullnægjandi/ólesin gögn haldast sýnileg einu sinni, með ástæðu; metadata-vistun lætur þau ekki detta úr röð. Eldri niðurstaða án undirskjals sýnir merchantName/aiAmount í lista þegar til staðar. Enginn almennur endurlestur eða gagnabakfylling.
- **Migration:** `prisma/migrations/20261210082532_receipt_ai_controls/migration.sql`, mynduð með Prisma schema-diff, bætir við aðeins enum og samþykktu þremur reitum. Keyrð atomískt með `ON_ERROR_STOP` í staðbundnum PostgreSQL-grunni `127.0.0.1:55434/gloggt_table_receipts_20261205`. Staðfest með raunverulegum Prisma-köllum, m.a. sjálfgefnu OFF. Engin Production-tenging, migration, Storage- eða umhverfisbreyting framkvæmd. Núverandi aðgangs-/RLS-reglum ekki breytt. Supabase-leiðbeiningar og núverandi Next Server Actions/custom-server leiðbeiningar lesnar; fyrirliggjandi Prisma-ferli endurnýtt.
- **Samþykkispróf PASS:** `ai-controls.integration.cjs` prófaði raunverulegan þjónskjarna/Prisma með gervigögnum og hermdum API-jaðri: OFF án API-lykils, ASK/sérheimild, endurnotkun, tilgangur, fyrirtækja-/hlutverkamörk, breytt frumskjal, OFF milli upload/response og samtímis stefnubreytingu, óvirkt biðverk án síendurtekningar og ósamkvæm eldri lestrarstaða. Engin AI-notkun eða bókun í þessum prófum.
- **Raunverulegt localhost-viðmót PASS:** `ai-controls.browser.cjs` prófaði stillingar, staðbundinn lestur, OFF/ASK/AUTO, sérstakt samþykki, frumtexta/samantekt, hermda þjónsvillu og einstaka birtingu vinnulista. Þrjú hermd responses-köll á localhost, 0 ytri köll/raunkostnaður; engin sjálfvirk samþykkt eða bókun. Ekki endurtekið eftir framhald nema ný afmörkuð próf hér að neðan.
- **Ólokið samtímapróf lokið PASS við framhald:** `ai-controls-concurrency.browser.cjs` seinkaði hermdu AI-svari og breytti handvirkri vinnu í millitíðinni; nýrri lýsing/fjárhæð varðveitt, AI yfirskrifaði ekki. Gilt PDF án textalags gaf 0 upload/0 response í OFF; í ASK, eftir samþykki, eina hermda upphleðslu og eitt hermt svar. Frumgögn voru eingöngu gervigögn. OFF endurstillt eftir próf. Fyrri keyrslubeiðni hófst ekki vegna notkunarmarka í sjálfvirkri samþykkisrýni; hún var endurtekin samkvæmt fyrirmælum eiganda þegar hægt var.
- **Önnur lokasannprófun:** 8/8 markviss lestraraðgerðapróf, þar með talið nýtt BLOCKED-tilvik, og nýtt próf á áframhaldandi staðbundinni Innsýn PASS. TypeScript `--noEmit --incremental false` PASS eftir síðustu kóðabreytingu. Markviss ESLint á nýjum/breyttum kjarnaskrám, viðmótsþætti og prófum án villna; fyrri `insightActions.ts` hefur fjórar ónotaðar hjálparviðvaranir. Ekki fullyrt að heildar-ESLint sé hreint. `git diff --check` staðfest í frágangi. Full Production-smíð ekki keyrð. Next-dev sýndi fyrri unpdf import.meta-viðvörun, pg samhliða-query deprecation og stream-closed við hröð síðuskipti; þetta felldu ekki samþykkisprófin og eru ekki fullyrt lagfærð.
- **Til eigandaprófunar:** aðalkerfið keyrir á `http://127.0.0.1:3126`, fyrirtæki **20**, með staðbundinni AI-/Storage-hermingu á `127.0.0.1:54326`. Engin ný prufusíða. Tvö óunnin gerviskjöl **40/41** varðveitt fyrir eiganda. Nýja staðbundna ADMIN-innskráningin var prófuð með raunverulegu innskráningarformi, OFF og tvö óunnin skjöl staðfest án lestrar þeirra. Aðgangur í hunsuðu `.scratch/ai02/EIGANDAPROF.txt`; almennar leiðbeiningar í `docs/afhending/GLOGGT-AI02-EIGANDAPROF-2026-12-10.md`. Prófunarskrár/niðurstöður og skjámyndir í `.scratch/ai02/`; engin leyndarmál í Git.
- **Afhendingarmörk:** engin Production-afhending, gjaldskyld AI-köll eða endurlestur raunskjala. Eigandapróf og sérstakt Production-samþykki eftir. Rofinn verndar ekki gamlan kóða: síðar þarf að samræma vefþjóna og workera við migration og banna afturköllun í óvarða útgáfu meðan OFF er lofað. Fimm mínútna lestrarlæsing og vafrahópur haldast; engin ný varanleg biðröð.
- **Tími:** upphaf fyrri lotu mælt **08:25:32 UTC**; síðasti varðveitti skrifpunktur fyrir stöðvun **08:46:32 UTC**, um **21 mínúta** með verkfærabið. Framhald hófst mælt **18:41:37 UTC**, lokapróf/rauninnskráning staðfest **18:46:49 UTC**, **5 mín. 12 sek.** að þeim punkti. Biðin milli lota er ekki vinnutími. Skjölun/Git-frágangur fylgir; lokamæling og commit/push fylgja verklokasvari. Samhljóða afhendingareintak `docs/GLOGGT-AFHENDING-2026-12-09.md` varðveitt ósnert utan Git.

## 2026-12-10 — AI-01 Production-frágangur og raunpróf 09.12.

- Heimildir: `docs/afhending/GLOGGT-AFHENDING-2026-12-09.md` og ný staðfesting eiganda 10.12. Skýrslan frá 09.12. varðveitt óbreytt og tekin í Git. Samhljóða eintak í `docs/GLOGGT-AFHENDING-2026-12-09.md` lá einnig utan Git við upphaf; það er varðveitt ósnert og ekki gert að annarri canonical skýrslu.
- **AI-01 Production staðfest samkvæmt afhendingu eiganda:** kóðacommit `e433526`, Ready, smíð 1:53, Promote um 10:09 þann 09.12. Þetta uppfærir eldri þróunarfærslu sem sagði enga Production-afhendingu. Engin ný lifandi Vercel-athugun, smíð eða Promote hér.
- **Raunpróf AI-01:** tvö skjöl (#354/#355) lesin, ólesnum fækkaði 31→29, framvinda 2/2 og 0 þarfnast athugunar. Bæði fóru í AI-fallback. Inntak 12.361/12.298 token samanborið við um 16.738 áður, um 26% fækkun. Kostnaður þessara tveggja 18,56 kr.; birt dagsheild þá 67,18 kr. fyrir 6 köll. Þetta er söguleg skjámæling, ekki staðfest lokakostnaðarstaða dagsins eða sönnun almenns sparnaðar. Sjálfstæður lestur raunverulegs Olís-sniðs er óleystur; nákvæm fyrsta höfnun parsers ekki mæld. Enginn endurlestur #350–355 eða annarra raunskjala.
- **Viðbótarraunpróf eiganda 09.12.:** frumskjal merkt **467** er varðveitt undir fylgiskjali **477**. AI las staðgreiðslu **51.508 kr.** í stað **53.508 kr.**, þrátt fyrir birt **94% öryggi**. Leiðrétting var bókuð með handskráningu **nr. 666**, **D2550/K2000, 2.000 kr.** Þetta eru staðfestingar eiganda, ekki ný gagnagrunnsskoðun eða bókun aðstoðarmanns. Auðkennin eru varðveitt eins og eigandi gaf þau, ekki túlkuð sem Receipt-id.
- **Handskráning án viðhengis** staðfest í raunvinnslu. Innra fylgiskjal útprentað og komið í pappírsmöppu. Ekki stofna aðra leiðréttingu eða endurvinna frumskjalið. AI-öryggistala er ekki sannprófun fjárhæðar; bókarinn ræður.
- **Framtíðarverkefni PRINT-06 — prenta innra fylgiskjal beint úr handskráningu:** endurnýta núverandi prentbúnað og vistaða bókun, sýna númer/dagsetningu/texta og debet-/kreditlínur, einnig án viðhengis. Samþykkisviðmið: prentun samsvari staðfestri handskráningu, virði fyrirtækjaaðgang og breyti hvorki bókun né stofni nýtt fylgiskjal. Skráð framtíðarverkefni, ekki hafin kóðun.
- **Git-frágangur:** upphafsúttekt einu sinni: AI-01 vinnugrein og origin á `e433526`, main og origin/main á `0708dd9`, engar staged/unstaged breytingar; aðeins tvö samhljóða afhendingarskjöl untracked. Remote sótt einu sinni og main-forfaðir staðfestur fyrir fast-forward. Þessi skjölun fer í sérstakt commit á AI-01 grein, síðan fast-forward main og push án force-push. Enginn nýr forritakóði fylgir; endanlegt auðkenni og niðurstaða koma í verklokasvar. Push getur ræst sjálfvirka Vercel-smíð; engin er sérstaklega virkjuð.
- **Afmörkun:** engin eldri próf endurkeyrð, engin raunskjöl lesin, engin gjaldskyld AI-köll og engar schema-, bókhalds-, Storage- eða Production-breytingar. AI-02.1–.2 útfærslutillaga kemur eftir þennan frágang; framkvæmd og schema bíða sérstaks samþykkis samkvæmt afhendingu.
- **Frágangur staðfestur:** skjölunarcommit `620d538` push-að á AI-01 grein og main fast-forward-að/push-að að sama commit án árekstra. Kóði main samsvarar útgefnu `e433526`; engin ný kóðabreyting. Fyrri OCR-01 framhaldsvinna er þegar leyst af `ea3bab3` og afhent samkvæmt skýrslunni, ekki endurtekin nú.
- **AI-02.1–.2 tillaga:** `docs/afhending/GLOGGT-AI-02-1-2-TILLAGA-2026-12-10.md` kortleggur móttöku/lestur, AI-upphleðslu/responses og Innsýn/worker, leggur til OFF/ASK/AUTO, þrjá afmarkaða schema-reiti og OFF sem sjálfgefið gildi til samþykktar. Skýrir varðveislu gagna, stöður, samtímavinnslu, tímastimpils-/hlutagagnagildrur og mock-próf. Aðrar AI-leiðir sérstaklega utan umfangs. Engin kóðun, migration eða ný þróunargrein hafin. Framkvæmd/schema þarf samþykki eiganda samkvæmt afhendingu; Production sérstaklega.
- **Tími:** fyrsti mældi klukkupunktur 10.12.2026 **08:07:10 UTC**, tillaga vistuð **08:11:47 UTC**, **4 mín. 37 sek.** liðnar með verkfærabið. Síðasti Git-frágangur kemur á eftir; heildarliðinn tími verður tilgreindur í verklokasvari. Eldri vinnulotur ekki taldar með.

## 2026-12-09 — AI-01: örugg einsíðna POS-lesleið og samhengissíun

- **Aðgreining verkefna staðfest áður en AI-01 hélt áfram:** virk grein `codex/ai-01-reading-cost`; `main`, `origin/main`, `codex/ocr-01-batch-reading` og upphaf AI-01 stóðu öll á `0708dd9`. Remote GitHub staðfesti `main` og OCR-grein á sama commit. OCR-01 skjölunarcommit `0708dd9` var því þegar komið inn og fast-forward-að; engin OCR-breyting fór í AI-01 vinnuna. Við upphaf var eingöngu `lib/receipts/ingestion.ts` unstaged og ekkert staged. Fyrirliggjandi breyting var varðveitt.
- **Rót AI-kostnaðar:** hefðbundna POS-safnskjalaleiðin krefst minnst tveggja PDF-síðna. Einsíðna kvittanir með skýrum POS-merkjum fóru því í AI-fallback þótt hægt væri að sannreyna þær úr frumtexta. Núverandi heuristic vörulínulesari gat jafnframt skilað tvítekinni/ófullkominni línu og misst af einingarverði.
- **Afmörkuð deterministic-leið:** nýtt `LABELED_POS_RECEIPT_V1` snið les eina textalagða PDF-síðu aðeins þegar kvittunarnúmer, dagsetning, söluaðili, heild og tafla með vöru, magni, verði og samtölu eru skýr. Línur halda lýsingu, magni (þar með talið þremur aukastöfum), einingu, einingarverði og línusamtölu. Hver lína þarf að stemma við magn × einingarverð og samanlagðar línur við prentaða heild. Engar bókunarfærslur eða reikningslyklar eru búnir til.
- **VSK og fail-closed:** prentuð VSK-sundurliðun er aðeins tekin með þegar fyrirliggjandi VSK-lesari finnur hana, netta upphæð og skatt samtals stemma við heild og hlutfall stenst sannprófun. Staðlaður samantektartexti varðveitir niðurstöðuna fyrir núverandi `readConfirmedVatBasis`. Ef línur, samtölur eða VSK eru ófullnægjandi/ósamræmanleg fer skjalið áfram í AI-fallback; ekkert er giskað. Endurlestur línuupplýsinga styður nýja sniðauðkennið.
- **Samhengissíun fyrir AI-fallback:** staðfest lán, skírteini og tryggingafakta, bókunarmynstur og yfirfarin dæmi eru áfram bundin við sama fyrirtæki. Með læsilegum frumtexta fara aðeins lán/tryggingagögn með viðeigandi merki eða auðkenni, mynstur sem passa seljanda/vöru/samhengi og dæmi sama seljanda í promptinn. Virkur reikningslykill helst allur með svo AI fái gilda bókunarvalkosti. Þegar frumtexti vantar er fyrra samhengi varðveitt í stað áhættusamrar útilokunar. Prompt-fótspor skráir aðeins stafi, bæti og fjölda samhengisfærslna, ekki innihald.
- **Markviss próf: PASS, 12/12.** Tilbúin einnar síðu kvittun stenst án AI; þrjár einangraðar gervikvittanir skiluðu 6.000, 4.500 og 3.000 kr. deterministic án AI-kalla. Staðfest voru vörulýsingar, magn, L/stk-einingar, einingarverð, línusummur, heildarsumma, 24% VSK, dálkar í öfugri röð, magntala með þremur aukastöfum og endurlestur línugagna. Mismunandi línu-/heildarfjárhæð, ólæsileg VSK-sundurliðun, ósamræmt VSK-hlutfall og fleiri en ein kvittun á síðu falla til baka. Samhengispróf með gervigögnum hélt 1/40 mynstrum og 1/12 yfirförnum dæmum, en útilokaði 0/80 óviðkomandi tryggingafakta og 0/2 óviðkomandi lán.
- **Kostnaður og mælingar:** engin gjaldskyld AI-köll, raunveruleg fylgiskjöl eða Production-gögn voru notuð; kostnaður þessara prófa **0 kr.** Eigandamæld grunnlína er áfram fjögur GPT-5.6 köll, 16.731–16.738 inntakstoken hvert, cache 0/0/10.020/10.020 og samtals 48,62 kr. Stöðuga fyrirmælaforskeytið (28.641 stafur) var ekki stytt til að verja gæði; nákvæm token-sundurliðun þess og frumtexta er ekki tiltæk. Nýja fótsporsskráningin mælir stærð texta/samhengis og miðla í framtíðarköllum. Raunveruleg Olís-skjöl voru ekki tiltæk, svo enginn sparnaður eða gæði á Production-skjölunum eru fullyrt.
- **Sannprófun:** `tsc --noEmit --incremental false` PASS; markviss próf PASS; `git diff --check` PASS; ESLint á nýju samhengis-/POS-prófunarskránum PASS. ESLint á breyttum eldri skrám hefur 10 `no-explicit-any` villur í `receiptActions.ts`, eina `prefer-const` villu í `ingestion.ts` og tvær viðvaranir. Sama niðurstaða fékkst með ESLint á óbreyttum skrám úr grunncommit `0708dd9`; þetta eru því fyrirliggjandi atriði, ekki nýjar villur AI-01.
- Engin schema-, gagnagrunns-, öryggis- eða bókunarferlisbreyting. Engin Production-afhending.
- **Tími:** upphaf staðfest 09.12.2026 kl. 09:27:15 UTC; lokaprófanir og lint skráð 09:54:22 UTC, **27 mínútur og 7 sekúndur liðnar** með verkfæra- og prófunarbið. Git-commit/push-frágangur er eftir og ekki talinn í mælinguna.

## 2026-12-09 — OCR-01 Production-afhending staðfest af eiganda

- Eigandi staðfesti að commit `ea3bab3` hafi verið sett í Production. Engin ný bygging, Promote eða önnur Production-aðgerð var framkvæmd hér.
- Raunpróf eiganda hjá Sturlu: 3 af 3 fylgiskjöl lesin; engar lestrarvillur tilkynntar; ólesnum skjölum fækkaði úr 34 í 31; engin sjálfvirk bókun.
- Fyrri takmörkun stendur: Prisma-regression-prófið á einangraða gagnagrunninum var ekki keyrt þar sem örugg tenging var ekki tiltæk. Prófið var ekki endurtekið; engin lykilorð eða heimildir voru sótt eða breytt.
- OCR-01 samræming fer fram með fast-forward á feature-grein og `main`; engum öðrum breytingum er yfirskrifað. Engin sérstök `develop`/`development` grein er til staðar í staðbundnum eða remote branch-lista.
- **Tími:** upphaf 09:06:18 UTC; staðfest klukka 09:07:57 UTC, 1 mínúta og 39 sekúndur liðnar að þeim punkti með verkfæra-/skoðunarbið. Git-samræming og AI-01 vinna eru ekki taldar inn í þessa mælingu.

## 2026-12-09 — OCR-01: ósamræmi „þegar-lesið.pdf“ rakið til prófunargagna

- Eigandi sá „Ólesið fylgiskjal“, óþekkta dagsetningu og 0 kr. í vinnulista en Nova hf., 31.07.2026, 6.779 kr., OCR01-F og 98% í opnu skjali. Rannsakað á einangruðu localhost, fyrirtæki 18, fylgiskjali 28; engin Production-vinna.
- **Rót ósamræmis:** fyrri prófunargögn höfðu `lastAnalyzedAt` en enga greinda niðurstöðu, og `unreadReceiptWhere` notaði tímastimpilinn einn sem fullnaðarskilyrði. Því féll færslan út úr hóplestri en féll inn í hefðbundna handvirka listann sem „Ólesið fylgiskjal“, 0 kr. og óþekkta dagsetningu. Opna fylgiskjalið hafði hins vegar rétta vistuðu niðurstöðu. `processingVersion` er sett við móttöku skjals og sannar ekki að lestur hafi lokið.
- Við rannsókn var raunveruleg niðurstaða þegar vistuð kl. 08:16:51 UTC: `merchantName=Nova hf`, `aiDate=2026-07-31`, `aiAmount=6779`, `documentCount=1`, greint undirskjal 80 með sömu gildum. Enginn endurlestur var ræstur í rannsókninni. Ekki fullyrt út frá þessu hvaða smellur á undan rannsókninni ræsti lesturinn.
- **Afmörkuð lagfæring:** sameiginlega batch-viðmiðið tekur nú aftur inn færslu með `lastAnalyzedAt` aðeins ef öll varanleg lestrargögn eru enn tóm. Vistunargögn, greind skjöl og bókunarlínur halda áfram að útiloka endurlestur, þannig að gild fyrri niðurstaða er varðveitt. Ólesin auðkenni eru enn tekin úr handvirka listanum með `unreadIds`, svo hlutafærsla birtist aðeins í lestrarhlutanum. Engin breyting á lestrarvél, bókhaldsreglum, heimildum eða Production-gögnum.
- **Tvöföld birting:** ólesin auðkenni eru þegar síuð úr almenna listanum á `/fylgiskjol`. Skrifvarið localhost-próf staðfesti að ólesið/bilað skjal 26 birtist aðeins einu sinni, í lestrarhlutanum. Niðurstöðusamantekt nýliðinnar lestrarlotu getur einnig haft tengil á unnið skjal; það er lotuniðurstaða, ekki önnur ólesin vinnuröð.
- **Staðfesting:** áður keyrt `scripts/local-testing/ocr-worklist.browser.cjs` PASS á fyrirtæki 18/fylgiskjali 28: Nova hf., 31.7.2026, 6.779 kr., OCR01-F og 98%; enginn lestrar-, endurtilraunar-, samþykktar- eða bókunarhnappur notaður. Nýja markvissa einingaprófið staðfestir 8/8 (`lib/receipts/unread-reading.test.ts`); TypeScript, ESLint á breyttum skrám og `git diff --check` PASS. Sjö fyrri OCR-01 aðgerðapróf voru ekki endurtekin.
- **Óframkvæmt staðbundið DB-próf:** sérstök gervigagnaskrift var útbúin til að staðfesta með Prisma að tímastimpill-án-niðurstöðu verði í batch-lista, að vistað OCR haldist utan hans og að færsla tvílistist ekki. Keyrsla var ekki möguleg án núverandi `DATABASE_URL` í PowerShell-ferlinu. Engin lykilorð voru sótt/dekóðuð og engar heimildir eða öryggisstillingar breyttar. Skriftin er varðveitt en ekki keyrð; samþættingarstaðfesting með Prisma bíður aðgangs að fyrirliggjandi öruggri tengingu.
- **Tími:** upphaf þessarar lotu 08:25:28 UTC; staðfest klukka 08:38:31 UTC, 13 mínútur og 3 sekúndur liðnar að þeim punkti með verkfæra-/prófunarbið. Git-frágangur er eftir og ekki talinn inn í mælinguna. Production er óbreytt.

## 2026-12-09 — OCR-01: einstaklingslestur og stýrður hóplestur ólesinna fylgiskjala

- Samþykkt þróunarverkefni eiganda 09.12.2026. Upphaf staðfest á hreinni main `4c49f55`, eftir UI-01 kóðacommit `726a16d` og Production-staðfestingu þess í þessari skrá. Unnið á afmarkaðri grein `codex/ocr-01-batch-reading`; UI-01 var þegar lokið og ekki endurunnið.
- Á núverandi `/fylgiskjol` (Óunnin fylgiskjöl) er nú kafli fyrir ólesin PDF-/myndafylgiskjöl: „Lesa“ við hvert skjal, valreitir, „Lesa valin skjöl“ og „Lesa öll ólesin“. Upprunalegt skráarheiti birtist án tímastimpils sem núverandi upphleðsluferli bætir framan við nafnið. Eldri yfirferðar-/bókunarlistar og töfluyfirferð haldast; engin ný prufusíða.
- Hópur er myndaður úr þjónsstaðfestri stöðu virks fyrirtækis við upphaf. Eitt skjal er unnið í einu; ný innkomin skjöl eru ekki sjálfkrafa bætt við virka lotu. Sýndur er virkur lestur, fjöldi lesinna/afgreiddra skjala, framvinda og niðurstaða hvers skjals með tengli. Bilun eins skjals stöðvar ekki næsta skjal. „Stöðva eftir þetta skjal“ stöðvar framhaldið án þess að afbóka eða afturkalla núverandi lestur.
- Fyrirliggjandi lestrarvél, deterministic frumgagnalestur, AI-fallback, bókunartillögur og tvítekningarvarnir eru endurnýtt. Sameiginlega `analysisLeaseUntil`-læsingin er notuð; ólesin staða er endurstaðfest EFTIR að læsing næst. `lastAnalyzedAt` ásamt vistuðum lestrargögnum, tilvist greindra skjala, draga/bókunarlína, lokastaða og frumskjalstegund útiloka endurlestur úr þessari leið. Tímastimpill án lestrargagna telst ófullkomin færsla og fer í ólesna biðröð. Meðvitaður endurlestur í einstöku fylgiskjali er aðskilin fyrirliggjandi aðgerð.
- Þjónninn staðfestir undirbúningsheimild og virkt fyrirtæki bæði við hópval og hvert einstakt skjal. Auðkenni úr öðru fyrirtæki er hafnað; fyrirtækjaskipti eru ekki túlkuð sem heimild til að flytja hóp milli fyrirtækja. Lesaðgangur einn sýnir ekki lestrarhnappa. Engin breyting á heimildareglum, bókhaldsreglum, Prisma-schema, safnútgáfum eða UI-01 sameiginlega búnaðinum.
- Lestri lokið merkir ekki samþykkt eða bókun. Mögulegt tvírit, ófullnægjandi niðurstaða eða misheppnaður lestur fær sérstaka athugunarmerkingu. Bilun merkir aðeins enn ólesið fylgiskjal til athugunar; þegar vistuð niðurstaða er ekki yfirskrifuð. Týnt netsvar veldur ekki sjálfvirkri endurtilraun. Eigandi þarf að athuga stöðu áður en hann reynir aftur.
- Vinnulistinn fjarlægir staðfest lesin skjöl strax úr ólesna hlutanum og sækir jafnframt uppfærða þjónsstöðu eftir hvert skjal. Fyrsta sjónræna yfirferð sýndi að aðeins `router.refresh()` gat látið línur bíða eftir birtingu; staðfest niðurstaða uppfærir því einnig staðbundna listann strax. Þetta var leiðrétt og endurprófað, ekki merkt fullstaðfest út frá fyrsta prófi einu.
- **Markviss próf: PASS, 7/7** í `lib/receipts/unread-reading.test.ts`. Keyrður raunverulegur nýr server-action kóði og fyrirliggjandi læsing með hermdum jaðrum: tvær samtímabeiðnir kalla lestrarvél aðeins einu sinni; úreltur hópur endurles ekki; annað fyrirtæki/heimildahöfnun/ógild auðkenni ná ekki í vélina; bilun losar læsingu og varðveitir örugg skilaboð; tvíteknivísbending skilar athugun; upprunalegt skráarheiti varðveitt.
- **Localhost-samþætting: PASS** í `scripts/local-testing/ocr-batch-reading.browser.cjs`, í aðalkerfinu á `http://127.0.0.1:3126` og einangruðum PostgreSQL-grunni `127.0.0.1:55434/gloggt_table_receipts_20261205`. Gervi-PDF með raunverulegu textalagi fór í gegnum núverandi deterministic lestrarvél; engin AI-köll. Staðfest: einstaklingslestur án opnunar, valinn hópur, allur ólesinn hópur, framvinda, tafarlaus fækkun lína, bilun vegna vantaðs frumskjals sem stöðvar ekki næsta skjal, virk læsing, raunveruleg tvítekningarmerking, höfnun annars fyrirtækis og lesaðgangs með beinum HTTP-köllum á raunverulega þjónsaðgerð. Engin sjálfvirk yfirferð, bókun eða breyting á fyrri bókuðum prófgögnum. Prófunarniðurstaða og skjámyndir í hunsuðu `.scratch/ocr01/`.
- **Sannprófun kóða:** `tsc --noEmit --incremental false` PASS; ESLint á nýju aðgerðaskrá, viðmóti, hjálparfalli og báðum prófunarskrám PASS; `git diff --check` PASS. Lint á eldri `/fylgiskjol` síðu greinir tvö fyrirliggjandi `<a>`-atriði fyrir „Nýtt fylgiskjal“ og „Skjalasafn“; þau eru óbreytt. Ekki fullyrt að heildar-ESLint sé hreint. Engin full Production-smíð eða afhending framkvæmd.
- **Til eigandaprófunar:** sami staðbundni aðgangur og áður, sjá `.scratch/table-receipts/EIGANDI-ADGANGUR.txt`; veljið „OCR-01 próffyrirtæki“, fyrirtæki **18**, og opnið `/fylgiskjol`. Ólesin gerviskjöl **31/32**, `Eigandapróf-X.pdf` og `Eigandapróf-Y.pdf`, auk bilaðs gerviskjals **26**, eru tilbúin. Skrifvarin eigandaaðgangsprófun staðfesti 3 ólesin skjöl og 5 yfirferðartengla. Leiðbeiningar í `.scratch/ocr01/EIGANDAPROF.txt`. Engin lykilorð eða tengistrengir í Git.
- **Afmörkun:** hópurinn keyrir meðan síðan er opin; við brottför er næsta skjal ekki ræst af gamla viðmótinu, en þegar hafinn lestur getur lokið á þjóni. Þetta er ekki varanleg bakgrunnsbiðröð. Endurhlaða má og velja þau skjöl sem eru enn ólesin. Fyrirliggjandi fimm mínútna lestrarlæsing er endurnýtt án gagnalíkansbreytingar. Engar Production-/Storage-/umhverfisbreytingar; prófanir nota staðbundna Storage-hermingu og gervigögn eingöngu.
- **Eftir hjá eiganda:** samþykkispróf og síðar samþykkt Production-afhending. Um 34 ólesin PDF-skjöl Sturlu frá Olís og Skattinum eru raunpróf eftir afhendingu; þau voru ekki sótt eða lesin hér. React #441 við innflutning þriggja mögulegra tvítekninga er áfram sérstakt óleyst mál; skjölin voru ekki endursend. OCR-01 felur ekki í sér rannsókn eða lagfæringu þess atviks.
- **Tími:** upphaf mælt 09.12.2026 kl. **07:52:05 UTC**, staðfest klukka við lok kóðaprófana og eigandaaðgangsprófs **08:05:56 UTC**: **13 mínútur og 51 sekúnda liðnar**, með verkfæra-/prófunarbið. Skjölun og Git-frágangur koma á eftir; endanlegt commit-auðkenni, push og heildarliðinn tími fylgja verklokasvari. Vinna/hlé annarra aðila 08.–09.12. eru ekki talin inn í þessa mælingu.

## 2026-12-08 — UI-01 eigandapróf og Production-heimild

- Production-afhending UI-01 á kóðacommit `726a16d` (`feat: complete UI-01 action feedback coverage`) staðfest af eiganda. Vercel-smíð tók 2 mínútur og 2 sekúndur; eigandi framkvæmdi Promote og staðfesti virka Production-útgáfu í Vercel. Þetta er skráning eigandastaðfestingar, ekki ný sjálfstæð Vercel-athugun; deployment-auðkenni var ekki gefið upp.
- Eigandapróf á localhost staðfesti góða sýnilega svörun við vistun draga, yfirferð, bókun, hópfrestun og einingarofum. Innsláttur varðveittist við villu. Bankaflokkun stóðst sjálfvirkt próf en var ekki handvirkt prófuð vegna takmarkaðs aðgangs prófunarnotanda.
- Eigandi hefur opnað fylgiskjal í Production; sérstök staðfesting á vinnslusvörun hnapps þar liggur ekki enn fyrir og er eftirfylgni. Nákvæmari villuskilaboð þegar orsök höfnunar er þekkt eru áframhaldandi umbótaverkefni.
- Engin próf voru endurtekin. Síðasta markvissa ESLint-yfirferð gaf tvær `react-hooks/purity` villur fyrir `Date.now()` í `app/fylgiskjol/[id]/page.tsx` (línur 163 og 168), auk tveggja viðvarana um ónotuð `ApproveDocumentButton` / `approveDetectedDocument`. Sérstök ESLint-keyrsla prófunarskriftanna gaf níu `@typescript-eslint/no-require-imports` villur vegna CommonJS `require()` í `.cjs` skrám. ESLint er því ekki hreint; niðurstaðan er skráð án endurkeyrslu.
- Fyrri Vercel Preview-villa stafaði af því að Preview-byggingarvörnin í `lib/core/preview-environment.ts` hafnaði `DATABASE_URL`-umhverfis-/gagnagrunnsstillingu sem uppfyllti ekki samþykkta PostgreSQL/TLS/Supabase Preview-verkefnisreglu; með `GLOGGT_PREVIEW_RLS_ENABLED=true` þarf einnig samþykktan runtime-notanda. Nákvæmt gildi/undirskilyrði sem féll liggur ekki fyrir og er ekki ágiskað. Vörnin var ekki veikjuð og Production-leyndarmál ekki notuð til að laga Preview.
- Óbreytt afhendingarsvið: engar nýjar virknibreytingar, gagnagrunnsbreytingar eða breytingar á Excel-bókunarferli. Engin ný bygging, Promote eða prófun í þessari lokafrágangslotu. BOK-01 og AFS-01 eru ekki hafin og bíða sérstakra fyrirmæla eiganda.

## 2026-12-08 — UI-01 áframhald frá Astra: einangruð bókunar-, hópa- og rofapróf

- Við upphaf: vinnugrein `codex/ui-01-action-feedback`, fyrirliggjandi ócommit-aðar breytingar í 76 skrám og tveimur nýjum prófunarskriftum voru varðveittar ósnertar. Engin endurtekin unnin eða yfirskrifuð grunnvinnu; nýjustu commit voru `e9acba1` og fyrri vinnulög lesin úr þessari canonical skrá.
- Framvinda: samræmd ActionForm/ActionSubmitButton/ActionButton útfærsla og víðtækar skjábreytingar voru teknar sem fyrirliggjandi Astra-verkunni. Markmið var að ljúka sannprófunum og leiðrétta aðeins prófunarnákvæmni, ekki að endurgera þegar staðfest virkni fannst.
- Staðfestir einangraðir prófunarstaðir: `<http://127.0.0.1:3126>`, PostgreSQL `127.0.0.1:55434/gloggt_table_receipts_20261205`, eigandaaðgangur í `.scratch/table-receipts/owner-access.json`. Engar Production-gagnabreytingar, AI-köll eða sjálfvirkar bókanir voru gerðar.
- `ui-action-feedback.browser.cjs`: PASS, áður staðfest í þessari vinnslu. Raunveruleg innskráning, strax niðurstöðuform, læsing og endurtekin submit, viðhald innsláttar við villa, breyting/endurreyting stillinga og Excel-yfirferð.
- `ui-action-workflows.browser.cjs`: PASS eftir leiðréttingu prófselectors og einangraðrar bankatengingar. Staðfest: CSV-dálkatenging; ójafnvægisvilla varðveitir innslátt og jafnvægisleikandi endurtilraun vistar tvær línur en týnir engar aðrar línur; yfirferð og bókun einnar gervieiningar; hópfrestun fyrir bókaða hreyfingu en ekki bókuð/lokalínu; rof virkjast/slökkt með staðfestum gagnagrunnsstöðum; verkefni stofnast; bankaflokkun skilar viðbragði; forsendaheimild, notkunarskjöl, upprunagögn og þegar bókaðar prófeiningar eru óbreyttar og engin AI-notkun eða browser villa.
- TypeScript `tsc --noEmit --incremental false`: PASS. `git diff --check`: PASS. Markviss lint af ActionForm/Button, einum rofafyrirtæki og einum fylgiskjalaskjá: nýja shared UI-skrár standa, en fylgiskjalaskjár hafa fyrirliggjandi Lint viðvaranir/villur um `Date.now()` impure-render og ónotaða föll.
- Prófunarskriftirnar höfðu einnig staðlaðar CommonJS lint-villur þegar þær voru keyrðar með heildar ESLint reglum; þær eru prófunaskriftir og notast við Node `require`, ekki viðmótskeyrsla.
- Við lok þessarar fyrstu prófunarlotu var Production-afhending ekki hafin og samþykki eiganda þá ekki komið. Staða var síðar uppfærð í aðliggjandi lokafærslu: eigandi samþykkti, Promote-aði og staðfesti `726a16d` virkt í Production.

## 2026-12-08 — Morgunfrágangur: Production, raunvinna, VSK-skil og varðveitt framtíðarverkefni

- Heimildir: afhendingarskýrsla `docs/afhending/GLOGGT-AFHENDING-2026-12-07.md`, nýjustu færslur þessa canonical vinnulógs og staðfestingar eiganda 08.12.2026. Skýrslan frá 07.12. er tekin óbreytt inn í Git sem söguleg afhending; nýrri staðfestingar hér ganga framar eldri óvissu hennar um VSK-skil og Production. Engar eldri vinnulógsfærslur yfirskrifaðar.
- **Production staðfest af eiganda:** nýjasta afhending „feat: defer entire Excel statements“ (`67e03a6`), Ready, smíðartími 1 mínúta og 46 sekúndur. Prentlagfæringarnar `d5eef73` og `22985d4` eru í sömu commit-röð. Þetta er skráning fyrirliggjandi staðfestingar, ekki ný sjálfstæð Vercel-athugun. Engin ný smíð eða Promote-aðgerð ræst hér; push getur ræst sjálfvirka Vercel-smíð.
- **Raunvinna eiganda 07.12. staðfest:** handvirk prentsnyrting og hópfrestun Excel-hreyfinga reyndust nothæfar. Prentforskoðun #637 sýndi snyrtan strimil, hvít svæði utan hans og fylgiskjalsnúmer/bókunarupplýsingar (D4910/K2230, 2.924 kr.). Nýr hóphnappur var sýnilegur kl. 20:13; óbókaðar Skatts-Excel-hreyfingar hurfu úr almenna vinnulistanum og eigandi gat haldið áfram VSK-vinnunni. Engin endurtekin upphleðsla, endurvirkjun eða prófun framkvæmd nú.
- **VSK-skil staðfest af eiganda:** skilum Sturlu fyrir september–október 2026 var lokið 07.12.2026. VSK til greiðslu 294.926 kr.; mismunur GLÖGGT og Skattsins 0 kr. Velta án VSK 1.400.000 kr., útskattur 336.000 kr. og innskattur 41.074 kr. samkvæmt afhendingarskýrslu. Eldri óvissa um hvort skil hefðu farið fram er því leyst með staðfestingu eiganda; ekki endursenda skýrsluna. **Greiðsla VSK hefur ekki verið sérstaklega staðfest.** Engin greiðsla eða bókun framkvæmd hér og engin sjálfstæð endurskoðun innskattslína.
- **Prenttakmarkanir:** staðfest myndmörk vistast aðeins í viðkomandi vafra, ekki varanlega milli tækja/notenda. Sjálfvirk snyrting ljósra bakgrunna er enn ófullnægjandi. Upplýsingastimpill kann að vera of smár; endanleg pappírsprentun/læsileiki á fleiri skjölum og sérstakt Production-raunpróf sjálfstæða upplýsingaspjaldsins eru óstaðfest. Frumskjöl og bókhaldsupplýsingar eiga að haldast óbreytt.
- **Excel-/bókhaldstakmarkanir:** endurheimt einstakrar línu með óbreyttum drögum eftir hópfrestun hefur ekki verið sérstaklega raunprófuð; almenn bókunarlæsing allra lína var ekki sönnuð með API-villusvari. Raunverulegt tryggingayfirlit og CSV-raunpróf bíða. Bankayfirlit hafði ekki borist 07.12.; bankagreiðslur og endurgreiðslur eru óafstemmdar og endanleg bókun kílómetragjalds BJE62 óstaðfest. Halda því til hliðar án breytinga á frumdagsetningum; ekki túlka greiðslur sem nýjan kostnað. Mismunur 82 kr. milli leiðréttinga og endurgreiðslna þarf heimildir, ekki ágiskun. Ný Skatts-fylgiskjöl 66.040 kr. (05.12.) og 294.926 kr. (07.12.) bíða staðfestingar á eðli/fyrri bókunum; VSK-skýrslan er ekki nýr innskattur eða sala. VSK-skil jafngilda ekki fullnaðarbókhaldi ársins.
- **Tæknilegar takmarkanir:** fyrri staðbundin próf eru varðveitt sem eldri niðurstöður, ekki endurtekin. Fyrirliggjandi lint-villur, Windows/Turbopack-vandamál og Preview/DATABASE_URL-vörn eru ekki leyst með þessum frágangi. Supabase-loggar sanna ekki orsök bókunarhindrunar. Engar breytingar á öryggisvörnum, gagnagrunni, bókhaldi, Storage, umhverfisbreytum eða forritakóða.
- **Git-frágangur:** upphaf vinnugreinar og origin/vinnugreinar `67e03a6`; main og origin/main `ec07ebf`. Þrjú kóðacommit bíða main: `d5eef73`, `22985d4`, `67e03a6`. Main staðfest sem forfaðir vinnugreinar. Aðeins þessi vinnulógur og nýja afhendingarskýrslan fara í skjölunarcommit; síðan push vinnugreinar, fast-forward main og push án force-push. Endanleg commit-auðkenni, hrein vinnumappa og samræmi við GitHub verða staðfest í verklokasvari. Við óvæntan Git-árekstur er sameining stöðvuð.
- **Tími:** upphaf mælingar 08.12.2026 kl. 07:14:01 UTC (Ísland). Staðfestur klukkupunktur fyrir commit 07:15:24 UTC: 1 mínúta og 23 sekúndur liðnar frá upphafi, með verkfærabið; endanlegur liðinn vinnutími með Git-/verkfærabið verður skráður í verklokasvari. Engar vinnustundir 05.–07.12. áætlaðar afturvirkt.
- **Framtíðarverkefni, ekki framkvæmdarheimild:** allur kafli 10 og ÁRS-01 í kafla 11 fylgja orðrétt hér að neðan með auðkennum, forsendum, heimildum og samþykkisviðmiðum. Lagaforsendur eru varðveittar úr fyrri skýrslu, ekki ný lagaleg staðfesting. Engin vinna að þessum þróunarverkefnum hafin í þessari lotu.

## 10. Verkefnalisti — skráður 07.12., ekki sjálfkrafa samþykktur til forritunar
| ID | Verkefni | Ástæða / samþykkisviðmið |
|---|---|---|
| UI-01 | Sýnileg svörun allra aðgerðahnappa og rofa | Sýnileg vinnsla strax, læsing endurtekinna smella meðan beiðni vinnur, skýr niðurstaða/villa og örugg endurtilraun. Þjónshliðarvörn gegn tvíbókun og tvísendingu, ekki aðeins óvirkur hnappur. Samræmd hegðun um allt GLÖGGT. |
| BOK-01 | Fullnýta lærða heildarbókun | Lína 7 lærði 4740 frá #770 en ekki 2000 eða staðfesta VSK-meðferð. Læra staðfestar, sambærilegar bókunarlínur með uppruna, án sjálfvirkrar bókunar. Ekki flytja kostnaðarreglu óbreytta yfir á greiðslu. |
| BOK-02 | Tengdar leiðréttingar og uppgjör | Nýta staðfesta álagningu til að leggja til öfuga bókun við lækkun; greiðsla lækkar skuld, endurgreiðsla gerir upp inneign. Aðgreina vexti/álag og óvissu. |
| AFS-01 | Samþætta Excel-hreyfingar við fyrirliggjandi bankaafstemmingu | Sýna raunverulegar bankahreyfingar, dagsetningar, fjárhæðir, fyrri bókanir, hlutagreiðslur, sameinaðar greiðslur og mismun. Endurnýta núverandi afstemmingu; ekki smíða annað gagnalag. |
| UI-02 | Formerki og tegund hreyfingar í almenna fylgiskjalalistanum | Neikvæð frumgildi birtast nú sem jákvæðar bókunarfjárhæðir án samhengis. Sýna frumformerki og tegund; halda debet/kredit skýru. |
| UI-03 | Sjálfstæð afgreiðsla og frestun | Hópfrestun komin í notkun; staðfesta seinna að einstök eining geti verið bókuð án þess að aðrar verði að vera afgreiddar. Ekki fjarlægja heimilda-, jafnvægis- eða tvíbókunarvarnir. Endurheimt draga eftir frestun og möguleg hópendurheimt til skoðunar. |
| PRINT-01 | Varanleg myndmörk | Nú aðeins vafravistun. Staðfest mörk eiga að fylgja fylgiskjali/síðu milli vafra, tækja og notenda með heimildum. Frumrit óbreytt. Samþykkja sérstaklega gagnalíkansbreytingu ef þarf. |
| PRINT-02 | Sjálfvirk snyrting og mobile | Rannsaka núverandi myndavélarferli og jaðragreiningu; bæta ljósan bakgrunn án þess að skera texta. Sameiginleg mörk í mobile, yfirferð, sjálfstæðri sýn og prentun. Ekki smíða samhliða myndvinnslu. |
| PRINT-03 | Þægileg handvirk snyrting | Draganlegur rammi í stað þess að eingöngu stilla prósentusleða. Forskoðun og staðfesting. |
| PRINT-04 | Læsilegur upplýsingastimpill | Stimpill á prentforskoðun 637 varð smár eftir snyrtingu. Föst læsileg stærð óháð stærð strimils; varðveita öll gögn. |
| PRINT-05 | Sjálfstæð sýn bókaðs fylgiskjals | Endurnýtt upplýsingaspjald komið í kóða; raunprófa fylgiskjalsnúmer, lykla og debet/kredit í Production. Sama staðfesta uppspretta og prentun. |
| TABLE-01 | Raunpróf tryggingayfirlits og CSV | Nota raunverulegt yfirlit þegar tiltækt; ekki endurtaka leit að sömu skrá sem áður fannst ekki. Aðgreina iðgjöld, greiðslur, endurgreiðslur og uppgjör. |
| ÁRS-01 | Ársuppgjör 2026 og ný ársreikningalög | Hátt vægi fyrir árslok, ekki óafmarkað núverandi þróunarverkefni. Sjá kafla 11. |
| OPS-01 | Einfaldari, endurtekningarhæf afhending | GitHub commit → Vercel Production Staged → Ready → Promote eftir samþykki → raunpróf → Git/main og vinnulóg. Forðast CLI-upphleðslu alls vinnusvæðis, óþarfa auðkenningu og endurbyggingar. |
| OPS-02 | Supabase-loggar | Endurtekið 3F000 pg_pgrst_no_exposed_schemas um 32 sek. millibil, samhliða HTTP 200 fyrir signed Storage URL. Fyrri umfjöllun taldi þetta tengjast óvirku Data API; ekki staðfest orsök bókunarhindrunar. Engar breytingar á Data API/öryggi vegna logs einna. |

## 11. ÁRS-01 — ný lög um ársreikninga, 2026
Eigandi óskaði sérstaklega eftir að þetta væri í verkskýrslu. Orðsending Skattsins til fagaðila 04.12.2026 var rædd; breytingarnar taka til reikningsársins 2026 samkvæmt þeirri umfjöllun. Fyrri samantekt: eignaviðmið örfélaga 20 → 50 m.kr., hrein velta 40 → 100 m.kr.; endurskoðunarviðmið 200 → 250 m.kr. og 400 → 500 m.kr.; ársverk óbreytt. Taka þarf tillit til tveggja reikningsára (2025/2026), sérreglna, undanþágna, skilafresta og skilyrða Hnappsins. Nákvæm lagatúlkun, gildissvið, samanburðarreglur og undantekningar skulu staðfest úr frumheimild áður en kóðun hefst. Ekki nota þessa stuttu samantekt sem fullnaðarreglu eða lögfræðilega staðfestingu.

Frumheimildir til næstu vinnu:
- https://www.skatturinn.is/fyrirtaekjaskra/arsreikningaskra/ifrs-tilkynningar/ordsending-til-fagadila-vegna-breytinga-a-logum-nr.-3-2006-um-arsreikninga
- https://island.is/stjornartidindi/nr/6e6743ae-c664-4850-b167-cbc9b508528a

Hönnun: miðlæg útgáfustýrð lagaskrá með gildistíma, fjárhæðum, ársverkum, undanþágum og heimildum. Reikna stærðarflokkun út frá staðfestum bókhaldsgögnum, sýna forsendur og óvissu, styðja ársuppgjör og Innsýn. Varðveita eldri viðmið fyrir eldri ár. Engin innleiðing eða breyting á VSK vegna þessa núna.

## 2026-12-07 — Hópað til hliðar óbókaðar línur úr hreyfingayfirliti

- Bætt við einni aðgerð á Excel-/CSV-hreyfingayfirliti sem setur allar óbókaðar `STATEMENT`-hreyfingar til hliðar, hvort sem þær eru óunnar, með bókunardrög eða yfirfarnar. Bókaðar/endanlega afgreiddar hreyfingar, reikningstöflur og línur sem þegar voru til hliðar eru ekki endurmerktar.
- Aðgerðin breytir eingöngu `needsAttentionAt` fyrir viðeigandi undirskjöl. Yfirferð, bókunardrög, dagsetningar og frumskjal haldast óbreytt; engum gögnum er eytt og ekkert er bókað sjálfvirkt. Hreyfingarnar haldast í „Þarf nánari skoðun“ og má setja aftur í yfirferð hverja fyrir sig.
- Hver undirhreyfing fær til-hliðar-merkið innan sömu fyrirtækjalæsingar og bókun notar. Hún er því ekki lengur með í dagsetningar-/bókunarröð; `Receipt.status` og önnur fylgiskjöl breytast ekki.
- Staðfest: tvö markviss einingapróf PASS (óunnin/drög/yfirfarin, áður til hliðar, bókuð/afgreidd og reikningstöflur); TypeScript PASS; ESLint á töfluyfirferð, hjálparfalli, prófi og þýðingum PASS. ESLint á eldri heilu fylgiskjalsaðgerð/síðu skilar fyrirliggjandi villum á óskyldum línum. Engin Production-afhending eða gagnagrunnsskrif voru gerð við þróun.

## 2026-12-07 — Afmörkuð prentlagfæring, bíður lokaprófs eiganda

- Vinnugrein `codex/receipt-print-cleanup`, frá `ec07ebf`. Git-saga og fyrirliggjandi snyrting yfirfarin; `image-cleanup.ts` og sameiginleg snyrting í yfirferð/prentun komu inn í `d002e9e` frá 26.09.2026. Engin ný sjálfvirk myndgreining þróuð.
- Skrifvarin auðkenning hjá Sturlu (fyrirtæki 5): fylgiskjal #637 er Receipt 324 / document 744; #580 er Receipt 268 / document 580. Þetta eru fylgiskjalsnúmer, ekki bæði Receipt-id. Frumrit sótt skrifvarið í hunsaða `.scratch/receipt-print`; engin gagnagrunnsskrif eða breyting á Storage.
- Orsök staðfest með raunmyndum: prentleiðin notar þegar sömu sjálfvirku snyrtingu og yfirferðin. #580 á viðarbakgrunni snyrtist úr 3000 í 1408 punkta breidd. #637 á ljósu undirlagi fær aðeins snyrtingu að ofan og heldur allri 3000 punkta breidd. Fyrsta tilgáta um að engin snyrting fyndist var því leiðrétt: hliðarbakgrunnurinn greinist ekki, en lítil efri snyrting finnst.
- Afmörkuð lausn: bókari getur staðfest myndmörk þegar sjálfvirk snyrting nær ekki utan um strimil. Fyrirliggjandi canvas-snyrting endurnýtt. Myndmörk eru eingöngu staðbundin vafrastilling, bundin við uppruna/skráarslóð (með fyrirtækjamöppu) og myndstærð; engin frumskrá, bókun eða gagnagrunnur breytist. Endurnýjaður signed-URL token breytir ekki tengingu. Önnur tölva/vafri hefur ekki þessa staðfestingu. Prentleiðin velur staðfest mörk á undan sjálfvirku snyrtingunni. Þetta er ekki fullyrðing um nýja sjálfvirka snyrtingu ljósra bakgrunna.
- Sjálfstæð frumskjalasýn endurnýtir `ReceiptReviewSourceViewer` og fyrirliggjandi upplýsingaspjald. Sýnir fylgiskjalsnúmer og vistaðar bókunarlínur valinnar einingar; handbókuð stök fylgiskjöl nota fyrirliggjandi Receipt.entries. Ógilt document-id í öðru frumskjali er hafnað og margar einingar eru ekki sjálfkrafa túlkaðar sem ein bókun. Heilt PDF án valinnar einingar heldur fyrri heildarsýn. Töflufrumskjöl halda töfluleiðinni.
- Staðfest próf úr fyrri lotu, ekki endurtekin við lokafrágang: raunmynda-canvas próf #580/#637, hash óbreytt fyrir/eftir; staðfest mörk #637 gefa 1440 punkta breidd og allur texti var sjónrænt yfirfarinn. Raunverulega `preparePhotographedDocumentForPrint` fallið prófað staðbundið með þessum mörkum og fyrirliggjandi bókunarmerki: PASS. Einingapróf staðbundinnar mörkageymslu: PASS (endurnýjaðir URL-tokenar, fyrirtækjaaðskilnaður, breytt myndstærð, ógild mörk og aftur í sjálfvirkt val).
- TypeScript `--noEmit --incremental false`: PASS. ESLint á nýjum skrám og frumskjalasíðu: PASS. Tvær eldri viðmótsskrár hafa fyrirliggjandi lint-villur/viðvaranir; samanburður við HEAD staðfestir sömu 12 villur og 5 viðvaranir eftir reglum, engar viðbætur. Ekki fullyrt að heildar-ESLint sé hreint. `git diff --check`: PASS. Full lokasmíð hefur ekki verið endurtekin í þessum frágangi.
- Vafratól stöðvaðist vegna óvissu um virka URL við localhost-skoðun. Engin tilraun gerð til að sniðganga það eftir fyrirmæli eiganda; eigandi framkvæmir sýnilegt lokapróf. Fyrirliggjandi localhost staðfest skrifvarið með HTTP 200 á `http://127.0.0.1:3126/innskraning` og listener á 127.0.0.1:3126. Sama staðbundna umhverfi og eigandaaðgangur, enginn nýr þjónn eða aðgangur.
- **Lokapróf eiganda eftir:** myndmörk í viðmóti, sama snyrting í prentforskoðun og upplýsingaspjald bókaðrar myndar. Staðbundni grunnurinn inniheldur töflupróffylgiskjöl en ekki #637/#580; þau voru ekki flutt í gagnagrunn. Fyrirliggjandi bókuð staðbundin eining: `http://127.0.0.1:3126/fylgiskjol/2/frumskjal?document=21` (töfluskjal, staðfestir ekki myndaspjaldið). Móttaka prófmyndar: `http://127.0.0.1:3126/fylgiskjol/nytt`; myndafrit `.scratch/receipt-print/637.jpg` og `580.jpg`. Nákvæmt myndafylgiskjals-id liggur ekki fyrir fyrr en eigandi hefur valið/stofnað staðbundið próffylgiskjal. Ekki nota Production til þessa lokaprófs.
- Engar breytingar á gagnagrunni, frumskrám, eldri bókunum eða VSK-meðferð. Engin AI-köll eða Production-afhending. Production-samþykkis verður óskað þegar niðurstaða lokaprófs eiganda liggur fyrir. Breytingar og þessi færsla varðveitt í eftirfarandi commit; auðkenni tilgreint í verklokasvari.
- Tími: skrifvarin Production-skoðun var um 16:12–16:16; klukka lokafrágangs staðfest 16:33:32 UTC. Ekki mældur nettóvinnutími; heimilda-/verkfærabið ekki aðgreind með nákvæmni.
- Lokafrágangur: handvirkt myndmörkastrik opnar nú áður vistaðar staðfestar myndmörk í stað þess að skrifa yfir þær með núllmörkum. Staðfest próf og full lokasmíð er áfram fyrir eiganda í staðbundnu umhverfi; engin Production-afhending hefur verið gerð.
- Lokaprófanir þessa vinnulotu: einingapróf staðbundinnar myndmörkageymslu PASS, TypeScript PASS, breytingum á nýjum myndmörkastaði bætt við án gagnagrunns- eða frumskráarbreytinga. Heildar-ESLint á tveimur eldri skjáskrám er óbreytt frá samanburði við HEAD (12 villur, 5 viðvaranir); engin breyting viðkomandi þessara telja.

## 2026-12-07 — Production-afhending og raunpróf eiganda staðfest

- Eigandi samþykkti afmarkaða afhendingu eftir localhost-yfirferð. Afhent útgáfa er `85fa4b79d7c2e2fe0364fae30f6709a92bb691be`, með kóðacommiti `3756a43`, af `codex/shared-receipt-tables`.
- Production Storage yfirfarið skrifvarið: einkabucket `fylgiskjol`, `public=false`, `allowed_mime_types=null` og `file_size_limit=null`. Engin MIME-takmörkun í bucket lokaði á XLSX/CSV; innihaldsprófanir og 3 MiB mörk forritsins haldast. Engum Storage-, gagnagrunns- eða öryggisstillingum var breytt.
- Vercel-smíð `AKy4LHpRsK2hHAHSCZNmE5oL36hZ` var staðfest Ready / Production Staged á nákvæmlega `85fa4b7`. Fyrirliggjandi smíð nýtt án nýrrar auðkenningar eða endurbyggingar eftir staðfestingu eiganda. Promote tókst; Ready / Production / Current staðfest um 07:58 UTC. `gloggt.is` vísar á `www.gloggt.is`, þar sem Nýtt fylgiskjal sýndi PDF, myndir, XLSX og CSV. Vercel: https://vercel.com/glo-e-ggt/greitt-workspace/AKy4LHpRsK2hHAHSCZNmE5oL36hZ
- Fyrri Preview-smíð hafði hafnað gagnagrunnsstillingu í fyrirliggjandi Preview-vörn. Vörnin var ekki veikjuð og Preview-tengingunni ekki breytt; afhenta smíðin notar Production-umhverfið.
- **Raunpróf eiganda staðfest 07.12.2026 kl. 08:06:** Excel-móttaka hjá Sturlu Ólafssyni tókst. Frumskjal: `1796630735680-Hreyfingar_02.12.2026_20_42.xlsx`. Eigandi staðfesti dálkatengingar og 20 sjálfstæðar óbókaðar bókunareiningar stofnuðust. Dagsetningar, tímabil, viðskiptaaðili, bílnúmer, fjárhæðir og flokkun hreyfinga birtust rétt samkvæmt yfirferð eiganda. Engin sjálfvirk bókun fór fram. Þetta er staðfesting eiganda, ekki endurtekin upphleðsla eða sjálfstæð gagnagrunnsskoðun aðstoðarmanns.
- Vafratól aðstoðarmanns stöðvaðist við skráarval vegna óvissu um virka vefslóð; eigandi lauk ofangreindu raunprófi sjálfur. Engin upphleðsla, smíð eða fyrri próf endurtekin við lokafrágang. Engin ný kóðabreyting, AI-kall við töflulestur eða breyting á raunverulegum bókhaldsgögnum framkvæmd í lokafrágangi. Staðbundin prófunargögn og eigandaaðgangar voru ekki flutt í Production. Fjölskyldupakki, ökutækjavirkni og G01 óbreytt í þessari afhendingarlotu.
- **Eftir hjá eiganda:** raunpróf raunverulegs tryggingayfirlits og endanleg bókun. Production-móttaka er staðfest, en hún jafngildir ekki staðfestingu á endanlegri bókun eða tryggingayfirliti.
- Git við upphaf lokafrágangs: hrein vinnumappa á `85fa4b7`; eftir fetch voru staðbundin main / origin/main á `aa86ffc` og vinnugrein / origin-vinnugrein á `85fa4b7`, hvort par með 0/0 fráviki. Main er forfaðir afhentrar útgáfu. Samræming fer fram með fast-forward, án force-push eða endurskriftar sögu. Þessi docs-færsla fer í lokacommit á báðar greinar; endanlegt auðkenni og staðfest remote-samræmi fylgja verklokasvari. Production helst á `85fa4b7`; skjalfestingarcommit krefst ekki nýrrar Production-smíðar.
- Tímaskráning: Production Current og lifandi móttaka staðfest um 07:58, raunpróf eiganda kl. 08:06. Klukka lokafrágangs lesin 08:14:06 UTC. Nákvæmur nettóvinnutími afhendingar og heimildabiðar var ekki mældur; ekki reiknað tilbúið samfelldt vinnubil.

## 2026-12-06/07 — Næturvinna eftir eigandapróf (frá beb0ebd)

- Hrein, samræmd grein `codex/shared-receipt-tables` staðfest við upphaf. Fyrri útfærsla endurnýtt; Production óbreytt.
- Frumgildi lína 14/15 staðfest skrifvarið: hreyfingargerð „Innlegg í banka“, framkvæmdaraðili/tilvísun „Útborgun“, fjárhæðir 3.282/13.922 kr. Almenn tillöguregla nýtir þessi sjálfstæðu textagildi fremur en almenna aðgerðarmerkingu „Álagning“. Formerki eitt ræður hvorki flokkun né greiðslustefnu. Ósamræmd stefna verður óstaðfest; leiðrétting endurgreiðslu er áfram leiðrétting. Formúlur eru ekki flokkunarheimild.
- Áður staðfestar en óunnar línur fá nýja tillögu úr óbreyttum frumgildum við birtingu; vistuð drög, staðfest flokkun og eldri bókanir eru ekki endurskrifuð. Bókari staðfestir með vistun draga. Uppgjörs-/tvíritavarnir haldast.
- Bókunartexti nýtir lesinn gjaldflokk/lýsingu, gjaldgrunn og tímabil með íslensku mánaðarheiti. Þetta er afleiddur bókunartexti; upprunaleg vörulýsing í reglusamsvörun og frumgildi haldast. Staðfest regla er endurmetin á þjóni og textinn varðveittur í bókunarlínunum.
- Bókunarform notar skýrt `dd.mm.yyyy` textainntak með dagatalsstaðfestingu, óháð tungumáli vafrans. Tengdar hreyfingar sýna dagsetningu, tímabil, tegund, fjárhæð og vinnustöðu. Þétta yfirlitið og sjálfstæð afgreiðsla hverrar einingar haldast.
- Viðvörun um innskattsleyfi ökutækis er aðeins sýnd þegar lesin VSK-fjárhæð er jákvæð. Fyrirliggjandi dagsett innskattsvörn/ökutækjagreining óbreytt. Engar breytingar á fjölskyldupakka, bílalánum, G01, schema eða heimildum.
- Afmörkuð leit að tryggingayfirliti í Desktop/OneDrive/Downloads fann ekki staðfest tryggingaskjal. VIS01004 reyndist vísitölutafla og tvö líkleg reikningsyfirlit bankayfirlit. Leitin ekki víkkuð; raunskjal tryggingafélags enn óstaðfest. Tilbúin tryggingahreyfing prófuð með almennum dálkum, ekki útgefandasérreglu.
- Staðfest hingað til: 13 samhengi-/eigandapróf (7 ný) og 11 parser-/frumgildapróf standast; valkvætt raunskjals-einingapróf sleppt þar sem raunskjalið er prófað í viðmóti. Nýtt viðmótspróf og síðasta TypeScript/ESLint staðfesting í vinnslu; ekki merkt lokið hér.
- Fyrsta UTC-klukkustaðfesting þessarar næturlotu var 22:50:49. Nákvæmur upphafstími áður en klukka var lesin er ekki mældur. Tími og bið verða aðgreind eftir því sem staðfestar klukkur leyfa.

### Staðfesting við framhald 22:59

- Síðasta `context-test.ps1`-keyrsla skoðuð áður en annað próf var keyrt: **PASS**, próffyrirtæki/fylgiskjal 10. Hún var ekki endurtekin eftir þessa staðfestingu. Línur 14/15 staðfestar í raunverulegu viðmóti sem tillögur að endurgreiðslu inn á banka, rétt dagsetning og lýsandi texti. Vistun tilbúinnar tryggingaendurgreiðslu staðfest á efnahagslykla, án sjálfvirkrar bókunar; önnur lína áfram óunnin. Fyrri kostnaðarregla virkar áfram með nýjum texta.
- Skjámynd línu 15 yfirfarin: tengdar hreyfingar sýna dagsetningu, tímabil, tegund, fjárhæð og vinnustöðu með sér tengli. Frumgögn og áður bókaðar prófeiningar óbreytt, engin AI-notkun/hydration-villa. Sama localhost og eigandaaðgangur endurnýtt; engin ný eigandainnskráning eða prófunarþjónn.
- Tvær fyrri viðmótskeyrslur stöðvuðust í prófunarskrift, fyrst vegna línuvals sem treysti á orðamörk milli HTML-reita, síðan vegna samnefnds `meta[name=description]`. Prófið var afmarkað að réttu frumuefni/input áður en PASS náðist; engin öryggisregla sniðgengin.
- Við lokayfirferð varðveittur sértexti VSK-/innskattslína samhliða nýjum bókunartexta. Níu ný einingapróf standast, ásamt sex samhengi-/ökutækjaprófum og ellefu lestrar-/frumgildaprófum: 26 aðgreind próf staðfest í þessari lotu. Aðeins viðkomandi prófskrá endurkeyrð eftir síðustu textaleiðréttingu. TypeScript/ESLint höfðu staðist; full Webpack-lokasmíð nýjustu útgáfu kemur á eftir.
- Klukka staðfest 23:03:24 UTC: mælt bil frá 22:50:49 um 13 mínútur, með verkfæra-/heimildabið. Ekki lögð fram tilbúin mæling á vinnu fyrir fyrsta klukkupunkt eða nettóvinnutíma.
- Kóðacommit `3756a43` varðveitir lokabreytingar og próf (8 skrár, +154/-23). Git-samanburður við `beb0ebd` staðfesti að `lib/personal-finance`, `lib/vehicle`, `lib/core/vehicle-vat.ts` og Prisma-schema eru óbreytt. G01 ekki breytt; engin Production-gögn snert.
- Lokastaðfesting 23:10 UTC: Webpack-lokasmíð **PASS / exit 0**, TypeScript og 72/72 síður. ESLint og `git diff --check` standast. Aðeins fyrri PDF-safnaviðvaranir komu fram; Windows/Turbopack ekki endurprófað. Gagnagrunnstenging í build var sérstaklega óvirk, engin migration eða Production-afhending.
- Sama localhost svaraði HTTP 200 eftir smíð: `http://127.0.0.1:3126/fylgiskjol/2`. Fyrri eigandaaðgangur staðfestur í raunprófinu; aðgangi/lykilorði ekki breytt í þessari lotu. Þjónar ekki endurræstir. Nýr eigandaprófunaraðgangur ekki stofnaður.
- Mælt tímabil 22:50:49–23:10:30 UTC, um 20 mínútur liðinn tími með verkfæra-/heimildabið; tími fyrir fyrsta klukkupunkt er ómældur. Lokaskráning og Git-flutningur koma á eftir. Lokaskráning fer í eftirfarandi docs-commit; endanlegt auðkenni, push og samræmi við GitHub staðfest í verklokasvari.
- Óstaðfest áfram: samþykki eiganda á lokaprófi, raunskjal tryggingafélags (ekkert slíkt fannst), raunverulegar Storage-stillingar og Production-raunpróf. Tilbúið tryggingapróf er ekki fullyrðing um að öll útgefandasnið hafi verið prófuð. Engin frekari leit eða þróunarlota hafin.

### Afmörkuð afhending — bíður samþykkis eiganda

1. Eigandi staðfestir endurgreiðslulínur, bókunartexta og hlutavinnslu á fyrirliggjandi localhost-yfirliti með sama aðgangi.
2. Fyrir virkjun, eftir samþykki: staðfesta raunverulegar Storage MIME-/aðgangsstillingar fyrir `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet` og `text/csv`, með núverandi stærðarmörkum/fyrirtækjaaðskilnaði. Geymsluhermun staðfestir þær ekki. Leggja nauðsynlegar Production-stillingabreytingar sérstaklega fyrir eiganda áður en þeim er beitt.
3. Staðfesta samþykktan branch-haus með kóðacommit `3756a43`, samræma við main án force-push og afhenda samþykkta útgáfu í Vercel. Sannreyna Git-SHA og `Ready` áður en virkjað er; endurnýta rétta tilbúna smíð ef hún er þegar til. Engin migration/schema-breyting fylgir. Ekki keyra prófunarskriftir eða prófgagnastofnun í Production.
4. Eftir virkjun: afmarkað móttöku-/yfirferðarpróf XLSX og CSV með samanburði frumskrár og einni handvirkri vistun óbókaðra draga. Staðfesta að hinar hreyfingarnar séu áfram óunnar, engin AI-vinnsla/sjálfvirk bókun. Eldri bókanir eru ekki endurbyggðar. Staðbundin Windows/Turbopack-takmörkun er áfram óstaðfest; Webpack-próf staðfestir ekki Turbopack.

## 2026-12-06 — Framhald eftir eigandapróf: samhengi töfluhreyfinga

- Haldið áfram á `codex/shared-receipt-tables` frá `62b8bdf`; fyrirliggjandi breytingar í þremur skrám varðveittar. Ekki nýtt innflutningskerfi eða gagnalíkan.
- Lesið samhengi er nú sótt úr óbreyttum frumfrumum líka fyrir áður staðfest yfirlit: viðskiptaaðili, tímabil, gjaldgrunnur, gildisdagur og nánari útreikningsforsendur. Óviðkomandi sjálfgefinn viðskiptaaðili er ekki notaður. Bókari staðfestir eða leiðréttir forútfyllt gildi.
- Þétt hreyfingatafla kemur í stað margra stórra spjalda; einstök hreyfing opnast í núverandi fylgiskjalayfirferð. Íslensk dagsetninga-/talnabirting, raunverulegt skráarheiti og töflustaða koma í stað villandi PDF-/OCR-birtingar. Aðrar hreyfingar með sama aðila/gjaldgrunn/tímabil eru vísbendingar, ekki sjálfvirk uppgjörstenging.
- Sömu `confirmed-rules`, yfirferðarheimildir og rekjanlegar eldri bókanir og hefðbundin fylgiskjöl gefa tillögur. Engar breytingar á eldri bókunum. Tillaga er endurmetin á þjóni við vistun óbókaðra draga; bókari getur valið handvirka færslu. Greiðslur/endurgreiðslur fá ekki kostnaðartillögu. VSK krefst lesins VSK-stofns og staðfestrar reglu, ekki ályktunar úr gjaldskrá/akstri.
- Fyrirliggjandi `WorkResource`-ökutæki, bílnúmeragreining og dagsett innskattsleyfi eru endurnýtt. Engin ný ökutækjaskrá, engin krafa um fjölskyldueiningu og engar fyrirspurnir um fjölskyldumeðlimi. Fyrirtækjaafmörkun helst á reglum, sögu, lyklum og ökutækjum.
- Staðfest hingað til: 48 afmörkuð próf standast (þar á meðal 6 ný samhengi-/reglupróf og fyrirliggjandi ökutækja-/fjölskylduafturfararpróf). TypeScript og ESLint á útfærsluskrám standast. Ein TypeScript-villa í eyðublaðsviðburði lagfærð áður en staðfest var. `git diff --check` stenst.
- Nýtt afmarkað raunpróf `scripts/local-testing/table-context.browser.cjs` notar fyrri localhost-þjón og sama eigandaaðgang. Það les eigandaskjalið skrifvarið en vistar drög í sérstöku staðbundnu próffyrirtæki. Fyrsta keyrsla stöðvaðist vegna rangrar innskráningarbiðar í prófunarskrift; biðin leiðrétt. Raunpróf er enn óstaðfest við þennan varðveislupunkt.
- Tími: framhald merkt 15:23 af eiganda, en samfelldur virkur vinnutími frá því er ekki mældur. UTC-klukka staðfest 20:39:56 í þessari lotu; hlé/notkunarmörk eru ekki talin staðfestur vinnutími. Nánari lokatími bætist við niðurstöður.
- Production, schema og G01 óbreytt. Engin AI-köll eða sjálfvirk bókun. Fyrri Webpack-smíð stendur sem grunnstaðfesting; nýjar breytingar eru ekki enn staðfestar með fullri lokasmíð. Fyrri Windows/Turbopack-takmörkun er óleyst og ekki endurprófuð hér.

### Lokastaðfesting eftir varðveislupunkt

- Kóði, próf og framvinduskrá varðveitt í `a2821dc` (9 skrár, +282/-26).
- Afmarkað raunpróf **PASS**: fyrri eigandaaðgangur skráðist inn; fyrirliggjandi XLSX-yfirlit opnað skrifvarið. Lína 5 sýndi Skattinn, 28.09.2026, 09/2026, BJE62, 30.531 kr. og óbreyttar forsendur (6,95 og 4393) með frumuheimildum. Engin tilbúin VSK-meðferð. Skjámynd yfirfarin; rétt XLSX-ending og „Lesið töflufrumskjal“ sýnileg.
- Sérstakt próffyrirtæki 9/fylgiskjal 9 staðfesti í raunverulegu viðmóti að fyrirliggjandi staðfest regla forútfyllir kostnaðarlykil og myndar rekjanleg, óbókuð drög við skýra vistun bókara. Greiðslulína fær ekki sömu kostnaðarreglu. Engin fjölskyldueining virkjuð. Frumgögn borin saman fyrir/eftir og óbreytt; allar áður bókaðar prófeiningar óbreyttar. Engin AI-notkun, sjálfvirk bókun eða hydration-villa.
- Staðbundni eigandaaðgangurinn og þjónarnir voru endurnýttir án endurræsingar eða breytinga á innskráningarkóða. Eigandaviðmót: `http://127.0.0.1:3126/fylgiskjol/2`. Raunprófið breytti ekki eigandahreyfingum.
- Óstaðfest áfram: lokasamþykki eiganda á bættu vinnuflæði; Production/raunverulegar Storage-stillingar og Windows/Turbopack. Full Webpack-smíð nýju breytinganna í gangi við skráningu kl. 22:23 UTC. Fyrri 92 próf og fyrri raunpróf voru ekki endurtekin; 48 afmörkuð próf og nýtt viðmótspróf ná yfir þessa viðbót. Regla er aðeins boðin þegar staðfest þekking passar ótvírætt; engin ágiskun ef vantar heimildir.
- Tímaskráning: klukkustaðfest bil 20:39:56–22:23:43 UTC, um 104 mínútur liðinn lotutími með heimilda-/verkfærabið. Þetta er ekki mældur nettóvinnutími og ekki fullyrðing um samfellda vinnu frá 15:23.
- Lokasmíð nýju breytinganna staðfest 22:25 UTC: `npm run build -- --webpack`, exit 0, TypeScript og 72/72 síður. Aðeins fyrirliggjandi PDF-safnaviðvaranir (`pdfjs.version` / `unpdf import.meta`). Build notaði sérstaklega óvirka gagnagrunnsslóð og staðbundnar þjónustustillingar; engin Production-afhending. Liðinn klukkustaðfestur lotutími að lokaskráningu um 106 mínútur; Git-afhending kemur á eftir. Lokaskráning varðveitt í eftirfarandi docs-commit og bæði commit send á `origin/codex/shared-receipt-tables`; endanleg commit-auðkenni og samræming staðfest í verklokasvari.

## 2026-12-06 — Sameiginleg fylgiskjalamóttaka: staðbundin útfærsla og raunpróf

### Umfang og varðveisla fyrri vinnu

- Haldið áfram í `C:\GLÖGGT` á `codex/shared-receipt-tables`, frá `aa86ffc`. Fyrirliggjandi breytingar frá 05.12 varðveittar og nýttar; verkefnið ekki endurræst. Aðgangsleiðin er núverandi **Nýtt fylgiskjal** og núverandi fylgiskjalayfirferð, engar sérstakar prufusíður.
- PDF/myndir halda fyrri innihaldsprófun. XLSX/CSV fara í afmarkaðan töflulestur með sömu SheetJS-safneiningu og fyrirliggjandi Excel-innflutningur. Engin ný þjónusta eða sjálfstætt innflutningskerfi.
- Engin breyting á Prisma-schema, migration, Production-gagnagrunni eða Production-afhending. G01 óbreytt. Allar nýjar gagnaskriftir vegna raunprófa takmarkaðar við einangraðan staðbundinn prófunargrunn; eldri raunbókunum ekki breytt.

### Hönnun og rekjanleiki

- Frumskrá vistast óbreytt með SHA-256. `Receipt.deterministicData.tableSource` varðveitir vinnublöð, frumulén, gagnagerðir, nákvæm lesin gildi, birtingartexta og formúlutexta. Formúlur eru ekki keyrðar. Afleiddar dagsetningar/fjárhæðir og handvirk bókunardrög eru aðskilin frá frumgildum.
- Sjálfvirk tillaga að fyrirsagnarlínu, dálkum og talnasniði; bókari leiðréttir og staðfestir. Staðfestar dálkatengingar eru endurnýtanlegar innan sama fyrirtækis, með samþykki bókara, í fyrirliggjandi `AuditEvent`. Staðfesting hvers vinnublaðs er útgáfustýrð og endurtekning/samtímis staðfesting myndar ekki fleiri einingar.
- Hreyfingayfirlit myndar eina óbókaða `AiDetectedDocument`-einingu á hverja gagnalínu. Einstakur reikningur úr töflu myndar eina einingu með vísunum í allar frumlínur; kerfið leggur ekki reikningslínur og samtölur sjálfkrafa saman. `extractionMetadata.tableRow` tengir hverja einingu við skráarhash, vinnublað, línur, dálkatengingar, frumgildi og afleiðslu.
- Kostnaður, álagning, greiðsla, leiðrétting, endurgreiðsla og vextir eru aðgreind. Formerki eitt ákvarðar hvorki tegund né greiðslustefnu. Bókari velur reikningslykla og bókunarfjárhæð í heilum krónum; frávik/óvissa krefst skýringar. Engin þögul námundun frumgilda og engin sjálfvirk bókun. Stöður/samtölur má afgreiða sem varðveitta heimild án bókunar.
- Hver eining hefur sjálfstæð drög, yfirferð, bókun og afstemmingu. Hlutavinnsla helst eftir endurhleðslu; óunnin vinnublöð halda frumskjalinu opnu. Flokkun/greiðslustefnu óbókaðra draga má leiðrétta með skýringu og nýrri yfirferð, en ekki bókaðra eða afstemmdra eininga. Töflulínum er ekki eytt og þær eru ekki endurbyggðar úr vörusögu.
- Talnabirting er samræmd á þjóni og í vafra, óháð ICU-stuðningi vafrans við íslensku. Þetta leiðréttir staðfesta hydration-villu; lesin gildi eru ekki breytt við birtingu.

### Tvíritavarnir, öryggi og heimildir

- Fyrri skráarhash-vörn gildir áfram. Línufingrafar notar alla upprunalega dálka og þolir breytta dálkaröð/línustaðsetningu í skarandi yfirlitum. Mögulegt tvírit verður sýnilegt til yfirferðar og fær ekki ný drög sjálfkrafa. Breytt/ófullnægjandi auðkenni krefjast áfram bókaraákvörðunar; þetta er ekki fullyrðing um að öll merkingarleg tvírit greinist.
- Greiðslur/endurgreiðslur nota uppgjörslykla, ekki nýja kostnaðar- eða tekjufærslu. Fyrirliggjandi bankatenging er aðeins heimil fyrir staðfesta greiðslu/endurgreiðslu, rétta stefnu og nákvæma fjárhæð; ein hlutagreiðsla má ekki afgreiða stærri heildarskuld. Fyrri eignarhalds-, endurtekningar- og ofráðstöfunarvarnir haldast. Nýjar töflueiningar fara ekki um kortatengingar sem túlka formerki með öðrum hætti.
- Þjónsaðgerðir staðfesta virkt fyrirtæki og viðeigandi undirbúnings-/yfirferðarheimild; fyrirliggjandi bókunar- og afstemmingarheimildir gilda áfram. Allar fyrirspurnir um gögn, reikningslykla og endurnýtanlegar tengingar eru fyrirtækjaafmarkaðar.
- XLSX: ZIP-bygging, raunveruleg afþjöppun, CRC, stærðarmörk og fjöldi færslna/frumna yfirfarin áður en lesari tekur við. Makróskrám, innfelldum hlutum, ytri tengslum, DTD/entities, dulkóðun og ZIP64 hafnað. CSV er UTF-8 með tilvitnunum, línuskiptum og aðgreiningu sem textagildum. Sameiginleg 3 MiB skráarmörk haldast; mest 20 MiB afþjappað, 20 blöð, 10.000 línur, 100 dálkar og 100.000 frumur. Mest 1.000 hreyfingar staðfestar á vinnublaði.
- Töfluskrár fara ekki í AI-röð, endurlestur með AI eða Innsýn-greiningu. Vörnin er á þjónshlið, ekki eingöngu falinn hnappur.

### Staðfest próf

- Viðmiðunarskjal lesið skrifvarið: `Hreyfingar_02.12.2026_20_42.xlsx`, fannst undir `Stulli\reikningar sept-okt\reikningar sem bárust í pósti`. SHA-256 `ee6e6a91063b9563da55dc7bfc8bfb5fbe6683141ba674d7e6e94c77cb0ce3a0`. Frumskrá og vistuð skrá borin saman bæti fyrir bæti. Einkagögn/skjámyndir eru ekki sett í Git.
- Raunverulegt GLÖGGT-viðmót keyrt staðbundið á porti 3126, Chrome/Playwright, með fyrirliggjandi PostgreSQL 17 á porti 55434 og einangruðum grunni `gloggt_table_receipts_20261205`. Aðeins skráageymsluþjónustan var hermd staðbundið; síður, aðgerðir, heimildir, lotur og gagnagrunnsskrif voru raunveruleg. Prófunarskriftir eru undir `scripts/local-testing/`.
- Grunnraunpróf: PASS. Sjálfvirk dálkagreining viðmiðunarskjals, 20 sjálfstæðar hreyfingar, handvirk drög, skýr yfirferð og ein handvirk bókun í próffyrirtæki. 19 einingar áfram óunnar eftir endurhleðslu. Fyrirtækjaaðskilnaður prófaður bæði í síðu og endurspilaðri þjónsaðgerð; VIEWER hafnað þótt gömul capability-gildi væru enn sönn. Endurtekin skrá, engin AI-vinnsla og talnabirting/hydration staðfest.
- Viðbótarraunpróf: PASS. CSV-innhleðsla, endurnýttar dálkatengingar, tvær samtímis staðfestingar (aðeins önnur gildir), skarandi yfirlit merkt sem mögulegt tvírit, leiðrétt flokkun með audit-sögu, samtala varðveitt án bókunar og einn reikningur með þremur frumlínum. Áður bókuð prófeining borin saman fyrir/eftir og óbreytt. Engin sjálfvirk bókun og engin AI-notkun.
- 92 afmörkuð sjálfvirk próf staðfest í lokaprófunum: töflulestur/frumgildi, eldri PDF-/myndavarnir, skráarmörk, bankatengingar/hlutagreiðslur/endurgreiðslur, kortavarnir og fyrirliggjandi afstemmingarsamningar. Í sameiginlegri keyrslu náðust 85 próf en ein prófskrá stöðvaðist samhliða endurmyndun Prisma-client; sú skrá var keyrð sérstaklega og öll 7 prófin stóðust án kóðabreytinga. Ekki fullyrt um nákvæma orsök fyrri stöðvunar.
- TypeScript án incremental-cache og ESLint á nýju útfærsluskránum standast. `git diff --check` stenst. Fyrra viðbótarraunpróf stöðvaðist á óljósu heiti valreits; aðgengisheitinu var bætt við og allt viðbótarraunprófið síðan staðfest.

### Óstaðfest og afhendingarmörk

- Production og raunverulegar Supabase Storage MIME-/aðgangsstillingar hafa ekki verið prófaðar eða breytt. Bankastaðfestingarprófin nota hermt transaction-lag; bankatenging gegnum raunverulegt bankaviðmót og handvirkt samþykkispróf eiganda bíða. G01 var ekki opnað eða sniðgengið. Ekki var framkvæmt sjálfstætt raunpróf með mörgum vinnublöðum eða öllum 1.000 hreyfingum hámarksins.
- Fullt `npm run build` stöðvaðist fyrst á Google-leturhleðslu innan sandkassa og síðan, með netheimild, á Turbopack CSS-undirferli á Windows. `npm run build -- --webpack` lauk með exit 0, TypeScript og öllum 72 static-síðunum, kl. um 09:36. Fyrirliggjandi viðvaranir um `pdfjs.version` og `unpdf import.meta` voru ekki leystar í þessu afmarkaða verkefni. Turbopack-smíð er enn óstaðfest; Webpack-próf er ekki fullyrðing um að hún standist.
- Tímaskráning 06.12: fyrri lota um 08:32–09:38 UTC (66 mínútur); lokafrágangur 14:18–14:24 UTC (7 mínútur að lokaskráningu, Git-flutningur kemur á eftir). Þetta er liðinn lotutími með smíða-/heimildabið, ekki sérstaklega mældur nettóvinnutími. Bið 09:38–14:18 og næturbið eru ekki taldar vinna. Nákvæmur virkur tími fyrri vinnu 05.12 liggur ekki fyrir.
- Kóðacommit `c20853cd0e8236cbbfcae5301706e1a9ed59be50` varðveitir útfærsluna og prófin (28 skrár, +1004/-22). Lokafrágangur 14:18 staðfesti það commit og að aðeins þessi vinnulógur væri ócommit-aður. Vinnulógur varðveittur í eftirfarandi skjalfestingarcommit og greinin `codex/shared-receipt-tables` send á GitHub; main óbreytt. Production-afhending bíður samþykkis eiganda. Engin gagnagrunnsbreyting er nauðsynleg fyrir útfærsluna.
- Staðbundið viðmót ræst aftur fyrir eiganda, án endurkeyrslu prófa eða lokasmíðar: `http://127.0.0.1:3126/fylgiskjol/2`; ný móttaka `/fylgiskjol/nytt`. Venjuleg innskráning sérstaks staðbundins prófbókara og opnun Töfluyfirferðar staðfest. Aðgangsupplýsingar eru í `.scratch/table-receipts/EIGANDI-ADGANGUR.txt` og fara ekki í Git. Bakgrunnsþjónn bindur aðeins 127.0.0.1, notar sama einangraða prófunargrunn og staðbundna skráageymsluhermun. Frumskjal viðmiðunaryfirlitsins endurhlaðið í þá hermun með hash-staðfestingu. Þjónninn er fyrir þessa prófunarlotu; ný innhlöðnar skrár í hermun eru ekki varanleg Production-geymsla. Enginn forritakóði breyttist við þennan lokafrágang.

## 2026-12-05 — Nova-raunpróf og uppruni fjárhæða staðfest

- Git-samræming lokið: staðbundið main fast-forwardað úr `6b2e2f7` í `c1c9141` (staðfest raunpróf og upprunagreining). Push á GitHub main úr `cf9eb66` í `c1c9141` og á lagfæringargrein úr `624ef3f` í `c1c9141` tókst. Aðalmappan er á main. Eini munur frá virkum Production-source `624ef3f` er canonical vinnulógur; þessi viðbót skráir samræminguna í sérstöku skjalfestingarcommit. Engin ný Production-virkjun vegna skjalfestingar. Afmarkað námundunar-/vistunar-/hleðsluraunpróf stenst; lokabókun er áfram á ábyrgð bókara og var ekki framkvæmd.
- Production-kóði: `624ef3ff9a7e2494ec8ac2d5fd2b4d3003747923`. Vercel-smíð `7J9nUcv84gZ5NVwvSxsZzFQzQPJB` (`greitt-workspace-ikn217yw3-glo-e-ggt.vercel.app`), Production rebuild frá 04.12 kl. 22:34 UTC, byggingartími 1m 37s. Fyrirliggjandi Ready-smíð var Promote-uð; Ready / Current og www.gloggt.is staðfest í Vercel í fyrri lotu. Engin önnur endurbygging framkvæmd.
- Fyrra raunpróf eiganda eftir virkjun sýndi enn aura: síðan las áður vistaðar bookingEntries. Hleðsla síðunnar endurreiknar ekki tillögu. Nýja reglan keyrir við myndun/endurbyggingu; afhending kóða ein og sér uppfærði því ekki fyrirliggjandi óafgreidda tillögu.
- Við framhald 05.12 kl. 08:49 sýndi Production #345/#766 þegar heilar fjárhæðir. Engin ný endurbygging framkvæmd í þessu framhaldi. Ný hleðsla sömu slóðar staðfesti tölugildi færslureitanna 5396, 160, 1000, 333 og kredit 6889; bókunaryfirlit, yfirferðargagnaspjald og innskattsfrádráttaryfirlit samræmdust. Debet=kredit=6889 og VSK=1000+333=1333. Þetta staðfestir vistuð gildi í nýrri server-hleðslu, ekki aðeins breytingu birtingarsniðs. Skjalið er enn óyfirfarið og óbókað; ekki smellt á yfirferð eða bókun. Nákvæmur tími/notandi síðustu endurbyggingar var ekki sóttur úr audit-gagnagrunni í þessu framhaldi.

### Uppruni: frumgögn, afleiðsla og bókunartillaga

- Nova-frumrit `BR2610-3870254`, dags. 31.10.2026, var opnað í núverandi frumskjalsviðmóti. Þar standa Farsími 6690 kr., Stofnun kröfu í heimabanka 199 kr., samtals 6889 kr. VSK-samantekt hefur einn stofn: 5556 kr., 24%, VSK 1333 kr., samtals með VSK 6889 kr. Þessar fjárhæðir eru frumupplýsingar; 5395.51 og 160.49 standa ekki á frumritinu.
- Eldri GLÖGGT-kóði `90735ff` úthlutaði nettóheild frumskjals hlutfallslega eftir brúttólínum: 6690 × 5556 / 6889 = 5395.505878937436, námundað í aura = 5395.51. Síðasta línan fékk afgang 5556 − 5395.51 = 160.49 (ónámunduð hlutfallsúthlutun 199 × 5556 / 6889 = 160.4941210625635). Þetta eru afleidd nettógildi GLÖGGT, ekki OCR-aukastafir eða breyting á frumskjali.
- 999.75 = 1333 × 75%; 333.25 = 1333 − 999.75. 75% er varðveitt bókaraákvörðun úr reglusögu, ekki fullyrðing á Nova-frumskjalinu. Ný regla úthlutar sama nettó 5556 í heilar krónur: 5396 + 160. Innskattur verður 1000 og ófrádráttarbær hluti er afgangur 333. Heild og VSK frumskjals haldast nákvæmlega.
- Forsenda hlutfallsúthlutunarinnar samræmist þessu frumriti: báðar þjónustulínur mynda alla heildina og VSK-yfirlitið hefur einn 24% stofn fyrir hana alla. Ekki fannst annar undanþeginn stofn eða sérgreint nettó/VSK fyrir hvora línu á frumritinu. Þetta staðfestir forsenduna fyrir þetta skjal; jöfn heild ein og sér staðfestir ekki rétta VSK-meðferð annarra skjala.

### Almenn regla GLÖGGT um uppruna fjárhæða

- Varðveita nákvæm frumgögn aðskilin frá afleiddum útreikningum og endanlegum bókunarfjárhæðum. Afleidd nettóskipting má ekki birtast eða vistast sem fjárhæð lesin af frumskjali. Rekja skal inntak, reiknireglu, VSK-forsendu, frádráttarheimild og námundunarreglu.
- Nota staðfesta línusundurliðun frumskjals þegar hún liggur fyrir. Hlutfallsleg skipting heildar er aðeins réttlætanleg þegar staðfestur sameiginlegur VSK-grunnur nær yfir línurnar; blönduð/undanþegin meðferð eða ósamræmi þarf sérstaka yfirferð. Námundun má aldrei fela ranga undirliggjandi forsendu. Þessi regla er almenn krafa eiganda, ekki Nova-sérlausn eða fullyrðing um nýja heildarúttekt allra lestrarleiða.
- Enginn nýr forritakóði, AI-köll, DB-leiðrétting eða breyting eldri bókana í þessu framhaldi. Frumrit var aðeins lesið; fyrri sjálfvirk próf varðveislu canonical-gagna og eldri heimildabókana voru ekki endurtekin. G01 óbreytt á `0f1dcbe8c629400df8d8c7e6bddfdf46defd4f64`.

## 2026-12-04 — Framhald eftir notkunarmörk: lokastaðfesting afhendingar

- Haldið áfram í C:\GLÖGGT á `fix/confirmed-accounting-rules-20261204` frá `90735ff8e1ac4c906d949b2eedeb43e6e59b6067`. Allar 10 fyrirliggjandi skrár varðveittar, þar af tvær nýjar námundunarskrár; engin endurvinnsla eða afturköllun.
- Yfirfarinn afmarkaður diff og `git diff --check` stenst. Byggt á áður skráðum 38/38 prófum, TypeScript og afmörkuðu ESLint; sú prófunarlota ekki endurtekin. Enginn nýr forritakóði bættist við í þessu framhaldi.
- GitHub staðfesti lagfæringargrein á `90735ff` og main á `cf9eb66`. G01-greinin óbreytt á `0f1dcbe`. Production á `90735ff` samkvæmt staðfestingu eiganda við upphaf framhalds.
- Næsta skref er commit/push þessara breytinga, Production rebuild án sjálfvirkrar lénavirkjunar, Ready/source-staðfesting og Promote; síðan raunpróf Nova #345/#766 og main-samræming. Engin AI-köll, breyting eldri bókana eða ný prufusíða í þessu framhaldi.

## 2026-12-04 — Almenn námundun bókunartillagna í heilar krónur

- Eigandi staðfesti í raunprófi `90735ff` að endurnýting bókunarþekkingar virkaði á Nova #345/#766. Nýr staðfestur galli: útreiknuð tillaga innihélt aura. Afmörkuð leiðrétting á sömu lagfæringargrein, án Nova-sérkóða eða breytinga á eldri bókunum.
- Sameiginleg `ISK_WHOLE_V1`-regla gildir í sjálfum útreikningi og vistun, ekki aðeins birtingu. Nettókostnaði og öðrum tillögulínum er úthlutað í heilar krónur eftir stærstu brotum; jöfn brot fylgja röð frumskjals. Heild úthlutunar helst nákvæm og síðasta smálína verður ekki neikvæð vegna safnaðrar námundunar. Sama hjálparfall nær til eldri snið-/reikningsvísbendingaleiðarinnar innan applyConfirmedBookingSuggestions.
- Frádráttarbær VSK er námundaður í næstu heilu krónu (0,5 upp); ófrádráttarbær VSK er afgangurinn af VSK-heild frumskjals. Því er aldrei námundað sjálfstætt á báðum hlutum með hættu á mismun. Fyrir heild 6.889, nettó 5.556, VSK 1.333 og 75% frádrátt gefur samþætta hermiprófið debet 5.396 + 160 + 1.000 + 333 og kredit 6.889; VSK er 1.000 + 333 = 1.333.
- Reglan er varðveitt með uppruna tillögu og VSK-lýsigögnum. Server-aðgerð fyrir síðari breytingu frádráttarhlutfalls á slíkri tillögu og forskoðun VSK-spjaldsins nota sömu reglu. Námskóðinn kann jafnframt að sannreyna nýjar staðfestingar í heilum krónum án þess að hafna réttu 75% hlutfalli vegna námundunar.
- Nákvæm canonical frumgögn, línufjárhæðir, VSK-grunnur og eldri upprunabókanir eru ekki yfirskrifuð af námundun. Ef sjálf heild eða VSK-heild frumskjals er ekki í heilum krónum getur kerfið ekki bæði varðveitt hana nákvæmlega og skipt henni í heilar krónur: þá er engin slík sjálfvirk VSK-skipting gerð og þarf yfirferð. Ófullkomin tillaga fær ekki tilbúinn mótreikning til að skapa jafnvægi.
- Afmörkuð próf: 5 námundunarpróf, 14 próf á snertum reglukóða, 12 samþætt rebuild/server-hjálparpróf og 7 aðgangs-/repository-próf, samtals 38/38. Prófað er m.a. nákvæmt debet/kredit-jafnvægi, VSK-samtala, hálfkrónur, 0%/100%, jöfn brot, margar litlar línur, endurtekin endurbygging og óbreytt nákvæm frumgögn/eldri bókun. TypeScript, afmarkað ESLint og git diff --check standast. Engin raunveruleg AI-köll, DB-skrif eða endurbygging #345/#766 framkvæmd við prófin.
- G01, schema og umhverfisstillingar óbreytt. Vefafhending þessarar námundunarleiðréttingar og staðfesting eiganda á henni eru ekki framkvæmd með staðbundnu prófunum; hún kemur sem framhald ofan á `90735ff`.

## 2026-12-04 — Framhald 13478cd: endurbygging nýtir varðveitta lokabókunarsögu

- Eigandi staðfesti að `cf9eb66` væri enn virk Production-útgáfa. `13478cd` hafði byggst successfully en EKKI verið Promote-uð. Endurbyggingarnar kl. 18:01/18:05 voru því framkvæmdar á eldri útgáfu, ekki samþykktarpróf á virkjuðu 13478cd. Tengingargatið og uppsöfnun stöðutexta í 13478cd voru engu að síður raunverulegir kóðagallar og eru lagfærð í þessu framhaldi.
- Afmarkaður lestur á áður þekktum heimildum #316/#736 og #317/#737 staðfesti gilda contentRevision=reviewedContentRevision=1, lokabókun, 75% USER_CONFIRMED-lýsigögn og bókunaratburði #1238/#1237 með notanda #13 og nákvæmum bókunarlínum. VSK-staðfestingar #1236/#1234 varðveita sama hlutfall og fjárhæðir. Engin frekari almenn gagnasöfnun, endurlestur eða breyting þessara skjala var framkvæmd.
- Endurbyggingarleiðin `rebuildDetectedDocumentBookingSuggestion → applyConfirmedBookingSuggestions` sækir nú viðeigandi varðveittar lokabókanir innan sama fyrirtækis þegar vantar nýjar reglur. Hún þarf ekki handvirkt „Læra reglur“ skref. Einungis bókuð, yfirfarin, óafgreidd-sem-tvírit og óafvirkjuð heimild með gildri efnisútgáfu er gjaldgeng. BOOK_RECEIPT-atburður með notanda þarf að samsvara skjali, foreldrisfylgiskjali, heild, fylgiskjalsnúmeri, approvedAt og öllum núverandi bókunarlínum. APPLY-atburður eða eldri reikningsmynstur nægir aldrei sem slík heimild.
- VSK-regla úr eldri sögu krefst auk þess samsvarandi SET_VAT_DEDUCTION_PERCENT-atburðar og USER_CONFIRMED-lýsigagna: notandi, tími, hlutfall, fullur VSK og skipting þurfa að standast samanburð. VSK-grunnur nýja skjalsins er sannreyndur sérstaklega. Fyrirliggjandi ný regla, afturköllun eða CONFLICT hefur forgang yfir endurleiddar ákvarðanir; ósamræmdar sögulegar ákvarðanir eru ekki leystar með ágiskun.
- Nýjar, notaðar ákvarðanir eru skráðar sjálfvirkt sem aðskildar CONFIRMED_DECISION_V1-reglur í sömu transaction og nýja óstaðfesta tillagan. Þetta er ekki breyting á eldri #577/#578 eða öðrum eldri reglum. Evidence-aðgerðin DERIVED_FROM_BOOKED greinir skýrt á milli nýrrar afleiðslu og gömlu ákvörðunarinnar. Varðveitt eru upprunaskjöl, companyId, efnisútgáfa, bókunaratburður, VSK-atburður, raunverulegur bókunaraðili, approvedAt, nákvæmar forsendur og notandi sem óskaði eftir endurbyggingu. Ekki er búinn til nýr yfirferðaratburður aftur í tímann.
- Heimildir eru endurstaðfestar með efnisfingrafari inni í vistunarfærslunni. Breytist heimild á milli lesturs og vistunar er vistun reglna/tillögu stöðvuð. Sama vörn gildir þegar afleidd regla er notuð aftur. Nýjar reglur og evidence eru skrifuð í lotum, ekki með einni fyrirspurnaröð fyrir hverja reglu. Núverandi upprunaspjald birtir upprunalegan bókunaratburð og VSK-staðfestingu.
- Sjálfvirk stöðuathugasemd er nú skipt út við endurbyggingu. Þekktar eldri GLÖGGT-árangurslínur og upphaflegur sjálfvirkur staðgengill eru hreinsuð úr núverandi óstaðfestu skjali; staðreyndir reiknings og aðrar athugasemdir varðveitast. Eldri heimildaskjöl eru ekki hreinsuð eða uppfærð.
- Samþætt hermipróf keyrir raunverulegu rebuild/apply server-föllin ásamt raunverulegri heimildagreiningu, útreikningi og skráningarhjálp. Aðeins auðkenning, gagnagrunnur, PDF-inntak og cache eru hermd. Upphaf: engar nýjar reglur, tvö gömul röng blanket-mynstur og staðfest eldri lokabókun með VSK-atburði. Niðurstaða fyrir sambærilegar gervifjárhæðir 6.889 / VSK 1.333: 5.395,51 á þjónustulykil, 160,49 á fjármagnsgjald, 999,75 innskattur, 333,25 ófrádráttarbær VSK og kredit 6.889. Frádráttarhlutfall 75% varðveitt; þrjár endurbyggingar skilja eftir eina stöðuathugasemd og búa ekki til endurtekin kennsluatvik. Þetta er hermipróf, ekki framkvæmd á #345/#766.
- 11 ný samþætt próf standast: heildarendurbygging, endurtekning, óstaðfest saga, úrelt yfirferð, ósamræmi við bókunaratburð, fyrirtækjaaðgreining, vantar bókunaratburð/VSK-staðfestingu, afturköllun, árekstur milli heimilda og breyting heimildar fyrir eða eftir fyrstu endurnýtingu. Einnig 7 afmörkuð server/repository-próf og 13 rökfræðipróf á snertum reglukóða, samtals 31/31. TypeScript, afmarkað ESLint og git diff --check standast. Engin óskyld heildarprófunarlota var keyrð.
- Unnið áfram á `fix/confirmed-accounting-rules-20261204` ofan á `13478cd`; G01 óbreytt. Engin schema/migration eða umhverfisbreyting. Engin AI-köll, skrif í Production-gagnagrunn, endurvinnsla raunskjala eða eldri bókana í þessari lotu. Eftir push þarf nýtt Production rebuild fyrir framhaldscommit og Ready/source-staðfestingu áður en Promote fer fram. Samþykktarpróf eiganda á #345/#766 bíður þess að þessi útgáfa verði virkjuð.

## 2026-12-04 — Samþykktarpróf Nova #345/#766 féll; 13478cd ekki samþykkt í raunvinnslu

- Eigandi tilkynnti óbreyttar brúttólínur 6.690 og 199 á 4400, kredit 6.889 á 2000, engan innskatt/frádráttarspjald og þrefaldan árangurstexta eftir endurbyggingu. Fyrri staðbundin próf staðfesta því ekki viðskiptalega niðurstöðu þessa raunverulega ferlis.
- Afmörkuð lesfyrirspurn staðfesti APPLY-atvik #1728 kl. 18:01:36.346 og #1730 kl. 18:05:17.230, á eftir REBUILD-atvikum #1727/#1729. Bæði nota tvær PRODUCT_PATTERN-línur, recurringEvidenceCount=0 og aiCalled=false. Bæði vantar confirmedRuleReuse; einnig vantar reitinn í núverandi extractionMetadata #766. Lýsingin inniheldur gamla árangurstextann þrisvar.
- Þessi vistun samræmist ekki apply-leið 13478cd: sú útgáfa skrifar confirmedRuleReuse bæði á skjal og í APPLY-atburð og notar annan árangurstexta. Sterk vísbending er því um eldri keyrða deployment/server-action leið í þessum tveimur tilraunum. Nákvæmt Production-source/deployment á þeim tímum er ÓSTAÐFEST; eigandi var beðinn um Vercel-slóð/hash. Ekki fullyrt að nýjasta lénastaða sé þekkt út frá eldri atvikum.
- #577/#578 eru enn ACTIVE, óbreytt frá kl. 16:04, með gömlu CONFIRMED_SINGLE_EXPENSE_ACCOUNT_DOCUMENT-forsendunni og án learningVersion=2. Gömlu PRODUCT_PATTERN-ákvarðanirnar, línulyklarnir og 4400 samræmast notkun þeirra. Atvikin varðveita þó ekki pattern-ID, svo nákvæm ID-tenging er endurgerð úr varðveittum mynstrum og kóða. 13478cd útilokar slík mynstur við vöruval án þess að breyta þeim í gagnagrunni.
- Sérstakur staðfestur annmarki í 13478cd, óháður deployment: rebuildDetectedDocumentBookingSuggestion kallar applyConfirmedBookingSuggestions, sem kallar loadReviewedRules/applyDecisions. Fyrirtæki #5 hefur ENGA CONFIRMED_DECISION_V1-færslu. Endurbygging myndar ekki nýjar reglur úr eldri yfirförnum heimildum; þær verða aðeins til við nýja yfirferð eða sérstaka „Læra reglur úr þessari yfirferð“ aðgerð. Fyrri afhending tengdi því ekki sjálfa endurbygginguna við þá fyrirliggjandi reynslu sem samþykktarprófið átti að nýta. Tæknilegu prófin gáfu applyDecisions þegar myndaðar reglur og náðu ekki yfir þessa heildarleið.
- Annar staðfestur galli: summaryNote er bætt aftan við previousSummary í hvert sinn sem tiltekinn staðgengilstexti finnst ekki. Staðgengillinn „Bókunarlyklar hafa ekki verið ágiskaðir.“ er ekki textinn sem varðveittur er á #766 („Bókunarlykill og greiðslumótreikningur hafa ekki verið ágiskuð; þau bíða staðfestingar.“). Eldri sjálfvirkar athugasemdir eru ekki skipt út. Þessi uppsöfnunarleið er enn í 13478cd.
- Framhald þarf að vera afmarkað: staðfesta raunverulega keyrða útgáfu; tengja endurbyggingu við rekjanlega, gilda eldri bókaraákvörðun án sjálfvirkrar breytingar á #577/#578 eða eldri bókunum; gera sjálfvirka stöðuathugasemd endurkeyranlega án margföldunar; bæta einu samþættu prófi fyrir endurbyggingu með engum fyrirfram stofnuðum nýjum reglum. Ekki lýsa 13478cd sem fullnægjandi út frá 24/24 einingaprófum.
- Í þessari greiningu voru engin AI-köll, gagnagrunnsskrif, endurbygging skjala, prófaendurtekningar, kóðabreytingar eða ný afhending framkvæmd. Afhending/main-samræming er ekki merkt lokið.

## 2026-12-04 — Afhending 13478cd: push lokið, Production rebuild bíður

- Eigandi samþykkti afhendingu `13478cd3089c3ec1a9e74e63fc62bbd6169897ec` með sömu Production-rebuild/Promote aðferð og fyrr í dag. Staðfest bein commit-röð: Production `cf9eb66bc04ef64581d5277195a5fbc53ef88336` → `6b2e2f75322391e08b42fd6e66bd43c4bb30a459` (aðeins canonical vinnulógur) → `13478cd`.
- Push á `origin/fix/confirmed-accounting-rules-20261204` tókst. Engin G01-breyting fylgir og main hefur ekki verið uppfært fyrir virkjun.
- Engin migration eða önnur gagnagrunnsuppsetning er nauðsynleg: enginn Prisma-schema/migration-munur er frá Production. Nýjar ákvarðanir nota fyrirliggjandi AccountingPattern/AccountingPatternEvidence, String-reiti og JSON-gögn. Engar umhverfisbreytur þarf að bæta við. Engin gagnaskrif eða sjálfvirk leiðrétting eldri mynstra var framkvæmd við afhendingarundirbúning.
- Production rebuild hefur ekki verið ræst eða staðfest í þessari lotu. Vercel-tenging/CLI er ekki tiltæk og bæði cua_repl og Computer Use/node_repl stöðvuðust við ræsingu hjálparferlis (`The system cannot find the path specified`). Eigandi var beðinn um Production rebuild fyrir nákvæmlega `13478cd`, án sjálfvirkrar lénavirkjunar, og deployment-slóð/Ready-staðfestingu.
- Stoppunktur: staðfesta Ready, source commit og Production-umhverfi; síðan Promote. Eftir staðfesta virkjun skal samræma Git main og aðalmöppu og ljúka afhendingarskráningu. Engar fyrri prófanir endurteknar. Samþykktarpróf eiganda verður endurbygging Nova #345/#766 án AI; prófið hefur ekki verið framkvæmt eða lýst sem staðfestu.

## 2026-12-04 — Almenn leiðrétting á staðfestum göllum í lærdómsferli

- Unnið í C:\GLÖGGT á `fix/confirmed-accounting-rules-20261204`, frá `6b2e2f7` (Production-kóði `cf9eb66` og staðbundin afhendingarskráning). Þetta er leiðrétting grunnvirkni samkvæmt samþykki eiganda, ekki Nova-sérlausn. G01-greinin er áfram `0f1dcbe8c629400df8d8c7e6bddfdf46defd4f64`.
- Fjármagnsgjöld teljast nú með þegar metið er hvort allt skjal hafi einn kostnaðarreikning. Jöfn fjárhæð ein og sér kennir ekki vörutengingu. Ótvíræðar fjármagnsgjaldalínur geta kennt sinn eigin reikning. Ósamrýmanlegar vörutengingar fá ekki handahófskennt síðasta reikningsval.
- Nýjar staðfestar ákvarðanir eru varðveittar aðskildar í núverandi AccountingPattern/AccountingPatternEvidence: kostnaðarreikningur, VSK-meðferð, frádráttarhlutfall og greiðslumótreikningur. Forsendur eru fyrirtæki, nákvæmt normaliserað seljandaheiti og vörusamsetning, ekki fyrri reikningsfjárhæð. VSK-hlutfall og greiðslumáti eru sannreynd sérstaklega við endurnýtingu.
- Endurnýting VSK er afmörkuð við sannreyndan eins-hlutfalls VSK-grunn sem nær yfir reikninginn, varðveitt frádráttarhlutfall og bókun sem samræmist þeim gögnum. Hún reiknar nýjar fjárhæðir, varðveitir afrúnunarjafnvægi og úthlutar nettókostnaði á viðeigandi línureikninga. Ófullnægjandi, blönduð eða ósamræmd VSK-gögn gefa ekki ágiskaða reglu; tillagan segir að VSK bíði ákvörðunar. Þetta er ekki almenn túlkun allra VSK-undanþága eða blandaðra VSK-reikninga. Greiðsluregla í þessari afmörkun tengir skjalfestan BANK_CLAIM við staðfestan viðskiptaskuldareikning; hún giskar ekki á banka út frá greiðslumáta einum.
- Lærdómur fer áfram fram í aukavinnslu eftir staðfesta yfirferð og getur ekki bakfært yfirferð bókara. Ný kennsluatvik varðveita notanda, upprunaskjal, review-audit, efnisútgáfu, línur og staðfest gildi. Sama yfirferð er ekki kennd aftur. Árekstur við fyrri reglu verður CONFLICT, ekki hljóðlát yfirskrift. Fyrirspurnir um fyrri reglur og ný evidence-skrif eru lotuð til að takmarka aukavinnu.
- Ný tillaga varðveitir notuð regla/evidence-auðkenni, gildi og útgáfu í extractionMetadata og AuditEvent. Eldra endurtekið snið varðveitir nú samsvarandi upprunaskjalaauðkenni. Sýndur texti aðgreinir heila sniðendurnýtingu, reikningsvísbendingar og aðskildar reglur. Lesinn en óafgreiddur VSK birtist sem viðvörun í núverandi færsluritli.
- Á núverandi fylgiskjalasíðu er „Þekking bókara og uppruni tillögu“. Þar getur heimilaður bókari sótt reglur, skoðað uppruna og kennsluatvik, leiðrétt reikning/frádráttarhlutfall eða afturkallað reglu með ástæðu. Allar breytingar varðveita fyrir/eftir-gögn og rétt notandaauðkenni. Virkt fyrirtæki, bókunarheimild, reikningstegund og útgáfa reglu eru sannreynd á server. Afturköllun og árekstur eru ekki sjálfvirkt afmáð við næstu yfirferð; viðkomandi ný regluákvörðun fer ekki fram hjá þeim með eldri tillöguleið.
- Bókari getur sérstaklega óskað eftir reglum úr eldri varðveittri yfirferð. Sú aðgerð krefst gildrar efnisútgáfu og raunverulegs yfirferðaratburðar með notanda; vanti þau gögn er ekki búin til saga. Engin slík aðgerð var keyrð á raunverulegum skjölum í þessari lotu. Fyrri tillögur eru ekki sjálfvirkt endurbyggðar við uppsetningu.
- Mynstur #577/#578 og evidence þeirra eru óbreytt. Almenn vörn heldur eldri blanket-mynstrum án staðfestrar nýrrar línutengingar utan sjálfvirkrar endurnýtingar og sjálfvirks endurnáms; þau eru sýnileg til sérstakrar afgreiðslu bókara. Engin ID-sérmeðhöndlun, eyðing eða gagnaleiðrétting var gerð. Engar eldri bókanir breyttust; endurnýting skrifar ekki endurlesnar línur í yfirfarin heimildaskjöl.
- Afmörkuð sannprófun með einangruðum gervigögnum: 13 ný rökfræðipróf, 7 próf á raunverulegum server-action/repository-kóða með hermdu gagnalagi og 4 próf á breyttu recurring-helper, samtals 24/24. Þau ná m.a. til fjármagnsgjalda, breyttra fjárhæða, 75%/0%/100%, afrúnunar, ósamræmds VSK, óvirkra reikninga, fyrirtækjaaðgreiningar, heimilda, útgáfuárekstra, uppruna og afturköllunar. Enginn gagnagrunnur eða AI-þjónusta var tengd í prófunum. TypeScript og ESLint á nýjum TS/TSX-skrám stóðust; git diff --check stóðst. Fyrsta afrúnunarprófið greindi JavaScript -0/0-samanburð í prófinu, lagað að raunverulegri auramörkun og endurkeyrt.
- Engar migrations, umhverfisbreytingar, Production-skrif, AI-köll, push eða vefafhending framkvæmd. Handvirk viðmótsprófun og raunveruleg vefafhending eru ekki staðfest með þessum staðbundnu prófum. Bókari heldur lokaábyrgð á öllum tillögum.

## 2026-12-04 — Afmörkuð greining: ósamræmd endurnýting Nova-bókunartillagna

Greining eingöngu með lestri Production-gagna og fyrirliggjandi kóða. Eigandi stöðvaði frekari gagnasöfnun; niðurstaðan hér byggir á þegar lesnum gögnum. Engin AI-köll, gagnagrunnsskrif, endurvinnsla, sjálfvirk bókun, kóðabreyting eða prófun framkvæmd. G01 óbreytt.

### Staðfestar orsakir og gögn

- September: #344 / undirskjal #764, BR2609-7344846, 6.779 kr. Atburður #1721, 04.12 kl. 15:58:39.969, skráir `aiCalled=false`, `recurringDebitReused=true`, `recurringTemplateEvidenceCount=3`, `recurringCreditReused=false`. Vistuð debet er 5.315 á 4400, 152 á 4980, 984 á 2520 og 328 ófrádráttarbær VSK á 4400; kredit 6.779 á 2000. Þetta er endurnýting fjárhæða úr heilu staðfestu debetsniði, ekki útreikningur nýrrar tillögu með lærðri 75% VSK-reglu.
- Október: #345 / undirskjal #766, BR2610-3870254, 6.889 kr. Atburður #1726, kl. 16:06:01.582, skráir `aiCalled=false`, `recurringDebitReused=false`, `recurringTemplateEvidenceCount=0` og tvær `PRODUCT_PATTERN`-línur. Vistuð debet er 6.690 + 199 á 4400 og kredit 6.889 á 2000. Lesinn VSK 1.333 kr. er í útdrættinum en engin innskattslína í tillögunni.
- `lib/receipts/recurring-booking.ts` krefst sömu heildar og sömu línufjárhæða ásamt samsvarandi línuheiti, a.m.k. tveggja yfirfarinna heimilda og samræmds bókunarsniðs. Hækkun farsíma úr 6.590 í 6.690 og kröfugjalds úr 189 í 199 rýfur samsvörunina. Vörulínuleiðin í `applyConfirmedBookingSuggestions` notar þá brúttólínufjárhæðir með lærðum reikningslykli án þess að flytja yfir eða reikna frádráttarhlutfall/VSK-skiptingu.
- Fyrirtækisbundin `AccountingPattern` #577 (`product:farsimi`) og #578 (`product:stofnun_krofu_i_heimabanka`) vísa bæði á 4400. Varðveitt evidence #577/#578 tengist #317 / undirskjali #737 (júlí, BR2607-2140760); #583/#584 tengist #316 / #736 (ágúst, BR2608-6685133). Septemberyfirferðin bætti við evidence #711/#712 úr #344 / #764 kl. 16:04:37 og hækkaði confidence úr 0,65 í 0,70 áður en októbertillagan var mynduð.
- Forsenda þessara evidence-færslna er `CONFIRMED_SINGLE_EXPENSE_ACCOUNT_DOCUMENT`. Námskóðinn flokkar 4980 fyrst sem `FINANCE_EXPENSE_ACCOUNT` vegna account.type=FINANCE_EXPENSE, þótt entryRole sé EXPENSE. Þá stendur aðeins 4400 eftir í EXPENSE_ACCOUNT-hópnum og `singleExpenseTeacher` kennir öllum vörulínum 4400 — líka kröfugjaldinu sem bókarinn hafði sett á 4980. Evidence fyrir kröfugjaldið vísar raunar í farsímalínuna, debet 5.315 á 4400. Þetta er staðfest almenn villa í ályktun námskóðans, ekki ósamræmt reikningsval bókarans.
- Engin `GlobalProductKnowledge`-færsla fannst fyrir þessa tvo nákvæmu vörulykla. Báðir tillöguatburðir skrá `learnedProductMatchCount=0`, context UNKNOWN og contextSource NONE. Fyrirtækisbundin reikningsmynstur eru því aðgreind frá almennri vöruþekkingu í þessari niðurstöðu.
- Hvorki #764 né #766 hefur varðveitt `vatDeduction`-lýsigögn. September fær 75% úr afrituðum fjárhæðum/texta (984 frádráttarbært + 328 ófrádráttarbært), ekki formlega yfirfærðri VSK-reglu. Í fyrri júlí- og ágústskjölum eru hins vegar varðveittar 75% staðfestingar notanda #13. VSK-spjaldið í `DetectedDocumentEntriesEditor.tsx` byggir á bókunarlínum eða vatDeduction-lýsigögnum; lesinn VSK í reikningsútdrætti nægir ekki. Október hefur hvorugt og því birtist hlutfallið ekki.
- Sami almenni árangurstexti um endurnýtingu staðfestra bókana án AI er notaður fyrir báðar leiðir. Jöfn debet/kredit staðfestir ekki rétta VSK-meðferð eða að heilt bókunarsnið hafi verið endurnýtt. Vörulínugreining september sýnir jafnframt kandidata á 4400 þótt endanleg tillaga hafi valið heilt debetsnið með 4980.

### Rekjanleikamörk — ekki fullkomlega varðveitt upprunasaga

- Atburður september varðveitir fjöldann þrjú, ekki auðkenni upprunaskjala. Endurgerð 120 nýjustu yfirförnu heimilda fyrir tillögutímann gaf þrjá sambærilega Nova hf.-reikninga með heild 6.779: #316/#736 (ágúst), #317/#737 (júlí) og #305/#618 (júní, BR2606-7598735). Þetta samræmist þremur heimildum og sama debetsniði. Ekki er þó hægt að kalla listann sjálfstæða varðveitta keyrsluslóð: kóðinn getur endurlesið eldri PDF-línur í minni og varðveitir hvorki þær milliniðurstöður né heimildaauðkennin með tillöguatburðinum. Enginn slíkur endurlestur var ræstur við þessa greiningu.
- Reikningsmynstrin og evidence-keðjan að 4400 eru varðveitt. Tillöguatburðirnir geyma hins vegar ekki nákvæm pattern-ID eða útgáfur þeirra. Tenging októbertillögunnar við #577/#578 byggir á skráðum PRODUCT_PATTERN-ákvörðunum, nákvæmum lyklum, evidence-tímum og kóðanum.
- Leitin að fyrri heimildum krefst yfirferðar, ekki endilega lokabókunar. Ekki skal jafna orðalagið „staðfestar bókanir“ við tryggingu um lokabókuð upprunaskjöl. September var yfirfarið kl. 16:04:33.775 og gat þegar kennt októbertillögunni.

### Afmörkuð almenn leiðrétting til samþykktar — ekki framkvæmd

1. Lagfæra `singleExpenseTeacher`: allir raunverulegir kostnaðarreikningar, einnig FINANCE_EXPENSE, þurfa að teljast með áður en öllum vörum er úthlutað einum lykli. Annars aðeins ótvíræð línutenging; óvissa verði sýnileg. Afmarka leiðréttingu þegar lærðra rangra mynstra út frá evidence, án sjálfvirkrar breytingar eldri bókana.
2. Aðgreina endurnýtingu reikningslykla frá staðfestri VSK-meðferð. Við breyttar fjárhæðir má ekki túlka reikningsmynstur sem fullgilda tillögu án VSK. Nýta aðeins rekjanlega, viðeigandi staðfestingu um frádrátt og gildan VSK-stofn; ef slíkt vantar sýna ólokna VSK-meðferð og kalla eftir ákvörðun bókara. Ekki álykta almenna 75% reglu út frá söluaðila einum.
3. Sýna VSK sem lesinn hefur verið en ekki afgreiddur, og greina skýrt á milli heils endurnýtts bókunarsniðs og tillögu að reikningslyklum. Varðveita upprunaskjöl, pattern/evidence-auðkenni og forsendur VSK-ákvörðunar með nýjum tillögum. Aldrei búa til eldri óskráða keyrslusögu eftir á.

Þetta er almenn leiðrétting á náms- og tillöguleiðinni, ekki sérlausn fyrir Nova. Engin framkvæmd leiðréttingar hafin í þessari lotu.

Þessi skrá varðveitir þróunarsögu GLÖGGT.

Markmiðið er að skrá:
- hvað var unnið
- hvað var prófað
- hvað tókst
- hvað mistókst
- mikilvægar hönnunar- og kerfisákvarðanir
- Git commit og deployment
- ólokin verkefni
- nákvæman stoppunkt fyrir næstu vinnulotu

## 2026-12-04 kl. 12:47 — Production-afhending og Git-samræming staðfest

- Eigandi staðfesti að Production-afhending `cf9eb66bc04ef64581d5277195a5fbc53ef88336` tókst kl. 12:47 og útgáfan sé virk á gloggt.is. Production rebuild/virkjun voru framkvæmd af eiganda með sömu afmörkuðu aðferð og fyrr um daginn.
- Raunveruleg bókhaldsvinna eiganda staðfesti að yfirferðarferlið virkar eftir lagfæringuna og öll 22 myndafylgiskjölin #322–343 hafa verið yfirfarin. Þetta er staðfesting eiganda, ekki ný sjálfvirk prófun eða sjálfstæð DB-athugun á hverju skjali.
- Afhenti kóðinn byggir á fyrri Production `85bde2a`. `a1a6607` varðveitir aðeins P0-skráningu móttökurekjanleika; `cf9eb66` afmarkar yfirferðarlagfæringu, próf og vinnulóg. Engin óafhent G01-virkni fylgir.
- Lagfæringargreinin `fix/review-auxiliary-timeout-20261204` var send á GitHub. Sjálfvirk Preview-bygging skilaði Failed; henni var ekki endurtekið og Preview-stillingum ekki breytt. Eigandi staðfesti síðar árangursríka Production-afhendingu.
- GitHub `main` var fast-forwardað úr `ae607cd` á nákvæmlega afhent `cf9eb66`. Aðalmappan C:\GLÖGGT var sett á `main` með sama kóða. Gamla local `main` (`d324ac8`, G01.6) var fyrst varðveitt á `preserve/main-g01-before-production-sync-20261204`. G01-greinin `utgafa/g01-preview-20261203` stendur óbreytt á `0f1dcbe8c629400df8d8c7e6bddfdf46defd4f64`.
- Þessi lokafærsla er varðveitt í sérstöku staðbundnu skjalfestingarcommit á `main`, án push, til að ræsa ekki nýja Vercel-byggingu vegna skjalfestingar. `origin/main` og Production-source haldast `cf9eb66`; eini viðbótarmunur staðbundins `main` er canonical vinnulóg.
- Engar fyrri prófanir voru endurteknar, engin ný AI-köll, engar gagnagrunns- eða umhverfisbreytingar og engin ný handvirk Vercel-afhending framkvæmd við Git-samræmingu. Almennar afkastamælingar eru áfram óloknar; árangur yfirferðarinnar er ekki fullyrðing um að allur fyrri seinagangur sé leystur.

## 2026-12-04 — P0: Yfirferð fellur við P2028 í aukavinnslu vöruþekkingar

**Afmörkuð lagfæring á `fix/review-auxiliary-timeout-20261204`, frá Production-source `85bde2a`. G01 óbreytt. Engin Production-skrif eða útgáfa framkvæmd í þessari lotu.**

- Eigandi tilkynnti hrun við „Merkja yfirfarið“ á #329 / undirskjali #749, Italiano, 01.08.2026, 7.880 kr. Skrifvarin Production-fyrirspurn staðfesti `reviewedAt=null`, `reviewedContentRevision=null`, `contentRevision=1`, engin bókun og foreldri `NEEDS_ATTENTION`. Enginn yfirferðaratburður var varðveittur; aðeins eldri sjálfvirkur Innsýn-atburður #1673 án notanda.
- Runtime-úttak eiganda: Prisma 7.9.1, `P2028`, `globalProductKnowledge.create()`, 5.000 ms transaction-timeout, 5.237 ms liðnar. Þetta er aldur útrunninnar færslu, EKKI mældur tími þessarar einstöku create-fyrirspurnar eða alls POST. Digest í loggi er `2166676814`, en á upphaflegri villusíðu `3319581422`. Slóð/tímastimpill/request ID fylgdu ekki; nákvæm tenging þessara tveggja keyrslna er því óstaðfest. Í source `85bde2a` er yfirferð eina aðgerðaleiðin sem kallar `learnGlobalProductKnowledgeFromReview`.
- Orsök færslubilunarinnar: yfirferð, nauðsynleg FinancialEvent-vinnsla, fyrirtækisbundin reikningsmynstur og almenn vöruþekking voru öll í sömu interactive transaction. Lærdómur við yfirferð er til að endurnýta staðfest reikningsval/vöruflokkun síðar; hann er aukavinnsla, ekki forsenda þess að yfirferð sé gild. P2028 í þessari aukavinnslu bakfærði því einnig yfirferð.
- Mælanlegt umfang fyrir #749: 4 varðveittar vörulínur og 5 bókunarlínur. Kóðaleið vöruþekkingar framkvæmir 4 DB-aðgerðir fyrir hverja nýja hæfa vöru og 5 fyrir hverja fyrirliggjandi hæfa vöru (nema evidence sé þegar til), raðbundið, auk reikningslesturs. Fyrirtækjamynstur framkvæma 3 aðgerðir á hvert útleitt mynstur. Þetta er talning kóðaleiða, ekki mæling á því hversu margar fyrirspurnir kláruðust í biluðu POST.
- Lagfæring: kjarnafærsla varðveitir yfirferð, revision, nauðsynleg fjárhagsgögn og `REVIEW_DETECTED_DOCUMENT` með staðfestum notanda, fyrirtæki, foreldrafylgiskjali, tíma og operation ID saman. Misheppnuð audit-vistun eða fjárhagsvinnsla bakfærir kjarnafærsluna áfram.
- PDF-endurheimt fyrir lærdóm, AccountingPattern og GlobalProductKnowledge eru færð í `after()` eftir commit/svar. Sérstök Serializable-færsla heldur lærdómi, evidence og lokaatburði saman; villa bakfærir aðeins þá aukavinnslu. Timeout er EKKI hækkað. Aukavinnsla tekur ekki fyrirtækjalás eða skriflás á frumskjal og breytir ekki yfirferðartíma, upprunagögnum eða bókunarlínum.
- Við vinnslu er rétt fyrirtæki og nákvæm yfirfarin revision/tími sannreynd. Breytt/ógilt yfirferðargrunnlag skilar SKIPPED. Varðveittur lokaatburður kemur í veg fyrir endurtekin skrif fyrir sama review-audit. Niðurstaða er skráð sem `REVIEW_LEARNING_COMPLETED`, `FAILED` eða `SKIPPED`, með notanda og tengingu við yfirferð. Allir nýir atburðir tengjast einnig foreldrafylgiskjali svo núverandi rekjanleikaspjald finni þá.
- `after()` er ekki varanleg verkefnaröð. Ef keyrsla stöðvast áður en niðurstaða vistast stendur varðveitt PENDING-beiðni í yfirferðaratburðinum; ekki er fullyrt að lærdómur hafi lokið. Mistakist aukavinnsla/audit er það einnig loggað með operation ID. Engin sjálfvirk endurkeyrsla eða nýr scheduler er innleiddur í þessari afmörkuðu lotu.
- Mælingum bætt við fyrir aðgang/gagnalestur, bið eftir transaction/fyrirtækjalás, yfirferð/fjárhagsvinnslu, audit og aðskilda lærdómsvinnslu. Þær þurfa ekki nýja umhverfisbreytu. Ekki liggja fyrir nýjar Production-tímamælingar eða staðfest afkastabót eftir útgáfu.
- Aðrir mögulegir flöskuhálsar, aðeins kóðayfirferð: fylgiskjalasíða endurles notanda/aðild eftir heimildaprófun og sækir allar undirskjalagreinar ásamt Innsýn-gögnum. Bókun bíður eftir `archiveReceiptFile` innan transaction; hjálparfallið notar almenna Prisma-tengingu og getur kallað Storage. Fyrirliggjandi síðubirtingar-/bókunar-PERF-línur þarf til að mæla vægi þessara þátta. Engin almenn endursmíði eða breyting á þessum leiðum núna. Innsýn-worker er ekki keyrður af „Merkja yfirfarið“.
- Morguncommits `1f95c1a` og `85bde2a` breyttu hvorki yfirferðaraðgerð né lærdómsreglum. Engin bein kóðaafturför fannst þar. Ekki er ályktað að allur seinagangur morgunsins eigi sömu orsök.
- Afmörkuð staðfesting: 7 hermipróf á raunverulegum action-kóða og 4 fyrirliggjandi revision/samkvæmnispróf standast (11/11); TypeScript og `git diff --check` standast. Próf sýna að P2028 í aukavinnslu skilur yfirferð eftir staðfesta með réttum actor-audit, en mistök í nauðsynlegri fjárhagsvinnslu/audit gera það ekki. Hermiprófin eru ekki raunverulegt PostgreSQL-samtímapróf eða Production-tímamæling. ESLint á nýju prófaskránni stenst; action-skráin hefur 10 fyrirliggjandi `no-explicit-any` villur og 2 viðvaranir utan breytingarinnar, engar nýjar.
- Fyrri P0-skráning móttökurekjanleika varðveitt sér í commit `a1a6607`; móttökuleiðrétting ekki tekin með hér. Enginn AI-lestur, handvirk SQL-leiðrétting bókhaldsgagna eða endurvinnsla #329 framkvæmd.

## 2026-12-04 — P0: Galli á grunnvirkni — rekjanleiki móttöku fylgiskjala

**Staða: staðfestur galli, óleystur. Forgangsleiðrétting afmörkuð; framkvæmd ekki hafin. Þetta er ekki ósk um nýjan eiginleika.**

### Ófrávíkjanleg hönnunarregla eiganda

Eigandi áréttaði 04.12.2026 að frá upphafi þróunar GLÖGGT hafi grundvallarreglan verið: **allar aðgerðir skulu vera skráðar og rekjanlegar.** Móttaka fylgiskjals fellur undir þessa reglu, óháð því hvort AI er notað, skjalið er eingöngu vistað eða bókun hefst síðar. Núverandi vöntun er brot á þessari hönnunarkröfu.

### Staðfestur galli og áhrif í raunverulegri bókhaldsvinnu

- Innsendandaauðkenni fylgiskjala er ekki varðveitt með fullnægjandi hætti. `Receipt` hefur stofntíma en hvorki sérstakan innsendanda né móttökuleið; textalýsing á borð við „Fylgiskjal úr síma“ kemur ekki í stað skipulagðrar móttökuskráningar. Núverandi `createReceipt` og `createManualReceipt` skrá ekki sjálfstæðan móttökuatburð með innsendanda.
- Skrifvarin Production-athugun hjá Sturla Ólafssyni (fyrirtæki #5) staðfesti vöntunina fyrir #310 / undirskjal #727. Frumskjalið var móttekið 25.09.2026 kl. 15:48:49; bæði Storage-owner-reitir voru tómir og enginn tengdur móttökuatburður auðkenndi innsendanda.
- Af 64 septemberfylgiskjölum fyrirtækisins báru 48 lýsinguna „Fylgiskjal úr síma“. Ekkert þeirra 64 hafði Storage-owner skráðan; enginn tengdur móttöku-/upphleðsluatburður fannst sem auðkenndi innsendanda. Sama vöntun Storage-owner var á 22 morgunfylgiskjölum #322–343 frá 04.12.2026.
- Varðveittar tvíritaviðvaranir tengja #338 / #758 við septemberfylgiskjal #314 / #732 og #340 / #760 við septemberfylgiskjal #310 / #727. Viðvörunin #339 / #759 vísar hins vegar á #337 / #757 frá sama morgni. Þetta eru viðvaranir, ekki sjálfvirk staðfesting tvírita.
- Gallinn kemur í veg fyrir að bókari geti staðfest hvort Sturla hafi sjálfur sent septembermyndirnar inn og eigandi sé nú að mynda sömu pappírsreikninga aftur. Hann torveldar upprunasannprófun, skýringar á tvíritaviðvörunum og ábyrgðarskiptingu í raunverulegu bókhaldi.
- Yfirferðarnotandi er ekki innsendandi. Atburður #889 varðveitir notanda #13 við yfirferðartengdan lærdóm fyrir #727; hann sannar ekki hver sendi #310 inn. Núverandi rekjanleikafyrirspurn sleppir jafnframt atburðum sem tengjast undirskjali beint með `entityType/entityId` án foreldratengingar.

### Nauðsynleg, afmörkuð leiðrétting

1. Varðveita innsendandaauðkenni úr staðfestu auðkenningarsamhengi þjónsins, móttökutíma þjónsins og skýra móttökuleið við **allar móttökuaðgerðir fylgiskjala**: síma/myndatöku, almenna upphleðslu, handvirka skráningu og innflutning sem stofnar fylgiskjöl. Ekki treysta notandaauðkenni úr innsendu formi. Greina móttökuleið frá efnisgerð, frjálsri lýsingu og AI-vinnsluham.
2. Tengja móttökuskráningu við rétt fyrirtæki og frumskjal og varðveita hana með stofnun fylgiskjals. Ekki tilkynna móttöku sem fullfrágengna ef nauðsynleg rekjanleikaskráning mistókst. Endurnýta núverandi heimildakerfi og atburðaskrá; varðveita frumskjal og tvítekningarvörn.
3. Skrá móttöku áður en valfrjáls AI-/bakgrunnsvinnsla hefst. `SAVE_ONLY`, `MANUAL`, AI-bilun eða síðari endurlestur mega hvorki sleppa móttökuskráningu né yfirskrifa upprunalegan innsendanda, tíma eða leið. Aðskilja auðkenni innsendanda, yfirferðaraðila og bókunaraðila.
4. Birta raunverulega varðveittar móttökuupplýsingar á frumskjalasíðu og í núverandi rekjanleikaspjaldi. Taka með beina undirskjalsatburði innan sama fyrirtækis. Vantar gögn skal sýna „Ekki skráð“, ekki álykta að kerfið eða síðasti bókari hafi verið innsendandi.
5. Við síðari framkvæmd skal sannreyna þessar móttökuleiðir afmarkað með gervigögnum, án raunverulegra AI-kalla. Gagnalíkansútfærsla og nauðsynleg migration skulu yfirfarin sérstaklega áður en þeim er beitt; engin slík vinna er hafin í þessari skráningarlotu.

### Eldri saga og stoppunktur

**Eldri óskráð saga verður aldrei búin til eftir á.** Ekki fylla innsendanda eða móttökuleið út frá fyrirtækiseiganda, núverandi innskráningu, yfirferðarnotanda, skráarheiti, textalýsingu eða tvíritatengingu. Aðeins sannar varðveittar heimildir má birta, með réttri merkingu á því hvað þær staðfesta.

Þessi lota varðveitir gallann og afmarkar leiðréttinguna meðan eigandi sinnir raunverulegu bókhaldi. Aðeins canonical vinnulóg er uppfært. Engar kóðabreytingar, prófanir, gagnagrunnsbreytingar, AI-köll, endurvinnsla eða sjálfvirk afgreiðsla tvírita. G01-vinna og samþykktu veflagfæringarnar eru ekki breyttar. Gallinn er áfram opinn sem P0.

## 2026-12-04 — Sýnileg gögn í viðvörun um mögulegt tvírit

- Afmörkuð framhaldslagfæring á `fix/tvirit-forsendur-20261204`, ofan á lokið AI-kostnaðarcommit `1f95c1a`. G01-greinin óbreytt og engar G01-breytingar teknar með.
- Núverandi gula viðvörunarspjaldið birtir varðveitta `duplicateOfDocumentId`-tengingu: fylgiskjals-/undirskjalsauðkenni, fylgiskjalsnúmer, söluaðila, kennitölu, dagsetningu, reikningsnúmer, fjárhæð og stöðu eldra skjals.
- Fyrirliggjandi innlestrargreining varðveitir eina tengingu og almennan AuditEvent-atburð, en ekki nákvæm samanburðarskilyrði við merkingu. Spjaldið segir það skýrt. Ekki er giskað á fleiri skjöl eða sögulegar forsendur.
- Sérmerktur samanburður á núverandi gögnum sýnir „Passar“, „Passar ekki“ eða „Vantar gögn“, með sömu stöðlun nafna/númera og fyrirliggjandi innlestur. Núverandi samanburður er ekki kynntur sem varðveitt ástæða eldri viðvörunar.
- Bein leið í eldra fylgiskjal/frumskjal og samanburður beggja frumskjala með núverandi `ReceiptReviewSourceViewer`. Skoðun er án breytingarhnappa innan samanburðarins.
- Heimild er sannreynd með `getCompanyAccess`; bæði skjöl og AuditEvent eru afmörkuð við sama fyrirtæki áður en undirritaðar frumskjalaslóðir eru fengnar. Vantar tengingu eða aðgengilegt skjal er það sýnt án ágiskunar.
- „Staðfesta tvírit“ og „Ekki tvírit“ haldast óbreytt. Engin breyting á greiningarreglum, sjálfvirk afgreiðsla, AI-köll, gagnagrunnsskrif eða endurvinnsla fylgiskjala.
- Afmörkuð próf: 7/7 standast á gervigögnum. Prófað er stöðlun, ósamræmi, vöntun gagna, staða skjala, óheimill aðgangur, fyrirtækjaaðgreining, glötuð tenging og birting beggja frumskjala. TypeScript (`--noEmit --incremental false`), ESLint á nýjum skrám og `git diff --check` standast.
- Engin push eða Production-útgáfa framkvæmd. Handvirk viðmótsprófun á vef bíður útgáfu.

## 2026-12-04 — Myndamóttaka án sjálfvirks AI-kostnaðar

- Sérgrein `fix/myndamottaka-an-ai-20261204` frá `origin/main` (`ae607cd`). G01-greinin `utgafa/g01-preview-20261203` varðveitt á `0f1dcbe8c629400df8d8c7e6bddfdf46defd4f64`; engar G01-breytingar fylgja lagfæringunni.
- Myndatökusíðan sendir sjálfgefið `SAVE_ONLY` með valinu „Vista án AI-lesturs“. Ný mynd endurstillir valið á vistun án AI.
- `createReceipt` sannreynir vinnsluval og les núverandi vinnslustillingu fyrirtækis. `SAVE_ONLY` eða `MANUAL` vistar frumskjal, fyrirtæki og tvítekningarlykla sem `NEW`, án bókunarlína og án þess að skrá `after`-vinnslu. Ógilt vinnsluval er hafnað fyrir vistun.
- Fyrirliggjandi óunnin fylgiskjöl sýna færsluna; núverandi „Lesa skjal“ er áfram tiltækt síðar með núverandi heimildum. Staðfest með kóðayfirferð; eigandi sér um handvirka viðmótsprófun.
- Aðrar innsendur beiðnir halda sjálfvirkri vinnslu nema fyrirtæki sé `MANUAL`. PDF-gátt, prompt, líkan og verðlagning óbreytt.
- Staðfest: 7/7 afmörkuð próf á raunverulegum action-kóða með einangruðum staðgenglum fyrir gagnagrunn, geymslu, Next og AI; TypeScript (`--noEmit --incremental false`); `git diff --check`.
- ESLint: engar nýjar villur. Myndatökusíða hefur fyrirliggjandi `img`-viðvörun. `receiptActions.ts` hefur sömu 11 `no-explicit-any` villur og 2 viðvaranir og grunnurinn, staðfest með lint á `origin/main`.
- Engin AI-API-köll, gagnagrunnsskrif, endurvinnsla #322–343, push eða Production-breyting. Afhending bíður viðmótsyfirferðar eiganda og útgáfu.

## Reglur

1. Nýjasta vinnulota fer efst.
2. Ekki breyta eldri niðurstöðum til að láta þær passa við nýja stöðu.
3. Ef fyrri ákvörðun breytist skal skrá nýja ákvörðun og vísa í þá eldri.
4. Aðeins staðfest próf skulu merkt sem staðfest.
5. Commit-hash og production-staða skulu skráð þegar við á.
6. Aldrei skrá lykilorð, API-lykla eða önnur leyndarmál.
7. Vinnudagbókin er þróunarsaga — ekki staðgengill fyrir Git.

---

## 2026-09-23 — Fylgiskjöl, deterministic reconciliation, Innsýn og AI-kostnaður

### Heildarniðurstaða dagsins

Vinnudagurinn færði GLÖGGT verulega nær markmiðinu **„gögn fyrst, AI síðan“** í Fylgiskjölum og Innsýn.

Meginlínan sem nú er komin í production er:

**frumgögn skjals → deterministic lestur → canonical identity → staðfest þekking → reconciliation → AI aðeins ef raunveruleg túlkunarþörf er enn eftir**

Samhliða fannst og lagaðist alvarleg Innsýn-villa þar sem uppsafnaðar YTD-lífeyristölur voru ranglega taldar sem janúartekjur.

---

### Fylgiskjöl — UI og frumskjal

Fylgiskjalalistinn og frumskjalaupplifunin voru hresst upp.

Production checkpoint:

- `4cfbeba` — `Hressa fylgiskjalalista og færa frumskjal inn í GLÖGGT`
- Vercel Production: **Ready**

Markmið breytingarinnar var meðal annars að frumskjalið upplifðist sem hluti af GLÖGGT sjálfu í stað aðskilins/ytra flæðis.

---

### AI-kostnaður — vandinn staðfestur

Fjögur ný Konto-skjöl frá Sturla fóru öll í AI þrátt fyrir að vera mjög stöðluð skjöl.

Rannsókn sýndi að:

- deterministic snapshot var þegar búið til áður en AI var kallað;
- en AI var samt alltaf keyrt;
- PDF með textalagi fór sem `PDF_TEXT_ONLY`, ekki sem heilt PDF-upload;
- breitt samhengi gerði þó inputið stórt, um 13k token á skjal í dæminu;
- receipt 295–298 kostuðu saman um 51,53 kr. í AI.

Þetta varð raunpróf á því að deterministic lestur þarf ekki aðeins að vera til staðar — hann þarf að geta **stöðvað AI-kallið alveg** þegar gögnin nægja.

---

### Deterministic Konto-gátt

Byggður var fail-closed parser fyrir stöðluð Konto-sölureikningsskjöl.

Read-only regression á receipt 295–298 gaf:

- 4/4 `matched: true`
- `analysisSource: DETERMINISTIC_TEMPLATE`
- `templateId: KONTO_SALES_INVOICE_V1`
- réttar dagsetningar
- rétt reikningsnúmer
- réttar heildarfjárhæðir
- rétt VSK
- jafnvægisbókanir

Production checkpoint:

- `c9c6e9f` — `Baeta vid deterministic AI-gatt fyrir Konto fylgiskjol`
- Vercel Production: **Ready**

Mikilvæg regla:

> Sérparserar mega vera adapterar yfir í canonical facts, en meginreglur GLÖGGT mega ekki verða vendor-hardcode.

---

### Canonical identity — sameiginlegur grunnur Fylgiskjala og Innsýnar

Greining á entity-gögnum sýndi að sama merking var oft til með mismunandi `identifierType`, t.d.:

- `POLICY_NUMBER`
- `SKIRTEINISNUMER`
- `CERTIFICATE_NUMBER`

og sambærilegt fyrir banka, mæla, lán o.fl.

Einnig kom í ljós að veik auðkenni, t.d. síðustu fjórir tölustafir greiðslukorts, mega ekki valda sjálfvirkri sameiningu.

Byggt var sameiginlegt canonical identity-lag með:

- alias-normaliseringu identifier types;
- canonical identifier type;
- styrkleikaflokkun auðkenna;
- sameiginlegum resolver fyrir Fylgiskjöl og Innsýn;
- fail-closed hegðun við óvissu.

Production checkpoint:

- `6a42a7d` — `Sameina canonical entity identity fyrir Innsyn og fylgiskjol`
- Vercel Production: **Ready**

Mikilvæg langtímaregla:

> Sama raunverulega entity á að hafa eina merkingarlega identity-línu þótt eldri gögn noti mismunandi identifierType.

---

### Deterministic reconciliation eftir staðfesta þekkingu

Byggt var reconciliation-lag sem reynir að endurmeta skjal út frá staðfestum facts og entity/account-tengingum áður en AI er kallað aftur.

Production checkpoint:

- `ebfe601` — `Baeta vid deterministic reconciliation fyrir fylgiskjol og Innsyn`
- Vercel Production: **Ready**

Meginhegðun:

- staðfest þekking fær forgang;
- canonical facts eru notuð;
- jafnvægi og nauðsynleg tengsl eru sannreynd;
- ef gögn nægja verður skjalið `RECONCILED`;
- ef gögn vantar er farið fail-closed;
- AI er fallback, ekki sjálfgefið næsta skref.

Handvirka aðgerðin „Lesa fylgiskjal aftur með AI“ er áfram skýr, viljandi AI-aðgerð.

---

### Sjóvá receipt 291 — canonical hydration og 0 ný AI-köll

Receipt 291 varð mikilvægt raunpróf.

Fyrra ástand:

- tvö `RECEIPT_ANALYSIS` AI-köll höfðu þegar verið gerð;
- eitt skírteini, `705186`, var til sem staðfest canonical entity;
- en vantaði sem `DocumentEntityLink`;
- reconciliation stoppaði því með `MISSING_ENTITY_LINK`.

Canonical link hydration var bætt við þannig að reconciliation má:

- finna vantað entity út frá sterku canonical identifier;
- nota aðeins ótvíræða staðfesta þekkingu;
- ekki stofna nýtt entity;
- fail-closed ef fleiri en ein staðfest samsvörun finnst;
- varðveita nýja SYSTEM-tengingu þegar örugg hydration tekst.

Production checkpoint:

- `5aff580` — `Laga canonical entity link hydration i reconciliation`
- Vercel Production: **Ready**

Read-only preview á receipt 291 staðfesti:

- `status: RECONCILED`
- `blockers: []`
- `canPromoteToBookable: true`
- `hydratedEntityLinkCount: 1`
- `INSURANCE_POLICY:705186->4620`
- allar 9 staðfestu tryggingatengingarnar nýttar
- bókun jafnaði nákvæmlega 85.677 kr.
- reason: ekkert nýtt AI-kall þurfti

Þetta er lykilpróf á nýju kostnaðarlínunni:

> Staðfest þekking + canonical facts + reconciliation á að geta leyst endurmat án þess að borga aftur fyrir sömu túlkun.

---

### Innsýn — YTD-villa í lífeyris- og greiðslusýn

Í Innsýn birtist janúar 2026 ranglega sem:

- `Óstaðfestur greiðandi`: 9.723.475 kr.
- Tryggingastofnun: 267.040 kr.
- samtals: 9.990.515 kr.

Read-only trace sýndi nákvæmlega hvaðan 9.723.475 kr. komu:

- júní YTD
- júlí YTD
- ágúst YTD

uppsafnaðar lífeyristölur voru allar með `periodStart = 2026-01-01` og því ranglega settar á janúar.

Niðurstaðan var því **ekki raunveruleg greiðsla og ekki bókun**, heldur aggregation-villa í Innsýn.

Lagfæring:

- YTD / annual / estimated / forecast / cumulative / fjölmánaða facts mega áfram vera varðveitt í Innsýn;
- þau mega ekki sjálfkrafa teljast sem rauninnkoma eins mánaðar;
- mánaðarsýn þarf að byggja á raunverulegum mánaðarlegum atburðum/facts.

Commit:

- `5cd1171` — `Laga manadartekjur og arssiu i Innsyn`

Production smoke-test staðfesti:

- janúar 2026 = **267.040 kr.**
- janúar er eingöngu Tryggingastofnun í þessari sýn
- 2026 heild janúar–ágúst = **4.107.145 kr.**
- 2025 mánuðir birtast ekki lengur inni í 2026-listanum
- `Staðan í dag` = 4.107.145 − 183.021 = **3.924.124 kr.**

---

### Innsýn — tímabilslag til framtíðar

Núverandi ársfilter er öryggisvörn, ekki endanleg framtíðarhönnun.

Innsýn þarf síðar sameiginlegt **selected period** lag sem getur stutt t.d.:

- þennan mánuð;
- síðasta mánuð;
- ársfjórðung;
- heilt ár;
- fyrra ár;
- síðustu 12 mánuði;
- sérvalið frá–til tímabil;
- samanburð milli tímabila.

Meginregla:

> „2026“ á ekki að vera hardcode-regla. Það er bara eitt valið tímabil.

---

### Innsýn — bókað, þekkt og bíður staðfestingar

Umræða um tryggingakortið leiddi til mikilvægrar almennrar reglu.

Innsýn þarf að halda skýrum aðskilnaði milli:

1. **Bókað**
   - aðeins staðfestar bókanir.

2. **Þekkt**
   - staðreyndir sem GLÖGGT þekkir úr skjölum, samningum, skírteinum, bankagögnum o.fl.

3. **Bíður staðfestingar**
   - þekkt áhrif sem mega ekki birtast eins og þau séu bókuð.

Canonical entity- og reconciliation-lagið má auðga Innsýn, en má aldrei breyta „þekktu“ sjálfkrafa í „bókað“.

Dæmi um betri framtíðarframsetningu trygginga:

- 9 þekkt skírteini
- bókuð iðgjöld: 0 kr.
- 9 skírteini bíða bókhaldslegrar staðfestingar

frekar en að sýna einfaldlega „0 tryggingar“ þegar kerfið veit meira en bókhaldið hefur enn staðfest.

---

### Explicit stable-prefix cache fyrir AI-lestur

Eftir að óþarfa post-confirmation AI-endurlestrar höfðu verið færðir yfir á reconciliation var næsti kostnaðarstaður fyrsti AI-lesturinn þegar AI er raunverulega nauðsynlegt.

Rannsókn sýndi að breytileg skjals- og fyrirtækisgögn voru áður of framarlega í promptinu til að sameiginlegi langi GLÖGGT-regluprompturinn nýttist vel sem cacheable prefix.

Breytingin færði:

**fyrir cache-breakpoint:**
- aðeins stöðugar GLÖGGT-reglur.

**eftir cache-breakpoint:**
- fyrirtækisupplýsingar;
- staðfest lán;
- AccountingPattern;
- yfirfarin bókunardæmi;
- staðfest tryggingarskírteini;
- Innsýn-tryggingahreyfingar;
- reikningslykil;
- deterministic PDF-texta/gögn;
- mynd/file input.

Einnig:

- `prompt_cache_options.mode = "explicit"`
- stöðugt `prompt_cache_key`
- `metadata.promptLayout = EXPLICIT_GLOBAL_PREFIX_V1`

Production checkpoint:

- `163b85c` — `Baeta explicit stable prefix cache i AI lestur`
- Vercel Production: **Ready**

---

### MIKILVÆGUR NÆSTI PRÓFUNARPUNKTUR — MÁ EKKI TÝNAST

**Ekki kalla AI sérstaklega bara til að prófa cache.**

Við næsta eðlilega fylgiskjal sem **raunverulega þarf AI** skal skoða:

- `AiUsage.inputTokens`
- `AiUsage.cachedInputTokens`
- cache-write/cached usage þar sem það er tiltækt
- `metadata.promptLayout`
- staðfesta að það sé:
  - `EXPLICIT_GLOBAL_PREFIX_V1`
- raunverulegan kostnað í krónum

Helst skal bera saman **tvö eða fleiri AI-skjöl unnin nálægt í tíma** svo sjáist hvort sameiginlegi prefixinn endurnýtist.

Fyrsta request eftir cache-write getur verið dýrara en venjulegt uncached input. Ávinningurinn á að koma við endurnýtingu.

Þessi mæling skal gerð **áður en næsta AI-kostnaðarlag er hannað**, svo ákvörðun byggi á raunverulegum GLÖGGT-gögnum en ekki tilgátu.

---

### Næsta AI-kostnaðarskref eftir cache-prófið

Ef cache-prófið staðfestir væntanlega hegðun er næsta líklega skref:

**deterministic context-routing**

Markmið:

- senda aðeins þau staðfestu lán, tryggingar, mynstur og önnur facts sem eiga raunverulega við skjalið;
- ekki senda breiðan fyrirtækislista inn í hvert AI-kall;
- halda hegðun fail-closed;
- nýta canonical identity til að velja samhengi;
- minnka input tokens án þess að veikja rekjanleika eða bókunaröryggi.

---

### Git / production checkpoints dagsins

Staðfestir production-checkpoints úr þessari vinnulotu:

- `4cfbeba` — Hressa fylgiskjalalista og færa frumskjal inn í GLÖGGT
- `c9c6e9f` — deterministic AI-gátt fyrir Konto
- `6a42a7d` — canonical entity identity
- `ebfe601` — deterministic reconciliation fyrir Fylgiskjöl og Innsýn
- `5cd1171` — Innsýn YTD-/árssýn lagfæring
- `5aff580` — canonical entity link hydration í reconciliation
- `163b85c` — explicit stable prefix cache í AI-lestri

Vercel sýndi nýjasta commit `163b85c` sem **Ready / Production**.

---

### Git-regla stendur óbreytt

Repo-ið inniheldur áfram gamlar eyðingar, copy-skrár og untracked möppur.

Regla:

> **Aldrei `git add .` í þessu repo.**

Alltaf stage-a aðeins nákvæmlega þær skrár sem tilheyra viðkomandi breytingu.

---

### Nákvæmur stoppunktur

1. Ekki framkalla AI-kall sérstaklega.
2. Við næsta eðlilega fylgiskjal sem þarf AI:
   - taka AI usage fyrir kallið;
   - staðfesta `EXPLICIT_GLOBAL_PREFIX_V1`;
   - skoða `inputTokens` og `cachedInputTokens`;
   - bera kostnað saman við fyrri AI-lestur.
3. Ef fleiri en eitt eðlilegt AI-skjal kemur nálægt í tíma:
   - bera sérstaklega saman fyrsta og næsta kall til að sjá raunverulega prefix-endurnýtingu.
4. Að því loknu:
   - meta hvort næsta kostnaðarlag verði deterministic context-routing.
5. Innsýn:
   - varðveita framtíðarverk um sameiginlegt selected-period lag;
   - halda aðskilnaði `Bókað / Þekkt / Bíður staðfestingar`.

---

## 2026-09-12

### Upphaf dags

Haldið áfram eftir vinnulotu 11.–12. september.

Staða við upphaf:
- Fjöltyngt GLÖGGT-viðmótslag komið upp.
- Full viðmótstungumál: íslenska, enska, pólska og serbneska.
- Innsýn staðfest fjöltyngd.
- Þjónustutímakerfi komið með grunn fyrir sjálfvirka og handvirka skráningu.
- Valin þjónustutímastilling: AUTO_PROMPT með 10 mínútna idle-mörkum.
- Commit `fed4e6c` komið í production.
- Vercel production staðfest Ready.

### Verk dagsins

- [ ] Stofna varanlega vinnudagbók í GLÖGGT-repo.
- [ ] Setja eldri lykiláfanga inn í dagbókina.
- [ ] Útfæra idle-spurningu þjónustutímakerfis.
- [ ] Prófa breytingar.
- [ ] Commit / deploy eftir því sem við á.

### Næsti tæknilegi punktur

Þjónustutímakerfið þarf að spyrja notanda þegar hann kemur aftur eftir óvirkni hvort óvirki tíminn eigi að teljast með í þjónustutíma.

---

# Eldri lykiláfangar

## 2026-09-11 → 2026-09-12

### Fjöltyngt GLÖGGT

- Lokið við kerfisbundna fjöltyngingu á GLÖGGT.
- Full viðmótstungumál:
  - íslenska
  - enska
  - pólska
  - serbneska
- UI-tungumál og tungumál efnis/AI eru aðskilin hugtök.
- Reikningsnúmer eru tungumálaóháð. Dæmi: `4400` helst alltaf `4400`.
- Stöðluð heiti mega þýðast en sérsniðin notendaheiti ekki sjálfkrafa.
- Innsýn var prófuð í röð:
  - íslenska
  - enska
  - pólska
  - serbneska
- Fjöltyngd Innsýn staðfest virk.

### Þjónustutími

- Grunnur lagður að þjónustutímaskráningu fyrir bókara/notanda.
- Þjónustutími er aðskilinn frá WorkLog / Vinnustund starfsmanna.
- Kerfið getur tengt tíma við valið fyrirtæki og verkhluta.
- Stuðningur við handvirka og sjálfvirka tímaskráningu.
- Tímagögn styðja sekúndur.
- Valin prófunarstilling:
  - `AUTO_PROMPT`
  - idle-mörk: 10 mínútur
- Ólokið:
  - spurning þegar notandi kemur aftur eftir idle um hvort óvirki tíminn eigi að teljast með.

### Git / production

- Commit:
  - `fed4e6c` — `Add multilingual UI, workflow settings and service tracking`
- Umfang:
  - 48 files changed
  - 3500 insertions
  - 1453 deletions
- `npx tsc --noEmit`:
  - 0 villur
- `npx prisma validate`:
  - staðfest
- `npx prisma migrate deploy`:
  - engar pending migrations
- Vercel Production:
  - Ready
- Production smoke test:
  - staðfest

---

## 2026-09-10

### Learned booking patterns

Stór áfangi í því að láta GLÖGGT læra af staðfestum bókunum án þess að hardkóða niðurstöður.

Staðfest dæmi:
- HS lærði leiðréttan mótreikning `1510`.
- Ergo lán `104907` hélt staðfestum skuldalykli `2220`.
- Sjóvá fjölskírteini varð jafnvægisbókun með sundurliðun.
- Sjóvá tilboð `851.853` var áfram Innsýn / non-bookable.
- TR og Sýslumaður zero-net skjöl urðu bókanleg án þess að undirliðir töpuðust.
- Endurgreiðsla bifreiðagjalds var leiðrétting á `4740` en ekki ný tekjufærsla.

Commit:
- `f6cb697`

Production:
- push á `main`
- Vercel Ready
- innskráning prófuð
- Fylgiskjöl prófuð

---

## 2026-09-09

### Sjóvá fjölskírteini

- Fjölskírteina greiðslukvittun var normalíseruð í sjálfstæð tryggingaskírteini í UI.
- Ekki lengur eitt sameinað trygginga-entity.
- Kerfið getur greint mismunandi tryggingategundir innan sama skjals.
- Dæmi:
  - fjölskylduvernd
  - lögboðin ökutækjatrygging
  - brunatrygging húseigna
- Bókunartillögur tengdar viðeigandi kostnaðarreikningum.
- Ákvörðun tekin um að vinna ekki frekar í tilteknu Sjóvá-skjalinu fyrr en frekari yfirferð færi fram.

---

## 2026-09-07 → 2026-09-08

### Innsýn og skjalavinnsla

- Bætt pension-payer detection í Innsýn.
- Commit:
  - `a4a8d51`
- Receipt processing flutt yfir í Supabase Storage.
- Commit:
  - `9ca6276`
- `createInsightJobForDocument` sett upp.
- Insight processing version:
  - `innsyn-v1`
- Persistent Insight job-vinnsla styrkt.
- Stale recovery bætt aftur inn síðar með:
  - `60ed275`

### Kennitala

- Grunnur að `lib/core/kennitala.ts`.
- Markmið:
  - staðfesta form
  - verja gegn ómögulegum dagsetningum
  - halda reglunum miðlægum

### Vinnulag

- Core-hönnun GLÖGGT skal áfram unnin í sameiginlegri umræðu.
- Önnur AI-tól aðeins fyrir afmörkuð verkefni.
- Mikilvægar hönnunarniðurstöður skulu varðveittar jafnóðum.

---

## 2026-09-04

### Insight worker

- Stale recovery endurheimt í Insight worker.
- Commit:
  - `60ed275`
- `npx tsc --noEmit` staðfest án villu.

### Innsýn – batch-regla

Ákvörðun:
- Bunkavinnsla má ekki vera háð því að notandi haldi sömu vafrasíðu opinni.
- Batch/job þarf að vera:
  - server-bundið
  - persistent
  - endurheimtanlegt
  - sjálfstætt fyrir hvert skjal

---

## 2026-09-03

### Lán og skuldareikningar

Hönnunarregla:

Þegar AI greinir nýtt lán eða lánsnúmer:
- má AI leggja til sérstakan skuldareikning
- má AI ekki stofna reikning sjálft
- notandi/bókari samþykkir stofnun
- varðveita skal tengingu:
  - lánveitandi
  - lánsnúmer
  - skuldareikningur

---

## 2026-09-01 → 2026-09-02

### VSK og reikningslyklar

- VSK-reglur styrktar.
- Account number + account name þurfa bæði að passa GLÖGGT-standard áður en default VSK-regla er notuð.
- Markmið:
  - verja imported / legacy chart of accounts
  - forðast ranga sjálfvirka VSK-flokkun

VSK-flokkar þróaðir í átt að:
- INPUT
- OUTPUT
- NONE
- EXEMPT
- REVIEW
- SYSTEM

Regla:
- öruggar tillögur mega fara í quick-approve
- REVIEW og SYSTEM mega ekki fara sjálfkrafa í gegn

### Fyrirtækjaskrá / RSK

Áður en GLÖGGT fer í almenna SaaS-notkun með mörgum viðskiptavinum:
- senda Skattinum skriflega fyrirspurn
- fá staðfestingu á fyrirhugaðri notkun Fyrirtækjaskrá API

---

## 2026-08-30 → 2026-08-31

### Mobile / PWA / aðgangur

- Mobile sett undir innskráningu.
- Óinnskráður notandi á `/mobile` fer á:
  - `/innskraning?next=%2Fmobile`
- PWA-virkni styrkt.
- Mobile ætlað að virka app-líkt á heimaskjá.
- Aðgangspóstur á að innihalda:
  - leið í GLÖGGT á tölvu
  - leið í GLÖGGT Mobile
  - stutta skýringu á uppsetningu Mobile sem app

### Verk

- WorkOrder og WorkLog þróað.
- CLIENT á ekki að geta stofnað ný verk.
- Vinnutímar:
  - 24 tíma snið
  - `HH:mm`

---

## 2026-08-28

### Öryggi og rekjanleiki

Ákvörðun:
- rekjanleiki á að vera kerfislægur eiginleiki í GLÖGGT
- ekki eingöngu tengdur VSK

Færslur eiga að varðveita eftir því sem við á:
- uppruna
- hver stofnaði / bókaði
- tímasetningar
- breytingar
- overrides
- ástæður mikilvægra sjálfvirkra ákvarðana

Hugmynd:
- sérstakur flipi/panel:
  - `Rekjanleiki`

---

## 2026-08-25 → 2026-08-27

### Banki

- Grunnur lagður að Banka-einingu.
- Módel:
  - Company
  - BankAccount
  - BankTransaction
- Síður:
  - `/banki`
  - `/banki/tengja`

Öryggisregla:
- aldrei nota `prisma migrate reset` á núverandi gagnagrunni til að leysa migration-vandamál.

### Framtíð – Afstemming

Afstemming verður sér Banki-undireining.

Hugsanleg staða bankafærslu:
- match
- review
- no match

Kerfið þarf einnig að geta fundið:
- bókaða GLÖGGT-færslu sem vantar samsvarandi bankahreyfingu.

---
Já. Ég er búinn að ganga frá dagbók dagsins þannig að við getum byrjað nýtt spjall án þess að missa þráðinn.

GLÖGGT – vinnudagbók 13. september 2026

Stærsti áfangi dagsins var Banki → Ársgreining 2025. Við færðum greininguna áfram frá einfaldri flokkun yfir í rekjanlegra kerfi þar sem grunnreglan er „gögn fyrst, AI síðan“. Bankagögn, mótaðilar, kennitölur, textar, upprunareikningar, endurtekningar og staðfest þekking eiga að gera eins mikið og hægt er áður en AI þarf að túlka eitthvað.

Við byggðum upp tvívíða greiningu þar sem GLÖGGT skilur nú á milli greiðslueðlis og tilgangsvísbendingar. Þannig getur færsla t.d. verið millifærsla eða kostnaðarstyrkur að greiðslueðli en samt tengst bifreið að tilgangi. Vissa og rökstuðningur fylgja hvorri vídd. Samantekt og rannsóknartafla nota sömu greiningarniðurstöðu svo þær eigi ekki lengur að segja sitt hvora söguna.

Við löguðum einnig stóra kortafærsluvandann. Almenn lýsing á debetkortafærslu má ekki sameina óskylda söluaðila í einn mótaðila. Kennitala og raunverulegur söluaðili fá nú forgang en kortaendingin varðveitist sem upplýsingar um greiðslumiðil. Langtímamódelið er bankareikningur → kort → korthafi → söluaðili → færsla → fylgiskjal/bókun, án þess að GLÖGGT giski á korthafa út frá innkaupahegðun.

Við aðgreindum m.a. Laun, Launatengd gjöld og Greiðslur til einstaklinga. Síðasti flokkurinn kemur í stað þess að kalla óstaðfestar greiðslur „verktakagreiðslur“. Bankinn má sjá vísbendingar um laun, en Launakerfið á síðar að staðfesta raunverulega launagreiðslu. Bankinn verður þá afstemmingar- og staðfestingarlag.

Við unnum mikið í rekstrarflokkun: húsnæði, veitur, fjarskipti, hugbúnaður, tryggingar, bifreiðar, ferðir, veitingar, matvöruinnkaup, skrifstofukostnaður, íþróttir/mót, sjoppa/endursala og veislur/viðburðahald. Endurgreiðslur, styrkir, framlög, kostnaðarstyrkir og bankagjöld eru jafnframt aðgreind eftir greiðslueðli svo þau skekki ekki venjulegan rekstrarkostnað.

Mótakostnaður þróaðist sérstaklega mikið. Mótareikningur er nú sterk vísbending um móta-/íþróttatilgang og GLÖGGT nýtir einnig samhengi eins og mót, iðkendur, fararstjóra, aldursflokka og staðfestingargjöld. Þetta náði mörgum færslum sem voru augljósar fyrir okkur en höfðu áður setið í óflokkuðu.

Við staðfestum síðan raunverulegt rekstrarsamhengi ýmissa mótaðila. Iðnmark og Ís-spor eru sjoppa/endursala; Nói-Síríus og Kólus eru líkleg sjoppu-/endursöluinnkaup. Kim Jong/Kim Yong Wings, Dominos Norðurhelli og Nings Hlíðasmára eru veitingar, og Löður er bifreiðarkostnaður. Penninn/A4 er að öllum líkindum skrifstofukostnaður.

Við fundum líka sérstakt mynstur í Riddaranum, Norðanfiski, Blómabúðinni Burkna, Vínbúðinni Álrúnu, Tertugalleríi og Blómabúð Mögdu. Þetta er veislu-/viðburðakostnaður og líklegt að a.m.k. hluti hans tengist lokahófi í lok tímabils. GLÖGGT á þó ekki að fullyrða „lokahóf“ nema dagsetningar og annað samhengi styrki þá niðurstöðu. Síðar getur Innsýn tengt slíkar færslur saman sem mögulegan sameiginlegan viðburð.

Við festum líka mikilvæga merkingarreglu: „Innheimt“ segir hvernig krafa var greidd en ekki hvað var verið að greiða fyrir. GLÖGGT má því ekki flokka alla innheimtukröfuna eftir innheimtuaðilanum. Skýr innheimtukostnaður má hins vegar fara sérstaklega í gjaldaflokk. Sama hugsun var notuð á eldsneytisstyrki: þeir eru ekki sjálfkrafa bein eldsneytiskaup.

Nákvæm byrjunarstaða næsta spjalls

Síðasti afhenti breytingapakkinn var gloggt-app-stadfest-veitingar-sjoppa-bifreid-20260913.zip.

Næsta reglulota er þegar ákveðin en ekki komin inn: Altis ehf., S Direct Lindir og Icetransport ehf. → Íþróttabúnaður; Emobi á Íslandi ehf. → Síma-/fjarskiptabúnaður frekar en fjarskiptaþjónusta; Te & Kaffi Borgartúni, Serrano Dalshrauni og Lemon Hjallahrauni → Veitingar.

Þar byrjum við næst. Ég hef líka varðveitt þessa lokastöðu sérstaklega svo nýja spjallið eigi að geta tekið við hér.

## 13. september 2026 – Ársgreining banka, flokkun og brú að ársreikningi

Stór vinnudagur í Banka / Ársgreiningu með raunverulegum gögnum frá árinu 2025.

### Helstu áfangar dagsins

- Ársgreining banka þróuð áfram samkvæmt „gögn fyrst, AI síðan“.
- Unnið með 10 bankareikninga og 1.314 bankafærslur.
- Heildarinnborganir í gagnasafni: 57.147.322 kr.
- Heildarútborganir í gagnasafni: 57.954.519 kr.
- Nettó peningaflæði: -807.197 kr.
- AI-kostnaður Ársgreiningarinnar hélt áfram að vera 0 kr. þrátt fyrir umfangsmikla greiningarvinnu.

### Útgjaldagreining

- Mótaðilasamsvörun og deterministic flokkun styrkt.
- Fjöldi þekktra rekstrarflokka staðfestur úr bankagögnum.
- Greiðslueðli og tilgangur færslu áfram meðhöndluð sem aðskildar víddir.
- Marteinn Ægisson:
  - 11 eldsneytisgreiðslur.
  - 20.000 kr. hver.
  - Samtals 220.000 kr.
  - Greiðslueðli getur áfram verið kostnaðarstyrkur en tilgangur er bifreiðakostnaður.
- Óflokkað útstreymi komið niður í 1.525.811 kr.
- Ákveðið að ekki skuli þvinga óvissar færslur í kostnaðarflokka eingöngu til að tæma óflokkaðan lista.

### Tengdar einingar / deildir

Sérstök meðferð sett inn fyrir fjárflæði milli tengdra eininga/deilda svo það birtist ekki sem venjulegur óþekktur rekstrarkostnaður.

Úr óflokkuðu útstreymi fóru m.a.:

- Knattspyrnudeild Þróttar Vogum: 3.771.663 kr.
- Ungmennafélagið Þróttur: 2.058.923 kr.

Samtals: 5.830.586 kr.

Mikilvæg hönnunarniðurstaða:
Kostnaðartegund, kostnaðarstaður/deild og fjárflæði milli tengdra eininga eiga að vera aðskildar víddir.

### Styrkjaflæði og ársreikningur

Rannsókn á Sveitarfélaginu Vogum sýndi sterkan rekjanleika:

- 13.415.000 kr. komu inn á styrkjareikning.
- Tvær greiðslur, 75.000 + 75.000 kr., samtals 150.000 kr., tengdust 150.000 kr. áframgreiðslu til Knattspyrnudeildar Þróttar Vogum.
- 13.415.000 - 150.000 = 13.265.000 kr.
- Sú fjárhæð samsvarar nákvæmlega línunni „Sveitarfélagið Vogar“ í ársreikningi 2025.

Þetta er notað sem rekjanleg vísbending og staðfestingarpróf, ekki sem regla sem neyðir bankagreiningu til að passa ársreikning.

### Samantekt Ársgreiningar

Nýr flipi:
Banki → Ársgreining → Samantekt

Samantektin sýnir nú m.a.:

- heildarinnborganir,
- heildarútborganir,
- líklega veltu / greiðsluuppgjör,
- óflokkað útstreymi,
- tekjuhlið,
- gjaldahlið,
- rekstrarkostnað eftir eðli.

Ákveðið að ítarleg „Brú að ársreikningi“ verði sérstakt undirlag/undirsýn undir Samantekt fremur en að gera aðalsamantektina of langa.

### Innsýn og bakfærsla

Í prófunarfélaginu fannst eitt bókað fylgiskjal:

- Pítan, 4.450 kr.
- Upprunaleg bókun: 4910 / 1510.

Gerð var handvirk spegil-/kreditfærsla:

- 1510 Debet 4.450 kr.
- 4910 Kredit 4.450 kr.

Eftir bakfærsluna sýndi Innsýn rétt:

- Staðan í dag: 0 kr.
- Innkoma: 0 kr.
- Útgjöld: 0 kr.
- Bókuð útgjöld: 0 kr.

Þetta staðfesti að Innsýn les nettó bókhaldsáhrif debet/kredit en ekki einfaldlega fjölda eða brúttóupphæð bókaðra fylgiskjala.

Næsta hönnunarverk:
Almenn „Bakfæra bókun“ virkni sem býr til spegilfærslu, tengir hana frumfærslunni og varðveitir ástæðu, notanda og tíma.

### Næstu skref

- Halda áfram með Brú að ársreikningi.
- Sýna Greint úr gögnum / Ársreikningur / Frávik.
- Halda áfram að byggja rekjanleika milli bankagagna, fylgiskjala, bókhalds og ársreiknings.
- Ekki elta óflokkaðar bankafærslur þar sem fylgiskjal eða önnur gögn eiga að veita svarið.

GLÖGGT – vinnuskýrsla 14. september 2026

Dagurinn fór að mestu í að styrkja Bankagreiningu, Innsýn og undirbúning ársuppgjörs, með áherslu á að halda GLÖGGT við grunnregluna okkar: gögn fyrst, deterministic greining næst, fylgiskjöl þar sem bankagögn duga ekki og AI aðeins þegar raunveruleg túlkunarþörf stendur eftir.

Bankagreining og rekjanleiki

Við kláruðum mikilvægt lag í rannsóknarflæðinu þannig að hægt er nú að fara frá Innsýn niður í nákvæmt rannsóknaratriði og þaðan í þær einstöku bankafærslur sem mynda niðurstöðuna.

Það þýðir að rannsóknin er ekki lengur bara tala eða samantekt. Hún er rekjanleg niður í frumgögnin án þess að rannsóknin sjálf breyti bókun eða flokkun.

Við löguðum sérstaklega vandamál þar sem samantekt hóps gat verið UNKNOWN þótt einstakar færslur innan hóps væru þegar flokkaðar. Nú byggir nákvæma rannsóknarsafnið á flokkun einstakra færslna, ekki eingöngu samantekt hópsins.

UNKNOWN kostnaðarflæði

Við unnum kerfisbundið með óflokkað útstreymi.

Áður var UNKNOWN:

55 færslur – 1.448.921 kr.

Eftir síðustu deterministic breytingar stendur eftir:

38 færslur – 1.327.037 kr.

Þar með leystust:

17 færslur – 121.884 kr.

Við tókum síðan mikilvæga hönnunarákvörðun: ekki þvinga þetta lengra.

Það sem eftir stendur inniheldur einmitt færslur þar sem mótaðili eða bankatexti segir ekki nægilega mikið einn og sér, t.d. JYSK, N1, Háskólaprent, Motus, Ríkissjóðsinnheimtur og sambærileg atriði. Þar eiga fylgiskjölin að koma með svarið.

Þetta varð því mjög góður raunprófshópur fyrir seinna flæði:

bankafærsla → fylgiskjal → staðfest flokkun → bókun.

Staðfestar deterministic reglur

Við varðveittum og prófuðum m.a. nýlegar staðfestar reglur fyrir:

Emobi á Íslandi → fjarskiptabúnaður.
S Direct Lindir → íþróttabúnaður.

Emobi-reglan ein færði 76.890 kr. úr UNKNOWN yfir í skilgreindan kostnaðarflokk.

Við ræddum Terra, Valdimar, Hlaupastyrk, launatengd gjöld og Minningarsjóð, en tókum meðvitaða ákvörðun um að ekki ofþjálfa kerfið á þessu eina prófunargagnasafni.

Það er mikilvægt framfaraskref í sjálfu sér: GLÖGGT á ekki að verða „snjallt“ með því að safna sértækum ágiskunarreglum sem bila hjá næsta viðskiptavini.

Ársreikningsvinnublað

Við byggðum nýjan ársreiknings-/ársuppgjörsgrunn undir:

/banki/arsreikningur?year=2025

Þetta er vinnublað, ekki fullbúinn ársreikningur.

Það notar aðeins þær tölur sem bankagreiningin getur stutt og reynir ekki að búa til efnahagsreikning eða samanburðartölur sem gögnin styðja ekki.

Styrkjatengt innstreymi og önnur óstaðfest flæði eru sérstaklega haldin utan formlegrar rekstrarniðurstöðu þar til bókhaldsleg staðfesting liggur fyrir.

Við héldum líka skýrum aðskilnaði milli:

bankagreiningar, rannsóknar, bókhalds og endanlegs ársuppgjörs.

Innsýn

Innsýn fékk frekari tengingu inn í nákvæmu bankarannsóknina.

Notandinn getur nú farið frá rannsóknaratriði yfir í færslusafnið sem liggur undir því og þaðan áfram í einstaka færslu.

Þetta styrkir það sem við höfum verið að stefna að í Innsýn:

Hvað vitum við?
Hvað bendir til einhvers?
Hvað vitum við ekki?
Hvaðan kemur niðurstaðan?

TypeScript og Git

Lokaprófið var hreint:

npx tsc --noEmit

engin TypeScript-villa.

Við settum síðan nákvæmlega 9 viðeigandi skrár í commit. Gamlar eyðingar, tímabundnar skrár, README-prófunarskrár og aðrar untracked möppur fóru ekki með.

Commit dagsins:

a3c3eb2
Improve bank research and add annual statement workpaper

Breytingin var síðan push-uð á main:

24d2fa8 → a3c3eb2

Þar með er stór áfangi dagsins kominn örugglega í GitHub.

Notendur og heimildir

Í lok kvöldsins kom upp atriði varðandi Skoðunaraðgang í „Notendur og heimildir“.

Gísli er áfram með almenna notendahlutverkið CLIENT, en þú ert nú búinn að veita honum skoðunaraðgang að gögnunum.

Það er rétt hönnunarlega að skilja þetta tvennt að:

CLIENT = almennt kerfishlutverk notanda.

Skoðunaraðgangur = heimild hans innan tiltekins fyrirtækis.

Við eigum síðar að sannreyna vistunarflæðið í UI betur, því skjárinn virtist ekki vista „Skoðunaraðgang“ eins og ætlast var til. Það þarf ekki að elta það frekar í kvöld.

Staðan í lok dags

Við endum daginn með mjög góðum varðveislupunkti:

Bankarannsóknin er rekjanleg niður í færslur.
UNKNOWN er komið niður í eðlilega óvissu í stað þess að vera þvingað niður með ágiskunum.
Ársuppgjörsvinnublað er komið inn.
Innsýn og bankagreining tala betur saman.
TypeScript er hreint.
Commit a3c3eb2 er á main.
Skoðunaraðgangur Gísla er kominn á gögnin.

Næsta vinnulota getur því byrjað frá hreinum og öruggum punkti, líklega annaðhvort á heimildakerfinu eða næsta stigi þar sem fylgiskjöl og bankafærslur eru látin vinna saman.

# 15. september 2026 – stór þróunar-, stöðugleika- og arkitektúrdagur

Dagurinn varð einn af stærri mótunardögum GLÖGGT hingað til. Fyrri hluti dagsins snerist að miklu leyti um að koma verkefnum, frestum, gagnaskilum, skilaboðum og pósthólfi í raunhæfan grunn, auk þess að leysa alvarlegt production-vandamál í gagnagrunnstengingum. Seinni hluti dagsins þróaðist síðan yfir í heildarendurskoðun á því hvað GLÖGGT á að verða sem kerfi og sérstaklega hvað Innsýn á að gera fyrir stjórnendur sem hafa ekki eigið fjármála- eða stjórnendateymi.

Dagurinn endaði með öruggum production-checkpoint á commit `af999d8` og ákvörðun um að hætta tímabundið að bæta einstökum hlutum inn í núverandi skipulag. Næsta stóra skref verður kerfisarkitektúr og nýtt heildarskipulag GLÖGGT áður en frekari stór UI-þróun heldur áfram.


## Production – Prisma / Supabase / Vercel

Alvarlegt production-vandamál kom upp þegar Innsýn fór að skila 500 villum.

Prisma fékk meðal annars:

`(EMAXCONNSESSION) max clients reached in session mode - max clients are limited to pool_size: 15`

Þetta var sérstaklega mikilvægt vegna þess að mjög fáir raunverulegir notendur voru inni í kerfinu. Vandamálið benti því frekar til tengingahönnunar en raunverulegs notendaálags.

Rannsókn á Supabase sýndi að:

- `DATABASE_URL` á að nota shared transaction-mode pooler fyrir runtime.
- `DIRECT_URL`/session-mode er ætlað öðrum þörfum, m.a. migrations.
- Production runtime hafði ekki verið sett upp eins og æskilegt er fyrir serverless/Vercel.

`lib/prisma.ts` var einnig lagað þannig að PrismaClient er endurnýttur í production innan warm Vercel instance.

Commit:

`f790627 – Fix Prisma client reuse for production`

Við uppfærslu `DATABASE_URL` í Vercel varð tímabundið annað vandamál vegna þess að allt `.env` formið hafði farið inn í Value reitinn:

`DATABASE_URL="postgresql://..."`

í stað þess að Value innihaldi eingöngu sjálfa PostgreSQL URI-slóðina.

Það olli Prisma `P1001` og öllum síðum datt tímabundið út.

Eftir leiðréttingu á Vercel environment variable og redeploy virkuðu bæði Heimasvæði og Innsýn aftur.

Production var síðan prófað á nokkrum síðum og virkaði eðlilega.

Mikilvæg framtíðarregla:

> GLÖGGT má ekki þurfa handvirkt refresh til að komast aftur í rétta stöðu.

Í komandi arkitektúrvinnu þarf því að skoða ekki aðeins UI heldur einnig:

- Prisma connection management
- gagnasókn
- server actions
- cache
- `revalidatePath`
- client/server state
- stærð einstakra síðna
- module boundaries
- hvaða gögn hver síða þarf raunverulega að sækja.

Fyrir fjölgun pilot-notenda þarf síðar að gera raunverulegt álagspróf með samtímis notkun á Heim, Innsýn, Banka, Fylgiskjölum o.fl. og fylgjast samtímis með Supabase connections og Vercel logs.


## Verkefni, lögbundnir frestir og gagnaskil

Verkefnakerfið tók stórt skref.

Lögbundin verkefni og frestir voru tengd betur við raunverulegt vinnuflæði og `ensureCompanyStatutoryTasks()` tengt inn á Heim og Verkefni þannig að verkefnin verði raunverulega til þegar notandi vinnur í kerfinu.

Mikilvæg aðgreining var fest:

1. Opinber skilafrestur.
2. Æskilegur skiladagur gagna frá viðskiptavini.
3. Fyrsti áminningardagur.

Þetta má ekki vera sami dagurinn.

Fyrir VSK getur t.d. opinber skilafrestur verið 5. október en bókari óskað eftir gögnum fyrr.

Gagnaskilaferlið gerir ráð fyrir að:

- viðskiptavinur staðfesti að öllum gögnum hafi verið skilað,
- bókari staðfesti að gögn séu nægileg,
- bókari geti óskað eftir frekari gögnum.

Þetta er almennur grunnur sem síðar getur einnig nýst fyrir laun, ársuppgjör og önnur gagnaskil.


## Staðgreiðsla og launagreiðendaskrá

Fyrirtæki var skráð á launagreiðendaskrá frá 15.09.2026.

Villa kom í ljós þar sem statutory task generator var að stofna verkefni fyrir síðasta lokna mánuð og hefði því stofnað ágústverkefni þótt fyrirtækið hefði ekki verið á launagreiðendaskrá þá.

Reglan var leiðrétt þannig að núverandi mánuður myndast þegar við á.

Staðfest verkefni:

`Staðgreiðsla og tryggingagjald – 2026-09`

Tímabil:

`1.9.–30.9.2026`

Skilafrestur:

`15.10.2026`


## Sjálfvirkur tímabilstexti

Áminningar eiga ekki að byggjast á handskrifuðum tímabilstexta.

Tímabil verkefnisins sjálfs á að framleiða textann.

Dæmi:

`VSK-gögn fyrir júlí–ágúst 2026`

og:

`Launagögn fyrir september 2026`

Þetta var gert fjöltyngt frá upphafi fyrir:

- íslensku
- ensku
- pólsku
- serbnesku.

Sama tímabilslag á síðar að geta farið í GLÖGGT-tilkynningar, tölvupóst og aðrar samskiptaleiðir.


## Almenn skilaboð og pósthólf

Í ljós kom að verkefni/frestir leysa ekki almenn samskipti milli bókara/stjórnanda og notenda fyrirtækis.

Því var skilgreind skýr aðgreining:

- Verkefni = eitthvað sem þarf að framkvæma eða fylgja eftir.
- Skilaboð = almenn samskipti sem þurfa ekki endilega frest.

Fyrsta útgáfa almennra skilaboða var byggð.

Prisma `CompanyMessage` var bætt við.

Við `prisma validate` kom í ljós að gagnstæð relation vantaði í `Company`. Það var lagað með:

`messages CompanyMessage[]`

Migration hafði þegar verið keyrð og þurfti því ekki að endurtaka hana eingöngu vegna relation-lagfæringarinnar.

Fyrsta end-to-end prófið tókst:

- skilaboð send,
- birtust á Heimasvæði,
- sendandi réttur,
- hægt að merkja sem lesið.

Pósthólf var síðan þróað áfram með:

- Móttekið
- Sent
- Geymt
- Rusl
- leit
- lesið/ólesið
- geyma/endurheimta.

Heimasvæði á aðeins að sýna fá ólesin skilaboð, ekki verða póstforrit.

Chrome Translate olli einnig líklegri hydration viðvörun með því að breyta `lang` í DOM. Ekki á að breyta `layout.tsx` eingöngu vegna þess nema vandamálið endurtaki sig án browser translation.


## Fyrirtækjabundin skilaboð og GLÖGGT þjónusta

Mikilvæg hönnunarákvörðun:

Skilaboð GLÖGGT eru ekki almennt Teams/chat-kerfi.

Venjuleg skilaboð eiga heima innan valins fyrirtækis.

Bókari sem sér mörg fyrirtæki sendir því alltaf skilaboð innan viðkomandi fyrirtækjasamhengis.

GLÖGGT þjónusta/Admin verður sérstök samskiptaleið.

Viðskiptavinurinn sér þjónustusvar sem frá:

`GLÖGGT`

en innri rekjanleiki varðveitir hvaða GLÖGGT Admin svaraði og hvenær.

Regla:

> Viðskiptavinurinn sér GLÖGGT. Kerfið veit hvaða stjórnandi framkvæmdi aðgerðina.

Sjálfgefið á framkvæmdastjóri/stjórnandi fyrirtækis að geta haft samband við GLÖGGT þjónustu. Síðar má veita öðrum sérstaka heimild.


## Notendaleyfi – hugmynd mótuð en ekki byggð

Fyrirtækjastjórnandi á síðar að geta séð:

- innifalin notendaleyfi,
- notuð leyfi,
- laus leyfi,
- möguleika á viðbótarleyfi.

Dæmi:

`3 af 3 notendaleyfum í notkun.`

Ef samningur heimilar sjálfvirka viðbót getur stjórnandi samþykkt viðbótarleyfi samkvæmt samningsverði.

Annars verður beiðni sjálfkrafa þjónustuskilaboð til GLÖGGT.

Samningsreglur eiga að vera gögn, ekki hardcode dreift um kerfið.

Þessi hugmynd var varðveitt en ákveðið að byggja hana ekki núna.


## Production checkpoint

Áður en farið yrði í stóru arkitektúrvinnuna var ákveðið að tryggja núverandi stöðu.

Vegna margra gamalla/untracked/deleted skráa var sérstaklega ákveðið að nota EKKI:

`git add .`

Aðeins viðeigandi skrár voru staged.

Staðfest fyrir commit:

`npx prisma validate`

og:

`npx tsc --noEmit`

Commit:

`af999d8 – Add tasks reminders and company messaging foundation`

Niðurstaða:

- 36 files changed
- 2065 insertions
- 271 deletions.

Push tókst:

`f790627..af999d8 main -> main`

Vercel sýndi síðan deployment:

- Ready
- Production.

Þetta er nýja örugga línan í sandinn fyrir næstu stóru vinnulotu.


# Eftir blund – kerfisarkitektúr GLÖGGT

Eftir að tæknivinnan var komin í öruggt checkpoint færðist umræðan yfir á stærri spurningu:

> Hvernig á GLÖGGT í raun að vera skipulagt þegar það er orðið miklu meira en bókhaldskerfi?

Ferskar möppur voru afhentar til arkitektúrrannsóknar:

- `app`
- `components`
- `lib`
- `prisma`
- auk `innflutningur`
- `mobile`
- `stjornbord`
- `verk`.

Fyrsta kortlagning sýndi um 69 raunverulegar `page.tsx` síður og um 46 Prisma models.

Þetta staðfesti að núverandi flata sidebar-skipulag er orðið barn síns tíma.

Ákvörðun:

> Ekki halda áfram að bæta stórum nýjum atriðum í núverandi sidebar áður en heildararkitektúr hefur verið endurhannaður.

Arkitektavinnan má:

- halda hlutum,
- færa þá,
- sameina,
- skipta upp,
- endurnefna,
- leggja niður úr UI ef þeir eru orðnir úreltir.

Góð virkni þarf ekki að vera áfram á sama stað bara vegna þess að hún er þegar til.

Regla:

> Varðveita það sem við lærðum af gömlu útfærslunni, ekki endilega formið sem prófunin tók.


## Fyrirtækið verður vinnuumhverfið

Ein sterkasta niðurstaða fyrstu arkitektúrumræðunnar:

> Fyrirtæki á ekki lengur að vera bara ein síða í sidebar.

Valið fyrirtæki á að verða sjálft vinnuumhverfið.

Fyrirtækið er annar meginás kerfisins.

Hinn ásinn er notandinn:

- hlutverk,
- heimildir,
- virkar einingar,
- verkefni,
- hvað þarfnast athygli.

Eigandi litla fyrirtækisins, bókari með tugi fyrirtækja, verkstjóri, starfsmaður á vettvangi og GLÖGGT Admin eiga því ekki að horfa á sama kerfið.


## Hagsýni sem arkitektúrregla

GLÖGGT á að geta orðið stórt án þess að byggja enterprise-flækju að óþörfu.

Spyrja þarf við hverja einingu:

- Þurfum við þessa síðu?
- Þurfum við sérstakt gagnalíkan?
- Getur sameiginleg þjónusta leyst þetta fyrir fleiri einingar?
- Geta deterministic gögn/reglur leyst þetta áður en AI er kallað?
- Er ávinningurinn þess virði miðað við þróun, rekstur og viðhald?

Markmiðið:

> Sem mest notagildi fyrir sem minnstan óþarfa kostnað og flækjustig.


# Upplifun GLÖGGT

Sameiginleg hönnunarstefna var orðað skýrar.

GLÖGGT á að vera:

- notendavænt,
- leiðandi,
- skiljanlegt,
- skemmtilegt,
- sannfærandi.

„Skemmtilegt“ merkir ekki barnalegt viðmót eða skraut.

Það merkir að kerfið svari notandanum, framvinda sjáist, hlutir klárist með góðri tilfinningu og notandinn upplifi stjórn frekar en baráttu við kerfið.

„Sannfærandi“ merkir að notandinn fái fljótt tilfinninguna:

> Þetta kerfi veit hvað það er að gera.

Sannfæringin á að byggjast á:

- skýrri forgangsröðun,
- faglegu útliti,
- góðu orðalagi,
- réttum upplýsingum á réttum stað,
- rekjanleika,
- skýrum mörkum milli þess sem GLÖGGT veit og þess sem þarf staðfestingu.

GLÖGGT á ekki að þykjast vita það sem gögnin styðja ekki.


# Innsýn – upprunasagan rifjuð upp

Kvöldumræðan leiddi aftur að upphaflegu ástæðunni fyrir Innsýn.

Notandinn rifjaði upp rekstur þar sem mjög mikið var að gera og því virtist reksturinn ganga ágætlega.

Dýr endurskoðandi/bókhaldsaðili sá um daglegt bókhald.

Hann vann vinnuna og rukkaði fyrir hana en var ekki leiðandi gagnvart stjórnandanum.

Reksturinn lifði í um 18 mánuði og var allan tímann í miklum mínus.

Stjórnandinn vissi það ekki.

Grundvallarspurningin var:

> Hvernig gat verið svona mikið að gera en fyrirtækið samt verið í bullandi mínus?

Þetta er upprunavandamálið sem Innsýn á að leysa.

Bókhald getur verið tæknilega rétt án þess að stjórnandinn skilji reksturinn.

Gögn eru ekki það sama og upplýsingar.

Upplýsingar eru ekki það sama og skilningur.

Innsýn á að brúa bilið.


# Innsýn sem stjórnendateymi litla fyrirtækisins

Stór fyrirtæki geta haft:

- fjármálastjóra,
- stjórnendateymi,
- stjórnendafundi,
- fjárhagsáætlanir,
- mánaðarskýrslur,
- starfsfólk sem fylgir frávikum eftir.

Litla fyrirtækið hefur oft ekkert slíkt teymi.

Framkvæmdastjórinn getur samt borið ábyrgð á:

- rekstri,
- sölu,
- starfsfólki,
- verkum,
- þjónustu,
- fjárhag.

Niðurstaða kvöldsins:

> Innsýn á að verða hluti af stjórnendateyminu sem litla fyrirtækið hefur ekki efni á að ráða.

Hún tekur ekki ákvörðunina af stjórnandanum.

Hún undirbýr upplýsingarnar sem gott stjórnendateymi hefði annars lagt á borðið:

- Svona stendur reksturinn.
- Þetta hefur breyst.
- Þetta er líkleg skýring.
- Þetta er framundan.
- Þetta er frávik frá áætlun.
- Þetta þarfnast athygli.
- Hér eru valkostir sem hægt er að skoða.


## Grundvallarmarkmið Innsýnar

> Framkvæmdastjóri sem skoðar Innsýn reglulega á að upplifa að hann þekki reksturinn sinn.

Og:

> Ekkert mikilvægt í rekstrinum ætti að koma stjórnandanum að óvörum ef GLÖGGT hafði nægar upplýsingar til að sjá þróunina eða benda á áhættuna.

GLÖGGT getur ekki séð ófyrirséða atburði sem engin gögn gefa vísbendingu um.

En ef gögnin sýna:

- lækkandi framlegð,
- vaxandi kostnað,
- versnandi lausafé,
- komandi stórar greiðslur,
- lán,
- skattaskuldbindingar,
- samninga sem renna út,
- óvenjulega þróun,
- taprekstur ákveðinna vara eða verka,

þá á stjórnandinn ekki að þurfa að uppgötva það sjálfur of seint.


# Framkvæmdastjóri þarf skoðunaraðgang

Skoðunaraðgangur stjórnanda er ekki munaður.

Stjórnandi sem ber ábyrgð á rekstrinum en lætur annan aðila sjá um bókhaldið þarf samt að geta skilið fjárhagsstöðuna.

Skoðunaraðgangur er ekki bókunarheimild.

Stjórnandinn þarf ekki að geta:

- breytt bókhaldsfærslum,
- bókað,
- breytt reikningslyklum,
- samþykkt VSK.

Hann þarf hins vegar að geta svarað:

- Hvernig gengur?
- Erum við að græða?
- Hvar erum við að tapa?
- Hvað eigum við?
- Hvað skuldum við?
- Hvað hefur breyst?
- Hvað er framundan?
- Hvað þarf athygli?

Innsýn á því ekki að vera undirskipuð bókhaldinu sem aukaskýrsla.

Hugsunin er frekar:

`Reksturinn → Innsýn`

Bókhald verður ein mikilvægasta gagnauppspretta Innsýnar ásamt Banka, Sölu, Launum, Verk, Vinnustund, samningum og öðrum rekstrargögnum.


# Innsýn á að gera reksturinn sýnilegan

Mannsaugað þarf oft sjónræna framsetningu.

Innsýn á því ekki að verða hefðbundið dashboard með tugum KPI-korta og kökurita.

Hún þarf að geta orðið sjónræn frásögn af rekstrinum.

Dæmi:

> Reksturinn er stöðugur. Lausafjárstaða er sterkari en fyrir þremur mánuðum, en rekstrarkostnaður hefur hækkað þrjá mánuði í röð. Tvær stærri greiðslur eru framundan næstu 14 daga.

Undir textanum á augað síðan að geta séð það sem textinn segir.

Möguleg framsetning:

- þróun yfir 6–12 mánuði,
- peningaflæði,
- tekjur → kostnaður → laun → skattar → það sem verður eftir,
- framtíðartímalína,
- frávik frá áætlun,
- sjónræn áhersla á það sem þarfnast athygli.

Markmiðið er:

> Ég sé fyrirtækið mitt.

Ekki aðeins:

> Ég sé bókhaldið mitt.


# Innsýn og fjárhagsáætlanir

Innsýn á síðar að geta hjálpað stjórnandanum að gera raunhæfar áætlanir úr raunverulegum gögnum.

Dæmi:

- markmið um framlegð,
- launakostnað,
- lausafé,
- fjárfestingar,
- sölu,
- kostnað.

GLÖGGT fylgist síðan með raunveruleikanum gagnvart áætluninni.

Kerfið á ekki að bíða til ársloka og segja:

> Áætlunin stóðst ekki.

Heldur segja nógu snemma:

> Við erum farin að víkja frá áætlun.

og hjálpa að finna hvar og hvers vegna.


# Frá viðvörun yfir í leiðsögn

Innsýn á ekki aðeins að segja:

> Framlegð hefur lækkað.

Hún á, þegar gögnin styðja það, að geta boðið:

> Það stefnir í lakari afkomu. Viltu skoða leið til að bæta framlegð um 2 prósentustig?

Síðan má reikna sviðsmyndir.

Dæmi:

- hvaða vörur standa illa undir kostnaði,
- hvaða þjónusta eða verk skila lítilli framlegð,
- hvað gerist ef verð breytist,
- hvað gerist ef sölumagn breytist,
- hvaða kostnaðarliðir hafa mest áhrif.

Mikilvæg regla:

GLÖGGT má ekki fullyrða að verðhækkun sé rétt ákvörðun ef það þekkir ekki markaðsviðbrögð.

Réttara er:

> Miðað við óbreytt sölumagn myndi þessi breyting færa framlegð nær markmiðinu.

Stjórnandinn tekur ákvörðunina.

Hugsanleg stjórnunarhringrás:

`GLÖGGT sér þróun`
→ `vekur athygli`
→ `útskýrir orsök`
→ `býður leiðsögn`
→ `reiknar valkosti`
→ `stjórnandi ákveður`
→ `GLÖGGT fylgist með árangrinum`.


# Ytri rekstrarbreytur

Innsýn á síðar að geta sett rekstur í samhengi við umhverfið þegar það skiptir máli.

Dæmi:

- verðbólga,
- launavísitala,
- raforkuverð,
- eldsneytisverð,
- vextir,
- gengi,
- hráefnisverð,
- flutningskostnaður,
- tryggingar,
- leiga,
- gjaldskrár.

Rafmagn var tekið sem dæmi.

Stjórnandi sér kannski aðeins að rafmagnsreikningurinn hækkaði.

Innsýn gæti greint:

> Rafmagnskostnaður hefur hækkað 18%. Notkun hefur aðeins aukist um 3%. Megnið af hækkuninni skýrist því af hærra einingarverði og gjöldum.

Ef rafmagn er mikilvægur framleiðsluþáttur getur tengingin orðið:

`rafmagnsverð ↑`
→ `framleiðslukostnaður ↑`
→ `framlegð ↓`
→ `nauðsynlegt söluverð breytist`.

Ekki á þó að vakta allt fyrir öll fyrirtæki.

Innsýn þarf að læra hvaða rekstrarbreytur skipta viðkomandi fyrirtæki raunverulega máli.

Hugsunin:

`rekstrarlíkan fyrirtækis`
→ `mikilvægar breytur`
→ `vöktun`
→ `fjárhagsleg áhrif`
→ `skýring fyrir stjórnanda`.


# Stjórnandinn þarf ekki að vita hvaða spurningar á að spyrja

Ein mikilvægasta niðurstaða kvöldsins:

> Stjórnandinn á ekki að þurfa að vita hvaða spurningar fjármálastjóri hefði spurt.

Innsýn á að vita hvenær slíkar spurningar þurfa að koma upp.

Þetta er sérstaklega mikilvægt fyrir lítil fyrirtæki sem hafa aldrei haft fjármálateymi og vita því ekki endilega hvað slíkt teymi myndi fylgjast með.


# Mismunandi fólk skilur gögn á mismunandi hátt

Ekki er víst að ein framsetning Innsýnar henti öllum.

Sumir skilja best:

- myndir og þróun,
- aðrir tölur,
- aðrir textaskýringar,
- margir blöndu af þessu.

Því kom fram hugmynd um að sama greiningin geti birst í nokkrum sýnum.

Mögulegir sýnarofar efst hægra megin:

`Blönduð | Myndræn | Tölur | Skýring`

Þetta eru ekki fjórar mismunandi Innsýnir.

Þetta er:

> ein greiningarvél, ein sannleikslína og nokkrar leiðir til að skilja sömu niðurstöðu.

Blönduð sýn er líklegur sjálfgefinn kostur:

- stutt skýring,
- sjónræn framsetning,
- lykiltölur.

Notandi getur síðan farið dýpra eftir þörfum.

GLÖGGT má muna val notandans.


# Mæla upplifun – ekki einstaklinga

Mjög áhugavert verður að sjá hvernig mismunandi hlutverk nota Innsýn.

Tilgáta sem má prófa, ekki gera að reglu:

- forstjórar gætu kosið eina sýn,
- stjórnendur aðra,
- bókarar þá þriðju.

Raunveruleg notkun á að kenna okkur þetta.

Mælingar mega vera samanteknar eftir hlutverkaflokkum en eiga ekki að verða eftirlit með einstaklingum.

Regla:

> Mæla upplifunina, ekki einstaklinginn.

Skoða má t.d.:

- hversu margir með skoðunaraðgang nota Innsýn,
- hvort þeir koma aftur,
- hvaða sýnir eru notaðar,
- hvaða greiningar eru opnaðar nánar.

Ef stjórnendur koma einu sinni inn og koma ekki aftur er það ekki sjálfkrafa sönnun þess að þeir vilji ekki Innsýn.

Það getur þýtt:

> Innsýn náði ekki að grípa þá eða gera reksturinn nógu skiljanlegan.

Þá er það hönnunarmerki.


# Kjarnasetningar dagsins

GLÖGGT:

> Notendavænt · Leiðandi · Skiljanlegt · Skemmtilegt · Sannfærandi

Innsýn:

> GLÖGGT á ekki bara að sýna stjórnandanum fleiri gögn. Það á að hjálpa honum að skilja fyrirtækið sitt nógu vel til að geta stjórnað því.

Og:

> Ef stjórnandi fylgist reglulega með Innsýn á ekkert mikilvægt í rekstrinum að koma honum að óvörum sem GLÖGGT hafði nægar upplýsingar til að sjá fyrir eða benda á.

Og:

> Stjórnandinn á ekki að þurfa að vera bókari til að skilja hvort fyrirtækið sé að græða eða tapa, hvers vegna það gerist og hvert stefnir.

Og:

> Litla fyrirtækið hefur ekki alltaf stjórnendateymið. Innsýn á að gefa því hluta af þeirri getu.

Og loks:

> Fyrst kortið, síðan húsið.


# Næsta stóra skref

Ekki halda áfram með staka stóra UI-eiginleika strax.

Næsta vinna er heildararkitektúr GLÖGGT:

1. Kortleggja núverandi kerfi.
2. Flokka hvað á að halda, færa, sameina, skipta upp eða leggja niður.
3. Teikna framtíðarupplýsingarkitektúr.
4. Skilgreina fyrirtækið sem meginvinnusamhengi.
5. Skilgreina hlutverka- og réttindamiðaða upplifun.
6. Teikna einingatré.
7. Skilgreina sameiginleg kerfislög.
8. Hanna Mobile sem hlutverkamiðað vinnuumhverfi.
9. Taka reliability/state/cache/revalidation/gagnasókn með í arkitektúrinn.
10. Teikna sjónræna mockupa áður en stór refactor hefst.

Sérstaklega þarf að teikna nýja Innsýn þannig að hægt sé að horfa á hana og spyrja:

> Grípur þetta mig?
> Skil ég reksturinn á nokkrum sekúndum?

Ef ekki, er hún ekki tilbúin.

höfum farið yfir svo mikið að það væri alveg ömurlegt að vakna á morgun og ég segði: „Já, hvað vorum við aftur að gera?“

Ég var að festa niðurstöður þessarar arkitektúrlotu núna, sérstaklega það sem við höfum mótað í kvöld um sameiginlega rekstrarkjarnann, Sölu/Afgreiðslu, Verk, Birgðir, reikningsgrunna, kaupheimildir, frjálsar sölulínur og hvernig Innsýn á að geta nýtt söguna síðar.

Varðandi hversu nálægt við erum að smíða: við erum mjög nálægt. Mér finnst við ekki þurfa margar svona heilar kvöldlotur í viðbót áður en við förum aftur í kóða.

Ég myndi þó vilja gera eitt milliskref áður en fyrsta stóra smíðin hefst: taka allt sem við höfum ákveðið síðustu daga og setja upp eina heildstæða GLÖGGT arkitektúrmynd/forskrift. Ekki 100 blaðsíðna ritgerð, heldur kort sem segir: þetta er sameiginlegi kjarninn, þetta eru rekstraratburðirnir, svona tengjast Verk/Sala/Birgðir/Innkaup/Vinnustund/Banki/Bókhald, þetta fer á Heim, þetta fer í Innsýn, og þetta stjórnast af Stjórnborði.

Þegar sú mynd stendur vil ég byrja að smíða grunninn undir nýju einingarnar, ekki byrja á fallegum Afgreiðsluskjá og uppgötva þremur vikum seinna að gagnalíkanið undir honum var of þröngt.

Þannig að ef ég ætti að staðsetja okkur núna:

Hugmyndavinna → nánast komin.
Arkitektúr → mjög langt kominn.
Samræmd lokaforskrift → næst.
Gagnalíkan/kjarni → þar byrjar smíðin.
UI eins og Afgreiðsla → kemur síðan mjög fljótt ofan á kjarnann.

Og þú mátt alveg fara frá tölvunni þegar þú vilt. 😄 Það sem við fundum í kvöld er ekki bara hangandi í síðustu tuttugu skilaboðunum lengur.

# GLÖGGT – vinnuskýrsla

**Dagsetning:** 16. september 2026
**Tímabil:** um 07:15–22:00
**Meginverkefni dagsins:** Arkitektúr GLÖGGT áður en farið er aftur í smíði

## 1. Stóra breytingin í hugsun dagsins

Vinnan í dag færðist enn lengra frá því að hugsa um GLÖGGT sem safn aðskildra kerfishluta og yfir í að skilgreina **sameiginlegan rekstrarkjarna**.

Í stað þess að spyrja:

* Hvernig smíðum við Verk?
* Hvernig smíðum við Sölu?
* Hvernig smíðum við Birgðir?
* Hvernig smíðum við Afgreiðslu?

var spurningin í auknum mæli:

**Hvaða rekstraratburðir eru sameiginlegir fyrirtækjum og hvernig látum við mismunandi atvinnugreinar nota sama kjarna með mismunandi hegðun og orðalagi?**

Meginreglan varð:

> **Fastur kjarni, breytileg hegðun.**

Þetta varð einn mikilvægasti rauði þráður dagsins.

---

# 2. GLÖGGT sem eitt rekstrarumhverfi

Við héldum áfram að móta heildarmyndina þar sem GLÖGGT á ekki að verða safn ótengdra eininga.

Möguleg kjarnatenging er í grófum dráttum:

**Bókhald ↔ Banki ↔ Sala ↔ Laun ↔ Verk ↔ Vinnustund ↔ Birgðir → Innsýn**

Heim og Stjórnborð liggja síðan utan um þetta sem tvö ólík vinnulög.

### Heim

Heim á fyrst og fremst að svara:

> **Hvað er að gerast og hvað þarf ég að gera núna?**

Þar eiga að koma verkefni, biðstaða, samþykktir, frávik, skilaboð og annað sem þarfnast athygli.

### Stjórnborð

Stjórnborð svarar:

> **Hvernig á fyrirtækisumhverfið mitt að virka?**

Þar eiga stjórnendur að geta stillt verkferla, heimildir, samþykktir, notendur, einingar og aðrar rekstrarreglur.

### Innsýn

Innsýn svarar:

> **Hvernig gengur reksturinn, hvers vegna og hvert stefnir?**

Þetta eru ekki þrjár útgáfur af sama skjánum.

**Heim = aðgerð.
Stjórnborð = stjórnun/stilling.
Innsýn = skilningur.**

Samt lesa þau öll sömu undirliggjandi rekstrarsögu.

---

# 3. Fyrirtækið sem vinnuumhverfi

Við styrktum hugsunina um að fyrirtæki sé fyrst og fremst **vinnusamhengi** en ekki bara síða í hliðarvalmynd.

Þegar notandi er inni í fyrirtæki eiga aðgerðir hans sjálfkrafa að tengjast því fyrirtæki nema sérstök ástæða sé til annars.

GLÖGGT á almennt ekki að biðja notandann aftur um upplýsingar sem kerfið veit þegar.

Tvær mikilvægar reglur halda því áfram:

> **Ekki biðja notandann að slá inn upplýsingar sem GLÖGGT veit nú þegar.**

og:

> **Ekki sýna val þegar notandinn hefur ekkert raunverulegt val.**

Notandi sem aðeins vinnur fyrir eitt fyrirtæki þarf því ekki stöðugt að velja fyrirtæki. Bókari eða annar fjöl-fyrirtækjanotandi þarf hins vegar skýrt fyrirtækjasamhengi.

---

# 4. Aðgangar, fólk og leyfi

Mikil vinna fór í að aðgreina fjögur hugtök:

1. **Identity** – einstaklingurinn sjálfur.
2. **Company Membership** – samband einstaklings við fyrirtæki.
3. **License/Seat** – greidd aðgangsrýmd fyrirtækisins.
4. **Company Data** – gögn fyrirtækisins.

Meginniðurstaðan:

> **Leyfið má endurnýta. Auðkenni einstaklingsins má ekki endurnýta.**

Ef fyrirtæki er t.d. með 50 Mobile/Verk-sæti og starfsmaður hættir má losa eða frysta sætið og úthluta því nýjum starfsmanni.

Nýi starfsmaðurinn fær hins vegar sitt eigið hreina auðkenni.

Gamli starfsmaðurinn heldur áfram að vera rétt skráður í sögunni:

* hver vann verkið,
* hver skráði tímann,
* hver samþykkti,
* hver framkvæmdi breytingu.

Fyrirtækisgögnin tilheyra fyrirtækinu en ekki einstaklingnum sem hafði aðgang að þeim.

---

# 5. 95/5 stjórnunarreglan

Við héldum áfram að festa þá stefnu að fyrirtæki eigi að geta stjórnað eigin umhverfi að langmestu leyti.

Markmið:

**um 95% af daglegri stjórnun fyrirtækis sé sjálfsafgreiðsla stjórnanda fyrirtækisins.**

GLÖGGT Admin kemur aðeins að hlutum eins og:

* þjónustusambandi,
* efsta stjórnendaaðgangi,
* yfirfærslu ábyrgðar,
* öryggisundantekningum,
* kerfisvandamálum.

Reglan:

> **GLÖGGT stjórnar kerfinu. Stjórnandi stjórnar fyrirtækinu.**

---

# 6. Verk varð eitt stærsta arkitektúrsvæði dagsins

Verk hélt áfram að þróast úr einfaldri verkbeiðni yfir í mögulega eina af stærstu rekstrareiningum GLÖGGT.

Við sáum sérstaklega möguleikann á að Verk/Mobile geti orðið alþjóðlega nothæfur hluti vegna þess að kjarninn er lítið háður íslenskri skattalöggjöf.

Almenn keðja:

**Verk → starfsmaður → tími → staða → myndir → efni → tæki → samþykki → lok**

Landssértæk lög eins og laun, skattar og bókhald geta síðan tengst utan á.

---

# 7. Mobile sem vettvangskerfi

Mobile á ekki að vera minnkuð útgáfa af desktop.

Fyrir starfsmann úti á vettvangi á upplifunin helst að vera:

> **Opna → byrja → vinna → skrá/mynda → klára.**

Notandinn á að þora að ýta.

Við gerðum einnig ráð fyrir að fyrirtæki geti haft tugi eða hundruð Mobile/Verk-notenda án þess að allir þurfi full GLÖGGT-notendaleyfi.

Þar þarf því að vera aðgreining milli fulls notanda og létts vettvangsaðgangs.

---

# 8. Verkstjórn og mannafli

Stjórnandamegin sáum við fyrir okkur sjónrænt skipulag frekar en eyðublaðakerfi.

Til dæmis:

**Starfsmenn/teymi ↔ Verk**

Stjórnandi getur:

* valið einstakling,
* valið hóp,
* úthlutað á verk,
* séð framtíðarverk,
* séð álag,
* séð framboð,
* séð hæfni/réttindi.

Kerfið á að geta stutt bæði föst teymi og tímabundna hópa.

---

# 9. Raðverk, verkflæði, forgangur og úthlutun

Við aðgreindum fjögur hugtök sem auðvelt væri annars að blanda saman:

### Raðverk

Röð verkefna eða stoppa.

### Verkflæði

Verk fer í gegnum ákveðin stig.

### Forgangsvél

Ákveður hvar nýtt verkefni lendir gagnvart öðrum verkefnum.

### Úthlutunarvél

Ákveður hver fær verkefnið.

„Næsti lausi“ má ekki bara þýða fyrsta manneskjan sem er laus.

Það þarf frekar að þýða:

> **Næsti lausi sem hefur rétta hæfni, réttindi, búnað og aðrar nauðsynlegar forsendur.**

---

# 10. Vinnuvélar, tæki og eignir

Við héldum áfram að móta almenna **Tæki/Eignir** hugsun.

Undir henni geta verið:

* vinnuvélar,
* bílar,
* verkfæri,
* götuljós,
* brunahanar,
* dælustöðvar,
* skilti,
* leiktæki,
* vegir,
* byggingar,
* vatns- og fráveitueignir.

Mikilvægt er að varðveita auðkenni sem fyrirtækið notar nú þegar.

GLÖGGT má hafa sitt innra auðkenni, en viðskiptavinurinn á ekki að þurfa að endurnúmera allan reksturinn sinn.

Regla dagsins:

> **Ekki láta viðskiptavininn endurskrá reksturinn sinn til þess að geta byrjað að nota GLÖGGT.**

---

# 11. QR á eignum

QR getur verið mjög öflug hraðleið.

Starfsmaður skannar QR á vél/eign og fær viðeigandi Mobile-síðu.

En QR má aldrei verða eina leiðin.

Ef límmiði skemmist þarf að vera hægt að finna eignina eftir númeri, leit eða annarri auðkenningu.

---

# 12. Vélar og mælastöður

Við ræddum skráningu vinnustunda/km véla.

Möguleg leið:

* starfsmaður tekur mynd af mæli,
* GLÖGGT les töluna,
* starfsmaður staðfestir,
* frumynd varðveitt.

Síðar getur gagnauppspretta verið telematics/API.

Mikilvægt:

**Vinnutími starfsmanns og keyrslutími vélar eru ekki sami hluturinn.**

Munur þeirra á milli getur verið vísbending til afstemmingar, ekki ásökun.

---

# 13. Vinnulota er ekki sama og verki lokið

Þetta var mikilvæg aðgreining.

Starfsmaður getur unnið 6,5 klst. og farið heim án þess að verkinu sé lokið.

Því eru aðskilin hugtök:

* vinnutími,
* vinnulota,
* staða verks.

Verk getur verið:

* í vinnslu,
* í bið,
* stöðvað,
* heldur áfram,
* lokið.

---

# 14. Ytri verktakar

Við mótuðum möguleikann á að verktaki geti fengið afmarkaðan öruggan aðgang án fulls GLÖGGT-reiknings.

Hann gæti skráð:

* komu/brottför,
* tíma,
* myndir,
* athugasemdir,
* efni,
* akstur,
* tæki,
* verklok.

Staðfest vinnuskýrsla getur síðan orðið sameiginleg sönnun fyrir kaupanda og verktaka án þess að einkagögn fyrirtækjanna blandist.

---

# 15. Samskipti sem sameiginleg þjónusta

Samskipti eiga ekki að vera bara „pósthólf“.

Skilaboð eru sjálfstæður hlutur og sendingarleið getur verið:

* GLÖGGT,
* tölvupóstur,
* bæði,
* síðar SMS.

Skilaboð geta tengst:

* Verki,
* reikningi,
* fylgiskjali,
* eign,
* fyrirtæki,
* aðila.

Mikilvæg regla:

> **Notandinn stjórnar pósthólfinu sínu. Hann stjórnar ekki með því sögulegum staðreyndum fyrirtækisins.**

Að eyða skilaboði úr pósthólfi má því ekki eyða viðskiptasögu eða audit-slóð.

---

# 16. Verk varð uppspretta rekstrarsögunnar

Ein sterkasta niðurstaða dagsins varð:

> **Verk er rekstrarsaga. Sala er afleiða hennar.**

Verk getur safnað:

* vinnu,
* efni,
* vélatíma,
* akstri,
* aðkeyptri þjónustu,
* samskiptum,
* myndum,
* samþykktum.

Þetta getur síðan myndað **reikningsgrunn**.

En reikningurinn má ekki breyta sögunni um hvað raunverulega gerðist.

---

# 17. Þrjú sannleikslög

Við aðgreindum þrjú lög:

### 1. Hvað gerðist?

Verk / Vinnustund / Birgðir.

### 2. Hvað ákváðum við að rukka?

Reikningsgrunnur.

### 3. Hvað seldum/reikningsfærðum við?

Sala.

Þetta gerir mögulegt að starfsmaður hafi unnið 4 klst. en fyrirtækið ákveði að rukka 3,5 klst. án þess að falsa vinnusöguna.

---

# 18. Sala – ekki reikningurinn sem miðja

Við færðum hugsunina frá því að reikningur sé miðpunktur Sölu.

Almenn keðja:

**Viðskiptavinur → það sem er selt → verð → afhending/framkvæmd → reikningsgrunnur → sala/reikningur → greiðsla**

En fyrirtæki þarf ekki alltaf að fara í gegnum öll skref.

Kaffihús getur verið:

**Vara → greiðsla → lokið.**

Verktaki getur verið:

**Tilboð → samþykki → Verk → reikningsgrunnur → reikningur.**

---

# 19. Tilboð

Tilboð er sjálfstætt viðskiptaskjal, ekki bara „óstaðfestur reikningur“.

Staðfest útgáfa þarf að varðveitast.

Ef tilboð verður að Verki eða Sölu má ekki yfirskrifa samþykkta útgáfu þess.

Aukaverk eiga að vera rekjanleg viðbót en ekki þögul breyting á samþykktu tilboði.

---

# 20. Aðili – ekki sér viðskiptavinatöflur alls staðar

Við héldum áfram með almenna **Aðili / Party** hugsun.

Aðili getur verið:

* einstaklingur,
* fyrirtæki,
* opinber aðili.

Sami aðili getur haft mörg hlutverk:

* viðskiptavinur,
* birgir,
* verktaki,
* tengiliður o.fl.

Viðskiptavinahlutverk bætir síðan við viðskiptaskilmálum eins og greiðslufresti, verðflokki, afslætti og reikningssendingu.

---

# 21. Reikningsviðskipti og kaupheimild

Í verkstæðisdæminu fundum við mikilvæga aðgreiningu.

Það að fyrirtæki geti verið í reikningsviðskiptum þýðir ekki sjálfkrafa að hver sem segist vinna þar megi skuldbinda fyrirtækið.

Dæmið var:

Einhver kemur og segir:

> „Settu þetta bara á B&M.“

Verkstæðið þekkir hvorki manninn né fyrirtækið nægilega vel.

Afgreiðslumaður gæti þá:

* óskað eftir tölvupósti frá ábyrgum stjórnanda,
* viljað sjá fyrirtækislén,
* hringt sjálfur í fyrirtækið,
* fengið munnlega staðfestingu frá ráðandi aðila.

Gmail er ekki sjálfkrafa höfnun; lítið fyrirtæki getur notað Gmail.

Meginniðurstaðan:

**Reikningsheimild fyrirtækis og kaupheimild einstaklings eru tveir mismunandi hlutir.**

GLÖGGT varðveitir hvernig heimild var sannreynd en afgreiðslumaður/fyrirtæki tekur ákvörðunina.

---

# 22. GLÖGGT tekur ekki rekstrarákvörðunina af fyrirtækinu

Verkstæðisdæmið var notað mikið til að stressprófa arkitektúrinn.

Við ræddum t.d. hvort verkstæði eigi að fá samþykki áður en viðgerð heldur áfram.

Niðurstaðan:

**Það er ákvörðun verkstæðisins.**

Siggi getur haft aðra stefnu en annað verkstæði.

GLÖGGT getur framfylgt valinni stefnu:

* samþykki alltaf,
* samþykki yfir ákveðinni fjárhæð,
* munnlegt samþykki,
* SMS,
* tölvupóstur,
* ekkert samþykki krafist.

En GLÖGGT á ekki að ákveða fyrir Sigga hvernig hann rekur fyrirtækið.

---

# 23. Samskipti við viðskiptavin

Við sáum fyrir okkur að viðskiptaatburður geti kveikt samskipti.

Dæmi:

**Bíll tilbúinn → senda SMS til viðskiptavinar.**

Fyrirtækið getur ákveðið hvort:

* SMS fari sjálfkrafa,
* starfsmaður staðfesti fyrst,
* SMS + tölvupóstur fari,
* annað ferli sé notað.

Þarna varð enn skýrari almenn regla:

> **Rekstraratburður → regla → aðgerð.**

---

# 24. Eitt Verk – margir reikningar

Við prófuðum aðstæður þar sem fleiri en einn greiðandi tengist sama Verki.

Niðurstaðan varð mjög einföld:

> **Einn reikningur hefur einn greiðanda.**

En eitt Verk getur myndað marga reikningsgrunna/reikninga.

Dæmi úr tryggingaviðgerð:

Viðgerð: 600.000 kr.
Sjálfsábyrgð eiganda: 100.000 kr.
Tryggingafélag: 500.000 kr.

Þá verða einfaldlega tveir reikningar sem báðir tengjast sama Verki.

Engin þörf er á „mörgum greiðendum á sama reikningi“.

---

# 25. Athugasemdir og skipulögð gögn á reikningi

Tryggingadæmið leiddi til annarrar góðrar aðgreiningar.

Á reikningi þarf að mega skrifa frjálsan texta, t.d.:

**Tjón nr. 12345678**

En ef GLÖGGT þekkir tjónsnúmerið á það einnig að geta verið skipulagt gagn sem tengist Verki/reikningi.

Reglan:

**Skipulögð gögn þar sem þau hafa tilgang + frjáls texti þar sem fólk þarf sveigjanleika.**

---

# 26. Greiðslukjarni

Við aðgreindum:

> **Sala segir hvað var keypt.
> Greiðsla segir hvernig það var gert upp.
> Krafa segir hvað er enn ógreitt.**

Ein sala getur því haft:

* kort,
* reiðufé,
* millifærslu,
* inneign,
* fjármögnun,
* reikning,
* fleiri en eina greiðslu.

Greiðsluleiðir eiga að vera almennar og þjónustuveitendur tengdir með adapter-lagi.

---

# 27. Kortaposar

Við aðgreindum tengdan og ótengdan posa.

### Tengdur posi

GLÖGGT sendir upphæðina og fær niðurstöðu til baka.

### Ótengdur posi

Starfsmaður slær upphæðina sjálfur inn í posa og staðfestir síðan í GLÖGGT.

Tenging er betri upplifun en má ekki vera eina leiðin.

---

# 28. Kortauppgjör og banki

Við ræddum að kortafærslur greiðast ekki endilega allar út á sama tíma.

Rétta keðjan er:

**Sala → kortagreiðsla → greiðsluþjónusta → uppgjör → bankafærsla → afstemming**

GLÖGGT má ekki gera ráð fyrir að allar kortagreiðslur komi inn næsta dag.

Uppgjörstími getur farið eftir:

* kortategund,
* greiðsluleið,
* samningi,
* þjónustuveitanda,
* helgum,
* gjaldmiðli.

Bankinn fær síðan oft eitt nettóuppgjör fyrir margar sölur frekar en eina bankafærslu fyrir hvern kaffibolla.

---

# 29. Kassalota

Við aðgreindum söludag, kassauppgjör og bankauppgjör.

Möguleg keðja:

**Kassi → opna lotu → færslur → loka → telja → bera saman → staðfesta**

Reiðufé:

**upphafssjóður + staðgreiðslusala − úttektir = vænt staða**

Starfsmaður telur raunverulega stöðu og mismunur varðveitist rekjanlega.

Ekki gera ráð fyrir einu uppgjöri á miðnætti; vaktaskipti geta líka lokað kassalotu.

---

# 30. Rafrænir reikningar

Rafrænn reikningur á að vera sendingarleið, ekki sérstök tegund Sölu.

Keðja:

**Reikningsgrunnur → reikningur → staðfesting → sending → viðtakandi → krafa → greiðsla**

Sami staðfesti reikningur getur farið:

* rafrænt,
* í tölvupósti,
* sem PDF,
* í landssértæka þjónustu.

Landssértæk sendingarkerfi eiga að vera adapterar utan við sölukjarnann.

---

# 31. Vara og þjónusta fóru að renna saman í einum kjarna

Seinni hluti dagsins leiddi okkur að mjög mikilvægri einföldun.

Fyrir notandann eru þetta mismunandi hlutir:

* vara,
* þjónusta,
* vinna,
* efni,
* akstur,
* vélatími.

En undir húddinu eru þau að stórum hluta skyld fyrirbæri:

> **Eining → magn → mælieining → verð/kostnaður → hegðun → rekstraratburður**

Dæmi:

* 2 bremsudiskar,
* 14 m³ mold,
* 35 l olía,
* 127 km akstur,
* 3,5 klst. vinna.

Mismunandi orð fyrir fólk, en sameiginleg hugsun fyrir GLÖGGT.

---

# 32. Mælieiningar

Við tókum sérstaklega fram að magn er ekki alltaf „stk.“

GLÖGGT þarf að geta unnið með m.a.:

* stk.
* kg
* g
* l
* ml
* m
* m²
* m³
* km
* klst.

Umreikningur má vera til þegar hann er raunverulega skilgreindur.

En kerfið má ekki t.d. umbreyta kg í lítra án þess að vita eiginleika efnisins.

---

# 33. Birgðir = hreyfingar

Þetta varð enn sterkari regla í dag.

Birgðastaða á ekki bara að vera tala sem einhver breytir.

Hún verður til úr rekjanlegum hreyfingum.

Dæmi:

**2 bremsudiskar teknir úr lager → birgðahreyfing strax.**

Reikningurinn getur beðið í þrjá daga.

Lagerinn má ekki bíða í þrjá daga með að vita að diskarnir séu farnir.

Ef röng vara er tekin og síðan skilað:

**út → inn → rétt vara út**

Ekki yfirskrifa fyrri atburð eins og hann hafi aldrei gerst.

---

# 34. Reikningsgrunnur getur beðið

Í verkstæðisdæminu kom skýrt fram:

Ef vantar varahlut eða verkið er ekki tilbúið:

> **Reikningsgrunnurinn fer á bið.**

Hann er lifandi vinnugagn meðan verkið stendur yfir.

Nýr tími, efni eða kostnaður getur bæst við.

Þegar verki lýkur er reikningsgrunnurinn yfirfarinn og síðan verður reikningur til.

---

# 35. Efni þurfa ekki alltaf að fara á lager

Jarðverktakadæmið var mikilvægt.

14 m³ af mold sem er sótt hjá birgja og keyrt beint á verk er ekki endilega lager.

Mögulegar leiðir:

**Birgir → Lager → Verk**

eða:

**Birgir → Verk**

eða:

**Birgir → Verkstaður/viðskiptavinur**

Birgðir eru því leið sem vara/efni **getur** farið en ekki skyldustopp.

---

# 36. Innkaup eru sjálfstæður rekstraratburður

Innkaup mega ekki verða bara undirflokkur Birgða.

Ein innkaupalína getur farið í:

* lager,
* Verk,
* rekstrarkostnað,
* eign/tæki,
* þjónustu.

Sami birgjareikningur getur jafnvel innihaldið fleiri en eina slíka leið.

---

# 37. Innkaupapöntun, móttaka og reikningur

Við aðgreindum:

**Pöntun** = hvað við ætluðum að kaupa.
**Fylgiseðill** = hvað birgir segir að hafi verið sent.
**Móttaka** = hvað starfsmaður taldi raunverulega.
**Reikningur** = hvað birgir rukkar.

Lager á að hækka samkvæmt raunverulegri móttöku, ekki bara pöntun eða fylgiseðli.

Hlutamóttaka þarf að vera eðlileg:

100 pantað → 60 koma í dag → 40 síðar.

---

# 38. Þríhliða afstemming innkaupa

Þegar gögnin eru til getur GLÖGGT borið saman:

**Pöntun ↔ móttöku ↔ reikning**

Dæmi:

100 pantað
98 móttekið
100 rukkað

Þá kemur frávik til skoðunar.

Starfsmaður sem tekur á móti vörunni þarf ekki endilega að sjá innkaupsverð eða heildarreikning.

---

# 39. Flutningskostnaður og raunverulegt innkaupsverð

Við ræddum að kaupverð vörunnar er ekki alltaf raunverulegur kostnaður hennar.

Dæmi:

Vörur: 800.000 kr.
Flutningur: 120.000 kr.
Raunkostnaður sendingar: 920.000 kr.

Flutningskostnaður getur verið:

* á sama reikningi,
* á sér reikningi,
* frá öðrum flutningsaðila.

Hann þarf að geta tengst pöntun/sendingu/verki.

Síðar getur reiknivél/Innsýn úthlutað honum eftir:

* verðmæti,
* magni,
* þyngd,
* rúmmáli,
* annarri skilgreindri aðferð.

Frumgögnin eru skráð einu sinni.

---

# 40. Innsýn tók stórt stökk í dag

Við fórum frá því að hugsa um Innsýn sem góða stjórnendaskýrslu yfir í eitthvað miklu áhugaverðara:

**Innsýn á að geta uppgötvað.**

Við viljum sjá:

### Verðsögu

* innkaupsverð,
* söluverð,
* breytingar,
* afslætti,
* framlegð.

### Viðskiptasögu

* hvað viðskiptavinur keypti,
* magn,
* tíðni,
* verð,
* verk,
* framlegð.

### Mánaðarsögu

* magn,
* tekjur,
* kostnað,
* framlegð,
* afföll,
* tap,
* þróun.

Þessar víddir eiga að geta skarast.

---

# 41. Framlegð og tap í mörgum myndum

Við ræddum að tap er ekki bara sala undir kostnaðarverði.

Það getur verið:

* sóun,
* afföll,
* ónýtt vinna,
* of mikill akstur,
* lager sem liggur,
* verðhækkun birgja sem söluverð fylgdi ekki,
* unnin vinna sem ekki var rukkuð,
* afslættir,
* rangt álag,
* aðkeypt þjónusta sem ekki skilaði sér í sölu.

Innsýn getur því með tímanum spurt:

> **Hvar verður verðmætið til og hvar lekur það út?**

---

# 42. Innsýn á helst að koma stjórnandanum á óvart

Þetta varð ein skemmtilegasta niðurstaða dagsins.

Markmiðið er ekki að AI giski á eitthvað óvænt.

Markmiðið er að GLÖGGT finni **raunverulegt mynstur í rekstrargögnum sem stjórnandinn hafði ekki sjálfur tekið eftir.**

Til dæmis:

* sala hækkar en framlegð lækkar,
* stór viðskiptavinur skilar minni framlegð en talið var,
* ákveðin vara hefur orðið verri með hverjum mánuði,
* kostnaður byrjaði að breytast á ákveðnum tímapunkti.

En niðurstaðan verður alltaf að vera rekjanleg.

Reglan sem varð til:

> **Óvænt niðurstaða, en aldrei óútskýranleg niðurstaða.**

GLÖGGT þarf alltaf að geta svarað:

> **Af hverju ertu að segja mér þetta?**

---

# 43. Innsýn á að finna spurninguna

Við fórum skrefi lengra.

Innsýn á ekki aðeins að svara spurningum sem stjórnandinn kann að spyrja.

Hún á stundum að:

> **finna spurninguna sem stjórnandanum datt ekki í hug að spyrja.**

Þetta er mögulegt ef frumgögnin og rekstrarsagan eru rétt varðveitt.

---

# 44. Fyrsta árið og samanburðarsagan

Við tókum sérstaklega fram að raunverulegur samanburður við sama tímabil fyrra árs verður ekki til fyrr en næg saga hefur safnast.

Fyrsta árið er því að hluta **grunnár**.

En Innsýn þarf ekki að vera gagnslaus á meðan.

Hún getur notað:

* mánuð á móti mánuði,
* þróun frá upphafi,
* hlaupandi meðaltöl,
* verðbreytingar,
* framlegðarbreytingar,
* viðskiptamynstur,
* frávik.

GLÖGGT má hins vegar ekki þykjast þekkja árstíðarsveiflu sem það hefur aldrei áður séð.

Eftir ár verður hægt að bera saman sama tímabil milli ára.

Eftir tvö, þrjú og fleiri ár verður sagan sífellt verðmætari.

---

# 45. Varðveita frumgögn – ekki fyrirframákveðnar skýrslur

Þetta varð ein mikilvægasta arkitektúrniðurstaða dagsins:

> **Við eigum ekki að hanna gagnalíkanið aðeins fyrir þær skýrslur sem okkur dettur í hug í dag.**

Við varðveitum:

* frumviðburði,
* magn,
* verð,
* kostnað,
* tíma,
* tengsl,
* breytingar,
* uppruna,
* staðfestingar.

Þá getur framtíðar-Innsýn spurt gögnin spurninga sem við höfum ekki einu sinni hugsað upp enn.

Við eigum því ekki að smíða hundrað fyrirfram ákveðnar Innsýn-skýrslur núna.

---

# 46. Afgreiðsla – fyrsta sjónræna hugmyndin

Í kvöld fórum við að sjá Afgreiðsluna sjónrænt.

Grunnhugsunin:

* stórt snertivænt vörusvæði,
* flokkar,
* leit,
* strikamerki,
* núverandi sala hægra megin,
* mjög áberandi greiðsluaðgerð,
* sjaldgæfar aðgerðir faldar undir einfaldara „Meira“.

Markmiðið:

> **Nýr starfsmaður ætti að geta afgreitt fyrstu venjulegu sölu án kennslu á GLÖGGT.**

Við létum einnig gera fyrsta sjónræna mockupið af kaffihúsaútgáfu Afgreiðslunnar.

---

# 47. Afgreiðsla er ekki sama útlit fyrir alla

Jarðverktaki þarf ekki sama yfirborð og kaffihús.

Sami kjarni getur fengið annað vinnuviðmót.

Kaffihús:

**Vara → Greiða → Næsti**

Jarðverktaki:

**Verk → vinna/vél/akstur/efni → reikningsgrunnur → ganga frá**

Verkstæði:

**Tilbúið Verk → reikningsgrunnur → ganga frá sölu**

Sami kjarni, mismunandi samhengi.

---

# 48. Frjáls/óundirbúin sala

Þú bentir á mikilvægt atriði fyrir verktaka og iðnaðarmenn.

Ekki er hægt að gera ráð fyrir að allt sem þeir rukka sé fyrirfram stofnað á takka eða í vöruskrá.

Því þarf Afgreiðsla að styðja **frjálsa línu / óundirbúna sölu**.

Dæmi:

„Breyting á lögn vegna ófyrirséðra aðstæðna“

Magn: 2,5
Eining: klst.
Verð: 14.900 kr.

eða:

„Grjótfylling á verkstað“

Magn: 17,5
Eining: m³
Verð: 6.200 kr.

Ekki á að þurfa að stofna fasta vöru fyrst.

---

# 49. Þrjár leiðir inn í Afgreiðslu

Við festum niður þrjár mikilvægar leiðir:

### 1. Flýtival

Algeng vara/þjónusta á stórum takka.

### 2. Leit eða strikamerki

Vara er til í vöruskrá en ekki á flýtitakka.

### 3. Frjáls lína

Varan/þjónustan var alls ekki undirbúin fyrirfram.

Þetta er sérstaklega mikilvægt fyrir iðnaðarmenn og verktaka.

---

# 50. Gamla Snerta / Store-suite

Við tókum gamla Store-suite/Snerta inn sem rannsóknarefni.

Markmiðið er **ekki að endurgera Snerta**.

Við viljum skoða:

* hvernig vörur utan flýtihnappa voru fundnar,
* hvernig strikamerki virkuðu,
* hvernig óundirbúin sala var gerð,
* hvernig verð/magn/eining var skráð,
* hvernig sala var sett í bið,
* hvernig hún var sótt aftur,
* hvaða vinnuflæði voru óvenju hraðvirk.

Reglan:

> **Snerta er rannsóknarefni, ekki forskrift.**

Ef gömul lausn var sniðug tökum við hugmyndina.

Ef nútímalegri lausn er betri notum við hana.

---

# 51. Sameiginlegi rekstrarkjarninn varð skýrari en áður

Í lok dags erum við farin að sjá mjög almennt mynstur:

**Rekstrareining → magn → mælieining → kostnaður/verð → hegðun → rekstraratburður → saga**

Síðan tengjast atburðirnir eftir þörfum:

* Verk,
* Sala,
* Innkaup,
* Birgðir,
* Vinnustund,
* Greiðslur,
* Banki,
* Bókhald,
* Innsýn.

Þetta þýðir að við þurfum ekki sérstakan „heim“ fyrir hvert hugsanlegt fyrirbæri.

---

# 52. Mikilvæg varnarregla gegn ofhönnun

Verkstæðisdæmin í kvöld sýndu líka annað.

Við reyndum nokkrum sinnum að finna sértilvik sem þyrfti sérstaka lausn.

En grunnkerfið leysti þau oft þegar.

Til dæmis:

* vara vantar → verkið/reikningsgrunnurinn bíður,
* vara gölluð → sama grunnflæði,
* margir greiðendur → margir reikningar,
* vara tekin úr lager áður en reikningur verður til → birgðahreyfing strax,
* efni fer beint á Verk → engin tilbúin lagerferð.

Þetta gaf okkur mikilvæga reglu:

> **Ekki bæta sérlausn við bara vegna þess að sértilvik getur gerst ef almenni kjarninn leysir það þegar.**

---

# 53. Staðan við lok dags

Við erum nú mjög nálægt því að fara aftur í smíði.

Staðan er:

**Hugmyndavinna:** nánast komin fyrir þennan áfanga.
**Arkitektúr:** mjög langt kominn.
**Sameiginleg lokaforskrift/arkitektúrkort:** næsta skref.
**Gagnalíkan og sameiginlegur kjarni:** fyrsta stóra smíðaskrefið þar á eftir.
**Ný UI, m.a. Afgreiðsla:** byggist síðan ofan á kjarnanum.

Við eigum ekki að byrja á því að smíða fallegan kassaskjá og uppgötva síðar að gagnalíkanið undir honum er of þröngt.

Fyrst festum við heildarmyndina.

---

# 54. Helstu setningar dagsins

Nokkrar reglur/setningar standa sérstaklega upp úr eftir daginn:

> **Fastur kjarni, breytileg hegðun.**

> **Verk er rekstrarsaga. Sala er afleiða hennar.**

> **Notandinn skráir rekstraratburðinn einu sinni. GLÖGGT sér um afleiðingarnar.**

> **GLÖGGT stjórnar kerfinu. Stjórnandi stjórnar fyrirtækinu.**

> **Gögn tilheyra fyrirtækisumhverfinu, ekki einstaklingnum sem hefur aðgang að þeim.**

> **Staðfest fyrirtækjasaga er leiðrétt rekjanlega en ekki látin hverfa.**

> **Birgðir eru hreyfingar, ekki bara staða.**

> **Birgðir eru möguleg leið vörunnar, ekki skyldustopp.**

> **Einn reikningur hefur einn greiðanda; eitt Verk getur haft marga reikninga.**

> **Reikningsviðskipti fyrirtækis og kaupheimild einstaklings eru ekki sami hluturinn.**

> **GLÖGGT framfylgir verkferli fyrirtækisins; það tekur ekki rekstrarákvörðunina fyrir fyrirtækið.**

> **Óvænt niðurstaða, en aldrei óútskýranleg niðurstaða.**

> **Innsýn á ekki aðeins að svara spurningunni — hún á stundum að finna spurninguna.**

> **Ekki hanna gögnin aðeins fyrir skýrslurnar sem við þekkjum í dag.**

> **Ekki bæta sérlausn við ef almenni kjarninn leysir vandamálið þegar.**

> **Snerta er rannsóknarefni, ekki forskrift.**

---

# 55. Mat á deginum

Þetta var fyrst og fremst **arkitektúrdagur**, ekki kóðadagur.

En afraksturinn er stærri en fjöldi commit-a hefði sagt til um.

Við erum farin að skilgreina hvernig GLÖGGT getur orðið eitt samhangandi rekstrarumhverfi í stað þess að stækka með því að bæta stöðugt við nýjum, aðskildum kerfum.

Sérstaklega mikilvægt var að við fundum leið til að gera kjarnann almennan án þess að gera notendaviðmótið almennt og óskiljanlegt.

Undir húddinu getur GLÖGGT talað um magn, mælieiningar, rekstraratburði, hreyfingar og tengsl.

Notandinn sér hins vegar áfram:

**kaffi, bremsudisk, vinnustund, gröfu, mold, akstur, reikning eða verk** — eftir því hvað hann er raunverulega að gera.

Þetta er líklega mikilvægasti undirbúningurinn áður en næsta stóra smíðalota hefst.

## Lokastaða um 22:00

Við eigum ekki að halda áfram að finna upp flækjur bara til þess að vera viss.

Næsta skref er að taka arkitektúrinn sem hefur mótast undanfarna daga og **setja hann saman í eitt heildstætt kort/forskrift**. Þar þarf að sjá sameiginlega kjarnann, atburðaflæðið, tengsl eininganna, sannleikslögin, heimildirnar og hvernig Heim, Stjórnborð og Innsýn lesa sömu rekstrarsöguna með mismunandi hlutverk.

Þegar það stendur er tímabært að fara aftur í kóðann.

Já. Þetta er dagur sem við eigum alls ekki að tapa, því stór hluti vinnunnar var ekki kóðun heldur ákvörðun um hvernig GLÖGGT á að vera byggt til lengri tíma. Hér er vinnuskýrslan frá um 05:30 til 23:09, 17. september 2026.

GLÖGGT – vinnuskýrsla 17. september 2026

Vinnutími: ca. 05:30–23:09
Megináhersla: Arkitektúr GLÖGGT, sameiginlegur rekstrarkjarni, UI-uppbygging, Verk, verkþættir, mönnun, vélar/verkfæri/efni, kostnaðardreifing, stuðningsaðgangur og fjöltyngi.

1. Arkitektúrvinna dagsins

Dagurinn hófst á áframhaldandi vinnu við að tryggja að GLÖGGT yrði ekki safn af ótengdum einingum heldur eitt rekstrarkerfi þar sem sjálfstæðar rekstrarstaðreyndir tengjast saman í rekjanlega heild.

Samanburður við önnur kerfi, m.a. DK, var notaður sem gátlisti til að tryggja að grunngeta gleymdist, en ekki sem fyrirmynd sem GLÖGGT ætti að afrita.

Arkitektúrkort 1–9 voru yfirfarin og lokað. Þau festa meðal annars:

sameiginlegan rekstrarkjarna;
merkingarbær tengsl milli staðreynda;
aðskilnað ólíkra sannleikslaga;
tíma, uppruna og rekjanleika;
heimildir og fyrirtækjamörk;
að Innsýn sé afleitt greiningar- og leiðsagnarlag en ekki annar sannleiksgagnagrunnur;
að sérhæfðar einingar eigi hegðun og vinnuflæði en endurtaki ekki sömu rekstrarstaðreyndir.

Meginreglan stendur áfram:

Fastur kjarni – breytileg hegðun.

Sameiginleg málfræði kjarnans byggist m.a. á aðilum, auðlindum, rekstrarþáttum, magni og mælieiningum, tíma, hreyfingum/staðreyndum, tengslum, kostnaði/verðmæti, uppruna og vissu.

Arkitektúrkortagerðin var því talin lokið sem áfangi. Næsta formlega arkitektúrskref verður síðar að umbreyta henni í Arkitektúrforskrift v1 / domain model, en ekki stökkva beint úr hugmyndunum yfir í Prisma-töflur.

2. UI og vinnuumhverfi GLÖGGT

Við héldum áfram að festa þá hugsun að Home sé sameiginleg forsíða tölvunotenda og að hlutverk og heimildir ráði innihaldinu en ekki að mismunandi notendategundir fái gjörólík kerfi.

Aðalleiðarkerfið flytur notanda milli vinnusvæða en hliðarstikan leiðir innan þess vinnusvæðis sem hann er í:

„GLÖGGT segir mér hvar ég er — hliðarstikan segir mér hvað ég get gert hér.“

Home á að vera stutt stöðuyfirlit, ekki annað stjórnborð fullt af smáatriðum. Þegar eitthvað þarfnast vinnu fer notandinn inn í viðkomandi einingu.

Þetta varð sérstaklega mikilvægt varðandi Verk: ef starfsmaður tilkynnir veikindi og það hefur áhrif á verk dagsins getur Home sagt t.d.:

1 starfsmaður tilkynnti veikindi
1 verk ómannað

En sjálf endurskipulagningin fer fram inni í Verk.

3. Verk – grunnuppbygging

Mikil vinna dagsins fór í Verk og þar urðu nokkrar mjög mikilvægar ákvarðanir.

Verk er heildarmarkmiðið.
Verkþættir segja hvað þarf að framkvæma.
Verkröð segir í hvaða röð/dependencies framkvæmdin fer fram.
Úthlutun segir hver eða hvað framkvæmir hvern þátt.

Verk þarf því ekki að vera ein verkefnalína með einum starfsmanni frá upphafi til enda.

Dæmi:

Verk #185

Grafa upp
Skipta/leggja ræsi
Fylla að
Frágangur

Hver verkþáttur getur haft sitt fólk, teymi, vél, búnað, efni, áætlaðan tíma, verktaka og aðrar kröfur.

Verkröðin getur verið einföld A → B → C, en síðar þarf einnig að mega hafa samsíða hluta, t.d. A → (B + C) → D.

4. Stofnun verks – verkþættir byggðir upp einn af öðrum

Við mótuðum mjög skýra UI-hugmynd fyrir stofnun verks.

Notandi byrjar á fyrsta verkþættinum. Hann opnast í hæfilega stórum vinnuramma sem rúmar þær upplýsingar sem þarf.

Þegar fyrsta þætti er lokið velur notandi:

+ Bæta við verkþætti

Þá minnkar fyrri verkþátturinn niður í smellanlega samantektarlínu fyrir ofan og nýr stór rammi opnast fyrir næsta verkþátt.

Til dæmis:

✓ 1 · Grafa upp — Vél 07 · Pétur · ~2 klst.
✓ 2 · Leggja ræsi — 2 menn · ~1,5 klst.
3 · Fylla að ← opinn rammi

Hægt verður að smella aftur á eldri verkþátt og breyta honum áður en beiðni er send.

Röðin á einnig að geta verið breytanleg.

5. Verk hættir ekki að vera breytanlegt þegar það er sent út

Þetta varð ein mikilvægasta regla dagsins.

„Senda verkbeiðni“ frystir ekki verkið.

Raunveruleg vinna þróast. Þegar byrjað er að grafa getur komið í ljós eitthvað sem enginn gat séð fyrir.

Upphaflega:

A → B → C → D

Raunveruleikinn:

A → B → nýr E → C → D

Þá má bæta E inn í verkið, breyta röð, mönnun eða auðlindum.

En GLÖGGT má ekki endurskrifa söguna.

Við varðveitum:

upphaflega áætlun;
breytingarnar;
hver gerði þær;
hvenær;
raunverulega framkvæmd.

Meginreglan varð:

Áætlun má breytast. Framkvæmd sem þegar hefur átt sér stað má ekki endurskrifast.

Og við gerum ráð fyrir að við sjálfir munum vilja breyta þessu UI eftir að fyrsti kóðinn hefur verið prófaður. Þess vegna þarf kóðauppbyggingin sjálf að þola þróun.

6. Framvindutilkynningar milli verkþátta

Verk getur haft valkvæða stillingu um að halda þeim sem bíða eftir næsta verkþætti upplýstum.

Dæmi:

Uppgröftur lokið. Lagning ræsis hafin.
Áætlað að þinn verkþáttur geti hafist um kl. 14.

eða:

Lagning ræsis er á eftir áætlun.
Þinn verkþáttur færist líklega um 1–2 klst.

eða:

Fyrri verkþætti lokið. Þú getur hafið þinn verkþátt.

Þetta hjálpar næsta starfsmanni að undirbúa sig, sækja vél eða efni, klára annað verk eða nýta lausan tíma.

Ekki á að senda óþarfa tilkynningaflóð. Aðeins þeir sem breytingin varðar eiga að fá viðeigandi upplýsingar.

7. Eftirá-skráning er eðlilegur hluti kerfisins

Við festum mjög mikilvæga raunveruleikareglu:

Vinnan þarf ekki að bíða eftir skráningunni.

Það gefst ekki alltaf tími á vettvangi til að breyta verkbeiðni áður en fólk hleypur í verkefnið.

Þess vegna þarf að mega:

bæta við starfsmönnum eftir á;
bæta við vél/búnaði eftir á;
bæta við efni eftir á;
bæta við nýjum verkþætti;
skrifa viðbótarskýrslu;
leiðrétta raunverulegan tíma.

Viðbótarskýrsla á helst að vera að stórum hluta sjálfvirkt útbúin úr þeim gögnum sem þegar liggja fyrir, frekar en að starfsmaður þurfi að skrifa langa ritgerð.

8. Starfsmaður getur kallað aðra inn í verk

Sá sem er þegar að vinna sinn verkþátt getur valið t.d.:

+ Kalla inn í verk

og valið aðra starfsmenn.

Þetta má gerast:

fyrirfram;
meðan verkið stendur yfir;
eftir að vinnan fór fram.

GLÖGGT útbýr þá grunnskráningu fyrir þann sem bættist við.

Mikilvægt:

Sá sem kallar Jón inn er ekki að staðfesta tímaskýrslu Jóns.

Hann útbýr aðeins tillögu/grunn:

Jón kom inn á Verk #185 um 12:30.

Jón fær sína færslu og staðfestir eða leiðréttir sjálfur:

Ég byrjaði 12:45 og lauk 15:10.

Þannig varðveitum við persónulega tímaskráningu hvers starfsmanns.

9. Tímaskörun við önnur verk

Ef starfsmaður sem bættist við var þegar skráður á öðru verki á sama tíma þarf GLÖGGT að finna það.

Dæmi:

Tímaskörun fannst
Pétur var skráður á Verk #172 þegar vinna við Verk #185 hófst.
Yfirgaf hann fyrra verk kl. 12:30?

Notandi getur þá staðfest tilfærslu eða skoðað tímana.

GLÖGGT má ekki sjálfkrafa endurskrifa tímaskráningu í hljóði.

Raunveruleg skörun getur í sumum tilvikum verið rétt og því þarf einnig að mega staðfesta hana.

10. Teymi

Við ákváðum að teymi verði raunverulegt hugtak í Verk.

Dæmi:

Teymi Jón + Pétur

Teymi getur verið:

fast;
tímabundið;
myndað sérstaklega fyrir ákveðið verk.

Heilu teymi má úthluta á verkþátt með einum smelli.

En undir húddinu halda einstaklingarnir alltaf:

eigin tímaskráningu;
eigin réttindum;
eigin reynslusögu;
eigin rekjanleika.

Teymi ≠ deild.

Ef einn úr teyminu er fjarverandi má GLÖGGT sýna það og hjálpa stjórnanda að finna raunhæfan staðgengil.

11. Vélar, réttindi og reynsla

Vélar eru sérstakar auðlindir á verkþætti.

Ef vél er valin getur GLÖGGT þrengt mönnunartillögur út frá staðreyndum:

formlegum réttindum;
tiltækileika;
núverandi verkum;
reynslu á sömu vél;
reynslu á viðeigandi vélaflokki;
tíma/deadline.

Formleg réttindi og reynsla eru ekki sami hluturinn.

Skráðir vélatímar geta sýnt reynslu en eru ekki sjálfkrafa sönnun fyrir formlegum réttindum eða hæfni.

GLÖGGT á ekki að búa til dularfullt AI-einkunnarkerfi fyrir starfsmenn. Kerfið sýnir staðreyndir og stjórnandi velur.

12. Verknúmer og verklykill

Þetta var skýrt mjög ákveðið:

Verknúmer = einstakt auðkenni ákveðinnar framkvæmdar.

Verklykill = flokkun, uppgjörs- eða rekstrarsamhengi sem getur komið fyrir á mörgum verkum.

Dæmi:

Verk #185 → verklykill 47120
Verk #203 → verklykill 47120

Það er fullkomlega eðlilegt.

Reikningur verktaka á hins vegar helst að vísa í Verk #185, því verklykill einn getur átt við fjölda verka.

Verklykill á heldur ekki sjálfkrafa að segja okkur hvaða vél, hæfni eða starfsmaður eigi við. Hann getur einfaldlega verið staður, kostnaðarstaður eða annað samhengi.

13. Verkfæri og annar búnaður

Við fórum frá vinnuvélum yfir í almenna auðlindahugsun.

GLÖGGT á að geta skráð t.d.:

gröfu;
bíl;
steinsög;
jarðvegsþjöppu;
dælu;
rafstöð;
annan búnað.

Notandinn ræður sjálfur hversu djúp skráningin er.

Eitt fyrirtæki gæti bara skráð:

Steinsög

Annað gæti viljað:

Steinsög 04
gerð
raðnúmer
QR
staðsetning
notkunarsaga
viðhald
skjöl o.s.frv.

Við eigum því ekki að takmarka verkfæri við einfalda textaskráningu, þó fyrsta notkun geti verið mjög einföld.

14. Vinnutími og tækjanotkun eru ekki sami hluturinn

Dæmið sem festi þetta:

Starfsmaður — 2,0 klst. vinna
Steinsög — 1,5 klst. notkun

Þetta eru tvær sjálfstæðar rekstrarstaðreyndir.

Meginreglan:

Vinnutími manns ≠ notkunartími tækis ≠ það sem er rukkað.

Sama á við um stærri vélar.

Starfsmaður getur verið 7 klst. á verki en gröfan gengið 5,2 klst.

Þetta er einnig mikilvægt vegna vélamæla: raunverulegur vélamælir er sérstaklega mikilvægur fyrir viðhald og líftímasögu, en á ekki að endurskrifa þann tíma sem starfsmaður skráði vélina á ákveðið verk.

15. Efni, vörur og mælieiningar

Við tengdum Verk enn skýrar við Birgðir og Sölu.

Dæmi úr umræðunni:

Sandur — 13 m³
Hellur 30×30 — 30 m²

Verkþáttur getur því safnað:

vinnu;
vélum;
verkfærum;
efni;
vörum;
akstri;
verktökum.

Mælieiningar þurfa að vera almennar, t.d.:

stk. · kg · l · m · m² · m³ · km · klst.

„Hellur 30×30“ er varan en „30 m²“ getur verið magnið sem var notað/selt.

Síðar getur kerfið þekkt umbreytingu yfir í fjölda hellna ef fyrirtækið vill slíka dýpt, en það á ekki að neyða starfsmann til óeðlilegrar skráningar.

16. Verk → Birgðir → Sala

Raunveruleg notkun á Verk getur orðið grunnur að reikningsgerð.

Dæmi:

Sandur — 13 m³
Hellur 30×30 — 30 m²
Gröfuvél — 3,2 klst.
Vinna — 9 klst.

En GLÖGGT má ekki gera ráð fyrir að allt sem var notað verði rukkað nákvæmlega þannig.

Við þurfum að geta aðgreint:

kostnað;
notað magn;
birgðahreyfingu;
sölumagn;
sölureglu/verð.

Þannig veit Verk hvað gerðist, Birgðir hvað fór út, Sala hvað á að rukka og Innsýn getur síðar séð framlegðina.

17. Innri kostnaður véla og búnaðar

Mjög mikilvæg viðbót kom upp varðandi sveitarfélagið.

Vél eða búnaður getur haft sinn vélalykil/kostnaðarlykil og innra gjald.

Dæmi:

Gröfuvél 07
Vélalykill 62007
3,2 klst. × 18.000 kr. = 57.600 kr. innri vélakostnaður

Verkið fær þá raunhæfan kostnað þó enginn utanaðkomandi reikningur hafi verið gefinn út.

Þetta getur síðar hjálpað sveitarfélagi eða fyrirtæki að sjá:

hvað eigin vél kostar;
hvað hún vinnur mikið;
hvað hefur verið dreift á verk;
eldsneyti;
viðhald;
viðgerðir;
tryggingar;
afskriftir;
samanburð við leigu eða verktaka.

Auðlindin, notkunin, kostnaðarreglan og bókhalds-/kostnaðarlykillinn eiga að vera tengd en ekki sami hluturinn.

18. Sveitarfélagstilraunin styrkir almenna GLÖGGT-kjarnann

Við vorum sammála um að þó Verk sé nú þróað með mjög raunverulegu sveitarfélagsdæmi í huga eigum við ekki að smíða sveitarfélagskerfi.

Við smíðum almenna virkni og sveitarfélagið notar hana á sinn hátt.

Sveitarfélagsþarfirnar hafa þegar hjálpað okkur að finna almenn hugtök:

verknúmer;
verklykla;
verkþætti;
teymi;
fólk;
vélar;
verkfæri;
magn;
efni;
kostnað;
innri kostnaðardreifingu;
tímaskráningu;
birgðir;
sölu.

Þetta nýtist jafnframt verktökum, verkstæðum, byggingarfyrirtækjum, þjónustufyrirtækjum og mörgum öðrum.

Niðurstaðan okkar var í raun:

Við erum að græða á sérþörfunum vegna þess að þær neyða almenna kjarnann til að verða betri.

19. Stuðnings-/Admin-aðgangur

Seint um kvöldið fórum við í mikilvæga öryggis- og stuðningshönnun.

Upphaflega var rætt að notandi gæti fengið tilviljunarkenndan einnota kóða á skjá, lesið hann upp fyrir GLÖGGT Admin og Admin slegið hann inn til að fá tímabundinn stuðningsaðgang.

Síðan kom mikilvæg varúð:

Ef allir starfsmenn gætu sent mál beint til okkar gæti stuðningsflæðið fljótt orðið yfirfullt og alvarleg vandamál drukknað í smærri málum.

Því var samþykkt eftirfarandi leið:

Allir mega tilkynna vandamál → tilnefndur stjórnandi fyrirtækisins yfirfer → stjórnandi ákveður hvort málið fari til GLÖGGT → GLÖGGT yfirfer → ef aðgangs er þörf óskar GLÖGGT eftir honum → stjórnandi samþykkir tímabundinn aðgang.

Einnota kóðinn tilheyrir því aðgangssamþykkinu, ekki fyrstu kvörtun starfsmanns.

Stuðningsaðgangur á að vera:

tímabundinn;
bundinn við ákveðið fyrirtæki/mál;
samþykktur;
rekjanlegur;
sjálfkrafa lokanlegur/útrunninn.

Það þarf að varðveita:

hver tilkynnti;
hver yfirfór;
hver sendi til GLÖGGT;
hver samþykkti aðgang;
hvaða GLÖGGT Admin tengdist;
hvenær;
hvað var gert;
hvenær lotu lauk.

Engin almenn bakdyr fyrir GLÖGGT Admin.

20. Fjöltyngt GLÖGGT Admin og fjöltyngd Verk

Síðasta stóra umræðuefni kvöldsins var tungumál.

GLÖGGT Admin á að birtast á því tungumáli sem hver Admin-notandi kýs, óháð tungumáli fyrirtækisins sem verið er að aðstoða.

En við fórum lengra.

Verk getur sjálft verið í öðru landi og haft annað vinnumál. Til dæmis getur Verk verið í Póllandi.

Þá getur:

pólskur starfsmaður unnið í Mobile á pólsku;
verkið haft pólsku sem vinnumál;
íslenskur stjórnandi unnið í sínu GLÖGGT á íslensku;
GLÖGGT Admin unnið á íslensku.

Frumtexti skal þó alltaf varðveittur óbreyttur.

Ef pólskur starfsmaður sendir verk-/vandamálalýsingu á pólsku til GLÖGGT Admin skal okkar umhverfi geta sýnt íslenska þýðingu, en frumtextinn verður áfram varðveittur og aðgengilegur.

Sama hugsun getur virkað í hina áttina þegar íslenskur Admin eða stjórnandi svarar pólskum starfsmanni.

Þannig varð fjöltyngi ekki bara þýðing á hnöppum heldur mögulegt fjöltyngt vinnuflæði milli fólks.

Góð lokaformúla dagsins:

Viðmót fylgir notanda. Verk getur haft vinnumál. Frumgögn halda sínu upprunalega tungumáli. Þýðing er hjálparlag en ekki nýtt frumgagn.

21. Heildarniðurstaða dagsins

Þetta var óvenju mikilvægur hönnunardagur þó við værum ekki að dæla út kóða.

Við fórum frá efsta arkitektúrlagi GLÖGGT niður í mjög raunverulegt dæmi þar sem starfsmaður stendur úti í skurði, þarf annan mann, steinsög, 13 m³ af sandi og 30 m² af hellum — og komumst síðan aftur upp í Sölu, Birgðir, kostnaðardreifingu, Innsýn, heimildir, stuðning og fjöltyngi.

Það er einmitt prófið sem arkitektúrinn þurfti að standast.

Verk varð ekki sérkerfi. Það varð ein af birtingarmyndum sameiginlegs rekstrarkjarna GLÖGGT.

Mikilvægustu setningar dagsins sem ég myndi varðveita orðrétt sem hönnunarreglur eru:

Fastur kjarni – breytileg hegðun.

Einfalt fyrir notandann — skipulagt og sundurgreint í grunninum.

Verknúmer er einstök framkvæmd. Verklykill er samhengi/flokkun og má endurtaka sig.

Áætlun má breytast. Framkvæmd sem þegar hefur átt sér stað má ekki endurskrifast.

Vinnan þarf ekki að bíða eftir skráningunni.

Vinnutími manns ≠ notkunartími tækis ≠ það sem er rukkað.

Allir mega tilkynna vandamál; aðeins tilnefndir aðilar senda málið út úr fyrirtækinu til GLÖGGT og samþykkja stuðningsaðgang.

Viðmót fylgir notanda. Verk getur haft vinnumál. Frumgögn varðveita frummálið.

Og stærsta niðurstaðan er líklega þessi:

Við erum ekki að reyna að sjá fyrir nákvæmlega hvernig GLÖGGT verður eftir fimm ár. Við erum að byggja grunn sem gerir okkur kleift að breyta GLÖGGT næstu fimm árin án þess að missa gögnin, merkinguna eða rekjanleikann.

Lok dags: 23:09, 17. september 2026.

Þessa vinnuskýrslu myndi ég telja eina af þeim sem eiga að fara óstytta inn í GLÖGGT vinnudagbókina, því hún varðveitir ekki bara niðurstöðurnar heldur hvernig Verk fór úr sérlausnarhugmynd yfir í almenna rekstrarhönnun GLÖGGT.

Hér er ýtarleg vinnuskýrsla fyrir GLÖGGT frá um kl. 07:00 í morgun, 18. september 2026, og fram að lokum vinnu í kvöld.

GLÖGGT – vinnuskýrsla 18. september 2026

Dagurinn byrjaði á því að við héldum áfram að móta Verk sem raunverulegan rekstrarkjarna, en ákváðum að vinna örugglega í /verk10 samhliða gamla /verk svo við myndum ekki skemma það sem þegar var til. Um kvöldið var þessi tilraunaútgáfa orðin það mikið betri en gamla Verk að við færðum hana formlega yfir og gerðum hana að aðal-Verk kerfisins í production.

Um kl. 07:00–09:00 – grunnur nýja Verk

Fyrsta meginákvörðunin var að /verk10 yrði þróunarsvæði við hlið gamla /verk, ekki yfirskrift á því. Þetta gaf okkur frelsi til að endurhanna Verk án þess að þurfa stöðugt að verja eldri virkni.

Við festum betur þá meginreglu að GLÖGGT eigi ekki að hafa sérstakt kerfi fyrir hverja atvinnugrein. Verk á að byggja á sameiginlegum kjarna þar sem fyrirtæki kveikir á þeirri hegðun sem það þarf.

Þar kom meðal annars fram að:

Vinnuvélar eiga ekki að vera harðkóðaður hluti allra fyrirtækja.
Slík virkni á að vera capability/eining fyrirtækis, t.d. verk:machines.
Ef fyrirtæki notar ekki vélar, á vélarflipi og tengd virkni einfaldlega ekki að sjást.
Sama hugsun getur síðar gilt um ökutæki, verkfæri, báta, herbergi, stöðvar, verktaka, efni, akstur o.fl.

Þetta styrkti arkitektúrinn „fastur kjarni, breytileg hegðun“.

Samhliða þessu var fjöltyngi tekið alvarlega inn í sjálft Verk. Niðurstaðan var að ekki aðeins UI-textar heldur einnig rekstrarlegt efni sem starfsmaður sér eigi að geta birst á hans tungumáli, á meðan frumtextinn er varðveittur óbreyttur.

Við vorum þá þegar að vinna með íslensku, ensku, pólsku og serbnesku.

Um kl. 09:00 – Verkþættir verða raunverulegur gagnakjarni

Stóra breytingin snemma dags var að Verk fékk raunverulega WorkPart einingu í gagnagrunninn.

Áður var Verk meira ein heild. Nú varð hægt að hafa eitt Verk með mörgum verkþáttum.

Bætt var við meðal annars:

WorkPart
WorkPartTranslation
röðun verkþátta
stöðu
upprunatungumál
rekjanleika
tengingu WorkOrder → many WorkPart

Gamla WorkOrder var ekki eyðilagt heldur nýja lagið sett ofan á það.

Prófunardæmin okkar urðu meðal annars:

Tengja fráfall frá þurrkara – lokið.
hreinsa stíflu í affalli þvottavélar – fyrirhugað.

Þarna fór Verk að líkjast miklu meira raunverulegu verkstjórnarkerfi en einföldum verklista.

Um kl. 09:30–10:30 – úthlutun og raunveruleg vinna aðskilin

Næsta mikilvæga arkitektúrákvörðun var að úthlutun starfsmanns á verkþátt má ekki vera það sama og skráð vinna.

Við bættum því við WorkPartAssignment.

Fyrsta útfærslan miðaði við PERSON, en gagnalíkanið var gert víðara svo síðar megi úthluta:

einstaklingi
teymi
vél
ökutæki
verkfæri
verktaka

Þetta var mikilvægt vegna þess að það að Benedikt sé settur á Verk þýðir ekki sjálfkrafa að hann hafi unnið 20 mínútur við það.

Því kom næst sérstakt lag fyrir staðreyndir um unna vinnu:

WorkPartLaborFact

Þar geymum við meðal annars:

starfsmann
verkþátt
dagsetningu
raunverulegan tíma
athugasemd
uppruna
mögulega ógildingu

Í viðmótinu var tíminn settur upp sem klukkustundir + mínútur, en undir húddinu eru mínútur varðveittar sem einföld og áreiðanleg grunneining.

Þarna festum við líka mikilvæga reglu:

Úthlutun ≠ raunveruleg vinna.

Dagsetningar og íslensk framsetning

Strax þarna kom í ljós að native browser-date reitir sýndu bandarískt form á sumum stöðum.

Við byrjuðum því að færa sýnilegar dagsetningar yfir í:

dd.mm.áááá

á meðan gagnagrunnurinn heldur áfram að vinna með stöðluð dagsetningargildi.

Þessi vinna varð síðar um kvöldið aftur sérstakt verkefni á starfsmannaspjaldinu.

Fyrir hádegi – þýðingar verða varanleg gögn

Við héldum áfram með þýðingar þannig að þær væru ekki bara tímabundnar á skjánum.

Verk fékk stuðning við:

upprunatungumál Verks
varanlegar þýðingar á Verki
varanlegar þýðingar á Verkþáttum
þýðingar á vinnuathugasemdum

AI á ekki að þýða sama efnið endalaust. Reglan varð:

varðveita frumtexta
leita að fyrirliggjandi þýðingu
aðeins kalla á AI ef þýðingu vantar
varðveita AI-notkun og niðurstöðu

Þetta passar beint við meginregluna okkar:

Gögn fyrst, AI síðan.

Um hádegi – Afleiðingar / Effects

Við byggðum svo mikilvægt lag sem fékk vinnuheitið Afleiðingar.

Þar var mótuð þessi keðja:

Verkþáttur → Úthlutun → Raunnotkun → Afleiðugrunnur

Markmiðið er að staðreyndir úr Verki geti síðar myndað fjárhagsleg áhrif án þess að GLÖGGT stökkvi beint úr „10 mínútur unnar“ yfir í bókun eða reikning.

Fyrsta útgáfan sýndi meðal annars:

vinnukostnaðargrunn
mögulegan sölugrunn
stöðu eins og „Regla/verð vantar“

Við prófuðum bæði 10 og 15 mínútna raunverulega vinnu og fengum samsvarandi afleiðugrunn.

Mjög mikilvæg regla var fest:

Staðreynd má mynda grunn að afleiðingu, en má ekki sjálfkrafa bóka eða reikningsfæra.

Þannig er áfram skýr aðgreining milli:

þess sem raunverulega gerðist
útreikningsgrunns
verð-/kostnaðarreglu
reiknings
bókhalds
Um hádegi – efnisnotkun á Verk

Næst bættum við við almennu líkani fyrir raunnotkun annarra auðlinda:

WorkPartUsageFact

Fyrsta kind var:

MATERIAL

Þar var hægt að skrá:

heiti efnis
vörunúmer/kóða
dagsetningu
magn
mælieiningu
athugasemd
rekjanlega ógildingu

Afleiðingar fóru þá að geta sýnt:

mögulega birgðahreyfingu
efnis-kostnaðargrunn
mögulegan sölugrunn fyrir efni

Þarna varð líka skýrt að birgðir, kostnaður og sala eru þrjú aðskilin lög, jafnvel þótt sama raunnotkun geti haft áhrif á þau öll.

Síðdegis – Birgðir v1

Við fórum síðan yfir í fyrsta raunverulega Birgðakjarnann.

Birgðir fengu meðal annars:

vöruskrá
lagerstaði
rekjanlegar birgðahreyfingar
upphafsstöðu
handvirkt inn/út
reiknaða stöðu
lágmarksbirgðaviðvaranir
i18n-undirstöðu

Síðan tengdum við Verk beint við birgðir með „Velja úr birgðum“.

Þegar efni er valið úr birgðum getur GLÖGGT fyllt sjálfkrafa inn:

vörukóða
einingu
lagerstað
dagsetningu
magn

Handvirk skráning var samt varðveitt sem fallback.

Við prófuðum m.a. vöruna Tengi.

Við sáum stöðu þar sem Tengi var upphaflega 10 stk. og eftir 5 stk. notkun á Verki voru 5 eftir.

Afleiðingar gátu þá greint á milli:

efnis sem var raunverulega tengt við birgðir og „Fært úr birgðum“
eldri handvirkrar efnisnotkunar þar sem „Birgðatenging vantar“

Þetta var stórt skref því Verk og Birgðir voru nú farin að vinna saman í gegnum staðreyndir í stað lausrar textaskráningar.

Leiðréttingar á opnu og lokuðu Verki

Við ræddum mjög mikilvæga rekjanleikareglu.

Á opnu Verki á venjuleg leiðrétting ekki að verða að óþarflega flóknum sýnilegum leiðréttingarbunka.

Dæmi:

skráð 5 stk.
notandi átti við 4 stk.
breytir einfaldlega í 4

Tæknilega má updatedAt auðvitað breytast, en notandinn þarf ekki að sjá dramatíska leiðréttingarsögu vegna einfaldra innsláttarvilla á opnu Verki.

Þegar Verki hefur verið lokað, breytist reglan:

breyting verður rekjanleg
hver breytti
hvenær
ástæða
tengd birgðaleiðrétting
enduropnun Verks sjálfs þarf einnig að vera rekjanleg

Þetta er mikilvæg aðgreining sem við ætlum að nota víðar í kerfinu.

Þjónusta 9000 og aðskilnaður vöru/þjónustu

Við stofnuðum prófunarfærsluna Þjónusta 9000 og sáum strax arkitektúrgalla:

kerfið meðhöndlaði þjónustuna eins og lager-vöru og birgðastaðan fór niður fyrir núll.

Það leiddi til mikilvægrar hönnunarákvörðunar:

Hvort hlutur er lagerhaldinn er sjálfstæður eiginleiki frá því hvort hægt er að selja eða kaupa hann.

Þannig getur þjónusta verið:

seld
verðlögð
mæld í stk., klst., ferð, verk, m² o.s.frv.

án þess að hún:

eigi lagerstað
hafi birgðastöðu
valdi birgðahreyfingu

Þarna aðskildum við líka enn betur þjónustueiningu á reikningi frá raunverulegum vinnutíma starfsmanns.

Innri kostnaður og reikningsfærsla

Við mótuðum næst hvernig vinnukostnaður á að haga sér.

Raunveruleg vinna á alltaf að vera nákvæm:

t.d. starfsmaður vann 17 mínútur.

Innri kostnaður má þá reiknast á nákvæmum mínútum.

En sala getur fylgt annarri reglu, t.d.:

lágmarksgjald
30 mínútna einingar
60 mínútna einingar
föst verkverð

Þannig má aldrei rugla saman:

raunverulegum innri kostnaði og því sem rukkað er út.

Við ákváðum jafnframt að innra kostnaðarverð starfsmanns eigi heima á starfsmannaspjaldi, helst sem kostnaður á mínútu með sögulegum gildistíma.

Sama hugsun getur síðar átt við um vélar og tæki.

Um kl. 13:00 og áfram – Starfsmannaspjald verður næsti kjarni

Þú sagðir þá að við þyrftum almennilegt starfsmannaspjald með persónuupplýsingum, réttindum og launum.

Við mótuðum kjarnann sem:

Person/User → Employee → Company

og einingar eins og Mobile, Verk, Vinnustund og Laun lesa síðan starfsmannatenginguna.

Mikilvæg niðurstaða var að:

Mobile-aðgangur má ekki ráðast af því hvort fyrirtækið notar Vinnustund.

Starfsmaður getur þurft Mobile vegna Verks þó Vinnustund sé ekki virk.

Starfsmannaspjald v1

Seinna síðdegis/um kvöldið var raunverulegt starfsmannaspjald byggt.

Migration:

20260918190000_add_employee_core

Spjaldið fékk meðal annars:

grunnupplýsingar
ráðningarstöðu
ráðningarform
starfshlutfall
upphaf/lok ráðningar
launasögu
gildistíma launa
innra kostnaðarverð á mínútu
réttindi og hæfni

Launaupplýsingar voru hugsaðar sem takmarkaðar upplýsingar en Verk getur notað innra kostnaðarverð án þess að sýna starfsmanni eða verkstjóra sjálf launin.

Virkur/óvirkur starfsmaður

Við lentum í því að starfsmaður virtist hverfa úr Verk.

Ástæðan var að „virk ráðning“ var ekki merkt.

Þetta sýndi að það var hættulegt að hafa active/inactive sem venjulegt checkbox inni í almennri vistun.

Við breyttum hugsuninni þannig að:

venjuleg breyting á starfsmannaspjaldi eigi ekki óvart að gera starfsmann óvirkan
virkja/óvirkja eigi að vera sérstök, meðvituð aðgerð
Réttindi og skírteini

Við þróuðum réttindahlutann töluvert.

Þú bentir réttilega á að raunveruleg réttindaskírteini innihalda oft marga flokka/kóða.

Því má kerfið ekki vera of stíft.

Réttindi þurfa meðal annars að geta geymt:

réttindategund
frjálsan kóða
útgáfudag
gildistíma
athugasemdir

Kóðar mega t.d. vera:

B, BE, C, CE

eða flokkar vinnuvélaréttinda.

Migration:

20260918195500_add_employee_qualification_codes

Við bættum einnig við því að réttindaspjöld mætti opna aftur og breyta, og sérstakan „Vista réttindi“ hnapp.

Mobile – innskráningarvandi

Um kvöldið prófuðum við nýjan Mobile-notanda.

Fyrst kom villa:

„Virkt fyrirtæki eða innskráning vantar“

og server svaraði 500.

Við fórum yfir company-context og festum aftur arkitektúrinn:

User → Employee/UserCompany → Company → Mobile

ekki:

User → Vinnustund → Company

Við bjuggum til lagfæringu fyrir Mobile company context.

Seinna kom þó í ljós að hluti vandans gæti einfaldlega hafa verið rangt lykilorð í prófuninni, því innskráning virkaði þegar hún var prófuð aftur.

Myndavélarvandamál í Mobile er enn til staðar en var meðvitað sett til hliðar fyrir sérstaka Mobile-lotu seinna.

Git og Vercel – stór hreinsunarlota

Kvöldið varð síðan mjög mikið deployment-verkefni.

Við komumst að því að staðbundna C:\GLÖGGT verkefnið gat byggst þótt ýmsar nauðsynlegar skrár væru ótrackaðar í Git.

Þetta útskýrði hvers vegna Vercel gat bilað þó local build virkaði.

Við bjuggum til hreint worktree:

C:\GLÖGGT-CLEAN

og fundum hvað vantaði í Git, meðal annars skrár fyrir:

Verk10
work capabilities
i18n
inventory
operational text
translation service
material usage

Við stage-uðum aðeins þær skrár sem áttu við — ekki git add ..

Commit:

43576ac Add missing Work10 inventory and i18n dependencies

Næsta hreina build sýndi að TopClock var líka háður breytingu sem var aðeins local.

Það leiddi til:

1a7d23e Add missing TopClock language support

Við bjuggum síðan C:\GLÖGGT-VERIFY úr þessu commit-i og þar tókst hreint production build alveg.

Þetta staðfesti í fyrsta skipti að Git sjálft innihélt nægan kóða til að byggja nýju kerfin.

Windows prebuilt Vercel mistökin

Við reyndum fyrst Vercel --prebuilt út frá Windows.

vercel build þurfti Admin PowerShell vegna symlink-heimilda.

Build tókst að lokum, en deploymentið sjálft varð vandamál.

Windows-byggði prebuilt pakkinn fór upp á Linux runtime og gaf meðal annars:

Prisma external module vandamál
Next ChunkLoadError

Þá var tekin skýr ákvörðun:

Við deployum ekki Windows --prebuilt aftur.

Production var fyrst endurheimt með því að promote-a síðasta góða deploymentið.

Síðan var búið til ferskt source-worktree:

C:\GLÖGGT-DEPLOY

og Vercel fékk source code, þannig að Vercel/Linux byggði sjálft.

Deploymentið varð Ready á um 42 sekúndum.

Þar með var nýja Verk10/Birgðir/Starfsmannagrunnurinn kominn örugglega aftur í production.

Verk10 verður formlega Verk

Seint um kvöldið var niðurstaðan orðin skýr:

Gamla /verk var orðið mjög lítið notað á meðan /verk10 var orðið raunverulega nýja kerfið.

Þú samþykktir því að við færðum það formlega yfir.

Við bjuggum til cutover þar sem:

/verk varð nýja Verk
/verk/[id] varð nýja Verk-detail
/verk/nytt hélt áfram að vera nýskráning
Sidebar Verk vísar á /verk
sérstakur „Verk 10“ prófunarhnappur hvarf
/verk10 vísar áfram sjálfkrafa á /verk
/verk10/[id] vísar á nýja detail-síðuna

Commit:

afed36f Promote Verk10 to main Verk experience

Fyrsta hreina Vercel-build eftir cutover fann enn eina local dependency:

ServiceTimeTracker tók ekki við interfaceLanguage í þeirri útgáfu sem Git hafði.

Sú skrá var sett sérstaklega inn í Git og commit-uð.

Næsta Vercel source deployment tókst:

Ready – 31 sek.

Production:

greitt-workspace-kjwd78t3v-glo-e-ggt.vercel.app

Þú prófaðir síðan www.gloggt.is.

Þegar /verk10 vísaði sjálft yfir á /verk staðfestir þú einfaldlega:

„virkar“

Þar með var Verk-cutover formlega staðfest í production.

Starfsmannadagsetningar – síðasta lota kvöldsins

Við fórum svo aftur á starfsmannaspjaldið.

Vandinn var að native date-reitir sýndu enn bandarískt snið sums staðar.

Við breyttum þeim yfir í sýnilegt:

dd.mm.áááá

með dagatalshnappi.

Þetta gilti meðal annars fyrir:

fæðingardag
ráðning hefst
ráðningu lýkur
gildistíma launa
útgáfu/gildistíma réttinda

Fyrsta commit:

0ac40a1 Use localized employee date inputs

Build fór hreint í gegn og deployment varð Ready.

Við prófuðum síðan Ráðning hefst.

Þar kom fyrst upp ruglingur þar sem Benedikt hafði eldra rangt gildi en Sigríður rétt.

Síðan kom í ljós raunverulegt vandamál:

sýnilegt format og form-submission format þurftu að passa.

Við ákváðum því:

notandi sér 01.11.2010
undir húddinu sendir formið 2010-11-01

Við löguðum LocalDateInput.

Sú útgáfa byggðist en browserinn neitaði enn að vista.

Þá fannst síðasta smávillan:

pattern í input-inu var escap-að rangt í JSX.

Það var breytt í stöðugt pattern:

[0-9]{1,2}[.][0-9]{1,2}[.][0-9]{4}

Þú prófaðir aftur og svaraðir:

„núna er það í lagi“

Lokacommit:

38b7b92 Fix employee date input validation

Það fór í GitHub og Vercel.

Deployment:

Ready – 37 sek.

Production:

greitt-workspace-gesj93sla-glo-e-ggt.vercel.app

Og að lokum prófaðir þú á production og staðfestir:

„það virkar“

Þar með er dagsetningarlotan lokuð.

Tæknilegar viðvaranir sem komu upp en stöðvuðu ekkert

Öll production build í lok kvölds fóru í gegn með:

TypeScript ✅
Prisma generate ✅
56/56 síður ✅
Next.js production build ✅

Sama Turbopack-viðvörunin birtist áfram þrisvar í:

lib/insight/document-analyzer.ts

vegna dynamic filesystem access við:

existsSync
readFile
createReadStream

Þetta er ekki villa núna en getur síðar valdið því að Turbopack trace-i óþarflega stóran hluta verkefnisins og deployment stækki.

Við eigum að taka það sem sérstakt hreinsunarverk síðar.

Prisma bauð einnig upp á major uppfærslu úr 7.9.1 yfir í Prisma 8 RC. Við gerðum ekki slíka major-upgrade í miðri þessari lotu.

Helstu arkitektúrniðurstöður dagsins

Mikilvægasta sem festist í dag er að Verk er nú farið að byggjast á skýru lagaskiptu líkani:

Verk
→ Verkþættir
→ Úthlutun
→ Raunverulegar staðreyndir
→ Afleiðugrunnur
→ síðar verð/kostnaður/sala/bókhald

Raunveruleg vinna, efnisnotkun og síðar vélanotkun eru staðreyndir.

GLÖGGT má reikna út afleiðingar þeirra en á ekki að stökkva sjálfkrafa yfir í bókun eða reikningsgerð.

Birgðir og Verk eru nú tengd saman.

Starfsmenn eru orðnir sjálfstæður kjarnahluti.

Mobile á að byggjast á starfsmanna-/fyrirtækjatengingu, ekki Vinnustund.

Þjónusta er ekki sjálfkrafa lagerhlutur.

Raunvinnutími og reikningsfærður tími eru ekki sami hluturinn.

Innri kostnaður og sölugrunnur eru aðskilin hugtök.

Réttindi starfsfólks eru orðin raunveruleg gögn með gildistíma og frjálsum réttindakóðum.

Og nýja Verk er ekki lengur „Verk10“ tilraun — það er nú orðið aðal-Verk GLÖGGT í production.

Staðan þegar við stoppum í kvöld

Í lok dags er staðan því:

Verk: nýja kerfið komið í production og staðfest.

Verkþættir: persistent og með þýðingum.

Úthlutun: aðskilin frá raunverulegri vinnu.

Vinnutími: persistent staðreyndir í mínútum.

Afleiðingar: reikna grunn en bóka/rukka ekki sjálfkrafa.

Efnisnotkun: tengd Verkþáttum.

Birgðir: v1 virkar og tengist Verk.

Starfsmannaspjald: komið með ráðningu, launagrunn, innri kostnað og réttindi.

Réttindi: kóðar og gildistímar studdir.

Mobile: company-context arkitektúr staðfestur; myndavél síðar.

Dagsetningar starfsmanna: íslenskt format, rétt ISO submission og staðfest production.

Git/Vercel: örugg deployment-aðferð komin í ljós:
hreint commit → fresh worktree → Vercel source build á Linux.

Og við höfum líka lært hvað ekki á að gera:
ekki deploya Windows --prebuilt, og ekki treysta því að local build sanni að allar nauðsynlegar skrár séu komnar í Git.

Næsti stoppunktur

Við ákváðum að taka þetta áfram á morgun.

Næsta skýra verkefni er:

innra kostnaðarverð starfsmanna með sögulegum gildistíma og tengingu inn í Verk/Afleiðingar.

Það á að gera GLÖGGT kleift að reikna réttan raunverulegan vinnukostnað út frá skráðum mínútum, án þess að launaupplýsingar þurfi að birtast inni á Verki.

Þetta var mjög stór þróunardagur: við fórum frá tilraunaútgáfu af nýju Verk yfir í raunverulegan rekstrarkjarna sem er nú kominn í production.

getur notað sem endurræsingar-/handoff-skjal ef við missum samhengi.
GLÖGGT – dagskýrsla 19. september 2026
Dagurinn fór í tvo stóra meginþræði: annars vegar Fylgiskjöl/Birgðir/AI-vinnslu, hins vegar stóra áframhaldandi uppbyggingu á Verk. Undir lok dags var nýjasta Verk-Mobile lotan komin á Production og Vercel sýndi Ready.
Fylgiskjöl, AI og Innsýn
Við fundum að venjuleg bókanleg fylgiskjöl gátu farið í tvö AI-köll: fyrst RECEIPT_ANALYSIS og síðan aftur í sjálfvirka Innsýn. Þetta sást beint á AI-kostnaðarsíðunni með receipt-númerum og tímastimplum.
Við settum inn rekjanleika á AI-köll svo nú sé hægt að sjá:
- fyrirtæki,
- receipt/document,
- vinnslustig,
- action,
- model,
- tokens,
- kostnað,
- status,
- operation key.
Síðan var sjálfvirk Innsýn hert þannig að bókanlegt skjal með bókunarlínum má ekki fara sjálfkrafa aftur í djúpa Innsýn. Handvirkt „Keyra Innsýn“ er áfram leyfilegt.
Þetta var síðan staðfest í Production með tveimur nýjum fylgiskjölum:
- #290 → eitt RECEIPT_ANALYSIS
- #291 → eitt RECEIPT_ANALYSIS
- engin ný sjálfvirk Insight-köll.
Þannig er tvöfalda AI-lestrinum fyrir venjuleg bókanleg skjöl nú haldið niðri.
AI svaraði en eftirvinnslan bilaði
Sjóvá-skjalið #291 sýndi fyrst „AI-lestur mistókst“, en AI-kostnaðarsíðan sýndi að OpenAI-kallið sjálft hafði tekist.
Við staðfestum þannig að villan var ekki AI-kallið heldur eitthvað eftir að svarið kom til baka — parsing/persistence/post-processing.
Við breyttum því þannig að:
- AI-success og post-processing failure eru aðgreind;
- ef AI svarar en niðurstöðuvinnslan bilar verður status ekki ranglega „AI-lestur mistókst“;
- raunveruleg villa fer í AuditEvent og sést í Rekjanleika;
- stóra Prisma transaction fékk maxWait: 10s og timeout: 30s.
Sjóvá var síðan lesið aftur og vinnslan gekk í gegn.
Sjóvá-prófið
Sjóvá-greiðslukvittunin að fjárhæð 85.677 kr. var síðan rétt sundurliðuð.
Bókun:
- bifreiðatryggingar → 4620,
- heimilis-/fasteignatryggingar → 4640,
- greiðsludreifingarkostnaður → 4980,
- banki → 1510.
Debet og kredit stemmdu bæði 85.677 kr.
Staðfest fyrri tryggingamynstur voru endurnýtt.
Eitt smáatriði fannst:
- skírteini 705186, Kaskótrygging JUH30 Kia EV6, 10.700 kr., kom rétt í bókun en virtist vanta í tryggingaspjaldalistann.
Það er enn óleyst.
Mikilvæg hönnunarákvörðun var ítrekuð: þekkt Sjóvá-snið eiga síðar að fara í deterministic parser fyrst, ekki fulla GPT-5.6 lesningu í hvert skipti.
Markmið:
þekkt snið → deterministic extraction → fyrri staðfest tenging → AI aðeins á óvissu.
Fylgiskjalsupphæð
Við fundum að fylgiskjal gat sýnt 0 kr. í haus þó AI hefði fundið rétta upphæð.
Þetta var lagað og Sjóvá #291 sýndi síðan rétt:
85.677 kr.
Birgðir úr fylgiskjali
Fyrsta útgáfan af birgðaflæðinu sýndi ranglega tryggingar og greiðslugjöld sem mögulegar lagervörur.
Við hertum síuna:
- efnisleg vara getur verið lagerhæf;
- tryggingar, þjónusta, vextir, gjöld, skattar o.fl. eiga ekki í Birgðir.
Sjóvá-skjalið sýndi síðan engan Birgðir-kassa, eins og það átti að gera.
Bónus-strimill
Við prófuðum raunverulegan kassastrimil frá Bónus, 4.722 kr.
GLÖGGT las m.a.:
- MCC franskar, 2 stk × 569 kr.
- Lambhaga salat, 525 kr.
- Bónus kjúkling, 1,468 kg × 1.075 kr./kg
- Bónus kjúkling, 1,332 kg × 1.075 kr./kg
- Bónus poka, 49 kr.
Bókun:
- 4910 Veitingakaup → 4.722 kr.
- 1510 Banki → 4.722 kr.
Bókun stemmdi.
Birgðir sýndu rétt magn, kg/stk og einingarverð.
Mikilvæg regla var staðfest fyrir Benedikt-umhverfið:
allar efnislegar heimilisvörur mega fara í lager, því markmiðið er einnig að fylgjast með verðþróun heimilisvara yfir tíma.
Þetta er umhverfisstilling, ekki almenn regla fyrir öll fyrirtæki.
Þjónusta, tryggingar, gjöld o.fl. fara áfram ekki á lager.
Stofna nýja vöru beint úr fylgiskjali
Við bættum við möguleikanum:
„+ Stofna nýja vöru úr þessari línu“
Ef engin vara passar:
- GLÖGGT leitar fyrst deterministic eftir strikamerki, vörunúmeri eða heiti;
- ef vara finnst er hún endurnýtt;
- annars er ný lagerhaldin vara stofnuð úr fylgiskjalalínunni;
- notandi velur lagerstað;
- magn, eining og staðfest innkaupsverð fylgja með;
- vörustofnun og lagerhreyfing eru í sömu transaction;
- rekjanleiki skráir að varan hafi verið stofnuð úr fylgiskjali.
Ný lagersvæði eru áfram stofnuð inni í Birgðir, ekki á fylgiskjalinu.
Lagerverðmæti
Við bættum við Verðmæti vörulagers á Birgðir.
Fyrsta rekstrarreglan er:
lagerstaða × síðasta staðfesta innkaupsverð
Sýnt er:
- heildarverðmæti,
- verðmæti hverrar vöru,
- verðmæti eftir lagerstað,
- viðvörun ef vara hefur lagerstöðu en ekkert innkaupsverð.
Þetta er sérstaklega merkt sem rekstrarlegt lagerverðmæti, ekki formlegt bókhaldslegt birgðamat/FIFO/veginn kostnaður.
Vörumóttaka úr fylgiskjali uppfærir einnig síðasta staðfesta innkaupsverð vörunnar.
VERK
Eftir að Fylgiskjöl/Birgðir voru komin á góðan stað fórum við aftur í Verk og tókum þrjár stórar lotur.
1. Verkflæði, staða og dependencies
Komið á Production:
- status á Verkþáttum:
  - PLANNED
  - READY
  - IN_PROGRESS
  - ON_HOLD
  - BLOCKED
  - COMPLETED
  - CANCELLED
- hægt að breyta stöðu úr UI;
- hægt að raða Verkþáttum upp/niður;
- hægt að setja undanfara/dependency;
- FINISH_TO_START regla;
- Verkþáttur má ekki verða READY/hefjast/lokast ef nauðsynlegur undanfari er ólokinn;
- hringtengingar bannaðar;
- dependency-kandidatar sem mynda hring eru ekki boðnir;
- óleyfilegar stöður vegna dependency eru disabled í UI;
- startedAt og completedAt fylgja status;
- WorkOrder-status er afleiddur úr Verkþáttum;
- lokað Verk opnast aftur ef Verkþáttur er enduropnaður;
- breytingar á röð, status og dependency fara í AuditEvent;
- textar tilbúnir fyrir is/en/pl/sr.
Commit-message:
Add Work workflow status and dependencies
Production varð Ready.
2. Auðlindakjarni – teymi, vélar, farartæki, verkfæri, verktakar
Stór lota kom síðan á Production.
Nýr WorkResource kjarni styður:
- TEAM
- MACHINE
- VEHICLE
- TOOL
- CONTRACTOR
Komið:
- raunverulegar auðlindaeiningar;
- teymi tengjast Employee;
- auðlind úthlutuð á Verkþátt;
- raunnotkun auðlindar skráð sérstaklega frá úthlutun;
- mælastaða/mælissaga;
- QR-auðkenni undirbúið;
- resource-status, t.d. laus / í notkun / viðhald / biluð;
- innra kostnaðarverð;
- sögulegt kostnaðarverð snapshot-að þegar raunnotkun er skráð;
- RESOURCE_COST_BASIS komið í Afleiðingar;
- mögulegur sölugrunnur aðskilinn;
- ekkert reikningsfært sjálfkrafa;
- /verk/tilfong stjórnunarsíða;
- teymi og vélar orðnar raunveruleg gögn í /verk;
- AuditEvent fyrir mikilvægar breytingar;
- is/en/pl/sr textar.
Við lentum í einni TypeScript narrowing-villu:
resource.kind var string en helper vildi union-type.
Það var lagað með local typed resourceKind.
Commit-message:
Add Work resources teams and usage core
Production varð Ready.
3. Mobile Verk – framkvæmd
Síðasta stóra lota dagsins, og nýjasta Production staðan, er Mobile-framkvæmd.
Komið:
- „Mín verk“ byggt á beinni úthlutun og teymisúthlutun;
- leit eftir:
  - heiti,
  - verknúmeri,
  - verklykli,
  - stað,
  - Verkþætti;
- starfsmaður getur:
  - hafið vinnu,
  - stöðvað tímamælingu,
  - sett Verkþátt í bið,
  - lokið Verkþætti;
- ein virk Mobile-tímamæling á starfsmann;
- tími fer í canonical WorkPartLaborFact;
- source=MOBILE;
- dependencies varin server-side;
- ekki hægt að ljúka Verkþætti meðan annar starfsmaður er enn virkur á honum;
- efnisnotkun úr Birgðum skráð úr Mobile;
- lager lækkar í sömu transaction;
- raunnotkun vélar/farartækis/verkfæris/verktaka skráð úr Mobile;
- kostnaðarverð auðlindar snapshot-að;
- hægt að skrá mælastað;
- mælastaða má ekki lækka í venjulegu Mobile-flæði;
- Employee.preferredLanguage hefur forgang;
- þýddur rekstrartexti Verks/Verkþáttar notaður ef þýðing er til;
- nýtt Mobile textalag fyrir is/en/pl/sr;
- Mobile starfsmannaflæði ekki bundið við bókhalds-canWrite; virkur Employee-tengdur notandi getur skráð framkvæmd.
Commit-message:
Add mobile Work execution flow
Nýjasta Vercel deployment er Ready / Production.
Mikilvægar Verk-reglur sem standa
Verk byggist nú á:
Verk → Verkþáttur → Úthlutun → raunveruleg staðreynd → Afleiðing
WorkPartLaborFact er canonical sannleikur um raunvinnu.
Raunvinna ≠ reikningsfærður tími.
Innri kostnaður ≠ sölugrunnur.
Úthlutun auðlindar ≠ raunnotkun auðlindar.
Sögulegt kostnaðarverð verður að varðveitast við atburðinn; verðbreyting síðar má ekki breyta gömlum Verkum.
Efni úr Birgðum fara í raunverulega lagerhreyfingu.
Afleiðingar mega reikna kostnaðar- og sölugrunn en mega ekki sjálfkrafa stofna reikning eða bókun.
Allir nýir Verk/Mobile-textar skulu vera i18n-ready frá byrjun.
Frumtexti fyrirtækis varðveitist óbreyttur; þýðing er sér lag.
Það sem er næst í Verk
Næsti stóri klumpur sem við vorum komin að er:
QR + mælastaða/mynd + viðhaldslyklar
Þar liggur eðlilegt næsta framhald vegna þess að auðlindakjarninn og Mobile-framkvæmdin eru nú til.
Eftir það eru enn stærri verkefni eftir:
- QR á Verki og vélum;
- mynd af mæli með mælaskráningu;
- viðhaldslyklar og viðhaldstímar;
- raðverk / „næsti lausi“;
- drag-and-drop á starfsmönnum/teymum;
- contractor-link/SMS/QR innskráning;
- PDF til verktaka;
- akstur og ferðir;
- dagslokaspurning „Lokið?“;
- tveggja átta skilaboð;
- Kvarta + skjámynd;
- samþykkt/læsing;
- leyfisstýring/pause/retire/assign;
- tenging Afleiðinga yfir í Sölu/Reikninga;
- hreinsa /verk10 tvíverknað;
- loka gömlu WorkLog-skrifleiðinni eða gera hana formlega legacy-only.
Þekkt ókláruð atriði utan Verk
- Sjóvá tryggingaspjald fyrir skírteini 705186 vantar líklega í entity-listann þótt bókunin sé rétt.
- Þekkt Sjóvá-snið fer enn í fulla AI-greiningu; deterministic „known document/template router“ er ekki kominn.
- AI-kostnaðarsaga virðist mögulega ekki sýna allar eldri lífeyrisgreiðslur sem þú manst að hafi áður verið sýnilegar. Við ákváðum að rannsaka gagnagrunninn áður en við breytum framsetningunni.
- Data-first router fyrir þekkt fylgiskjöl er enn næsta stóra AI-kostnaðarverkefni.
Git-varúð eftir endurræsingu
Repoið inniheldur enn mikið af óskyldum modified/deleted/untracked skrám frá eldri vinnu.
Þess vegna:
- ekki nota git add .
- stage-a alltaf aðeins skrár úr viðkomandi pakka;
- keyra git diff --cached --check;
- skoða git status --short;
- síðan commit/push.
Dæmigerð gömul óskyld atriði eru m.a. bankasíður, stjórnborðssíður, VSK, gamlar root-copy skrár, docs/eldri, generated, fleiri i18n skrár o.fl.
Endurræsingarpunktur
Ef samtalið endurræsist má halda áfram frá þessari setningu:
GLÖGGT 19.09.2026: Nýjasta Production er Ready eftir commit „Add mobile Work execution flow“. Verk hefur nú status/dependencies, resource core fyrir teymi/vélar/farartæki/verkfæri/verktaka og Mobile framkvæmd með tíma, efni, resource usage og mælastaða. Næsta stóra Verk-lota er QR + mælismyndir + viðhaldslyklar. Ekki nota git add .; repo inniheldur mikið óskylt óstage-að efni.

Þetta er staðan sem ég myndi nota sem nýjan upphafspunkt eftir endurræsingu.

Já — hér kemur önnur og aðeins ítarlegri lokaskýrsla fyrir nóttina.
GLÖGGT – vinnuskýrsla 19.–20. september 2026
Kvöldið varð mjög afkastamikið og færði Verk/Mobile töluvert nær raunverulegri notkun. Við byrjuðum á því að festa fyrri Verk-lotuna í Git og production, en fórum síðan beint áfram í Tækjalista, QR-merki, viðhald, Mobile og sameiginlegt stjórnendasvæði.
Stóri tæknilegi checkpointinn fyrr um kvöldið var migrationin 20260919224500_add_work_resource_maintenance. Hún fór rétt inn með prisma migrate deploy, og npx tsc --noEmit fór í gegn með 0 villum. Sú lota var síðan commit-uð sem:
34b01fd – Add work resource QR and maintenance workflow
og push-uð á main. Vercel staðfesti hana síðan sem Ready / Production.
Í production prófuðum við Verk-síðuna og staðfestum að Verk sjálft hleðst eðlilega eftir breytingarnar. Þar sáum við jafnframt að gamla heitið „Auðlindir Verks“ var of kerfislegt og óskýrt. Við ákváðum að notandinn eigi að sjá Tækjalisti, þó undirliggjandi gagnalíkan megi áfram vera almennt.
Tækjalistinn var síðan endurunninn þannig að notandinn sér nú vinnuvélar, ökutæki, tæki og verkfæri, en ekki teymi eða verktaka. Við festum líka að teymi eiga heima undir fólki/skipulagi en ekki í Tækjalista.
Við fórum yfir verðreiti og tókum skýra ákvörðun um að bæði innra kostnaðarverð / einingu og söluverð án VSK / einingu séu valfrjáls. Sama regla á að gilda síðar fyrir mannalaun/vinnukostnað. Fyrirtæki eiga að geta skráð aðeins tíma/magn ef þau vilja og bæta verði við síðar ef þau þurfa kostnaðar- eða framlegðargreiningu.
Við staðfestum einnig að Sérsniðin eining sé aðeins aukamöguleiki og eigi ekki að trufla venjulegt flæði. Hún birtist aðeins ef fyrirtæki þarf einingu sem fellur ekki undir klst., km, stk. o.s.frv.
Fyrir vinnuvélar og ökutæki ákváðum við að skráningarnúmer sé eðlilegur sýnilegur tækjakóði þar sem það á við. Fyrir tæki án skráningarnúmers er notað innra tækjanúmer. Réttindakröfur verða hins vegar sérstök rekjanleg gögn á tækinu, svo GLÖGGT geti síðar tengt starfsmann → réttindi → tæki → má nota / má ekki nota.
Við stofnuðum raunprófunartæki, Sláttutraktor JL-564, og staðfestum að Tækjalistinn sýnir það rétt. Innra kostnaðarverð 8.000 kr. varðveittist og söluverð gat verið autt.
Þar kom upp tvíteknivörn sem fyrst birtist sem Runtime Error. Við fundum að varnarreglan sjálf var rétt — JL-564 var þegar til — en framsetningin var röng. Hún var því breytt þannig að notandinn fær nú eðlilega gula viðvörun: „Tæki með þessu skráningarnúmeri / tækjanúmeri er þegar til.“ Þá var einnig lagað ZIP-pakkningarvandamál sem olli því að tímabundin möppur lentu inni í C:\GLÖGGT og tsc reyndi að þýða þær.
QR-flæðið tók síðan stórt skref. QR-merkið er nú tengt tækinu og sýnir GLÖGGT TÆKI í stað „GLÖGGT AUÐLIND“. QR-stærðin er stillanleg í sentimetrum og við prófuðum raunverulega 2 × 2 cm QR-kóða í prentsýn. Það virkaði. Við bættum einnig við möguleika á mismunandi stærð merkis svo QR-kóðinn geti verið lítill án þess að allt merkið þurfi að vera stórt. Langi innri auðkennisstrengurinn var tekinn af merkinu til að halda því hreinu.
Við fórum einnig yfir viðhald. Orðalagið „Viðvörun fyrir gjalddaga“ var óeðlilegt í þessu samhengi og var breytt í merkingu á borð við „Viðvörun áður en viðhald er tímabært“. Hugmyndin er að kerfið geti t.d. varað við þegar 25 klst. eru eftir þar til þjónusta á 250 klst. verður tímabær.
Í Mobile fundum við að starfsmaður ætti ekki að sjá kerfislegt orðalag eins og „Auðlind“. Þar á að standa Tæki. Við ákváðum líka að myndataka af mæli eigi að vera vinnuaðgerð, ekki skráaraðgerð: „Taka mynd af mæli“ í stað „Veldu skrá“. Native file input má vera undir húddinu, en starfsmaðurinn á að sjá myndavélaraðgerð.
Þá kom stærri hönnunarákvörðun um Mobile: appið á að vera eins einfalt og mögulegt er. Það á ekki að sýna sama viðmót öllum eða verða smækkuð desktop útgáfa. Stjórnandi á að geta valið hvað starfsmaður sér.
Úr því varð nýtt sameiginlegt Stjórnun-svæði fyrir fyrirtækið. Það er aðskilið frá GLÖGGT Admin /stjornbord. Stjórnun á að vera sameiginlegt stjórnunarlag fyrir Bókhald, Verk, Vinnustundir, Sala, Birgðir og fleiri framtíðarþjónustur.
Við festum einnig áskriftarregluna: stjórnandi sér aðeins þá möguleika sem áskrift fyrirtækisins veitir. Undirliggjandi hugsun er nú:
áskrift → virkar einingar → heimildir → Mobile-sýnileiki
Þessi lög eiga að vera aðskilin. Að fela eitthvað í Mobile breytir ekki sjálfkrafa heimildum og fyrirtæki getur ekki virkjað þjónustu sem áskriftin inniheldur ekki.
Fyrsta Stjórnunarsíðan kom upp með þjónustukortum fyrir Bókhald, Sala, Laun, Birgðir, Vinnustundir og Verk, auk Notenda og heimilda, Tækjalista, Fyrirtækisreglna og GLÖGGT Mobile.
Við sáum strax að Mobile-stillingarnar voru fyrst aðeins fyrirtækislegar. Þú bentir rétt á að stjórnandi þarf að geta stillt hvern notanda fyrir sig. Við bættum því við notendasértæku Mobile-sýnileikalagi og nýju Prisma-módeli. Migration:
20260920005500_add_user_mobile_feature_visibility
var keyrð, Prisma validate/generate fór í gegn og npx tsc --noEmit fór áfram í gegn með 0 villum.
Þá kom upp React/UI-villa þar sem hakaðar stillingar virtust fylgja með þegar skipt var milli Benedikts og Sigríðar. Það var lagað þannig að Mobile-formið endurhleðst rétt fyrir valinn notanda. Eftir lagfæringuna staðfestum við á skjá að Sigríður var valin, að hennar stillingar birtust sérstaklega og að „Stillingar vistaðar.“ kom upp. Verk og Vörutalning voru virk hjá henni en Myndataka fylgiskjala óvirk. Þetta leit loksins út eins og rétt notendasértækt flæði.
Stóra kvöldlotan var síðan commit-uð sem:
3399795 – Add company management and user-specific Mobile visibility
og push-uð:
34b01fd..3399795 main -> main
Vercel staðfesti síðan commit 3399795 sem Ready / Production.
Í allra síðasta prófinu kvittaðir þú Verk út í símanum. Það er mikilvæg staðfesting á því að nýja Mobile/Verk-flæðið er komið nógu langt til raunnotkunar.
Nákvæmur stoppunktur fyrir morgundaginn: við byrjum á gömlu Verkunum. Gömul/lokin verk eiga ekki að sitja áfram í sama virka vinnuflæðinu og ný Verk. Við þurfum því að skilgreina og útfæra hvernig þau flytjast sjálfkrafa eða með skýrri stöðubreytingu yfir í annan stað, líklega lokið/saga/skjalasafn, þannig að virka Verk-sýnin haldist hrein. Síðan höldum við áfram að styrkja tengslin milli Tækjalista, Verka og Mobile.
Við endum því nóttina með tvo örugga production-checkpointa, hreint TypeScript, migrationir applied, nýtt Tækjalista/QR/viðhaldsflæði, sameiginlegt Stjórnunarsvæði og notendasértækt Mobile sem er komið í virk próf.
Góða nótt Benedikt. Við byrjum á gömlu/loknu Verkunum á morgun.

verk skýrslu
Já — hér er almennileg verkskýrsla fyrir GLÖGGT, sunnudaginn 20. september 2026. Ég tek með bæði það sem var klárað, það sem var sannreynt í prófun og það sem við fundum að þarf að halda áfram með á morgun.

GLÖGGT – Verkskýrsla 20. september 2026
Yfirlit dagsins
Dagurinn fór að mestu í að færa Verk frá því að vera hefðbundinn verkefnalisti yfir í raunverulegt skipulags-, mannafla- og framkvæmdarkerfi.

Stærsti áfanginn var að við fórum frá litlum handvirkum prófum yfir í raunhæft álagsumhverfi með 50 starfsmönnum, 300 Verkum og 18 vélum/tækjum. Það gerði okkur kleift að hætta að giska á hvernig kerfið ætti að virka og byrja í staðinn að sjá raunveruleg vandamál í notkun.

Við staðfestum sérstaklega að Dagskipulagið getur nú unnið með stóran starfsmannahóp, lifandi tímalínu, leit, síur og stöðu á ákveðnum tíma. Í lok dags kom jafnframt í ljós mikilvæg regla fyrir sjálfvirkar mönnunartillögur: laus starfsmaður má aldrei fá forgang fram yfir starfsmann sem hefur rétta hæfni.

1. Verk – lífsferill og lokun
Við prófuðum og staðfestum lífsferil Verks.

Verkþáttur gat farið í Lokið, talningar uppfærðust rétt og þegar allir Verkþættir voru lokaðir varð Verkið „Tilbúið til lokunar“ í stað þess að lokast sjálfkrafa.

Stjórnandi gat síðan sérstaklega valið „Ljúka Verki“.

Við staðfestum með prófverkinu „Þrif á baðherbergi“ að:

Verkþátturinn hélst lokaður.
Verkið fór úr virku Dagskipulagi.
Það birtist undir Lokið Verk.
Virk verkatalning fór niður.
Fyrri vinnustundir og önnur saga varðveittust.
Þessi aðgreining er mikilvæg:

Verkþáttur lokið → Verk tilbúið til lokunar → stjórnandi lokar Verki.

2. Úthlutun starfsmanna með drag-and-drop
Drag-and-drop úthlutun var byggð inn í Dagskipulagið.

Starfsmann má nú draga úr Fólk-listanum yfir á Verk eða Verkþátt.

Mikilvæg hönnunarregla var staðfest:

Úthlutun er ekki tímaskráning.

Þegar starfsmaður er dreginn á Verk:

hann er aðeins úthlutaður;
raunvinnutími byrjar ekki;
tímaskráning hefst aðeins þegar starfsmaður velur sérstaklega að hefja vinnu eða raunvinna er skráð.
Við fundum einnig að það var mjög slæmt UX að hoppa sjálfkrafa inn á Verksíðu eftir drop.

Það var lagað þannig að stjórnandinn helst á Dagskipulaginu og getur haldið áfram að manna næsta Verk.

3. Vinnustundir starfsmanna
Við mótuðum leiðina fyrir vinnustundir eftir starfsmanni.

Starfsmaður á að vera smellanlegur og þaðan eiga að fást raunverulegar vinnustundir eftir:

degi;
viku;
mánuði;
öllu tímabili;
Verki;
Verkþætti;
dagsetningu;
skráningarmáta.
Mikilvæg regla:

Lokið Verk hverfur úr daglegri framkvæmdarsýn en vinnustundir þess hverfa ekki úr sögu eða skýrslum.

4. Mönnun og áætlaður vinnutími
Við bættum við skipulagsupplýsingum á Verk.

Við stofnun Verks er nú hægt að skrá:

fjölda starfsmanna sem þarf;
áætlaðan vinnutíma;
myndakröfu;
áætlaðan dag;
áætlað upphaf.
Við prófuðum m.a. Verk sem þurfti tvo starfsmenn og kerfið sýndi mönnun rétt.

Þetta gefur grunn að framsetningu eins og:

1 af 2 úthlutað

eða

3 af 3 úthlutað.

5. Kort og staðsetning
Við bættum við „Opna leið að staðsetningu“.

Starfsmaður eða stjórnandi getur því farið beint úr Verki yfir í kortaleið að vinnustað.

Þetta er ætlað að virka bæði á desktop og Mobile.

6. Myndakrafa á Verk
Við ákváðum að myndakrafa verði valkvæð undantekning, ekki sjálfgefin regla.

Sjálfgefið er:

Myndakrafa: Engin

Stjórnandi getur síðan valið myndakröfu þar sem hún á við, t.d.:

fyrir upphaf;
á meðan á framvindu stendur;
fyrir lok Verkþáttar;
fyrir lok alls Verks.
Kerfið getur hindrað lokun ef nauðsynleg mynd vantar.

Þetta hentar sérstaklega viðhaldi, tjónum, mælastöðum, frágangi og öðrum Verkum þar sem sönnun eða stöðuskráning skiptir máli.

7. Prisma – ný skipulags- og myndagögn
Ný migration var sett inn fyrir mönnun og myndagögn.

Migration:

20260920170000_add_work_planning_and_evidence

Við lentum fyrst í Prisma relation-villu þar sem createdWorkEvidencePhotos hafði verið sett á Company í stað User.

Það var lagað.

Eftir lagfæringuna fengum við:

prisma validate → hreint
prisma generate → hreint
npx tsc --noEmit → hreint

Migrationin fór rétt inn í Supabase.

8. Tímasetning Verka
Stórt skref var að greina á milli:

hversu lengi Verkið tekur

og

hvenær Verkið á að fara fram.

Við bættum því við:

áætluðum degi;
áætluðum upphafstíma;
áætlaðri lengd.
Verk með dag en engan tíma birtast nú sem:

Ótímasett í dag

í stað þess að GLÖGGT finni þeim tilbúinn stað á tímalínunni.

Tímasett Verk birtast á sínum rétta tíma.

9. 24 tíma tímakerfi
Við fundum að native browser-time input sýndi AM/PM eftir Windows/vafrastillingum.

Það samræmist ekki GLÖGGT.

Við skiptum yfir í eigið 24 tíma tímaval.

GLÖGGT notar nú:

00–23 fyrir klukkustundir;
00–59 fyrir mínútur.
Einnig er leyfilegt að skrá tíma sem þegar er liðinn sama dag.

Það er mikilvægt því skipulag má vera skráð eða leiðrétt eftir á.

10. Dagsetning og músavæn tímaval
Native dagsetningarreitur sýndi bandarískt dagsetningarform hjá vafranum.

Við færðum framsetninguna nær GLÖGGT-reglunni um:

dd.mm.áááá

og bættum við músavænna tímavali.

Markmiðið var að notandi gæti bæði:

skrifað tíma;
og valið hann með mús.
Við gerðum einnig skipulagsreitina hægra megin á Dagskipulaginu smellanlega svo hægt væri að vinna meira úr Verkinu án þess að yfirgefa skipulagssýnina.

11. Lifandi tímalína
Upphaflega var Dagskipulagið fast í 07:00–17:00.

Það var of takmarkandi.

Við breyttum tímalínunni í lifandi tímasýn.

Í dagssýn:

fylgir glugginn núverandi tíma;
rauð lína sýnir Nú;
hægt er að færa sýnina aftur og fram;
„Núna“ færir hana aftur að rauntímanum.
Við prófuðum m.a. kvöldsýn með kl. 14–23 og rauðri núlínu.

Þetta virkaði rétt.

12. Álagspróf – 50 starfsmenn og 300 Verk
Við bjuggum til sérstakt load-test fyrir:

Próf ehf 2.

Prófunarumhverfið fékk:

50 prófunarstarfsmenn;
300 Verk;
mismunandi starfsheiti;
mismunandi staðsetningar;
mismunandi forgang;
mismunandi mannaþörf;
mismunandi áætlaðan tíma.
Verkin voru fyrst skilin eftir ótímasett til að við gætum prófað skipulagskerfið.

Við bjuggum jafnframt cleanup-skript svo hægt sé að hreinsa prófunargögnin aftur síðar.

13. Skalanlegt Dagskipulag
50 starfsmanna prófið sýndi að venjulegur síðuskrollur var ekki nógu góður.

Við breyttum Dagskipulaginu í sjálfstætt vinnusvæði.

Núna:

Fólk-listinn hefur eigið skroll;
tímalínan hefur samsvarandi skroll;
röðin helst samstillt;
tímahausinn helst aðgengilegur;
aðeins sýnilegar starfsmannaraðir eru renderaðar með windowed/virtual nálgun.
Við prófuðum mikið skroll niður listann og staðfestum að nöfn og tímalínuraðir héldust saman.

Þetta er mikilvægur skalanleikaáfangi.

14. Leit og síur
Nýjar síur voru settar á Dagskipulag:

Allir / Laus / Úthlutað / Í vinnu

Leitin var útvíkkuð þannig að hægt sé að leita að:

starfsmanni;
starfsheiti;
Verki;
staðsetningu;
Verknúmeri;
Verklykli.
Markmiðið er að stór vinnustaður þurfi ekki að fletta í gegnum hundruð starfsmanna eða Verka.

15. „Staða á ákveðnum tíma“
Ný aðgerð var smíðuð:

Staða á ákveðnum tíma

Notandi getur t.d. skrifað:

14:00

og séð stöðu starfsmanna á þeim tíma.

Við skilgreindum mikilvæga aðgreiningu:

Raunvinna – hvað tímaskráning segir að maðurinn hafi raunverulega verið að gera.
Áætlað – hvað skipulag sagði að hann ætti að vera að gera.
Laus – ekkert tímasett eða skráð á þeim tíma.
Þetta opnar seinna spurningar eins og:

„Hvað var Jón að gera kl. 14?“
„Hverjir voru lausir kl. 10?“
„Hver var á þessu Verki í gær?“
„Hvaða Verk voru undirmönnuð kl. 08?“

16. Vélar og tæki – álagspróf
Við bættum við vélaprófunargögnum hjá Próf ehf 2.

Stofnuð voru 18 tæki/vélar/ökutæki.

Þar á meðal voru dæmi eins og:

Bobcat;
Bomag vals;
lyftari;
gröfur;
dráttarvél;
þjónustubílar;
rafstöð;
dæla;
háþrýstiþvottavél.
Við gáfum sumum þeirra:

innra kostnaðarverð;
söluverð;
mælieiningu;
stöðu;
Verk-tengingar.
Ein vél var sérstaklega sett í viðhald og önnur í notkun til að prófa árekstra.

17. Vélamenn og hæfni
Hluti af 50 starfsmönnunum var tengdur vélatengdri hæfni/réttindum.

Markmiðið var að geta prófað:

hver kann á hvaða vél;
hvort vél er laus;
hvort maður er laus;
hvort rétt hæfni fylgir Verki;
hvort kerfið varar við tvíbókun.
Þetta próf varð mjög mikilvægt síðar um kvöldið.

18. Mikilvæg niðurstaða um tækjastöðu
Við sáum dæmi þar sem vél var merkt:

Laus

en hafði samt virkar úthlutanir.

Þar mótuðum við skýrari reglu:

Að vél sé tengd Verki þýðir ekki sjálfkrafa að hún sé Í notkun.

Staða „Í notkun“ á að ráðast af raunnotkun eða tímasettu Verki sem er í gangi.

Framtíðarsýn þarf að greina á milli:

laus;
frátekin/tengd framtíðarVerki;
í notkun;
í viðhaldi;
óvirk.
19. Verkalisti og mönnun
Við fórum að færa Verkalista frá einföldum lista yfir í raunverulegan mönnunarlista.

Við ákváðum:

Ómönnuð og undirmönnuð Verk eiga að fá forgang fram yfir fullmönnuð Verk.

Innan þess ræður svo:

forgangur Verks;
upphafstími;
mannaþörf;
hæfni;
vél/tæki;
árekstrar;
síðar staðsetning og ferðatími.
20. „Manna Verk“
Við byggðum sérstakt mönnunarspjald.

Notandi getur valið Manna Verk án þess að fara í mörg undirskref.

Spjaldið sýnir:

hversu marga vantar;
hæfnikröfur;
búnað;
líklegustu starfsmenn;
tillögu að teymi.
Kerfið úthlutar ekki sjálft.

Stjórnandi samþykkir alltaf.

21. Morgunmönnun
Við mótuðum hugmyndina að sérstakri morgunmönnun fyrir stærri vinnustaði.

Dæmi:

„Allir eiga að vera í vinnu kl. 08:00.“

GLÖGGT á þá að geta sýnt:

hversu margir starfsmenn eru tiltækir;
hverjir hafa ekkert Verk;
hvaða Verk vantar fólk;
hvaða Verk eru hæst í forgangi;
tillögu að heildarmönnun.
Stjórnandi getur síðan samþykkt eða breytt tillögunni.

Þetta er sérstaklega mikilvægt ef einn verkstjóri þarf að koma 30–100 starfsmönnum af stað á stuttum tíma.

22. Lærð pörun starfsmanna
Við ákváðum að GLÖGGT eigi að læra með tímanum hverjir vinna oft saman.

En samkvæmt meginreglunni:

Gögn fyrst, AI síðan

á þetta fyrst að byggjast á samþykktum sögulegum úthlutunum.

Dæmi:

tveir starfsmenn vinna oft saman;
sami vélamaður notar oft ákveðna vél;
ákveðið teymi er oft notað í ákveðinni verktegund.
Slík saga getur síðan fengið vægi í framtíðartillögum.

23. Forgangur í sjálfvirku Verkavali
Við festum einnig mikilvæga reglu:

Forgangur Verks ræður hvaða Verk kerfið reynir fyrst að manna.

Grunnröðin verður:

Brýnt → Hátt → Venjulegt → Lágt

en síðan tekur kerfið einnig tillit til:

tímans;
mannaþarfar;
hæfni;
tækja;
árekstra;
tengsla milli Verka;
sögulegrar pörunar.
Mikilvægasta niðurstaða dagsins
Síðasta prófið í kvöld fann mjög mikilvægan galla í tillögukerfinu.

Við opnuðum Verkið:

„Yfirfara vél 077“

Kerfið vissi ekki hvaða vél Verkið varðaði og hæfni var óstaðfest.

Samt setti GLÖGGT efst sem tillögu:

Þjónustufulltrúa

eingöngu vegna þess að viðkomandi var laus.

Þetta er ekki ásættanleg mönnunarregla.

Við festum því niðurstöðu dagsins:

„Laus“ má aldrei vega þyngra en „hæfur“.

Ef Verkið er vélatengt en vantar tengingu við vél eða hæfnikröfu á GLÖGGT frekar að segja:

„Vantar vél/tæki eða hæfnikröfu til að gefa örugga mönnunartillögu.“

Það má ekki láta fyrsta lausa mann líta út eins og besta valið.

Þetta verður fyrsta verkefni morgundagsins.

Tæknileg staða í lok dags
Prisma migrationar dagsins hafa farið inn.

Við fengum nokkra hotfix-hringi vegna:

Prisma relation;
generated Prisma Client;
WorkOrder/WorkPart týpa;
tímasetningar;
ZIP sem fór óvart í auka undirmöppu;
i18n type-lykla.
Allt var lagað jafnóðum og við fengum aftur hreint:

npx tsc --noEmit

á þeim áföngum sem voru prófaðir.

Production var fyrr í dag einnig uppfært með hluta Verk/Mobile/QR/notification vinnunnar, en seinni stóra Dagskipulags- og mönnunarvinnan er enn í localhost prófun og á ekki að pushast fyrr en við höfum klárað næstu mönnunarreglur og prófað þær betur.

Staða í lok dags
Í lok dags höfum við nú raunhæft prófunarumhverfi hjá Próf ehf 2. með:

50 starfsmönnum;
300 Verkum;
18 vélum/tækjum;
mismunandi forgangi;
mismunandi mannaþörf;
vélahæfni;
lifandi Dagskipulagi;
virtual skrolli;
leit og síum;
tímasetningu;
stöðu á ákveðnum tíma;
drag-and-drop;
mönnunarspjaldi;
teymistillögum;
grunn að morgunmönnun.
Kerfið er því komið langt frá einföldum Verklista og farið að verða raunverulegt daglegt stjórntæki fyrir verkstjóra.

Fyrsta verkefni á morgun
Við höldum áfram nákvæmlega þar sem við stoppuðum:

Laga röðun mönnunartillagna þannig að hæfni og nauðsynleg vél/tæki komi á undan einföldu „laus“-merki.

Síðan prófum við aftur sömu tegund af vélaverki og sjáum hvort:

rétt vél er þekkt;
rétt hæfni er þekkt;
hæfir menn koma efst;
óhæfir/óstaðfestir fara neðar;
vél í viðhaldi eða notkun útilokar eða varar;
forgangur Verks heldur áfram að stýra því hvaða Verk er mannað fyrst.
Þar myndi ég stoppa í kvöld. Við eigum mjög góðan, raunverulegan áfanga að halda áfram frá á morgun.

GLÖGGT – Ítarleg verkdagbók
21. september 2026 · kl. 07:00–23:00
Markmið þessarar dagbókar er ekki bara að telja upp hvað var gert, heldur að varðveita hugsunina, ákvarðanirnar og sálina í því sem var mótað í dag svo næsta vinnulota geti byrjað án þess að tapa samhenginu.

1. Dagsyfirlit
21. september varð einn stærsti mótunardagurinn í Verk-kjarnanum hingað til.
Við byrjuðum daginn með þá spurningu hvernig GLÖGGT ætti að manna stóran Verkabanka raunhæft yfir daginn. Við enduðum með miklu stærri kjarna:
- 750-Verka load-test
- 50 starfsmenn
- hæfni og starfssvið sem hörð skilyrði
- deildir og föst teymi
- vinnudagur, hlé og raunhæf dagsgeta
- staðsetningar og akstur
- tímabundin umferðaráhrif
- heimferð á starfstöð
- deadline / „Klárað fyrir“
- svæðapökkun
- 93% algjört hámark á einstakling
- stjórnunarvísar fyrir hæsta/lægsta álag
- 1–31 daga Verkaáætlun
- sérstakt vaktaplanslag sem getur náð miklu lengra fram
- 5 daga próf
- deildargeta
- eftirbunkagreining
- jafnað load-test safn
- 15 hæst / 15 lægst nýttir yfir tímabil
- loks skýr stefna um næsta lag: Mobile + Verk + sjálfstæð vinna / Dagbók
Í lok dags var þessi Verk/mönnunarkjarni festur í git og kominn í Production:
Commit: 11c7815
Heiti: Complete Verk scheduling and workforce planning baseline
Branch: main
Vercel: Ready – Production
Þetta er skilapunkturinn sem næsta lota á að byggja ofan á.
2. 07:00–08:00 – Dagurinn settur upp sem raunpróf
Um morguninn var ákveðið að hætta að prófa aðeins litlar 08:00 úthlutanir og setja upp raunverulegt álagspróf.
Mikilvægasta krafa morgunsins var:
- ólokin Verk eiga að halda áfram yfir dagamót
- aðeins raunverulega Brýnt á að vera rautt / neyð
- Verk eiga að vera nægilega mörg til að fylla allan daginn
- ekki bara prófa fyrsta Verk kl. 08:00
- prófa frekar 500–1000 Verk
Úr því varð 750-Verka load-test.
Load-testið
Gamla 300-Verka safnið var hreinsað út og nýtt safn byggt:
- 50 starfsmenn
- 750 Verk / Verkþættir
- 7 Brýn
- 66 Mikil / Há
- 653 Venjuleg
- 24 Lág
- aldur Verka dreifður 0–60 daga
- aldur óháður forgangi
- Verkin byrjuðu sem sameiginlegur óskipulagður banki
Mikilvæg regla var fest strax:
Gamalt Verk verður ekki sjálfkrafa Brýnt bara af því að það er gamalt.

Aldur, forgangur, mönnunarvandi og deadline eru mismunandi víddir.
Load-test script
Grunnskipunin sem notuð var fyrir nýja safnið:
node --env-file=.env --import tsx scripts/seed-verk-load-test.ts --reset --apply --count=750
3. 08:00–09:00 – Skipuleggjandinn má ekki vera bara „næsta lausa manneskja“
Um 08:50 var kjarni dagsmönnunarreglunnar orðinn skýr:
Skipuleggjandinn þarf að horfa á:
- hæfni
- starfssvið
- hvort starfsmaður sé tiltækur
- hvað hann er þegar að gera
- staðsetningu
- ferðatíma
- vegalengd
- hlé
- raunverulegan lokatíma fyrri Verka
- og framtíðarskort á sjaldgæfri hæfni
Þetta leiddi til mikilvægrar hugmyndar:
Ekki eyða sjaldgæfri hæfni snemma dags í Verk sem einhver annar gæti tekið, ef líklegt er að hæfnin verði nauðsynleg síðar.

Jafnframt var mótað að Dagsmönnun eigi að geta endurreiknað sig út frá raunverulegri stöðu, t.d.:
- 08:00
- 10:30
- 13:00
- 15:00
Þetta er ekki bara „plan dagsins“, heldur lifandi áætlun.
4. 09:00–10:00 – Vinnudagur, hlé og raunhæf dagsgeta
Um 09:25 var vinnudagspróf sett upp.
Migration
20260921093000_add_workday_break_and_agreement_profiles
Prófunarvinnudagur fyrirtækis #1
- upphaf dags: 08:00
- staðlaður dagur: 480 mínútur
- fyrra kaffihlé: 09:40–10:00
- hádegishlé: 12:00–12:30
- seinna kaffihlé: 15:30–15:45
- allt að 30 mín. sveigjanleiki
- ef aðeins 15 mín. eða minna eru eftir af Verki má klára það áður en farið er í hlé
Mikilvægt var að aðgreina:
- formlegt hlé
- ferð / umskipti í hlé
- raunverulegt laust rými
Þetta verður mikilvægt síðar, sérstaklega fyrir Mobile starfsfólk sem er úti á vettvangi.
5. 10:00–11:00 – Sameiginlegur mönnunarkjarni
Um 10:37 var stórt grunnlag sett inn.
Migration
20260921103000_add_employee_schedule_staffing_core
Þessi kjarni bætti inn grunn fyrir meðal annars:
- dagvinnu
- fastan yfirvinnuramma
- vaktir / rúllandi vaktir
- sveigjanlegan vinnutíma
- samnings-/agreement profiles
- menntun
- starf / ráðningarsamhengi
- mönnunarhlutverk
- lágmarksmönnun eftir hlutverki
- deild / vinnustað
- vikudag
- tímabil dags
Þarna varð mikilvægt að aðgreina:
- vinnustaðareglur
- ráðningarsamninga
- kjarasamninga
- mönnunarkröfur
Þetta á ekki allt að vera ein tafla eða ein regla.
6. 11:00–12:00 – Heils dags áætlun og starfssvið
Um 11:03 kom næsta skref.
Migration
20260921111500_add_workorder_planned_end_minutes
Þetta bætti við:
- heils dags skipulagi
- raðaðri úthlutun yfir daginn
- hlé-meðvitaðri tímasetningu
- plannedEndMinutes
- aðgreiningu á áætluðum lengdum og raunverulegum tímasetningum
estimatedMinutes var varðveitt sem eðli Verksins; plannedEndMinutes varð hluti af skipulagðri staðsetningu þess í deginum.
Starfssvið
Um 11:46 var annað mikilvægt lag sett inn.
Migration
20260921120000_add_employee_work_scopes
Starfsmannaspjald fékk:
- venjuleg starfssvið
- tilfallandi-störf-reglu:
  - NEVER
  - MANUAL_ONLY
  - AUTO_IF_NEEDED
- hæfni/réttindi sem hörð mörk
- hvert mönnunarsæti getur krafist eigin starfssviðs
Meginreglan varð:
Fyrst innan venjulegs starfssviðs. Tilfallandi vinna er fallback, aldrei leið framhjá hæfnikröfum.

Fagmaður verður ekki sjálfkrafa „almennur verkamaður“ bara af því að hann er laus.
7. 12:00–13:00 – Deildir og föst teymi
Um 12:28 var hönnunarreglan fest:
Á stórum vinnustað vinna menn yfirleitt innan deildar. Deildaskipti eiga að vera sjaldgæf. Stoðdeildir geta þjónustað fleiri deildir.

Þetta leiddi til:
Migration
20260921124500_add_departments_and_employee_teams
Inn kom:
- deildir / einingar
- ábyrgðardeild Verks
- staðdeild þar sem við á
- föst teymi
- dagsteymi
- teymisvitund í mönnun
- deildarmeðvituð úthlutun
Mikilvæg regla fyrir fjölmenn Verk:
Ef eitt fast teymi getur fyllt öll sæti Verksins, á það að fara saman áður en farið er að blanda saman einstaklingum úr mismunandi teymum.

Fallback er aðeins notað ef ekkert heilt teymi getur tekið Verkið.
8. 13:00–15:00 – Staðsetning, leiðir og ferðatími
Eftir hádegi færðist fókusinn yfir á raunverulega landafræði.
Mikilvæg hugsun:
Deild er ekki staðsetning.

Sami starfsmaður getur tilheyrt ákveðinni deild en unnið á mörgum rekstrarstöðum.
Migration
20260921144500_add_operational_locations_and_travel
Inn kom meðal annars:
- OperationalLocation
- grunn-/upphafsstaður starfsmanns
- staðsetning Verks
- stefnu-háðar leiðir A → B
- ferðatími eftir tíma dags
- vegalengd
- kostnaðargrunnur
- ferðaleggur geymdur með tillögu / staðfestingu
- núverandi staðsetning starfsmanns / teymis færist áfram eftir Verk
Ferðatími varð þannig háður:
- uppruna
- áfangastað
- brottfarartíma
- vikudegi
- umferðarsniði
Prófunarleiðir voru aðeins merktar sem TEST_PROJECTION, ekki staðhæfing um raunverulega umferð.
Reykjavík fékk meiri morgun-/síðdegisáhrif; Suðurnes mildari.
Einnig var tekið inn:
Ef ferð leggst yfir væntanlegt hlé þarf skipuleggjandinn að meta hvort hlé eigi að koma á undan brottför.

9. 15:00–16:00 – Heimferð og deadline
Um 15:45 var ein mikilvægasta rekstrarregla dagsins ákveðin:
Allir eiga helst að vera komnir aftur á sína starfstöð fyrir kl. 16:00.

Yfir 16:00 er aðeins leyfilegt sem:
- meðvituð undantekning
- með skýrri ástæðu
- ekki sjálfkrafa vegna deadline
Næst kom „Klárað fyrir“.
Deadline á ekki að vera bara forgangsstimpill.
Meginhugsunin:
- Verk með langan frest má bíða
- þegar slack minnkar hækkar vægið
- langt Verk þarf að fara að hækka fyrr en stutt Verk
- deadline má aldrei brjóta hæfni eða aðrar hörðar reglur
- deadline opnar ekki sjálfkrafa yfirvinnu
Migration
20260921155000_add_work_completion_deadlines_and_return_travel
Inn kom:
- completion deadline
- deadline slack
- heimferðaleggur
- TO_WORK
- RETURN_BASE
10. 16:00–17:00 – Fyrsta alvöru heils dags niðurstaðan
Um 16:56 var komin heils dags keyrsla sem varð fyrsti mikilvægi baseline punkturinn.
Niðurstaða
- 85% nýting
- 227 klst. 20 mín. virk vinna
- 67 klst. 56 mín. akstur
- 50 klst. 34 mín. ónotað rými
- 54 klst. 10 mín. formleg hlé
- 4 starfsmenn án úthlutunar
Þetta var mjög gagnleg niðurstaða.
Mikilvæg túlkun:
Nýtingin taldi vinnu + nauðsynlegan akstur sem nýttan tíma.

Þess vegna getur betri skipulagning með minni akstri lækkað prósentuna tímabundið, þó reksturinn batni.
Þetta varð síðar mikilvægt þegar við tókum ferðalög út úr „góðri tölu“ og horfðum meira á raunverulega gæði.
11. 17:00–18:00 – Dagsfylling og lok dags
Á þessu stigi var unnið áfram með að fylla daginn:
- lengri Verk fyrr þegar hægt er
- styttri Verk í glugga
- lookahead
- hlé + akstur + heimferð talin með
- deadline slack
- near-end fit
- sama staðsetning fær sterkt vægi
- síðdegisverk sem færa starfsmann nær heimastöð eru hagstæðari
Einnig kom upp galli þar sem liðið hlé gat verið rangt meðhöndlað í síðdegisendurkeyrslu; það var lagað.
12. 18:00–19:00 – Svæðapökkun verður aðalregla
Um 18:09 kom mjög mikilvæg athugasemd:
Það er óskynsamlegt að senda þrjú teymi til Grindavíkur í sambærileg Verk.

Þetta var síðan alhæft yfir allt kerfið.
Ný rekstrarregla
Svæði → safna Verkum → velja hæfan einstakling / minnsta hæfa teymi → ein ferð → taka eins mikið og skynsamlegt er → heim.
Nánar:
- einn bíll frekar en margir
- velja breiða hæfni ef hún getur leyst mörg Verk
- fjölmenn Verk fá minnsta hæfa teymi
- ekki senda annað teymi nema raunveruleg ástæða sé til:
  - önnur hæfni
  - capacity
  - deadline
  - samtímis framkvæmd
  - team-size
  - brýnt atvik
- taka hlé á svæðinu
- ekki nota hlé sem ástæðu til nýrrar innferðar
- starfsmaður/teymi sem er þegar á svæði fær næsta samhæfa Verk áður en ný ferð er sett af stað
- óbrýnt Verk má bíða frekar en að búa til tilgangslausa ferð
Þetta er eitt af mikilvægustu „sálaratriðum“ dagsins.
13. 19:00–20:00 – 93% algjört hámark
Í kvöldprófunum kom upp mjög skýr athugasemd:
„Það getur enginn skilað meira en 93%. Það er ekki hægt.“

Þetta varð hörð regla.
93% regla
- 93% er algjört hámark
- ekki bara viðvörun
- 98–99% plan er sjálfkrafa óraunhæft
- venjulegt mark er frekar um 85%
- 90–93% getur verið eðlilegt á einföldum degi
- akstur telst með
- heimferð telst með
- kerfið á frekar að færa Verk, skilja það eftir eða færa seinna en að fara yfir 93%
Eftir breytinguna:
- toppurinn fór niður í 91–92%
- ekki lengur 98–99%
Þetta staðfesti að harða þakið virkaði.
Starfsmenn með Verk
UI hafði misst töluna yfir hversu margir fengu Verk.
Hún var sett aftur inn:
- Starfsmenn með Verk
- Óúthlutaðir starfsmenn
Í einni keyrslu:
- 46 með Verk
- 4 óúthlutaðir
10 minnst nýttu
Bætt var inn:
- 10 minnst nýttu starfsmenn
- aðeins ef nýting ≥ 1%
- 0% fólk sést sem óúthlutað
Þetta leiddi strax til áhugaverðrar stjórnunarumræðu.
14. 19:30–20:00 – Zoran, Ylfa og eðlilegt svigrúm
Tveir starfsmenn skáru sig sérstaklega úr:
- Zoran Gunnarsson – 38%
- Ylfa Kowalski – 44%
Þeir höfðu mikið svigrúm en voru þó í vinnu.
Við fórum yfir verkefnin þeirra og niðurstaðan varð:
- Zoran er aðstoðarmaður í Vélum
- Ylfa er aðstoðarmaður í Viðhaldi
Þeir mega ekki bara taka sérfræðiverk frá fagmanni.
Jöfnunarregla
Færa má Verk á minna nýttan starfsmann aðeins ef:
1. hann er í sömu deild
2. hann hefur rétta hæfni/réttindi
3. hlutverk/sæti passar
4. fast teymi brotnar ekki
5. ferðalag versnar ekki
6. deadline heldur
7. 93% þak heldur
Mikilvæg leiðrétting á hugsun:
Einn dagur á 38–44% er ekki endilega vandamál.

Starfsmaður getur þurft tíma til:
- tiltektar
- þrifa
- verkfæra
- búnaðar
- lager
- smáviðhalds
- undirbúnings
- innri frágangs
Því varð niðurstaðan:
Ekki þvinga alla upp í 85% á hverjum degi.

15. 20:00–20:30 – 5 daga próf og 1–31 daga hönnun
Næsta spurning var hvort hægt væri að skipuleggja heila viku í einu.
Ákvörðun:
Ekki byggja „5 daga kerfi“. Byggja 1–31 daga Verkaáætlun, en prófa fyrst 5 daga.

Nánari hugsun:
- dagur 1 getur verið mjög nákvæmur
- dagar 2–5 nokkuð fastir en færanlegir
- dagar lengra fram lausari
- endurreikna þegar ný Verk, veikindi eða raunverulegur framgangur breytir stöðu
Vaktaplan
Mikilvægt aðgreiningarlag var mótað:
Vaktaplan má ná miklu lengra fram en 31 dag.
Það svarar:
- hver er á vakt
- hvenær
- hvar
- í hvaða hlutverki
- lágmarksmönnun
- hæfni á vakt
Verkaáætlun er annað lag:
Vaktaplan → tiltækir starfsmenn → tímabilsmönnun → dagsmönnun → lifandi enduráætlun
16. 20:30–21:00 – Fyrsta 5 daga keyrslan
Fyrsta 5 daga prófið kláraðist, en vafrinn varð tímabundið óviðbragðshæfur.
Chrome sýndi:
Page Unresponsive
Þetta var ekki rangt svar – keyrslan kláraðist – en UI þurfti afkastabætur.
Fyrsta niðurstaða
- 750 Verk í potti
- 497 Verk komu í 5 daga plan
- 691 úthlutunartillaga
- 253 Verk eftir
Dagarnir:
- mánudagur: 80%
- þriðjudagur: 82%
- miðvikudagur: 79%
- fimmtudagur: 60%
- föstudagur: 42%
Þetta leit fyrst út eins og Verk væru að klárast.
Afkastabót
Tímabilsmönnun var síðan breytt þannig að:
- reiknað er dag fyrir dag
- vafranum gefið tækifæri til að teikna á milli daga
- ekki allar úthlutunarraðir renderaðar í einu
- fyrst kemur samantekt
- síðan er valinn dagur opnaður
Þetta gerði 5 daga keyrsluna nothæfa.
17. 21:00–21:15 – Af hverju eru 253 Verk eftir?
Bætt var við greiningu á eftirbunka.
Greiningin skoðaði meðal annars:
- hæfni / starfssvið
- ábyrgðardeild
- teymissamsetningu
- 93% þak
- deadline
- ferðatíma
- dagslok
- tæknilega mögulega Verk
Fyrsta greining
Af 253 Verkum:
- 152 – ferðatími eða dagslok
- 86 – dagsgeta / 93% hámark
- 5 – hæfni/hlutverk/starfssvið
- 7 – teymissamsetning
- 3 – virðast tæknilega möguleg, skoða pökkun/forgang
Ábyrgðardeildir:
- Flutningar: 100
- Viðhald: 97
- Umhverfi: 56
Þetta sýndi að vandamálið var ekki fyrst og fremst skortur á hæfu fólki.
18. 21:15–21:30 – Deildargetan afhjúpar load-test vandann
Næst var bætt inn Deildarleg tímabilsgeta.
Þar kom í ljós:
- Flutningar: 90%, 100 Verk eftir
- Viðhald: 88%, 97 Verk eftir
- Umhverfi: 90%, 56 Verk eftir
- Eftirlit: 80%, ekkert eftir
- Vélar: 62%, ekkert eftir
- Lager: 56%, ekkert eftir
- Ræsting: 52%, ekkert eftir
- Þjónusta: 0%
Þetta var mjög mikilvæg greining.
Niðurstaðan:
Skipuleggjandinn var ekki að bila. Load-test Verkefnasafnið var ójafnt milli deilda.

Þess vegna var ákveðið að laga prófunargögnin, ekki „snjallleikann“ í mönnuninni.
19. 21:30–21:45 – Jafnað 750-Verka safn
Load-test safnið var jafnað eftir raunhæfari deildargetu.
Ný dreifing um það bil:
- Eftirlit 196
- Viðhald 180
- Lager 111
- Vélar 83
- Ræsting 83
- Flutningar 52
- Umhverfi 45
Þjónusta fékk ekki tilbúin Verk bara til að bæta tölur.
Það er mikilvægt:
Prófunargögn eiga að reyna á kerfið, ekki falsa fallega nýtingu.

Ný 5 daga keyrsla
- 595 Verk í tímabilsáætlun
- 812 úthlutunartillögur
- 155 Verk eftir
Dagarnir:
- mánudagur 83%
- þriðjudagur 80%
- miðvikudagur 81%
- fimmtudagur 79%
- föstudagur 79%
Þetta var fyrsta mjög sannfærandi 5 daga dreifingin.
20. 21:45–22:00 – Deildirnar komnar í jafnvægi
Eftir jafnað safn sýndi deildargetan:
- Eftirlit 89%
- Lager 90%
- Viðhald 87%
- Ræsting 87%
- Vélar 81%
- Flutningar 90%
- Umhverfi 87%
- Þjónusta 0%
Þetta var mjög góð niðurstaða.
Mikilvægasta atriðið:
93% hámarkið kemur ekki í veg fyrir góða nýtingu.

Það neyðir bara kerfið til að skilja eftir raunhæft svigrúm.
155 Verk eftir
Ný greining:
- 109 – ferðatími / dagslok
- 38 – dagsgeta / 93%
- 3 – hæfni
- 2 – teymi
- 3 – virðast tæknilega möguleg
Þetta er heilbrigðari eftirbunki en sá fyrri.
Stærsta vandamálið er nú raunverulegur rekstrarkostnaður:
tími + ferðalög
ekki rangar deildir eða ónóg hæfni.
21. 22:00–22:20 – 15 hæst og 15 lægst yfir tímabilið
Bætt var við stjórnunarspjaldi:
- 15 hæst nýttu starfsmenn
- 15 lægst nýttu starfsmenn
Yfir alla 5 dagana.
Hæstu 15
Nánast allir í:
90–91%
Það var talið mjög gott:
- enginn yfir 93%
- enginn einn látinn bera of mikið
- toppurinn mjög jafn
Lægstu 15
- 4 starfsmenn í Þjónustu: 0%
- Zoran: um 45%
- Ylfa: um 58%
- næsti hópur: um 75%
- síðan 83–89%
Þarna varð endanleg niðurstaða dagsins um mönnun:
Ekki þarf að fínstilla úthlutunina meira núna.

Zoran og Ylfa eru stjórnunarupplýsing, ekki sjálfkrafa reikniritavandamál.
Og 0% Þjónusta þýðir ekki sjálfkrafa að fólk sé óþarft – þeirra vinna getur einfaldlega verið utan hefðbundinnar Verk-úthlutunar.
22. 22:20–22:40 – Stjórnunarvirðið verður skýrt
Á þessum tímapunkti var orðið ljóst að tölfræðin er ekki bara fyrir skipuleggjandann.
Hún verður stjórnunarverkfæri fyrir atvinnurekandann.
Hann getur séð:
- stöðugt háa/lága nýtingu
- ofmannaðar eða undirmannaðar deildir
- hæfnisskort
- ferðatíma
- hvort starfshlutföll passi
- hvort vaktir séu skynsamlegar
- hvort þörf sé á ráðningu
- hvort menntun / réttindi þurfi að dreifast betur
GLÖGGT á ekki að segja:
„Segðu þessum upp.“

Það á að segja:
„Hér eru gögnin. Þetta mynstur er að myndast.“

Stjórnandinn tekur ákvörðunina.
23. 22:40–22:50 – Sjálfstæð vinna og Dagbók
Næsta stóra hugmynd kom rétt fyrir lok dags:
Sumir starfsmenn eiga ekki að vera daglega skipulagðir af kerfinu.

Þeir geta verið:
1. Úthlutuð vinna
GLÖGGT skipuleggur Verkin.
2. Sjálfstæð vinna / Dagbók
Starfsmaður stýrir deginum sjálfur og skráir það sem hann gerir.
3. Blandaður hamur
Sum Verk eru úthlutuð, annað er sjálfstætt.
Þetta er næsta meginþróunarlota.
Dagbókin þarf að geta orðið raunveruleg staðreyndaskráning, t.d.:
- hvað var gert
- frá–til
- Verk / verklykill
- staðsetning
- athugasemd
- myndir
- efni
- tæki
- akstur
- frágangur / staða
Og mikilvægt:
Sjálfstæður starfsmaður má ekki líta út fyrir að vera vannýttur bara af því að stjórnandi úthlutaði honum fáum Verkum.

Raunveruleg Dagbók verður hluti af nýtingar- og rekstrarsannleikanum.
24. 22:50–23:00 – Verk/mönnunaráfanganum lokað
Ákveðið var að hefja ekki Mobile + Verk blönduðu vinnuna í kvöld.
Réttara var að:
1. festa núverandi áfanga
2. push-a
3. tryggja Production
4. byrja hreint á morgun
Git / Production
Commit:
11c7815
Complete Verk scheduling and workforce planning baseline
Vercel:
Production
Ready
main
Þar með var þessum áfanga formlega lokað.
25. AI-kostnaður – staðfest í kvöld
Spurt var hvort AI-kostnaður væri í þessum mönnunar- og greiningarkeyrslum.
Svarið:
Nei.
Eftirfarandi er deterministic:
- dagsmönnun
- tímabilsmönnun
- hæfnispróf
- starfssvið
- deildir
- föst teymi
- 93% regla
- ferðatími
- heimferð
- deildargeta
- eftirbunkagreining
- nýtingartölur
Þetta veldur venjulegum:
- server-kostnaði
- compute
- database notkun
en engin OpenAI/API token-köll eru hluti af hverri keyrslu.
Meginreglan heldur:
Gögn fyrst, AI síðan.

26. Sálin sem verður að fara með okkur á morgun
Þetta er mikilvægasti hluti dagsins.
GLÖGGT á ekki að hámarka fólk
Fólk er ekki prósenta.
93% er þak vegna þess að raunverulegur dagur inniheldur:
- umskipti
- samtöl
- bílastæði
- verkfæri
- smávandamál
- ófyrirséðar tafir
- raunverulegt mannlegt starf
GLÖGGT á að skipuleggja reksturinn, ekki fegra töluna
Betra er:
- 80–85% raunhæf áætlun
- minni akstur
- rétt hæfni
- rétt deild
- rétt fólk
heldur en:
- 99% „nýting“
- óraunhæft plan
- mörg ökutæki
- of mikið ferðalag
- enginn tími fyrir raunveruleikann
Hæfni er hörð regla
Forgangur eða deadline má ekki gera óhæfan starfsmann hæfan.
Deildir skipta máli
Starfsfólk vinnur fyrst innan sinnar eigin deildar.
Stoðdeildir geta farið yfir mörk þegar það er hluti af hlutverki þeirra.
Svæðið skiptir máli
Ekki senda marga bíla ef einn hæfur einstaklingur / eitt teymi getur leyst svæðið.
Föst teymi eiga að haldast
Söguleg samvinna og teymisuppbygging eru rekstrarverðmæti.
Deadline er ekki leyfi fyrir yfirvinnu
„Klárað fyrir“ hækkar vægi þegar slack minnkar en opnar ekki sjálfkrafa daginn fram yfir reglur.
Rólegur dagur er ekki galli
Starfsmaður getur þurft tíma í:
- þrif
- tiltekt
- búnað
- lager
- undirbúning
- innri frágang
Tölfræði á að styðja stjórnanda
Kerfið sýnir mynstur.
Stjórnandinn ákveður.
Sjálfstæð vinna verður að eiga heima í kerfinu
Ekki allir eiga að fá verkefnalista niður á mínútu.
Sumir eiga að nota GLÖGGT sem:
dagbók + tími + staðreyndir + rekjanleiki
Mobile verður sannleikslagið
Næsta skref er að raunveruleg framkvæmd í Mobile fari að verða sannleikurinn sem dags- og tímabilsplan endurreiknast út frá.
27. Næsta vinnulota
Mobile + Verk + Dagbók
Byrja á:
- sjálfstæðum vinnuham
- blönduðum vinnuham
- dagbók starfsmanns
- raunverulegum tíma
- staðsetningu
- myndum
- efni
- tækjum
- akstri
- Verki/verklykli
- fjöltyngi
- heimildum
- samþykkt / frágangi þar sem við á
Ekki byrja á morgun á:
- meiri fínstillingu á 750-Verka úthlutun
- að reyna að hækka nýtinguna yfir það sem nú er
- að „laga“ Zoran/Ylfu með valdi
- að setja gerviverk á Þjónustu
Núverandi Verk/mönnunarkjarni er nógu góður sem baseline.
28. Endanleg dagsniðurstaða
Við byrjuðum daginn á:
„Hvernig á GLÖGGT að finna næsta Verk fyrir næsta mann?“

Við enduðum á:
GLÖGGT þarf að skilja mönnun, deildir, hæfni, teymi, tíma, hlé, landafræði, ferðalög, deadline, svigrúm, vaktir, sjálfstæði og raunverulega framkvæmd sem aðskilda en tengda hluti.

Og þar liggur sálin:
Kerfið á að gera reksturinn skýrari og skynsamlegri án þess að reyna að stjórna fólki eins og vélum.

Það er grunnurinn sem Mobile + Dagbók á að byggja ofan á á morgun.

Mobile Dagbók og vinnumátar
Fyrsta stóra lotan var Mobile Dagbók ásamt þremur vinnumátum:
ASSIGNED – starfsmaður vinnur fyrst og fremst úthlutuð Verk.
SELF_DIRECTED – starfsmaður skráir sjálfur það sem hann vinnur.
MIXED – bæði úthlutuð Verk og sjálfstæð Dagbók.
Dagbókin fékk sameiginlegan virkan tímamæli með Verk, þannig að starfsmaður getur ekki óvart verið með tvær samtímis virkar vinnulotur. Dagbókarvinna fer inn í raunverulega vinnunýtingu starfsmanns en er ekki það sama og úthlutun.
Migration:
20260922080000_add_employee_work_diary
Commit:
86c7e5e – Add Mobile Work diary and mixed work modes
Production varð Ready.
Verklyklar urðu raunveruleg skrá
Við byggðum síðan fyrirtækissértæka WorkKey / Verklyklaskrá í stað þess að verklykill væri bara frjáls texti.
Kom inn /verk/lyklar, virk/óvirk staða, lýsing, external ID og innflutningur úr CSV/XLSX/XLS.
Innflutningurinn kannast við algeng íslensk og ensk dálkaheiti og leitar að haus innan fyrstu 30 lína. Við lögðum sérstaklega áherslu á að varðveita núll fremst í lyklum.
Við prófuðum Excel-skrá með:
0100 Almenn þjónusta
0200 Viðhald fasteigna
0300 Götuviðhald
0400 Græn svæði
0500 Vetrarþjónusta
0990 Gamall lykill óvirkur.
Innflutningurinn tókst og óvirki lykillinn birtist ekki sem nýtt val á Verki.
Migration:
20260922090000_add_work_key_registry
Commit:
a3e386c – Add Work key registry and file import
Production Ready.
Starfsstöð, verkstaður og ferðatími
Við færðum ferðahugsunina upp á rétt arkitektúrlag.
Fyrirtæki fékk sjálfgefna starfsstöð, aðskilda frá lögheimili og verkstað. Fallback-hugsunin varð starfsmaður → deild → fyrirtæki, þar sem slíkt á við.
Áætlun um akstur varð aðskilin frá raunverulegum akstri. Verkstaður og starfsstöð eru ekki sama staðreynd.
Vinnuvélar fengu ferðamáta og mögulegan viðmiðunarhraða.
Migration:
20260922093000_add_company_work_base_and_resource_travel
Commit:
b545552 – Add company work base and resource travel planning
Live Dagbók, tæki og staðfangaleit
Dagbókarheild dagsins var gerð lifandi þannig að svartur „Dagbók í dag“ kassi telur með virka tímamælinum án refresh.
Tækjaval var sett inn í stofnun Verks og síðar einnig Mobile Dagbók.
Staðfangaleit byrjaði fyrst með eigin þekktum rekstrarstöðum og nýlegum verkstöðum, samkvæmt „gögn fyrst, AI síðan“.
Í þeirri lotu kom ein mikilvæg mistök upp: TypeScript-villa var push-uð fyrir slysni. WorkKey query reyndi að select-a address/postalCode/city sem WorkKey hafði ekki.
Broken commit:
77a2825 – Improve Mobile diary work setup and location search
Vercel fór í Error.
Hotfix:
321f945 – Fix Mobile diary WorkKey query
Production varð Ready.
Þarna festum við mjög skýra vinnureglu:
Ef npx tsc --noEmit sýnir eina einustu villu, þá stoppum við. Enginn commit/push fyrr en hún er leyst.
Tækjaval í Mobile Dagbók
Við tengdum síðan eitt aðaltæki/vinnuvél við Dagbókarfærslu.
Valið tæki er snapshot-að á færsluna, ásamt kóða/heiti, ferðamáta og hraða þar sem við á.
Migration:
20260922104500_add_diary_work_resource
Þar kom fyrst schema-mistök þar sem @@index([workResourceId]) lenti óvart á WorkOrder í stað Dagbókar-models. Við stoppuðum fyrir Git, löguðum schema og migration fór svo rétt inn.
Commit:
78caf11 – Add resource selection to Mobile work diary
Production Ready.
KY645 / Volvo XP350 varð aðal raunprófunartækið, með 25 km/klst. ferðahraða.
HMS staðfangaskrá – allt Ísland
Við vildum ekki að starfsmaður þyrfti GPS-heimild bara til að finna heimilisfang.
Því var byggð staðfangaleit sem notar eigin GLÖGGT-gögn fyrst en HMS Staðfangaskrá sem landsgrunn.
HMS gögnin eru geymd staðbundið í gagnagrunni GLÖGGT þannig að ekki þarf utanaðkomandi API-call við hvert lyklaborðsslag.
Migration:
20260922113000_add_iceland_address_registry
Einu sinni var keyrt:
npx tsx scripts/import-stadfangaskra.ts
Niðurstaða:
139.507 staðföng vistuð.
Commit:
b608e64 – Add HMS Iceland address search
Production Ready.
Við staðfestum leit m.a. með Fitjum og öðrum raunverulegum stöðum í Mobile.
Leiðarreikningur + hraði vinnuvélar
Við tengdum HMS hnitin við raunverulegan leiðarreikning.
Leiðir fara í núverandi OperationalTravelRoute cache þannig að Mobile og Dagsmönnun geta notað sömu leiðina.
Leiðarþjónustan notar Valhalla/OpenStreetMap grunninn.
KY645, sem keyrir sjálf og er skráð 25 km/klst., setur neðri mörk á ferðatímann.
Við fengum raunpróf:
Heimili · Aragerði 7 → Hafnargata 8 · 240
um 20 km
48 mínútur
20 km / 25 km/klst. = 48 mínútur, þannig að vélahraðinn var að virka nákvæmlega eins og ætlað var.
Við lentum þó í production runtime-villu:
OperationalTravelRoute_source_check
Constraintið leyfði:
MANUAL | IMPORTED | API | TEST_PROJECTION
en leiðarreikningurinn reyndi að vista:
VALHALLA_OSM
Hotfixið varð að vista source = API, en varðveita Valhalla/OpenStreetMap sem provider/upplýsingar annars staðar.
Eftir hotfix virkaði leiðarreikningurinn.
Reglan fyrir ökutæki, vinnuvélar og verkfæri
Við tókum síðan mjög mikilvæga hönnunarákvörðun.
Venjulegur fólksbíll/ökutæki á ekki að fá fastan ferðahraða. Leiðarreikningurinn notar eðlilegan vegahraða/leiðartíma.
Vinnuvél fær spurninguna:
„Fer vélin sjálf á milli verkstaða?“
Val:
Keyrir sjálft
Flutt
Ef Keyrir sjálft er valið birtist:
Ferðahraði vélar (km/klst.)
Ef Flutt er valið ræður flutningsfarartækið ferðinni, ekki hraði vélarinnar.
Verkfæri fá ekkert akstursflæði.
Commit sem staðfest er:
bc35da1 – Refine resource travel settings by equipment type
Production Ready.
Sérstakt Verkfæraspjald
Við sáum að verkfæri áttu ekki heima í sama sjónræna spjaldi og vinnuvélar.
Því var Tækjalistinn aðgreindur betur.
Verkfæri fengu eigið spjald og engin akstursgögn.
Síðan fínstilltum við mæla:
Verkfæri fá ekki „Mælieining mælis“ sjálfkrafa.
Í staðinn er val:
„Verkfærið er með mæli“
Aðeins þegar það er hakað birtist mælieining mælis.
Þetta var prófað í Production og virkaði rétt.
QR, kostnaður, notkun og viðhald geta samt átt við verkfæri.
Stóra GPS-hönnunarumræðan
Síðan færðist dagurinn yfir í það sem varð líklega mikilvægasta hönnunarumræða dagsins.
GPS á ekki að vera „hvar er starfsmaðurinn?“-eftirlitskerfi.
Það á fyrst og fremst að vera framvinduskráning Verks.
Dæmi sem við mótuðum:
Snjómokstur
Götusópun
Söltun
Sláttur
Veghefill
önnur leiða- eða svæðavinna.
Fyrir leiðarverk getur GPS sýnt hvaða götur/leiðir eru búin og hvað er eftir.
Fyrir svæðavinnu getur síðar komið GPS + vinnubreidd, t.d. sláttutraktor með 1,8 m vinnubreidd, þannig að við fáum raunverulegt yfirfarið flatarmál.
Verkstjórakortið – framtíðarsýnin
Mjög skýr ákvörðun varð að aðalsýnin á GPS á að vera í stjórnendasýninni í tölvunni.
Yfirmaður á að geta séð t.d. 10 vélar samtímis á sama korti og horft á hverfin hreinsast.
Heildarkortið á að sameina track allra véla í framvindu Verksins.
Það á að vera hægt að smella á einstaka vél og sjá hennar track, starfsmann/verktaka, tíma, km, myndir, stöðu o.s.frv.
Yfirferðin tilheyrir Verkinu, ekki bara vélinni.
Þannig getur önnur vél tekið við af þeirri fyrri án þess að framvindan tapist.
QR-verktakar passa beint inn í GPS-kerfið
Við sáum að QR-verktakakerfið sem við höfðum áður hannað passar mjög vel inn í þetta.
Ef sveitarfélag er með 10 eigin vélar og fær 3 verktakavélar inn í snjómokstur, eiga allar 13 að geta farið inn í sama Verk og sama GPS-framvindukort.
Verktakinn fær tímabundinn QR-aðgang, aðeins að viðkomandi Verki og nauðsynlegum aðgerðum.
GPS, tími, tæki, myndir og framkvæmdarsaga varðveitast þó QR-aðgangurinn renni út.
Keðjur á snjómoksturstækjum
Þú bentir á raunverulegt sveitarfélagadæmi þar sem meira er greitt fyrir tæki með keðjur.
Við ákváðum að keðjufjöldi eigi ekki að vera fastur eiginleiki vélar, heldur snapshot við upphaf vinnulotu.
Dæmi:
0
2
4
Annað
Síðar getur þetta farið inn í greiðslugrunn samkvæmt samningi/verðskrá.
Þetta á aðeins að birtast á viðeigandi verklykli. Að spyrja alla um keðjur væri bara truflandi.
Verklyklastýrðar upphafsspurningar
Þarna varð til almennari arkitektúr:
Verklykill ræður hvaða sértækar spurningar eða kröfur birtast þegar vinna hefst.
Sjálfgefið birtist ekkert aukalega.
Fyrsti grunnurinn styður:
GPS-framvindu
Fjölda keðja
Mynd við upphaf
Þetta er ekki harðkóðað „snjómokstursform“. Þetta er almennur grunnur sem hægt er síðar að nota á aðra lykla.
Migration:
20260922143000_add_work_key_start_requirements
Við virkuðum þetta á:
0500 · Vetrarþjónusta
og prófuðum Mobile.
Full-screen gluggi kom rétt áður en vinna hófst.
Eftir staðfestingu sýndi vinnulotan:
GPS staðfest
Fjöldi keðja: 4
Mynd skráð
Þannig virkaði keðjan:
Verklykill → upphafskröfur → Mobile full-screen → staðfesting → snapshot á vinnulotu
Við tókum einnig eftir að ein tilraun með 0 keðjur gaf einhverja villu, en hún fannst ekki í loggi og var ekki endurframkölluð. 0 á að vera gilt gildi. Við ætlum síðar að gera UI líklega 0 / 2 / 4 / Annað og prófa 0 sérstaklega aftur.
Raunveruleg GPS-punktasöfnun
Næsta lota var sjálft trackingið.
Migration:
20260922150000_add_work_gps_tracking
Commit:
73c534a – Add Mobile GPS track recording
Production Ready.
Þegar GPS-virkt Verk hefst stofnast GPS-vinnulota og síminn safnar raunverulegum staðsetningarpunktum.
Við staðfestum fyrst 8 punkta, síðar 11 punkta.
Þegar vinnu er stöðvað/lokið lokast GPS-lotan og punktarnir varðveitast.
Þar með var staðfest að GPS-gagnasöfnunin sjálf virkar í raun.
Fyrsta GPS-kortið
Við byggðum síðan kort fyrir lokaða Dagbókarvinnulotu.
Commit:
8f224b1 – Add GPS track map for Mobile diary
Production Ready.
Í Mobile birtist:
„Sjá GPS-kort · 11 punktar“
Við opnuðum kortið.
Það sýndi track, upphaf og lok.
En prófunin var gerð meðan síminn var kyrr inni í húsinu.
Kortið teiknaði samt litla leið um lóðina vegna GPS-drift.
Þetta var mjög gagnlegt testcase.
Það staðfesti:
GPS-punktarnir skrást.
Kortið virkar.
En hráir GPS-punktar mega ekki sjálfkrafa teljast framkvæmd/yfirferð.
Við þurfum síðar gæðasíu sem getur m.a. tekið tillit til GPS-nákvæmni, kyrrstöðudrifts, óraunhæfra stökkva og mögulega sléttunar, á meðan hrá gögn eru varðveitt undir húddinu.
Raunveruleg aksturstilraun er líka til
Þú mundir síðan að þú hafðir gert aðra tilraun þar sem þú varst raunverulega á ferð.
Sú vinnulota var ekki Dagbók; hún hafði verið stofnuð úr stjórnun í tölvunni og unnin á öðrum Mobile-aðgangi.
Við bættum því sama GPS-korti við venjulegt úthlutað Verk.
Nýjasta deploymentið fyrir það varð Ready / Production.
En þegar við fórum að leita að vinnulotunni kom í ljós að hún var gerð á öðrum starfsmannaaðgangi.
Þá leiðréttum við stefnuna:
Við eigum ekki að þurfa að skrá okkur inn sem starfsmaður til að skoða GPS-track.
Mjög mikilvæga síðasta ákvörðun dagsins
Þetta er nákvæmlega þar sem við stoppum núna:
GPS-aðalsýnin á að vera í stjórnendasýn Verk í tölvunni.
Mobile-kortið má vera gagnlegt fyrir starfsmann, en það er aukasýn.
Næsta sem á að smíða er:
Verk → stjórnendasýn → GPS-kort
Það kort á fyrst að sýna allar GPS-vinnulotur á einu Verki, óháð því hvaða starfsmaður eða Mobile-aðgangur framkvæmdi þær.
Þannig getum við strax opnað raunverulegu aksturstilraunina sem er þegar í gagnagrunninum og borið hana saman við kyrrstöðudriftið.
Eftir það stækkar sami grunnur náttúrulega yfir í:
10 vélar samtímis
verktakavélar úr QR-kerfinu
sameinaða yfirferð
búið / eftir
leiðir eða svæði
myndir á korti
rauntímaframvindu
sjónvarps-/verkstjóraskjá.
Verkstjórnar-/sjónvarpsskjár
Við ákváðum einnig í dag að Verk eigi síðar að fá sérstakan sjónvarpsham / upplýsingaskjá.
Dæmi er kaffistofuskjár þar sem starfsfólk sér Verk framundan og stöðu dagsins.
Þegar GPS-verk eins og snjómokstur er í gangi getur kortið tekið yfir aðalsýnina og sýnt hvernig svæðið hreinsast.
Heimildir eiga að stýra hversu mikið sést. Kaffistofa þarf ekki sömu smáatriði og skrifstofa verkstjóra.
Git / deployment regla sem verður að halda eftir restart
Repoið er enn með gamalt óskylt modified/deleted/untracked efni.
Því gildir áfram:
Aldrei git add .
Stage-a alltaf aðeins nákvæmlega skrár viðkomandi pakka.
Örugga röðin er áfram:
prisma validate ef schema breytist → prisma generate → tsc --noEmit → migrate deploy ef migration er til → nákvæmt git add → git diff --cached --name-status → git diff --cached --check → commit → push → Vercel Ready → raunpróf.
LF→CRLF warning í PowerShell er ekki blocker.
Og mikilvægast:
Ef TypeScript gefur villu, þá stoppum við.
Nákvæmur endurræsingarpunktur
Ef tölvan eða samtalið þarf að byrja aftur, notaðu þetta:
GLÖGGT 22.09.2026, ca. 17:00: Mobile Dagbók, mixed work modes, WorkKey registry/import, company work base, resource travel planning, HMS staðfangaskrá (139.507 staðföng), leiðarreikningur, tækjaval, vinnuvélar/ökutæki/verkfæri aðgreind, verklyklastýrðar upphafskröfur og GPS tracking eru komin á Production. GPS-punktasöfnun hefur verið raunprófuð og Mobile GPS-kort virkar. Kyrrstöðutilraun sýndi GPS-drift sem þarf síðar gæðasíu. Önnur raunveruleg aksturstilraun er til í gagnagrunni en var framkvæmd á öðrum Mobile-aðgangi. Síðasta ákvörðun: hætta að elta þetta fyrst í Mobile. NÆSTA SKREF er að byggja GPS-kort inn í stjórnendasýn Verk í tölvunni þannig að yfirmaður sjái allar GPS-vinnulotur allra starfsmanna/véla/verktaka á viðkomandi Verki. Þaðan þróast sameiginlegt 10-véla framvindukort og síðar sjónvarps-/verkstjóraskjár. Ekki nota git add ..

Þetta er góður og öruggur staður til að endurræsa tölvuna núna.

GLÖGGT – arkitektúr- og afkastaúttekt
Dagsetning: 22. september 2026
Grunnur: ferskar möppur app, components, lib, prisma, docs afhentar um 20:24.
Markmið: taka upp aftur samþykkta heildararkitektúrstefnu, endurmeta Verk eftir raunprófanir síðustu daga og finna kerfislæga staði sem gera GLÖGGT þungt eða óþarflega hægt.
1. Fyrri samþykkt stefna stendur
Úttektin staðfestir eldri arkitektúrákvörðun úr vinnudagbók:
Aðalleiðarkerfið flytur notanda milli vinnusvæða en hliðarstikan leiðir innan þess vinnusvæðis sem hann er í.

„GLÖGGT segir mér hvar ég er — hliðarstikan segir mér hvað ég get gert hér.“

Einnig stendur áfram:
- fyrirtækið er vinnusamhengi, ekki bara síða í hliðarvalmynd;
- Home er stutt stöðuyfirlit og aðgerðapunktur, ekki önnur útgáfa af öllum einingum;
- Stjórnun er sameiginlegt fyrirtækisstjórnunarlag;
- Innsýn er skilnings-/greiningarlag;
- áskrift/einingar, heimildir og sýnileiki eru aðskilin lög;
- hlutverk og heimildir stýra því sem notandi sér, en við byggjum ekki gjörólík kerfi fyrir hverja notendategund.
Núverandi hliðarstika fylgir þessu ekki enn. Hún er flatur listi yfir bæði vinnusvæði, undirsíður og kerfisaðgerðir.
2. Staða núverandi leiðarkerfis
Núverandi desktop shell
components/Sidebar.tsx sýnir í einni fastri hliðarstiku m.a.:
- GLÖGGT Admin
- Heim
- Fyrirtæki
- Skilaboð
- Sala
- Laun
- Birgðir
- Óunnin fylgiskjöl
- Bókuð fylgiskjöl
- Banki
- VSK
- Innsýn
- Vinnustundir
- Verk
- Stjórnun
- Mínar stillingar
Þetta blandar saman:
1. alþjóðlegri leiðsögn;
2. fyrirtækjaskiptum;
3. sjálfstæðum vinnusvæðum;
4. undirsíðum eins vinnusvæðis;
5. notandastillingum;
6. GLÖGGT Admin.
Dæmi: Óunnin fylgiskjöl og Bókuð fylgiskjöl eru tvær sidebar-línur þó þær eigi eðlilega heima sem undirsýnir innan Bókhalds. Sama gildir um Banka og VSK.
Fjöldi route-síðna
Ferska app safnið hefur 90 page.tsx route-síður.
Stærstu route-fjölskyldur:
- Fyrirtæki: 13
- Banki: 12
- Mobile: 11
- Verk: 8
- Stjórnstöð/Admin: 8
- Fylgiskjöl: 8
Þetta er nægilega stórt kerfi til að flatur sidebar geti ekki verið langtímaleiðin.
3. Tillaga – tvö lög leiðarkerfis
Lag A – Aðalleiðarkerfi / vinnusvæðaval
Aðalleiðarkerfið segir hvar notandinn er. Það velur vinnusvæði en reynir ekki að sýna allar undirleiðir þess.
Vinnusvæði birtast aðeins ef áskrift/heimildir leyfa:
- Heim
- Bókhald
- Verk
- Vinnustundir
- Sala
- Birgðir
- Laun
- Innsýn
- Stjórnun
- GLÖGGT Admin (aðeins ADMIN)
Skilaboð, tilkynningar, persónulegar stillingar og fyrirtækjaskipti eiga frekar heima í sameiginlegum shell/header-aðgerðum en sem sambærileg „eining“ við Verk eða Bókhald.
Lag B – Hliðarstika innan vinnusvæðis
Hliðarstikan svarar: hvað get ég gert hér?
Dæmi – Verk:
- Dagskipulag
- Verkabanki
- Kort
- Tæki og búnaður
- Verklyklar
- Vinnutími / reglur
- síðar skýrslur þegar þær eru raunverulega til
Dæmi – Bókhald:
- Óunnin fylgiskjöl
- Skjalasafn / bókuð
- Banki
- Afstemming
- VSK og skil
- ársuppgjör þegar það er orðið eiginlegt vinnuflæði
Dæmi – Stjórnun:
- Yfirlit
- Notendur og heimildir
- Einingar / áskrift
- GLÖGGT Mobile
- Fyrirtækisreglur
- einingasértækar stillingar eftir áskrift
Fyrirtækjasamhengi
Virkt fyrirtæki verður sýnilegt í sameiginlega shell-inu. Að skipta fyrirtæki skiptir vinnusamhengi en notandi þarf ekki að velja fyrirtæki aftur inni í hverri einingu.
Ef ekkert fyrirtæki er tengt er Home í hlutlausri fjöl-fyrirtækjasýn fyrir verkefni/athygli.
4. Verk – niðurstaða heildarúttektar
4.1 Work10Dashboard er orðið monolith
app/verk/Work10Dashboard.tsx:
- 5.302 línur
- um 301 KB source
- 18 useState
- 30 useMemo
- 3 useEffect
Í sömu client-skrá eru m.a.:
- Dagskipulag;
- starfsmannalisti/virtualization;
- tímalína;
- snapshot-staða;
- drag-and-drop úthlutun;
- hægra Verk-spjald;
- mönnunartillögur;
- dagmönnun;
- tímabilsmönnun;
- ferðareikningur;
- Verklisti;
- Kort;
- Tækjasýn;
- placeholder flipar;
- neðri samantektarkort sem sjást óháð aðalflipa.
Þetta gerir bæði viðhald og render-útreikninga óþarflega víðtæka.
4.2 Dagskipulag er of mikið skoðun, of lítið stjórntæki
Nú er hægt að:
- leita og sía fólk;
- draga fólk á Verk/Verkþátt;
- sjá dagstímalínu;
- breyta dagsetningu/upphafstíma í hægra spjaldi;
- sjá vinnu, mönnun og stöðu.
En stjórnandi getur ekki enn unnið daginn eins eðlilega og markmiðið krefst:
- ekki draga Verk úr Verkabanka beint inn á tíma;
- ekki draga Verk eftir tímalínunni til að færa það;
- ekki færa Verk á milli starfsmanna/teyma sem eina sýnilega skipulagsaðgerð;
- ekki sjá tillögu frá mönnunarvél beint sem editable preview á tímalínunni;
- ekki endurskipuleggja „frá núna“ með tillögu og staðfestingu.
4.3 Mönnun er á röngum stað
Mikið af sterkustu dagmönnunar- og tímabilsmönnunarvirkninni er nú undir Verkalisti-sýninni.
Arkitektúrlega á hún að tengjast Dagskipulagi:
Búa til tillögu → forskoða á tímalínu → breyta → staðfesta.
Verkalisti á ekki að verða annað stjórnborð.
4.4 Dagur / Vika / Mánuður er villandi núna
calendarMode hefur gildin day | week | month, en aðeins day hefur sértæka hegðun/renderingu. Vika og Mánuður skipta aðallega um textamerki; þau fá ekki raunverulega eigin sýn.
Niðurstaða:
- annaðhvort fela Viku/Mánuð þar til þær eru raunverulegar;
- eða smíða þær sem ólíkar sýnir með eigin gagnasókn og tilgangi.
Ekki láta notanda halda að þrjár fullar sýnir séu til þegar aðeins ein er raunverulega útfærð.
4.5 Placeholder-flipar eiga út
Raðverk, Skjöl og Skýrslur hafa ekki öll sjálfstætt fullgilt innihald.
Tillaga:
- Raðverk verður röðun/sía innan Verkabanka;
- Skjöl birtast fyrst og fremst á Verki/Verkþætti eða í sér skjalavinnusvæði þegar global notagildi er skýrt;
- Skýrslur verða sýnilegar þegar raunverulegt skýrslusvæði er komið.
4.6 Hægra spjaldið þarf að verða raunvirkt
Nú sýnir það haus eins og:
Fólk | Vélar | Skjöl | Athugasemdir
en aðeins Fólk er raunverulega virkt tab-efni í sama skilningi.
Hægra spjaldið ætti að verða lifandi stjórnun á valda Verkinu með raunverulegum flipum, t.d.:
- Yfirlit
- Fólk / teymi
- Tími
- Tæki
- Verkþættir
- Skjöl
- Athugasemdir
Aðeins virkur hluti á að rendera/fetch-a sitt efni.
4.7 Neðri global-kort eiga að hverfa úr öllum flipum
Eftir aðalflipa renderast nú óháð flipa m.a.:
- óvirkt „Nýtt verk“ form;
- lítið Raðverk-kort;
- Tæki-kort;
- Staða dagsins;
- Fljótlegar aðgerðir.
Þetta veldur tvíverknaði og ruglar merkingu vinnusvæðisins. Hluti þess á í Dagskipulagshaus/statusstrip, hluti í Verkabanka og hluti á alls ekki að vera sýnilegur.
5. Verk – afkastavandamál sem sjást í kóðanum
5.1 /verk sækir allt áður en fyrsta sýn birtist
app/verk/page.tsx keyrir í einu Promise.all stórt safn queries, m.a.:
- öll WorkOrder fyrirtækisins;
- translations;
- departments/locations;
- alla legacy WorkLog fyrir hvert Verk;
- alla WorkPart;
- staffing requirements;
- virkar assignments;
- alla laborFacts fyrir work parts;
- dependencies;
- alla virka starfsmenn með teymum, hæfni, hlutverkum og work scopes;
- öll tæki;
- alla PERSON assignmentHistory;
- vinnustaðarprófíla;
- kjarasamningsprófíla;
- ferðaleiðir;
- allar EmployeeWorkDiaryEntry fyrirtækisins.
Þetta er síðan normalíserað á server og stór hluti sendur sem einn Work10DashboardData JSON-pakki í 5.302 línu client-component.
Afleiðing: að opna bara Dagskipulag greiðir fyrir gögn sem aðeins Verklisti, tímabilsmönnun eða önnur sýn þarf.
5.2 Pairing history er reiknað við hvert /verk load
Öll WorkPartAssignment saga fyrir fólk er sótt og síðan er sögulegt samstarf starfsmanna reiknað með nested lykkjum eftir Verkþætti.
Þetta er gagnlegt fyrir mönnunartillögur en á ekki að vera skyldukostnaður við hvert venjulegt Dagskipulag-load.
5.3 Tillaga að nýrri gagnasókn fyrir Verk
Dagskipulag:
- valinn dagur;
- fólk/teymi sem þarf fyrir daginn;
- Verk dagsins;
- takmarkaður backlog/verkabanki;
- núverandi vinnustaða;
- nauðsynleg tæki/ferðagögn.
Verkabanki:
- paginated / incremental fetch;
- aðeins summary fields í lista;
- smáatriði sótt þegar Verk opnast/velst.
Mönnunartillaga:
- sækja pairing/hæfni/period data þegar notandi biður um tillögu;
- ekki fyrir hvert venjulegt page load.
Kort:
- áfram lazy/date-scoped eins og nýja GPS-kortið gerir.
Tæki:
- sér route/sýn; ekki fullur tækjapakki inn í allt Verk nema það sé nauðsynlegt.
6. Kerfislægt afkastavandamál – request context er endurreiknað
Þetta er líklega einn besti „allur kerfið verður léttara“ áfanginn.
Dæmi /verk
Áður en stóra Verk-queryið er unnið getur sami request farið í gegnum:
1. RootLayout – session, virkur notandi, virkt fyrirtæki, UserCompany, UserSettings, CompanyModule;
2. requireCompanyModule("verk") – session, UserCompany og CompanyModule aftur;
3. getEffectiveUser() – session aftur og mögulega impersonated user aftur;
4. síðan sækir Verk-síðan UserSettings aftur.
Þetta er ekki einstakt fyrir Verk. prisma.session.findUnique finnst í um 31 app/lib skrá í snapshotinu.
Nýtt kerfislög
Búa til request-scoped samhengi sem reiknar einu sinni:
- authenticated session;
- session user;
- effective/impersonated user;
- active company;
- company access;
- interface language;
- module entitlements/settings.
Síðan nota RootLayout, require-helpers og síður sama context innan request.
Mikilvægt: þetta á að vera request-scoped memoization, ekki langlíft cache sem gæti geymt úreltar heimildir milli requesta.
7. Aðrir þungir staðir sem fundust
Þetta er static code audit, ekki mældur production-profiler. Engar ms-tölur eru fullyrtar án mælinga.
Innsýn
app/innsyn/page.tsx er um 3.690 línur og hefur a.m.k. 14 beinar Prisma-query tilvísanir.
Sérstaklega þungt:
- öll Receipt fyrirtækisins með booking entries;
- stór InsightEntity/Fact söfn;
- sér incomeFacts query upp í 1.000 færslur;
- og síðan allar bankafærslur allra virkra bankareikninga, yfir öll ár, til að reikna nýjasta ársyfirlit í hvert skipti sem Innsýn opnast.
Tillaga:
- Innsýn aðalsíða fær summary/gagnalag;
- bankabrú og ársgreining lazy eða cached per company/year/data-version;
- ekki lesa alla bankasögu bara til að opna Innsýn.
Banki → Ársgreining
app/banki/arsgreining/page.tsx les allar bankafærslur allra ára, finnur síðan ár í JavaScript og síar niður í valið ár.
Betra:
1. finna nýjustu dagsetningu / valið ár;
2. sækja aðeins date range þess árs;
3. sækja annað ár aðeins þegar notandi velur það.
Heim
Heim sækir m.a. heilt Receipt-safn virka fyrirtækisins með AI documents til að telja stöður. Í hlutlausri fjöl-fyrirtækjasýn eru receipt/task gögn margra fyrirtækja dregin inn og talin í JS.
Betra:
- count/summary queries;
- sér home summary query/service;
- ekki flytja heilu skjölin þegar aðeins fjöldi þarf.
ensureCompanyStatutoryTasks() keyrir líka þegar Home opnast; meta þarf hvort task-generation eigi að vera request-kostnaður forsíðunnar eða sérstakt idempotent scheduler/periodic lag.
Fylgiskjöl
Óunnin fylgiskjöl sækja öll óapproved Receipt og fulla company relation fyrir hverja færslu ásamt AI documents, án pagination.
Betra:
- company name kemur úr active context einu sinni;
- select aðeins þau document fields sem listinn sýnir;
- pagination/infinite list þegar magn vex.
8. Mælingar sem verða hluti af refactor
Við eigum ekki að meta hraða eftir tilfinningu eingöngu.
Bæta við development-only mælingu á lykilsíðum:
- request context ms;
- DB query-lota ms;
- server transformation ms;
- approximate serialized payload size;
- client mount/render þar sem við á.
Fyrstu mælipunktar:
1. Heim
2. Verk / Dagskipulag
3. Innsýn
4. Banki / Ársgreining
5. Fylgiskjöl
Við berum saman fyrir/eftir og höldum niðurstöðum í vinnudagbók.
9. Forgangsröðuð framkvæmd
Áfangi 0 – frysta GPS-prófið
Engin breyting á GPS-söfnun áður en akstursprófið til Reykjavíkur er búið. UI/arkitektúrvinna má halda áfram.
Áfangi 1 – Shell / navigation grunnur
- skilgreina aðalleiðarkerfi vinnusvæða;
- virkt fyrirtæki sem stöðugt samhengi;
- contextual sidebar fyrir vinnusvæði;
- entitlement/role-driven sýnileiki;
- GLÖGGT Admin aðskilið frá fyrirtækisstjórnun;
- engar route-breytingar nauðsynlegar í fyrstu útgáfu – hægt að umbreyta shell fyrst.
Áfangi 2 – request context / afkastagrunnur
- eitt request-scoped auth/company/language/module context;
- fjarlægja endurteknar session/access/module queries úr layout + require helpers;
- mæla áhrif.
Áfangi 3 – Verk klofið í raunveruleg vinnusvæði
- /verk = Dagskipulag / stjórnstöð dagsins;
- Verkabanki sem sér sýn/route;
- Kort lazy og dagsett;
- Tæki heldur sér í sér route;
- Verklyklar og Vinnutími contextual sidebar;
- placeholder tabs fjarlægðir;
- Work10Dashboard.tsx brotið í smærri einingar.
Áfangi 4 – Dagskipulag verður stjórntæki
- drag Verk úr Verkabanka → tími;
- drag/færa Verk á tímalínu;
- mönnunartillaga sem preview á tímalínu;
- breyta preview → staðfesta;
- „Endurskipuleggja frá núna“ sem tillaga, aldrei sjálfvirk breyting án staðfestingar;
- hægra spjald verður raunvirkt.
Áfangi 5 – þungu gagnasvæðin
- Innsýn bankagögn lazy/cached;
- Ársgreining date-scoped;
- Home summary queries;
- Fylgiskjöl select/pagination;
- fleiri svæði eftir mælingum.
10. Ekki gera
- Ekki bæta fleiri stórum eiginleikum í núverandi flata sidebar.
- Ekki bæta fleiri state/memo blokkum við 5.302 línu Work10Dashboard sem langtímalausn.
- Ekki hlaða gögn allra flipa til að sýna einn flipa.
- Ekki nota cache á heimildir yfir request-mörk án skýrrar invalidation-stefnu.
- Ekki breyta GPS-söfnun áður en morgunprófið er búið.
- Ekki refactora gagnalíkan bara til að laga UI ef núverandi sannleikslög duga.
11. Niðurstaða
Prófanir síðustu daga voru ekki frávik frá arkitektúrnum; þær gáfu okkur upplýsingar sem vantaði til að klára hann.
Verk er nú nógu raunverulegt til að sjá hvað þarf að breytast:
- stjórnandasýnin þarf að verða aðgerðamiðuð;
- navigation þarf að verða contextual;
- gagnasókn þarf að verða view-scoped;
- sameiginlegt request context þarf að draga úr tvíverknaði;
- þungar greiningar þurfa lazy/cached gagnalög.
Rétta næsta skrefið er því ekki að bæta einum takka við Dagskipulag. Það er að smíða nýja shell/navigation grunninn og afkastagrunninn, og færa síðan Verk inn í þann ramma með þeirri virkni sem raunprófanirnar hafa kennt okkur að þarf.

GLÖGGT – vinnuskýrsla eftir arkitektúr- og afkastaúttekt
Dagsetning: 22. september 2026
Tímabil: frá lokum arkitektúr-/afkastaúttektar kvöldsins og fram að stoppunkti um 22:00
Meginþráður: Ný GLÖGGT-skel, Verk Phase 2, client-side sýnaskipting og fyrsti raunverulegi drag/drop-áfangi Dagskipulags.
1. Upphafspunktur þessarar lotu
Fyrri skýrslan hafði þegar staðfest stóru arkitektúrniðurstöðuna:
- GLÖGGT á að nota tveggja laga leiðarkerfi.
- Aðalleiðarkerfi flytur notanda milli vinnusvæða.
- Hliðarstikan sýnir hvað notandinn getur gert innan þess vinnusvæðis sem hann er í.
- Fyrirtækið er vinnuumhverfið, ekki bara ein síða í flatri hliðarstiku.
- Verk þurfti heildarendurskipulagningu.
- Afköst þurfa að vera hluti af arkitektúrnum sjálfum, ekki seinna hreinsunarverkefni.
- GPS-söfnunin var fryst fram yfir raunpróf næsta dag.
Fyrir þessa lotu voru einnig tilbúnir tveir pakkar:
1. nýtt vinnusvæðis-/sidebar-shell Phase 1;
2. request-context afkastagrunnur.
Request-context pakkinn var ekki settur inn né prófaður í þessari lotu.
2. GLÖGGT shell – Phase 2
Eftir fyrsta skjáskot af nýju shelli kom skýrt í ljós að nýja skelin var rétt stefna en gamla Verk-navigationið sat enn inni í henni.
Vandamál sem sáust
- Tvítekið Verk-navigation:
  - ný vinstri Verk-hliðarstika;
  - gömul efri fliparöð inni á /verk;
  - auk þess sérhnappar fyrir Verklykla og Vinnutíma.
- Ysta vinnusvæðastikan var of mjó og textar klipptust.
- Lárétt scrollbar birtist á ysta rail.
- Verkalisti og Raðverk voru tvö aðskilin svæði þó þau ættu að vera eitt sameiginlegt vinnusvæði.
- Verklyklar og Vinnutími tóku of mikið pláss sem aðalnavigation þó þau séu fremur stoð-/stillingavirkni.
Phase 2 breytingar
Byggður var pakki:
gloggt-verk-shell-phase2-20260922.zip
Meginbreytingar:
- ysta workspace-rail gert icon-only;
- láréttur scrollbar fjarlægður;
- Verkalisti + Raðverk sameinað undir Verkabanki;
- Kort og Tæki og búnaður skilgreind sem skýr Verk-vinnusvæði;
- Verklyklar og Vinnutími færð undir Stillingar Verks;
- gömul tvítekin Verk-fliparöð fjarlægð;
- tvítekin neðri spjöld hreinsuð út.
3. Sýnaskipting án refresh
Eftir Phase 2 þurfti að endurhlaða síðuna þegar skipt var á milli:
- Dagskipulags
- Verkabanka
- Korts
Þetta var ekki samþykkt hegðun.
Orsök
Hash-navigationið var að fara í gegnum Next navigation í stað þess að sameiginleg client-state sýn skipti strax um efni.
Lagfæring
Byggður var:
gloggt-verk-shell-view-switch-fix-20260922.zip
Ný hegðun:
- Dagskipulag / Verkabanki / Kort skipta strax client-side;
- engin full refresh;
- engin ný server-sókn bara vegna sýnaskipta;
- hash í URL uppfærist áfram fyrir bakktakka/bookmark.
Staðfesting
Notandi staðfesti:
„virkar vel núna“

Þessi hegðun var síðan tekin í checkpoint.
4. Git / production checkpoint fyrir nýju skelina
Nákvæmlega 8 skrár voru staged.
Commit:
5709361 – Restructure GLÖGGT workspace navigation and Verk shell
Vercel:
- Ready
- Production
Production smoke-test:
- Verk opnast;
- Dagskipulag / Verkabanki / Kort skipta sýn án refresh;
- nýja tveggja laga skelin virkar í production.
Þetta er nú öruggur production-checkpoint.
5. Dagskipulag – fyrsti raunverulegi stjórnunaráfanginn
Eftir shell-checkpoint var farið í fyrsta skrefið að breyta Dagskipulagi úr skoðunarsýn yfir í raunverulegt stjórnborð.
Markmið Phase 1:
- Verkið sjálft verður draggable;
- ótímasett Verk má draga inn á tímalínu;
- tímasett Verk má færa á nýjan tíma;
- Verk má draga á starfsmannaröð til að tímasetja og bæta starfsmanni við úthlutun;
- tími snappar á 5 mínútna bil;
- drop á starfsmann má ekki taka annan starfsmann sjálfkrafa af Verkinu.
Byggður var:
gloggt-dagskipulag-drag-time-phase1-20260922.zip
GPS var ósnert.
6. Drag/drop – rannsókn og villur
Fyrsta tilraun virkaði ekki.
Einkenni
- hægt var að byrja að draga prufa gps;
- boxið virtist hreyfast meðan músarhnappi var haldið niðri;
- þegar sleppt var fór það strax til baka.
Síðar kom í ljós að það sem virtist vera „fært box“ var að hluta til drag-preview vafrans.
Fyrsta dragover-rannsókn
Chrome skilar ekki alltaf dataTransfer gögnunum í dragover.
Því var byggð lagfæring:
gloggt-dagskipulag-dragover-fix-20260922.zip
React state (dragWorkId) var notað sem fallback á meðan drag stóð yfir.
7. Vistun á tímasetningu – sér server action
DB-próf var gert á Verki #6310:
id: 6310
title: prufa gps
plannedDate: 2026-09-22
plannedStartMinutes: 960
estimatedMinutes: 60
requiredPeople: 1
status: IN_PROGRESS
960 = 16:00.
Þetta staðfesti að fyrri tilraun hafði ekki vistað nýjan tíma í gagnagrunninn.
Ákvörðun:
Ekki nota stóru almennu updateWorkOrderPlanning() aðgerðina bara til að færa Verk á tímalínu.
Í staðinn var útbúin sérhæfð schedule-aðgerð sem á aðeins að:
- uppfæra plannedDate;
- uppfæra plannedStartMinutes;
- hreinsa plannedEndMinutes þar sem við á;
- skrifa audit, t.d. SCHEDULE_MOVED.
Byggður var:
gloggt-dagskipulag-schedule-persist-fix-20260922.zip
8. Nákvæma drag/drop-villan fannst
Eftir frekari prófun kom fram rauður bannað-hringur með þverstriki þegar Verki var dregið yfir tímalínuna.
Þetta sýndi að drop-svæðið var ekki að samþykkja dragið.
Nákvæm orsök
Í dragover gat Chrome skilað tómum streng:
""
Kóðinn gerði:
Number("")
sem verður:
0
Þar með var tómt dataTransfer túlkað sem tölugildi og fallback á dragWorkId var ekki notað.
Afleiðing:
- preventDefault() fór ekki rétta leið;
- drop-svæðið samþykkti ekki Verkið;
- rauði bannað-hringurinn birtist.
Lagfæring
Byggður var:
gloggt-dagskipulag-drag-id-fix-20260922.zip
Ný regla:
- tómt dataTransfer er hunsað;
- aðeins jákvætt Work ID telst gilt;
- annars er React dragWorkId notað.
9. Fyrsta staðfesta drag/drop virkni
Eftir drag-ID lagfæringuna virkaði dropið.
Notandi staðfesti:
„núna virkaði það“

Síðasta skjáskot lotunnar sýndi:
- prufa gps á um 22:35–23:35;
- græn staðfesting:
  - „Úthlutun vistuð. Tímasetning vistuð · 22:35“
- hægra spjald:
  - áætlaður dagur: 22.09.2026;
  - áætlað upphaf: 22:35–23:35;
  - mönnun: 1/1;
  - Sigríður tengd Verkinu.
Að Verkið sjáist bæði í:
- efri röð Áætluð Verk;
- og starfsmannaröð Sigríðar
er eðlilegt þegar báðar sýnir eru að sýna sama Verk út frá sitthvoru samhengi.
Það sem er EKKI fullstaðfest enn
Eftir síðasta skjáskot var beðið um:
1. refresh á síðunni;
2. staðfestingu að prufa gps kæmi aftur á 22:35;
3. mögulega DB-lesningu á plannedStartMinutes.
Þessi lokastaðfesting kom ekki áður en vinnulotu lauk.
Því skal ekki merkja persistence-keðjuna sem fullstaðfesta fyrr en þetta hefur verið prófað næst.
Ef 22:35 er vistað ætti:
plannedStartMinutes = 1355
10. GPS staða í lok kvölds
GPS-söfnun var vísvitandi ekki breytt meðan Dagskipulag og shell voru þróuð.
Staðfest fyrr um kvöldið:
- wake lock heldur skjánum vakandi;
- þegar GPS fór í græna virka stöðu lagaðist Mobile skjástærðin;
- pan á GPS-korti virkar;
- hámarkszoom niður á hús-/götustig virkar;
- fyrirtækjakort og Verk-kort eru í production;
- GPS-línur eru orðnar þynnri;
- hrá GPS-gögn eru áfram varðveitt óbreytt.
Á morgun er fyrirhugað raunpróf með GPS í ferð til Reykjavíkur.
Mikilvæg regla fyrir prófið:
Ekki breyta GPS-söfnuninni fyrir ferðina svo prófið verði hreinn samanburðarpunktur.

11. Afkastavinna – hvað var gert og hvað bíður
Í arkitektúr-/afkastaúttektinni fannst kerfislægt tvíverknaðarmynstur:
- RootLayout les session/fyrirtæki/aðgang/tungumál/einingar;
- requireCompanyModule() getur lesið session + aðgang + einingar aftur;
- getEffectiveUser() getur lesið session aftur;
- síðan sjálf byrjar síðan sína eigin gagnasókn.
Einnig fannst prisma.session.findUnique dreift víða um app/lib.
Byggður var pakkinn:
gloggt-request-context-afkostagrunnur-20260922.zip
Markmið:
- request-scoped sameiginlegt context;
- session/effective user/module upplýsingar lesnar einu sinni og endurnýttar innan sama request;
- ekkert cross-request auth-cache.
Staða
Þessi pakki er:
- byggður;
- en ekki settur inn;
- ekki tsc-prófaður í heila projectinu hjá notanda;
- ekki commit-aður;
- ekki production-prófaður.
Hann bíður þar til Dagskipulag hefur fengið hreinan checkpoint.
12. Git-regla sem stendur áfram
Repo-ið inniheldur áfram eldri eyðingar, copy-skrár, api/, generated/ og annað sem á ekki sjálfkrafa með í commit.
Regla stendur:
Aldrei git add . í þessu repo.

Alltaf:
- git status --short;
- stage-a nákvæmar skrár;
- git diff --cached --name-only;
- git diff --cached --stat;
- npx tsc --noEmit;
- síðan commit.
Nákvæmur stoppunktur fyrir næstu vinnulotu
Fyrst – staðfesta síðasta Dagskipulag-próf
1. Opna:
   /verk#dagskipulag
2. Athuga hvort prufa gps sé enn á 22:35–23:35 eftir refresh.
3. Ef það er þar:
   - persistence er sjónrænt staðfest.
4. Lesa síðan DB ef við viljum fulla staðfestingu:
   - plannedStartMinutes ætti að vera 1355.
Ef það stenst
Taka hreinan Git-checkpoint fyrir Dagskipulag Phase 1:
- git status --short
- finna aðeins skrár frá:
  - drag/time Phase 1;
  - dragover fix;
  - schedule persist fix;
  - drag ID fix;
- npx tsc --noEmit
- commit/push
- production smoke-test.
Næsti virkniáfangi Dagskipulags
Eftir checkpoint:
færa Verk milli starfsmanna / breyta úthlutun með drag/drop
Reglur:
- rekjanlegt;
- ekki taka annan starfsmann sjálfkrafa af nema það sé skýr aðgerð;
- ef nýr starfsmaður er settur á Verkið má bæta honum við;
- „skipta út starfsmanni“ verður sér aðgerð;
- allar sýnir lesa sama authoritative plan state.
GPS á morgun
Ferð til Reykjavíkur verður raunpróf á:
- wake lock;
- punktatíðni;
- accuracy;
- bilum milli GPS-punkta;
- hvort PWA heldur watchPosition lifandi á löngum akstri.
Eftir ferð:
- lesa alla punkta;
- bera saman tímabil, accuracy, speed, heading og bil milli punkta;
- bera saman við ferð Sigríðar.
Helstu öruggu checkpoint í Git í kvöld
- 5410081 — Add GPS manager maps for work tracking
- 3c60914 — Add GPS tracks API route
- 05db99c — Improve GPS maps and keep mobile screen awake
- 5709361 — Restructure GLÖGGT workspace navigation and Verk shell
Síðustu Dagskipulag drag/drop breytingarnar eru ekki enn staðfestar sem Git-checkpoint í þessari skýrslu.
Lokaniðurstaða kvöldsins
Stærsti breytingapunkturinn eftir síðustu skýrslu er að GLÖGGT er farið úr því að hafa aðeins nýtt navigation-shell yfir í að fyrsta daglega rekstraraðgerðin í nýja Verk-stjórnborðinu er farin að virka:
Verk er nú hægt að grípa og færa á tíma í Dagskipulagi.

Við fundum og löguðum raunverulega browser-level drag/drop villu í stað þess að fela hana með UI-brellum.
Næsti morgunpunktur er mjög skýr:
Staðfesta 22:35 eftir refresh → taka Git-checkpoint → síðan færa Verk milli starfsmanna.

GPS helst fryst fram yfir Reykjavíkurprófið.
## 29.11.2026 – Samræming Git og Production

- Production staðfest Ready / Current í Vercel.
- Deployment: GzrvRCAFs.
- Production commit: 24197b9.
- Git bundle með 92 tilvísunum varðveitt.
- 3454 skrár afritaðar og sannreyndar með SHA256.
- 27 breyttar og 361 óskráð skrá varðveitt í stash.
- Aðalmappa C:\GLÖGGT færð yfir á main.
- Staðbundið main og GitHub main samræmd 24197b9.
- Production óbreytt eftir GitHub push.
- Afhendingarskýrsla 28.11.2026 endurheimt og SHA256 staðfest.

### Varðveisla

Afrit:
%LOCALAPPDATA%\GLOGGT\git-backups\20261129-115516

Stash:
GLÖGGT - Vardveisla fyrir samraemingu 2026-11-29

### Ólokið

- Endurheimta eldri viðbætur við vinnudagbók án tvítekningar.
- Varðveita og samþætta óafhenta virkni markvisst.
- Hin 18 vinnueintökin eru ósnert.
- Vercel notar enn eldri sjálfvirka Production-grein.
- Klára afstemmingu og fjölskylduuppgjör.

### Vinnustefna

Ein aðalmappa og main sem meginþróunarlína.
Gögn fyrst, AI síðan.
Engin sjálfvirk bókun.
Engar nýjar sjálfstæðar prufusíður.
Endurnýta varðveitta vinnu áður en ný virkni er smíðuð.

Sjá einnig:
docs/afhending/GLOGGT-AFHENDING-2026-11-28.md

## 29.11.2026 – Grundvallarregla eiganda og almennar eigin millifærslur

**Bókarinn ber ábyrgð á bókhaldslegum ákvörðunum. GLÖGGT er verkfæri bókarans, ekki dagmamma hans.**

Þessi regla gildir um allt kerfið.

- Viðvaranir eiga að upplýsa bókarann, ekki taka ákvarðanir af honum.
- Bókari með viðeigandi heimildir skal geta staðfest, hafnað, leiðrétt og afturkallað færslur.
- GLÖGGT skal varðveita rekjanleika ákvarðana og frumgagna.
- Tæknilegar varnir gegn gagnatapi, óheimilum aðgangi og tvítalningu skulu áfram gilda.
- Venjuleg bókhaldsvinna skal ekki krefjast sérstakra Vercel-stillinga eða aðkomu forritara.
- Engin sjálfvirk bókun án staðfestingar.

Reglan er jafnframt skráð í README.md, hönnun fjármálaafstemmingar og
fyrirtækjastefnu afstemmingar. Hún kemur í stað eldri hugmynda um sjálfvirka
staðfestingu og tímabundnar virkjunarhindranir fyrir einstök fyrirtæki eða pör.

Almenn eigin millifærsla notar núverandi bankafstemmingu: bókari velur og
yfirfer báðar hreyfingar og staðfestir tengingu. Afturköllun varðveitir fyrri
ákvörðun sem VOID með ástæðu og aðgerðasögu. Leiðrétting felst í að afturkalla
ranga pörun og staðfesta rétt par sérstaklega. Frumgögn og eldri ákvarðanir
varðveitast; engin sjálfvirk bókun er hluti af þessari pörun.

Heimildir, fyrirtækjaaðgreining, örugg gagnagrunnstenging, læsingar og varnir
gegn tvípörun gilda áfram. Venjuleg notkun krefst ekki fyrirtækjasértækrar
virkjunar í Vercel. Þróunar- og prófunarvinna veitir ekki heimild til að skrifa
í Production eða virkja nýja Production-útgáfu án samþykkis eiganda.

Unnið er í C:\GLÖGGT og núverandi kerfi. Engin ný prufusíða eða hliðarverkefni.
Varðveitt stash og eldri vinnueintök haldast ósnert.

### Framkvæmd og sannprófun

- Fyrirtækis- og færslusértæk Production-virkjunarflögg eru fjarlægð úr
  eigin millifærslum. Fyrirliggjandi TLS- og umhverfisaðgreining gildir áfram;
  staðbundin þróun fær ekki skrifaðgang að Production.
- Bókari getur staðfest, hafnað tillögu, afturkallað með ástæðu og valið nýtt
  par til sérstakrar staðfestingar. Höfnun er skráð í AuditEvent og sýnd við
  síðari yfirferð. Engin þessara aðgerða stofnar bókhaldsfærslu sjálfkrafa.
- Handvirk leit eftir bankafærslunúmeri er óháð þriggja daga tillöguglugga.
  Dagsetningarmunur er viðvörun; gildar dagsetningar og nákvæmlega gagnstæðar
  fjárhæðir eru áfram skilyrði þessa tveggja færslna flæðis.
- Reikningur án bókhaldslykils getur farið í eigin millifærslu í núverandi
  afstemmingarviðmóti. Afstemming við bókanir krefst áfram bókhaldslykils.
- Gagnagrunnurinn einn tekur og losar BankAllocationClaim. Þjónustan staðfestir
  rétt fyrirtæki, eiganda og ACTIVE/RELEASED-stöðu í sömu SERIALIZABLE-færslu.
  Röng eignun eða trigger sem losar ekki tilkall veldur fullri afturköllun
  aðgerðarinnar. Fyrri pörun og claim-saga varðveitast við endurpörun.
- 124 markpróf stóðust: policy, nákvæmar fjárhæðir, eignarhald, heimildir,
  raunverulegar server actions og viðmótshandföng með einangruðum staðgenglum,
  staðfesting → afturköllun → ný mótfærsla, árekstrar og afturköllun hlutaskrifa.
  Að auki stóðust 26 próf á bókhaldsheimildum, fyrirtækjastefnu og flokkun.
- TypeScript (`tsc --noEmit --incremental false`) stóðst. Eldri myndaðar
  Next-gerðaskrár vísuðu í horfnar síður; þær voru varðveittar í .scratch og
  leiðagerðir endurgerðar með uppsettum `next typegen`.
- Heildarbygging (`prisma generate` og `next build`) stóðst, þar á meðal
  TypeScript og síðugerð. Undirferlið notaði eingöngu gerviþjónustugildi og
  óvirka staðbundna gagnagrunnsslóð. Engum .env-skrám var breytt. Fyrri tilraun
  stöðvaðist við Google-letursókn vegna netlokunar sandkassans; endurkeyrsla
  með veittum netaðgangi stóðst.
- Markviss ESLint á breyttu millifærsluviðmóti, actions, policy, þjónustu og
  viðkomandi mjs-prófum stóðst. VisualReconciliationWorkspace hefur áfram eldri
  lint-frávik: setState í effect, innri a-hlekk, ónotaða breytu og effect-háð.
  Þessi frávik eru fyrirliggjandi og ekki kynnt með millifærslubreytingunni.
- Prófin opnuðu engan gagnagrunn. Þau herma núverandi V3-triggerasamning en
  eru ekki nýtt PostgreSQL-samkeppnispróf eða raunpróf í Production. Engin
  migration, gagnagrunnsvörn eða Production-gögn voru breytt. Vistun hafnar
  áfram ef nauðsynlegur gagnagrunnssamningur stenst ekki við raunverulega notkun.

Git-grunnur afhendingarinnar er `088b3ab` á main. Kóði, próf og þessi skráning
eru ein afmörkuð afhending: `feat(bank): complete general own-transfer review and correction`.
Engin ný Production-útgáfa er virkjuð með þessari vinnu.


## 29.11.2026 – Production-afhending og lokastaða

- Commit d0305f8 afhent á GitHub og virkjað á gloggt.is.
- Eigin millifærslur orðnar almenn grunnvirkni GLÖGGT.
- 150 próf stóðust samkvæmt skýrslu Codex.
- TypeScript, Preview og Production byggingar stóðust.
- Innskráning í Preview og Production staðfest.
- Raunveruleg pörun #330 og #1801, 20.000 kr., staðfest í viðmóti.
- Óloknum færslum fækkaði úr 412 í 411 eftir endurhleðslu.
- Staða mótfærslu og afturköllun í Production ekki sérstaklega sannreynd.
- Gagnagrunnssamningur staðfestur.
- Bókarinn ræður og ber ábyrgð. GLÖGGT aðstoðar.
- Main og origin/main samræmd fyrir þessa dagbókarfærslu.
- Eldri stash varðveitt.
- 19 worktrees: ein aðalmappa, 9 hreinar samþættar,
  4 hreinar ósamþættar og 5 með breytingum.
- Samtals 210 breytingafærslur í aukavinnumöppum.
- Engum vinnumöppum eytt.

### Næstu verkefni

- Varðveita og hreinsa eldri Git-vinnumöppur.
- Vinna niður óloknar bankafærslur.
- Ljúka bílalánum og fjölskylduuppgjöri.
- Halda áfram í C:\GLÖGGT án nýrra prufusíðna.

## 29.11.2026 – Lokastaða Git-tiltektar

- Upphaflega voru 19 Git-vinnumöppur.
- 13 aukavinnumöppur fjarlægðar án þvingunar.
- 5 vinnumöppur með óinnleiddum breytingum færðar í varðveislusafn.
- Allar 13 eftirstandandi aukavinnumöppur afritaðar og SHA256-sannreyndar áður en þær voru fjarlægðar eða færðar.
- 13 staðbundnar varðveislugreinar undir archive/20261129/.
- Git-bundle með 102 tilvísunum og heildstæðri sögu.
- Sjálfstæð endurheimt Git-bundle staðfest.
- Git fsck staðfest: 5430 Git-hlutir.
- Staged og unstaged patch-skrár varðveittar.
- Eldri stash varðveitt.
- Engin sameining eldri þróunargreina framkvæmd.
- Engar breytingar á Production eða gagnagrunni.

### Varðveislusafn

%LOCALAPPDATA%\GLOGGT\worktree-archive\20261129-212837

Inniheldur sannreynd skráaafrit, Git-bundle,
endurheimt Git-safn og original-worktrees.

Varðveislusafnið getur innihaldið viðkvæmar stillingar.
Ekki senda það á GitHub.

### Vinnureglur framvegis

- C:\GLÖGGT er eina virka þróunarmappan.
- Main er grunnur áframhaldandi þróunar.
- Eldri þróunarvinna sótt eftir þörfum úr varðveislusafni.
- Ekki sameina gamlar greinar í heilu lagi.
- Fimm varðveittar vinnumöppur eru enn skráðar í Git.
- Ekki endurtaka tiltekt eða endurheimtarprófanir að óþörfu.
- Næst: afstemming, bílalán og fjölskylduuppgjör.
- Bókarinn ræður og ber ábyrgð. GLÖGGT aðstoðar.

## 30.11.2026 — A01 Heimilisútgjöld

### Tilgangur
- Ljúka venjulegum heimilisútgjöldum án fylgiskjals.
- Nota fyrirliggjandi útgjaldalykla.
- Engin sjálfvirk bókun eða VSK-meðferð.
- Aðeins einstaklingar með PERSONAL_ONLY.
- Bókarinn staðfestir og ber ábyrgð.

### Staðfest
- 36/36 sjálfvirk próf stóðust fyrir lokafrágang.
- TypeScript og heildarbygging stóðust.
- Raunverulegt GLÖGGT á localhost:3000.
- Gervifyrirtæki 1000000001.
- Bankafærsla 1821, -3.949 kr.
- Útgjaldalykill 229 / 4900.
- Staðfesting og varanleg vistun eftir F5.
- Óloknum færslum fækkaði úr 2 í 1.
- Afturköllun færði fjöldann aftur í 2.
- AuditEvent 1665: CONFIRM_HOUSEHOLD_EXPENSE.
- AuditEvent 1666: CLEAR_HOUSEHOLD_EXPENSE.
- Upprunaleg bankafjárhæð óbreytt.
- Eftir afturköllun: engin eftirstandandi flokkun,
  greiðslutenging, afstemmingartenging eða allocation claim.
- Tímabundnar villugreiningar fjarlægðar.
- Sameiginleg talnasetning tekin í notkun.
- Lokapróf TypeScript og git diff --check staðist.

### Prófunarumhverfi
- PostgreSQL 17 á 127.0.0.1:55434.
- Grunnur: gloggt_local_own_transfer_20261123.
- Afmarkaður runtime-notandi.
- A01 heimildaskrá varðveitt undir scripts/local-testing.
- Engar nýjar prufusíður eða worktrees.
- Engar breytingar á Production.

### Ólokið
- Raunprófun leiðréttingar greiðslumáta.
- Raunprófun fylgiskjalatengingar.
- Sjónræn staðfesting talnasetningar eftir lagfæringu.
- Production-heimildir og samhliða afstemmingarvarnir.
- A01 Production-útgáfuvörn skal áfram vera virk.

### Næstu verkefni
- A02: Fjölskyldupakki og innbyrðis uppgjör.
- A03: Bifreiðakostnaður og bílalán.
- Endurnýta prófunarumhverfið.
- Engin endurtekning á þegar staðfestum prófum
  nema breytingar krefjist þess.


## 01.12.2026 - A02 - Fjölskyldulán og eftirstöðvar

### Markmið
Varanleg og rekjanleg lánasaga milli foreldris og barns.
Aðgreina skuld við foreldri frá skuld við banka,
gjöfum, innkaupum og almennum rekstrarkostnaði.

### Staðfest í raunverulegu GLÖGGT-viðmóti
- Aðalverkefni: C:\GLÖGGT.
- Afmarkaður staðbundinn prófunargrunnur, port 55434.
- Gervifyrirtæki 1000000001.
- Gerviforeldri 330 og gervibarn 331.
- Prófunarlán #2 stofnað í viðmóti.
- Upphafsskuld 30.11.2026: 100.000 kr.
- Afborgun 01.12.2026: 25.000 kr.
- Eftirstöðvar: 75.000 kr.
- Skuldastaða staðfest eftir endurhleðslu.
- Báðar lánsfærslur án bankatengingar.
- Tvær óafstemmdar bankafærslur áfram í vinnulista.

### Staðfest beint í gagnagrunni
- FamilyLoanLedgerAccount #2.
- FamilyLoanLedgerMovement #1: OPENING_BALANCE 100000.
- FamilyLoanLedgerMovement #2: REPAYMENT 25000.
- AuditEvent #1668: FAMILY_LOAN_CREATED.
- AuditEvent #1669 og #1670: FAMILY_LOAN_MOVEMENT_CREATED.
- V3 bank claim guard: true.
- Engin bankatenging í þessum tveimur lánsfærslum.

### Lagfæringar
- Staðbundin A02-vistunarvörn aðlöguð að porti 55434.
- V03-virkjunarflaggið áfram skilyrði gamla V03-grunnsins.
- A02 notar afmarkað eigin-millifærslu-prófunarflag.
- PostgreSQL advisory lock varðveitt.
- Prisma P2010 / void skilagildi leiðrétt með text cast.
- Árekstrarvörn gagnvart A01 heimilisútgjöldum í forritskóða.
- Íslensk heiltöluframsetning óháð Intl locale.
- Dagsetningar færslusögu færðar í dd.mm.yyyy.
- Hydration-villa vegna talnasniðs sést ekki á lokamynd.
- Tímabundinn greiningarkóði fjarlægður.
- TypeScript og git diff --check standast.

### Öryggi og takmarkanir
- Bankatengdar lánsfærslur bannaðar í A02-prófunargrunni.
- FamilyTransferSplit ekki virk í þessum grunni.
- Staðbundin SQL-uppsetning er ekki Production migration.
- Eldri SQL-drög varðveitt sem DO-NOT-RUN skjöl.
- Dagsetningarreitur vafra þarfnast samræmingar.
- Dagsetningasnið færslusögu ekki sjónrænt lokastaðfest.
- Sameiginlegur BigInt-talnasniðsgrunnur er framtíðarfrágangur.
- Samhliða bankaráðstöfun og fjölskylduskipting ólokið.
- Engar Production-breytingar eða Production SQL.

### Staðfest SQL-uppsetning
scripts/local-testing/GLOGGT-A02-LOCAL-JOURNAL-INSTALL-20261130.sql

SHA256:
A4245F4F384C5E1EB96CD4843F987D3AE1CDC07CC3BDE60AEDED99DAA9F34023

### Næsta verkefni
Samþætta fjölskyldulán, bankafærslur, endurgreiðslur,
gjafir, eftirgjafir og ökutækjakostnað án tvítalningar.
Varðveita ábyrgð og ákvörðunarvald bókarans.
Ekki endurtaka þegar staðfest A02-grunnpróf.

## 01.12.2026 - A03 - Bankatengd fjölskyldulán

### Staðfest virkni

- A02 grunnútgáfa: commit 3cf621a, Vercel Preview Ready.
- Sameiginleg uppgjörsregla endurnýtt.
- Fjögur sjálfvirk próf á bankatengdri lánasögu standast.
- SQL-prófun með staðfestingu, tvítalningarvörn,
  afturköllun og endurúthlutun stóðst.
- Varanleg SQL-uppsetning aðeins í staðbundnum prófunargrunni.
- Gervifyrirtæki 1000000001.
- Gervibankafærsla 1823, innborgun 20.000 kr.
- Lán 2: upphafsstaða 75.000 kr.
- Raunprófun í GLÖGGT: 75.000 -> 55.000 -> 75.000 kr.
- Óafstemmdar bankafærslur: 3 -> 2 -> 3.
- Lánsfærsla 7 og afturköllun 8 staðfest í gagnagrunni.
- Ráðstöfunarsaga 43 TAKE og 44 RELEASE.
- AuditEvent 1674 og 1675 staðfest.
- BankAllocationClaim: FAMILY / FAMILY_LEDGER / RELEASED.
- BankTransaction 1823: UNRECONCILED.
- gloggt_bank_claim_guard_ready_v1(): true.

### Hönnunarákvarðanir eiganda

- Bókarinn ber ábyrgð á ráðstöfun og ákvörðunum.
- GLÖGGT er verkfæri bókarans, ekki innheimtuaðili.
- Fjárhæð og dagsetning valinnar bankafærslu skulu
  vera sjálfgefin gildi í skráningarformi.
- Bókarinn getur handbreytt sjálfgefnum gildum.
- Engin sjálfvirk vistun án staðfestingar.
- Fjölskyldulán geta verið án fastra gjalddaga.
- Börnin greiða þegar þau geta.
- Ekki sjálfvirkir dráttarvextir eða vanskilamerking
  þegar ekki hefur verið samið um slíkt.
- Skuldastaða og innheimta eru aðskilin hugtök.
- Greiðsluáætlanir skulu vera valkvæðar.
- Halda fjölskylduskuld og skuld við lánastofnun aðskildum.

### Takmarkanir og næstu skref

- A03 styður heila bankainnborgun vegna afborgunar.
- Skipting greiðslu í fleiri ráðstöfunarliði er ólokið.
- Gjafir, eftirgjafir og endurgreidd innkaup þurfa
  samþættingu án tvítalningar.
- Sjálfgefin fjárhæð og dagsetning útfærð í kóða;
  TypeScript stóðst, sjónræn staðfesting ólokið.
- Endurstaðfesting stóðst SQL-prófun en ekki
  sérstaklega prófuð aftur í viðmóti.
- Samtímaaðgerðir ekki fullprófaðar.
- Sveigjanlegir gjalddagar eru hönnunarregla;
  sérstakar lánastillingar ekki enn útfærðar.
- Engin Production-breyting.
- Næst: samþætt ráðstöfun fleiri greiðsluliða,
  ökutækjakostnaður og undirbúningur útgáfu.
- Ekki endurtaka staðfestar A01/A02/A03 prófanir
  nema viðkomandi virkni breytist.

## 02.12.2026 - G01.1 - Skilabod og tolvupostur

### Forgangur eiganda

- A04 sett tímabundið í bið vegna VSK-skila.
- VSK september-október: skilafrestur 07.12.2026.
- Fylgiskjöl skulu innkölluð áður en bókun hefst.
- Bókarinn vill bóka í tímaröð.
- Móttaka PDF í tölvupósti og pappírsgagna með sendli.
- Innköllun þarf viðskiptavinasértækan gagnalista.
- Bílalán og kílómetragjald sérstaklega mikilvæg.
- Persónuleg íbúðargögn aðskilin frá rekstrarbókhaldi.

### Staðfest í Production

- Innskráning og fyrirtækjaval virka.
- Innköllun til Stulla vistuð í sendum skilaboðum
  02.12.2026 kl. 07:40.
- RESEND_API_KEY og CRON_SECRET eru til staðar.
- Sjálfvirkar gagnaskilaáminningar ekki fullútfærðar.
- VSK-verkefni 6 og 9 vísa á sama tímabil.
- Endurtekningarafritun getur varðveitt rangt heiti
  og núllstillt dagsetningar gagnaskila.

### G01.1 - Framkvæmd

- Lestrarstaða birt hjá sendanda.
- Dagsetningar og tími samræmd.
- Resend sendingarfall útfært.
- Sendingarstaða varðveitt í CompanyMessage.
- Prisma schema valid og Prisma Client endurnýjaður.
- TypeScript og git diff check standast.
- SQL-uppfærsla framkvæmd í staðbundnum grunni.
- Afmarkaðar RLS-heimildir fyrir gerviskilaboð.
- Raunprófun 02.12.2026 kl. 08:42:
  Innri skilaboð vistuð og birt í pósthólfi.
- Kl. 08:44: merkt lesið og staða birt hjá sendanda.
- Tölvupóstur NOT_REQUESTED eins og ætlast var til.

### Takmarkanir og framhald

- Raunveruleg tölvupóstsending enn óprófuð.
- Virkjunarrofi GLOGGT_MESSAGE_EMAIL_ENABLED óvirkur.
- ACCEPTED merkir móttöku hjá Resend, ekki afhendingu.
- PENDING skilaboð hafa ekki sjálfvirka endursendingu.
- Sendingarreitir varðveita síðustu stöðu,
  ekki fulla sögu margra sendingartilrauna.
- Nýr stöðutexti fyrst á íslensku.
- Preview og Production þurfa SQL-uppfærslu
  áður en nýr Prisma-kóði er tekinn í notkun.
- Sjálfvirkar áminningar, gagnalisti og leiðrétting
  tvítekinna VSK-verkefna eftir.
- Engin Production-kerfisbreyting í þessari lotu.
- Ekki endurtaka staðfestar innri skilaboðaprófanir.

### Viðmótsbætur til varðveislu

- Smellanlegir upplýsingarammmar á stjórnborði.
- Smellanlegar fylgiskjalalínur.
- Fjöldi skjala eftir vinnsluflokki.
- Sía eftir VSK-tímabili.
- Sjálfgefið val elsta óuppgerða VSK-tímabils.
- Betri textabirting í skilaboðum.

### 02.12.2026 - G01.1 Production-afhending

- Commit deb198b afhent á GitHub.
- Preview SQL-uppfærsla staðfest, allir sex reitir.
- Vercel Preview Ready, 1m 14s.
- Innskráning og pósthólf staðfest í Preview.
- Production SQL-uppfærsla staðfest, allir sex reitir.
- Production-bygging Ready, 2m 14s.
- Promote og virkni á gloggt.is staðfest kl. 09:22.
- Innköllun Stulla frá kl. 07:40 varðveitt.
- Lestrarstaða og tölvupóststaða birtast rétt.
- A01-A03 vistunarvarnir staðfestar í kóða.
- Prisma migration-saga bíður samræmingar.

### G01.2 - Prófunarhamur tölvupósts

- GLOGGT_MESSAGE_EMAIL_ENABLED: aðalrofi.
- GLOGGT_MESSAGE_EMAIL_MODE: TEST eða LIVE.
- GLOGGT_MESSAGE_EMAIL_TEST_RECIPIENT:
  samþykkt prófunarnetfang.
- Óskilgreindur hamur lokar fyrir sendingar.
- Tilkynningastillingar viðtakanda gilda áfram.
- TypeScript og git diff check standast.
- Raunveruleg tölvupóstsending enn óprófuð.
- Engin ný gagnagrunnsuppfærsla nauðsynleg.
- Sjálfvirkar áminningar og gagnalisti ólokin.

## 15.12.2026 — LES-04 einföldun og LES-05 / BÓKHALD-01
- Mæld vinna fyrir rof 08:28:09–08:31:33 (3 mín 24 sek). Grunnregla í AGENTS.md og fyrstu próf á sameiginlegri yfirferð. Lesnar tillögur fara beint í reiti. Bókari leiðréttir eftir þörfum og „Merkja yfirfarið“ staðfestir í einu lagi. Engin sérstök kennsla eða sjálfvirk bókun.
- Framhald frá 21:27:17. Staða main 12182f7 með ócommituðum LES-breytingum. Staðbundið afrit með SHA-256 undir hunsuðu .scratch/les05 fyrir valinn kóða og próf. Aðgreina undirbúning og staðfestingu áfram. Engin breyting á heimildum fyrirtækis 20.
- Fyrsta keyrsla eftir samþættingu 90/90. Hreinsað 356-líki úr gefinni uppbyggingu las fjórar línur strax. Staðbundið safn hafði 46, 47 og 49. Fyrstu próf á einingardálki og enskum kreditreikningi féllu, síðan 3/3 eftir breytingar. Óháð tilbúið mæliúrtak aðskilið áður en breytingar voru gerðar.
- Kl. 21:42 var staðbundið Prisma-próf staðfest eftir heimild fyrir tengingu við 127.0.0.1:55434. Einangruð afturkölluð færsla með gerviskjölum prófaði drög, úrelta útgáfu, staðfestingu, engar bókunarfærslur eða ný bókunarskjöl, persónulegar vísbendingar, afturköllun og einangrun. Staðfest að gervigögn sátu ekki eftir. Engin hlutverk breytt. Skráð númer og dagur á 47 fá nú forgang.
- Lokaskil LES-05 / BÓKHALD-01. 15.12.2026, kl. 08:28:09–08:31:33 (3 mín 24 sek) og 21:27:17–21:57:34 (30 mín 17 sek). Samtals 33 mín 41 sek samkvæmt staðarklukku að lokaskráningu. Innifalin er bið eftir prófum, heimildum og smíð. Hlé frá morgni til kvölds er undanskilið. Fyrri skráðar LES-lotur eru ekki tvítaldar.
- Eitt form og færanlegt spjald. Fyrirtækjadrög eru óstaðfest. Yfirlesari staðfestir einu sinni með „Merkja yfirfarið“. Staða, frumgildi, leiðréttingar og atburðir haldast aðgreind. Engin sjálfvirk bókun. Sameiginleg regla RECEIPT_NO@1 studd óháðum tilbúnum dæmum og neikvæðum prófum. Hermir fær aðeins kóða. Endurnýting í nýju ferli staðfest. Windows OCR en-US las tvær gervilínur. Engin íslensk OCR-tenging.
- 98/98 lestrarpróf, 13/13 viðbótarpróf, tsc og afmarkað ESLint stóðust. Í eldri skrám 26 villur og 6 viðvaranir óbreyttar við samanburð við HEAD. Heildarsmíð í einangruðu umhverfi með staðbundnu letri og óvirkum gervistillingum stóðst, 72/72 síður, PDF.js/unpdf viðvaranir. Vafraprófun nýju yfirferðarinnar með báðum hlutverkum stendur eftir.
- Staðbundin skjöl 47 og 49 skiluðu hlutalestri og 6/6 fjárhæðum réttum. Hreinsuð 356-endurgerð 4 línur og 1.664 kr. Þróunarsafn 22/22 rétt matsgildi eftir lagfæringu á skiptu seljandaheiti. Aðskilið úrtak 15/24 rétt, 9 vantar, engin röng tillaga, 3/7 öll fjögur gildi, 2/7 að hluta og 2/7 án gagnlegra lykilreita. Almenn geta enn ófullnægjandi.
- 52 skráa staðbundinn kóðapakki og staðfestar SHA-256 gátsummur. Engin staging, commit, push, migration, útgáfa, breyting á heimildum eða ytri AI-köll. Sjá docs/afhending/GLOGGT-BOKHALD-01-2026-12-15.md fyrir upplýsingar, takmarkanir og eigandaprófun.

## 16.12.2026 — Eigandaprófun og útgáfufrágangur
- Upphaf kl. 07:05:23. main við 12182f7, ócommituð vinna varðveitt. Undirbúningur í staðbundnu próffyrirtæki 20 með AI OFF og óbreyttum heimildum.

- Kl. 07:16:05 var prófunarumhverfið staðfest virkt á http://127.0.0.1:3126 með staðbundnum hermi fyrir geymslu og AI. Þjónusturnar voru í gangi við athugun utan sandkassans og ræsingarskriftin endurnýtti þær. Fyrirtæki 20 með AI OFF staðfest í grunni og viðmóti stjórnanda. Fyrirliggjandi BOOKKEEPER hefur undirbúning og ADMIN hefur yfirferð. Engar heimildir breyttust.
- Þrjú hreinsuð LES-05 PDF flutt inn gegnum hefðbundið viðmót. Fylgiskjöl 57 (01-null), 58 (02-eining) og 59 (03-kredit) voru öll NEW, án bókunarnúmers og með 0 AI-köll. Fyrri tvö fengu READ og eitt greint skjal hvort. 59 fékk AI_OFF og LAYOUT_FIELDS_V5 án stofnunar bókunarskjals. Eftir tímamörk við fyrstu opnun staðfesti sérstakt vafrapróf HTTP 200 og sýnilegt form á 59 hjá báðum hlutverkum, CN-34 og −124 kr. Bókari sá engan staðfestingarhnapp, stjórnandi einn. Eigandi á eftir að prófa sjálfvistun, endurhleðslu og staðfestingu. Engin bókun.
- Útgáfuathugasemd fyrir 57 og 58. Við opnun sem bókari reynir DetectedDocumentEntriesEditor að kalla applyConfirmedBookingSuggestions með canEdit þótt bókunarheimild vanti. Þjónn hafnar með HTTP 500 og heimildavörn heldur. Skoða fyrir útgáfu. Engin breyting á forritskóða í þessari undirbúningslotu. Gátsummur forritskóða, prófa, LES-05 PDF og ZIP samræmdust pakka gærdagsins. Engin endurkeyrsla á 111 prófum eða heildarsmíð. Engin Production-aðgerð, migration, staging, commit eða push.

### LES-05 útgáfufrágangur 16.12.2026
- Upphaf 07:32:59. Eigandi staðfestir PASS á 57 (1,6 sek, tvær núlllínur, afsláttur 245 kr.), 58 (3,0 sek, stk og kg, 100% afsláttur á línu, alls 345 kr.) og 59 (drög DEMO-35 lifðu F5, ADMIN leiðrétti í CN-34 og staðfesti í einni aðgerð). Á 57 og 58 voru fjórar línur, nettó 1.499,10 kr., VSK 164,90 kr., heild 1.664 kr. og engin AI-köll. Á 59 voru dagsetningar aðskildar og fjárhæðir −100, −24 og −124 kr.
- Skrifvarin athugun fyrir og eftir vafrapróf staðfesti 57 og 58 NEW og óbókuð. 59 REVIEWED án bókunarskjals, bókunar, bókunarlína eða fjárhagstenginga. Drög DEMO-35, staðfest CN-34, aðskildir notendur, reikningsdagur auður, viðskiptadagur 15.12.2026 og −124 kr. heild. AI OFF og teljarar 0. Frumtexti og hösh 46/47/49 stemmdu. Engar heimildir breyttust.
- DetectedDocumentEntriesEditor athugar nú canBook ásamt canEdit fyrir sjálfvirka beiðni. Óbreytt heimildavörn á þjóni. Prófskjal almennrar þekkingar tekið úr ReceiptReadingDiagnostic og varðveitt í sjálfvirku prófi. Eftir endurmælingu með fullri síðuhleðslu fengust 6/6 HTTP 200, engar óheimilar beiðnir bókara, ein heimiluð hjá ADMIN á hvort skjal 57 og 58. Ekkert sýnidæmi á skjölunum.
- 100/100 lestrarpróf og 13/13 bókhaldspróf, TypeScript og venjuleg npm run build með Turbopack 72/72 stóðust. Engin ný ESLint-frávik. Í eldri færsluritli eru 4 villur og 2 viðvaranir óbreyttar frá HEAD. Node DEP0190 í keyrsluhjúpi. Engin migration nauðsynleg. Engin Production-tenging eða Git-skráning.
- Nákvæmur 60 skráa listi, takmarkanir og útgáfuleið eru í docs/afhending/GLOGGT-LES-05-2026-12-16.md. Pakkinn miðast við 12182f7 og inniheldur 15 breyttar og 45 nýjar skrár. Mynsturleit í breytingum fann engin leynigildi, netföng eða kennitölur. Engin frumskjöl fylgja. Git- og Production-aðgerðir bíða samþykkis eiganda.
- 16.12.2026 kl. 07:32:59–07:46:33 að lokaskráningu, alls 13 mín 34 sek. Mældur liðinn tími með bið eftir heimildum, smíð og prófunum. Undirbúningur fyrr um morguninn og tími eiganda við prófun eru utan þessarar mælingar.

### 16.12.2026 — LES-05 Git-frágangur og fyrirhuguð útgáfuleið

- Eigandi samþykkti staging og eitt commit fyrir LES-01 til LES-05 og samþættingu yfirferðar bókara. Grunnur 12182f7345eacf8aae151c811e0be7eea15a34fe, nýtt commit 2ea57b12b8cef927336bc589a08ea401290484dc á main. Allar 60 skrár pössuðu við SHA-256 í staðfestum ZIP-pakka. Git tók aðeins við slóðum úr .scratch/owner16/release/files.txt. Staged diff yfirfarið, git diff --cached --check og öfug þurrprófun gagnvart pakka stóðust. Commit inniheldur nákvæmlega 15 breyttar og 45 nýjar skrár, 3.326 viðbótarlínur og 47 fjarlægðar. SHA-256 á fullu Git-diff fyrir og eftir commit var 4000564272daf211191be1effa514b69048081756c24ebd388add53616865da6.
- Staðbundin origin/main tilvísun er einu commiti á eftir main. Index tómt. Ótengdar óraktar skrár, PDF og OCR-skrift standa óhreyfð. Þessi lokafærsla fylgir á eftir commitinu og er óstiguð. Innihald pakkans óbreytt og því engin endurtekning á 113 prófum eða útgáfusmíð. Engin nettenging við Production, migration eða push.
- Tími frá 07:48:30 til 07:53:18, 4 mín 48 sek með bið eftir aðgangi að .git.

#### Gloggt.is — næstu skref eftir sérstök samþykki

1. Fyrir push skal staðfesta heimild og bera saman fjarlægt main við 12182f7 eftir heimild til Git-tengingar. Staðfesta að push á main virkji ekki sjálfkrafa Production. Við frávik skal stöðva og yfirfara nýjar breytingar. Senda aðeins 2ea57b12b8cef927336bc589a08ea401290484dc á refs/heads/main með venjulegu fast-forward push. Engin force-aðgerð eða breyting á eldri útgáfugrein.
2. Staðfesta SHA og Ready-smíð á Vercel fyrir sama commit. Samkvæmt afhendingu 13.12. er main Preview, Production Branch Tracking er utgafa/samstaeda-forskodun-20261106 og Auto-assign Custom Production Domains óvirkt. Staðfesta stöðuna áður en haldið er áfram. Halda greinatengdum Preview-breytum og Production-leyndarmálum aðskildum. Engin færsla á leyndarmálum, breyting á TLS eða opnun varinna Preview-slóða. Nota eingöngu öruggt prófunarumhverfi fyrir gerviskjöl.
3. Aðeins eftir sérstaka Production-heimild skal staðfesta verkefni, virka útgáfu, lén, eldvegg og nýjasta endurheimtanlega afrit. Síðast skráð AI-02 útgáfa var 5KbMvxfVd frá 8b46e70. Skrá raunverulegan fyrri deployment fyrir afturhvarf. Staðfesta skrifvarið að Receipt.readingDiagnostic sé JSONB, AI-stillingar og AuditEvent séu til staðar og að staða 20261210082532_receipt_ai_controls samsvari AI-02. Stöðva við óútskýrð frávik. Enginn munur fannst í prisma/ eða pakkaskrám milli 8b46e70 og LES-05. Engin migration þarf. Ekki keyra AI-02 aftur, migrate deploy, resolve, reset eða db push. Eldri 20261202080000_add_message_email_delivery bíður aðskilins samanburðar.
4. Undirbúa Vercel Production-smíð úr nákvæmu LES-05 commitinu án sjálfvirkrar lénatengingar. Staðfesta að build keyri prisma generate og next build án gagnagrunnsaðgerða. Ekki senda upp staðbundið smíðaúttak eða breyta Production Branch Tracking. Varðveita Block hosted dev-bridge diagnostics og Approved domains only. Engin sjálfvirk virkjun viðhalds eða framhjáhlaup. Ef ekki er hægt að aðgreina smíð frá virkjun skal stöðva.
5. Eftir samþykki fyrir handvirku Promote skal staðfesta rétt SHA og deployment, færa gloggt.is og www.gloggt.is á þá útgáfu, athuga heilsu, innskráningu, fyrri gögn, heimildir, óbreytta AI-stefnu og villuskrár án nýs lesturs, bókunar eða gerviskjala í raunbókhaldi. Við alvarleg frávik skal stöðva frekari vinnslu og nota fyrri staðfesta AI-02-samhæfa útgáfu samkvæmt samþykktri afturhvarfsleið. Vernda ný drög og lestrarsögu gegn endurlestri. Ekki snúa aftur til AI-01 eða endurheimta grunn yfir ný gögn. Skrá auðkenni virkrar útgáfu, UTC-tíma og niðurstöður.

### 16.12.2026 — LES-05 push og staðfest Vercel Preview

- Kl. 07:59:04–08:03:00, samtals 3 mín 56 sek með bið eftir heimild og Vercel-smíð. Eigandi heimilaði aðeins push á main fyrir 2ea57b12b8cef927336bc589a08ea401290484dc og staðfestingu Preview. GitHub refs/heads/main var 12182f7345eacf8aae151c811e0be7eea15a34fe fyrir push og nákvæmlega samþykkt SHA eftir venjulegt fast-forward push. Engin force-aðgerð eða tög. Staðbundið main og origin/main samstíga. Vinnulógur eftir commit og óraktar skrár fylgdu ekki.
- [Vercel Preview DLnmeuTRpF15D2hJaRF4nxHD4egZ](https://vercel.com/glo-e-ggt/greitt-workspace/DLnmeuTRpF15D2hJaRF4nxHD4egZ) staðfest Ready á main. Git Commit tengill sýndi allt samþykkt SHA. Smíð tók 53 sekúndur, prisma generate og next build. Þrjár npm-viðvaranir um cache-dir og allowScripts fyrir uppsetningarskriftur. Engin breyting á stillingum. Engin tenging prófana við raunbókhald og engin keyrslupróf á Preview-vef. Fyrri staðbundin próf og smíð voru ekki endurtekin.
- [Virk AI-02 útgáfa](https://vercel.com/glo-e-ggt/greitt-workspace/5KbMvxfVdMejcCCeYwtuvBuRCaT3) var enn Production og Ready eftir push, tengd www.gloggt.is og byggð á 8b46e706c22f83d6666656712ca6eca072bd029e. Varðveita þessa útgáfu sem afturhvarf. Git staðfesti beina ættarsögu frá AI-02, engar eyddar skrár og engar breytingar utan LES-listans nema fyrri afhendingarskýrsla og fjórar AI-02 afhendingarskriftur. Prisma, AI-stefna, aðgangsstýring, proxy, Next-stillingar og pakkaskrár óbreyttar. Þetta staðfestir kóðasamhengi, án nýrrar prófunar á lifandi gögnum.
- Engin migration, gagnagrunnsaðgerð, Production-smíð, Promote eða breyting á Vercel-stillingum. Eldri migration-saga óhreyfð. Production-smíð án lénatengingar og síðar handvirkt Promote bíða sérstakra samþykkta eiganda.

### 16.12.2026 — LES-05 Production-smíð, beðið auðkenningar

- Mæld lota 08:05:22–08:09:40 UTC (259 sek.). HEAD, origin/main og Vercel Preview DLnmeuTRpF15D2hJaRF4nxHD4egZ samsvara 2ea57b12b8cef927336bc589a08ea401290484dc.
- Skrifvarið SELECT í GLÖGGT Production á lýsigögn og migration-sögu staðfesti Receipt.readingDiagnostic nullable JSONB, AuditEvent, CompanyBookkeepingSettings og ReceiptAiMode OFF/ASK/AUTO með sjálfgefnu OFF og útgáfu 0. 82 færslur, 0 óloknar, ein lokin AI-02 með réttri gátsummu. Eldri 20261202080000_add_message_email_delivery vantar áfram í söguna. Engin migration nauðsynleg fyrir LES-05. Engar breytingar á grunni.
- Vercel Production fylgir utgafa/samstaeda-forskodun-20261106. Redeploy úr staðfestu Preview í Production sýndi sérstaklega að engin sérlén yrðu tengd sjálfkrafa. Beiðni bíður tvíþættrar auðkenningar hjá Vercel. Athuga fyrst nýtt deployment eftir auðkenningu til að forðast tvísmíði. Staðfesta þarf Ready, SHA og áframhaldandi lénatengingu AI-02 5KbMvxfVdMejcCCeYwtuvBuRCaT3. Engin stillingabreyting eða Promote.

### 16.12.2026 — LES-05 í rekstri og eigandaprófun

- Vercel sýndi [Et3J2RRp9XUg6L5Bf8tXqHxxz4Xq](https://vercel.com/glo-e-ggt/greitt-workspace/Et3J2RRp9XUg6L5Bf8tXqHxxz4Xq) úr 2ea57b12b8cef927336bc589a08ea401290484dc sem Ready og Staged fyrir virkjun. Smíð tók 2 mín. 29 sek. Fyrri AI-02 5KbMvxfVdMejcCCeYwtuvBuRCaT3 úr 8b46e70 var þá Current og skráð til afturhvarfs. Eigandi staðfesti síðan LES-05 í Production. Nákvæmur virkjunartími og keyrsluskrár eftir virkjun voru ekki sannreynd í þessari staðbundnu lotu.
- Eigandaprófun í rekstri staðfesti réttan endurlestur fjögurra vörulína og fjárhæða á 4,7 sek. með AI OFF og engum AI-köllum. Tillaga náði aðeins til einnar debetlínu og vantaði kredit.

### 16.12.2026 — BÓKÞ-01, staðbundin endurnýting bókhaldsþekkingar

- Skoðaði AGENTS.md, vinnulóg, HVERNIG-GLOGGT-LAERIR og afhendingu BÓKHALD-01. Eftir LES-05 kallar DetectedDocumentEntriesEditor enn á applyConfirmedBookingSuggestions fyrir tómt skjal með heimildum. Fyrirliggjandi endurbygging notar nú sama innri kjarna. GlobalProductKnowledge gefur vörusamhengi. Reikningsval, VSK og greiðslur byggja á fyrirtækjabundnum AccountingPattern með AccountingPatternEvidence, yfirfarinni vörusögu og lokabókunum. Reglur úr lokabókunum krefjast gildrar efnisútgáfu og samsvarandi BOOK_RECEIPT með notanda. VSK-frádráttur úr sögu krefst einnig samsvarandi SET_VAT_DEDUCTION_PERCENT. Eldri sniðaleit miðar við tvö samhljóða yfirfarin skjöl og sömu fjárhæðir.
- Staðfest í kóða og tilraun. Núllkrónulínur útilokuðu bæði upprunalega ákvarðanaleið og endurtekið snið. Eldri vöruleit gat samt skilað einni jákvæðri línu. Ein slík lína stöðvaði almenna heildardebettillögu. Sundurliðaði lesarinn skilar paymentInfo null og staðfest greiðsluregla miðaðist áður aðeins við bankakröfu. Talan í greiningunni taldi eldri vörutillögur áður en heildarreglur voru metnar. Nákvæm vörusaga, greiðslur og regla fyrir viðmiðunarskjalið eru óþekkt án Production. Tilraunin endurskapar niðurstöðu en sannar ekki tiltekin sögugögn.
- Breytingar í app/actions/receiptActions.ts og lib/receipts/{confirmed-rules,historical-accounting-decisions}.ts. Núllkrónulínur haldast í lestri en hafa ekki áhrif á samanburð greiddra vara eða úthlutun. Sömu normaliseruðu heiti greiddra vara þurfa að passa við sama seljanda. Leitin bætir lokabókunum sama fyrirtækis með sama seljandaheiti óháð hástöfum við nýjustu 120 skjölin og systursíður. Engin almenn samsvörun ólíkra vörulýsinga. Nýjar fjárhæðir koma úr núverandi skjali. Ósamhljóða ákvarðanir stöðva endurnýtingu, einnig þegar nýrri saga stangast á við afleidda reglu.
- Kortatillaga þarf sama kortakerfi og síðustu fjóra stafi. Þegar greiðsluupplýsingar vantar er óstaðfest viðskiptaskuld aðeins lögð til með staðfestum kostnaðarreglum og samhljóða mótreikningi á minnst tveimur aðskildum, sannreyndum fylgiskjölum án greiðsluupplýsinga. Hún verður ekki að varanlegri greiðslureglu og velur engan bankareikning. Heimildir eru endursannreyndar við vistun. VSK með aurum eða án staðfestrar forsendu bíður yfirferðar. Engin sjálfvirk bókun.
- Fyrri drögum er skipt út í sömu Serializable-færslu og ný tillaga er vistuð. Handvirkar efnisbreytingar og staðfest VSK-val eru varin. Fyrsta óbreytta LES-05 vörutillaga á efnisútgáfu 2 er studd. Eldri breytt drög án sannanlegrar útgáfu eru varin. Yfirferðarsíðan sýnir óvissu, núllkrónulínur og raunverulegar reikningstengingar. Enginn nýr kennsluhnappur.
- Staðbundin próf 155/155. Lestrarsafn 100, yfirferð og bókhaldsferli ásamt endurteknum sniðum, námundun og efnisútgáfum 26, staðfestar reglur 7 og endurbygging 22. Öll 113 fyrri útgáfuprófin með. Í scripts/rebuild-historical-decisions.test.cjs var raunverulegt tableRowEvidence tengt inn í eldri hermi og 10 prófum bætt við. Raunaðgerðir keyrðar með hermdum gagnagrunni, aðgangi og PDF-öflun. Hreinsað LES-05 dæmi lesið með sundurliðaða lesaranum. Samhljóða saga skilaði 1.266 + 398 debet og 1.664 kredit með óbreyttri og breyttri eldri heild. Annar kostnaður hjá sama seljanda skilaði aðeins 398 kr. án kredits. Einnig prófuð fyrirtækjaeinangrun, önnur kort, VSK-ágreiningur, eldri drög, handvirkar breytingar og afturköllun færslu við breytta heimild.
- TypeScript --noEmit --incremental false og git diff --check stóðust. ESLint samanburður við HEAD sýndi 21 eldra frávik í báðum tilvikum, þar af 12 í receiptActions, 4 á síðu og 5 í eldri CJS-prófunarskrift. Engin ný regla brotin. Ekki keyrð heildarsmíð, raungrunnur eða vafraprófun. Mikið söluaðilasafn gæti aukið lestrarkostnað, afköst í rekstri ómæld. Engin Production-tenging í BÓKÞ-01, engin migration, AI-köll, commit eða push.
- Mældur vinnutími BÓKÞ-01 08:55:02–09:08:11 UTC, 788 sekúndur.

### 16.12.2026 — BÓKÞ-01, staðbundin eigandaprófun og heildarsmíð

- Staðbundinn LES-05 þjónn 127.0.0.1:3126, hermir 54326 og staðbundinn PostgreSQL 55434. Próffyrirtæki 20 hafði engar lokabókanir, aðeins tvo lykla og ótilgreinda VSK-skráningu. Skjöl 57–59 óbreytt. Stofnað aðskilið staðbundið BÓKÞ-01 · Gervigögn (21), VSK-skráð í prófi með AI OFF. Fyrirliggjandi ADMIN velur fyrirtækið á http://127.0.0.1:3126/fyrirtaeki. Engum fyrri heimildum breytt.
- Innflutt gerviheimild úr scripts/rebuild-historical-decisions.test.cjs, ekki aðgerð raunverulegs bókara. Óvirkur gervinotandi án aðgangs og hermd bókunar- og VSK-atvik merkt sem prófgögn. Skjal 60, prófbókun nr. 10, http://127.0.0.1:3126/fylgiskjol/60?document=93. Samtals 6.779 kr. Debet 4400 þjónusta 5.315, 4980 gjald 152, 2520 innskattur 984, 4400 ófrádráttarbær VSK 328, kredit 2000 skuld 6.779. Engin sjálfvirk bókun eða færsla í höfuðbók. Prófunarskjölin eru skipulögð gervigögn án frum-PDF.
- Raunprófun í staðbundnu aðalviðmóti með Edge og ADMIN. Staðfesti AI OFF í stillingum og grunni. Fyrir opnun engar línur á skjölum 61–63. http://127.0.0.1:3126/fylgiskjol/61?document=94 fékk í venjulegu flæði 4400 þjónusta 5.396, 4980 gjald 160, 2520 innskattur 1.000, 4400 ófrádráttarbær VSK 333 og kredit 2000 viðskiptaskuld 6.889 kr. Nýr nettógrunnur 5.556 og 24% VSK 1.333 skiptist með 75% frádrætti í heilum krónum. Staðfestur tengill í Þekking bókara og uppruni tillögu á skjal 60. Bankakrafa og skuld segja ekki til um að greitt hafi verið.
- http://127.0.0.1:3126/fylgiskjol/62?document=95 sami seljandi og heild, skrifstofuhúsgögn í stað áskriftar, óþekktur greiðslumáti. Engar línur. http://127.0.0.1:3126/fylgiskjol/63?document=96 sömu vörur en óstaðfestur VSK-grunnur og óþekktur greiðslumáti. Aðeins debet 4400 6.690 og 4980 199, REQUIRES_REVIEW, enginn innskattur eða kredit. Engin ályktun um greiðslu. Prófunin sannreynir þessi tilvik, ekki öll hugsanleg óvissutilvik.
- Öll fjögur skjöl HTTP 200 og sömu reikningslyklar og fjárhæðir eftir endurhleðslu. Heimild óbreytt, 61–63 óbókuð án fylgiskjalsnúmers. Eitt innflutt prófatvik fyrir og eftir, 0 ReceiptEntry, 0 AiUsage og 0 köll til AI-hermis. Fyrsta teljarapróf stöðvaðist vegna lestrar á niðurstöðufylki áður en vafri opnaðist. Lagfært í tímabundinni prófunarskrift og lokapróf stóðst.
- LES-05 smíðarskrift með einangruðu vinnuafriti og staðgenglum á localhost. Fyrsta smíð komst ekki í Google Fonts í sandkassa. Venjuleg npm run build (prisma generate og next build) stóðst utan hans, Turbopack 32,6 sek., TypeScript 56 sek., 72/72 síður. Eldri DEP0190 viðvörun í smíðarskrift. git diff --check stóðst. Engar vörukóðabreytingar í þessari lotu. Tímabundnar skrár í .scratch/owner16 utan Git. Engin migration, Production-tenging, commit eða push.
- Mæld lota 09:10:46–09:30:18 UTC, 1171 sekúndur með bið og smíð.

### 16.12.2026 — BÓKÞ-01, sjálfstæð athugun á fylgiskjali 64

- Aðeins staðbundni prófgrunnurinn gloggt_table_receipts_20261205. PostgreSQL staðfesti transaction_read_only=on. Engin opnun sem gæti vistað tillögu. Sjálfstætt prófunarskjal eiganda, AI OFF, 0 köll, READ á 283 ms, NEW, BOOKABLE, efnisútgáfa 1, engar bókunarlínur. Endurkeyrsla almenns sundurliðaðs lesara í minni á geymdu textalagi skilaði sama samanburðarlykli og staðfesti samtölur. Engin ný greining vistuð.
- Eina lokabókun fyrirtækisins var innflutta prófheimildin 60 (93), hvorki sami seljandi né samsvarandi vara. Skjöl 61–63 eru óbókuð. Báðar vörur á prófunarskjalinu fengu gildan vörulykil en engin samsvörun fannst í GlobalProductKnowledge og samhengi var UNKNOWN. Almenn vöruflokkun getur stutt kostnaðarsamhengi. Hún velur ekki fyrirtækislykil, frádráttarhlutfall eða greiðslumáta. Engar greiðsluupplýsingar fundust í canonicalExtraction og readConfirmedVatBasis skilaði null. Prentaður VSK staðfestir hvorki frádráttarheimild né greiðslu.
- Allar fimm virku CONFIRMED_DECISION_V1 reglurnar í fyrirtæki 21 voru BOOKED_HISTORY með DERIVED_FROM_BOOKED fyrir 93. Þær voru leiddar af fyrirfram útbúinni gerviheimild. Skjal 61 sannreyndi útreikning og vistun í viðmóti en er ekki óháð sönnun á venjulegri sögu. Engin regla átti við prófunarskjalið. Skrifvarin keyrsla deriveHistoricalDecisions og applyDecisions á samanburðarlykli endurlestrar skilaði 0 ákvörðunum, 0 árekstrum og engri tillögu. Ekki staðfest hvort vafri eiganda kallaði á aðgerð við fyrri opnun.
- Athugaði önnur staðbundin próffyrirtæki með lokabókanir, hvert fyrir sig. Sex lokafærslur í 3 og 12–15 voru töfluhreyfingar og gáfu enga nothæfa staðfesta vörureglu. Engin óháð pör eldri bókunar og nýrra sambærilegra fylgiskjala fundust án fyrirliggjandi reglu. Engin gögn færð á milli fyrirtækja. Heildarreglur krefjast sama normaliseraða seljanda og sömu greiddu vöruheita, óháð röð og fjárhæðum. Hlutaskörun getur stutt staka línu. Engin jákvæð sönnun á nýtingu venjulegrar sögu í þessari lotu.
- Tvíbirting staðfest með birtingu ReceiptReadingDiagnostic í minni. Tvær READ tilraunir 09:50:10 og 09:50:28 UTC höfðu sama sourceHash og nákvæmlega sömu readingDocuments, línur og samtölur. Fyrri tilraun í previousReadings og nýjasta tilraun fá hvor sinn ReadingEvidence með sama heiti. Ein prentuð samantekt og eitt greint skjal. readingDocuments og olisDocuments eru valkostir, ekki tvö samhliða köll á birtingu. Orsök tveggja lestrartilrauna óstaðfest. Engin breyting á viðmóti eða lesara.
- Tillaga sem bíður sérstaks samþykkis eiganda er skrifvarinn samanburður innan viðkomandi fyrirtækis á viðmiðunarskjali og eldri lokabókunum sama seljanda, án frumskjala eða nýrra reglna. Bera saman vörur, bókunarheimildir, lykla, VSK og mótbókun. Prófa afleiðslu í minni án vistaðra reglna og bera saman við fyrirliggjandi reglur. Engin Production-tenging, bókun, migration, gjaldskyld AI-köll, commit eða push.
- Mæld lota 09:52:32–09:59:22 UTC, 409 sekúndur með bið.

### 16.12.2026 — BÓKÞ-01, samþykkt skrifvarin raunathugun

- Afmarkað við eitt samþykkt fyrirtæki og einn seljanda. Supabase með BEGIN READ ONLY og ROLLBACK, transaction_read_only staðfest on. Engin gögn vistuð úr grunni. Hér eru samantektir og niðurstöður, engar frumfærslur, nöfn fólks, kortaauðkenni eða hráir textar. Engar breytingar á reglum, grunni, kóða eða útgáfu.
- 103 eldri lokabókanir úr einu safnfylgiskjali með 103 ólíkum bókunarnúmerum, gildri yfirferð og samsvarandi BOOK_RECEIPT og línum. 204 vörulínur, 66 ólík heiti. 52 bókanir innan almennra 120 skjala marka. Allar 103 bornar saman. 0 sömu körfur samkvæmt fullri reglu, 0 samsvaranir fyrir aðalvöru og 3 fyrir drykk. Almennt vörulag átti heimildir úr 89 skjölum en aðeins ein af fjórum línum nýja skjalsins var þekkt. Samhengi hafði þegar greinst staðbundið. Af 31 eldri skjölum með veitingasamhengi höfðu 30 allan kostnað á einum veitingalykli og eitt blandaða meðferð.
- 61 bókun með veitingakostnaði, þar af 57 með alla heildina þar og 4 með blönduðum kostnaði. 31 með eldsneyti og tengdum vörum. Aðeins 2 með sérfærðum innskatti, báðar vegna búnaðar. Enginn sérstakur atburður um staðfest frádráttarhlutfall. Sama skammtímaskuld í kredit á öllum 103, þar af eitt tilvik með jafnháu debeti á sama lykli. Ein kortalína í frumtexta stóðst snið og heildarsamanburð, þrjár samsvarandi eldri bókanir. Engin greiðsla ályktuð.
- Keyrði núverandi staðbundinn tillögukjarna í minni fram að vistun á lágmarksvörpun úr skrifvörðum niðurstöðum. Hermdi tómt upphafsástand og notaði geymdar vörulínur, samhengi, formerki eldri fjárhæða og viðeigandi lykla, án PDF-endurlestrar, vafra eða vistunar. Bæði með gildandi reglum og án þeirra fékk aðeins drykkurinn debettillögu úr yfirfarinni sögu. Engin sjálfstæð heildarregla eða kredit. BÓKÞ-01 bætir því ekki niðurstöðuna í þessu tilviki. Óbreytt skjal með vistuðum línum er varið fyrir sjálfvirkri yfirskrift.
- Legg til línubundna nýtingu á samhljóða kostnaðarsögu og samhengi með sérstökum vörugögnum og útilokun mótsagna, prófun á eldri skjölum með tímamörkum og varðveislu greiðsluupplýsinga óháð reikningsvali. Halda VSK og greiðslustaðfestingu aðskildum. Engin sjálfvirk bókun, AI-köll, migration, commit eða push.
- Mæld lota 10:01:55–10:12:29 UTC, 634 sekúndur með bið.

## 16.12.2026 · BÓKÞ-02 · uppsöfnuð bókhaldsþekking

- Upphaf 10:17:56 UTC. Varðveitti ócommitaða BÓKÞ-01 vinnu og fyrri skjöl. AGENTS.md krefst nú athugunar á fyrri virkni og varanlegrar samþættrar prófunar.
- Orsök og breyting. Ein vörutenging lokaði fyrir kostnaðarsamhengi annarra lína. Nú metur venjuleg tillögugerð hverja gjaldskylda línu fyrir sig. Sértæk þekking gengur fyrir. Staðfest samhengi eða ótvíræður virkur lykill fyrirtækisins styður flokkun. Óþekkt vara fær ekki meirihlutaflokk og núllínur haldast í lestri. Engin ný kennsluskref. Nýjasta lestrartilraun fyrst, fyrri tilraunir aðgreindar.
- Sameiginlegt paymentInfo sannprófar kortategund, síðustu fjóra stafi og greiðslufjárhæð gegn heild. Almenn skammtímaskuld getur orðið tillaga með staðfestu kortamerki núverandi skjals og minnst tveimur samhljóða rekjanlegum lokabókunum sama fyrirtækis og seljanda. Ein heil mótlína, jöfnuður og engin gagnstæð færsla á sama lykli. Heimildir endurprófaðar við vistun. Mótbókun staðfestir hvorki greiðslu né bankaafstemmingu. Prentaður VSK veitir enga sjálfstæða frádráttarheimild.
- Vafri, staðbundið fyrirtæki 22, ADMIN, AI OFF, án fyrri reglna eða bókana. Venjuleg móttaka tveggja gerviskjala, lestur, sjálfvirkar tillögur og endurhleðsla. /fylgiskjol/65?document=99 fékk 5611 (1.266) og 5622 (398). /fylgiskjol/66?document=100 fékk aðeins 5611 (1.266). Óþekkt lína laus, engin mótbókun, engin staðfesting, 0 AI-köll. Prófun á lokabókun og endurnýtingu notar hermt bókhald í minni.
- Samþykkt afmörkuð READ ONLY athugun með ROLLBACK. Aðeins samantektir varðveittar. Í minni var tillögukjarni keyrður fram að vistun, í röð 103 mismunandi lokabókunartíma. Hvert skjal fékk aðeins eldri lokafærslur og lykla sem þegar höfðu sést. Engar núgildandi vörureglur eða síðari ákvarðanir í tímaröð. Geymdar vörulínur stemmdu við heild í 103/103. Greiðslulínur paraðar eftir blaðsíðuröð og afmörkuðum kortamerkjum, 103/103 fjárhæðir stóðust. Lokabókunaratvik athuguð. Hermd auðkenni og lágmarksvörpun, engin ný PDF-vinnsla eða vistun raunfærslna.
- Samanburður samtalna eftir lykli og hlið. 51 heil samsvörun, 30 hlutasamsvaranir án umframfjárhæðar, 21 án tillögu, 1 frávik á kostnaðarhlið skjals með innskatti. Óstaðfest hvort rangur lykill eða skipting fjárhæðar. Engin röng mótbókun mæld. Enginn sjálfstæður VSK-frádráttur lagður til. Tvær raunfærslur með innskatti fengu ekki samsvarandi innskattstillögu. Réttmæti frádráttar og línuskipting á sama lykli óstaðfest. 81/103 fengu samsvarandi aðstoð að hluta eða öllu leyti. Tímasparnaður bókara í mínútum ekki mældur.
- Sérstakt viðmið eiganda, tómt upphafsástand með gildandi fyrirtækjasamhengi og vörusögu. Báðar debetlínur og heil mótlína samsvöruðu viðmiði eiganda, þrjár eldri lokabókanir studdu mótlykil. Fyrri vistuð drög breyttust ekki. Engin ný regla eða sérlesari.
- Varanlegt útgáfupróf node scripts/receipts/test-reading.cjs, 159/159 PASS. Eftir snyrtingu á import í prófi var endurhleðsluprófið keyrt aftur og stóðst. TypeScript og einangruð npm run build stóðust. ESLint hefur áfram 24 eldri athugasemdir í yfirförnum skrám, engin fjölgun frá HEAD. Engin migration, Production-breyting, gjaldskylt AI-kall, commit eða push.
- Lok 10:43:34 UTC. Mældur heildartími með bið og smíð 1538 sekúndur.

### 16.12.2026 — BÓKÞ-01 og BÓKÞ-02 · sameiginlegur útgáfufrágangur

- Eigandi samþykkti kostnaðarflokkun skjala 65 og 66. Réttir lyklar fyrirtækis, núllínur varðveittar, óþekkt vara laus, AI OFF og 0 köll. VSK og mótbókun háð yfirferð.
- Afmarkaðar 16 skrár á LES-05 grunni 2ea57b1, 15 breyttar og ein ný afhendingarskýrsla. Sjá docs/afhending/GLOGGT-BOKTH-01-02-2026-12-16.md fyrir lista, útgáfuleið og tímaraðað viðmið 103 bókana. Veikleiki við endurnýtingu innskatts, 0 af 2, er óleystur.
- Nýjar vinnulógsfærslur afmáðar að því er varðar nafn, raunskjalanúmer og fjárhæðir raunskjala. Viðvörun í eldra orðinu „Mynsturleit“ var falskt jákvætt svar. Skönnun breytingapakka, samanburður á 11 skrám við smíðarafrit, skráalisti, grunn- og markauðkenni Git-skráa, git diff --check og öfug þurrprófun stóðust. SHA-256, afmarkaður listi og breytingapakki eru í .scratch/owner16/bokth-release utan Git. Engin frumskjöl, prófaðgangar eða leynigildi fundust í pakkanum.
- Nýtt fyrri staðfesting 159/159, TypeScript, vafraprófun og heildarsmíð 72/72. Engin endurkeyrsla eða virkniþróun. Ekkert stigað, ekkert commit, push, migration eða Production-aðgerð. Næsta heimild er afmarkað staging og eitt commit.
- Mældur frágangur til skráningar UTC 10:57:15–10:59:15 (120 sek.) og 15:03:15–15:04:13 (58 sek.). Samtals 178 sekúndur án hlés.

### 16.12.2026 — BÓKÞ-01 og BÓKÞ-02 · staðbundið Git-commit

- Eigandi samþykkti afmarkað staging og eitt commit á main. Grunnur 2ea57b12b8cef927336bc589a08ea401290484dc, nýtt commit 799a0d37cd643cde1875ea38c7915d931c9d3ddd kl. 15:08:48 UTC. Nákvæmlega 16 skrár úr files.txt, 15 breyttar og ein ný. 713 viðbótarlínur og 172 fjarlægðar.
- ZIP, skráalisti, SHA-256 allra 16 skráa, git diff --cached --check og öfug þurrprófun stóðust. SHA-256 fulls Git-diffs fyrir og eftir commit var b654908d12c635cc77e93441814848efeea359dd5f7a259c51d78e421e85cb7e og samsvaraði samþykktum pakka. Óbreyttur kóði, engin endurtekning prófa.
- main einu commiti á undan staðbundinni origin/main tilvísun. Index tómt. Óskyldar óraktar skrár óhreyfðar. Þessi lokafærsla er óstiguð. Engin migration, push eða Production-aðgerð.
- Tími 15:05:58–15:09:07 UTC, 188 sekúndur með bið.

### 16.12.2026 — BÓKÞ-01 og BÓKÞ-02 · GitHub og Vercel Preview

- Fyrir push sýndi Vercel Production Branch Tracking utgafa/samstaeda-forskodun-20261106 og kröfu um handvirkt Promote. Auto-assign Custom Production Domains óvirkt. main fer í Preview.
- GitHub refs/heads/main staðfest með git ls-remote fyrir og eftir samþykkt fast-forward push án force eða taga, úr 2ea57b12b8cef927336bc589a08ea401290484dc í 799a0d37cd643cde1875ea38c7915d931c9d3ddd. Staðbundið main og origin/main samstíga.
- [Vercel Preview J7TKcunELKhU4hcWe72FWe3ZnsfU](https://vercel.com/glo-e-ggt/greitt-workspace/J7TKcunELKhU4hcWe72FWe3ZnsfU) Ready á main, sama fulla Git SHA. Smíð 48 sekúndur. Þrjár viðvaranir, npm um cache-dir og allowScripts. Staðfest fyrri próf ekki endurtekin.
- [LES-05 Et3J2RRp9XUg6L5Bf8tXqHxxz4Xq](https://vercel.com/glo-e-ggt/greitt-workspace/Et3J2RRp9XUg6L5Bf8tXqHxxz4Xq) staðfest Ready og Current á www.gloggt.is fyrir og eftir Preview, commit 2ea57b1. Varðveitt til afturhvarfs. Engin migration, stillingabreyting, Production-smíð eða Promote. Síðari tvær aðgerðir bíða sérstakra samþykkta.
- Mæld lota 15:10:45–15:15:59 UTC, 314 sekúndur með bið.

### 16.12.2026 — BÓKÞ-01 og BÓKÞ-02 · Production-smíð bíður auðkenningar

- Staðfesti LES-05 Et3J2RRp9XUg6L5Bf8tXqHxxz4Xq Ready og Current á www.gloggt.is fyrir beiðni. Afturhvarfsútgáfa varðveitt. Preview J7TKcunELKhU4hcWe72FWe3ZnsfU Ready úr 799a0d37cd643cde1875ea38c7915d931c9d3ddd. Óbreytt Prisma-snið og pakkaskrár, smíð keyrir prisma generate og next build.
- Valdi Redeploy úr þeirri Preview í Production eftir samþykki. Vercel staðfesti að sjálfvirk sérlénatenging sé óvirk. Beiðnin stöðvaðist við Verify Your Identity. Nýtt deployment og READY óstaðfest. Athuga útgáfulista eftir auðkenningu áður en lengra er farið til að forðast tvísmíði. Engin migration, stillingabreyting eða Promote.
- Tími 15:18:37–15:20:13 UTC, 95 sekúndur fram að auðkenningu.

### 17.12.2026 — BÓKÞ-01 og BÓKÞ-02 · Production-smíð staðfest eftir auðkenningu

- [Hxy8hyXwekYuL2pQRhnLqdYpyXh9](https://vercel.com/glo-e-ggt/greitt-workspace/Hxy8hyXwekYuL2pQRhnLqdYpyXh9) staðfest Production, Ready og Staged á main. Git-tengill vísar á 799a0d37cd643cde1875ea38c7915d931c9d3ddd. Smíðartími 2 mín. 6 sek. Vercel sýndi þrjár smíðarviðvaranir og Assigning Custom Domains Skipped.
- [LES-05 Et3J2RRp9XUg6L5Bf8tXqHxxz4Xq](https://vercel.com/glo-e-ggt/greitt-workspace/Et3J2RRp9XUg6L5Bf8tXqHxxz4Xq) úr 2ea57b12b8cef927336bc589a08ea401290484dc áfram Ready og Current á www.gloggt.is. Varðveitt fyrir afturhvarf. Engin endursmíð, endurprófun, migration, stillingabreyting eða Promote. Handvirk virkjun bíður samþykkis eiganda.
- Staðfesting 06:55:37–06:57:07 UTC, 90 sekúndur. Með 95 sekúndum fyrri lotu samtals 185 sekúndur án hlés yfir nótt.

### 17.12.2026 — BÓKÞ-01 og BÓKÞ-02 virk á www.gloggt.is

- Eftir lokasamþykki eiganda valdi ég Promote kl. 06:59:30 UTC. Við endurhleðslu um 07:00 UTC staðfesti Vercel [Hxy8hyXwekYuL2pQRhnLqdYpyXh9](https://vercel.com/glo-e-ggt/greitt-workspace/Hxy8hyXwekYuL2pQRhnLqdYpyXh9) úr 799a0d37cd643cde1875ea38c7915d931c9d3ddd sem Production, Ready og Current á www.gloggt.is. Nákvæm sekúnda lénaskipta óstaðfest. Fyrri [LES-05 Et3J2RRp9XUg6L5Bf8tXqHxxz4Xq](https://vercel.com/glo-e-ggt/greitt-workspace/Et3J2RRp9XUg6L5Bf8tXqHxxz4Xq), commit 2ea57b12b8cef927336bc589a08ea401290484dc, varðveitt fyrir afturhvarf.
- HTTP á www og HTTPS á gloggt.is vísuðu á https://www.gloggt.is/ með 308. TLS og HSTS virk. Óinnskráðar GET-beiðnir á / og /fylgiskjol fengu 307 á /innskraning og síðan 200. Netfang, lykilorð og innskráningarhnappur birtust og sýna/fela hnappur brást við. Engar villur í vafra. Hvorki innskráning með raunauðkenni né innra bókhaldsferli prófað. Eigandi tekur við raunprófun.
- Endurlesnar Vercel-keyrsluskrár síaðar á nýja deployment síðustu 30 mínútur sýndu Warning 0, Error 0 og Fatal 0. Engin migration, stillingabreyting, breyting á raunbókhaldi eða ný smíð.
- Mældur tími 06:58:58–07:03:42 UTC, 283 sekúndur með bið.

### 17.12.2026 — Lán og skattaskjöl · afmörkuð rannsókn á endurnýtingu

- Main og staðbundin origin/main á 799a0d37cd643cde1875ea38c7915d931c9d3ddd. Eigandi greindi frá 12 lesnum kvittunum, 15 skattaskjölum og einu lánaskjali lesnum að hluta með AI OFF. Kóðarannsókn, ekki staðfesting á sniðvali eða villu hvers skjals. Engin skoðun á raunskjölum eða Production.
- Heimildir: dagbækur 29.09. §§6–11 og 30.09. §§27–31, Festa-checkpoint 02.10., bæði tengiskjöl 05.10., stöðuskýrslur 06.–07.10., occurrence orchestration 08.10., afhendingar 09./12./13.12., LES-01, AGENTS og vinnulógur. Git staðfestir 833ba7d, b42dd7c, aa667f9, 0cc82e7, 487a301, 14b99ef, cd9a55a, 5527333, 2af1ae3, 4db165b, 32f65d0, 8baa174, 739b300 og 48afb3d í ættarsögu HEAD. Enginn diff frá 8b46e70 í document-instance*, financial-event-materialization, lib/insight, lib/receipts/reconciliation.ts, lib/financial-reconciliation eða app/banki. LES-05 2ea57b1 er beint foreldri. Engin staðfest eyðing þessara kjarna. Eldri útgáfugrein ec62d63 er ekki bein forveragrein og þarf ekki að flytja hana yfir.
- Hóplestur components/ReceiptBatchReader.tsx:48 → app/actions/receiptActions.ts:3892 → 1215–1232, 1665–1735. Þegar engin staðbundin túlkun passar verður fieldEvidence í readingDiagnostic við AI OFF. MarkReceiptReviewed á 9547–9556 og lib/receipts/reading/review-transaction.ts:6–39 uppfæra Receipt án AiDetectedDocument. Hin leiðin getur gefið REVIEW. Lesnar tillögur í reitum jafngilda ekki greindu bókhaldsskjali. ingestion.ts:550 hafnar kreditreikningi í almennu innkaupasniði. reading/field-evidence.ts:10–23,149 þekkir hluta reita og kreditvísbendingu. reading/detailed-reader.ts:116–122 skilar ekki loanInfo, paymentSchedule eða bókunarlínum.
- AI-samningur og vistun í receiptActions.ts:1875–1912,2255–2285,2317–2401,2899–2979. loanInfo hefur lánveitanda, lánsnúmer, innheimtubréfsnúmer, frumheiti númera og principalAmount. Aðrir fjárhæðarliðir eru ekki sérreitir þess. Tengingar 3424–3696, staðfesting 3980–4186. Sértæk eldri Festa-undantekning 3562–3608 er ekki almenn heimild. lib/insight/reconciliation.ts:108–128,330–395,455–490 krefst gildra línna, staðfestrar lánatengingar og jafnvægis. loanInfo eitt skilar NO_CANONICAL_FACTS ef línur vantar. Ekki senda gervilykla. lib/receipts/document-instance-booking.ts:158–174,581–667,802–850, document-instance-occurrence-orchestration.ts:54–95 og receiptActions.ts:7870–8014 halda uppruna, læsingum og tvítekningarvörnum. Orðalag og vísbendingar úr a89e1d83:lib/vehicle/loan-history-summary.ts:54 og áfram eru varðveitt utan main og byggja á samantekt.
- Skattar: receiptActions.ts:4647–4774 og 6496–6512, lib/receipts/financial-event-materialization.ts:210–249,279–305. Ein INVOICE tenging fyrir CHARGE, CREDIT_NOTE fyrir neikvætt CREDIT, greiðsluáætlun sérleið. ORGANIZATION aðeins ótvírætt. lib/financial-reconciliation/event-candidates.ts:82–124 takmarkar almennu pörunina við CHARGE/CREDIT, ekki ANNUAL_ASSESSMENT. app/banki/actions.ts:355,400,512 geymir staðfestingu og ráðstöfun. BOK-01/02 voru opin skv. afhendingu 13.12. línu 54 og vinnulóg línum 372–373. BÓKÞ nýtir lokasögu en confirmed-rules.ts:66–84,140–151 gerir ráð fyrir jákvæðum vörum og kostnaði. Ekkert tilefni til að færa skattauppgjör sem kaup.
- Minnsta næsta breyting, óframkvæmd: bæta hreinsuðum tilvikum fyrst, nota núverandi PDF-hnit, merkingar og reiknipróf fyrir afmarkaðar gerðir fyrir almenna innkaupatúlkun. Varðveita aðskilda aðila, númer, dagahlutverk, afborgunarröð, höfuðstól, verðbætur höfuðstóls, vexti, verðbætur vaxta, gjöld og stöðu utan greiðslusummu. Flytja sannanleg gögn í núverandi greint skjal og nota staðfestar fyrirtækjatengingar og samhljóða lokasögu eftir hlutverki. Sérstök aðgreining álagningar, gjaldaliða, seðils, kredits og raunuppgjörs áður en atburður er stofnaður. Vafi bíður bókara. Engin sjálfvirk greiðsla, rekstrarályktun eða endurbókun kostnaðar.
- Aðeins vinnulógur uppfærður. Engin virkniþróun, endurprófun, ný rannsókn á fyrri kvittanasögu, AI-köll, migration, commit eða push.
- Mæld lota 07:36:17–07:42:56 UTC, 399 sekúndur.

## 17.12.2026 — LES-06 · Lánagreiðslur og skattaskjöl í venjulegum lestri

- Staðbundið á main 799a0d3. Fyrri rannsókn nýtt beint. Fyrst hreinsuð dæmi í lib/receipts/fixtures/les06.ts. Engin tenging við Production, raungögn, AI-köll, breyting á skema, migration, commit eða push. Fyrri ócommituð vinna varðveitt.
- app/actions/receiptActions.ts velur lib/receipts/reading/financial.ts á undan almennri innkaupatúlkun. Les eina textasíðu, geymir LES-06-v1, frumheiti og línunúmer, prentuð gildi og frávik í canonicalExtraction.financialEvidence. Aðskilur lánveitanda og innheimtu, skuldabréfsdag og seðilsdag, lánsnúmer og innheimtubréf, gjalddaga og afborgunarröð. Prófar summu sex greiðsluliða án eftirstöðva. Nýtir loanInfo, staðfesta tengingu og eldri afborgunarauðkenningu. Engin ályktun um rekstur eða bankagreiðslu. Aðeins sundurliðuð, samhljóða áætlun með sjálfstæðum gjalddögum fer í paymentSchedule.
- financial-booking.ts og financial-entries.ts nýta DocumentEntityLink og staðfestar lokabókanir sama fyrirtækis. Sannprófun BOOK_RECEIPT og efnisútgáfu samnýtt með historical-accounting-decisions.ts. Öruggt hlutverk og virkur lykill þurfa að liggja fyrir. Ósamhljóða val, óþekkt tenging eða óviss sundurliðun fær enga ágiskun. Sjálfvirk innkaupatillaga á ekki við. Endurlestur ver vinnu bókara. Fyrirliggjandi yfirferð og fyrirtækjalæsing notuð fyrir FinancialEvent. Engin sjálfvirk bókun eða afstemming.
- Próffyrirtæki 23, LES-06 · Gervigögn, AI OFF. Eingöngu tilbúnar heimildir í staðbundnum prófgrunni, tvær innfluttar gervilokabókanir (67 og 68) og prófkrafa SK-120. Engin raunbókun eða sérstök bókhaldsregla. Staðbundinn Edge fór um innskráningu, PDF-móttöku og venjulegan lestur. Öll 12 prófskjöl 69–80 með núll AI-köll. Vistun staðfest með opnun skjala eftir lestur og samanburði vistaðra lína. Prófunarhjálparskrár og PDF utan Git.
- Skjal 75 (afborgun 6/24) sýnir 8810 debet 10.000, 6220 debet 500 og 90, 6210 debet 900, 6230 debet 20 og 10. Samtals 11.520, eftirstöðvar 200.000 utan greiðslu. Kredit 0, bíður bókara. 69 og 70 sýna afborganir 4 og 5, sú síðari án verðbóta (10.930). 74 tvítekur 69 með breyttu innheimtubréfi, merkt tvítekið án tillögu. 73 óþekktur lánveitandi, REVIEW án lína. Eldri prófunarlestrar 69–74 eru frá því áður en lánaseðlar fengu endanlegt documentType PAYMENT_NOTICE.
- Skjal 80 óyfirfarið, 8820 debet 5.000 og 6110 debet 750 á móti 8830 kredit 5.750. „Merkja yfirfarið“ prófað á 71 og 77. Fyrir yfirferð enginn nýr PRIMARY. Eftir yfirferð CHARGE SK-121 +5.750 og CREDIT KR-94 −4.600 með CORRECTION við SK-120. 77 snýr við 4.000 og 600 á móti 4.600. Ekkert bókunarnúmer. 72 fékk enga tillögu án fyrri staðfestrar kröfu við lestur.
- Fyrsta móttaka rofnaði í endurhleðslu þróunarþjóns. Endurheimt eftir skráagátsummum. Fyrri seðill 76 var merktur sem tvítekning eldri frumkröfu og tengdist ekki. Lagfært með athugun á PRIMARY uppruna og aðgreiningu stuðningstengingar frá bókun. 78 og 79 staðfest SUPPORTING við SK-121 og SK-120 án bókunarlína. 79 jafnframt rétt merkt endurtekið eintak 76. Eldri gögn voru ekki endurskrifuð.
- Mörk: Ein textasíða og skýr línuheiti. Ekki staðfest á raunskjölum morgunsins, myndskönnunum eða flóknum dálkasniðum. Lán krefst ótvíræðrar staðfestrar tengingar, nafns, númers, gjalddaga og raðar. Skattaskjöl þurfa ótvírætt skráð fyrirtækjaauðkenni útgefanda eftir nafni í viðkomandi bókhaldi. Endurnýting byggist á merkingu eldri línutexta og tengdum heimildum. Nýjar tengingar endurmeta ekki sjálfkrafa eldri lestur. Álagningaráætlun, VSK, endurgreiðsla og greiðslustaðfesting prófuð í sjálfvirkum prófum, ekki öll í vafra.
- Fast útgáfuferli node scripts/receipts/test-reading.cjs 167/167 (159 eldri og 8 ný). Prófanir á vali lesara og yfirferð nýta nýju föllin eða staðgengla þeirra. Fyrri prófskilyrði héldust. Afmarkað ESLint á nýju skránum og historical-accounting-decisions.ts stóðst. git diff --check án villu.
- Lokasmíð í einangruðu eintaki með óvirkum ytri gagnatengingum stóðst (npm run build, Prisma generate, Next.js, TypeScript). Eftir gerðavillu í athugun á eldri kröfu var Array.isArray bætt við og lokapróf og smíð keyrð aftur. Vafrapróf tenginga fór fram rétt áður en þessari gerðarvörn var bætt við. DEP0190 viðvörun úr staðbundnu smíðahjálparskjali.
- Mældur liðinn tími 07:49:11–08:04:47 UTC að síðasta staðfesta skrifstíma fyrir rof og 11:34:22–12:29:01 UTC eftir endurræsingu. Samtals 01:10:15 (4215 sekúndur), með bið eftir heimildum og keyrslum, án hlés milli lota.

### 17.12.2026 — LES-06 · Eigandaprófun og sýnileg tvítekning

- Eigandi samþykkti sýnilega virkni á gerviskjölum 75, 80, 78, 77, 70 og 73. Á 74 sáust engar línur, viðvörun fór fram hjá eiganda og „Reikningslykil vantar?“ gaf ranga vísbendingu.
- Afmörkuð staðbundin BEGIN READ ONLY, transaction_read_only=on, ROLLBACK í próffyrirtæki 23. 74/108 vísar á 69/103 með duplicateMarkedAt og duplicateOfDocumentId. Sama lán 880012, afborgun 4, gjalddagi 01.10.2026, 11.520 kr., bréf B-407 og B-403. Fyrra skjal með sex tillögulínum, endurtekning án lína. Bæði óyfirfarin og óbókuð. Vörn staðfest með kóðalestri í app/actions/receiptActions.ts við 7862, 8109 og 8144. Merking stöðvar bókun og lokaskilyrði krefjast þess að henni hafi verið aflétt. Engin tilraun til bókunar.
- app/fylgiskjol/[id]/page.tsx sýnir fyrirliggjandi tvíritstexta í haus og vísar þeim sem hafa bókunarheimild að fyrirliggjandi samanburði og afgreiðslu. Felur lykilábendingu og almenn skilaboð um að merkja fyrst yfirfarið á tvíriti. Engin breyting á heimildum eða tvíbókunarvörn.
- Þekktur birtingargalli, óleystur og utan lotunnar. Yfirferðarspjaldið getur sýnt „Engar bókunarlínur enn“ þótt tillögur sjáist í bókunarritli. Þetta þarf að skoða sérstaklega í ReceiptReviewSourceViewer. Á 74 er línufjöldinn í raun núll.
- Útgáfugrunnur 799a0d37cd643cde1875ea38c7915d931c9d3ddd. 12 skrár, 7 breyttar og 5 nýjar, með eldri óstiguðum færslum sama vinnulógs. Afmarkaður listi, SHA-256 og breytingaskrá í .scratch/owner16/les06-release utan Git. Engin PDF, prófaðgangar eða uppsetning prófgrunns í pakka. Staging, commit, push og Production bíða samþykkis.
- 167/167 próf, TypeScript og einangruð heildarsmíð stóðust. Edge með AI OFF staðfesti viðvörun á fyrsta skjá, tengil í samanburð við 69 og enga lykilábendingu á 74. Engin tvíritsviðvörun á 75. Mæld lota 12:49:38–13:01:53 UTC, samtals 00:12:15 með bið.

### 18.12.2026 — LES-06 · staðbundið Git-commit
- Samþykktar 12 skrár úr files.txt á main. Foreldri 799a0d37cd643cde1875ea38c7915d931c9d3ddd, eitt commit 3915a79a03d9a9b985a37b70d2bcc6969d2f228e kl. 07:05:33 UTC. 7 breyttar, 5 nýjar, +558/−21. ZIP, SHA-256 12/12 og samanburður við samþykkta breytingaskrá eftir skrá stóðust. SHA-256 Git-diffs fyrir og eftir commit c05badbf5de7adca32b06d916837e7f0495954b97ded0bf7946da2af21dfa9fd. Stigað diff sýndi auða lokalínu í les06.ts í fixtures og financial-entries.ts. Óbreytt til samræmis við samþykktar gátsummur.
- Eigandaprófun 75, 80, 78, 77, 70 og 73 stóðst. Athugasemd eiganda við 74 leiddi til sýnilegrar tvíritsviðvörunar, staðfest í Edge. Birtingargalli yfirferðarspjalds áfram opinn. Óbreyttur kóði, fyrri 167/167, TypeScript og smíð ekki endurtekin.
- main einu commiti á undan staðbundinni origin/main tilvísun. Index tómt. Óskyldar óraktar skrár varðveittar. Þessi lokafærsla er óstiguð. Engin migration, push eða Production-aðgerð.
- Upphaf 17.12. kl. 13:03:04 UTC. Kerfisheimild fyrir staging beið yfir nótt. Mæld lokastaðfesting og commit 18.12. kl. 07:04:37–07:06:01 UTC, 84 sekúndur með bið. Virkur tími fyrir næturhlé ekki aðskiljanlegur frá bið með vissu.

### 18.12.2026 — LES-06 · GitHub main og Vercel Preview

- Fyrir push staðfesti innskráð Vercel-stjórnborð í Chrome að Production Branch Tracking er utgafa/samstaeda-forskodun-20261106. Auto-assign Custom Production Domains óvirkt og handvirkt Promote nauðsynlegt. Skrifvarin API-fyrirspurn hafði skilað 403.
- Eftir samþykki eiganda var aðeins refs/heads/main sent án force og án taga. Git ls-remote fyrir og eftir staðfesti fast-forward úr 799a0d37cd643cde1875ea38c7915d931c9d3ddd í [3915a79a03d9a9b985a37b70d2bcc6969d2f228e](https://github.com/bennitir/GREITT-Workspace/commit/3915a79a03d9a9b985a37b70d2bcc6969d2f228e). Staðfest á GitHub kl. 07:17:15 UTC.
- [Vercel GLXRBEpF5UebvXCMrCsC8tiEW8ac](https://vercel.com/glo-e-ggt/greitt-workspace/GLXRBEpF5UebvXCMrCsC8tiEW8ac) Preview READY á main kl. 07:17:51 UTC með sama fulla Git SHA.
- Eftir push staðfest [BÓKÞ-02 Hxy8hyXwekYuL2pQRhnLqdYpyXh9](https://vercel.com/glo-e-ggt/greitt-workspace/Hxy8hyXwekYuL2pQRhnLqdYpyXh9) Production Ready og Current á www.gloggt.is með commit 799a0d37cd643cde1875ea38c7915d931c9d3ddd. Varðveitt fyrir afturhvarf. Engar stillingabreytingar, migrations, þróun eða endurtekin próf. Production-smíð LES-06 og Promote bíða sérstaks samþykkis.
- Mæld lota 07:09:49–07:19:04 UTC, samtals 00:09:15 með bið.

### 18.12.2026 — LES-06 · Production-smíð bíður auðkenningar
- Eigandi samþykkti smíð án lénatengingar eða Promote. Staðfest Preview GLXRBEpF5UebvXCMrCsC8tiEW8ac READY og GitHub-tengill á 3915a79a03d9a9b985a37b70d2bcc6969d2f228e. Smíðarskipun prisma generate og next build.
- Vercel sýndi óvirka sjálfvirka lénatengingu við val á Production í Redeploy. Engin ný smíð sást eftir endurhleðslu útgáfulista. Við endurtekningu úr útgáfuyfirliti birtist Verify Your Identity og beiðni um auðkenningu eiganda. Nýtt auðkenni og READY óstaðfest. Athuga útgáfulista áður en reynt er aftur.
- BÓKÞ-02 Hxy8hyXwekYuL2pQRhnLqdYpyXh9, commit 799a0d3, áfram síðasta staðfesta Production-útgáfa og afturhvarfsmöguleiki. Staðfesta www.gloggt.is aftur eftir smíð. Engin migration, stillingabreyting eða Promote.
- Mæld lota 07:21:48–07:25:24 UTC, 00:03:36 fram að auðkenningarhléi.

### 18.12.2026 — LES-06 · Production-smíð staðfest eftir auðkenningu
- Skrifvarin staðfesting í Vercel. [EB7Z11KFTnMGD2W2KZjaoDRZP5fm](https://vercel.com/glo-e-ggt/greitt-workspace/EB7Z11KFTnMGD2W2KZjaoDRZP5fm) úr Preview GLXRBEpF5UebvXCMrCsC8tiEW8ac, Production Ready og Staged. Git-tengill á 3915a79a03d9a9b985a37b70d2bcc6969d2f228e. Smíð 1 mín. 38 sek. Assigning Custom Domains Skipped.
- [BÓKÞ-02 Hxy8hyXwekYuL2pQRhnLqdYpyXh9](https://vercel.com/glo-e-ggt/greitt-workspace/Hxy8hyXwekYuL2pQRhnLqdYpyXh9) áfram Production Ready og Current á www.gloggt.is, commit 799a0d37cd643cde1875ea38c7915d931c9d3ddd. Varðveitt fyrir afturhvarf. Engin endursmíð, migration, stillingabreyting eða Promote. Virkjun bíður sérstaks samþykkis.
- Staðfesting 07:34:23–07:35:43 UTC, 80 sekúndur. Með fyrri 216 sekúndum samtals 296 sekúndur án auðkenningarhlés.

### 18.12.2026 — LES-06 · virk á www.gloggt.is

- Eftir sérstakt samþykki eiganda staðfesti ég Production Ready og Staged og Git-tengil á 3915a79a03d9a9b985a37b70d2bcc6969d2f228e. Kl. 07:38:01 UTC valdi ég Promote á [EB7Z11KFTnMGD2W2KZjaoDRZP5fm](https://vercel.com/glo-e-ggt/greitt-workspace/EB7Z11KFTnMGD2W2KZjaoDRZP5fm). Vercel svaraði Deployment promoted. Eftir endurhleðslu kl. 07:38:19 UTC staðfesti ég Ready, Production og Current á www.gloggt.is fyrir sama SHA. Nákvæm sekúnda umferðarskipta óstaðfest.
- HTTPS í aðskildum vafra, forsíða vísaði á /innskraning. GLÖGGT, Netfang, Lykilorð, Skrá inn og Gleymt lykilorð birtust. Sýna og fela tómt lykilorð virkaði. Engin innskráning eða prófun á raunbókhaldi.
- Vercel Runtime Logs fyrir þetta deployment síðustu 30 mínútur eftir uppfærslu sýndu 0 Error, 0 Fatal og 0 Warning. Engar samsvarandi keyrslufærslur voru komnar. CDN Requests fyrir sömu útgáfu staðfestu 307 á /, 200 á /innskraning, 200 á þremur JavaScript-skrám og 304 á tveimur beiðnum um sw.js. Engin 4xx eða 5xx í þessum sjö beiðnum.
- [BÓKÞ-02 Hxy8hyXwekYuL2pQRhnLqdYpyXh9](https://vercel.com/glo-e-ggt/greitt-workspace/Hxy8hyXwekYuL2pQRhnLqdYpyXh9), commit 799a0d37cd643cde1875ea38c7915d931c9d3ddd, staðfest Production Ready eftir virkjun og varðveitt fyrir afturhvarf. Engin migration, stillingabreyting, breyting á raunbókhaldi eða smíð. Eigandi tekur við raunprófun með AI OFF.
- Mæld lota 07:37:23–07:41:24 UTC, samtals 00:04:01.

### 18.12.2026 — Grundvallarregla eiganda um fjárhagsgögn og rekstrartengsl

- Frá og með þessari ákvörðun gildir um öll fjárhagsskjöl að rekstrartengsl eru flokkunaratriði. Lesa skal alla fjárhagsliði, sundurliða og varðveita með uppruna og óvissu óháð rekstri, einkafjármálum eða óákveðinni flokkun. Þetta nær til eigna, skulda, afborgana, vaxta, verðbóta og gjalda. Upplýsingar skulu geta fylgt viðeigandi kennitölu og nýst í Innsýn óháð gjaldfærslu. Fyrirtækjaeinangrun, persónuvernd og aðgangsheimildir óbreyttar. GLÖGGT aðstoðar og bendir á ósamræmi. Bókari ræður endanlegri bókhaldsmeðferð. Engin sjálfvirk bókun.
- Skráð í AGENTS.md og arkitektúr LES-01, LES-04 og Innsýnar. Eldri skilyrði um staðfestingu rekstrartengsla fyrir bókun mega ekki takmarka lestur eða varðveislu.
- Opið lestrarvandamál LES-06. Eigandi staðfesti ófullnægjandi sundurliðun greiðsluseðils að fjárhæð 209.514 kr. í raunprófun. Orsök og einstaka liði sem vantar á eftir að staðfesta. Meta skal sundurliðun sjálfstætt óháð rekstrarflokkun.
- Skjölun eingöngu. Engin breyting á keyrslu, bókhaldi eða Production. Lota 07:49:24–07:50:31 UTC.

### 18.12.2026 — LES-06.1 · Lestur og varðveisla óháð rekstrartengslum

- Haldið áfram á ócommituðum breytingum. Í hreinsaðri endurgerð vantaði 474 kr. gjald í sundurliðun LES-06. Sameiginlegur lesari þekkir nú samsett gjaldheiti, línuskipti, krónumerkingar og eftirstöðvar með verðbótum. Engin auðkenning tiltekins lánveitanda. Frumskjalið sjálft var ekki prófað og nákvæm uppsetning þess er óstaðfest.
- Nafnverð 39.009 + verðbætur 326 + vextir 168.300 + verðbætur vaxta 1.405 + gjald 474 = 209.514 kr. Eftirstöðvar 51.386.522 kr. aðskildar. Afborgun 1 af 480, gjalddagi 01.12.2026. Aðskilin lánveitandi og innheimtuaðili, lánsnúmer og innheimtubréf. Dagsetning skuldabréfs fyllir ekki út dagsetningu seðils. Án dagsetningar seðils fer skjalið í yfirferð þótt summa stemmi.
- Lesnir fjárhagsliðir varðveitast í fyrirliggjandi InsightFact með tengingu við heimild innan fyrirtækis í sömu færslu og lestur. Bókari getur einnig valið að varðveita önnur greind skjöl fyrir Innsýn án bókunar. Endurlestur verndar slíka afgreiðslu. Varnir við bókun og tvíritum haldast. Innsýn sýnir allt að 30 nýleg skjöl um eignir og skuldir eða varðveitt án bókunar. Staða samkvæmt skjali er hvorki staðfest greiðsla né samanlögð núverandi skuldastaða.
- Staðbundin Edge-prófun í próffyrirtæki 23 með AI OFF. Tvö tilbúin PDF með aðskildum gerviauðkennum fóru um venjulega móttöku og lestur. Staðfest 18 færslur í Innsýn fyrir hvort skjal, þar með taldir allir fimm liðir. Skjal 81 varðveitt með „Varðveita fyrir Innsýn – ekki bóka“, endurhlaðið og staðfest í Innsýn. Skjal 82 bíður yfirferðar. Engin bókunarnúmer, bókunarlínur eða tengingar við fjárhagsatburði. AI-teljarar 0 fyrir og eftir.
- Öll 169 próf stóðust með node scripts/receipts/test-reading.cjs. Fyrri 167 varðveitt og tvö ný próf fyrir PDF-sundurliðun og varðveislu við línuskipti og krónuósamræmi. Venjulegt AI OFF próf nær líka yfir nýja dæmið. TypeScript án úttaks stóðst.
- Afmarkað ESLint á sjö skrám og einangruð staðbundin heildarsmíð stóðust. Node gaf DEP0190 viðvörun um shell í staðbundnu smíðuskriftunni. Engin Production-tenging, migration, staging, commit eða push. Mældir lotugluggar 07:58:51–08:00:44 og 11:47:00–12:09:06 UTC, samtals 00:23:59 með bið eftir heimildum og keyrslum, án kvótahlés.

### 18.12.2026 — LES-06.1 · Leiðrétting eftir eigandaprófun skjals 82

- Eigandi benti á að varðveisla án bókunar væri orðin eina raunhæfa afgreiðslan. Skjal 82 hafði REVIEW vegna óstaðfestrar dagsetningar seðils. Ritillinn var bundinn við BOOKABLE og LES-06 krafðist jafnframt umhverfisstaðfestingar fyrir lán almennt. Þetta hindraði bókara í að fylla sjálfan út það sem vantaði.
- Einstaklingsrekstur og félög nota sama bókhaldsferli. Óstaðfest rekstrartengsl mega hvorki útiloka venjulegan bókunarritil né hindra val lykla, leiðréttingu, yfirferð eða bókun viðeigandi skjals. Bókari ræður bókuninni. Sá sem annast ársuppgjör metur endanlega rekstrartengsl og skattalega meðferð. Innsýn nýtir lesin gögn samhliða bókun. Varðveisla án bókunar er valfrjáls. Aðgangsheimildir, rétt kennitala, tvítekningarvarnir og kröfur um gildar bókanir halda gildi sínu. Uppfært í AGENTS.md og arkitektúr LES-01, LES-04 og Innsýnar.
- Núverandi ritill opnast einnig fyrir viðeigandi skjöl í yfirferð og Innsýn. Samræmd sundurliðun láns getur fyllt óvistuð drög ef engar línur eru vistaðar. Engin fyrirframákvörðun um lykil, greiðslu eða skattalega meðferð. Bókari getur breytt texta og fjárhæðum, valið lykla og vistað. Vistun krefst réttra heimilda, ný drög verða að passa við útgáfu skjalsins. Bókun krefst áfram yfirferðar. Sjálfstæðar varnir um aðild, fyrri kröfur, fylgigögn og tvírit haldast. Eldri sjálfvirkar rekstrarspurningar LES vegna lána eru aðgreindar frá raunverulegum auðkennamisræmum.
- Edge í próffyrirtæki 23 með AI OFF. Skjal 82 óbreytt í grunni. Staðfest fimm debetliðir og mótlína 209.514 kr. í óvistuðum drögum. Yfirferðarspjald sýnir drög og rétt stöðuskilaboð um Innsýn. Varðveisla án bókunar er valfrjáls.
- Á sérstöku gerviskjali 83 voru sex línur vistaðar með prufulyklum og tilbúinni dagsetningu. Handvirk textaleiðrétting hélst eftir endurhleðslu. „Merkja yfirfarið“ staðfesti rétta útgáfu og „Bóka fylgiskjal“ birtist. Allar 18 lesnar Innsýn-færslur héldust. Ekkert bókunarnúmer, engin fjárhagsatburðatenging eða AI-kall. Prófið staðfestir vinnuferlið fram að bókun. Það staðfestir hvorki faglegt lyklaval né lokabókun.
- Fyrsta heildarkeyrsla kallaði á að uppfæra prófunarumhverfi fyrir ný föll og breytur. Eftir að það var gert stóðust öll 170 próf með node scripts/receipts/test-reading.cjs. TypeScript, git diff --check, endurtekin vafraathugun og einangruð heildarsmíð stóðust. Sama DEP0190 viðvörun vegna staðbundinnar smíðuskriftu. Engin Production-tenging, migration, staging, commit eða push.
- Mæld lota 12:22:20–12:42:38 UTC, samtals 00:20:18 með bið eftir heimildum og keyrslum.

### 18.12.2026 — LES-06.1 · Vistun eftir eigandaprófun skjals 82

- Staðfest í opnum Chrome-flipa að eitt bil fremst í dagsetningarreit varð til þess að ströng sniðprófun skilaði tómri innri dagsetningu. Græn skilaboð byggðust eingöngu á lyklum og jafnvægi. Yfirferð beið vistaðra lína.
- Sameiginlegur ritill fjarlægir bil við jaðra, sannreynir almanaksdag og notar sama gildi fyrir skilaboð, vistun og dagatal. Gjalddagi var aðeins í lestrargögnum. Nú er afdráttarlaus lesinn gjalddagi sýndur sem valfrjáls tillaga þegar dagsetningu vantar. Bókari getur valið hana eða skráð aðra dagsetningu.
- Staðbundið AI OFF. Edge á gerviskjali 84 staðfesti tillögu, óvirka vistun á 31.02.2026, handvirka breytingu og vistun sex lína með bili fremst í dagsetningu. Eftir endurhleðslu var yfirferð virk og tókst. 18 Innsýn-færslur, engin bókun, AI-teljarar núll. 171/171 próf og TypeScript stóðust.
- Uppfærsla prófunarsíðunnar tæmdi óvistaða reiti. Endurheimti dagsetningu og alla sex fyrri lykla í opnum Chrome-flipa skjals 82, staðfesti virkan vistunarhnapp og lét eiganda eftir að vista og yfirfara. Engin migration, Production-breyting, commit eða push.
- Lota 13:56:06–14:21:29 UTC, 00:25:23 með bið eftir heimildum og keyrslum.

### 18.12.2026 — LES-06.1 · Þróunarhlé og útgáfuundirbúningur

- Eigandaprófun skjals 82 staðfesti handvirkt val sex reikningslykla og jafnvægi við 209.514 kr. en stóðst ekki vistun. Eftir leiðréttingu staðfesti þróunaraðili virkan vistunarhnapp í opnum flipa og vistun og yfirferð á sérstöku staðbundnu skjali. Eigandi hefur ekki staðfest vistun, yfirferð eða lokabókun á skjali 82 eftir leiðréttingu. Raunlestur upprunalegs greiðsluseðils í nýrri útgáfu og endanleg bókun eru óstaðfest.
- Fyrirliggjandi 171/171 próf, TypeScript og vafraprófun með AI OFF. Síðasta heildarsmíð var fyrir síðustu dagsetningarleiðréttingu. Engin endurtekning eða ný prófunarskjöl við lokafrágang. Frekari lagfæringar byggist á raunverulegri notkun.
- Staðbundinn Git-pakki á grunni 3915a79. Afmarkaðar 20 skrár með reglum, vinnulóg, hönnun, kóða og prófum. Engin breyting á gagnasniði Prisma eða þörf á migration. Óleyst eldri migration-saga látin óbreytt.
- Eftir heimild fyrir push skal staðfesta Vercel-grein, óvirka sjálfvirka lénatengingu og grunncommit á GitHub. Senda aðeins samþykkt SHA á main án force, staðfesta sama SHA og Preview READY. Production-smíð úr sama SHA án lénatengingar og staðfesting á READY og Staged fyrir handvirkt Promote. Staðfesta þáverandi virka útgáfu fyrir afturhvarf. Síðast staðfest LES-06 EB7Z11KFTnMGD2W2KZjaoDRZP5fm. Engin virkjun án samþykkis eiganda. Eftir virkjun skal staðfesta www.gloggt.is, HTTPS, innskráningarsíðu og keyrsluvillur.

## LES-07 — 19.12.2026 — Greiðsludrög og stöður láns
- Vinnutími 12:42:04–12:47:29 UTC, 5 mín. 25 sek. Grunnur main 242da89. Engin sviðsetning, commit, push, AI-köll, gagnagrunnsaðgerð eða Production-tenging.
- Eigandi greindi frá heild án dags og lína. Endurgerð staðfesti að merkingar og formerki féllu út og afborgunartalning var ranglega meðhöndluð sem greiðsluáætlun. Kaflar aðgreindir, stöður og útgáfudagur varðveitt sér. Gjalddagi valfrjáls. Óstaðfest lánsnúmer leyfir stemmandi drög í yfirferð án sjálfvirkrar tengingar eða bókunar.
- Breytt í lib/receipts/reading/financial.ts, booking-draft.ts, les06.test.ts og lib/insight/financial-facts.ts. Uppfærð docs/04-VERKEFNASTADA.md, tæknilogg 01-LESTRARVEL og 03-BOKUNARKERFI, 02-FYLGISKJOL/sidur/fylgiskjol--id.md og þessi vinnulóg. Fyrri skjalaendurskipulagning varðveitt.
- Aðeins LES-07 próf, féll fyrst og stóðst síðan 1/1. Endurgerð lýstra liða í minni með JSON gaf fimm debetlínur og eina kreditlínu, jafnvægi og aðskildar stöður. Engin frumgögn í prófi. Næst þarf að staðfesta raunverulegt textalag, birtingu og vistun við heimilaðan endurlestur með AI OFF.

### LES-07.1 — 19.12.2026 — Tóm drög þrátt fyrir fimm rétta liði
- Eigandi heimilaði eingöngu skoðun á sýnilegri greiningu í opnu viðmóti. AI OFF. Engar aðgerðir á skjali. Ósamhljóða auðkenning, gjalddagi á eftir fyrirsögn og texti á eftir afborgunartalningu mynduðu þrjár sjálfstæðar hindranir í initialBookingRows. Óstaðfest lánsnúmer og skjaldagur voru þegar leyfð.
- Grunnur 6c3cc68. Staðbundið breytt lib/receipts/reading/financial.ts, booking-draft.ts, booking-date.ts, les06.test.ts, app/fylgiskjol/[id]/page.tsx og components/DetectedDocumentEntriesEditor.tsx. Aðskilin hlutverk, gjalddagi, talning og stöður. Óvissa um auðkenni getur fylgt stemmandi drögum. Bókari velur dag, lykla og meðferð. Uppfærð tæknilogg 01/03, síðulýsing 02 og verkefnastaða.
- Hreinsuð línuskipan endurskapaði viðvaranirnar. Afmarkað LES-07.1 próf stóðst 1/1, sex línur, aðgreindir dagar og varnir. Git diff --check fyrir kóða stóðst. Eldri söfn ekki keyrð. Engin AI-köll, gagnaskrif í rekstri, migration, commit, push eða útgáfa. Einn endurlestur nauðsynlegur eftir útgáfu. Raunbirting og vistun bíða.
- Mældur tími 14:40:20–14:45:25 UTC, 00:05:05.

### 21.12.2026 — LES-07.1 virk samkvæmt staðfestingu eiganda
- Eigandi framkvæmdi sjálfur Promote á e4097a3011637aef659cdfbeaace609c6f6b85e5 og staðfesti Production í Vercel. Áður staðfest Production-smíð 2D5qzgkT4XP9VnGoWgGY2TXy9A1S. Nákvæm klukkustund virkjunar óstaðfest. Fyrri útgáfa LES-07, 6c3cc68.
- Raunpróf eiganda með AI OFF staðfesti fimm réttar debetlínur og eina kreditlínu í jafnvægi. Engin ályktun um endanlega bókun eða greiðslu. Engin endurtekning virkjunar, smíðar eða prófa.

### 21.12.2026 — Kílómetragjald, staðbundin lagfæring með AI OFF
- Grunnur e4097a3. Samanburður við varðveitt readVerifiedMileageSplit í a89e1d83 staðfesti að þar er unnið úr eldri samantekt fyrir fleiri en eitt ökutæki. Núverandi skattaleið þekkti útgefanda en vantaði tegundaval fyrir gjaldið og túlkun á heild án VSK. Hreinsuð endurgerð gaf null.
- lib/receipts/reading/financial.ts nýtir sameiginlega fjárhagslestur, MILEAGE_FEE-flokkun, tímabil og reiknipróf. lib/receipts/reading/booking-draft.ts skilar óvistuðum línum þegar sundurliðun stenst. Eitt nýtt próf í lib/receipts/reading/les06.test.ts stóðst 1/1. Staðfest í minni með gefnum fjárhæðum, aðskildum dögum og hreinsuðum auðkennum að útreikningur stemmir við heild og drög eru í jafnvægi. Git diff --check á kóða stóðst.
- Tæknilogg 01 og 03, síðulýsing fylgiskjals og verkefnastaða uppfærð. Sýnilegur frumtexti fannst ekki í opnum glugga. Nákvæmt PDF-snið, birting og vistun óstaðfest. Eitt ökutæki í þessari lotu. Engin full smíð, eldri próf, AI-köll, gagnagrunnsbreyting, sjálfvirk bókun, commit, push eða útgáfa.
- Mældur tími 11:02:23–11:08:56 UTC, 00:06:33.

### 21.12.2026 — LES-08 útgáfuundirbúningur frá 11:10:21 UTC
- Prentuð heild, fjórir reitir fyrir Innsýn, lyklaval bókara og vörn gegn innskatti. Afmarkað próf á kílómetragjaldi 1/1 og TypeScript án villu. Engin breyting á raungögnum eða gagnagrunni.
- Vercel staðfesti LES-07.1 e4097a3 Current á www.gloggt.is, tilbúna til afturhvarfs. Production fylgir sérgrein og lénatenging er handvirk. Raunprófun bíður virkjunar.

### 21.12.2026 — LES-08.1
LES-08 10b4a5b staðfest Current á www.gloggt.is í Vercel, AYpWKgXTxmaSzzenGArWyHJgxvQL. Eigandapróf 11:32:18 féll, 0 kr., ófullnægjandi sundurliðun og engin drög þrátt fyrir réttan útgefanda, númer og dagsetningu.
Lagað í sameiginlegum lesara og Innsýn. Hreinsuð línuskipan stóðst 1/1 með prentaðri heild og tveimur ólykluðum línum án innskatts. Ófullnægjandi gögn fóru í yfirferð. Fyrri niðurstaða nýtt án endurkeyrslu. Útgáfuvinna frá 11:38:50 UTC. Eldri fjölskyldu- og ökutækjakóði varðveittur staðbundið undir refs/archive/gloggt/fjolskylda-okutaeki-20261129, án endurheimtar. Sjá [leiðbeiningar](kerfishandbok/01-LESTRARVEL/README.md).

### 21.12.2026 — LES-08.2 staðbundin lagfæring á da1b3be
- Eigandapróf LES-08.1 staðfesti reglulegt gjald en hlutalestur breytingar. Lesari krafðist tímabils og fastrar raðar. Nú les sama leið báðar gerðir, varðveitir prentaðar línur og aðgreinir breytingu frá reglulegum akstri í Innsýn. Fyrri snið og summuvarnir ökutækjasundurliðunar nýtt fyrir allt að 12 ólík bílnúmer.
- financialEntries útilokaði öll kílómetragjöld áður en fyrri bókanir voru metnar. Nýtir nú sannprófaðar lokabókanir viðkomandi fyrirtækis með sama útgefanda og bílnúmeri. Við óvissu velur bókari lykla í drögum. Staða einstakrar eldri bókunar óstaðfest. Engin sjálfvirk bókun eða innskattur.
- Þrjú afmörkuð próf stóðust. Nýtt próf útvíkkað með attachFinancial og hermdri staðfestingu. Hleðsla krafðist fyrst gagnagrunnsstillingar, einangruð í prófi og stóðst án gagnagrunnsaðgangs. TypeScript á sex breyttum skrám án villu. Raunprófun í viðmóti bíður. Sjá docs/kerfishandbok/01-LESTRARVEL/README.md og tæknilogg 01 og 03.
- Vinnutími 12:09:16–12:14:58 UTC (05:42 mín:sek). Engin AI-köll, migration, breyting á raunskjölum, commit, push eða útgáfa.

### 21.12.2026 — LES-08.2 útgáfufrágangur frá 12:50:14 UTC
Grunnur da1b3be. Sex óbreyttar TypeScript-skrár með prófi og fimm skjöl. Fyrri próf og gerðaprófun nýtt án endurkeyrslu. Vercel fylgir sérgrein í Production og krefst handvirkrar virkjunar. Eigandi sér um Promote og raunprófun.

### 21.12.2026 — LES-08.3 · Lokabókanir fjárhagsskjala

LES-08.2 las breytingargjald rétt samkvæmt eiganda. Eldri sambærileg lokabókun hafði staðfesta yfirferð og bókunarsögu. Leit stöðvaðist án útgefandatengingar. Almenna tillöguaðgerðin útilokaði fjárhagsskjöl og ritill sleppti leit við óvistuð fjárhæðardrög. Reglusafnið sýndi eingöngu vörulínureglur. Mismunandi heiti gjaldanna voru ekki orsökin.

Í `app/actions/receiptActions.ts` fara lestur og tillöguaðgerð í `lib/receipts/reading/financial-booking.ts` (attachFinancial og storedFinancialProposal → financialProposal). `lib/receipts/historical-accounting-decisions.ts` sér um financialIssuerId, sourceSelect og verifiedBooking úr BÓKÞ. Nota kennitölu með réttri vartölu úr útgefandareit, skýrt merktri línu útgefanda, seljanda eða kröfuhafa í stakri lestrareiningu eða staðfestri mótaðilatengingu. Nafn, bílnúmer og kennitala kaupanda nægja ekki. Ósamræmi útilokar auðkenningu. Engin krafa um nýja tengingu eða sérreglu.

`lib/receipts/reading/financial-entries.ts` ber saman hlutverk innan sama fyrirtækis. Nýjar kröfur, álagning, launatengd gjöld og VSK-uppgjör þurfa staðfesta sundurliðun, samhljóða virka lykla og jafnvægi. Við kílómetragjald þarf sama bílnúmer fyrir hvern lið, án innskatts. Eldra mileage.plate og nýrra mileage.lines gilda fyrir reglulegt gjald og breytingu. Engin sjálfvirk greiðsla eða bókun. Lán, kredit og fylgigögn halda sérvörnum.

`app/fylgiskjol/[id]/page.tsx` og `components/DetectedDocumentEntriesEditor.tsx` heimila tillöguleit með óbreyttum fjárhæðardrögum kílómetragjalds. Handvirk vinna, endurskoðunarnúmer, yfirferð og tvítekningar halda vörnum. `components/AccountingRuleDetails.tsx` aðgreinir vörulínureglur og lokabókanir. extractionMetadata.financialHistory geymir niðurstöðu, fylgiskjal, skjal, bókunarnúmer og auðkenni staðfestingar. Engin afturvirk uppfærsla eldri gagna.

Afmörkuð staðfesting með gervigögnum og hermdum færslum í `lib/receipts/reading/les06.test.ts` stóðst. Keyrsla með `node --import tsx --test --test-name-pattern='LES-08.3' lib/receipts/reading/les06.test.ts`. Staðfestir báða lykla úr eldri reglulegri bókun á breytingargjald, án útgefandatengingar. Önnur kennitala, annað fyrirtæki, annað bílnúmer, ósamhljóða lyklar og röng staðfesting gefa enga heildartillögu. TypeScript á átta breyttum skrám og git diff --check á kóða staðist. Engin vafra- eða gagnagrunnsprófun. Óstaðfest hvort bæði raunskjöl hafi fullnægjandi auðkenni útgefanda.

Staðbundin breyting eingöngu. Eigandi staðfesti LES-08.2 virka í Production. Engin ný Production-tenging, gagnabreyting, AI-kall, migration, commit eða útgáfa í LES-08.3.
Vinnutími 14:10:03–14:20:16 UTC, 10 mín. 13 sek.

### 22.12.2026 — LES-08.4 · Kennitala útgefanda úr aðilakafla

Eigandapróf LES-08.3 í Production staðfesti réttar fjárhæðir en auða lykla. Skrifvarin athugun á tveimur heimiluðum skjölum staðfesti sama auðkenni í frumtexta og tóma merchantKennitala á báðum stigum. Fjárhagslesarinn skilaði null og LES-08.3 leitaði aðeins að kennitölu með beinni hlutverksmerkingu. ISSUER_UNVERIFIED stöðvaði tillögu áður en leitað var í bókunarsögu.

Í `lib/receipts/reading/layout.ts` nýtir issuerRegistration fyrri identifiers-greiningu, línuröð og vartölu úr `lib/core/kennitala.ts`. Byrja við þekkt nafn útgefanda. Fyrir ómerkt nafn í haus þarf götuheiti og númer, póststað og samskiptaupplýsingar fyrir almenna kennitölulínu í sama afmarkaða kafla. Beint merktur seljandi, útgefandi eða kröfuhafi getur haft kennitölu í næstu línu. Hætta við nýtt hlutverk, rof eða óþekkta línu. Ekki velja fyrstu kennitölu skjals. Ósamhljóða auðkenni eru ekki sameinuð.

`lib/receipts/reading/financial.ts` og `lib/receipts/reading/detailed-reader.ts` skila stöðluðu gildi í merchantKennitala. Fyrirliggjandi vistun í `app/actions/receiptActions.ts` notar gildið í Receipt og AiDetectedDocument. Lánveitandi fær ekki sjálfkrafa auðkenni innheimtuaðila. Fyrri skjöl eru óbreytt.

`lib/receipts/historical-accounting-decisions.ts` vísar financialIssuerId í sömu greiningu. Í `lib/receipts/reading/financial-booking.ts` nota attachFinancial, storedFinancialProposal og financialProposal nafn viðkomandi skjals, auðkenni og varðveittan texta. Við sögulegan samanburð er texti aðeins notaður fyrir eitt skjal á fylgiskjali. Fyrirtækjamörk, staðfest yfirferð, BOOK_RECEIPT, fjárhagslegt hlutverk, bílnúmer, samhljóða virkir lyklar og jafnvægi gilda áfram í BÓKÞ og `lib/receipts/reading/financial-entries.ts`. Engin endurritun eða endurlestur eldri lokabókunar. financialHistory.sources birtist í `components/AccountingRuleDetails.tsx` gegnum `app/fylgiskjol/[id]/page.tsx`. Bókari ræður.

Nýtt afmarkað próf í `lib/receipts/reading/les06.test.ts` stóðst (node --import tsx --test --test-name-pattern=LES-08.4 lib/receipts/reading/les06.test.ts). Aðskilin hermun í minni með staðfestu sniði, fyrri lyklum og fjárhæðum gaf APPLIED, báðar hliðar og tilvísun í eldri bókun. Gerðaskoðun á sex breyttum skrám og receiptActions.ts stóðst. Engin endurkeyrsla fyrri prófasafna. Raunpróf eftir virkjun þarf nýjan lestur breytingarskjalsins sem er í REVIEW. Staðfesta uppruna og báðar hliðar í ritli án sjálfvirkrar bókunar.

Skrifvarin skoðun einskorðaðist við auðkenningu og línuskipan í Supabase. Enginn frumtexti eða raunauðkenni sett í Git. Hermun er ekki staðfesting á keyrslu í Production. AI OFF, engin gagnaskrif í Production, migration, commit eða útgáfa. Mældir vinnukaflar 21.12. kl. 18:46:02–18:51:54 UTC og 22.12. kl. 09:28:17–09:29:52 UTC, samtals að minnsta kosti 00:07:27. Ómælt bil milli athugana er undanskilið.

### 22.12.2026 — BÓKÞ-03 · Staðbundin lagfæring
Eigandapróf sýndi fimm af sex vörum í tillögu. Óþekktur lykill felldi út heila línu og óþekktur mótlykill gat fellt út mótfærslu. Vörudrög fylgja nú frumlínum, óstaðfestir lyklar eru auðir og lesinn VSK varðveittur. Yfirferð ófullgerðra og óstemmandi draga varin á þjóni og í viðmóti. Óvistaðar breytingar stöðva endurbyggingu og yfirferð. Engin sjálfvirk bókun.
Eitt afmarkað próf stóðst, sex vörufjárhæðir á móti 4.128 kr. og óþekkt 2.691 kr. lína varðveitt. TypeScript á fimm skrám og git diff --check á kóða án villna. Engin vafra- eða raunskjalaprófun. Lesari og LES-08.4 auðkenning óbreytt. Engin gagnagrunnsaðgerð, AI-kall, commit eða útgáfa. Nánar í docs/kerfishandbok/03-BOKUNARKERFI/TAEKNILOGG.md og README.md.
Vinnutími 10:29:28–10:40:15 UTC (00:10:47).

### BÓKÞ-04 · 22.12.2026 · Innskattur vörulínu
BÓKÞ-03 raunpróf eiganda stóðst. BÓKÞ-04 bætir afturkræfu innskattsvali við samsvarandi vörulínur. Vörubrúttó skiptist í lesið nettó og innskatt. Aðrir liðir og mótbókun óbreytt. Lyklar úr bókhaldi fyrirtækis. Engin sjálfvirk lokabókun. Afmarkað próf stóðst, 1.437 + 2.170,16 + 520,84 = 4.128 kr. Prófuð endurtenging í minni, afturköllun og varnir. TypeScript á fimm skrám og git diff --check stóðust. Vistun og raunpróf í viðmóti bíða eiganda. Sjá docs/kerfishandbok/03-BOKUNARKERFI/README.md og TAEKNILOGG.md. Vinnutími fyrir útgáfufrágang 00:06:32 frá 12:45:01 UTC.

### LES-09 · 22.12.2026 · Kreditreikningar opinberra gjalda
Bætt við þekkingu á niðurfellingu bifreiðagjalds og skilagjalds í sameiginlegum lesara og tillöguferli. Eitt hreinsað próf stóðst, prentað 21.260 + 900 = 22.160 kr., kreditreikningur −22.160 kr. TypeScript staðfest á átta skrám. Engin endurtekning lestrar raunskjals eða breyting á bókunum. Raunprófun eiganda eftir útgáfu. Sjá docs/kerfishandbok/01-LESTRARVEL/README.md og TAEKNILOGG.md. Vinnutími fram að útgáfufrágangi 00:05:53 frá 13:26:10 UTC.

### LES-09 · Frumtexti og fyrri virkjun 22.12.2026
3946d84 staðfest á www.gloggt.is 13:46:04 UTC. Fyrri lota frá 13:26:10 til virkjunar 00:19:54 með bið. Eftir móttöku hreinsaðs dæmis var „Kröfunúmer kerfis“ tengt við upprunalega kröfu, lesið tímabil með mánaðarheitum og aðskilin ökutækjatafla. Afmarkað próf uppfært vegna nýs sniðs og stóðst. TypeScript á fjórum breyttum skrám án villna. Engin ný tilraun á raunskjali. Síðari lota frá 14:28:58 UTC.

### LES-09.1 · 22.12.2026 · Ökutækjagjöld
Sameiginlegur fjármálalesari, Innsýn og ritill aðgreina gjöld 18.610, innborgun/skuldajöfnun −18.610 og 0 kr. til greiðslu. Bókunardrög 756 + 17.854 á móti 18.610. Enginn innskattur. Aðeins heimild úr sannprófaðri lokabókun getur gefið lykla. Engin sjálfvirk afstemming eða bókun. Eitt hreinsað próf og TypeScript á níu skrám stóðust. Sjá docs/kerfishandbok/01-LESTRARVEL/README.md og TAEKNILOGG.md. Tími fyrir frágang 00:04:38 frá 18:42:01 UTC.
