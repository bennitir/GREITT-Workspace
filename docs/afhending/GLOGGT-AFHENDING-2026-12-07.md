# GLÖGGT — Verkskýrsla og afhending
**5.–7. desember 2026 · Lok vinnudags 07.12.2026**

**LESIÐ FYRST 08.12.2026 — ekki hefja aftur verkefni sem þegar hafa verið staðfest.**

## 1. Stjórnendayfirlit
Vinnulotan hófst með frágangi námundunar bókunartillagna og þróaðist yfir í sameiginlega móttöku töflufrumskjala, raunverulega bókhaldsvinnu hjá Sturlu Ólafssyni og VSK-uppgjör september–október. Við raunvinnu komu í ljós tveir brýnir viðmóts-/vinnsluvankantar: óþarfa tónereyðsla við prentun kassastrimla og óafgreiddar Excel-hreyfingar sem trufluðu áframhaldandi bókun. Afmarkaðar lausnir voru afhentar í Production. Eigandi lauk bókun VSK-gagnanna samkvæmt fyrirliggjandi yfirliti og fjárhæðir GLÖGGT og Skattsins stemmdu nákvæmlega.

**VSK til greiðslu: 294.926 kr. Mismunur milli skýrslna: 0 kr.** Endanleg móttökustaðfesting Skattsins og greiðsla eru ekki sýnd í fyrirliggjandi gögnum og eru því ekki merkt staðfest.

Skýrslan tekur við af `GLOGGT-AFHENDING-2026-12-04.md`, sem var lesin við skýrslugerð. Hún byggir á samtali eiganda, skjámyndum, terminal-niðurstöðum og skýrslum Astra/Codex og GitHub Copilot. Ekki var sjálfstæður aðgangur að C:\GLÖGGT, GitHub, Vercel eða Production-gagnagrunni við samningu. Staðfestingar hér merkja sýnilega sönnun eða tilgreinda skýrslu verkfæris, ekki óháða kóðarýni. Engin áreiðanleg heildartímaskrá liggur fyrir; ekki áætla vinnustundir afturvirkt.

## 2. Lokastaða Git og útgáfu
| Commit | Tilgangur | Staða |
|---|---|---|
| 90735ff | Endurbygging tillagna úr staðfestum gögnum | Fyrri afhending |
| 624ef3f | Námundun í heilar krónur | Afhent, raunpróf síðar staðfest |
| aa86ffc | Lokafrágangur fyrri afhendingar | Pushað á main samkvæmt fyrri skýrslu |
| 3756a43 | Lokalagfæring töflufylgiskjala | Innifalin í 85fa4b7 |
| 85fa4b7 | Excel/CSV-afhending | Production virk að morgni 07.12. |
| ec07ebf | Vinnulógur og eigandapróf Excel | main og codex/shared-receipt-tables samræmd við GitHub kl. 08:35 |
| d5eef73 | Prentmyndmörk og sjálfstæð skjalasýn | Astra, grunnur næstu lagfæringar |
| 22985d4 | Varðveita staðfest myndmörk við enduropnun | Copilot, Production virkjuð að kvöldi 07.12. |
| 67e03a6 | feat: defer entire Excel statements | Commit/push staðfest; hópaðgerð sýnileg og vinnulisti hreinsaður í Production |

**Nýjasta afhendingargrein:** `codex/receipt-print-cleanup`. Terminal staðfesti HEAD og origin á `67e03a6`, hreina vinnumöppu eftir push. Vercel Production-smíð var endurræst úr Preview með Production valið og sjálfvirka lénatengingu óvirka; eigandi fékk leiðbeiningar um Promote og nýi hnappurinn birtist á gloggt.is. Nákvæm Vercel-staða Ready · Current og commit-tenging aðalléns síðustu útgáfu skal staðfest einu sinni næst. Ekki endurbyggja ef rétt útgáfa er þegar virk.

**Mikilvægt:** main var síðast sannanlega samræmd á `ec07ebf`. Engin sönnun liggur fyrir um að 22985d4 eða 67e03a6 hafi verið sameinuð main. Ekki rugla hreinni vinnugrein saman við samræmda aðalgrein. Nýjustu Production-raunpróf og athugasemdir dagsins eru ekki staðfest skráð í canonical vinnulóg eftir afhendingu. Afmarkaður Git-frágangur bíður.

## 3. 05.12.2026 — Nova og bókhaldsþekking
Fyrri skýrsla 04.12. skildi eftir ólokið raunpróf Nova #345/#766: eldri vistuð bókunardrög sýndu 5.395,51; 160,49; 999,75 og 333,25 kr. Þau voru ekki endurreiknuð við einfalda endurhleðslu.

Raunpróf 05.12. sýndi heilar krónur: 5.396 + 160 + 1.000 + 333 = 6.889 kr. Upprunaleg fjárhæð farsímareiknings 6.690 kr., kröfustofnun 199 kr., grunnur án VSK 5.556 kr., VSK 1.333 kr. Afleidd skipting 6.690 × 5.556 / 6.889 ≈ 5.395,51 og afgangur 160,49; 75% af 1.333 = 999,75 og 25% = 333,25. Niðurstaðan var staðfest sem afleidd reiknigildi en ekki prentuð frumgildi. Námundun varðveitir samtölu. Nova 31.10. er nú sýnileg bókuð sem fylgiskjal 665, 6.889 kr.

**Varanleg regla:** varðveita prentuð frumgildi, aðgreina afleidda útreikninga, rekja uppruna, bóka í heilum krónum með samræmdri samtölu. Ekki endurvekja Nova-rannsókn nema ný sönnun sýni frávik. Endurbygging má nýta staðfesta þekkingu án handvirkrar stofnunar reglna; ekki yfirskrifa eldri lokabókanir.

## 4. 05.–06.12.2026 — Sameiginleg Excel/CSV-móttaka
### Tilefni
Sturla afhenti hreyfingayfirlit vegna kílómetragjalds í stað einstakra PDF-reikninga. Tryggingafélög geta einnig afhent hreyfingayfirlit. Eigandi hafði áður notað Excel-innflutning; fyrra viðmót leyfði .xlsx/.csv (6877929), en sameiginleg skráavörn frá 27.11. (433a40b samkvæmt greiningu) hindraði vistun. Bankainnflutningur er ekki rétta móttökuleiðin fyrir kostnaðar-/kröfuyfirlit.

### Útfærsla
- Ein móttaka `/fylgiskjol/nytt` fyrir PDF, myndir, XLSX og CSV; óbreytt frumskjal, frumugildi, uppruni og tenging við línu.
- Eitt frumskjal getur myndað margar sjálfstæðar bókunareiningar í fyrirliggjandi gagnalíkani Receipt/AiDetectedDocument.
- Dálkatillögur sem bókari staðfestir; valkvæð endurnýting dálkatenginga innan fyrirtækis. Engin formúluframkvæmd, OCR eða AI við töflulestur; afmörkuð skráavinnsla.
- Aðgreina álagningu, leiðréttingu, greiðslu, endurgreiðslu og vexti; bankagreiðsla er uppgjör, ekki nýr kostnaður.
- Sýnileg tengd hreyfing eftir viðskiptaaðila, gjaldgrunni og tímabili er vísbending, ekki staðfest afstemming.
- Dagsetning dd.mm.yyyy, lýsandi bókunartexti, bílnúmer, tímabil og sjálfstæð vinnustaða.

### Þróunarferill
Grein `codex/shared-receipt-tables`: c20853c og 62b8bdf (upphafleg útfærsla/skjölun, 50 próf samkvæmt skýrslu), a2821dc og beb0ebd (þéttara viðmót, 48 próf og Webpack-smíð), 3756a43 og 85fa4b7 (lokafrágangur, 26 afmörkuð próf, TypeScript/ESLint og Webpack 72/72 síður samkvæmt Astra). Endurgreiðslur greindar út frá frumtexta, ekki harðkóðuðum Skattsreglum. Gervitryggingayfirlit prófað; raunveruleg tryggingaskrá fannst ekki í afmarkaðri leit. Windows Turbopack-vandamál óleyst; Webpack tókst. Engin ný gagnagrunnsschema samkvæmt skýrslu.

Staðbundið umhverfi: localhost 127.0.0.1:3126; einangraður PostgreSQL 127.0.0.1:55434; aðgangsupplýsingar í C:\GLÖGGT\.scratch\table-receipts\EIGANDI-ADGANGUR.txt. Ekki nota eldri preview-prófunarnotanda eða flytja prófunargögn í Production. Ekki afhenda lykilorð eða tengistrengi með skýrslu.

## 5. 07.12.2026 morgun — Excel Production og raunpróf
Storage-bucket `fylgiskjol` staðfest sem einkageymsla án MIME-takmörkunar sem útilokar XLSX/CSV. Engin Storage-breyting nauðsynleg. Production Staged 85fa4b7 Ready, síðan virkjað á gloggt.is. Vercel-auðkenningu lokið af eiganda. Ekki endurbyggja fyrirliggjandi Ready-smíð.

Kl. 08:06 hlóð eigandi upp raunverulegu frumskjali hjá Sturlu: `1796630735680-Hreyfingar_02.12.2026_20_42.xlsx`. Vinnublað Hreyfingar; 21 lína með fyrirsögn; 20 sjálfstæðar óbókaðar einingar eftir staðfestingu dálkatenginga. Viðskiptaaðili Skatturinn, BJE62, fjárhæðir og tímabil birtust. Engin sjálfvirk bókun. Vinnulógur og Git samræmd kl. 08:35 á ec07ebf; main og Excel-grein með 0/0 fráviki.

Raunpróf sýndi að drög línu 5 (4740 debet, 2000 kredit, 30.531 kr.) færðust inn í hefðbundið bókunarviðmót; merking yfirfarið varðveittist. Lína 7 nýtti 4740 og vísaði í Yfirferð #770, en kreditlykil og staðfesta VSK-meðferð vantaði. Lína 9 lagði rétt til leiðréttingu en ekki öfuga lykla. Lína 2 var yfirfarin með drögum um endurgreiðslu (1510/2000, með fyrirvara um eldri inneign). Engin endanleg bókun kílómetragjalds staðfest. Ekki álykta að allar línur hafi verið vistaðar samkvæmt ráðleggingum í spjalli.

## 6. Kílómetragjald BJE62 — varðveitt vinnustaða
Frumskjal Skattsins inniheldur hreyfingar frá 04.09. til 01.12. vegna tímabila júlí–nóvember. BJE62 Ford Ranger. Ekki færa allar línur sem kostnað. Bankayfirlit barst ekki 07.12. og raunverulegt fjárstreymi er því óafstemmt.

| Lína | Dagsetning | Tímabil | Hreyfing | Frumfjárhæð kr. |
|---|---|---|---|---:|
| 2 | 04.09. | 07 | Endurgreiðsla | 1.877 |
| 3 | 04.09. | 07 | Peningar/greiðsla | 2 |
| 4 | 04.09. | 07 | Vextir/álag | -10 |
| 5 | 28.09. | 09 | Álagning | 30.531 |
| 6 | 01.10. | 09 | Greiðsla | -30.531 |
| 7 | 28.10. | 10 | Álagning | 17.222 |
| 8 | 28.10. | 08 | Leiðrétting | -3.257 |
| 9 | 28.10. | 09 | Leiðrétting | -13.865 |
| 10 | 28.10. | 08 | Peningar/greiðsla | 6 |
| 11 | 28.10. | 08 | Vextir/álag | -28 |
| 12 | 31.10. | 08 | Vextir/álag | -2 |
| 13 | 01.11. | 10 | Greiðsla | -17.222 |
| 14 | 04.11. | 08 | Endurgreiðsla | 3.282 |
| 15 | 04.11. | 09 | Endurgreiðsla | 13.922 |
| 16 | 04.11. | 08 | Peningar/greiðsla | 1 |
| 17 | 04.11. | 08 | Vextir/álag | -2 |
| 18 | 04.11. | 09 | Peningar/greiðsla | 15 |
| 19 | 04.11. | 09 | Vextir/álag | -72 |
| 20 | 26.11. | 11 | Álagning | 9.125 |
| 21 | 01.12. | 11 | Greiðsla | -9.125 |

September: 30.531 − 13.865 = 16.666 kr. Október: 17.222 kr. samkvæmt yfirliti. Samtals 33.888 kr. fyrir gjaldtímabilin tvö, án annarra liða. Ágúst samkvæmt fyrri tilkynningum: 33.415 − 3.257 = 30.158 kr. Endurgreiðslur 04.11. eru samtals 17.204 kr.; athuga hvort þær komi í einni eða tveimur bankahreyfingum. Leiðréttingar ágúst/september samtals 17.122 kr. Mismunur 82 kr. krefst rekjanlegrar skýringar, ekki giskunar. Septemberhreyfingar 5,6,9,15,18,19 summa núll í yfirliti; það sannar ekki bankaafstemmingu. Formerki vaxtaliða og smágreiðslur þarf að túlka með heimildum.

Bókunarhugmynd (ekki endanleg heimild): álagning D4740/K2000; lækkun D2000/K4740; greiðsla D2000/K1510; endurgreiðsla D1510/K2000 ef inneign var áður færð þar. Staðfesta eldri bókanir, bankahreyfingar og rétta skuld/kröfulykla áður en bókað er. Ekki tvíbóka bankafærslur. Kílómetragjald án innskatts í þessu uppgjöri. Vinnslu frestað, ekki færa frumdagsetningar til næsta tímabils.

## 7. 07.12. síðdegi — Prentlagfæring
Eigandi prentar við hverja bókun til að fá fylgiskjalsnúmer og bókhaldslykla með skjalinu. Kassastrimlar koma úr eigin GLÖGGT/mobile myndavél. Fylgiskjal 637 (KFC, 2.924 kr.) sýndi ljósan hliðarbakgrunn, óþarfa tónereyðslu; eldra 580 sýndi snyrtari mynd á dökkum viðarbakgrunni. Fyrri sjálfvirk vörn hafnaði óöruggri jaðragreiningu til að skera ekki af texta. Prentleið reyndi þegar sjálfvirka snyrtingu. Sjálfstæð frumskjalasýn notaði annað viðmót og vantaði upplýsingaspjald.

Astra útfærði handvirk staðfest myndmörk sem prentun og sýn nýta og endurnýtti upplýsingaspjald í sjálfstæðri skjalasýn. Commit d5eef73, staðbundin mynd-/prentpróf og TypeScript staðist samkvæmt skýrslu; eldri lint-villur. Eigandapróf localhost ólokið vegna vafratóls og kvóta; Astra stöðvaðist kl. um 16:40, endurnýjun sýnd kl. 21:13. Ekki þörf á nýrri áskrift.

Copilot tók við í VS Code, lagaði galla þar sem núllmörk gátu yfirskrifað áður staðfest mörk við enduropnun. Afmörkuð próf, TypeScript og lint nýrrar breytingar stóðust samkvæmt skýrslu. Commit 22985d4 pushað. Production-smíð Ready 2:50 og Promote af eiganda. Raunpróf 637: sjálfvirk snyrting enn ekki næg; handvirk stilling sýndi ramma og sleða. Eigandi valdi mörk um efri 5,5%, hægri 34,5%, neðri 3%, vinstri 23% (dæmi fyrir þetta skjal, ekki almenn sjálfgefin regla). Prentforskoðun sýndi snyrtan strimil, hvít svæði utan hans og fylgiskjalsnúmer 637, D4910/K2230, 2.924 kr. Eigandi taldi lausn nothæfa en upplýsingastimpil mögulega of smáan.

**Bráðabirgðalausn samþykkt til vinnu:** mörk vistast aðeins í vafra. Þetta er ekki varanleg útfærsla. Sjálfstæða skjalasýnin fékk upplýsingaspjald í kóða en sérstakt Production-raunpróf þess var ekki sýnt. Endanleg pappírsprentun/læsileiki á fleiri skjölum óstaðfest. Ekki breyta frumskjölum eða bókhaldsupplýsingum til að snyrta.

## 8. 07.12. kvöld — Excel-hópaðgerð til að halda áfram bókun
Eigandi þurfti að fresta ókláruðu kílómetragjaldi vegna VSK-skila. Óunnar og yfirfarnar hreyfingar trufluðu vinnuflæði; „Bíður eftir afgreiðslu allra fylgiskjala“ hafði sést. Ekki var sýnt nákvæmt API-villusvar sem sannaði almenna bókunarlæsingu. Eyðing ekki rétt lausn. Copilot fann að núverandi til-hliðar-aðgerð náði aðeins til valinnar línu.

Hópaðgerð á forsíðu hreyfingayfirlits setur óunnar, drög og yfirfarnar óbókaðar línur til hliðar. Aðeins needsAttentionAt breytist samkvæmt Copilot; sama fyrirtækjalæsing og bókun. Bókaðar/endanlega afgreiddar línur og reikningstöflur undanskildar; eldri til-hliðar tímastimplar varðveittir. Hægt að taka línur aftur til yfirferðar hverja fyrir sig. Frumskjal, dagsetningar, drög og yfirferð eiga að varðveitast. Engin sjálfvirk bókun eða eyðing.

Tvö markviss einingapróf, TypeScript, afmarkað ESLint og diff-check stóðust samkvæmt Copilot; fyrirliggjandi lint-villur í eldri skrám. Átta skrár í commit:
- app/actions/receiptActions.ts
- app/fylgiskjol/[id]/page.tsx
- components/TableReceiptPanel.tsx
- components/TableReceiptReview.tsx
- docs/GLÖGGT-VINNULOG.md
- lib/i18n/table-statement.ts
- lib/receipts/table-workflow.test.ts
- lib/receipts/table-workflow.ts

Eigandi framkvæmdi commit/push sjálfur í PowerShell eftir endurteknar heimildahindranir Copilot. 67e03a6, 190 innsetningar og 3 eyðingar, push 22985d4..67e03a6 staðfest, hrein vinnumappa. Production Redeploy og Promote; kl. 20:13 nýr hnappur sýnilegur „Setja allar óbókaðar hreyfingar til hliðar“. Fyrstu tvær línurnar þegar til hliðar, aðrar óunnar/yfirfarnar. Síðar almennur vinnulisti án Skatts-Excel-hreyfinga og bókuð VSK-gögn. Þetta staðfestir nothæfa lausn í raunvinnu. Endurheimt einstakrar línu með óbreyttum drögum eftir hópaðgerð ekki sérstaklega raunprófuð. Ekki endurvirkja yfirlitið bara til að prófa í Production.

## 9. VSK-uppgjör Sturlu — 07.12.2026
Uppgjörstímabil 2026-40 (september–október), gjalddagi 07.12.2026. Eigandi taldi öll mikilvæg VSK-gögn tiltæk. Bankayfirlit ekki komið; tryggingar og kílómetragjald bíða. Olís-fylgiskjöl september voru sýnileg bókuð (fimm, 52.777 kr. samtals); engin ný október-heimild staðfest. Tveir Epli-reikningar 5.990 kr. hvor með mismunandi kvittunarnúmer samkvæmt eiganda; ekki tvírit.

Bókaðir sölureikningar 642 (02.09., 830.800 kr. með VSK) og 657 (01.10., 905.200 kr. með VSK) gefa 670.000 + 730.000 = 1.400.000 kr. án VSK og 336.000 kr. útskatt. Uppgjör GLÖGGT staðfesti sömu fjárhæðir. Innskattur 41.074 kr. samkvæmt GLÖGGT; 7 bókaðar VSK-færslur í sundurliðun. Ekki sjálfstæð endurskoðun einstakra innskattslína hér.

| Skýrsluliður | GLÖGGT | Skatturinn eftir leiðréttingu |
|---|---:|---:|
| A — 24% velta | 1.400.000 | 1.400.000 |
| B — 11% velta | 0 | 0 |
| C — undanþegin velta | 0 | 0 |
| D — útskattur | 336.000 | 336.000 |
| E — innskattur | 41.074 | 41.074 |
| F — álagning | 294.926 | 294.926 |
| G — álag | 0 | 0 |
| H — til greiðslu | 294.926 | 294.926 |

Eigandi leiðrétti víxlun 41.047 → 41.074 í innslætti Skattsins; mismunur eftir leiðréttingu 0. RSK-skýrsla sýnd og móttekin í GLÖGGT sem nýtt óyfirfarið fylgiskjal 07.12. 294.926 kr. Annað nýtt óyfirfarið Skatts-fylgiskjal 05.12. 66.040 kr.; staðfesta eðli áður en bókað. Nóvember/desember-fylgiskjöl bíða. VSK-skýrslan sjálf er ekki nýr innskattur eða sala; gæta að uppgjörslyklum 2510, 2520, 2590 og greiðslu, fyrri bókunum og tímabilalokun. Ekki bóka eða greiða sjálfkrafa.

**Móttökukvittun/endanleg skil og greiðsla:** ósönnuð í skjámyndum. Athuga stöðu á morgun, ekki senda skýrslu aftur nema staðfest sé að skil hafi ekki farið fram. Ef greiðsla óstaðfest skal eigandi athuga stöðu hennar. VSK-uppgjör er ekki fullnaðarbókhald ársins.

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

## 12. Afhendingarvandamál — lærdómur, ekki endurtekningar
- Astra/Codex náði kvóta í miðri prentvinnu. Copilot tók við á sama vinnusvæði og nýtti commit, lagaði afmarkaðan viðbótargalla. Ekki endurtaka rannsóknir milli verkfæra; nota vinnulóg og commit.
- Preview-smíðar á vinnugreinum sýndu Error, að minnsta kosti prentgrein vegna fyrirliggjandi DATABASE_URL-vörn samkvæmt Copilot. Staðbundin npm run build mistókst vegna vantar DATABASE_URL; ekki sjálfkrafa kóðagalli. Ekki breyta öryggisvörnum eða sækja Production-leyndarmál til að leysa Preview.
- CLI-upphleðsla taldi 40.974 skrár, yfir 15.000 skráa hámarki samkvæmt Copilot. TGZ-tilraun tók langan tíma; bakgrunnsskipun stöðvuð. Vercel sýndi síðar samt Ready Production-smíð 22985d4. Ekki ræsa samhliða smíðar eða treysta eldri stöðuskýrslu þegar ný skjámynd sýnir Ready.
- Vercel Redeploy úr GitHub Preview-útgáfu með Production valið og custom domains auto-assignment óvirkt virkaði við afmarkaða kvöldafhendingu. Promote aðeins eftir Ready og rétt commit. Ekki breyta umhverfisbreytum, lénastillingum eða RLS til að stytta ferlið.
- Assisted permissions Copilot gaf misvísandi upplýsingar um hvort commit/push hefði tekist. Eigandi staðfesti staged lista í PowerShell og framkvæmdi sjálfur commit/push; raunúttak ræður, ekki ályktun úr heimildaglugga.
- Business-vinnusvæði áður deactivated; ekki virkja aftur til að leysa þróun. Staða innheimtu og kvóta óstaðfest nú. Hliðarverkefni Gmail-síur gegn Facebook/verslunartilkynningum ekki staðfest lokið og ekki forgangur GLÖGGT.

## 13. Morgun 08.12.2026 — nákvæm endurkomuleið
**Byrja á bókhaldsstöðu, ekki nýrri þróunarlotu.**
1. Lesa þessa afhendingu og síðustu færslur canonical `docs/GLÖGGT-VINNULOG.md`. Staðfesta hvort VSK-skila-/móttökukvittun liggi fyrir og hvort greiðsla hafi farið fram. Ekki endursenda án ástæðu.
2. Staðfesta í einni athugun virka Vercel-útgáfu og Git-stöðu. Nýjasta þekkta grein er codex/receipt-print-cleanup á 67e03a6. main síðast staðfest ec07ebf. Ef enn ósamræmt: varðveita vinnulóg og raunpróf, fast-forward sameining ef möguleg og samþykkt, push og staðfesta. Ekki force-push eða yfirskrifa óskyldar breytingar. Athuga að push getur ræst sjálfvirka smíð; ekki endurvirkja eldri Production.
3. Staðfesta stöðu nýrra Skatts-fylgiskjala 05.12. 66.040 og 07.12. 294.926 kr. og hvort þau eigi að bíða uppgjörs. Varðveita nýja VSK-skýrslu, ekki tvíbóka hana.
4. Athuga hvort bankayfirlit eða tryggingagögn hafi borist. Ef ekki, halda kílómetragjaldi til hliðar og vinna næstu afmörkuðu bókhaldsverkefni. Ekki giska á greiðslur eða endurheimta öll 20 skjölin til að prófa.
5. Velja eitt þróunarverkefni með eiganda þegar bókhald leyfir. Skrá verkefnalista kafla 10 og ÁRS-01 í canonical vinnulóg ef vantar; ekki hefja öll samtímis. Forgangur samkvæmt raunverulegum vinnuhindrunum og ársuppgjöri.

### Gögn sem eigandi þarf að afhenda að morgni
**Nauðsynlegt:** þessi MD-afhending; nýjasti `docs/GLÖGGT-VINNULOG.md`; ný Git-staða (texti úr skipununum að neðan); skjámynd af virkri Production ef auðvelt. VSK-móttökukvittun/stöðustaðfesting ef hún liggur fyrir (má fela persónuupplýsingar sem ekki þarf). Ekki senda allt bókhald eða allan gagnagrunn.

**Aðeins ef nýtt hefur borist:** bankayfirlit Sturlu september–október og viðeigandi nóvemberhreyfingar vegna endurgreiðslna, tryggingahreyfingayfirlit, ókomin fylgiskjöl. Frum-Excel Skattsins hefur þegar verið tekið inn; ekki hlaða aftur upp í GLÖGGT. Skattatilkynningar eru hjálparheimild, ekki jafngild bankasönnun. Ekki senda aðgangskóða, .env, tengistrengi, lykilorð eða DPAPI-leyndarmál.

PowerShell (lesaðgerðir; engin breyting):
```powershell
Set-Location 'C:\GLÖGGT'
git status --short --branch
git log -5 --oneline --decorate
git branch -vv
```

Ekki er nauðsynlegt að senda nýtt ZIP af öllu verkefninu nema raunverulega vanti kóða eða afhendingargögn. Ef eigandi þarf nýtt staðbundið afrit skal halda því aðskildu frá prufugögnum og leyndarmálum. Ekki eyða eldri afhendingarskýrslum.

## 14. Ófrávíkjanlegar reglur og lokastaða
- C:\GLÖGGT er aðalverkefnið; canonical vinnulógur docs/GLÖGGT-VINNULOG.md. Skrá unnin verk, tíma þegar staðfestur, ákvarðanir, rök, uppruna, próf, commit, afhendingu og næsta skref.
- Gögn fyrst, AI síðan. Engin sjálfvirk bókun. Bókarinn ber ábyrgð og tekur upplýstar ákvarðanir; GLÖGGT aðstoðar, ekki óþarfa hindranir. Fyrirtækjaafmörkun, heimildir og rekjanleiki haldast.
- Frumgögn óbreytt; leiðréttingar rekjanlegar; afleidd gildi aðgreind. Ekki eyða gögnum til að losna við vinnulista eða breyta dagsetningum til að færa kostnað á rangt tímabil.
- Engin ný prufuviðmót; staðbundin prófun í aðalkerfi með einangruðum gögnum. Production aðeins með afmörkuðu samþykki. Engin óþörf ný áskrift. G01, fjölskyldupakki, ökutækja-/lánavirkni og eldri bókanir ekki hluti af þessum lagfæringum.
- Vinna í afmörkuðum lotum, prófa nauðsynleg atriði en ekki endurtaka þegar sannanleg próf án tilefnis. Fylgja eftir Git-samræmingu svo Production fari ekki aftur á eldri kóða.

**Lokið:** Nova-raunpróf, Excel-móttaka og 20 einingar, handvirk prentsnyrting í raunforskoðun, hópfrestun Excel-yfirlits í raunvinnu, bókun VSK-gagna og nákvæmur samanburður VSK-skýrslu.

**Opið:** staðfest endanleg VSK-skil/greiðsla, Git/main og vinnulóg eftir kvöldafhendingar, bankagögn og afstemming, tryggingar/CSV-raunpróf, kílómetragjald óbókað, prentmörk varanlega, læsileiki stimpils og sjálfstæð skjalasýn, verkefnalisti og ársuppgjör 2026. Engin þörf á að leysa þetta allt í einni lotu.

**Vinnudegi lokið. Næsta lota hefst á staðfestingu stöðu, ekki endurtekningu dagsins.**
