# LES-01 — sameiginleg lestrarvél GLÖGGT

Viðbót 15.12.2026 — [LES-04 um varanlega lestrarþekkingu, staðfestingar, fyrirtækjamörk og afturköllun](LES-04-LESTRARTHEKKING.md).

Samþykkt hönnunarregla eiganda 14.12.2026. Gildir um áframhaldandi þróun skjalalestrar.

## Sameiginlegt ferli og kjarni

Móttaka, PDF-textaútdráttur, síður, hash-/skjalatvítekningar, fyrirtækjaheimildir, canonical extraction, vistun, endurlestur og AI-02 stefna eru áfram fyrirliggjandi ferli. Ekki búa til hliðstæða skjalageymslu eða bókunarleið.

- `lib/receipts/reading/core.ts`: strangur íslenskur tölulestur, almanaksprófaðar dagsetningar, dd.mm.yyyy birting, nákvæmni prentaðra gilda, margfeldisvikmörk og samanburður prentaðs/afleidds gildis. Óháð seljanda, vörum, VSK-meðferð og skjalategund.
- `detailed-layout.ts`: sniðþekking sundurliðaðra kvittana. Þekktir hausar varpa dálkum yfir í merkingu; röð talnadálka má breytast. Verð/afsláttur með VSK, nettó, VSK-fjárhæð og heild eru aðskilin hugtök. Samtölulína notar skilgreind þrjú eða fimm sæti, ekki ágiskun út frá fjárhæðum.
- `suppliers.ts`: sjálfstæð seljandagreining. Nýir seljendur þurfa ótvíræða `Seljandi:` merkingu fyrir töflu í studda sniðinu; kaupandi er ekki seljandi. Fyrirliggjandi Olís-haussnið er afmörkuð auðkenningarregla, líka þegar PDF-textaröð setur haus á eftir töflu. Mótsagnir verða REVIEW.
- `detailed-reader.ts`: ein sameiginleg útfærsla vörulína, afslátta, VSK-fjárhæða, samtalna, uppruna og yfirferðarástæðna fyrir þessa sniðfjölskyldu. Aðal-selector er almennur; engin sér Olís-grein í action. Ófullkomin þekkt niðurstaða helst til yfirferðar, ekki sjálfvirkur AI-varalestur eða dýpri AI-Innsýn.
- `olis.ts`: þunn samhæfingarleið fyrir eldri köll og varðveitt próf; inniheldur enga sjálfstæða lestrar-/reiknivél.

## Gögn og viðmót

`localReadingEvidence` varðveitist í núverandi canonical extraction. Ný gögn hafa schemaVersion, sniðauðkenni, síðu/uppruna, seljandaheimild, dagsetningu, dálkamerkingu, hráar frumfrumur, línur, prentaðar samtölur, afleiddar línusummur og nákvæmar yfirferðarástæður. Sniðauðkenni er ekki auðkenni seljanda.

`ReadingEvidence` birtir **Lesin gögn og sannprófun**. Seljandi og snið eru gögn í rammanum. `readingDocuments` er almenn diagnostic-framsetning; eldri `olisDocuments`, `OLIS_DETAILED_RECEIPT_V1` og OLIS-ástæðukóðar haldast læsileg. Engin migration eða endurskrifun gamalla skjala þarf til að sýna þau. Eldra component-nafn vísar á sameiginlega birtingu. Dagsetningar lestrarramma og fylgiskjalayfirferðar nota dd.mm.yyyy.

Prentað gildi er ekki leiðrétt þegar reiknipróf bregst. Lesinn VSK er fjárhæð úr skjali, ekki sjálfvirk ákvörðun um hlutfall, innskatt eða frádráttarbærni. Lestrarstaða heimilar ekki bókun. OFF og fyrirtækjaheimildir halda sér.

## Mörk og næstu snið

Þessi áfangi er sameiginleg vél fyrir studdar textasniðnar sundurliðaðar kvittanir, ekki alhliða PDF-töflugreining eða OCR. Vörunúmer/lýsing eru fremst; sex skilgreindir talnadálkar og valkvæður lítraafsláttur fylgja. Prósentuafsláttur, verð án VSK, óþekktir hausar, almennir reikningar með öðrum merkjum og framhaldssíður án nauðsynlegra hausa eru ekki fullyrt studd. Óþekkt snið heldur fyrirliggjandi AI-stefnuhliði; OFF lokar AI.

Ný snið skulu skilgreina merkingu og uppruna reita, endurnýta kjarna og evidence-framsetningu og hafa raunlayout-/gervipróf. Ekki afrita heilan lesara eða bæta við sérviðmóti fyrir söluaðila. Sérstök auðkenningarregla má þekkja birgi án þess að sá birgir fái eigin reiknivél.

KM-01 á að nota sjálfstæða sniðlýsingu fyrir ökutæki/tímabil/km/taxta og sameiginlegar tölur, dagsetningar, uppruna og reikningssamanburð. Ekki varpa km-gjaldi í vöru-/VSK-snið til að fá aðgang að viðmóti. Almennar evidence-gerðir/viðmótsdálkar skulu útvíkkaðir eftir raunverulegu KM-sýni. Varðveittur km-samantektarlesari er áfram samantektarlesari, ekki staðfestur PDF-lesari.

Eldri POS/Konto/labeled lesarar eru ekki endurskrifaðir í þessari afmörkuðu lotu. Sameining þeirra síðar skal varðveita eigin sannprófanir; ekki skipta lausari tölulesara út í blindni. Ný vinna notar sameiginlega kjarnann.

## Sannprófun og eigandapróf

Fyrri 21 prófatilvik varðveitt; einungis væntir viðmótstextar færðir yfir í samþykkt almennt heiti og selector-hermir aðlagaður að sameiginlegu entry point. Ný próf staðfesta aðra seljendur/dálkaröð, dagsetningar, blandaðar VSK-fjárhæðir/afslætti, ósamræmi, seljandaóvissu, óþekkt snið, eldri vistun, PDF-textaútdrátt og KM-óháða reikniaðgerð. Raunveruleg ný seljendasnið utan gervigagnanna eru ekki fullyrt staðfest.

Prófunarleiðbeiningar: `docs/profunargogn/les01/README.md`. Niðurstöður og tími eru í canonical `docs/GLÖGGT-VINNULOG.md`.

## LES-02 — varðveitt reitamerking og hlutaniðurstöður

`reading/field-evidence.ts` bætir við sameiginlegum merktum reitum án þess að velja seljandasnið. Þetta er evidence-lag, ekki ný sjálfstæð reiknings-/bókunarvél. Hlutar fylgja núverandi diagnostic-vistun þegar full sniðtúlkun vantar; eldri textar geta sýnt sérstaklega merkta núverandi túlkun án endurskrifunar. Reitir með ólíkum prentuðum gildum halda öllum heimildum og verða óstaðfestir. Bókunardagur/eindagi verða ekki sjálfkrafa viðskiptadagur; samtals án VSK verður ekki sjálfkrafa nettó eftir afslátt.

Varanlegt safn og endurkeyrsla: `docs/profunargogn/LESTRARSAFN.md`, `node scripts/receipts/test-reading.cjs`. LES-02 niðurstaða og takmörk eru í `docs/afhending/GLOGGT-LES-02-2026-12-14.md`. Almenn reitamerking er útgáfustýrður kóði/próf, ekki persónulegur frumtexti eða fyrirtækjasértæk bókunarregla. Full pörun lausra PDF-dálka, seljandasönnun og prósentuafsláttur bíða næsta afmarkaða áfanga.
