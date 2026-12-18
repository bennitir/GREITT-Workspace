# LES-04 — varanleg lestrarþekking

## Mörk

| Þekking | Varðveisla | Notkun |
| --- | --- | --- |
| Bókhald fyrirtækis | AccountingPattern og AccountingPatternEvidence | Bókunar- og yfirferðarsamhengi fyrirtækis. |
| Almenn vöruþekking | GlobalProductKnowledge og GlobalProductKnowledgeEvidence | Fyrirliggjandi vöruflokkun. |
| Staðfestur lestrarreitur | Receipt og fyrirtækjabundinn AuditEvent | Reikningsnúmer eða reikningsdagur. Heimildir og leiðréttingar fylgja atburði. |
| Persónuleg lestrarvísbending | Endurreiknuð úr AuditEvent | Aðeins sami bókari hjá sama fyrirtæki við yfirferð. |
| Almenn lestrarþekking | Útgáfusafn í lib/receipts/reading/knowledge.ts og tilbúin sönnunargögn | Lesin af sameiginlegum field-evidence lesara við ræsingu. Regluauðkenni fylgir hverju samsvarandi gildi. |

LES-04 skrifar ekkert í bókhalds- eða vörulærdóm. Enginn viðskiptatexti, gildi, auðkenni, hösh eða kennitölur færast úr AuditEvent í reglupakka. Ekki nota afmáun eða sjálfvirkan útflutning til að búa til almenn prófunargögn. Einstök leiðrétting er fyrirtækjagagn.

## Rekstrarflokkun og lestrarþekking — 18.12.2026

[Regla eiganda um fjárhagsskjöl](LES-01-SAMEIGINLEG-LESTRARVEL.md) gildir einnig um varðveislu og endurnýtingu. Ef bókari flokkar lið utan rekstrar skal varðveita lesið gildi og uppruna þess fyrir heimilaða notkun í Innsýn. Venjulegur bókunarritill og yfirferð eru áfram í boði óháð rekstrartengslum. Innsýn nýtir sömu frumgögn samhliða bókun. Flokkunin ein telst hvorki leiðrétting á lestri né heimild til að sleppa sambærilegum liðum síðar. Gögn tengd kennitölu og ákvarðanir bókara haldast innan sömu fyrirtækja- og aðgangsmarka.

## Staðfesting og persónuleg endurnýting

LES-05 notar eitt yfirferðarform fyrir vistaðan hlutalestur. Hlutverk með undirbúningsheimild getur leiðrétt sjálfvistuð fyrirtækjadrög (reviewDraft). Einungis hlutverk með yfirferðarheimild má staðfesta með „Merkja yfirfarið“. Forskoðun er skrifvarin. Drög, upprunalegar tillögur, leiðréttingar og staðfest gildi eru aðgreind innan readingDiagnostic. Handvirk yfirferð ver gegn endurlestri. Gildi sem þegar voru skráð eru læst í þessu formi.

Þjónninn athugar fyrirtæki, heimild, stöðu, útgáfutíma, lestrarlæsingu, tengd gögn og frumtextahash. Ein gagnagrunnsfærsla vistar yfirferð, auðkenni yfirlesara, stöðu REVIEWED og atburði. Seljandi, númer, reikningsdagur og heild geta fyllt auða aðalreiti. Önnur yfirfarin gildi fylgja review.values. Viðskiptadagur, bókunardagur og eindagi eru aðskildir frá reikningsdegi. Hlutayfirferð stofnar engin bókunarskjöl. Venjuleg full yfirferð bókunarskjala og bókun eru áfram sjálfstæðar aðgerðir.

CONFIRM_READING_FIELD greinir á milli samþykkts og leiðrétts númers eða reikningsdags. Það er yfirlesari sem staðfestir leiðréttingu. Drög annars notanda mynda ekki persónulega vísbendingu fyrir höfund draganna. Yfirferð í öðru fyrirtæki hefur engin áhrif.

Ef staðfest gildi hefur eina ótvíræða línu með heiti og gildi geymist tengingin einkum sem línunúmer, heiti og gerð. Einungis leiðréttingar geta stutt persónulega vísbendingu. Tvö ólík skjöl með ólíkum frumhöshum og sömu reitamerkingu þurfa að vera til staðar. Nýtt gildi er lesið úr nýja skjalinu. Árekstrar, þekkt heiti, áður lesinn reitur, endurtekin samsvörun eða sama frumskjal útiloka vísbendingu. Fyrirspurn tekur síðustu 500 viðeigandi atburði viðkomandi notanda og fyrirtækis. Eldri sönnun getur því fallið úr notkun þótt varðveisla haldist.

Vísbending er aldrei vistuð í lestrargögnum sem aðrir sjá og fyllir ekki inn í reit. „Hætta að nota þessar leiðréttingar“ skráir WITHDRAW_READING_HINT með tilvísunum í fyrri sönnun. Atburðasagan og skráð gildi haldast. Nýjar óháðar leiðréttingar geta síðar myndað nýja vísbendingu.

## Stýrð útgáfa almennrar reglu

1. Setja hreinsað tilbúið afturhvarfstilvik í safnið áður en merkingu er breytt. Skrifa ný dæmi frá grunni. Hafa a.m.k. tvo sjálfstæða seljendur með mismunandi gildum, óháð prófunarskjal og neikvætt dæmi.
2. Bæta almennu heiti í lokaðan orðaforða ef þarf. Einkagögn geta ekki lagt til keyranlega segð. Aðeins kóði úr föstum orðaforða, reitur og tengsl eru möguleg tillaga. Tillagan sjálf veitir enga virkjunarheimild.
3. Skrá útgáfu í releases með PENDING. Prófa merkingu handvirkt á tilbúnum skjölum. Við staðfesta yfirferð bæta við hærri revision með VERIFIED og tilvísunum í óháð tilbúin dæmi. Hækka knowledgeVersion. Röng merking, óþekkt sönnun, ófullnægjandi fjöldi, tvíræð nýjasta útgáfa eða aukareitir halda reglu óvirkri.
4. Keyra node scripts/receipts/test-reading.cjs og TypeScript. Staðfesta nýja lestrarniðurstöðu á öðru skjali, tengingu við reglunúmer og neikvæð tilvik. Reglusafnið fylgir forritsútgáfu. Ný útgáfa þarf að innihalda kóða, sönnunargögn og sögu eldri reglna.
5. Við afturköllun bæta við hærri revision með REVOKED fyrir sama kóða. Ekki breyta eldri lestrartilraunum. Prófa að nýr lestur noti regluna ekki. Ný leiðrétting fær aftur nýja útgáfu og sömu sannprófun.

Prófdæmi í sjálfvirka prófasafninu notar sama lesara með og án reglupakka á tilbúnu skjali. Það birtist aldrei í daglegri yfirferð. Fyrsta útgáfa styður heiti og gildi í sömu línu fyrir reikningsnúmer og reikningsdag. Hún lærir ekki nýjar töflur, auðkenningarreglur eða fjárhæðareglur sjálfkrafa. Engin migration þarf fyrir þessa afmörkun. Miðlæg útgáfustýring óháð kóða og ótakmörkuð leit í einkasögu eru utan hennar.

## LES-05.1

Almenn lestrarvél LAYOUT_FIELDS_V5 heldur eldri útgáfum læsilegum. RECEIPT_NO@1 styðst við tvö tilbúin dæmi E og F, neikvæð próf og lestrarpróf í nýju ferli. Afmarkaður hermir í assistance.ts fær aðeins fastan kóða úr lokuðum orðaforða. Aðeins próf kalla á hermi. Hann líkir eftir OFF, ASK og AUTO, en veitir aldrei heimild í keyrsluumhverfi. Staðfestingarsvar getur ekki breytt virkum reglum. Útgáfustýrður pakki og ný sannprófun eru nauðsynleg. Virk AI-02 ákvörðun er áfram hjá ai-policy.ts. Við ósamhljóða svör fyrir eitt skjal varðveitir greining staðbundin gildi og sýnir samanburð. Enginn sjálfvirkur fjárhæðasamruni.

Fyrir miðlægar útgáfur án kóðabreytinga þyrfti síðar að hanna sérstaka gagnatöflu með samsettum lykli reglukóða og útgáfu, stöðu, gildissviði, tilvísunum í tilbúin próf, uppruna og afturköllun. Þangað færu engin frjáls textagildi úr fyrirtækjum. Slík breyting þarfnast sérstakrar skoðunar og samþykkis. Núverandi útfærsla notar fyrirliggjandi dálka og atburði.
