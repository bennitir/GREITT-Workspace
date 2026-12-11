# AI-02.1–AI-02.2 — eigandapróf á localhost

10.12.2026. Þróunargrein: `codex/ai-02-controls-diagnostics`. Ekki Production-afhending.

## Aðgangur og einangrun

- Aðalkerfið: <http://127.0.0.1:3126>. Veldu **AI-02 próffyrirtæki (20)**.
- Staðbundnir ADMIN- og bókaraaðgangar með lykilorðum: `.scratch/ai02/ADGANGAR.txt` (hunsuð í Git). ADMIN er prófanotandi 16; bókari er prófanotandi 17 með BOOKKEEPER-aðild og undirbúningsheimild hjá fyrirtæki 20. Almennum heimildum var ekki breytt.
- Skráðu núverandi notanda út og skráðu ADMIN inn á <http://127.0.0.1:3126/innskraning>. Notaðu annan vafra eða InPrivate/Incognito-glugga fyrir bókara; tveir venjulegir flipar deila innskráningu. Eftir að ADMIN vistar AI-stillingu endurhleður bókari vinnulistann. Bókari hefur ekki aðgang að fyrirtækjastillingum en má heimila stakan AI-lestur í ASK með undirbúningsheimildinni.
- Stillingar: <http://127.0.0.1:3126/stjornbord/fyrirtaeki/20>. Fyrirliggjandi ADMIN-heimild gildir. Bókari með undirbúningsheimild má ákveða staka AI-vinnslu í ASK.
- **OFF er valið. Öll AI-svör á þessu localhost eru hermd**, með 0 raunverulegum AI-kostnaði. Ekki hlaða raunskjölum inn í þetta próf.
- Gagnagrunnur er einangraður á `127.0.0.1:55434/gloggt_table_receipts_20261205`. Storage og AI eru hermd staðbundið á `127.0.0.1:54326`. Aðrir eldri próffærslur geta vantað frumskrár í þessari afmörkuðu Storage-hermingu.

## Afmörkuð prófröð

1. Opnaðu **Óunnin fylgiskjöl**. `Eigandapróf-AI02-staðbundið.pdf` (40) og `Eigandapróf-AI02-ákvörðun.pdf` (41) eru óunnin gervigögn fyrir þig.
2. Í **OFF**, veldu „Lesa“ við staðbundna skjalið. Það á að lesa án AI og fara í yfirferð. Lestur er ekki samþykkt eða bókun.
3. Lestu óþekkta skjalið í OFF. Það á að vera áfram sýnilegt og skýra að staðbundinn lestur dugi ekki og AI sé óvirkt. Opnaðu það: frumtexti er aðskilinn frá túlkun, og enginn virkur AI-hnappur er til staðar.
4. Veldu **AI eftir ákvörðun bókara (ASK)** í fyrirtækjastillingum og vistaðu. Venjulegt „Lesa“ heimilar ekki AI. Í skjalinu þarf sérstakan „Lesa með AI“ hnapp og hak sem staðfestir sendingu og mögulegan kostnað. Hermda niðurstaðan er merkt AI-túlkun og bíður yfirferðar; hún heimilar ekki sjálfkrafa AI-Innsýn.
5. **AUTO** leyfir fallback eftir staðbundna tilraun. Prófaðu aðeins með nýju gerviskjali ef þú vilt; ekki endurlesa raunskjöl eða þegar gild gögn til að ná prófniðurstöðu. Staðbundið snið kallar ekki á AI þótt AUTO sé valið.
6. Settu aftur **OFF** þegar prófi lýkur. Handskráning, bókun, afstemming og staðbundin Innsýn eiga áfram að vera tiltæk með venjulegum heimildum.

Rofinn nær til fylgiskjala og tengdrar Innsýnar, ekki banka-AI, reikningslyklatillagna eða þýðinga. Aðgerð sem þegar er hafin þegar slökkt er getur lokið; ekkert er lofað um afturköllun kostnaðar. Engin ný AI-aðgerð fær heimild eftir staðfest OFF.

## Staðfest fyrir afhendingu til eiganda

- Prisma/samtímapróf: OFF og vöntun stillingar loka AI; ASK-samþykki bundið við notanda, fyrirtæki, skjal, tilgang og stefnuútgáfu; endurnotkun, breytt frumskjal og afturkallaður aðgangur stöðvuð. Worker endurtekur ekki stöðvaða vinnu sjálfkrafa.
- Raunverulegar localhost-síður og server actions: OFF/ASK/AUTO, staðbundið snið, höfnun óþekkts sniðs, sérstakt samþykki, AI-samantekt/frumtexti, hermd villa og einstök birting ólesinna skjala.
- Seinkuð hermd AI-niðurstaða yfirskrifar ekki nýrri vinnu bókara. PDF án textalags: OFF gefur 0 upphleðslur/0 köll, ASK gefur eina hermda upphleðslu og eitt hermt kall eftir samþykki.
- Óbreyttar bókunar-/tvíritavarnir, 8 markviss aðgerðapróf; afmarkað próf staðfestir að staðbundin Innsýn heldur áfram þegar dýpri AI-vinnsla er stöðvuð.

## Rekstrarafmörkun

Samþykkt migration bætir aðeins við `receiptAiMode`, `receiptAiPolicyVersion` og `readingDiagnostic`, ásamt OFF/ASK/AUTO enum. SQL var keyrt í færslu á einangraða þróunargrunninum og nýju reitirnir staðfestir með raunverulegum Prisma-köllum. Engin Production-migration, gögn eða stilling voru snert.

Production þarf sérstakt samþykki og samræmda afhendingu vefþjóna/workera. Gamall kóði virðir ekki nýjan OFF-rofa. Fyrirliggjandi fimm mínútna lestrarlæsing er endurnýtt; niðurstaða er ekki vistuð yfir nýrri vinnu eða útrunna/losta læsingu. Engin varanleg hópbiðröð bætt við. Olís-parser, PRINT-06 og hliðarverkefni eru óhafin.
