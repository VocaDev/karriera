# Burimet e punëve (28.11.2026)

Karriera merr shpallje të reja çdo mëngjes nga burimet e lejuara dhe i heq vetë ato që mbyllen. Kodi është te
`supabase/functions/portalet/` (një adaptor për çdo burim te `burimet.ts`), orari dhe pastrimi te dy migrimet e 28.11.

## Burimet

| Burimi | Metoda | Lejohet? | Fushat | Vëllimi |
|---|---|---|---|---|
| KosovaJob | lista në ballinë + faqja e shpalljes | ✅ po [1][2] | titulli, kompania, qyteti, afati, kategoria, orari, teksti | 406 aktive; ~15 "E re" në ditë |
| Telegrafi Jobs | `sitemap.xml` + `JobPosting` (schema.org) | ✅ po [3][4] | titulli, kompania, qyteti, afati, orari, teksti | 34 aktive; 4–8 të reja në ditë |
| APRK (Agjencia e Punësimit) | JSON-i publik i listës | ✅ po [5] | titulli, kompania, qyteti, afati, profesioni, lloji | 1 aktive; pak |
| PortalPune | sitemap + JSON-LD | ❌ jo [6][7] | – | – |
| OfertaPune | – | ❌ jo [8] | – | – |
| MerrJep (punë) | – | ❌ jo [9] | – | – |
| DuaPune | – | ❌ jo [10] | – | – |
| Konkursi (shërbimi civil) | API e brendshme (POST) | ⏳ më vonë [11] | – | – |
| UP, UBT (karriera) | lajme WordPress | ❌ jo tani [12][13] | – | – |
| EURES | – | ❌ s'ka Kosovë [14] | – | – |

Linqet:

1. KosovaJob robots.txt (lejon gjithçka përveç `/*?*drop=`): https://kosovajob.com/robots.txt
2. KosovaJob s'ka faqe kushtesh; vetëm privatësia (kontrolli i 14.11 te `supabase/functions/README.md`).
3. Telegrafi Jobs robots.txt (`Allow: /`, ndalon vetëm filtrat `?search=`, `?page=` etj., jep sitemap): https://jobs.telegrafi.com/robots.txt
4. Telegrafi Jobs kushtet (19.05.2025): pa ndalim për lexim automatik; përmbajtja ka të drejta autori → ruajmë vetëm faktet + linkun: https://jobs.telegrafi.com/terms
5. APRK s'ka robots.txt (404); lista është publike, pa hyrje; e lexojmë nga i njëjti JSON që e lexon faqja: https://aprk.rks-gov.net/JobSeeker/Vacancies
6. PortalPune kushtet: pa përfitim për palë të treta pa pëlqim me shkrim (14.11). robots.txt e lejon `/jobs`: https://portalpune.com/robots.txt
7. PortalPune i kthen 403 serverit të Supabase-it. S'e anashkalojmë me User-Agent shfletuesi: kjo do të ishte fshehje e botit. Vetëm me pëlqim me shkrim (info@portalpune.com).
8. OfertaPune kthen 403 edhe për robots.txt: https://ofertapune.net/robots.txt
9. MerrJep robots.txt: "Collecting content for any other purpose, including ... listing aggregation ... is prohibited": https://www.merrjep.com/robots.txt
10. DuaPune kushtet 9.3 dhe 9.4 ndalojnë scraper-ët dhe agregatorët (14.11).
11. https://konkursi.rks-gov.net: aplikacion Angular, lista vjen nga një API e padokumentuar (`job/getJobPostings`, POST me filtër). E mundur, por e brishtë; më mirë me pëlqimin e Ministrisë. Pas Demo Day-t.
12. UP robots.txt (lejon lajmet): https://uni-pr.edu/robots.txt. Shpalljet e karrierës janë lajme pa strukturë (do të duhej AI për çdo lajm) dhe kryesisht konkurse akademike.
13. UBT robots.txt (Yoast, lejon gjithçka): https://www.ubt-uni.net/robots.txt. E njëjta arsye si UP.
14. EURES mbulon vetëm BE/EEA; Kosova s'është pjesë: https://eures.europa.eu

Rregullat e sjelljes (`shfletuesi.ts`): User-Agent i ndershëm `KarrieraJobsBot/0.1 (university course project; respects robots.txt)`,
robots.txt lexohet në çdo ekzekutim (Disallow, Allow, Crawl-delay), një kërkesë në një kohë për host, të paktën 2 s mes kërkesave,
20 s afat për kërkesë, deri në 20 faqe detajesh për burim në një ekzekutim. Teksti i plotë i shpalljes s'ruhet kurrë.

## Si funksionon

1. **05:00, 05:08, 05:16 UTC**: pg_cron thërret `portalet` një herë për çdo burim (`public.thirr_portalet`, sekreti nga Vault).
   Thirrje të ndara: funksioni ka 150 s, dhe një burim i ngadaltë ose i rënë s'i prek të tjerët.
2. **Leximi**: çdo adaptor kthen listën e id-ve që pa sot dhe shpalljet e reja. Gabimi i një burimi shkon te raporti (`te_deshtuara`).
3. **Fushat**: roli del nga titulli (`harta.ts`): SWE, Asistent/PR, ose "Tjetër" për çdo punë tjetër (WP7). Fusha ("Hoteleri…")
   nga `_shared/kategorite.ts`, në përmbledhje. Tenderët, trajnimet e kurset s'hyjnë. `{"fushat": "harta"}` kthen filtrin e vjetër.
4. **Dublikatat**: i njëjti link; ose titull + kompani (pa SH.P.K., LLC…); ose titull + qytet + kompani me fjalë të përbashkëta.
   Mes burimeve mbahet i pari (KosovaJob → Telegrafi → APRK) dhe ai që është tashmë në databazë.
5. **AI** vetëm në modin falas (`_shared/llm.ts`, `AI_MODE`), vetëm për kërkesat e shpalljeve të reja me tekst, ≤ 8 thirrje
   për burim, 2 paralele. Asnjë burim s'ka nevojë për AI për t'u lexuar. Në modin me pagesë importi s'thërret AI.
6. **Mbyllja** (`public.portalet_pas_leximit`, pas çdo burimi të lexuar pa gabim):
   - të parat sot: `mungon_here = 0`, `pare_me = tani` (dhe hapen sërish nëse u kthyen te lista);
   - të tjerat: `mungon_here + 1`; **3 mungesa radhazi → `aktive = false`**; edhe `afati < sot` → `aktive = false`;
   - mbrojtja: nëse lista ka < 30% të shpalljeve aktive (faqe e prishur), mungesat s'numërohen;
   - pastaj deri në 8 linqe të munguara provohen: **404 ose 410 → `aktive = false`** (KosovaJob jep 404; Telegrafi dhe APRK
     japin 200 edhe për shpallje që s'ekzistojnë, aty vepron numëruesi).
7. **05:30 UTC** `public.pastro_punet()`: afati i kaluar → joaktive; shpalljet e portaleve joaktive që s'janë parë 60 ditë
   **fshihen vetëm kur s'i referon asgjë** (⭐ `punet_e_ruajtura`, `gatishmeria`, `intervistat`). Ato me referenca mbeten joaktive.
   Rreshtat `perdoruesi` (punëdhënësi, linqet private) dhe `seed` s'fshihen kurrë.

## App-i

- Punët: `listoPunet` kthen vetëm `aktive = true` dhe afatin e hapur (main, `src/lib/punet.ts`). Punët e mbyllura zhduken vetë.
- `src/lib/punet.ts`: emrat "Telegrafi Jobs" dhe "APRK" (`EMRI_I_PORTALIT`).
- **Ndryshim për sesionin e dizajnit** (s'e preka, `KartaPunes.tsx` është i tyre): karta tregon "MBYLLUR" vetëm kur afati kaloi.
  Një punë e ruajtur që u mbyll nga mungesa ose 404 (pa afat ose me afat të hapur) duhet të dalë edhe ajo "MBYLLUR":

  ```ts
  // src/components/KartaPunes.tsx, rreshti 53
  const mbyllur = afati?.kaloi === true || puna.aktive === false;
  ```

## Dry run (28.11.2026, lokal, pa databazë, 3 faqe detajesh për burim)

`deno run --node-modules-dir=none --allow-net=kosovajob.com,jobs.telegrafi.com,aprk.rks-gov.net --allow-read --allow-env --allow-write=<dosje> scripts/provo-portalet.ts <dalja.json> 3 kosovajob,telegrafi,aprk`

| Burimi | Në listë | Hyjnë | SWE / Asistent / Tjetër | Kërkesa HTTP |
|---|---|---|---|---|
| KosovaJob | 406 | 367 (3 me detaje, 364 nga lista) | 6 / 23 / 338 | 5 |
| Telegrafi | 34 | 2 nga 3 të hapura (1 dublikatë) | 0 / 0 / 2 | 5 |
| APRK | 1 | 1 | 0 / 0 / 1 | 2 |

Kohëzgjatja: 19 s për të tre. 39 kartat e KosovaJob që s'hyjnë janë trajnime, kurse, tenderë ose me afat të kaluar.
Me 20 faqe detajesh në ditë, KosovaJob plotësohet me tekst gradualisht; Telegrafi (pa kompani në sitemap) hyn 20 në ditë, i gjithi për 2 ditë.

## Deploy (menaxheri; rendi ka rëndësi)

1. **Vault (Genti, Dashboard → Vault)**: sekreti me emrin `portalet_sekreti`, me të njëjtën vlerë si sekreti
   `PORTALET_SEKRETI` i Edge Functions. Nëse vlera e vjetër s'dihet: krijo një të re dhe vendose te të dyja. Vlera s'shkon në git apo chat.
2. **Migrimi** `supabase/migrations/20261128220000_punet_skadimi.sql` (kolonat, kontrolli i `portali`, dy funksionet, cron 05:30).
3. **Deploy**: `supabase functions deploy portalet --no-verify-jwt --project-ref mlnfamjdkmyszvxxhddr`.
4. **Provë pa shkrim**: `POST /functions/v1/portalet` me `x-portalet-sekreti` dhe `{"provo": true, "portalet": ["telegrafi"], "maks_ai": 0}`.
5. **Migrimi** `supabase/migrations/20261128221000_portalet_orari_ditor.sql` (tre job-et 05:00 / 05:08 / 05:16).
6. **Kontrolli**: `select jobname, schedule from cron.job order by jobname;` → 4 job-e (`portalet-aprk`, `portalet-kosovajob`,
   `portalet-telegrafi`, `punet-pastrimi`). Një provë e vërtetë pa pritur: `select public.thirr_portalet('aprk');`, pas ~1 min
   `select status_code, left(content, 300) from net._http_response order by id desc limit 1;` → 200.
7. **App-i** (me release-in e radhës): `src/lib/punet.ts` (emrat e burimeve). Pa të, një punë nga Telegrafi/APRK s'tregon emrin e burimit.

## Rregullimet pas QA-së (29.11, dega `claude/portalet-fix-2911`)

- **KosovaJob `jobs?id=N`**: kartat e promovuara (41 nga 447 më 28.11) lexohen. S'kanë kompani në kartë, prandaj presin
  faqen e shpalljes (s'hyjnë me emër të sajuar). Dry run 29.11: 443 në listë (më parë 406).
- **Kompania**: nga karta kur e tregon, përndryshe nga slug-u vetëm si rezervë me `detaje_me = null`. Çdo ekzekutim rihap
  deri në 30 rreshta të tillë (dhe pastaj ata pa `kerkesat`, më të vjetrit së pari), brenda 112 s dhe me pauzat e robots.txt:
  kompania, qyteti dhe gjurma përditësohen nga faqja.
- **Dublikatat**: duhet i njëjti qytet edhe kur titulli + kompania përputhen (dy dyqane të një firme në dy qytete = dy punë).
- **Fushat** (`_shared/kategorite.ts`, sq + en + de): "tjeter" ra nga 35.6% në 9.4% te 416 titujt e vërtetë
  (`fixtures/titujt-kosovajob-2811.txt`); dry run i gjallë: 9.9%. Ruhet te kolona e re `punet.kategoria`.
  Punët IT (IT System Engineer, Network, Helpdesk, Zyrtar i TI-së) janë SWE; "Paid Product Tester" s'është.
- **Titujt** > 120 shenja priten te fjala e fundit me "…"; "Disa lokacione" → "Disa qytete".
- **Kërkesat**: së pari pa AI (pikat ≤ 10 fjalë nën "Kërkesat", "Detyrat", "Ofrojmë"…, gjuhët, vitet, arsimi), pastaj AI-ja
  falas me buxhetin e mbetur (≤ 8 thirrje për ekzekutim gjithsej).
- **Sill linkun tënd**: KosovaJob, Telegrafi dhe APRK lexohen me parserët e importit (`lexuar_nga: "portal"`), edhe kur AI-ja
  dështon; kërkesat pa AI si rezervë. App-i: dublikata edhe sipas portali + id_e_jashtme (`jobs?id=N` ↔ slug, nga
  `linku_fundit` i serverit) dhe faqet kryesore / listat refuzohen para leximit (`src/lib/linku-portalit.ts`).

**Deploy (shtesë, para funksionit)**: `supabase/migrations/20261129200000_punet_kategoria_detajet.sql` (kolonat `kategoria`,
`detaje_me`). Pa të, shkrimi i rreshtave të rinj dështon. Pastaj `supabase functions deploy portalet` dhe `lexo-linkun`
(`--no-verify-jwt` vetëm për `portalet`). App-i: `src/lib/punet.ts` + `src/lib/linku-portalit.ts` me release-in e radhës.

## Burimet e reja (29.11, natën; dega `claude/portalet-fix-2911`)

Një adaptor për burim te `supabase/functions/portalet/burimet-te-reja.ts`, JSON-i së pari, pa AI. Çdo rresht ka
`attribution` (kredia) dhe `source_url` (faqja te burimi). Konfigurimi pa deploy: tabela `burimet` (kill switch + kufiri)
dhe `burimet_ats` (tabelat e firmave). Migrimi `20261129210000_burimet_e_reja.sql`.

| Burimi | Metoda | Lejohet? | Dry run 29.11 (në listë → hyjnë) | Mbyllja |
|---|---|---|---|---|
| ATS (Greenhouse…) | API publike të tabelave | ✅ API publike | 1 → 1 (Inspire11, Prishtinë) | mungon te tabela |
| OSCE | `/latest-jobs` (10 të rejat), 10 s pauzë | ✅ robots `Disallow:` bosh [a] | 10 → 3 (Misioni në Kosovë) | afati (Closing Date) |
| Jobicy | API v2, `geo=europe` | ✅ me kredi + link [b] | 100 → 2 | mungon te feed-i |
| Himalayas | API search `country=XK`, Entry-level | ✅ me kredi + applicationLink [c] | 135 → 81 | afati (expiryDate) + mungesa |
| Bundesagentur | Jobsuche API v6, Ausbildung, ≤ 200 | ⚠️ kushtet s'janë publike: vëllim i vogël, kill switch | 200 → 182 | 21 ditë pa u parë |
| konkursi.rks-gov.net | JSON publik i HRMIS (POST), pa hyrje | ✅ pa robots.txt, pa hyrje | 134 → 131 (të hapura) | mungon te lista / afati |
| ReliefWeb | API v2 me `appname` | ⏳ pret appname-in (email) | anashkalohet | afati |

- Gjithsej në dry run: 218 rreshta pa Bundesagentur + 182 Bundesagentur; "tjeter" 5.5% te të parët.
- **ATS të verifikuara**: vetëm `greenhouse/inspire11` (1 punë në Prishtinë më 29.11). Wolt (`greenhouse/wolt`) ka punësuar në
  Prishtinë por sot s'ka asnjë: hyn joaktive. Fresha, SAWOO, EverHype: asnjë tabelë publike te Greenhouse / Lever / Ashby /
  Workable / Personio me këto emra. Continuity Global Solutions (Workable, Camp Bondsteel) kërkon leje sigurie të SHBA-së:
  s'është për studentët tanë. Firmë e re: `insert into public.burimet_ats (platforma, slug, kompania) values (...)`.
- **OSCE**: kërkimi (`/jobs/search/`) dhe faqet sipas vendit u kthejnë 403 / ridrejtim botëve: s'i anashkalojmë. Lexojmë vetëm
  10 shpalljet më të reja, ndaj lista është gjithmonë "e pjesshme" (asgjë s'mbyllet nga mungesa; afati i mbyll).
- **Jobicy**: "Please ensure Jobicy is clearly credited with a direct link to the source, and all application buttons
  redirect to the original job URL" (te përgjigjja e API-së). `linku` = URL-ja e Jobicy.
- **Himalayas**: API falas, pa çelës; `linku` (butoni "Apliko") = `applicationLink`, `source_url` = faqja e tyre.
- **Bundesagentur**: v4 kthen 403 tani; v6 punon me client-id publik `jobboerse-jobsuche`. Vetëm `angebotsart=4` (Ausbildung /
  duales Studium), e publikuar në 7 ditët e fundit, vetëm Gjermani, vetëm me fushë WP7; `vendi = 'Gjermani'`.
  Fikja: `update public.burimet set aktive = false where emri = 'bundesagentur';`
- **konkursi**: `POST /api/job/getJobPostings/sq` kthen JSON pa hyrje (faqja e lexon vetë); ~2 MB për 100 rreshta, 3 faqe.
  Linku: `/advertisement/details?refNumber=RN…`. Qyteti nga "Komuna X"; institucionet qendrore = "Kosovë".
- **ReliefWeb**: sekreti `RELIEFWEB_APPNAME` (Genti e kërkon me email); pa të burimi kthen 0 dhe s'bën kërkesë.
- **S'përdoren**: DuaPune, PortalPune, OfertaPune, MerrJep, Njoftime, Arbeitnow, kopje agregatorësh, LinkedIn, Indeed,
  Facebook, Remotive, We Work Remotely.

[a] https://vacancies.osce.org/robots.txt · [b] https://jobi.cy/apidocs · [c] https://himalayas.app/api

### UI (dizajnerit; s'i preka)

`src/app/pune/[id].tsx`, pas rreshtit 311 (`{emriIPortalit && <Chip teksti={emriIPortalit} />}`), dhe nën kompaninë:

```tsx
{puna.remote && <Chip teksti="Remote" />}
{puna.vendi && <Chip teksti={puna.vendi} />}
```

```tsx
{puna.attribution ? (
  <T zbehur madhesia={12.5} onPress={puna.source_url ? () => WebBrowser.openBrowserAsync(puna.source_url!) : undefined}
     accessibilityRole={puna.source_url ? "link" : undefined}>
    Burimi: {puna.attribution}
  </T>
) : null}
```

Butoni "Apliko" mbetet `puna.linku` (Himalayas: applicationLink; Jobicy: linku i tyre). Punët: filtri "Gjermani" =
`listoPunet(mysafir, "Gjermani")` (`src/lib/punet.ts`; parazgjedhja `null` = Kosova + remote, pa Gjermaninë), si chip pranë
"Afër meje"; "Remote" = `p.remote`.

### Deploy (shtesë)

1. `supabase/migrations/20261129210000_burimet_e_reja.sql` (pas 20261129200000), PARA funksionit dhe PARA app-it:
   app-i i ri lexon `attribution, source_url, remote, vendi` (pa migrimin lista dështon).
2. Opsionale: sekreti `RELIEFWEB_APPNAME` kur të vijë.
3. Deploy `portalet`; provë pa shkrim: `{"provo": true, "portalet": ["konkursi"], "maks_ai": 0}`.
