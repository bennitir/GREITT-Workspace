# AI-02.1–AI-02.2 — afmörkuð Production-afhending til samþykktar

11.12.2026. **Ekki framkvæmd. Endanlegt samþykki eiganda vantar.**

## Afhendingarefni

Grunnur main: `c7e49a8`. Innleiðing: `f2d88f9`; varðveitt öryggisskýrsla/frágangur: `3ca6eda`; viðbótarcommit þessarar afhendingar inniheldur eigandapróf, aðgangsleiðbeiningar og afmarkaða merkingu núverandi AI-stillingar gagnvart síðustu lestrartilraun. Nota nákvæmt loka-HEAD þróunargreinar úr Git-frágangi, ekki ótilgreint nýjasta commit.

Engin SEC-01-útfærsla, Olís-parser, PRINT-06, ný áskrift eða nýjar almennar heimildir fylgja. Aðgangar, lykilorð, localhost-herming og gervigögn eru ekki flutt á Production. Samþykkt eigandapróf er með hermdum AI-jaðri, ekki sönnun um lifandi veitu eða Production-smíð.

## Staðfest eigandapróf og rekjanleiki

Fyrirtæki 20, aðskildir ADMIN/bókari, localhost:3126. Eigandi staðfesti 11.12.:

| Tilvik | Niðurstaða |
| --- | --- |
| OFF, skjal 40 | 6.000 kr., 0,7 sek., 0 AI-köll |
| OFF, skjal 41 | Ófullnægjandi lestur, 0,3 sek., 0 AI-köll |
| ASK án samþykkis | 0,2 sek., 0 AI-köll |
| ASK með samþykki | 0,3 sek., 1 hermt AI-kall |
| AUTO, nýtt skjal 44 | 1,2 sek., 1 hermt AI-kall |
| Sama skjal aftur | Tvítekningarvörn stöðvaði upphleðslu |
| Bókun | Engin sjálfvirk bókun |

Skrifvarinn samanburður: AuditEvent **71** kl. **09:30:59.420 UTC** setti AUTO, útgáfu **14**. Skjal **44** stofnað **09:41:14.540**. AuditEvent **72**, **09:41:16.728**, heimilaði eitt RESPONSE með `purpose=READ`, `consentId=null`, `policyVersion=14`, bókara **17**. AiUsage **6** kl. **09:41:16.764**, `RECEIPT_ANALYSIS`/`RECEIPT_INGEST`, success, 0 kr. Diagnostic: READ/AI, staðbundið snið ófullnægjandi, **1203 ms**, **1 response / 0 uploads**, lok **09:41:16.798**. Móttökukóðinn ræsir lestur í `after()` eftir stofnun. Þessi röð, sjálfvirka móttökuleiðin og staðfesting eiganda styðja að AUTO-fallback hafi gerst við móttöku; audit-færslan ein geymir ekki sérstakt heiti UI-kveikjunnar.

Fyrir eigandaprófsskjöl **40/41/44** fundust engin InsightProcessingItem og engin heimiluð AI-aðgerð með INSIGHT-tilgangi. AiUsage sýndi aðeins READ-notkun skjala **41/44**, eina á hvort. ASK-notkun 41 tengist samþykki **68** og RESPONSE **69**. Engin óheimil AI-Innsýn fannst í þessum rekjanleika. Staðbundin afleidd Innsýn er heimil og má ekki túlka hana sem AI-kall. Model-heitið í AiUsage er heiti sem forritið bað um; það sannar ekki ytri notkun. Þessi þjónn notar localhost-hermi.

## Migration og afhendingarröð eftir samþykki

Eina nýja migration: `prisma/migrations/20261210082532_receipt_ai_controls/migration.sql`. Bætir við enum `ReceiptAiMode` og nákvæmlega þremur reitum: `CompanyBookkeepingSettings.receiptAiMode DEFAULT 'OFF' NOT NULL`, `receiptAiPolicyVersion DEFAULT 0 NOT NULL`, `Receipt.readingDiagnostic JSONB NULL`. Núverandi raðir fá OFF; nýjar raðir fá OFF; fyrirtæki án stillingaraðar er meðhöndlað sem OFF í kóða. Engin sjálfvirk virkjun AUTO/ASK á Production.

1. Staðfesta útgefið source-commit, nákvæmt afhendingar-HEAD, óbreytt migration-checksum og rétt Production-verkefni/tengingu án birtingar leyndarmála. Lesa migration-sögu og schema skrifvarið; stoppa ef grunnur eða hlutstaða passar ekki. Ekki keyra allar óafgreiddar repo-migrations í blindni. Tryggja endurheimtanlegt afrit og skrá fyrri útgáfu.
2. Staðfesta smíð nákvæms source og generated Prisma-client með samþykktu afhendingarferli. Lokasamþykki eiganda þarf áður en Production-umhverfi eða afhending er breytt. Enginn localhost AI-endapunktur/próflykill eða gervigögn mega fara yfir.
3. Afmarkað viðhald: stöðva nýja móttöku/AI-vinnu og scheduler/workera með fyrirliggjandi rekstrarstýringu, bíða eftir að þegar hafin verk ljúki. OFF í nýju schema verndar ekki gamla keyrsluaðila. Ekki lofa 0 AI-köllum meðan gamall vefþjónn/worker er enn að vinna.
4. Keyra aðeins ofangreinda yfirfarna migration í transaction, með `ON_ERROR_STOP`, stuttum `lock_timeout` og skilgreindum `statement_timeout`. SQL-skráin hefur ekki eigin BEGIN/COMMIT; afhendingartólið þarf að tryggja atómíska færslu. Við villu: rollback og stöðva, ekki áfram með hálft schema. Samræma Prisma-migration-sögu við raunverulega aðferð; ekki merkja migration applied fyrr en réttar schema-niðurstöður hafa verið staðfestar. Ef saga er ekki grunnstillt þarf að leysa það áður en afhending hefst, ekki bæta mörgum gömlum migrations við þessa afhendingu.
5. Staðfesta enum, týpur, nullability og defaults; allar fyrirliggjandi stillingaraðir OFF/útgáfa 0 við fyrstu innleiðingu. Engin afmáning/bakfylling bókhaldsgagna. Skipta öllum vefþjónum/workers yfir í sama samþykkta source áður en umferð er opnuð aftur.
6. Afmörkuð sannprófun eftir afhendingu: heilsa/innskráning, núverandi OFF á stillingasíðu og skjalasýn, schema-samræmi og engin óvænt ný AI-aðgerð. Enginn endurlestur raunskjala eða gjaldskylt AI-próf án sérstakrar heimildar. Halda fyrirtækjum OFF; ASK/AUTO er síðar skýr stjórnandaákvörðun.

## Stöðvun og afturhvarf

Við smíðar-, schema- eða heilsuvillu skal halda viðhaldslokun og stöðva afhendingu. Eftir schema-breytingu eru nýju dálkarnir varðveittir; ekki eyða diagnostic-gögnum til að rúlla til baka. Gamall kóði kann að virka með viðbótardálkum en virðir ekki OFF. Því má ekki opna eldri útgáfu með virkri AI-móttöku/workers og halda áfram að lofa OFF. Endurheimta má örugga útgáfu eða laga áfram innan samþykkts viðhalds, með sérstakri ákvörðun eiganda ef áætlun breytist.

## Takmarkanir

Production-schema/migration-saga, afrit, lokasmíð og samræmd stöðvun keyrsluaðila hafa ekki verið staðfest á lifandi umhverfi í þessari lotu. Þetta eru afmörkuð framkvæmdarskref eftir samþykki, ekki loknar aðgerðir. Fyrri þekktar Next/unpdf/pg-viðvaranir eru ekki leystar hér. Ný merking lestrarstöðu breytir hvorki heimildum, stefnu né lestrarniðurstöðum.
