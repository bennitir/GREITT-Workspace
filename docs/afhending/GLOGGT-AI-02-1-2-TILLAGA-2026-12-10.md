# AI-02.1–AI-02.2 — afmörkuð útfærslutillaga

Dagsetning: 10.12.2026. Grunnur: útgefinn kóði `e433526`, AI-01 lokaskjölun/main `620d538` og afhending 09.12., kaflar 9–12.

**Tillaga til samþykktar, ekki innleidd virkni eða heimild til schema-/Production-breytinga.** Gögn fyrst, AI síðan. Bókarinn ræður.

## 1. Umfang og hegðun

AI-02.1 stýrir ytri AI við fylgiskjalalestur og tengda Innsýn. AI-02.2 sýnir hvaða gögn voru lesin og hvers vegna lestur er ófullnægjandi. Núverandi móttaka, `/fylgiskjol`, skjalasýn, stillingasíða, OCR-01 framvinda og bókhaldsvarnir eru endurnýtt. Engin ný prufusíða eða hugbúnaðarsöfn.

| Fyrirtækjastilling | Venjulegur lestur, móttaka og hóplestur | Sérstök AI-aðgerð |
|---|---|---|
| `OFF` — AI óvirkt | Staðbundinn lestur eingöngu. Ófullnægjandi niðurstaða fer í sýnilega yfirferð. | Hafnað á þjóni, líka við beina beiðni. Engin AI-upphleðsla. |
| `ASK` — eftir ákvörðun bókara | Staðbundinn lestur eingöngu. Birtir skýringu og val ef AI gæti nýst. | „Lesa með AI“ fyrir tiltekið skjal; bókari staðfestir kostnaðaráhættu og að frumgögn fari til AI-veitu. |
| `AUTO` — eftir þörfum | Staðbundinn lestur fyrst; AI-fallback aðeins ef fullnægjandi niðurstaða næst ekki. | Fyrirliggjandi endurlestur áfram með vernd gildra gagna og skýrri ákvörðun. |

Stillingin er óháð `preparationMode` og breytir ekki heimild til samþykktar eða bókunar. Ekki bæta við sjálfvirkri bókun. Staðbundin, afleidd Innsýn helst virk. ASK-samþykki fyrir lestur heimilar ekki sjálfkrafa annað gjaldskylt DEEP_AI-kall; það þarf eigin ákvörðun og skýrt umfang. Enginn nýr AI-hóphnappur í þessum áfanga.

## 2. Þjónsinngangar staðfestir í núverandi repo

| Staður | Breyting í samþykktri framkvæmd |
|---|---|
| `app/actions/receiptActions.ts`: móttaka, `analyzeReceiptWithAIInternal`, einstaklings-/hóplestur og endurlestur | Miðlæg fyrirtækjastefna eftir staðbundna tilraun, áður en AI-client er stofnaður; endurathugun rétt fyrir `files.create` og `responses.create`. |
| `runAutomaticInsightForDocuments` í sömu skrá | Afleidd staðbundin Innsýn má halda áfram; sjálfvirk DEEP_AI vinnsla fær sömu stefnu og þarf AUTO. |
| `app/actions/insightActions.ts`, `lib/insight/auto-enqueue.ts` | Staðfesta heimild og fyrirtæki; biðverk fær ekki sjálfstæða ótakmarkaða AI-heimild. |
| `lib/insight/worker.ts`, `lib/insight/document-analyzer.ts` | Athuga núverandi stefnu/heimild í worker og aftur fyrir bæði AI-upphleðslu og responses. Þetta nær einnig worker/scheduler API-leiðum sem kalla sama worker. |
| `app/actions/bookkeepingSettingsActions.ts` og núverandi fyrirtækjastillingasíða | Vista rofa með fyrirliggjandi ADMIN-stillingaheimild og AuditEvent. Almennur bókaralestur notar áfram undirbúningsheimild; ekki víkka hlutverk. |

Leit í `app`/`lib` fann einnig AI fyrir bankamynstur (`app/banki/ai-actions.ts`), tillögur að reikningslyklum (`app/actions/companyActions.ts`) og Work10-þýðingar (`lib/work10/translation-service.ts`). Þessir eiginleikar eru utan þessa rofa og verða ekki breyttir. Viðmót nefnir því „AI við fylgiskjöl og tengda Innsýn“, ekki „allt AI“. Leitin kortleggur núverandi beina OpenAI-innganga; við framkvæmd þarf einnig að rekja öll köll í sameiginlegu aðgerðirnar.

## 3. Afmörkuð gagnalíkansþörf — sérstakt samþykki þarf

Tillaga um eina viðbótarmigration, án eyðingar eða endurskriftar eldri bókunargagna:

- `CompanyBookkeepingSettings.receiptAiMode`: enum `OFF | ASK | AUTO`.
- `CompanyBookkeepingSettings.receiptAiPolicyVersion`: heiltala; hækkar við breytingu svo eldri biðheimild geti ekki orðið gild aftur eftir OFF→ASK/AUTO.
- `Receipt.readingDiagnostic`: nullable JSON með útgáfustýrðri niðurstöðu síðustu tilraunar, einnig þegar ekkert greint undirskjal verður til. Eldri lestrargögn/undirskjöl haldast óbreytt.

Tillaga að sjálfgefnu gildi er **OFF**, bæði fyrir ný fyrirtæki og við innleiðingu hjá þeim sem fyrir eru; þetta breytir núverandi sjálfvirkni og þarf því afdráttarlaust samþykki eiganda. Vantar stillingu eða lestur hennar bilar: ekkert AI-kall. Engin harðkóðun Sturlu. Ef eigandi vill annað fyrir tiltekin fyrirtæki er það sérstök staðfest stillingaákvörðun, ekki ályktun út frá `preparationMode`.

Fyrirliggjandi `AuditEvent` geymir breytingar stillingar, hver heimilaði AI og afmarkaðar tilraunamælingar. Núverandi `InsightProcessingItem.resultMetadata` getur geymt þjónsmyndaða, tilgangsbundna samþykkisvísun fyrir biðverk. Engin ný almenn biðröð eða kostnaðarbókhald; raunnotkun áfram í núverandi AI-notkunarskrá.

Samþykkja þarf migration og sjálfgefin gildi áður en jafnvel þróunarschema er breytt. Prófa migration aðeins á einangruðum grunni eftir samþykki. Production-migration og afhending eru annað samþykkisskref. Gamall kóði virðir ekki nýjan OFF-rofa: afhending þarf samræmda skiptingu vefþjóna/workera og má ekki lofa AI-banni meðan gamlir keyrsluaðilar eru virkir. Ekki rúlla til baka í útgáfu án varnar og halda því fram að OFF virki áfram.

## 4. Lokun hjá þjóni og samtímavinnsla

Miðlægur þjónshluti leysir fyrirtæki út frá heimilaðri færslu; tekur ekki company-id eða `allowAi=true` frá vafra sem sönnun heimildar. Endurnýtir núverandi fyrirtækja-/hlutverkavarnir og lestrarlæsingu. Geymir ekki stefnu í langtíma-cache yfir heilan hóp.

Í ASK er samþykki bundið við notanda, fyrirtæki, tiltekið skjal/frumgagnahash, tilgang og stefnuútgáfu. Endurstaðfesta aðgang þegar worker tekur við. Endurtilraun notar ekki samþykkið til ótakmarkaðra nýrra greininga; óstaðfest netsvar kallar ekki sjálfvirkt á annað AI-kall. Fyrir biðverk er núverandi atomísk job-claim/idempotency endurnýtt.

Stefnubreyting og heimild til að hefja hverja ytri aðgerð þurfa sameiginlega stutta röðun á fyrirtæki á þjóni. Skilgreina upphaf við staðfesta úthlutun slíkrar heimildar; aðgerð sem fær hana áður en OFF er vistað telst þegar hafin. Engin ný úthlutun eftir OFF. Endurathuga fyrir responses jafnvel þótt file-upload hafi þegar verið heimilað. Ekki halda gagnagrunnsfærslulæsingu í gegnum langt AI-kall. Samtímapróf verða að staðfesta þessa röð, ekki aðeins athuga rofa í UI.

Þegar OFF er valið bíður óræst AI-vinna eftir ákvörðun og verður ekki tekin sjálfkrafa aftur og aftur af worker. Kall sem þegar er hafið getur lokið og kostað; ekki lofa afturköllun gjalds. Niðurstaða þess má varðveitast sem óyfirfarin tillaga ef frumgögn og vinnslulæsing eru enn gild, en má ekki yfirskrifa nýrri vinnu bókara eða ræsa frekari AI-vinnu.

## 5. AI-02.2 — niðurstaða sem bókari getur metið

Í núverandi skjalasýn verða aðskildir kaflar „Frumtexti úr PDF“ (`sourceText`, óbreyttur og aðgangsstýrður) og „AI-samantekt“ (`ocrText` þegar við á). Textinn er birtur sem texti, ekki keyranlegt HTML. Frumtexti fer ekki í almennan logg.

Lestrarstaða geymir: aðferð, sniðauðkenni/útgáfu, frumgagnahash, tíma, hvaða atriði fundust og hvaða staðfestingar stóðust. Vísar sér til seljanda, dagsetningar, númers, heildar, vörulína, VSK og greiðslu; „fannst“ jafngildir ekki „sannreynt“.

Staðbundnir lesarar skila útgáfustýrðri niðurstöðu með ástæðukóðum, t.d. `NO_TEXT_LAYER`, `UNSUPPORTED_LAYOUT`, `INCOMPLETE_LINE`, `TOTAL_MISMATCH`, `VAT_UNRESOLVED` eða `ROUNDING_UNRESOLVED`. Skrá raunverulegt hafnarskilyrði úr lesaranum; ekki giska á ástæðu út frá AI-fallback. Þar sem nákvæm ástæða fæst ekki enn skal sýna það skýrt. Í þessum áfanga er ástæðuskilum bætt við núverandi lesara en Olís-dálkagreining ekki endursmíðuð.

Stöðuflokkar: ólesið; staðbundið lesið/sannreynt; AI-lesið/þarf yfirferð; að hluta/þarf yfirferð; bilun; AI óvirkt eða bíður ákvörðunar. Birt AI-öryggi (t.d. 94%) verður aldrei sjálfstætt sannprófunarviðmið eða bókunarheimild.

Sama sameiginlega stöðumat er notað í lista, skjalasýn og vali hóplestrar. Tímastimpill, `processingVersion` eða greiningarvillutexti einn sannar ekki lokið lestur. Hlutaniðurstaða helst sýnileg í einni vinnuröð, með skýrri framhaldsleið. Gildar eldri niðurstöður, handvirk drög og bókanir eru vernduð; enginn almennur endurlestur eða bakfylling. Endurlesa má aðeins með sérstakri aðgerð þegar það er heimilt. Ný diagnostic-færsla má ekki óvart útiloka enn ólesið skjal vegna núverandi athugunar á `ocrStatus`/`lastAnalyzedAt`.

Mæling tilraunar: liðinn tími, aðferð, fjöldi AI-upphleðslna/kalla, tengd raunnotkun og kostnaður. Tilraun án ytri kalla sýnir 0 köll/0 kr. Óstaðfest svar eða óþekktur kostnaður birtist óstaðfestur, aldrei sem 0 kr. Uppfæra OCR-01 niðurstöður án uppsöfnunar gamalla skilaboða; loka aðeins viðkomandi aðgerð.

## 6. Samþykkispróf eftir framkvæmdarsamþykki

1. OFF: 0 `files.create` og 0 `responses.create`, líka án API-lykils, með PDF án textalags, parser-höfnun, móttöku, beina þjónsaðgerð, endurlestur og allar Innsýn-leiðir. Mock/spy á báða innganga; ekkert gjaldskylt kall.
2. ASK: venjulegur lestur/hópur 0 köll; heimiluð stök aðgerð nær mock-veitu. Röng fyrirtækisheimild, afturkölluð notendaheimild, breytt frumskjal eða gömul stefnuútgáfa fá höfnun.
3. AUTO: staðbundin fullgild niðurstaða 0 köll; höfnun fer í mock-fallback. AI-öryggistala ein uppfyllir ekki sannprófun.
4. Rofaskipti í miðjum hópi og áður en worker byrjar stöðva nýja AI-vinnu. Rofaskipti milli upload og responses stöðva seinna kallið. Þegar hafin aðgerð fær skýrt skilgreinda niðurstöðu, án endurtekningar eða yfirskriftar bókaravinnu.
5. Tímastimpill án niðurstöðu, villutexti einn, hlutaniðurstaða og gild eldri niðurstaða: rétt sýnileg röð, engin tvíbirting, enginn sjálfvirkur endurlestur gildra gagna. Engin sjálfvirk samþykkt/bókun; núverandi tvíritavarnir haldast.
6. Raunverulegt aðalviðmót á localhost með einangruðum gervigögnum: rofi, framvinda, aðskilinn frumtexti/samantekt, ástæða höfnunar og varðveisla innsláttar. Eigandi staðfestir áður en Production er rætt.

13 Olís-PDF, 28 vörulínur og 75.119 kr. viðmiðið tilheyrir AI-02.3–.6. Þau eru hvorki endurlesin né notuð sem staðhæfing um árangur þessa áfanga. Eldri próf eru ekki endurtekin nú; þetta er prófunaráætlun fyrir samþykkta framkvæmd.

## 7. Ákvörðun sem tillagan leggur fyrir eiganda

Samþykkja þarf afmarkaða framkvæmd AI-02.1–.2 á sérstakri grein, þrjá fyrirhugaða schema-reiti og OFF sem sjálfgefna hegðun. Núverandi ADMIN breytir rofa; bókari með undirbúningsheimild getur tekið ASK-ákvörðun. Production verður ekki hluti af því samþykki. PRINT-06, Olís-parser, AFS/BOK og önnur AI-notkun bíða áfram sjálfstæðra verkefna.
