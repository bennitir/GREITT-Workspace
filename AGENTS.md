<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Grundvallarregla eiganda 18.12.2026 — fjárhagsgögn og rekstrartengsl

Lesa skal alla fjárhagsliði afhentra skjala, sundurliða þá og varðveita óháð því hvort rekstrartengsl eru staðfest, óljós, blönduð eða engin. Þetta nær meðal annars til eigna, skulda, afborgana, vaxta, verðbóta og gjalda. Gögn skulu geta fylgt viðeigandi kennitölu innan heimilaðs umhverfis. Innsýn skal geta nýtt þau óháð gjaldfærslu í rekstri. Fyrirtækjaeinangrun, persónuvernd og aðgangsheimildir haldast óbreyttar.

Rekstrartengsl eru flokkunaratriði. Óvissa um þau má aldrei hindra lestur, sundurliðun eða varðveislu. GLÖGGT sýnir heimildir, óvissu og ósamræmi. Bókari ákveður bókhaldsmeðferð. Engin sjálfvirk bókun.

Einstaklingsrekstur og félög nota sama bókhaldsferli. Óstaðfest rekstrartengsl mega hvorki útiloka venjulegan bókunarritil né hindra val lykla, leiðréttingu, yfirferð eða bókun viðeigandi skjals. Bókari ræður bókuninni. Sá sem annast ársuppgjör metur endanlega rekstrartengsl og skattalega meðferð. Innsýn nýtir lesin gögn samhliða bókun. Varðveisla án bókunar er valfrjáls. Aðgangsheimildir, rétt kennitala, tvítekningarvarnir og kröfur um gildar bókanir halda gildi sínu.

## LES-01 — skjalalestur GLÖGGT

Framtíðarþróun skjalalestrar skal fylgja `docs/arkitektur/LES-01-SAMEIGINLEG-LESTRARVEL.md`.
Endurnýta sameiginlega lestrarkjarnann og yfirferðarviðmótið. Aðgreina sniðlýsingu frá seljandaauðkenningu; ekki bæta við sjálfstæðum seljandalesara með afrituðum tölum, dagsetningum, reikniprófum eða viðmóti. Sniðsértækar undantekningar skulu hafa skýra ástæðu og afmörkuð próf. Varðveita frumgildi, uppruna, eldri niðurstöður og óvissu; engin sjálfvirk bókun eða frádráttarákvörðun vegna lestrar.

LES-02 varðveisla: `docs/profunargogn/LESTRARSAFN.md` lýsir prófunarlögum og mörkum. Keyra `node scripts/receipts/test-reading.cjs` við breytingar á lestri. Bæta hreinsuðu afturhvarfstilviki áður en ný reitamerking/snið er útfært; ekki krefja eiganda aftur um sama frumskjal þegar varðveitt sönnun nægir. Hlutaniðurstöður varðveiti óvissu og uppruna; lestrarreglur eru ekki það sama og fyrirtækjasértækar bókunarreglur. Ný persónugögn/frumskjöl eiga ekki heima í Git eða almennum þekkingargrunni.

## LES-04 — ein yfirferð bókara

Lesnar tillögur birtast í viðeigandi yfirferðarreitum. Bókari leiðréttir aðeins það sem er rangt eða vantar. Nýta núverandi „Merkja yfirfarið“ til að staðfesta gögn og varðveita viðeigandi lærdóm í sömu aðgerð. Ekki bæta við staðfestingu fyrir hvern reit eða sérstökum lærdómsskrefum. Aðgreina frumgildi, leiðréttingar og staðfest gildi í bakgrunni. Varðveita handvirka vinnu og heimildamörk. Drög og óstaðfestar vísbendingar kenna ekki reglur. Tæknileg greining og lærdómssaga eru valfrjáls. Engin sjálfvirk bókun. Sjá docs/arkitektur/LES-04-LESTRARTHEKKING.md.

## BÓKÞ-02 — uppsöfnuð virkni og þekking

Kanna fyrst núverandi virkni, vinnulóg, hönnun, gögn og próf fyrir viðkomandi ferli. Byggja áfram á staðfestum leiðum og sameiginlegum gagnasniðum. Varðveita fyrri virkni, vinnsluferil, heimildir og uppruna. Þegar samþættingu vantar skal laga hana við uppsprettuna og bæta við varanlegu prófi sem fer í gegnum venjulegt vinnuflæði. Ekki stofna samhliða kerfi eða sérreglu til að leysa einstakt dæmi.
Almenn vöruþekking styður flokkun hverrar línu. Lyklar, VSK og mótbókun ráðast af eigin gögnum fyrirtækisins. Mótbókun staðfestir aldrei greiðslu eða afstemmingu. Keyra node scripts/receipts/test-reading.cjs við útgáfu og breytingar á lestri eða bókunartillögum. Tímaraðað mat má aðeins nota eldri heimildir. Raungögn eiga ekki heima í Git.
