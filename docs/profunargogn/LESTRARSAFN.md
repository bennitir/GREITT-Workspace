# Sameiginlegt lestrarprófunarsafn — útgáfa 1, 14.12.2026

## LES-04 — 15.12.2026

Keyra `node scripts/receipts/test-reading.cjs`. `reading/knowledge.test.ts` og `fixtures/les04.ts` bæta við tilbúnum dæmum. Nýr Node-ferill les sannprófað reglugangverk af diski. Annar nýr ferill tekur við raðgreindum tilbúnum leiðréttingum og finnur nýtt gildi í þriðja skjali. Þessi próf kalla ekki í gagnagrunn eða AI.

Frá útgáfufrágangi 16.12.2026 er tilbúna dæmið aðeins keyrt í prófi. Prófið í lib/receipts/reading/les05.test.ts birtir ReadingKnowledgeExample í minni, staðfestir reglu EN_NO@1 og sannreynir að venjuleg lestrargreining innihaldi engin sýnigildi. Bókunardagur er áfram aðgreindur frá reikningsdegi. Yfirlesari staðfestir með „Merkja yfirfarið“.

Sjá [reglur um varðveislu, heimildir og afturköllun](../arkitektur/LES-04-LESTRARTHEKKING.md). Sönnunargögn frá fyrirtæki tilheyra aldrei almennu prófunarsafni.

## LES-03B — 15.12.2026

`node scripts/receipts/test-reading.cjs` keyrir 75 próf, þar af tíu í `lib/receipts/reading/review.test.ts`. Gervigögn prófa undirsamtölur, tvítekningar á sömu og fleiri síðum, jafnháar línur, mótsagnir, marglínulýsingu, afslátt, námundun, aðilahlutverk, stöður, birtingu og varðveislu fyrri niðurstaðna. Hnit, tafla og samantekt eru heimildir sem geta lýst sömu fjárhæðum.

Ný staðbundin tilraun vistuð á [47](http://127.0.0.1:3126/fylgiskjol/47) og [49](http://127.0.0.1:3126/fylgiskjol/49) í AI-02 próffyrirtæki með OFF. Nota venjulega yfirferð án forskoðunar. Á 47 eiga 58.247 og 10.155 að stemma við 68.402. Á 49 eiga 72.581 og 17.419 að stemma við 90.000, lýsing að enda á STÝRIBOX og bæði 80.645 og 80.646 að sjást. Fyrri niðurstöður eru undir lestrargreiningu. LES-02 upphafssnapshot er sögulegt viðmið. Eftir vistun er ekki lengur hægt að ætlast til að öll diagnostic-gögn séu eins og í því snapshoti.

## LES-03 — 15.12.2026

`node scripts/receipts/test-reading.cjs` keyrir einnig `reading/layout.test.ts`. 65/65 stóðust, þar af 55 eldri. Tíu ný próf nota tilbúna PDF-síðu, hnit og LES-02 texta. Þau ná yfir aðskilda hausa, breytta röð, óþekkta aðila, ómerktar blokkir, dálka, óvissu og síðuskil. Hermir eldri selectors fær hnitafall sem viðbót. Fyrri væntingar standa.

Í AI-02 próffyrirtæki má skoða [47](http://127.0.0.1:3126/fylgiskjol/47?layout=1) og [49](http://127.0.0.1:3126/fylgiskjol/49?layout=1) með „Greina uppbyggingu PDF án vistunar“. Bera saman síðu, reit, töflu og frumskjal. Á 47 eiga númer, reikningsdagur og eindagi að sjást. VSK einstakra hluta er ekki staðfest heild. Á 49 eru sex dálkar og bókunardagur er aðgreindur frá reikningsdegi. Hlutverk ómerktra aðila eru vísbendingar. Þetta eru þróunarsýni, ekki blindpróf.

## LES-02

Keyrsla úr C:\GLÖGGT: `node scripts/receipts/test-reading.cjs`. Notar uppsett tsx; engin AI-köll eða gagnagrunnstenging. LES-02 niðurstaða: 55/55 PASS. Eldri próf varðveitt; ekki endurtaka afhendingarprófanir alls AI-02.

| Lag | Varðveitt próf / gögn | Sönnun og mörk |
|---|---|---|
| PDF-textalag | `lib/core/pdf-text.ts`, `fixtures/olis01-pdf.ts`, OLÍS/LES-próf | Textaútdráttur og síður aðskilin frá túlkun. Gervi-PDF; ekki OCR-sönnun. |
| Skannað / OCR | Engin ný OCR-vél eða skönnuð prófun í LES-02 | Óstaðfest. Ekki rugla læsilegu textalagi og OCR saman. |
| Túlkun / snið | `olis.test.ts`, `reading/reading.test.ts`, `ingestion-pos-receipt.test.ts`, `ingestion-labeled-purchase-lines.test.ts` | Eldri kvittanir, önnur dálkaröð, seljandaóvissa, merktir reikningar, óþekkt snið. |
| Hlutalestur | `reading/field-evidence.test.ts`, `fixtures/les02.ts` | Heiti reita, prentaðar fjárhæðir/dagsetningar, óvissa, uppruni, núll á móti óþekktu, aðskildir hausar án ágiskana. |
| Reikningspróf | OLÍS/LES/POS-próf | Prentað og afleitt varðveitt aðskilið; vikmörk og ósamræmi. LES-02 reiknipróf er merkt tilgáta um afslátt, ekki full línusannprófun. |
| Vistun / birting | JSON round-trip, diagnostic-render, eldri olisDocuments | Hlutagögn lifa JSON-vistun; eldri gögn lesanleg. Raunvistun nýrrar tilraunar í DB ekki endurprófuð í LES-02. |
| Staðbundið / AI | Raun-selector með hermdu OFF-hliði | Þekkt snið án AI; óþekkt snið nær stefnu. Hvorki gæði AI-svara né OCR prófuð. |
| Bókaralærdómur | `confirmed-rules.test.ts` | Aðgreining kostnaðar/VSK/frádráttar og fyrirtækjasamhengis; ekki sjálfvirk lestrarreglunám. |

Ný LES-gögn eru tilbúin: gervinöfn, gervinúmer, engar kennitölur, heimilisföng, netföng eða persónuleg frumskjöl. Eldri próf eru endurnýtt óbreytt nema entry-point/viðmótssamhæfni; það er ekki fullyrðing um að allt eldra repository hafi gengist undir persónuverndarhreinsun. Ekki afrita persónugögn úr eldri dæmum í nýtt safn.

Raunskjöl 46/47/49 eru **þróunarsýni eftir LES-02**, ekki lengur blindpróf. Varðveitt í staðbundnu prófunarumhverfi, ekki í Git. Upphafssnapshot og skrifvarin endurspilun eru í Git-hunsaðri `.scratch/les02/`; sú mappa er vinnusönnun, ekki varanleg afritunarstefna. Nýr óþekktur seljandi eða snið þarf sérstaka blindprófun áður en fullyrt er almenn geta.

Framtíðarbreyting bætir fyrst hreinsuðu tilviki með væntum og óþekktum reitum, keyrir þetta safn og varðveitir fyrri tilvik. Útvíkka sameiginlegar snið-/reitaskilgreiningar, ekki nýjan heilan lesara fyrir hvert seljandanafn. Útgáfa reitamerkingar, uppruni og lesaraútgáfa fylgi niðurstöðu; persónuleg gögn haldist innan fyrirtækis.

## LES-05 — 15.12.2026

- Keyra `node scripts/receipts/test-reading.cjs` og `node --import tsx scripts/receipts/measure-reading.ts`. Seinni skipunin mælir textaútdrátt og tvo sameiginlega lesara án gagnagrunns eða AI. Hún mælir hvorki upphleðslu né allt vinnuflæðið.
- Hreinsuð skjöl í les05/ eru endurgerð úr tilbúnum línum. 01-null sýnir tvær gjaldfrjálsar línur, 02-eining sýnir einnig fullan afslátt, 03-kredit aðgreinir fjóra aðila og formerki. Engin þeirra er frumskjal viðskiptavinar.
- les05-holdout.ts var aðskilið við þróun. Eftir þessa mælingu er úrtakið þekkt. Nota nýtt óháð úrtak fyrir næsta mat. Fjórir matsreitir eru seljandi, númer, reikningsdagur eða skýrt merktur viðskiptadagur og heild. Óákveðið gildi er undanþegið nefnara en röng tillaga er talin með í villum.
- Staðbundin tilraun utan útgáfupakka með Windows PowerShell 5.1 í scripts/receipts/local-ocr.ps1 án viðfanga notar tilbúna mynd í minni. Aðeins en-US fannst. Niðurstaðan er óstaðfest, ekki tengd bókunarkerfi og má ekki senda í Git með frumgögnum.
