# GLÖGGT – Vinnudagbók og afhending 28.11.2026

## Markmið og hugsun
Koma varðveittri þróunarvinnu á gloggt.is og halda áfram með raunveruleg gögn. Gögn fyrst, AI síðan. Engin sjálfvirk bókun; tillaga er ekki staðfest tenging. Forðast endurteknar smíðar, óþarfa prufuumhverfi og handvirka uppsetningu.

## Endurheimt eftir Business-vinnusvæði
Spjall dagsins varð óaðgengilegt á Plus; ekki staðfest að því hafi verið eytt. Deilislóð var varðveitt en innihald ekki endurheimt. Fimm ZIP-söfn (app, components, docs, lib, prisma) voru lögð fram. Git-fyrirspurnir sýndu að samþættingin var þegar varðveitt á GitHub. Ekki endurtaka U02-pakkann eða eldri smíðar.

## Git – staðfest úr terminal
- Aðalmappa C:\GLÖGGT: grein `utgafa/afstemming-local-20261123`, HEAD `ee5dd0e`, í takt við origin sömu greinar við athugun.
- Samþætting: `origin/integration/u02-u09-innsyn-20261128` á `24197b9`.
- 27 skráðar breyttar skrár, 826 innsetningar og 516 eyðingar; engar staged breytingar; margar untracked skrár, 19 worktrees, ekkert stash. VS Code sýndi 387 breytingar. Ekki eyða eða yfirskrifa þær í blindni.
- `origin/main` var `55cfcb9`, staðbundið main `f8ed772`. Main var tveimur commitum á undan origin/main, en þau eru þegar í samþættingarsögunni.

### Afhendingarkeðja
| Commit | Verk |
|---|---|
| 61e76fc | PDF.js og staðbundnar decoder-skrár |
| 7e3a4f3 | Skjáhæð afstemmingar og PDF |
| dc9047a | Dev-bridge vörn |
| 48afb3d | Bókunarvarnir og afborgunarnúmer |
| a92f3b6 | U02 fylgiskjalamóttaka |
| 3eb9cb0 | U06 síðuskipting bankainnflutnings |
| d162aac | U07 heilar krónur í fjölskylduuppgjöri |
| 0d080ab | U08 skrifvarin heimildapörun |
| a23ff7a | U09 nákvæm bílnúmerapörun |
| dd1ecc5 | Fjarlægja sjálfgefið bílnúmer í U08 |
| 433a40b | Staðfesta skráarinnihald á miðlara |
| a48cfee | Innsýn, síðasti mánuður og síðasta ár |
| 6b77bb5 | Sameiginleg skrifvarin ökutækjagögn U08/U09 |
| 24197b9 | Samræma bílnúmerapörun Innsýnar |

12 commit fundust ekki á origin-greinum, þ.m.t. 83a381b og 6207382 (líklega eldri útgáfur samþættra verka), Sala, Laun og d82c410 (P0-1). Samanburður á raunverulegum breytingum ólokinn; ekki ýta þeim upp í blindni.

## Vercel / Supabase
Fyrsta Preview-bygging 24197b9 stóðst þýðingu og TypeScript en stöðvaðist í öryggisvörn `lib/core/preview-environment.ts`: DATABASE_URL auðkenndi ekki samþykktan grunn. Almennar Preview-stillingar voru eldri en greinasértækar stillingar.
- Núverandi prófunargrunnur gloggt-integration-test, ref `rfvuzcchsaamrykpdiqm`, pooler `aws-0-eu-west-1.pooler.supabase.com:5432`, postgres. Lykilorð staðfest í fyrstu tilraun með psql, verify-full og SELECT 1. Engin endurstilling.
- CA-vottorð á `C:\GLÖGGT\prod-ca-2021 (2).crt` notað.
- Fimm breytur vistaðar eingöngu á Preview-grein integration/u02-u09-innsyn-20261128: DATABASE_URL, DIRECT_URL, GLOGGT_PG_CA_PEM_B64, NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY. JWT ref og role staðfest, ekki undirskrift sjálfstætt. Engin leynigildi í þessari skýrslu.
- Önnur bygging stöðvaðist vegna rangrar almennrar NEXT_PUBLIC_SUPABASE_URL. Eftir sértæka URL og service_role stillingu varð Preview Ready (1m43s), deployment EKnqvbarT, greitt-workspace-2506f2i0z-glo-e-ggt.vercel.app.
- Engin kóðabreyting eða ný commit þurfti til að leysa byggingarvillurnar. Production-stillingum ekki breytt.

## Prófanir og birting
- Preview: innskráning og lestur prófunarfyrirtækja staðfest á skjá. U02: þrjár PDF-skrár á uppsöfnuðum vallista, þrjár nýjar ólesnar/óyfirfarnar færslur birtust eftir vistun. Ekki staðfest framvindustika, skráarinnihald eftir vistun, allar villuleiðir eða sjálfstæð gagnagrunnssannprófun. U06 ekki prófað vegna engra bankafærslna á prufureikningi.
- Git diff dc9047a..24197b9: enginn munur á prisma/, package.json eða prisma.config.ts. Þetta er ekki sjálfstæð staðfesting á raunverulegu Production-schema.
- Fyrri virka Production: `6f3FWNjXV` (CLI-afhending, nákvæmt commit óstaðfest). Varðveita sem rollback-punkt. Rollback afturkallar ekki gagnagrunnsskrif.
- 24197b9 endurbyggt sem Production, án cache, Ready 1m15s, Staged. Sjálfvirk lénatenging óvirk. Slóð `greitt-workspace-1kbjmrj20-glo-e-ggt.vercel.app`. Innskráning og lestur raunverulegra bankagagna staðfest á skjá: 449 færslur, 412 óloknar; PDF-skoðari og þriggja dálka afstemming sýnileg.
- Promote-gluggi sýndi 24197b9 og lén www.gloggt.is og greitt-workspace.vercel.app. Eftir aðgerð sýndi notandi gloggt.is/banki/2/afstemming?layout=visual með sömu tölum og viðmóti kl. um 23:05. Endanleg staðfesting á Current-merki í Vercel enn eftir. Ekki fullyrða að allar einingar eða Production-skrif hafi verið prófuð. Engin Production-migration eða bókun framkvæmd í þessari vinnulotu samkvæmt sýndum aðgerðum.

## Vinnureglur framvegis
- Aldrei handslá langa lykla þegar hægt er að afrita og líma örugglega. Prófa innlímingu fyrst, t.d. Ctrl+V eða hægrismell í falinn PowerShell-innslátt. Engin leynigildi í spjall, skipanasögu eða Git. Hreinsa klemmuspjald eftir notkun.
- Endurnýta staðfestar uppsetningar, gera afmarkaðar skipanir, forðast endurteknar lykilorðatilraunir og nýjar áskriftir.
- Útskýra fyrir hverja einingu hvers vegna hún var smíðuð, fyrri stöðu, hvað breyttist og ávinning.
- Aðalverkefni C:\GLÖGGT; engar nýjar sjálfstæðar demo-síður. Varðveita vinnusögu og hugmyndafræði ásamt kóða.

## Næsta vinnulota – í þessari röð
1. Staðfesta Current Production í Vercel og skrá fullt deployment ID.
2. Varðveita þessa skýrslu í docs/afhending og bæta tilvísun í canonical docs/GLÖGGT-VINNULOG.md. Ekki yfirskrifa eldri vinnudagbók eða samnefnd afrit.
3. Skrifvarinn samanburður á ófrágengnum skrám í C:\GLÖGGT og 24197b9, aðgreina þegar afhentan kóða frá raunverulega óafhentum. Taka staðfest öryggisafrit áður en aðalmappa er samræmd. Engin git clean/reset --hard, branch-eyðing eða worktree-eyðing fyrr en varðveisla er staðfest.
4. Samræma aðalmöppu og Git við birtu útgáfuna, varðveita óafhenta Sölu/Laun/öryggisvinnu og skjöl. Main er ekki enn samræmt Production.
5. Halda áfram með afstemmingu á raunverulegum gögnum, fyrst lesaðgerðir. #330 er enn óafstemmd á skjá; sjálfvirk skjalaforskoðun #537 sannar ekki tengingu. Staðfesta U06–U09 og Innsýn eftir þörfum, án óþarfa endurprófana.

## Mörk skýrslunnar
Byggt á terminal-úttaki, Vercel-skjámyndum og samtali 28.11.2026. Ekki full afrit glataðs Business-spjalls. Ekki sjálfstæð úttekt á öllum frumkóða eða gagnagrunni. Skýrslan er ný niðurhalsskrá; hún hefur ekki enn verið vistuð í staðbundnu Git-vinnueintaki. Nákvæmur heildarvinnutími dagsins óþekktur.
