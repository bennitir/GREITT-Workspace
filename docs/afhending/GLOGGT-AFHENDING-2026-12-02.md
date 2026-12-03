# GLÖGGT — Vinnulóg og afhending 02.12.2026

## LESIÐ FYRST — næsta vinnulota

Staða að kvöldi 2. desember 2026, eftir staðfesta handvirka innköllun kl. 20:36 og staðfesta birtingu sendingarsögu um kl. 22:17. Skýrslan byggir á skipanaúttökum, kóða og skjámyndum í vinnulotunni, ekki sjálfstæðri skoðun á Windows-tölvunni. Ekki endurtaka staðfestar prófanir að óþörfu. Aðalverkefni C:\GLÖGGT, GitHub bennitir/GREITT-Workspace, Vercel glo-e-ggt/greitt-workspace. Canonical vinnulóg: docs/GLÖGGT-VINNULOG.md. Engar nýjar prufusíður, vinnumöppur fyrir þróun eða áskriftir. Gögn fyrst, AI síðan; bókarinn ber ábyrgð á færslum, GLÖGGT er verkfæri hans en ekki dagmamma.

**Forgangur:** VSK september–október hjá Sturla Ólafssyni (Stulla), skilafrestur 07.12.2026 samkvæmt verkefnakerfinu. Ganga frá varðveislu vinnunnar, ljúka afmörkuðum afhendingum og koma innköllun í notkun. Ekki tefja raunveruleg gagnaskil vegna ólokinnar sjálfvirkni. A04/A05 fjölskylduafstemming bíður.

## 1. Production — G01.1 og G01.2

- `deb198b` — feat(messages): add email delivery status and read receipts. Preview Ready 1m14s; Production rebuild Ready 2m14s, Promote staðfest með skjámynd. Sex nýir reitir CompanyMessage settir upp í local, Preview og Production: emailDeliveryStatus, emailRecipient, emailProviderMessageId, emailAttemptedAt, emailAcceptedAt, emailError. Migration `20261202080000_add_message_email_delivery`. Prisma migration history ekki samræmd; ekki keyra migrate deploy í blindni.
- `ae607cd` — feat(messages): restrict email test mode to approved recipient. Preview Ready 36s; Production rebuild Ready 2m38s, Promote staðfest um 09:55. Síðasta staðfesta Git HEAD/main/origin/main/origin/HEAD er ae607cd. Síðari kóði er staðbundinn og ócommit-aður samkvæmt síðustu git status; athuga raunverulega stöðu við varðveislu.
- Production-only Vercel breytur: GLOGGT_MESSAGE_EMAIL_ENABLED=true; GLOGGT_MESSAGE_EMAIL_MODE=TEST; GLOGGT_MESSAGE_EMAIL_TEST_RECIPIENT=bennitir@gmail.com. Gildi að hluta staðfest með framkvæmd; skjámyndir sýndu faldar breytur. RESEND_API_KEY var til staðar. Engin leyndarmál í skýrslu.
- Vernd: VERCEL_ENV production, ENABLED true og MODE LIVE eða TEST með nákvæmlega samþykktu netfangi (trim/lowercase). Tölvupóstur er aukalega háður virkri fyrirtækjatengingu, virkum notanda, emailNotificationsEnabled og netfangi. **Ekki endurbyggja deb198b með núverandi env:** eldri kóði skorti TEST-vörn. Ekki Promote Preview með prófunar-DB. Við útgáfu skal staðfesta source commit og Production stillingar; sjálfvirk lénatenging var óvirk, Promote handvirkt.
- Raunpróf: G01 – Raunprófun tölvupósts, innri skilaboð send kl. 10:06, Resend ACCEPTED kl. 10:06, Gmail innhólf staðfest kl. 10:07; sendandi GLÖGGT <noreply@gloggt.is>; texti og tenglar /skilabod og /mobile birtust rétt. Innri móttaka einnig staðfest. Ekki endurtaka tölvupóstpróf að óþörfu.
- ACCEPTED þýðir tekið við hjá póstþjónustu, ekki sjálfkrafa afhent í innhólf. Raunmóttaka þessa eina pósts staðfest með skjámynd. Lestrarstaða er handvirk kerfisstaða, ekki sönnun raunlestrar tölvupósts. Webhook/afhendingarstaðfesting og endursendingarferli óútfærð. Ekki endursenda UNKNOWN sjálfkrafa.
- Almenn sending til viðskiptavina EKKI virkjuð; sjálfvirkar áminningar EKKI virkar. TEST-hamur skal haldast þar til eigandi samþykkir breytingu.

## 2. G01.3 — Varanlegir gagnalistar (staðbundið staðfest)

Nýtt gagnalíkan `CompanyDataRequestSettings` með companyId PK/FK, recipientUserId nullable, vatChecklist, payrollChecklist, annualChecklist, otherChecklist (texti, ein gagnategund á línu), automaticReminders=false, createdAt/updatedAt. Tengsl Company.dataRequestSettings. Sérstakt líkan valið vegna þess að CompanyFeatureSetting geymir aðeins boolean og gamla Customer-síðan er lokuð af öryggisástæðum. Ekki endurvirkja Customer.

Skrár:
- `prisma/schema.prisma`
- `prisma/migrations/20261202140000_company_data_request_settings/migration.sql`
- `app/actions/dataRequestSettingsActions.ts`
- `components/CompanyDataRequestSettings.tsx`
- `app/fyrirtaeki/[id]/page.tsx`

Vistun notar getEffectiveUser, getCompanyAccess, admin eða canManageCompanySettings, virkt fyrirtæki, virka UserCompany-tengingu og virkan viðtakanda. Hreinsar línur, takmarkar hvern lista við 20.000 stafi. automaticReminders er vísvitandi false í vistun þar til sendingarferlið er tilbúið. Stillingar faldar fyrir þá sem hafa ekki canManageCompanySettings; hugmynd um sérstakan lesham er óútfærð, ekki opna viðkvæmar upplýsingar almennt.

Prisma validate/generate 7.9.1 og TypeScript staðist. Ný tafla sett upp í staðbundnum PostgreSQL með ENABLE og FORCE RLS. local_admin_all og local_fixture_only; runtime SELECT/INSERT/UPDATE eingöngu fyrir gervifyrirtæki og viðtakanda 1000000001, automaticReminders=false. Production-migration hefur ENABLE RLS og REVOKE PUBLIC en Production runtime réttindi/policies og bein Data API grants þarf að yfirfara áður en afhent; ekki flytja local fixture policies óbreyttar.

Raunpróf: gervinotandi með OWNER hafði ekki canManageCompanySettings; aðeins þessi heimild virkjuð í staðbundinni UserCompany-röð (companyId=userId=1000000001). Gömul Prisma instance olli undefined findUnique; endurræsing með öruggri ræsiskriftu leysti. Allir fjórir listar vistaðir; SQL staðfesti recipientUserId=1000000001, automaticReminders=false, createdAt 14:49:12, updatedAt 14:49:45. PowerShell birti brenglaða íslensku en viðmót eftir endurhleðslu sýndi rétta stafi. Vistun bætt með redirect og grænni staðfestingu. Skjámynd um 15:01 staðfesti alla lista, viðtakanda og grænan borða. Query-string staðfestingarborði er UX, ekki sjálfstæð audit-sönnun.

Prófunarlistar:
- VSK: sölureikningar; innkaupareikningar og kvittanir; banka- og kreditkortayfirlit; eldsneyti; viðgerðir og viðhald bifreiða; bílalán (afborgun, vextir, gjöld); kílómetragjald; tryggingar; sími og fjarskipti; verkfæri og efni.
- Laun: vinnustundir, yfirvinna, orlof, breytingar á starfsmannahaldi.
- Ársuppgjör: áramótayfirlit banka, stöðuyfirlit lána, eignaskrá, birgðatalning.
- Önnur þjónusta: íbúðarkaup, húsnæðislán. Ekki blanda sjálfkrafa inn í VSK.

## 3. G01.4 — Handvirk innköllun (staðbundið staðfest)

`app/verkefni/[id]/page.tsx` sækir gagnalista og viðtakanda fyrirtækisins fyrir mayEdit og hasDataRequest. VSK og PAYROLL velja viðeigandi lista; ársuppgjör/önnur þjónusta ekki samþætt verkefnum enn. Notar getTaskDataReminderCopy úr lib/core/task-reminder-copy.ts og tímabil verkefnis. Fyrirsögn og breytanlegur skilaboðatexti, nafn/netfang viðtakanda, staða tölvupósttilkynninga. Óskadagur gagna og opinber skilafrestur aðskildir. Formið sýnt fyrir OPEN og REQUESTED/NEEDS_MORE. Sérstakar óskir má skrifa í texta en þær eru ekki enn sjálfstætt vistaðar sem tímabilssniðmát. Ekki túlka verkefnislýsingu sem innköllunarviðbót.

Takmörkun: nýir textar að mestu íslenskir; tungumál sniðmáts nú byggt á sendanda, ekki staðfestu tungumáli viðtakanda. Ekki fullyrða að fjöltyngd virkni sé fullbúin.

## 4. G01.5 — Verkefnatengd sendingarsaga (staðbundið staðfest)

Nýir nullable reitir CompanyMessage: taskId, requestKind, requestKey @unique. Composite FK (taskId, companyId) -> CompanyTask(id, companyId), ON DELETE RESTRICT ON UPDATE CASCADE; CompanyTask.messages og @@unique([id,companyId]); index CompanyMessage(companyId,taskId,createdAt). Eldri skilaboð geta verið ótengd. Migration `prisma/migrations/20261202175500_task_message_history/migration.sql`. Local ALTER TABLE, þrír indexar og FK staðfest, COMMIT. Prisma validate/generate og TypeScript staðist. Ekki endurgera schema; STOPP Already integrated var staðfest með git diff.

`app/actions/messageActions.ts`: createCompanyMessage endurnýtir sendMessage(formData,null); createTaskDataRequestMessage(taskId,formData) notar sama ferli og staðfestir taskId. Innan transaction er verkefni staðfest opið, sama fyrirtæki, REQUESTED/NEEDS_MORE, virkt fyrirtæki og réttur stilltur viðtakandi. UUID requestToken úr formi, requestKey manual:companyId:taskId:userId:token, MANUAL. Unique hindrar endurtekið sama token, en P2002 meðhöndlun og þægileg idempotent niðurstaða EKKI tilbúin. Ekki fullyrða að allar tvísendingar séu útilokaðar. Nýtt form eða endurhleðsla getur gefið nýtt token. Aðgangur og viðtakandaaðild eru sannreynd fyrir transaction, frekari race-vörn þarf fyrir scheduler og breytingar á stöðu. Almenna tölvupóstverndin helst.

Verkefnasíða sækir allt að 100 nýjustu tengd skilaboð eftir companyId+taskId, sýnir dagsetningu, tegund, fyrirsögn, sendanda, viðtakanda, tölvupóststöðu og upprunalegan texta í fellihluta. Engin tvískráning texta. Birting bundin mayEdit og hasDataRequest; varðveisla aðgengis að sögu ef gagnaskil eru afvirkjuð þarf yfirferð. ON DELETE RESTRICT þarf samræmingu við eyðingu verkefna/fyrirtækja. Ekki eyða sögu til að komast framhjá því.

### Raunprófun

- Stofnað G01 – VSK prófun í gervifyrirtæki; tímabil 01.09.–31.10.2026, dueAt 07.12.2026, dataDueAt 15.11.2026, reminderStartAt 10.11.2026, REQUESTED. Skjámynd staðfesti verkefni. Ekki staðfest sjálfstætt hvert nákvæmt taskId er; finna úr DB/URL ef þarf.
- CompanyTask var SELECT-only og RLS óvirkt í local. Við bættum ENABLE/FORCE RLS, local_admin_all, fixture-only SELECT/INSERT og USAGE á CompanyTask_id_seq. SET LOCAL ROLE próf sýndi 0 verkefni annarra fyrirtækja. Síðan bætt fixture-only UPDATE eftir 42501 við Vista breytingar. Engin DELETE heimild veitt. Vistun lýsingar tókst.
- Skjámynd kl. 20:01 staðfesti tíu rétta VSK-liði, rétt tímabil, viðtakanda GLOGGT gervibokari, gloggt-local-20261123@invalid.example, tölvupósttilkynningar óvirkar, innköllunarform og tóma sögu.
- Setningin „Einnig vantar eldri gögn vegna kílómetragjalds“ var óvart vistuð sem verkefnislýsing. Hún er EKKI í sendum skilaboðum. Þetta er ekki staðfest próf á sérsniðinni viðbót í sendum texta.
- Handvirk innköllun send kl. 20:36, staðfest í Sent og Móttekið. Tíu gagnategundir og báðir frestir réttir. NOT_REQUESTED (aðeins innri skilaboð), enginn raunverulegur tölvupóstur.
- Um 22:17 staðfest að sendingarsaga verkefnis sýnir „02.12.2026, 20:36 · Handvirk innköllun“. Fellihlutinn ekki staðfestur opinn; einstök smáatriði hans ekki sérstaklega sjónprófuð. Sameiginleg sending í pósthólfi og verkefnasögu staðfest í viðmóti. Ekki senda aðra innköllun að óþörfu.
- VSK-síða gervifyrirtækis sýndi óstaðfest VSK-stofngögn, eðlilegt; ekki falsa skráningu eða stofna raun-VSK-tímabil vegna prófunar.

## 5. Hvað þarf að gera næst — G01.6 og afhending

1. Varðveita vinnuna fyrst: canonical log, staðbundið commit á main (engin push fyrr en tilbúið), afrit Git og staðbundins DB. Athuga git status og skrá nákvæman commit-hash. Skýrslan er ekki sjálf sönnun þess að afrit hafi tekist.
2. Ganga frá handvirkri innköllun áður en scheduler er virkjaður: idempotent duplicate handling (P2002, bera saman eiganda og sendingaratburð; ekki endursenda þegar staða óviss); server-side endurstaðfesting, ekki treysta hidden inputs; athuga concurrency og company isolation. Bæta skýrri sendingarstaðfestingu og beinni leið aftur í verkefni. Takmarka/loka ekki bókara að óþörfu. Tryggja að pósthólfsaðgerðir virði virka aðild að fyrirtæki, ekki aðeins recipientUserId. Skoða takmörkun 100 færslna og sögu eftir NONE. Staðfesta eyðingarferli. Athuga RLS og raunveruleg Prisma runtime hlutverk.
3. Sjálfvirkar áminningar: byggja ofan á núverandi task-reminder-copy, CompanyTask.lastReminderAt, reminderStartAt, reminderIntervalDays og sendingarsögu. Skilgreina skýra fyrirtækis- og verkefnisvirkjun (default off), skýran sendanda, virkan viðtakanda, nákvæm tímabil og sértækar óskir. Ein kanónísk skylda/tímabil. REQUESTED/NEEDS_MORE + OPEN, ekki CLIENT_SUBMITTED/ACCEPTED/COMPLETED/CANCELLED. Stöðva þegar viðskiptavinur staðfestir gögn; bókari getur óskað eftir meira. Engin uppsöfnuð sendingahrina vegna liðinna dagsetninga. Dagleg athugun nægir; scheduler verður að hafa auðkenningu, atomic claim/unique key og örugga meðhöndlun óvissrar afhendingar. Aðgreina innri vistun frá samþykkt póstþjónustu, ekki færa lastReminderAt á misheppnaðan hátt. Handvirk sending þarf skýra stefnu um hvenær næsta áminning er. Prófa með gervigögnum, fake clock og án ytri póstsendinga. Núverandi /api/insight/scheduler er fyrir Innsýn; ekkert staðfest cron fyrir verkefni. Staðfesta núverandi Vercel/Supabase möguleika og áskriftartakmarkanir áður en velja leið. Engin ný áskrift.
4. Laga tvítekin VSK-verkefni: canonical VAT_OBLIGATION með sourceId 2026-SEP_OCT vs VAT_SCHEDULE frá lokun eldra verkefnis. Ekki loka eða eyða raunverkefnum án yfirferðar. Tryggja eitt virkt verkefni per skyldu/tímabil áður en sjálfvirk sending er leyfð. Aðskilið frá bókun.
5. Afhenda G01.3–G01.5 í afmörkuðum pakka ef G01.6 tefur raunnotkun, frekar en að safna óútgefnum breytingum. Engin Production breyting án staðfestingar eiganda. Setja báðar nýju migrations fyrst á réttan Preview prófunargrunn, yfirfara grants/RLS/role, prófa nýjan kóða á Preview. Fyrir Production: nýtt afrit, staðfesta project/ref og schema, gera viðeigandi additive SQL með lock/statement timeout, staðfesta reiti, FK, RLS, grants. Ekki keyra blanket migrate deploy; samræma migration history sérstaklega. Production rebuild með réttum commit og env, Ready, Promote, staðfesta vef. Engin sjálfvirk virkjun LIVE eða sending til Stulla án samþykkis eiganda.
6. Gagnaöflun Stulla hefur forgang fyrir 7. desember. Varanlegur gagnalisti, sérstök beiðni um eldri kílómetragjöld, ekki eldri bílalán nema ný staðfest þörf. Íbúðarkaup sérþjónusta. PDF í tölvupósti, pappír með sendli; ekki krefjast nýrrar hegðunar. Safna öllum gögnum fyrst og bóka síðan í dagsetningarröð. Ef sjálfvirkni ekki tilbúin, nota handvirkan tölvupóst strax með samþykki eiganda. Ekki bíða eftir hugbúnaði.

## 6. Raunveruleg VSK-staða Stulla úr morgunlotu

207 móttekin fylgiskjöl, 21 bíður vinnslu, 186 bókuð, næsta fylgiskjalsnúmer 637 samkvæmt skjámynd; listi sýndi 20 REVIEWED (15 september, 5 október), misræmi 21/20 óútskýrt. Ekki bóka enn. VSK-nr 41842, skráningardagur vantar, tveggja mánaða tímabil staðfest en ekki skráningardagur. September–október tímabil ekki stofnað í VSK-síðu, ekkert bókað VSK þar samkvæmt yfirferð. Task #9 canonical 2026-SEP_OCT, due 07.12.2026, data due 15.11, reminder start 10.11, 3 dagar; #6 tvítekið sama tímabil/rangt JUL_AUG heiti, #5 eldri lokið en REQUESTED. Ekki merkja lokið án staðfestingar. B&M ehf hafði heldur ekki fengið áminningar. Innri skilaboð til Stulla send kl. 07:40, ólesin samkvæmt kerfi kl. 09:22, tölvupóstur NOT_REQUESTED. Ekki sannað að Stulli hafi fengið tölvupóst. Vantar handvirka póstinnköllun eða samþykkta LIVE virkni. Heimakort um óunnin fylgiskjöl ósmellanlegt; eigandi vill smellanleg kort og rétta undirliggjandi síu. VSK default velur nýtt tímabil, ekki elsta ólokna; lagfæra síðar.

## 7. Endurræsing — staðbundið umhverfi

- PostgreSQL 17: `%LOCALAPPDATA%\GLOGGT\pg-restore-secure-17-20261119\data`, 127.0.0.1:55434, DB gloggt_local_own_transfer_20261123, runtime gloggt_local_own_transfer_app_20261123, restore_admin með restore-password.dpapi í sömu rót. Ekki birta lykilorð. DB inniheldur afrit raunupplýsinga; skrif aðeins í gervifyrirtæki. Gervifyrirtæki og gervinotandi ID 1000000001. Local email gloggt-local-20261123@invalid.example.
- Ræsa PostgreSQL ef ekki í gangi: `pg_ctl.exe -D <data> -l <log> -o "-p 55434 -h 127.0.0.1" -w start`. Ekki nota sjálfgefið port. `Ctrl+C` í Next.js glugga hefur áður stöðvað DB líka. Athuga status fyrst.
- Ræsiskrifta: `%USERPROFILE%\Downloads\GLOGGT-LOCAL-RAESING-20261123-HEIMILDARLEIDRETT\02-RAESA-GLÖGGT-LOCAL.ps1`. Hún stöðvar ef réttur DB svarar ekki. Ekki ræsa npm dev með óstaðfestu .env. Ef Prisma delegate undefined eftir generate, endurræsa með þessari öruggu leið. Local /fyrirtaeki/1000000001 og /verkefni eru raunverulegar síður.
- Prisma 7.9.1, Next.js 16.3.0, ekki uppfæra af handahófi. LF/CRLF viðvaranir ekki villur.

## 8. Fyrri afstemmingarverk — varðveita en ekki endurtaka

A01 heimiliskostnaður ede4891; A02 fjölskyldulán 3cf621a; A03 endurgreiðsla/viðsnúningur 5029410, local og Preview. A03 gervifærsla #1823 +20.000, movement7 repayment, movement8 reversal, staða 75→55→75 þús. A04 skipting greiðslu á fleiri skuldir/endurgreiðslu/gjöf og A05 frestað. Eigin millifærslur d0305f8 í Production, #330/#1801 staðfest Nov29. Ekki sjálfkrafa opna staðbundin A01/A02/A03 storage guards í Production við G01 afhendingu. Engin sjálfvirk bókun. Fjölskyldulán vaxtalaus og sveigjanleg, engin þvinguð innheimta. Eigin millifærslur almenn kjarnavirkni. Fyrirtækjaaðgreining, audit og leiðrétting alltaf varðveitt.

## 9. Lokun og staðfesting

Skýrslan sjálf er gerð í ChatGPT, ekki skrifuð inn á C:\GLÖGGT. Fylgiskriftan GLOGGT-VARÐVEISLA-2026-12-02.ps1 er ætluð til keyrslu á Windows. Hún afritar skýrsluna inn í docs, skráir stutta færslu í canonical vinnulóg, tekur staðbundið Git commit á afmörkuðum G01 skrám, Git bundle og local DB dump með vernduðum aðgangi. Engin push, engin Production tenging, engin migration. Athuga úttak og hash áður en slökkt. Ef skriftan stöðvast skal ekki fullyrða að varðveislu sé lokið. Ekki deila dump eða DPAPI leyndarmálum. Fullur endurheimtarprófun dump er ekki framkvæmd af skriftunni, aðeins pg_restore --list og hash.
