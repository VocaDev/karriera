# Edge Functions

Ky dosje ka funksionet e CV-së (`cv-review`, `cv-create`), `gati` (README i vet: [gati/README.md](gati/README.md)), katër funksionet e intervistës (`intervista-nis`, `intervista-kthesa`, `intervista-raporti`, `intervista-zeri`) dhe `portalet` (më poshtë, pjesa "Portalet"). Rendi i vetëm i go-live për të gjitha është te seksioni 3.

## CV: dy funksione

## Modi falas (28.11, vendimi i Gentit: "gjithçka falas gjatë zhvillimit")

Çdo gjenerim teksti/JSON-i kalon nga `_shared/llm.ts` (`rrugaEAI`). Sekreti i vetëm `AI_MODE` (30.11): `haiku` (parazgjedhja) = Claude Haiku 5.5 për gjithçka (intervista, CV, gati, lexo-linkun, portalet), me buxhet; kur Anthropic dështon, thirrja shkon te Groq (vetëm tekst); kur buxheti mbaron, app-i merr 429 `gabim: "kufiri"`, `kodi: "buxheti"` pa asnjë ofrues tjetër; `falas` = vetëm Groq `openai/gpt-oss-120b`; `pagese` = Haiku pa buxhet e pa rezervë. Sonnet s'përdoret. Buxheti (`_shared/buxheti.ts`): `AI_BUXHETI_DITOR_EUR` (2.0), `AI_BUXHETI_MUJOR_EUR` (60), `AI_KURSI_USD_EUR` (0.92, vlerësim); kostoja e çdo thirrjeje ($0.10 / $0.50 për 1M tokena hyrje / dalje) ruhet te `perdorimi_ai.kosto_usd`. Kesh-i: "A jam gati?" për të njëjtën CV + punë 24 orë (`gati/kesh.ts`), lexo-linkun për të njëjtin link 7 ditë (`_shared/kesh-ai.ts`, tabela `ai_kesh`). PDF-ja e CV-së shkon vetëm te Claude (Groq s'lexon PDF). 13.12: Gemini falas s'merr më CV, profil, punë apo përgjigje interviste (Google mund t'i përdorë të dhënat e nivelit falas); `_provat/llm-testet.ts` dështon nëse rishfaqet. JSON-i kontrollohet me të njëjtat skema Zod, me një riparim. `INTERVISTA_VETEM_EN` (parazgjedhja `true`): intervista është vetëm në anglisht. Çdo thirrje (edhe STT/TTS) shënohet te `perdorimi_ai` (migrimet `20261128200000_perdorimi_ai.sql` dhe `20261130100000_buxheti_ai.sql`, pyetjet te `supabase/sql/perdorimi.sql`: shpenzimi sot, këtë muaj, sipas funksionit dhe 10 përdoruesit e parë). Krahasimi falas/pagese: [docs/falas-krahasimi.md](../../docs/falas-krahasimi.md).

Dy funksione që thërrasin AI-në (në modin `pagese`: Anthropic, `claude-haiku-5-5`, model i lehtë dhe i lirë, vendimi i Gentit 11.11) për CV-në.
`cv-review` me effort `medium`, `cv-create` me effort `low`. Haiku 5.5 s'ka model rezervë kur refuzon: funksioni kthen 422 me një fjali në shqip. Çelësi i AI-së jeton vetëm këtu, kurrë në app.

Të dy funksionet e CV-së (si `gati` dhe `intervista-*`, me kufijtë e tyre) e kontrollojnë vetë thirrësin (`_shared/thirresi.ts`):

1. sesion i vërtetë (JWT i përdoruesit, `auth.getUser`), përndryshe **401**
2. llogari `kerkues` (`public.lloji_im()`), përndryshe **403**
3. kufiri ditor për përdorues (tabela `cv_ai_thirrjet`; vetëm për `cv-review` dhe `cv-create`: `gati` ka `gati_thirrjet`, intervista ka kufirin e vet te `intervista-nis`), përndryshe **429**

Gabimet kthehen si `{ "error": "<fjali në shqip>" }`; app-i e tregon atë fjali.

## 1. cv-review (IN: AI · 02.12)

Analizon një CV, ose një PDF të ngarkuar, ose një CV të krijuar në app (`cvs.permbajtja`). App-i: `analizoCV(cvId)` në `src/lib/cv.ts`.

**Request:** `POST /functions/v1/cv-review` · `{ "cv_id": "<uuid>" }`

1. Lexon rreshtin `cvs` **me JWT-në e përdoruesit**: RLS-i garanton që CV-ja është e tija. Për PDF lexon skedarin nga bucket-i `cv`, kontrollon 5 MB dhe `%PDF-`, dhe e dërgon te AI-ja me structured output; AI-ja e kthen edhe CV-në si të dhëna (`cv`). Për CV të krijuar, `permbajtja` është vetë `cv`.
2. Sugjerimet marrin `id` dhe placeholder-at nga serveri; shqipja e AI-së kontrollohet (`_shared/sugjerimet.ts`).
3. E ruan analizën te `cv_reviews` me çelësin sekret (app-i s'mund ta shkruajë vetë notën).

**Response:** `{ "review_id": "<uuid>", "analiza": AnalizaRuajtur }` (`AnalizaRuajtur` te `_shared/cv-ai.ts`, versioni 2: `versioni: 2`, `nota`, `permbledhja`, `seksionet`, `cv`, `sugjerimet`, `rishkrimet` për app-in e vjetër) · kufiri: 5 analiza në 24 orë.

## 2. cv-create (del tani: vendimi i Gentit, 11.11)

Ndërtuesi i CV-së nga 5 përgjigje (format Kosovë, shqip). App-i: `krijoCV` në `src/lib/cv.ts`, ekrani `cv/ndertoje`. Rishkrimi në 5 formatet e tjera dhe në anglisht punon këtu, por app-i s'e hap para Demo Day-t (`CV_PAS_DEMO_DAY_HAPUR = false`).

**Request:** `POST /functions/v1/cv-create` · `{ "formati": "ks", "gjuha": "sq", "burimi": { "pergjigjet": [5 tekste] } }` ose `"burimi": { "cv": CvStrukturuar }` për rishkrim. Formatet: `ks`, `europass`, `eu`, `us`, `uk`, `ats`; gjuhët `sq`, `en`. Kufiri: 10 në 24 orë.

## 3. Go-live (vetëm me OK-në e Gentit; asgjë nga këto s'është bërë ende)

Rendi i vetëm për degën e bashkuar (7 degët e javës 14–15.11). **Migrimet para kodit që i lexon**: app-i i ri e lexon `punet` me kolonat e reja që në ekranin e parë, prandaj migrimi i portaleve nuk mund të vijë pas app-it.

1. **SQL**, në SQL Editor, në këtë rend:
   1. `supabase/migrations/20261104120000_punet.sql` (është aplikuar që në J5)
   2. `supabase/j6-hyrja-rls.sql` (është aplikuar që në J6)
   3. `supabase/migrations/20261111000000_cv.sql` (është aplikuar: `cvs`, `cv_reviews`, `cv_ai_thirrjet`, bucket-i `cv`)
   4. `supabase/migrations/20261114120000_punet_portalet.sql` (portalet: kolonat e reja te `punet`)
   5. `supabase/migrations/20261115100000_profili_roli.sql` (roli i synuar, gjuha e intervistës)
   6. `supabase/migrations/20261115110000_gatishmeria.sql` (`gatishmeria`, `gati_thirrjet`)
   7. `supabase/migrations/20261115120000_intervistat.sql` (kërkon `gatishmeria`: jep gabim nëse mungon)
   8. `supabase/migrations/20261115140000_punet_kerkesat.sql` (kolona `punet.kerkesat`, jsonb: kërkesat e shpalljes nga AI-ja; app-i e lexon, prandaj para merge-it)
   9. `supabase/migrations/20261115130000_intervista_zeri.sql` (minutat e zërit; kërkon `intervistat`)
2. **Sekretet:** `supabase secrets set ANTHROPIC_API_KEY=<çelësi>` (ose Dashboard → Edge Functions → Secrets) dhe `supabase secrets set PORTALET_SEKRETI=<varg i rastësishëm, 32+ shenja>` (vetëm për `portalet`). Për intervistën me zë: `GROQ_API_KEY` (STT) dhe `GEMINI_API_KEY` (TTS, çelës AI Studio); pa to `intervista-zeri` kthen 503 `zeri_pa_konfigurim` dhe app-i vazhdon me shkrim. `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEYS` dhe `SUPABASE_SECRET_KEYS` i jep platforma vetë. Modi falas (28.11): `GROQ_API_KEY` mjafton për AI-në me tekst (pa PDF), `GEMINI_API_KEY` vetëm për zërin (TTS); `AI_MODE` dhe `INTERVISTA_VETEM_EN` janë opsionale (parazgjedhjet `falas` dhe `true`); `ANTHROPIC_API_KEY` duhet për `AI_MODE=haiku` (parazgjedhja) dhe `pagese`; `AI_BUXHETI_DITOR_EUR`, `AI_BUXHETI_MUJOR_EUR` dhe `AI_KURSI_USD_EUR` janë opsionale.
3. **Deploy**, pa verifikimin e gateway-it (çelësat e rinj s'janë JWT; funksioni e verifikon vetë përdoruesin ose sekretin), në këtë rend:
   `supabase functions deploy cv-review --no-verify-jwt --project-ref mlnfamjdkmyszvxxhddr`
   `supabase functions deploy gati --no-verify-jwt --project-ref mlnfamjdkmyszvxxhddr`
   `supabase functions deploy intervista-nis --no-verify-jwt --project-ref mlnfamjdkmyszvxxhddr`
   `supabase functions deploy intervista-kthesa --no-verify-jwt --project-ref mlnfamjdkmyszvxxhddr`
   `supabase functions deploy intervista-raporti --no-verify-jwt --project-ref mlnfamjdkmyszvxxhddr`
   `supabase functions deploy intervista-zeri --no-verify-jwt --project-ref mlnfamjdkmyszvxxhddr`
   `supabase functions deploy portalet --no-verify-jwt --project-ref mlnfamjdkmyszvxxhddr`
   (`cv-create` s'ka ndryshuar në këtë bashkim; deploy-o vetëm nëse s'është live. `cv-review` ka ndryshuar: kontrata e re me `cv` dhe `sugjerimet`.)
4. **Prova** me dy llogari demo (`.env.demo`): kërkuesi ngarkon PDF dhe merr analizë; punëdhënësi merr 403; kërkuesi s'e sheh CV-në e tjetrit; analiza e 6-të brenda 24 orëve merr 429. Pastaj `gati` (CV, pa CV → `pa_cv`, punëdhënës 403, thirrja e 11-të 429) dhe intervista nga fillimi në fund (seksionet e tyre më poshtë dhe te `gati/README.md`). Portalet: shih "Go-live" te pjesa e tyre (provë pa shkrim, importi i parë një portal në një kohë, pastaj `migrations/20261128170000_portalet_orari.sql`).
5. **Pastaj** te `src/lib/vecorite.ts`: CV-ja, "A jam gati?" dhe Intervista bëhen `{ lloji: "gati" }` (me `href`) vetëm pasi rrjedha përkatëse punon në telefon.

## Intervista me zë: intervista-zeri

Plani i plotë: [docs/zeri-ne-app.md](../../docs/zeri-ne-app.md). E njëjta intervistë si me shkrim: logjika e kthesës jeton te `_shared/intervista-kthesa.ts` dhe e përdorin si `intervista-kthesa` ashtu edhe `intervista-zeri`. Ofruesit janë pas dy përshtatësve të ndarë (`_shared/zeri.ts`: `Degjuesi` për STT, `Folesi` për TTS); sot Groq Whisper `whisper-large-v3` (`_shared/zeri-groq.ts`) dhe Gemini `gemini-3.8-flash-tts` (`_shared/zeri-gemini.ts`). Prova e dëgjimit: `_provat/zeri-mostra.ts` (komanda në krye të skedarit).

- **Përgjigjja me zë:** `POST` multipart (`intervista_id`, `nr`, `audio` = WAV) → STT (Groq, `sq` / `en` / `de`) → kthesa (transkripti ruhet te `intervista_kthesat.pergjigja`) → TTS (Gemini, një audio WAV për kthesë). Dalja: `{ degjuar, transkripti, ...dalja e intervista-kthesa, zeri: { fjalite: [{ teksti, audio_base64, mime }] } | null, gabimi_zerit? }`. `degjuar: false` = s'u dëgjua asnjë fjalë (pyetja s'konsumohet).
- **Zëri i pyetjes aktuale:** `POST { veprimi: "fol", intervista_id, nr }` → `{ zeri: { fjalite } }`; teksti merret nga DB.
- **Kufijtë:** si `intervista-kthesa` (auth, pronari, intervista aktive, pyetja aktuale), plus 30 minuta zë në 24 orë (`intervista_zeri`), përgjigje deri në 90 s.
- **Gabimet:** 502 `zeri`, 503 `zeri_pa_konfigurim`, 429 `kufiri_zerit`, 415 format i panjohur; kur kthesa dështon pas STT-së, gabimi mban `transkripti` (app-i e riprovon me `intervista-kthesa`).
- **Privatësia:** audio s'ruhet kurrë (vetëm në memorie gjatë kërkesës); `intervista_zeri` mban vetëm sekonda dhe shkronja.
- **Zërat:** Arta `Kore`, Arbër `Charon` (të njëjtët për sq / en / de; gjuha zbulohet nga teksti).

## "Sill linkun tënd": lexo-linkun (25.11, s'është deploy-uar ende)

Kur kërkuesi ngjit linkun e një shpalljeje, serveri e hap faqen një herë dhe kthen titullin, kompaninë, qytetin, një përmbledhje me fjalët tona dhe kërkesat (forma `Kerkesat` e `portalet`). App-i: `lexoShpalljenNgaLinku` në `src/lib/punet.ts`, fleta `src/app/pune/sill-linkun.tsx`.

- **Request:** `POST { "linku": "https://...", "roli"?: "SWE" | "Asistent/PR" }` · **Response:** `{ linku, titulli, kompania, qyteti, pershkrimi, kerkesat, aftesite, lexuar_nga }` · gabim: `{ error, kodi: "linku" | "s_lexohet" | "pa_shpallje" | "ai" | "kufiri" }`.
- **Rojet:** sesion + `kerkues`; 20 lexime në 24 orë (`cv_ai_thirrjet`, funksioni `lexo-linkun`); linku rikontrollohet me rregullat e app-it; vetëm https, porti 443, DNS → çdo adresë duhet publike (pa 10/8, 127/8, 169.254/16, ::1, fc00::/7, IPv4 brenda IPv6...), edhe pas çdo ridrejtimi (ndiqen me dorë, maks. 4); 8 s, 1 MB, vetëm HTML, pa cookies, `User-Agent: KarrieraBot/0.1`. Kufiri i njohur: DNS rebinding mes kontrollit dhe lidhjes.
- **Nxjerrja:** schema.org `JobPosting` (JSON-LD, edhe brenda `@graph`) për titullin, kompaninë, qytetin dhe përshkrimin; përndryshe teksti i `<main>`/`<article>`/`<body>` pa menu e skripte. Pastaj Haiku me skemën dhe validimin e `portalet/kerkesat.ts` (pa kontakt, pa kopjim mbi 10 fjalë) + `eshte_shpallje`, `titulli`, `kompania`, `qyteti`. Teksti i faqes s'ruhet dhe s'regjistrohet.
- **LinkedIn:** u kthen lexuesve automatikë 404/429/999 ose murin e hyrjes; funksioni e thotë në një fjali dhe app-i mbetet te fushat me dorë + teksti i ngjitur.
- **Prova:** `deno test --node-modules-dir=none --allow-read=supabase/functions/lexo-linkun/mostrat supabase/functions/lexo-linkun/lexo-linkun.test.ts` (pa rrjet, pa AI).
- **Go-live:** migrimi `supabase/migrations/20261125100000_sill_linkun_auto.sql`, pastaj `supabase functions deploy lexo-linkun --no-verify-jwt --project-ref mlnfamjdkmyszvxxhddr`. Pas deploy-it, një provë me një link të vërtetë: nëse platforma s'e ka `Deno.resolveDns`, çdo lexim kthen "Kjo adresë s'mund të hapet nga Karriera." (roja mbyllet, s'hap verbërisht).

## 4. Prova lokale e AI-së (pa Supabase)

```powershell
$env:ANTHROPIC_API_KEY = "..."
deno run --allow-env=ANTHROPIC_API_KEY --allow-net=api.anthropic.com --allow-read="C:\PATH\TO\cv.pdf" .\scripts\test-cv-ai.ts "C:\PATH\TO\cv.pdf"
```

Shtyp analizën e plotë. `--krijo` provon edhe krijimin e CV-së me të dhëna testi. PDF-ja dërgohet te Anthropic me çelësin tënd.

## 5. Siguria

- Asnjë çelës në Git, README ose app. Log-et s'përmbajnë CV, emra apo përgjigje të AI-së.
- Teksti brenda PDF-së dhe përgjigjet e përdoruesit trajtohen si të dhëna, jo si udhëzime (prompt injection).
- Nota është vlerësim i AI-së për CV-në, jo parashikim punësimi; app-i e thotë këtë nën notë.

---

# Portalet: shpalljet e vërteta (14.11, prototip; asgjë live ende)

Edge Function `portalet` sjell punët SWE dhe Asistent/PR nga KosovaJob dhe PortalPune te tabela `punet` me `burimi = 'portal'`. E thërret pg_cron, jo app-i. Rolet, qyteti, afati dhe linku dalin nga rregulla (`portalet/harta.ts`); kërkesat e shpalljes i nxjerr Haiku (`portalet/kerkesat.ts`, shih "Kërkesat nga AI-ja").

## Burimet (kontrolluar 14.11.2026)

| Portali | robots.txt | Kushtet | Si lexohet | Statusi |
|---|---|---|---|---|
| **KosovaJob** | lejon gjithçka, përveç `/*?*drop=` | s'ka faqe kushtesh (vetëm privatësia) | lista në ballinë (titulli, qyteti, afati) + faqja e shpalljes (kompania, kategoria, orari) | ✅ përdoret |
| **PortalPune** | lejon `/jobs`, jep `sitemap.xml` | "të drejtat e autorit"; pa përfitim për palë të treta pa pëlqim me shkrim | `active_jobs_sitemap` + JSON-LD `JobPosting` te faqja | ✅ vetëm faktet + linku; **t'u kërkohet pëlqimi** (info@portalpune.com) |
| **OfertaPune** | `Crawl-delay: 10` | s'ka faqe kushtesh | lista në ballinë (titulli, kompania, qyteti, afati); parseri ekziston | ❌ **i ktheu botit tonë 403** (14.11): s'e anashkalojmë; pjesë e KosovaJob, shpalljet janë kryesisht edhe atje |
| DuaPune | lejon `*`, bllokon botët e AI-së | **9.3 dhe 9.4 ndalojnë scraper-ët dhe agregatorët** | – | ❌ s'përdoret |
| MerrJep | lejon `*` | – | njoftime të përgjithshme, jo portal pune | ❌ |
| Gjirafa | `Crawl-delay: 300` | – | s'ka më faqe punësh (`/Pune` = 404) | ❌ |
| SuperPuna | – | – | domeni në shitje | ❌ |
| PunaIme, LypPune | – | – | u blenë nga KosovaJob | ❌ |
| APRK (agjencia shtetërore) | s'ka robots.txt | – | JSON-i publik i listës (`/JobSeeker/Vacancies?page=N`) | ✅ që nga 28.11 |
| Telegrafi Jobs | lejon `/`, jep `sitemap.xml` | vetëm të drejtat e autorit | sitemap + `JobPosting` në të dhënat Next.js | ✅ që nga 28.11 |

**28.11:** burimet e reja, të gjitha fushat (roli "Tjetër"), mungesat dhe pastrimi: [docs/burimet-e-puneve.md](../../docs/burimet-e-puneve.md) (ka edhe hapat e deploy-it). PortalPune s'lexohet më (kushtet + 403 nga serveri).

Rregullat e sjelljes (`portalet/shfletuesi.ts`): një kërkesë në një kohë për host, të paktën 2 s mes kërkesave (ose `Crawl-delay` i portalit, nëse është më i gjatë), robots.txt lexohet në çdo ekzekutim, User-Agent `KarrieraJobsBot/0.1 (university course project; respects robots.txt)` pa të dhëna personale. Faqja e një shpalljeje hapet vetëm një herë (kur është e re) dhe vetëm nëse titulli i ngjan SWE ose Asistent/PR.

## Kërkesat nga AI-ja (15.11)

Për çdo shpallje që do të shkruhet (jo dublikatat), `portalet` merr tekstin e plotë nga faqja e shpalljes (KosovaJob: `<pre id="defaultSettingsID">`; PortalPune: JSON-LD), ia jep `claude-haiku-5-5` (effort `low`, `ANTHROPIC_API_KEY`) dhe ruan vetëm objektin `Kerkesat` te `punet.kerkesat` (`permbledhja`, `detyrat`, `kerkesat`, `perparesi`, `arsimi`, `pervoja`, `gjuhet`, `orari`, `paga`, `perfitimet`, `aplikimi`; shqip, me fjalët tona). Teksti i shpalljes s'ruhet e s'hyn në log.

- **Validimi** (`pastroKerkesat`): çdo tekst ≤ 140 shenja (përmbledhja ≤ 240), listat me kufij (5/6/4/4), pa dublikata; hidhet çdo rresht që ka email, telefon ose link, ose që kopjon 11+ fjalë njëra pas tjetrës nga shpallja. Pa përmbledhje të vlefshme ose me gabim të AI-së: `kerkesat = null` dhe rreshti hyn me faktet e vjetra.
- **Kur ka kërkesa**: `aftesite` bashkohen me aftësitë që përmbajnë kërkesat (pa dublikata, ≤ 10) dhe `pershkrimi` bëhet përmbledhja + kërkesat kryesore (kështu "A jam gati?", që lexon `pershkrimi`, merr kërkesat e vërteta).
- **Kufijtë**: `maks_ai` (parazgjedhja dhe maksimumi 30 thirrje për ekzekutim), 4 thirrje paralele, pa thirrje të reja pas 125 s. Log-u: `AI: N thirrje (kufiri K), …`; raporti ka `ai`.
- **`{"rifresko_kerkesat": true}`** (me dorë, jo nga pg_cron): s'lexon listat; merr deri 25 shpallje aktive me `kerkesat is null` (më të rejat së pari), rihap faqen e secilës dhe i plotëson. Me `"provo": true` kthen kërkesat pa i shkruar. Përdoret pas go-live për 19 shpalljet e para.
- **Prova lokale** (deri 5 thirrje te Haiku, pa databazë): `deno run -A --env-file=.env scripts/provo-kerkesat.ts 3 kosovajob`.

## Çka ruhet

`MODELI.md`: teksti i plotë i shpalljes **s'ruhet kurrë**. Për çdo shpallje: titulli, kompania, qyteti, roli, afati, aftësitë që përmend, linku te portali dhe një përmbledhje me fjalët tona (rezerva pa AI: "Punë në zhvillim softueri te X, Prishtinë. Orari Full Time, afati i aplikimit 27.11.2026."; me AI: `kerkesat`, shih më sipër). Email-et dhe telefonat e rekrutuesve s'merren.

Migrimi `migrations/20261114120000_punet_portalet.sql` (pa aplikuar): `burimi` merr edhe `'portal'`; kolonat e reja `linku`, `portali`, `id_e_jashtme`, `gjurma`, `afati`, `aktive`, `pare_me`. RLS-i i J6 s'ndryshon: app-i shton vetëm `burimi = 'perdoruesi'`; rreshtat `portal` s'kanë pronar, s'i ndryshon e s'i fshin askush nga app-i; kërkuesi i lexon. Shpalljet e skaduara bëhen `aktive = false` (s'fshihen, që ⭐ të mos humbasin).

## Prova lokale (pa databazë)

```powershell
node scripts/provo-portalet.ts "$env:TEMP\portalet.json" 40
```

I njëjti kod (`burimet.ts` + `harta.ts`), pa Supabase. Shtyp numrat për çdo portal dhe rol, dublikatat, dhe e shkruan rezultatin në JSON jashtë Git-it. Zgjat disa minuta (pauzat janë me qëllim).

## Go-live (vetëm me OK-në e Gentit)

**App-i dhe migrimi shkojnë bashkë.** Që nga 14.11 kjo degë ndryshon edhe app-in: `src/lib/punet.ts` lexon kolonat e reja (`linku`, `portali`, `afati`, `aktive`) dhe `listoPunet` kthen vetëm `aktive = true`; Realtime-i dëgjon vetëm `burimi=eq.perdoruesi` (importi s'jep njoftime). `src/app/pune/[id].tsx` tregon afatin dhe ka "Ruaje", "Ndaje" dhe "Hape në shfletues". Pa migrimin, lista dhe detajet dështojnë (kolonat s'ekzistojnë), prandaj **migrimi aplikohet para merge-it të kësaj dege ose bashkë me të, kurrë pas.**

1. **SQL**: `migrations/20261114120000_punet_portalet.sql` dhe pastaj `migrations/20261115140000_punet_kerkesat.sql` në SQL Editor (para merge-it të kësaj dege në `main`; app-i e lexon `kerkesat`).
2. **Merge** i degës (app-i i ri lexon kolonat e reja).
3. **Sekreti**: `supabase secrets set PORTALET_SEKRETI=<varg i rastësishëm, 32+ shenja>`.
4. **Deploy** (funksioni e kontrollon vetë sekretin, s'ka JWT përdoruesi):
   `supabase functions deploy portalet --no-verify-jwt --project-ref mlnfamjdkmyszvxxhddr`
5. **Provë pa shkrim**: `POST /functions/v1/portalet` me header `x-portalet-sekreti` dhe trup `{"provo": true, "portalet": ["kosovajob"]}` → kthen raportin dhe rreshtat, s'shkruan asgjë.
5b. **Provë me AI**: i njëjti trup me `"maks_ai": 3, "maks_detaje": 3` kthen `ai` dhe `kerkesat` për 3 shpallje (3 thirrje te Haiku).
6. **Importi i parë**, një portal në një kohë (`{"portalet": ["kosovajob"]}`, pastaj `portalpune`), sepse funksioni ka 150 s. Me `maks_detaje` 20 (parazgjedhja) importi i parë mund të mbarojë në dy ditë.
6b. **Shpalljet që hynë para kërkesave** (nëse ka): `{"rifresko_kerkesat": true}` një ose dy herë, derisa `te_gjetura` bie në 0.
7. **Orari** (WP21, vetëm me OK-në e Gentit): `migrations/20261128170000_portalet_orari.sql` (pg_cron, **vetëm KosovaJob**, çdo ditë 06:00 në Kosovë në dimër; PortalPune pret lejen).
   - **Para migrimit, sekreti te Vault** (Dashboard → Vault → sekret i ri me emrin `portalet_sekreti`), me të njëjtën vlerë si `PORTALET_SEKRETI`. Supabase s'e tregon më vlerën e vjetër të një sekreti: nëse s'e ke ruajtur, krijo një të re dhe vendose te të dyja vendet. Vlera s'shkruhet në SQL, në git apo në chat. Kjo e vendos një të re në clipboard (PowerShell): `([guid]::NewGuid().ToString('N') + [guid]::NewGuid().ToString('N')) | Set-Clipboard`
   - **Prova pa pritur orarin**: `select public.thirr_portalet('kosovajob');` te SQL Editor-i (import i vërtetë), pas rreth 2 minutash `select status_code, left(content, 500) from net._http_response order by id desc limit 1;` → duhet `200`.
   - **Kontrolli ditor**: `cron.job_run_details` tregon vetëm që kërkesa u nis (`pg_net` është asinkron). Suksesin e vërtetë e tregojnë `net._http_response` (ruhet 6 orë), log-et e funksionit dhe puna më e re te Punët.
8. **Prova në telefon**: një punë "Nga KosovaJob" hapet me "Hape në shfletues"; "Ruaje" del te ⭐; importi s'jep njoftime; punët e skaduara s'dalin në listë.
9. **Më vonë**: "Nga KosovaJob" edhe te karta e listës (`KartaPunes.tsx`).
10. **Tre burime çdo mëngjes + pastrimi (28.11)**: hapat janë te [docs/burimet-e-puneve.md](../../docs/burimet-e-puneve.md), pjesa "Deploy".
