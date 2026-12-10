# GLÖGGT — Verkskýrsla og afhending
**08.–09.12.2026 · Staða 09.12.2026 kl. 10:49 að íslenskum tíma**

**LESIÐ FYRST Í NÆSTA SPJALLI OG ÁÐUR EN CODEX/COPILOT HEFUR NÝJA VINNU.**

Tekur við af `docs/afhending/GLOGGT-AFHENDING-2026-12-07.md` (lok vinnudags 07.12.). Eldri skýrsla skal varðveitt óbreytt. Fyrirhuguð vistun þessarar skýrslu: `C:\GLÖGGT\docs\afhending\GLOGGT-AFHENDING-2026-12-09.md`. Canonical vinnulógur er `docs/GLÖGGT-VINNULOG.md` — ekki hinar samnefndu skrárnar í docs. Þessi afhending er samantekt og framhaldsstýring, ekki heimild til sjálfvirkrar kóðunar allra verkefna.

## 1. Stjórnendayfirlit — það mikilvægasta

- VSK-skýrslu Sturlu fyrir september–október 2026 hefur verið skilað samkvæmt eiganda. Til greiðslu 294.926 kr.; mismunur 0 kr. Greiðsla ekki staðfest. Ekki skila aftur.
- UI-01 (sýnileg aðgerðasvörun) og OCR-01 (einstaklings- og hóplestur) eru virk í Production. Raunpróf OCR-01 stóðst hjá Sturlu.
- AI-01 er einnig virkt í Production, commit `e433526`. Það lækkaði inntakstoken um 26% en leysti EKKI sjálfstæðan lestur raunverulegra Olís-kvittana. Tvær kvittanir þurftu enn AI. AI-kostnaður dagsins síðast sýndur 67,18 kr. fyrir 6 köll.
- **Næsti forgangur er AI-02: raunveruleg stjórn eiganda/bókara á AI-notkun við fylgiskjalavinnslu, ásamt sýnilegum ástæðum þess að hefðbundinn lestur dugar ekki.** Ekki enn ein kostnaðarfínstilling án stjórnunar. Eigandi vill geta slökkt á AI á meðan lestrarvélin er þróuð.
- 13 raunverulegar Olís-PDF-kvittanir og sex ZIP-möppur með kóða/docs liggja fyrir. PDF-textalagið er læsilegt og fjárhæðir sannreynanlegar án AI. Núverandi POS-lesari túlkar dálkana ekki rétt. Þetta er skýrt, afmarkað þróunardæmi, ekki þörf á öflugra AI.
- 29 ólesin PDF-skjöl hjá Sturlu bíða. **Ekki keyra allan hópinn eða endurlesa eldri skjöl á meðan AI-stýringin vantar.** Eigandi getur þó valið handvirka vinnu eftir þörfum.
- Excel-yfirlit BYKO og kílómetragjalds eiga að varðveitast sem stoðgögn, ekki tvíbókast með PDF. Tryggingayfirlit Sjóvá er hins vegar raunveruleg heimild fyrir vinnslu. Færslur úr Excel eru enn fyrir á listanum „Þarf nánari skoðun“.
- Einstaklingsrekstur Sturlu er ekki ehf. Við vinnum nákvæmlega með þau rekstrargögn sem afhent eru en eltum ekki einkalíf. Endurskoðandi hans klárar opinbert ársuppgjör. GLÖGGT gerir sjálfstætt samanburðaruppgjör til lærdóms, ekki í stað hans.
- Notkunarmörk: Codex/Astra sýndi endurstillingu 12:52 þann 09.12.; Copilot sýndi 100% innifaldar inneignir notaðar kl. 10:22; ChatGPT sýndi „Notkunarheimild uppurin“ kl. 10:49. Ekki kaupa viðbót eða áskrift án sérstakrar ákvörðunar. Nýtt spjall eitt tryggir ekki endurstillingu kvóta.

## 2. Sönnunarstaða og Git/Production

Heimildir: fyrri afhending 07.12., canonical vinnulógur úr `docs(20261209-103028).zip`, Copilot/Codex verklokatextar, skjámyndir eiganda, innsend skjöl og yfirferð kóðaeintaka. Ekki er lifandi Git-, Vercel-, Supabase- eða Windows-aðgangur í þessu spjalli. ZIP er skyndimynd, ekki sjálfstæð staðfesting á nýjasta HEAD. Ekki fullyrða að aðgerð hafi verið framkvæmd eingöngu vegna fyrirmæla í spjalli.

| Commit | Verk | Staða |
|---|---|---|
| `67e03a6` | Hópfrestun Excel | Fyrri Production, staðfest 08.12. |
| `e9acba1` | Morgunfrágangur og VSK-staðfesting | main samræmd 08.12. samkvæmt verklokum |
| `726a16d` | UI-01 | Production 08.12., smíð 2:02 |
| `4c49f55` | UI-01 skjölun | main/origin og UI-grein samræmd |
| `3cc23ab` | OCR-01 hóplestur | Push á `codex/ocr-01-batch-reading` |
| `fae1fba` | Próf með raunverulega vistaðri lestrarniðurstöðu | OCR-grein, fyrri gervigagnaleiðrétting |
| `ea3bab3` | Ófullkomin lestrarfærsla aftur í ólesna röð | Production 09.12., smíð 1:48; síðar leyst af AI-01 |
| `0708dd9` | OCR-01 Production-verklok | main, origin/main og OCR-grein samræmd, staðfest í Copilot-loggi |
| `e433526` | AI-01: reduce unnecessary AI receipt analysis | Push á `codex/ai-01-reading-cost`; **virk Production 09.12.**, smíð 1:53 |

**Síðasta staðfesta Git-staða:** AI-01 grein hreint á `e433526`, remote sama commit, samkvæmt verklokasvari kl. 10:00. Main síðast staðfest `0708dd9` (ekki fullyrða samræmi við AI-01 enn). Enginn sérstakur skjölunarcommit vegna AI-01 Production-raunprófs hefur verið staðfestur. Copilot fór síðan í skrifvarða rannsókn og náði kvóta; engar nýjar breytingar staðfestar. Athuga staged, unstaged og ótracked skrár einu sinni næst. UI „10 files changed“ í löngu Copilot-spjalli er ekki sjálfkrafa sama og núverandi Git-diff.

**Afhendingarferli sem hefur virkað:** GitHub → Vercel í Chrome þar sem eigandi er þegar innskráður → Redeploy rétts commits → Production → sjálfvirk úthlutun sérléns óvirk → Ready / Production Staged → eigandi staðfestir Promote → raunpróf → vinnulógur og fast-forward main. Ekki Vercel CLI, ný innskráning í Copilot-vafra, upphleðsla alls vinnusvæðis eða meðhöndlun lykilorða. Staged notar Production-umhverfi; Ready eitt sannar ekki virkni eða heimildir. Ekki nota það til óheimilla gagnagrunnsskrifa. Push getur ræst sjálfvirka smíð.

Preview-smíðar feature-greina hafa ítrekað fallið. Eldri staðfest skýring UI-01 er vörn `lib/core/preview-environment.ts` gegn óviðunandi Preview DATABASE_URL/TLS/runtime. Nákvæm orsök hverrar nýrrar Preview-villu er ekki staðfest. Ekki veikja vörnina eða nota Production-leyndarmál til að laga Preview. AI-01 Production-smíð hafði þrjár viðvaranir, innihald ekki staðfest; bygging tókst. Sérstök localhost-eigandaprófun AI-01 var ekki framkvæmd fyrir Promote; raunprófið á tveimur skjölum var eftir afhendingu.

## 3. 08.12. — VSK og UI-01

VSK sept–okt: velta án VSK 1.400.000 kr., útskattur 336.000 kr., innskattur 41.074 kr., til greiðslu 294.926 kr. Mismunur 0. Eigandi staðfesti skil; canonical vinnulógur segir skil lokið 07.12., staðfest að morgni 08.12. Greiðsla enn óstaðfest. Skattsskjal 07.12. um 294.926 kr. er ekki ný sala eða innskattur. Bóka/afstemma skattaskuld eftir heimild og fyrri færslum.

UI-01: endurnýtt sameiginleg ActionForm/ActionSubmitButton/ActionButton, sýnileg vinnsla, læsing á endurteknum smellum, villur og niðurstaða. Codex/Astra náði mörkum; Copilot tók við fyrirliggjandi kóða, ekki endursmíð. 80 skrár samkvæmt verklokum. Eigandi staðfesti á localhost að drög varðveittust við villu þegar greiðslustefna var óþekkt, og vistun tókst þegar „Út af banka“ var valið. Yfirferð, bókun, hópfrestun Excel og einingarofar prófuð. Bankaflokkun aðeins sjálfvirkt prófuð, ekki handvirkt vegna aðgangs. TypeScript, afmörkuð browser-próf, diff-check stóðust. Eldri lint-atriði (Date.now()/react-hooks/purity og ónotuð föll, CommonJS require í prófskrám) óleyst. Almenn villuskilaboð „Ekki tókst að staðfesta aðgerðina. Innsláttur varðveittur; athugaðu stöðu áður en þú reynir aftur“ mættu sýna raunorsök þegar þekkt. Sérstakt Production-próf aðgerðasvörunar var ekki staðfest, en nýir lestrarhnappar hafa síðan sýnt framvindu.

BOK-01: staðgreiðsluskjal 05.12. vegna nóvember, 177.000 kr. reiknað endurgjald, staðgreiðsla 53.508 kr., tryggingagjald 12.532 kr., heild 66.040 kr. Lesið en engar bókunarlínur. Fyrri #656, 01.10., sama heild: D2550 53.508 / D4530 12.532 / K2000 66.040. Fleiri eldri dæmi #483/#482/#478/#474; #646 notar K1510 og sýnir að greiðslusamhengi skiptir máli. „Staðgreiðsluskjal fyrir greiðslutímabilið“ er sterkt tegundarmerki. Skatturinn/Ríkisskattstjóri nafnamunur aðeins tilgáta. Markmið: nýta staðfesta heildarbókun með nýjum frumgildum, ekki harðkóða lykla, upphæðir, fyrirtæki eða skjalanúmer. Verkefni rætt og fyrirmæli undirbúin; **engin staðfest innleiðing eða commit**. Canonical UI-01 lokafærsla segir BOK-01/AFS-01 ekki hafin. Halda sér frá AI-02.

## 4. Einstaklingsrekstur, persónuvernd og ársuppgjör

Ákvörðun eiganda 08.12.: Sturla er einstaklingur með VSK-númer; kennitala hans og persónuleg fjármál skarast við rekstur. Ekki gera kröfu um sama umfang og í ehf. Nákvæmni gagna sem tekin eru til vinnslu er áfram mikilvæg. Hann má velja að afhenda ekki óviðkomandi persónugögn; ekki krefjast skýringa á einkainnkaupum eða elta ófundnar kvittanir nema þær séu nauðsynlegar rekstrarheimildir. Óafhent einkagögn eru ekki sjálfkrafa vanrækt fylgiskjöl. Ekki fela rekstrartekjur eða gjaldfæra/innskatta einkakostnað sjálfkrafa. Heildaryfirlit ef afhent má varðveita með viðeigandi aðgangi; það þýðir ekki að bókari eigi að rekja öll viðskipti. GLÖGGT er verkfæri, ekki eftirlitskerfi.

Sturla hefur afhent kreditkort en ekki bankayfirlit. Ekki þrýsta á hann að afhenda persónuleg bankagögn. Endurskoðandi getur fengið nauðsynleg gögn beint. Við getum skráð rekstrargögn, afstemmt kort og viðskiptayfirlit að því marki sem heimildir leyfa, en ekki staðfest fulla bankaafstemmingu eða fullnaðaruppgjör. Greiðsluseðill er ekki sönnun um greiðslu. Bókarinn og endurskoðandinn ákveða frádráttarbæran rekstrarkostnað. VSK sem er prentaður á vöru er ekki sjálfkrafa innskattur. Sérstaklega BYKO og húsnæðisbreytingar: meta notkun út frá vörulýsingum/heimildum; ekki sjálfvirk innskattsregla eftir seljanda. Ekki loka á réttmætan innskatt, en ekki færa óstaðfestan.

ÁRS-01: Eigandi vill sjálfstætt tilraunaársuppgjör 2026 til gamans og lærdóms, láta endurskoðanda Sturlu ljúka opinberu framtali og fá það til samanburðar. Framtal 2026 vegna 2025 var skoðað (`Framtal_3107712959_2025_0S.pdf`; trúnaðargagn, ekki í Git). RSK 4.03 sýnir reiknaðan frádrátt bifreiðakostnaðar 1.902.076 kr., ekki 1,5 m.kr. fastan ökutækjastyrk. Heildarakstur 35.000 km, rekstrarakstur 27.800 km (79,43%); kostnaður 2.394.611 kr. þar af reiknuð afskrift 1.034.000 kr.; 68,42 kr./km námundað × 27.800 = 1.902.076. Stulli vinnur á vettvangi við úttektir hjá fyrirtækjum og mikill akstur því skiljanlegur. Framtal eitt sannar ekki akstursbók eða forsendur skiptingar; Polestar GHT94 keypt 02.05.2025 en yfirlit tekur til ársins, fleiri ökutæki á árinu. Ekki fullyrða rangt uppgjör; endurskoðandi kann að hafa gögn. 2025 rekstrartekjur 11.780.000, gjöld 10.760.868, hagnaður 1.019.132, yfirfæranlegt tap 84.762, hreinar tekjur 934.370 kr. Þetta er sögulegt viðmið, ekki útreikningur 2026.

ÁRS-01 skal styðja tvær leiðir úr sama gagnakjarna: einstaklingsrekstur (RSK 4.03, 4.05, 4.11 eftir viðeigandi skilyrðum) og ársreikning/skattyfirlit lögaðila. Varðveita raunverulegan ökutækjakostnað, eignarhaldstímabil, akstur, staðfest hlutfall rekstraraksturs, ársbundið skattmat og koma í veg fyrir tvítalningu kostnaðar. Ný lög nr. 100/2026 um breytingu á ársreikningalögum voru rædd; varðveita fyrri skýrslu um eignir/veltu örfélaga 50/100 m.kr. (áður 20/40) og endurskoðunarmörk 250/500 m.kr. (áður 200/400), ársverk óbreytt, skilafrestir og samanburðarár. Ekki nota þessar sögulegu samantektir sem fullnaðar lagatúlkun. Staðfesta gildissvið, skattmat 2026 og frumheimildir þegar ÁRS-01 fer í framkvæmd. Lög um ársreikninga breyta ekki sjálfkrafa einstaklingsframtali. Heimildaslóðir í fyrri afhendingu.

## 5. Staða raunverulegra bókhaldsgagna Sturlu

| Gögn | Staða 09.12. kl. 10:49 |
|---|---|
| Olís | 19 nýjar PDF-kvittanir sept–okt í GLÖGGT; 6 lesnar, 13 ólesnar, miðað við loturnar að neðan. 5 eldri sept-kvittanir áður bókaðar 52.777 kr. Nýi hópur 117.032 kr. skv. samanburði 08.12. Nóv/des 16 kvittanir samkvæmt fyrra yfirliti, PDF-móttaka óstaðfest; ekki óska endurtekið án athugunar. |
| BYKO | 17 Excel-línur 134.855 kr. staðfestar og settar til hliðar. 7 eldri reikningar bókaðir (56.824), 5 samsvaranir við yfirfarin skjöl (38.288), 5 einstök PDF ófundin (39.743); ekki sjálfkrafa vöntun. |
| Kílómetragjald | 18 PDF valin, 15 staðfest vistuð, 3 óstaðfest við React #441. Listi sýnir 15 einstök skráarheiti. Öll 15 ólesin. Excel með 20 undirhreyfingum varðveitt til hliðar. |
| Sjóvá | Tvær Excel-skrár í `tryggingar.zip`; hreyfinga- og stöðuyfirlit. Nothæft til bókhalds/afstemmingar að mati eiganda, ekki þörf á einstökum PDF ef þeir fást ekki. Innflutningur/bókun ekki staðfest. |
| Húsnæðislán | PDF `Greiðsluseðlar fyrir Landsbankann hf. - 00396316.pdf` komið í GLÖGGT, ólesið. |
| Bílalán/skuldabréf | `Landsbankinn_lan_yfirlit.xlsx` móttekið; innflutningur og afborganir óstaðfest. |
| Kreditkort | `faersluyfirlit-2026-01-01-2026-12-02.xlsx` og samsvarandi PDF-samantekt samkvæmt fyrri samanburði; 558 færslur, ekki staðfest að allar séu í GLÖGGT. |
| Banki | Ekki afhentur; ekki full bankaafstemming. |
| Skatturinn | 66.040 kr. staðgreiðsla og 294.926 kr. VSK bíða yfirferðar. |

Olís: 08.12. var 20-PDF upprunalegur pakki borinn saman við skjalasafn (216 skjöl, 215 bókuð samkvæmt lista); hreinsaður 19-PDF pakki `OLIS-Stulla-obokadar-kvittanir-sept-okt-2026.zip`. Fyrra bókaða sept: #643 2.113; #645 16.191; #649 2.546; #650 17.804; #651 14.123. 7 óbókaðar sept 26.220 + 12 okt 90.812 = 117.032. Hreyfingayfirlit til 08.12. 138 viðskipti 701.620; nóv 14 kvittanir 108.767 og des 2 kvittanir 20.870 (129.637 samanlagt). Þetta er fyrri samanburður, ekki ný staðfesting í lifandi grunni. Upprunaleg samantekt eldri 2025 var tvítekin í pakka; ekki bóka sem nýtt 2026.

BYKO: `3107712959-sales-invoices-2026-01-01-2026-12-02.xlsx` flutt í töfluyfirferð. 18 línur með haus, 17 bókunareiningar. Dálkar 3 dagsetning, 7 verslun, 11 með VSK, 13 nafn fylgiskjals; val um endurnýtingu dálkatenginga hakað. Frumgildi L (án VSK) og M (númer) varðveitt en viðmót nýtir ekki nægilega. Fyrsta lína 12.284 með VSK / 9.907 án = 2.377 mismunur; ekki sönnun um innskattsrétt. Bókunarviðmót aðeins einn debet/kredit, engin augljós tenging við eldri bókun. Eigandi vill nota einstaka vörusundurliðaða reikninga í stað Excel til bókunar. `sales-transactions` geymt sem stoðgagn, ekki staðfest innflutt; inniheldur greiðslur og seðilgjöld (3 × 500), ekki vörulýsingar. Ekki tvítelja.

BYKO-samsvaranir úr eldri safnlista: 06.06. 7.993 #638; 29.06. 10.107 #562; 16.07. 7.198 #585; 23.07. 6.684 #593 og 8.710 #594; 13.08. 2.498 #613; 25.09. 13.634 #653. Yfirfarið/bíður: 11.11. 7.125; 24.11. 5.997; 30.11. 8.997; 01.12. 10.056 og 6.113. Samanburður eftir dagsetningu/fjárhæð, ekki staðfest númer. Ófundnir PDF: 09.05. 216KE0015080 12.284; 26.06. 216KG0066625 120 og 216KG0066595 1.968; 15.10. 220UK0082975 9.686; 21.11. 220UV0036322 15.685. **Ekki elta þessa fimm sjálfkrafa.** Geta verið persónuleg innkaup. Ný fasteign líklega tekin við í nóvember; ekki sannaður kaupdagur. Meta vörurnar og rekstrartengsl hverju sinni.

Sjóvá fyrri samanburður: 37 línur, upphafsstaða 318.198 + nettó 252.804 = lokastaða 571.002 kr. 02.12.2026. Yfirlit nær til GHT94, BJE62, heimilis-/brunatrygginga, eigin áhættu og greiðsludreifingar. Stöðuyfirlit er sönnun stöðu en ekki nýr kostnaður. Ekki sundra afhentu frumskjali í „einka“ og „rekstur“ við móttöku; velja meðferð í bókhaldi og uppgjöri, virða persónuvernd og aðgang. Endanleg skattaleg meðferð endurskoðanda.

Lán (fyrri samanburður): Landsbanki bílalán 385695, útg. 29.05., upphaf 7.738.195, vextir 11,7%, eftirstöðvar með ógreiddum vöxtum 6.168.634; skuldabréf 394748, útg. 14.10., upphaf 5.000.000, vextir 15,6%, staða 4.946.613; samtals 11.115.247. Húsnæðislán 396316, 51.000.000, verðtryggt 4,40%, 480 greiðslur, útg. 26.10., fyrsti vaxtadagur 04.11., gjalddagi 01.12. Greiðsluseðill 209.514 = höfuðstóll 39.009 + verðbætur afborgunar 326 + vextir 168.300 + verðbætur vaxta 1.405 + gjald 474. Greiðsla óstaðfest. Ekki gjaldfæra höfuðstól. Kreditkort: 558 færslur 04.06.–01.12., útgjöld 3.370.503 og innborganir/endurgreiðslur 3.307.913 samkvæmt fyrri samanburði. PDF-samantekt ekki bóka sérstaklega. Nova 02.09/30.09/01.10/31.10 pakki: CODW-1022 #642 830.800; Nova #655 6.779; CODW-1023 #657 905.200; Nova #665 6.889 þegar bókuð. Ekki endurinnflytja.

## 6. AFS-01 og Excel sem stoðgagn — hönnun, ekki kóðað

Eigandi vill PDF fyrir BYKO, Olís og kílómetragjald þegar tiltæk, Excel sem samanburðar-/afstemmingarheimild; Sjóvá Excel sem aðalheimild ef PDF ekki tiltæk; lánayfirlit staðfestir skuldir; kortayfirlit greiðslusaga. Ekki láta 37 undirhreyfingar (17 BYKO + 20 km, upprunalegur fjöldi) fylla vinnulista vegna tveggja frumskjala. Núverandi „setja allar óbókaðar til hliðar“ breytir needsAttentionAt, ekki eðli skjals. Ný hugmynd: skrá heilt yfirlit „Varðveitt sem stoðgagn – ekki til bókunar“, birta eina samantekt og opna undirhreyfingar eftir þörfum. Heimila að tengja undirhreyfingu við fyrirliggjandi PDF/bókun eða merkja utan umfangs án kröfu um einkaskýringu. Engin eyðing eða tvíbókun. Ekki merkja bókaðar línur aftur eða ógilda heimildir. Nákvæm útfærsla bíður samþykkis.

AFS-01 rannsókn 08.12.: hreyfingalínur geta myndað eina kröfu, eina greiðslu, leiðréttingu margra krafna eða endurgreiðslu yfir fleiri ökutæki. Endurnýta núverandi afstemmingarkjarna, ekki nýtt samhliða bókhald. Dæmi úr gögnum Benedikts (ekki Sturlu): BM110873420 60.199 kr. fjórar bifreiðar, fjórar greiðslulínur með sömu tilvísun 038076 á móti einni bankadebet 15.10.; BM111140094 18.483 kr. tvö tímabil, tilvísun 461800; kredit BM-CN-1254554333 −13.978 tengist tveimur upprunareikningum, endurgreiðsla 14.012 með öðrum liðum. Fyrri samanburður taldi 45 greiðslulínur 544.536 í 18 bankadebetum og 15 endurgreiðslulínur 61.470 í 7 kreditfærslum; ekki full sönnun ársafstemmingar. Fyrri rannsóknartölur eru varðveittar til endurstaðfestingar þegar AFS-01 hefst. Sturla: BJE62 sept 30.531−13.865=16.666; okt 17.222; samtals 33.888. Ágústleiðrétting −3.257; endurgreiðslur 04.11. 3.282+13.922=17.204, 82 kr. munur frá leiðréttingum 17.122. Varðveita skýringu úr gögnum, ekki giska. Banki vantar. Excel-frumskrá og allar línur varðveittar. Ekki nota sama fjárhæð sem eina sönnun tvítekningar.

## 7. 09.12. — Innflutningur km-PDF og OCR-01

18 PDF valin. Viðmót skilaði „Vistað: 15. Sleppt tvíteknum: 0. Óstaðfestar niðurstöður“ með React #441 á `rikissj-greidsluse-28-09-2026.pdf`, `rikissj-greidsluse-29-01-2026 (2).pdf`, `rikissj-greidsluse-29-01-2026.pdf`. Þær samsvara líklegum PDF-tvíritum en ekki staðfest að tvítekningarvörn hafi valdið villunni. Ekki endursenda. Viðvörun um óstaðfesta vistun virkaði. Vinnulisti eftir OCR-afhendingu sýndi 15 km-PDF, 18 ólesnar Olís og húsnæðisseðil = 34; 19. Olís var þegar lesin (#350 19.272 kr. 25.10.). Ólesinn listi sýnir `(1)`-afritin 28.09 og 29.01. Vantar ekki nýja upphleðslu miðað við skráarheiti. React #441 er sératriði (skoða villulóg við hentugleika), ekki leyst. Ekki eyða Excel-línum á grundvelli þessa.

OCR-01 samþykkt af eiganda: „Lesa“ eitt, „Lesa valin skjöl“, „Lesa öll ólesin“; stýrð röð eitt skjal í einu, sýnileg framvinda, niðurstaða hvers skjals, tvítekningarvörn, engin sjálfvirk samþykkt/bókun, sleppa lesnum. Skráarheiti án tímastimpils. „Stöðva eftir þetta skjal“ samkvæmt vinnulóg; halda síðunni opinni, ekki varanleg bakgrunnsbiðröð. Endurnýta lestrarvél, `analysisLeaseUntil`, endurstaðfesta eftir læsingu, fyrirtækjaheimildir. Engin ný schema.

Eigandapróf á `http://127.0.0.1:3126/fylgiskjol`, einangrað OCR-01 próffyrirtæki 18: X lesið 1/1, Y lesið þótt `bilað-frumskjal.pdf` bilaði, lota 2/2 afgreidd en 1/2 lesið, „Lesa öll ólesin“ tók aðeins bilaða skjalið. Tvíritamerki sýnilegt; engin sjálfvirk bókun. Græn framvindustika jafnvel þegar lestur bilar: smávægilegt UI-atriði síðar. 7 sjálfvirk próf og TypeScript samkvæmt Codex, commit `3cc23ab`.

Eigandi fann `þegar-lesið.pdf` undir „Þarf yfirferð“ sem 0 kr./óþekkt, en ekki á ólesna lista. Handvirkur lestur sýndi Nova 31.07.2026, 6.779 kr., OCR01-F, 98%; eftir það rétt í lista. Fyrri gervigögn höfðu lastAnalyzedAt án lestrargagna. Tímastimpill einn útilokaði hóplestur; processingVersion við móttöku er ekki sönnun um lestur. `fae1fba` bætti undirbúning prófgagna. Copilot `ea3bab3` samræmdi viðmið í `lib/receipts/unread-reading.ts`: tímastimpill án varanlegra lestrargagna fær aftur ólesna stöðu, gild gögn/greind skjöl/drög/lokastaða verja gegn endurlestri; `unreadIds` sía úr almenna lista. 8/8 einingapróf, TypeScript, lint, diff-check. Sérstakt Prisma-próf `scripts/local-testing/ocr-stale-analysis-eligibility.cjs` varðveitt en **ekki keyrt**: örugg DATABASE_URL ekki tiltæk í PowerShell þótt gátt 55434 svaraði. Ekki afkóða leyndarmál eða breyta heimildum; ekki endurtaka endalaust. Eigandi sá réttan lista eftir handlestur, en það sannar ekki sjálfstætt nýja viðmiðið á ófullkomnu gerviskjali. Takmörkun samþykkt í afhendingu. Production Staged Ready → Promote um 08:57. Raunpróf 3/3 Olís lesin án tilkynntra villna kl. 09:00, ólesin 34→31. Engin sjálfvirk bókun. Git-frágangur `0708dd9` staðfestur.

## 8. AI-01 — kostnaður, niðurstöður og óleyst rót

Grunnmæling: GPT-5.6, `receipt-v5-data-first-page-split`. Fyrsta staka AI-kall #350 kl. 07:48:02. Þrjár kvittanir #351–353 lesnar með OCR-01 kl. 09:00. AI-01 þróun og afhending síðan; #354–355 lesnar kl. 10:10–10:11. Öll köll merkt „Tókst“. Það staðfestir ekki sjálfkrafa réttmæti allra bókunartillagna.

| Receipt-id | Tími | Inntak | Cache (hluti inntaks) | Úttak | Kostnaður kr. |
|---|---|---:|---:|---:|---:|
| #350 | 07:48:02 | 16.731 | 0 | 1.179 | 14,63 |
| #351 | 09:00:21 | 16.738 | 0 | 1.698 | 16,55 |
| #352 | 09:00:37 | 16.738 | 10.020 | 1.029 | 8,54 |
| #353 | 09:00:57 | 16.734 | 10.020 | 1.125 | 8,89 |
| #354 | 10:10:47 | 12.361 | 0 | 1.310 | 12,43 |
| #355 | 10:11:05 | 12.298 | 10.020 | 1.115 | 6,13 |

Fyrir AI-01: 4 köll, 48,62 kr. (samtala skjás; einstakar námundaðar tölur). Hópur #351–353 33,98 kr. ef einstakar birtar fjárhæðir eru lagðar saman, 33,99 kr. miðað við mismun heildarskjáa 48,62−14,63. Meðaltal ≈11,33. Eftir AI-01: 2 köll, 18,56 kr., 9,28 á skjal. Heild dags 67,18 kr. og 6 köll. Samanburður litlu hópanna gefur um 18,1% lækkun kostnaðar á skjal og um 26,3% fækkun inntakstokena. Ekki sannaður almennur sparnaður: ólík skjöl og cache/úttak skiptir máli. #354/#355 prompt-fótspor sýnir `770 src · 4.962 ctx` og `640 src · 4.962 ctx` (stafamælingar samkvæmt nýja kóðanum, ekki token). Grunnfyrirmæli um 28.641 stafur; PDF-texti hámark 50.000; fyrra samhengi gat innihaldið 40 bókunarmynstur, 12 yfirfarin dæmi, 80 tryggingafakta. Nákvæm token-sundurliðun ekki mæld. Ekki reikna cache sem viðbótarinput.

AI-01, `e433526` á `codex/ai-01-reading-cost`: `LABELED_POS_RECEIPT_V1`, `tryParseDeterministicSinglePagePosReceipt`, síun viðeigandi samhengis (tryggingar/lán/mynstur/dæmi), fótspor í notkunarskrá. Allur virkur reikningslykill fylgir enn AI-prompti. Þegar enginn frumtexti er tiltækur heldur kóðinn víðara samhengi. Engin schema-breyting. Prófin 12/12 (gervigögn, 3 kvittanir án AI), TypeScript og diff-check PASS. Nýju samhengis-/POS-prófskrár lint PASS. 10 eldri no-explicit-any í receiptActions, ein prefer-const í ingestion og tvær viðvaranir; grunncommit prófað með sömu niðurstöðu. Engin gjaldskyld AI-prófun eða raunveruleg Olís-PDF notuð í þróun AI-01. Gerviprófin voru ekki fullnægjandi staðgengill fyrir raunskjalasnið.

Vercel Production Ready, Promote eiganda um 10:09; lestur tveggja næstu skjala tók ólesin 31→29 og sýndi 2/2, 0 þarfnast athugunar. Bæði kölluðu á AI, ekki árangur varðandi AI-lausan lestur. Skjöl #354 (29.09., 1.384 kr., 3 vörulínur) og #355 (28.09., 598 kr., 1 lína) sýna „Lesið með AI“, 99% og samantektir. „Lesinn texti“ í viðmóti sýnir AI-samantekt, ekki canonical sourceText. Reikningsnúmer, prentað VSK og vörulínur eiga að koma úr frumgögnum; prentaður VSK segir ekki sjálfkrafa til um innskatt. Ekki endurlesa þessi skjöl til að greina rótina. Copilot fann að kóðinn skráir ekki nákvæma ástæðu fallback; óskaði eftir sourceText og aiInputMode/deterministicSourceTextAvailable/sourceTextChars. Rannsókn stöðvaðist vegna inneignamarka; engin ný lagfæring staðfest.

## 9. Kóðayfirferð 09.12. kl. 10:30–10:49 — AI-02 forsendur

Sex ZIP-skrár mótteknar: `app(20261209-103028).zip`, `components(20261209-103029).zip`, `docs(20261209-103028).zip`, `lib(20261209-103029).zip`, `prisma(20261209-103028).zip`, `scripts(20261209-103031).zip`. Þær eru staðbundið rannsóknareintak, ekki nýtt vinnusvæði. `package.json` var óskað en ekki með þessum sex skrám. Ekkert lykilorð þarf fyrir texta-/kóðayfirferð. Ekki setja frumskjöl viðskiptavinar í Git eða senda þau til utanaðkomandi AI í þróun án heimildar.

Staðfest í kóðaeintaki:

- `prisma/schema.prisma`: `CompanyBookkeepingSettings` geymir `preparationMode` (HYBRID/MANUAL o.fl.), sjálfstæð stjórnskref og completionMode. Þetta er ekki AI-rofi. `Receipt` hefur m.a. `sourceText`, `sourceTextHash`, `sourceTextSource`, `analysisLeaseUntil`.
- `lib/core/bookkeeping-workflow.ts` og `app/actions/receiptActions.ts`: við `createReceipt` er sjálfvirk greining við móttöku háð AUTO og preparationMode != MANUAL. Handvirk „Lesa“ og hóplestur geta áfram kallað AI. Því virkar „Handskráning sjálfgefin“ ekki sem AI-bann.
- `receiptActions.ts` um línur 1624–1674 í ZIP: textalag og merki Kvittun nr./Heildar greiðsla leiða í einsíðna POS-lesara; önnur deterministic snið reynd; ef null er `analysisSource` AI. Um línu 1693 getur PDF án textalags verið hlaðið upp með `getOpenAi().files.create`; um línu 1746 `getOpenAi().responses.create`. **Verja verður bæði upphleðslu og sjálft kallið**, ekki aðeins seinna kallið. AI-off á ekki að krefjast virks API-lykils.
- `runAutomaticInsightForDocuments` (um línu 426): tvírit og bókunarlínur leiða í `persistReceiptDerivedInsight` án AI. Ef `shouldRunDeepInsight` krefst frekari greiningar er DEEP_AI stillt, `queueInsightForDocument` og `runInsightWorker` ræst. Verja þarf þessa slóð einnig. Athuga `lib/insight/auto-enqueue.ts`, `worker.ts`, `document-analyzer.ts` (responses.create) og handvirkar Innsýn-aðgerðir. Ekki slökkva á staðbundinni afleiddri Innsýn eða bókhaldi. Endurstaðfesta stillingu í worker, ekki treysta eingöngu gamla enqueue-merkinu. Full skrá yfir AI-innganga þarf að staðfesta í repo, hér er ekki fullyrt að allir hafi verið yfirfarnir.
- `lib/receipts/ingestion.ts`: `extractDeterministicPosReceiptPurchaseLines` (~720) finnur haus með nokkrum merkimiðum og tekur síðan `numericTokens.slice(-3)` (~805). Það er of einfalt fyrir dálkasnið Olís; höfnun núllgilda, skilyrði quantity>0 / unitPrice>0 og 0,02 kr. vikmörk fyrir magn×verð. `tryParseDeterministicSinglePagePosReceipt` (~1459) krefst `findVatBreakdown` (~168) ef VSK-merki sjást. Þessi hjálparleið gerir ráð fyrir öðru sniði og einu skattþrepi. Afleiðing líkleg null og AI-fallback. Nákvæmt fyrsta hafnarskilyrði á #354/#355 er **ekki mælt í GLÖGGT/unpdf**; fleiri en ein ástæða geta átt við. Ekki gefa sér að ein lagfæring dugi.

## 10. Raunveruleg Olís-prófgögn — 13 PDF, 28 línur

Eigandi afhenti 13 upprunalegar einsíðna kvittanir 09.12. Allar hafa innbyggt textalag. Fyrri sjálfstæður staðbundinn textalestur og fjárhæðasamanburður sýndi 13/13, 28 vörulínur, 75.119 kr., 0,00 mismun nettó+VSK/heild og við prentaða greiðslu. Þetta var **ekki** próf í GLÖGGT-lestrarvél eða með sama unpdf-úttaki og Production. Engin OCR eða gjaldskyld GLÖGGT AI-vinnsla í því prófi. Hér voru samtölur endurreiknaðar úr innsendum textagögnum. Raunveruleg samþættingarprófun bíður.

| PDF (án `kvittun-` og `.pdf`) | Viðskiptadagur | Línur | Nettó kr. | VSK kr. | Heild kr. |
|---|---|---:|---:|---:|---:|
| T8938399527 | 15.10. | 1 | 14.558,06 | 3.493,94 | 18.052 |
| T8938505202 | 31.10. | 1 | 14.213,71 | 3.411,29 | 17.625 |
| T9238329822 | 05.10. | 1 | 14.358,87 | 3.446,13 | 17.805 |
| TR00000042000884313 | 29.09. | 3 | 1.246,85 | 137,15 | 1.384 |
| TR00000121000614653 | 28.09. | 1 | 538,74 | 59,26 | 598 |
| TR00000121000614730 | 28.09. | 4 | 1.499,10 | 164,90 | 1.664 |
| TR00000121000616104 | 06.10. | 3 | 2.545,95 | 280,05 | 2.826 |
| TR00000122000271583 | 28.09. | 2 | 2.293,69 | 252,31 | 2.546 |
| TR00000251002532484 | 09.10. | 2 | 1.810,81 | 199,19 | 2.010 |
| TR00000251002541369 | 28.10. | 2 | 1.400,90 | 154,10 | 1.555 |
| TR00000252002100903 | 25.09. | 4 | 3.358,44 | 714,56 | 4.073 |
| TR00000252002110653 | 08.10. | 2 | 1.810,81 | 199,19 | 2.010 |
| TR00000252002117809 | 19.10. | 2 | 2.499,86 | 471,14 | 2.971 |
| **Samtals** | | **28** | **62.135,79** | **12.983,21** | **75.119** |

13 prófskjöl eru ekki sömu 13 og enn ólesin í Production: fyrstu fimm í töflunni voru þegar lesin í morgun. Ekki endurinnflytja þau til að prófa. Nota einangraðar, heimilaðar og helst afpersónugreindar afritanir á þróunarvél. Varðveita línuskiptingu, dálkastöður, tölur, snið og prófvæntingar; fjarlægja kaupanda-, korta- og aðrar persónuupplýsingar úr útgáfustýrðum prófgögnum.

**Skjalasnið:** haus `Sundurliðuð kvittun`, útgefandi Olís, `Kvittun nr.`, `Nr. viðskipta`, `Dags.`, `Kassi nr.`, viðskiptamaður, staða færslu. Útprentunardagur 08.12.2026 efst er ekki viðskiptadagur í `Dags.`. „Staða færslu Bókað“ er staða hjá Olís, ekki GLÖGGT. Útgefandakenni != kaupandakenni. Dálkarnir í réttri röð eru `Vörunr. | Vörulýsing | Verð | Magn | Afsl.m/vsk | Nettóupph. | VSK | Samtals | Afsl.pr.ltr. m/vsk`. Síðasti dálkur getur verið tómur; haus og lýsing geta brotnað yfir línur. `Samtals`-röð og `Heildar greiðsla` á eftir greiðslutöflu eru sannprófun, ekki ný vörulína. Greiðslutegund og greiðsla lesin aðskilin frá vörum. Ekki birta full kortaauðkenni í loggi.

**Nákvæm próftilvik:**

- #355/Halls: vörunr. 114657, verð 629,00, magn 1, afsláttur 31,00, nettó 538,74, VSK 59,26, heild 598,00. Ekki túlka nettó, VSK og heild sem magn/verð/samtölu. #354: þrjár vörulínur 369+541+474=1.384; afslættir 110+28+25=163.
- Eldsneyti T8938399527: verð 321,80, magn 58,84, afsláttur 882,60, nettó 14.558,06, VSK 3.493,94, heild 18.052,00, afsl.pr.ltr 15,00. Reiknað magn×verð−afsláttur = 18.052,112; 0,112 kr. mismunur vegna mögulegrar námundunar. Ekki breyta frumgildum. T8938505202 og T9238329822 prófa einnig magn/verð og valkvæðan lítraafslátt. Námundunarvikmörk skulu byggja á birtri nákvæmni og skráðum útreikningi, ekki almennri stórri vikmörkun sem hleypir röngum gögnum í gegn. Nettó+VSK og prentuð heild þurfa að stemma.
- Núllverð og fullur afsláttur: 28.09. TR…614730 hefur Iceberg (sleppa) og Sósu (sleppa), magn 1, 0 kr.; 06.10. TR…616104 og 28.09. TR…271583 hafa Coca Cola 375 kr. með 375 kr. afslætti og 0 kr. lokafjárhæð. Samtals fjórar núllkrónulínur. Varðveita þær sem vörugögn, ekki búa til óþarfa bókun.
- Blandaður VSK: 25.09. TR…2100903: Monster 461,26+50,74=512; Nielsen Tyre Dressing 1.407,26+337,74=1.745; Redex Diesel Pre-Mot 1.247,58+299,42=1.547; Twix 242,34+26,66=269. Bæði 11% og 24% á einu skjali. 19.10. TR…2117809 einnig blandað. Varðveita prentaðan VSK á línu og skattþrep ef staðfest/rekjanlega afleitt; ekki álykta um skattþrep núllgrunns eða rétt til innskatts.
- Lýsing getur brotnað: Monster Zero Ultra White / 500ml; Redex Diesel Pre-Mot 250 / ml. Tölur í vörunúmeri/heiti eru ekki sjálfkrafa fjárhæðir. Magn og eining ekki alltaf beinlínis merktir; varðveita óþekkta einingu ef ekki heimild, ekki giska.
- Tvítekningar: TR…2110653 08.10. og TR…2532484 09.10. eru báðar 2.010 kr., sama vörusamsetning, en ólík dagsetning og kvittunarnúmer. Ekki tvírit. Prófa einnig raunverulegt tvírit. Ekki veikja aðskilnað fyrirtækja.

## 11. AI-02 — næsta forgangsverkefni (eigandi styður stefnu, útfærsla óhafin)

**Af hverju:** GLÖGGT er enn háð AI-fallback jafnvel á læsilegum stöðluðum skjölum. AI felur veikleika staðbundins lestrar. Eigandi vill geta keyrt kerfið án ytri AI og stýrt þróuninni. Aðgreina lestur frumgagna, bókunartillögu, Innsýn og samþykkt. Ekki endurhanna bókhaldsferlið.

### AI-02.1 — raunverulegur fyrirtækjarofi

Hönnun sem var rædd: þrjár stillingar fyrir AI við fylgiskjalavinnslu, óháð `preparationMode`:

1. **AI óvirkt:** aðeins staðbundinn lestur; hvorki sjálfvirk né handvirk AI-köll eða AI-skráaupphleðsla innan þessa vinnslusviðs. Bókarinn getur áfram yfirfarið, slegið inn, afstemmt, bókað með gildum heimildum og nýtt staðbundna Innsýn.
2. **AI eftir ákvörðun bókara:** venjulegur Lesa-hnappur og hóplestur eru AI-laus. Sérstök „Lesa með AI“ aðgerð aðeins þegar bókari heimilar hana með viðeigandi aðgangi; ekki óbeint samþykki með venjulegum smelli. Skýra kostnaðaráhættu og umfang.
3. **Sjálfvirk AI-aðstoð eftir þörfum:** staðbundið fyrst, AI ef sannreynd niðurstaða næst ekki. Ekki bæta við AI að óþörfu.

Þetta er fyrirhuguð hönnun, ekki samþykkt gagnalíkansbreyting eða ákvörðun um sjálfgefna stillingu allra fyrirtækja. Ræða örugga migration og sjálfgefna hegðun áður en skrif í Production hefjast. Eigandi vill geta valið AI-off hjá Sturlu. Geyma fyrirtækjastillingu með heimildum og rekjanleika. Biðja um sérstakt samþykki fyrir schema/migration/Production. Ekki harðkóða Sturlu. Stýring er þjónshliðarvörn: athuga virkt fyrirtæki og leyfi við einstaka greiningu, móttöku, hóplestur, endurlestur, AI-upphleðslu, fallback, Innsýn (sjálfvirka, handvirka og worker). Endurstaðfesta við sjálft kallið og fyrir hvert skjal; ný AI-vinna má ekki hefjast eftir að slökkt er. Skilgreina sérstaklega hegðun AI-kalls sem var þegar hafið, ekki lofa afturköllun gjaldfærslu. Aðrir AI-eiginleikar utan fylgiskjalavinnslu: kortleggja, ekki víkka breytingu óafmarkað; skýra umfang rofans í UI.

### AI-02.2 — lestrarstaða og skýring

Sýna óbreyttan canonical PDF-texta (aðgangsstýrt), aðgreina AI-samantekt. Sýna lestraraðferð, snið/útgáfu, hvaða atriði fundust (seljandi, dagsetning, númer, samtala, línur, VSK, greiðsla) og af hverju rest var hafnað (t.d. haus/dálkur óþekktur, ófullkomin lína, VSK, námundun eða ekkert textalag). Ekki skrá viðkvæman frumtexta í almennan logg. Skýrir stöðuflokkar: ólesið, lesið/sannreynt, að hluta/þarf yfirferð, bilun, AI óvirkt/þarf ákvörðun. Hlutaniðurstaða má ekki týnast úr vinnulista vegna tímastimpils; gild fyrri lestrargögn mega ekki glatast. Ekki gera óstaðfestar bókunarlínur eða láta hlutagögn líta út sem fullgildar. Sérstakt aðgerðaval endurlestrar ef þörf, ekki sjálfvirkt endurlesa öll skjöl. Mæla lestrartíma, aðferð, fjölda AI-kalla og kostnað, þar með talin engin köll. OCR-01 framvinda helst.

### AI-02.3–.6 — endurnýtanlegur staðbundinn lestur

Dálkamiðaður lesari með sniðgreiningu og rekjanlegum dálkatengingum, byggður á raunverulegu `extractTextPagesFromPdfBuffer`/unpdf texta eða staðsetningu ef nauðsynleg. Ekki almennt þrjú síðustu tölugildi. Styðja verð fyrir afslátt, magn, prentað afsláttargildi, nettó, VSK, heild og valkvæðan lítraafslátt. Blandað VSK, aukastafir, núllgildi, línuskipting og vörunúmer. Varðveita frumgildi, afleidda reiknigildi merkt sérstaklega. Sannprófa reikninga með prentuðum samtölum og heimild, ekki breyta frumgögnum vegna námundunar. Vörulínur fyrir Innsýn/verðlagseftirlit mega ekki tapast: vörunr., heiti, magn, eining þegar til staðar, einingarverð fyrir/eftir afslátt aðgreint, nettó/VSK/heild. Varanlegt sniðauðkenni og útgáfa; endurnýta milli fyrirtækja án þess að deila persónugögnum eða fyrirtækjasértækum bókunarreglum. Þjálfun/lærð regla er staðfest endurnýting, ekki falin AI-þjálfun eða sjálfvirk bókun.

### Samþykkisviðmið

- 13/13 raunskjalasnið staðfest með sama PDF-lesara og GLÖGGT, 28 línur, fjárhæð 75.119,00, nettó 62.135,79, VSK 12.983,21; allar prentaðar samtölur. Geyma væntingar og auðkenna frávik í stað að sleppa þeim. Prófa fleiri skjöl/snið eftir þörfum; ekki lofað fullri almennri lestrargetu.
- AI-off: 0 AI-köll **og 0 AI-skráaupphleðslur**, einnig þegar vantar textalag, þegar hefðbundinn parser hafnar og sjálfvirk Innsýn annars myndi ræsa AI. Mock/spy bæði API-innganga og worker. Prófa 0-kostnað án raun-API-lykils; engin gjaldskyld prófun án heimildar.
- AI-eftir-ákvörðun: venjulegur lestur kallar ekki AI, sérheimild þarf; AI-auto fellur aðeins til baka eftir staðbundna tilraun. Fyrirtækja-/hlutverkavörn og stilling við beina þjónsaðgerð, ekki aðeins UI. Prófa skipti á rofa í miðjum hópi og fyrir biðverk.
- OCR-01: ekki endurlesa gild skjöl, engin tvíbirting, engin sjálfvirk samþykkt/bókun, tvíritamerking óbreytt. Tvíritapróf á sama og ólíku fyrirtæki, engin leyndarmál/gagnabreyting í Production.
- Eigandapróf á localhost í aðalverkefni, síðan Staged/Ready/Promote með sérsamþykki. Á raunverulegum ólesnum skjölum: lesa fáa í einu og staðfesta að AI-kostnaður haldist óbreyttur þegar off er valið. Ekki endurlesa #350–355 eða eyða Excel til að ná prófniðurstöðu.

## 12. Forgangsröð og framhaldsfyrirmæli

**Fyrst, aðeins afmarkaður frágangur:** staðfesta Git í `C:\GLÖGGT` (virk grein, HEAD, main/origin, staged/unstaged/untracked), varðveita allt óunnið. Skrá AI-01 Production-raunpróf og takmörkun í canonical vinnulóg. Ljúka skjölunarcommit og fast-forward main við útgefinn kóða án óskyldra breytinga/force-push. Engin endurbygging eða endurprófun þess sem staðfest er. Stofna sérstaka AI-02 grein frá samræmdum grunni þegar eigandi samþykkir. Ekki blanda saman AI-01 lokafrágangi og nýjum kóða.

| Forgangur | Verkefni | Staða |
|---:|---|---|
| 1 | AI-01 skjölun/main | Óstaðfest lokasamræming eftir Production |
| 2 | AI-02.1 | Rofi og þjónshliðarvörn, hönnun rædd, óinnleidd |
| 3 | AI-02.2 | Skýring fallback og frumtexti, óinnleitt |
| 4 | AI-02.3–.6 | Olís-dálkar, VSK, afslættir, raunskjalapróf |
| 5 | Kílómetragjald | Prófa staðbundið PDF-snið og bóka eftir heimild; ekki tvíbóka Excel |
| 6 | Excel-stoðgögn/AFS-01 | Heildarsýn, tenging og afstemming; hönnun, ekki innleidd |
| 7 | Sjóvá TABLE-01 | Raunverulegt Excel nú tiltækt; vinnsla bíður |
| 8 | BOK-01/BOK-02 | Lærð heildarbókun, tengdar leiðréttingar; opin |
| 9 | React #441 | Þrjú óstaðfest upload/tvírit, rannsaka afmarkað |
| 10 | ÁRS-01 | Tilraunauppgjör einstaklings og ehf; fyrri lagaforsendur endurstaðfesta |

Aðrir óloknir liðir frá 07.12. eru ekki felldir niður: UI-02 (formerki/tegund), UI-03 (sjálfstæð afgreiðsla/endurræsing draga), PRINT-01–05 (varanleg myndmörk, mobile/snyrting, rammi, stimpill, sjálfstæð sýn), TABLE-01 CSV-raunpróf, OPS-01 einfalt útgáfuferli og OPS-02 Supabase-loggar. Sjá nákvæmar forsendur fyrri afhendingar og vinnulógs. Ekki gera þá alla að einni vinnulotu. G01.6 og eldri Preview/öryggisverk eru ekki sjálfkrafa virkjuð vegna þessa; fyrri skýrslur gilda áfram.

**Stutt fyrirmæli til næsta Codex/Astra þegar tiltækt:**

> Lesið þessa afhendingu og nýjustu canonical vinnulógsfærslur fyrst. Ekki endurtaka OCR-01 eða AI-01 frá grunni. Staðfestið Git einu sinni og lokið ófrágenginni AI-01 skjölun/samræmingu áður en nýr kóði er skrifaður. Fyrsta nýja verkefnið er AI-02.1–.2: raunveruleg fyrirtækjastýring á AI við fylgiskjalavinnslu og rekjanlegar ástæður ófullnægjandi lestrar. Kortleggið þjónsinnganga, AI-upphleðslu, responses og Innsýn/worker. Leggið fram afmarkaða hönnun, schema-/migration-þörf og samþykkisviðmið. Eigandi samþykkir framkvæmd og schema-breytingu sérstaklega. Nýtið núverandi kjarna og UI; engin ný prufusíða, engin gjaldskyld AI-köll, engin endurvinnsla raunskjala, engin lykilorðavinna eða Production-breyting án samþykkis. Síðan AI-02.3–.6 með raunverulegu Olís-sniði. Skráið mældan tíma, niðurstöðu, takmarkanir og næsta skref. Bókarinn ræður, gögn fyrst, AI síðan.

## 13. Vinnutími og heimildir

Mældar lotur samkvæmt skýrslum, **ekki heildarvinnutími eiganda**:

| Lota | Liðinn tími | Afmörkun |
|---|---:|---|
| 08.12. morgunfrágangur | 2 mín. 8 sek. | Verklok 07:14:01–07:16:09 samkvæmt niðurstöðu |
| OCR-01 upphaf | 17 mín. 11 sek. | Codex verklok, með verkfærabið; vinnulógur undirhluti 13:51 |
| OCR-01 Copilot leiðrétting | 13 mín. 3 sek. | 08:25:28–08:38:31, fyrir Git-frágang |
| OCR-01 skjölun | 1 mín. 39 sek. | 09:06:18–09:07:57, áður en Git-frágangi lauk |
| AI-01 þróun | 27 mín. 7 sek. | 09:27:15–09:54:22, fyrir Git-frágang |
| Vercel-smíðar | UI 2:02 / OCR 1:48 / AI 1:53 | Byggingartími, ekki sjálfstæður vinnustundafjöldi |

Ekki leggja undirhluta og heild saman eða fylla í eyður með áætlun. Tími eigandaprófa, rannsókna, samþykkta og spjalls ekki fullmældur; ekki gefa upp heildartíma sem staðreynd. Notkunarmörk og samþykktahringir töfðu vinnu. Forðast endurteknar beiðnir og óþarfa Git-/aðgangsathuganir; ekki samþykkja óþekktar skipanir eða veikja öryggi til að flýta.

**Varðveittar heimildir fyrir næsta spjall:**
- Þessi skýrsla, fyrri `GLOGGT-AFHENDING-2026-12-07.md`, canonical `GLÖGGT-VINNULOG.md` úr docs-ZIP.
- Verklokaloggar `Límdur texti(20261209-083945).txt` (OCR-01) og `Límdur texti(20261209-100018).txt` (AI-01); 08.12. loggar eftir þörfum.
- Sex kóða-ZIP nefnd í kafla 9. Endurhlaða þeim í nýtt spjall ef ekki aðgengileg þar; ekki gera ráð fyrir að viðhengi eða runtime skyndiminni fylgi sjálfkrafa. `package.json` og lockfile geta hjálpað við raunverulega keyrslu ef þörf.
- 13 Olís-frum-PDF úr kafla 10, helst í sérstökum trúnaðarpakka; ekki setja í almenna afhendingarmöppu Git. Einnig 19-PDF Olís-pakki, km ZIP, tryggingar ZIP, BYKO Excel og lánayfirlit/greiðsluseðill þegar næsta bókhaldsverkefni krefst þeirra. Framtal Sturlu og persónuleg fjárhagsgögn eru trúnaðargögn.
- Skjámyndir AI-kostnaðar 09.12. 08:43, 09:02 og 10:11–10:12, Vercel Ready/Promote, OCR-eigandapróf. Nákvæmar skjáupplýsingar í þessari skýrslu; geyma frumheimildir utan Git ef þær innihalda persónugögn.

**Takmörk þessa frágangs:** Skýrslan er skrifuð í spjallumhverfi, ekki vistuð í C:\GLÖGGT og ekki committ-uð. Engin breyting á kóða, vinnulóg, gagnagrunni, Vercel, bókun eða AI-stillingu í þessari skýrslugerð. Staða Production byggir á skjámyndum/verklokum eiganda, ekki lifandi tengingu. Fylgiskjalagögn og fyrri samanburðir 08.12. eru að hluta endursagðar niðurstöður fyrri vinnu, ekki ný endurskoðun allra frumskjala. AI-02 er ekki tilbúið og ekki í Production. Engin ástæða til að byrja rannsóknina frá grunni, en staðfesta raunverulega unpdf-úttakið og fyrsta hafnarskilyrði í lestrarvélinni áður en kóðun sniðsins er samþykkt.

**Lokaorð eigandastefnu:** GLÖGGT á að styðja ákvarðanir bókarans og virða persónuvernd. Nákvæmni frumgagna, rekjanleiki og notendastjórn ganga fyrir sjálfvirkni. AI er valkvætt hjálpartæki, ekki óhjákvæmileg rekstrarforsenda. Markmið næstu vinnulotu er stjórn á notkun AI og sannanlegur sjálfstæður lestur — ekki að auka kvóta eða kaupa öflugra líkan.
