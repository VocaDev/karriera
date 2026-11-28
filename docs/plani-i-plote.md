# Plani i plotë · Karriera

**Vendimi (Genti, 28.11):** HARTA nuk e kufizon më punën. Ndërtojmë app-in e plotë nga `design/karriera-ui.html` (drejtimi D · Gjurmimi) dhe shtojmë një veçori të re që s'është në bord: **biseda anonime mes kërkuesit dhe punëdhënësit** (punësim "i verbër").

Ky dokument është vetëm plan: s'ka kod, migrime apo deploy. Përmban:

1. [Gjendja e auth-it](#1--gjendja-e-auth-it-lexoje-e-para): s'ka degë të veçantë; çka duhet para bisedës
2. [Inventari i boshllëqeve](#2--inventari-i-boshllëqeve): 109 ekranet e bordit, secili gati / pjesërisht / mungon
3. [Specifikimi i bisedës anonime](#3--biseda-anonime-specifikimi-i-plotë)
4. [Paketat e punës](#4--paketat-e-punës): çdo ekran i bordit ka paketën e vet
5. [Rendi dhe paralelizmi](#5--rendi-dhe-paralelizmi): varësitë, shtresat, korsitë
6. [Vendimet](#6--vendimet): të marrat dhe të hapurat

Plani ndërton app-in e plotë sipas meritave të veta: çka varet nga çka, cili është rendi i duhur dhe çka ecën paralelisht. S'ka afate të kursit dhe asgjë s'pritet apo renditet sipas datave.

**Burimet e lexuara:** `AGENTS.md`, `HARTA.md`, `EKIPI.md`, `BISEDAT.md`, `PROGRES.md`, `design/karriera-ui.html` (të 109 ekranet), `src/`, `supabase/migrations`, `supabase/functions`, `supabase/j6-hyrja-rls.sql`, të gjitha degët (`git branch -a`, `git log --all`), lista e migrimeve live (vetëm lexim), issue-t #3–#8, raporti i QA-së së 28.11 (`e82ce3c`).

**Gjendja e kodit:** `origin/main` = `6fa4251` (PR #10, 28.11: publikimi, çdo kategori pune, analitika, testet, streak). Live janë aplikuar të gjitha migrimet e repo-s përveç `20261125122000_zeri_azure.sql` (Azure u hoq); `j6-hyrja-rls.sql` u ekzekutua me dorë në SQL Editor dhe s'është në listën e migrimeve.

Legjenda: ✅ gati (ekziston në `main`), 🟡 pjesërisht, ❌ mungon. "Gati" do të thotë që kodi ekziston dhe kaloi QA-në në emulator ose kontrollin e kodit; jo domosdo i provuar në iPhone.

---

## 1 · Gjendja e auth-it (lexoje e para)

**Nuk ka degë të veçantë për auth-in.** Kontrollova të gjitha degët lokale dhe në `origin`, worktree-t dhe stash-in:

| Kandidati | Çka është në të vërtetë |
|---|---|
| `main` (që nga `b74b6b3`, 11.11, J6) | **Supabase Auth i vërtetë** me email + fjalëkalim: `src/lib/hyrja.ts` (`hyr`, `regjistrohu`, `dil`), `src/lib/sesioni.tsx`, rojet te `src/app/_layout.tsx`, `profiles.lloji` (kerkues / punedhenes / qender), trigger-i `kur_krijohet_llogaria`, `lloji_im()`, RLS te çdo tabelë |
| `claude/demo-hyrja-9d7bd7` (`fa87ddc`, i bashkuar në `main`) | Hyrja me një prekje për demo, pas flamurit `EXPO_PUBLIC_QUICK_LOGIN`. Hyn me **email dhe fjalëkalim të vërtetë** të tri llogarive demo nga `.env.local`. Ky është "ndërrimi i rolit pa kredenciale" që shihet në `main`: në fakt janë llogari të vërteta |
| `spike/s1-regjistrimi` (`a4fce62`, 15.11, 2 commit-e) | **S'ka lidhje me auth-in.** Është spike-u S1: a e regjistron iPhone-i zërin brenda WebView-it me avatarin dhe kamerën. "Regjistrimi" këtu = incizimi. 171 commit-e prapa `main`; mos e bashko |

Pra rreshti i Manager Log-ut "auth sits on a branch outside main" s'është i saktë. Ajo që mungon nuk është një degë, por pjesët e auth-it që bordi i kërkon dhe që biseda anonime i kërkon patjetër.

### Çka mungon në auth (krahasuar me bordin: 07, 57, 58, 77, 96)

| Pjesa | Gjendja | Pse ka rëndësi për bisedën |
|---|---|---|
| Konfirmimi i email-it | i fikur (`mailer_autoconfirm = true`) | pa të, një llogari e bllokuar hapet sërish me një email të sajuar |
| Verifikimi i punëdhënësit | mungon: kushdo regjistrohet si `punedhenes` dhe menjëherë thërret `kandidatet_anonim()` | biseda s'lejohet me kompani të paverifikuara (bordi 58: "Pa verifikim nuk sheh kandidatë") |
| Rivendosja e fjalëkalimit | mungon (asnjë `resetPasswordForEmail` në `src/`) | çdo përdorues i vërtetë |
| Fshirja e llogarisë | mungon | e detyrueshme në Google Play për app-e me llogari; mbi të mbështetet rregulli i fshirjes së bisedave |
| Regjistrimi i qendrës | vetëm me SQL | jo për bisedën; për paketën e qendrës |
| `j6-hyrja-rls.sql` jashtë `supabase/migrations/` | e aplikuar me dorë | migrimet e bisedës varen nga `profiles` dhe `lloji_im()`; një bazë e re s'ndërtohet dot vetëm nga migrimet |
| Google, Apple, magic link, llogaria anonime (bordi 07) | mungon | jo e nevojshme për bisedën; paketa PP35 (Google kërkon development build, Apple kërkon llogari zhvilluesi me pagesë) |

### Saktësisht çka duhet bërë para bisedës (paketat PP02–PP05)

1. **PP02:** kalo `supabase/j6-hyrja-rls.sql` te `supabase/migrations/20261130090000_hyrja_baza.sql` (idempotent, `create … if not exists` / `drop policy if exists`), dhe regjistroje live si të aplikuar pa e riekzekutuar (`supabase migration repair --status applied`). Zgjero `scripts/test-rls.mjs` me rastet e reja.
2. **PP03:** ndiz "Confirm email" në Supabase Auth dhe përdor **kodin 6-shifror (OTP)**, jo linkun: kodi punon në Expo Go pa deep link. `regjistrohu()` sot hedh gabim kur s'kthehet sesion; bëhet hap i ri "Shkruaj kodin". E njëjta rrugë për "Harrova fjalëkalimin" (`verifyOtp` me `type: 'recovery'`, pastaj `updateUser`).
3. **PP04:** tabela `organizatat` (kompania = 1 llogari, e mban personi i HR-it) dhe gjendja "në pritje të verifikimit". `kandidatet_anonim()`, `numrat_e_pozitave()` dhe çdo funksion i bisedës kontrollojnë `organizata_e_verifikuar()`. Ekipi verifikon me një funksion që e thërret vetëm `service_role` (s'ka panel admini).
4. **PP05:** Edge Function `fshi-llogarine` (çelësi sekret, `auth.admin.deleteUser`) + rreshti te Cilësimet. Çdo tabelë e re e bisedës ka `on delete cascade` drejt `auth.users`.
5. Llogaritë demo mbeten pas flamurit dhe **kurrë** në APK (`scripts/demo-env.ps1 -Off` para çdo build-i).

Pa hapat 1, 3 dhe 4 biseda s'niset. Hapat 2 dhe 5 duhen para përdoruesve të vërtetë, por s'e bllokojnë kodin e bisedës.

---

## 2 · Inventari i boshllëqeve

Skedarët janë nën `src/app/` përveç kur thuhet ndryshe; `fn` = Edge Function nën `supabase/functions/`.

### 1 · Hyrja dhe CV-ja

| # | Ekrani | Gj. | Çka ka | Çka mungon |
|---|---|---|---|---|
| 01 | Mirësevjen | ✅ | `hyrja.tsx`, `components/SotMysafir.tsx`, mysafiri | — |
| 02 | Roli dhe gjuha | 🟡 | `components/Fillimi.tsx`, `lib/hyrja.ts` | vetëm 2 role (SWE, Asistent/PR); 8 familjet (85); teksti i vjetër për rolin (QA B7) |
| 03 | CV-ja | ✅ | `cv/index.tsx`, `lib/cv.ts`, tabela `cvs`, Storage | — |
| 04 | Ndërto CV-në me AI | 🟡 | `cv/ndertoje.tsx`, fn `cv-create` | "Fol në vend të shkrimit" |
| 05 | AI po e lexon CV-në | ✅ | `cv/analiza.tsx` | — |
| 06 | Analiza + Roast | ✅ | `cv/analiza.tsx`, fn `cv-review` | — |
| 07 | Ruaje progresin | 🟡 | `hyrja.tsx` (email + fjalëkalim), mysafiri | Google, Apple, magic link, llogaria anonime, konfirmimi i email-it (seksioni 1) |

### 2 · Punët dhe përputhja

| # | Ekrani | Gj. | Çka ka | Çka mungon |
|---|---|---|---|---|
| 08 | Kreu | ✅ | e zëvendësuar nga 41 Sot: `(tabs)/(sot)/index.tsx` | — |
| 09 | Punët | ✅ | `(tabs)/pune/index.tsx`, `lib/punet.ts`, fn `portalet`, pg_cron | kërkimi + filtri i rolit (Edoniku); punët e skaduara (QA B5) |
| 09b | Long-press mbi kartë | ❌ | — | `Link.Menu` (Edoniku, #4) |
| 10 | Sill linkun tënd | ✅ | `pune/sill-linkun.tsx`, `pune/teksti.tsx`, fn `lexo-linkun` | screenshot (OCR) |
| 11 | Detajet e punës | ✅ | `pune/[id].tsx` | butoni "Pyet anonimisht" (biseda) |
| 12 | A jam gati? | ✅ | `gati/[id].tsx`, fn `gati` | — |

### 3 · Intervista, rezultatet, mësimi

| # | Ekrani | Gj. | Çka ka | Çka mungon |
|---|---|---|---|---|
| 13 | Para intervistës | ✅ | `intervista/index.tsx`, `lib/intervista/LejaModal.tsx` | — |
| 14 | Intervista live | 🟡 | `intervista/[id].tsx`, `lib/intervista/*` (avatari, zëri, kamera), fn `intervista-*` | pyetje me kod për SWE, detyrë me shkrim për zyrën |
| 15 | Rezultatet | ✅ | `intervista/rezultatet.tsx`, `lib/intervista/kamera.ts` (gjuha e trupit, integriteti) | — |
| 16 | Mëso | ❌ | — | gjithçka (Edoniku, WP16) |
| 17 | Gatishmëria u rrit | 🟡 | `gatishmeria.burimi = 'intervista'` | ekrani i mbylljes së ciklit (62% → 70%) |

### 4 · Profili, njoftimet, pas MVP-së

| # | Ekrani | Gj. | Çka ka | Çka mungon |
|---|---|---|---|---|
| 18 | Profili | 🟡 | `(tabs)/profili/index.tsx`, `components/ProfiliIm.tsx` | renditja, distinktivet, ftesat, aplikimet, bisedat |
| 19 | Njoftimet | 🟡 | `lib/kujtesat.ts` (lokale), `lib/push.ts` (i fikur) | kutia e njoftimeve; push nga serveri; QA B1 (kanali në Android) |
| 20 | Sfida dhe renditja | ❌ | — | gjithçka |
| 21 | Lidhja | ❌ | — | gjithçka |
| 22 | Jashtë vendit | ❌ | — | gjithçka |

### 5 · Ngarkimi, gjendjet, ikonat

| # | Ekrani | Gj. | Çka ka | Çka mungon |
|---|---|---|---|---|
| 23 | Splash | ✅ | `components/Ngarkimi.tsx`, `assets/images` | ~900 ms në vend të 600 (QA) |
| 24 | Skeleton | ✅ | `components/Skeleti.tsx` | spinner-a të mëdhenj te 4 ekrane CV-je (QA) |
| 25 | AI llogarit përputhjen | ✅ | `gati/[id].tsx` | — |
| 26 | Po i përgatis rezultatet | ✅ | `intervista/rezultatet.tsx` | — |
| 27 | Pa internet | ✅ | `lib/rrjeti.ts`, `components/ShiritiPaInternet.tsx`, `lib/snapshot.ts` | teksti pa cache (QA B6) |
| 28 | Ikona | ✅ | `assets/images/icon.png` + adaptive | — |

### 6 · Progresi, CV-ja, lejet, cilësimet

| # | Ekrani | Gj. | Çka ka | Çka mungon |
|---|---|---|---|---|
| 29 | Pyetja e ditës | ❌ | — | gjithçka |
| 30 | Progresi (grafik) | 🟡 | historia për një punë te `gati/[id].tsx` | grafiku në kohë |
| 31 | Historiku i intervistave | ✅ | `intervista/historiku.tsx` | "3 pyetje" vs 5 (QA B8) |
| 32 | Transkripti | 🟡 | brenda `intervista/[id].tsx` | ekrani i veçantë pas intervistës |
| 33 | CV-ja e re | 🟡 | `cv/dokumenti.tsx`, `cv/rindertoje.tsx` | versionet; formatet e kyçura (`CV_PAS_DEMO_DAY_HAPUR`) |
| 34 | Zgjidh intervistën | ✅ | `intervista/index.tsx` | — |
| 35 | Detyra me shkrim | ❌ | — | gjithçka |
| 36 | Të ruajturat | 🟡 | `lib/ruajtura.ts`, lista te Profili | ekrani + afatet (Edoniku, #5) |
| 37 | Ndaje | 🟡 | `cv/ndaje.tsx` | i kyçur me flamur |
| 38 | Leja para sistemit | ✅ | `LejaModal.tsx`, `pune/qyteti.tsx` | — |
| 39 | Leja u refuzua | ✅ | `pune/qyteti.tsx` (`Linking.openSettings`) | — |
| 40 | Cilësimet | 🟡 | `cilesimet.tsx` | pamja, fshi llogarinë, bisedat, dokumentet ligjore |

### 7 · Palestra e karrierës

| # | Ekrani | Gj. | Çka ka | Çka mungon |
|---|---|---|---|---|
| 41 | Sot | 🟡 | `(tabs)/(sot)/index.tsx`, `components/StreakKarta.tsx` | plani 10-minutësh nga boshllëku |
| 42 | Mësimi i shkurtër + kuiz | 🟡 | `praktika/kartat.tsx`, `praktika/keshillat/*` | kuizi, përsëritja me hapësirë |
| 43 | Anglisht për punë | ❌ | — | gjithçka |
| 44 | Stërvitja | 🟡 | `(tabs)/stervitja/index.tsx`, `praktika/*` | kompetencat, 4 mënyrat |
| 45–48 | Simulimet + certifikata | ❌ | — | gjithçka |
| 49 | Testi i gjuhës | ❌ | — | gjithçka |
| 50 | Raporti PDF + QR | 🟡 | `permbledhja.tsx` (vetëm lokale) | PDF, QR, ndarja me punëdhënësin |
| 51 | Dosja ime | ❌ | — | gjithçka |
| 52 | Pakoja e aplikimit | ❌ | — | gjithçka |
| 53 | Aplikimet e mia | ❌ | — | gjithçka |
| 54 | Filtrat + Afër meje | 🟡 | `pune/qyteti.tsx`, `lib/afer-meje.ts` | harta; filtrat e plotë (Edoniku) |
| 55 | Çka kërkojnë punëdhënësit | ❌ | të dhënat te `punet.kerkesat` | UI |
| 56 | Distinktivet | ❌ | — | gjithçka |

### 8 · Punëdhënësi

| # | Ekrani | Gj. | Çka ka | Çka mungon |
|---|---|---|---|---|
| 57 | Zgjidh llogarinë | ✅ | `hyrja.tsx` (hapi 1) | qendra s'zgjidhet dot |
| 58 | Regjistro kompaninë | 🟡 | `hyrja.tsx` (emri i organizatës) | verifikimi |
| 59 | Kreu i punëdhënësit | ✅ | `organizata/(kreu)`, `components/KreuIPunedhenesit.tsx` | — |
| 60 | Sill shpalljen nga linku | 🟡 | `pune/shto.tsx` (formular) | leximi nga linku për punëdhënësin |
| 61 | Lista e ngushtë | ✅ | `organizata/pozitat/[id].tsx`, `components/Kandidatet.tsx`, `kandidatet_anonim()` | filtrat simulim / gjuhë (s'ka ende dëshmi të tilla) |
| 62 | Renditja për rolin | 🟡 | `organizata/kandidatet/index.tsx` | kërkimi sipas rolit pa shpallje |
| 63 | Kandidati #A7 | 🟡 | `kandidati/[kodi].tsx` | ftesa me 3 orare + paga, biseda |
| 64 | Para-testi | ❌ | — | gjithçka |
| 65 | Pipeline | ❌ | — | gjithçka |
| 66 | Kompania | 🟡 | `organizata/kompania/index.tsx` | plani, ekipi |
| 67 | Simulimi i sponsorizuar | ❌ | — | vizion |
| 68 | Renditja ime | 🟡 | `components/DukshmeriaRreshti.tsx` (pëlqimi) | renditja, 3 veprimet |
| 69 | Ftesat | ❌ | — | gjithçka |
| 70 | U punësova | ❌ | — | gjithçka |

### 9 · Njohja

| # | Ekrani | Gj. | Çka ka | Çka mungon |
|---|---|---|---|---|
| 71 | Qëllimi | 🟡 | `Fillimi.tsx` (2 role); kategoritë në server (WP7) | 8 familjet, ku, kur |
| 72 | Njohja | 🟡 | `cv/*` | 5 pyetje me zë, lidhja e profileve |
| 73 | Gatishmëria e parë | ❌ | — | gjithçka |
| 74 | Plani i parë | ❌ | lejet në kontekst ekzistojnë | plani |
| 75 | Formatet e CV-së | 🟡 | kodi ekziston, i kyçur | hapja |
| 76 | Dëshmi të jashtme | ❌ | — | gjithçka |
| 77 | Studenti i verifikuar | ❌ | — | gjithçka |

### 10 · Tregu i hapur

| # | Ekrani | Gj. | Çka ka | Çka mungon |
|---|---|---|---|---|
| 78 | Certifikata publike | ❌ | — | gjithçka |
| 79 | Paga për rolin | ❌ | — | gjithçka |
| 80 | Vlerëso intervistën | ❌ | — | gjithçka |
| 81 | Faqja e kompanisë | ❌ | — | gjithçka |
| 82 | Fast-track | ❌ | — | gjithçka |
| 83 | Bëhu Pro | ❌ | — | Google Play s'jep llogari tregtari nga Kosova |
| 84 | Privatësia dhe besimi | 🟡 | `cilesimet.tsx` ("çka ruajmë") | dokumentet ligjore (Edoniku, #8) + pjesa e bisedës |

### 11 · Për çdo punë

| # | Ekrani | Gj. | Çka ka | Çka mungon |
|---|---|---|---|---|
| 85 | Familjet e roleve | 🟡 | kategoritë në `gati` dhe `intervista-*` (WP7) | familjet në onboarding dhe filtër |
| 86 | A jam gati? · Kamarier/e | 🟡 | `gati` punon për çdo punë (WP7) | kriteret praktike në UI |
| 87–88 | Simulim · Kamarier/e | ❌ | — | gjithçka |
| 89 | Punëdhënësi i vogël | ❌ | — | gjithçka |

### 12 · Vizioni (seksioni 12 i bordit)

| # | Ekrani | Gj. | Çka mungon |
|---|---|---|---|
| 90 | Universiteti | → | shih 96–102 |
| 91 | Pas punësimit | ❌ | gjithçka |
| 92 | Përmbledhja javore | ❌ | gjithçka |
| 93 | Testet e rolit | ❌ | gjithçka |
| 94 | Jashtë vendit · hapat | ❌ | gjithçka |
| 95 | Simulim call center | ❌ | gjithçka |

### 13 · Qendra e karrierës

| # | Ekrani | Gj. | Çka ka | Çka mungon |
|---|---|---|---|---|
| 96 | Regjistro qendrën | ❌ | vetëm SQL | kërkesa + verifikimi me domen |
| 97 | Qendra · Kreu | 🟡 | `organizata/(kreu)`, `numrat_e_qendres()` (totale) | boshllëqet, veprimi kryesor |
| 98 | Studentët (të grumbulluar) | ❌ | — | gjithçka, me k ≥ 5 |
| 99 | Praktikat dhe thirrjet | 🟡 | qendra poston punë si punëdhënës | vetëm te studentët e vet |
| 100 | Raporti i semestrit | ❌ | — | gjithçka |
| 101 | Punëdhënësit partnerë | ❌ | — | gjithçka |
| 102 | Universiteti im | ❌ | — | gjithçka |

### 14 · Aftësitë e buta

| # | Ekrani | Gj. | Çka ka | Çka mungon |
|---|---|---|---|---|
| 103 | Aftësitë e buta | ❌ | — | gjithçka |
| 104 | Role-play me shefin | ❌ | avatari ekziston | skenari |
| 105 | Prezantimi me kamerë | 🟡 | gjuha e trupit në intervistë | ushtrimi 2-minutësh |
| 106–109 | Email, turni, SJT, dëshmia | ❌ | — | gjithçka |

### Numrat

| | Ekrane |
|---|---|
| ✅ Gati | 24 |
| 🟡 Pjesërisht | 33 |
| ❌ Mungon | 52 (duke numëruar 45–48, 87–88 dhe 106–109 si ekrane të veçanta) |
| Biseda anonime (e re, jashtë bordit) | 9 ekrane, seksioni 3.9 |

---

## 3 · Biseda anonime: specifikimi i plotë

### 3.1 Qëllimi dhe rregulli i artë

Kërkuesi dhe punëdhënësi bisedojnë brenda app-it. **Punëdhënësi s'e di kush është kërkuesi** derisa kërkuesi ta ndajë vetë identitetin (zakonisht kur pranon një takim). Punëdhënësi gjykon nga aftësitë dhe gatishmëria, jo nga emri, gjinia, mosha, fotoja apo qyteti i lindjes. Kjo vazhdon atë që `kandidatet_anonim()` e bën sot për listën.

**Rregulli i artë:** asnjë rrugë drejt `user_id`-së, emrit, email-it, telefonit, fotos, skedarit apo tekstit të CV-së së kërkuesit për punëdhënësin, as në tabela, as në Realtime, as në push, as në log-e, para pëlqimit të qartë të kërkuesit. E zbaton baza (RLS, grant-e, funksione `security definer`), jo app-i.

### 3.2 Rolet

| Roli | Çka bën në bisedë |
|---|---|
| Kërkuesi (`kerkues`) | nis bisedë për një punë të një kompanie të verifikuar; pranon ose refuzon kërkesën e një kompanie; e ndan identitetin kur do; raporton, bllokon, fshin |
| Punëdhënësi (`punedhenes`, i verifikuar; një llogari për kompani, zakonisht personi i HR-it) | i shkruan një kandidati anonim nga lista e vet (një mesazh i parë, si kërkesë); bisedon pasi kërkuesi pranon; raporton, bllokon, mbyll |
| Qendra (`qender`) | s'ka bisedë në versionin e parë |
| Mysafiri | s'ka bisedë; butoni hap fletën "Krijo llogari" (`kycja.tsx`) |
| Ekipi (`service_role`) | verifikon kompanitë, shqyrton raportimet, pezullon llogari; s'i lexon bisedat përveç atyre të raportuara |

### 3.3 Modeli i të dhënave

Emrat shqip, si te tabelat ekzistuese. Asnjë tabelë që punëdhënësi e lexon s'ka kolonë me id-në e kërkuesit.

```
bisedat                       lexohet nga të dy anët (RLS)
  id                uuid pk default gen_random_uuid()
  puna_id           text  → punet(id) on delete set null
  punedhenesi_id    uuid  → auth.users on delete cascade    (punëdhënësi s'është anonim)
  pseudonimi        text  "Kandidati #K27": i njëjti si te lista për këtë punë, unik për punë
  nisi              text  check in ('kandidati','punedhenesi')
  gjendja           text  check in ('kerkese','aktive','mbyllur','bllokuar','fshire')
  zbuluar_me        timestamptz null  (kur kërkuesi e ndau identitetin)
  punedhenesi_lexoi timestamptz null
  mesazhi_fundit_me timestamptz
  krijuar_me, mbyllur_me

bisedat_kandidati             VETËM kërkuesi (identiteti jeton vetëm këtu)
  biseda_id         uuid pk → bisedat on delete cascade
  kerkuesi_id       uuid    → auth.users on delete cascade
  puna_id           text    (kopje, për unique)
  lexoi             timestamptz null
  unique (kerkuesi_id, puna_id)

mesazhet                      lexohet nga të dy anët e bisedës
  id                uuid pk
  biseda_id         uuid → bisedat on delete cascade
  ana               text check in ('kandidati','punedhenesi','sistemi')   (kurrë id e dërguesit)
  lloji             text check in ('tekst','ftese','sistem')
  teksti            text check (char_length(teksti) between 1 and 2000)
  te_dhenat         jsonb null  (për 'ftese': oraret, paga; ≤ 1 kB)
  klienti_id        uuid unique  (idempotenca: s'dërgohet dy herë pas rrjetit të dobët)
  krijuar_me        timestamptz default now()   (ora e serverit, rendi)

biseda_identiteti             krijohet VETËM nga zbulo_identitetin()
  biseda_id         uuid pk → bisedat on delete cascade
  emri, email, telefoni   text null (vetëm çka zgjodhi kërkuesi)
  cv_id             uuid null → cvs(id) on delete set null
  raporti           boolean
  ndare_me          timestamptz

raportimet                    asnjë grant për app-in; shkruhet me raporto()
  id, biseda_id (on delete set null), mesazhi_id null, raportoi ('kandidati'|'punedhenesi'),
  arsyeja check in ('ngacmim','spam','kontakt_para_zbulimit','mashtrim','diskriminim','tjeter'),
  shenimi ≤ 500, kopja jsonb (mesazhet e raportuara, ruhen 90 ditë), gjendja ('hapur','shqyrtuar'), krijuar_me

bllokimet                     asnjë grant për app-in
  kerkuesi_id, punedhenesi_id, bllokoi ('kandidati'|'punedhenesi'), krijuar_me, pk (kerkuesi_id, punedhenesi_id)

push_tokenat                  RLS: vetëm rreshtat e mi
  user_id → auth.users on delete cascade, token unique, platforma, perditesuar_me
```

Indekse: `mesazhet (biseda_id, krijuar_me)`, `bisedat (punedhenesi_id, mesazhi_fundit_me desc)`, `bisedat_kandidati (kerkuesi_id)`.

**Pseudonimi:** i njëjti algoritëm si te `kandidatet_anonim()` (md5 e punëdhënësit + punës + kandidatit), që punëdhënësi ta njohë "#K27" nga lista. Sot etiketa ka vetëm 20 × 90 = 1 800 vlera, prandaj dy kandidatë të së njëjtës punë mund ta marrin të njëjtën. PP06 e rregullon: kur ka përplasje brenda punës, shtohet një shkronjë ("#K27b"), si në listë ashtu edhe në bisedë. I njëjti person ka pseudonim tjetër te çdo punë; dy biseda me të njëjtin punëdhënës për dy punë s'bashkohen kurrë.

### 3.4 RLS dhe funksionet

**Leximi** (`authenticated`):

- `bisedat`: `using (punedhenesi_id = auth.uid() or public.jam_kandidati_i_bisedes(id))`.
- `bisedat_kandidati`: `using (kerkuesi_id = auth.uid())`. Punëdhënësi s'ka grant fare.
- `mesazhet`: `using (public.jam_ne_bisede(biseda_id))`.
- `biseda_identiteti`: `using (public.jam_ne_bisede(biseda_id))`; ekziston vetëm pas zbulimit.
- `raportimet`, `bllokimet`: `revoke all … from anon, authenticated`.

`jam_ne_bisede()` dhe `jam_kandidati_i_bisedes()` janë `security definer`, `stable`, `set search_path = ''` (si `lloji_im()`), që policy-t të mos thërrasin njëra-tjetrën në rreth.

**Shkrimi:** asnjë `insert` / `update` / `delete` i drejtpërdrejtë. Çdo shkrim kalon nga funksionet më poshtë (`security definer`, `revoke … from public, anon`, `grant … to authenticated`), dhe secili kontrollon `lloji_im()`, verifikimin e organizatës, bllokimet, gjendjen e bisedës dhe kufijtë:

| Funksioni | Kush | Çka bën |
|---|---|---|
| `nis_biseden_si_kandidat(puna_id, teksti, klienti_id)` | kërkuesi | vetëm për punë me `pronari_id` të një punëdhënësi të verifikuar dhe jo private; gjendja `aktive` (vetë e nisi = pëlqim) |
| `nis_biseden_si_punedhenes(puna_id, kodi, teksti, klienti_id)` | punëdhënësi | e gjen kandidatin nga `kodi` duke e rillogaritur md5-në mbi kandidatët e dukshëm të punës së vet; gjendja `kerkese`; vetëm 1 mesazh derisa kërkuesi të pranojë |
| `pergjigju_kerkeses(biseda_id, pranon)` | kërkuesi | `aktive` ose `mbyllur`; refuzimi s'i tregohet punëdhënësit si "refuzim", por si "Kandidati s'është i lirë tani" |
| `dergo_mesazhin(biseda_id, teksti, klienti_id)` | të dy | vendos `ana` vetë; kontrollon kufijtë; para zbulimit refuzon kontaktet (3.7); kthen rreshtin |
| `bisedat_e_mia()` | të dy | lista me titullin e punës, kompaninë dhe ✓ (për kërkuesin), pseudonimin dhe % (për punëdhënësin), mesazhin e fundit, a ka të palexuara |
| `biseda_permbledhja(biseda_id)` | punëdhënësi | profili anonim i kandidatit për këtë punë (3.5), i llogaritur live |
| `zbulo_identitetin(biseda_id, emri, email, telefoni, cv_id, raporti)` | kërkuesi | krijon `biseda_identiteti`, vendos `zbuluar_me`, shton mesazhin e sistemit |
| `shenoje_lexuar(biseda_id)` | të dy | përditëson `lexoi` / `punedhenesi_lexoi` |
| `raporto(biseda_id, mesazhi_id, arsyeja, shenimi)` | të dy | ruan kopjen e mesazheve të raportuara |
| `blloko(biseda_id)` | të dy | `gjendja = 'bllokuar'` + rresht te `bllokimet` |
| `fshi_biseden(biseda_id)` | kërkuesi | fshin mesazhet dhe identitetin menjëherë; biseda mbetet `fshire` pa përmbajtje 30 ditë që punëdhënësi të shohë "Kandidati e fshiu bisedën" |
| `mbyll_biseden(biseda_id)` | punëdhënësi | `mbyllur`, mesazh sistemi |

Edge Function `cv-e-zbuluar`: kthen një URL të nënshkruar për 10 minuta për CV-në që u nda, vetëm nëse `biseda_identiteti.cv_id` ekziston dhe thirrësi është punëdhënësi i asaj bisede. Bucket-i i CV-ve mbetet privat; punëdhënësi s'merr asnjë policy në Storage.

`kandidatet_anonim()` ndryshon në një pikë: kandidatët që e kanë bllokuar këtë punëdhënës s'i shfaqen më.

**Testet** (pjesë e PP06, si te `20261125110000_kandidatet_anonim.sql`): një transaksion në SQL Editor që kthehet mbrapsht, plus `scripts/test-bisedat.mjs` vetëm me çelësin publishable. Rastet minimale: punëdhënësi s'lexon `bisedat_kandidati`; asnjë rresht që lexon punëdhënësi s'përmban uuid-në e kërkuesit (kontroll me regex mbi `row_to_json`); punëdhënësi tjetër s'sheh asgjë; punëdhënësi i paverifikuar s'nis bisedë; insert i drejtpërdrejtë te `mesazhet` refuzohet; kufijtë dhe kontaktet; zbulimi para pëlqimit s'ekziston; pas `fshi_biseden` s'mbetet asnjë mesazh; fshirja e llogarisë fshin gjithçka në kaskadë.

### 3.5 Zbulimi: çka sheh punëdhënësi para dhe pas

| | Para zbulimit | Pas zbulimit |
|---|---|---|
| Emri | "Kandidati #K27" | emri, nëse u zgjodh |
| Puna | titulli i punës së vet | e njëjta |
| Gatishmëria | % e kontrollit të fundit për këtë punë | e njëjta |
| Aftësitë | etiketat e shkurtra "ka / mungon" (`etiketat_e_aftesive()`, kurrë citate nga CV-ja) | e njëjta |
| Intervista praktike | nota dhe numri për këtë punë | e njëjta |
| Koha | vetëm kova ("këtë javë / këtë muaj") | e njëjta |
| Dëshmitë e ardhshme | simulimi ✓, testi i gjuhës ✓ (kur të ekzistojnë) | të njëjtat |
| Qyteti | vetëm nëse kërkuesi e lejon te Cilësimet ("Mitrovicë", jo adresa) | i njëjti |
| Email, telefoni | kurrë | vetëm çka zgjodhi |
| CV-ja (skedari) | kurrë | vetëm nëse u zgjodh, me URL 10-minutëshe |
| Raporti i gatishmërisë | kurrë | nëse u zgjodh |
| Fotoja, gjinia, mosha, universiteti, `arsyeja` e AI-së, përgjigjet e intervistës | kurrë | kurrë (s'janë pjesë e zbulimit) |

**Rrjedha e zbulimit** (kërkuesi):

1. Prek "Ndaj identitetin" te menyja e bisedës, ose kur pranon një ftesë për takim (PP11: fleta hapet vetë, me emrin dhe CV-në të zgjedhura paraprakisht, por butoni mbetet i tij).
2. Fleta tregon çelësat: Emri · Email-i · Telefoni (fushë) · CV-ja (zgjidh njërën) · Raporti i gatishmërisë. Poshtë: pamja paraprake e asaj që do të shohë kompania.
3. Paralajmërim i qartë: "Kompania do t'i shohë këto. S'kthehet mbrapsht: mund ta fshish bisedën, por çka panë, e panë."
4. "Ndaje me Dardania Soft" → `zbulo_identitetin()` → dridhje suksesi, toast "Identiteti u nda", mesazh sistemi në bisedë për të dy.
5. Të dhënat ruhen si **kopje** te `biseda_identiteti`: po ta ndryshojë emrin më vonë, kompania sheh atë që u nda.

Zbulimi është për **një bisedë**: kompania tjetër s'mëson asgjë.

### 3.6 Realtime

- **Rruga e rekomanduar:** Realtime Broadcast me kanale private `biseda:<id>`. Një trigger te `mesazhet` (after insert) dërgon vetëm fushat publike të mesazhit (`id, biseda_id, ana, lloji, teksti, te_dhenat, krijuar_me`). Autorizimi: RLS mbi `realtime.messages` me `jam_ne_bisede()` mbi id-në e marrë nga emri i kanalit. Kështu payload-i e zgjedhim ne dhe s'del kurrë një kolonë që s'e duam.
- **Rruga rezervë:** `postgres_changes` (si te `src/lib/punet.ts`) mbi `mesazhet` me filtrin `biseda_id=eq.<id>`. Për INSERT Realtime kontrollon RLS-në e secilit abonent; ngjarjet DELETE s'filtrohen nga RLS, prandaj s'abonohemi te DELETE.
- Një kanal i dytë `perdoruesi:<uid>` (Broadcast privat) për listën: "bisedë e re / mesazh i ri në bisedën X", që badge-i i tab-it të ndryshojë pa e rilexuar listën.
- Kur app-i rikthehet në plan të parë ose rrjeti kthehet: një rilexim i mesazheve pas `krijuar_me` të fundit (Realtime s'garanton dërgimin kur je jashtë linje).
- **Para ndërtimit:** lexo dokumentet aktuale të Supabase për Broadcast Authorization dhe `realtime.broadcast_changes` (AGENTS.md: dokumentet para kodit). Nëse s'janë si më lart, përdor rrugën rezervë.

### 3.7 Moderimi dhe mbrojtja nga abuzimi

**Raporto dhe blloko:** te menyja e bisedës dhe me shtypje të gjatë mbi një mesazh. Raportimi ruan kopjen e mesazheve; bllokimi e mbyll bisedën menjëherë dhe e heq kandidatin nga lista e atij punëdhënësi (dhe anasjelltas). Ekipi shqyrton raportimet me `supabase/sql/raportimet.sql` (lexim) dhe pezullon me një funksion vetëm për `service_role`. Afati i synuar: brenda 48 orësh gjatë testimit.

**Kufijtë** (në `dergo_mesazhin` dhe `nis_biseden_*`, me numërime mbi indekset):

| Kufiri | Vlera |
|---|---|
| Mesazhe për bisedë | 30 në 10 minuta |
| Mesazhe për përdorues | 300 në ditë |
| Biseda të reja nga punëdhënësi | 20 në ditë; 1 mesazh derisa kërkuesi të pranojë |
| Biseda të reja nga kërkuesi | 10 në ditë |
| Gjatësia | 2 000 shenja; vetëm tekst (pa foto, pa skedarë në versionin e parë) |
| Punëdhënës i ri | mund të nisë biseda vetëm pas verifikimit |

**Kontaktet para zbulimit: të bllokuara në të dy drejtimet** (vendimi i Gentit, 28.11). Para se kërkuesi ta ndajë identitetin, serveri (`dergo_mesazhin`, `nis_biseden_*`) refuzon çdo mesazh me numër telefoni, email, link apo llogari sociale, nga cilado anë. Pas zbulimit, kontaktet lejohen për të dy.

- **Çka kapet:** funksioni `ka_kontakt(teksti)` në SQL dhe i njëjti në `src/lib/bisedat-kontakti.ts` (me teste në `tests/`, të njëjtat raste për të dy): email-e; numra telefoni (+383, 00383, 04x, 8+ shifra); URL dhe domene (`.com`, `.net`, `.al`, `.de`…); "@emri"; emrat e rrjeteve (WhatsApp, Viber, Instagram, Telegram, LinkedIn, Facebook, TikTok, Snapchat).
- **Anashkalimet bazë:** shifra me hapësira, pika, viza ose kllapa mes tyre ("0 4 4 1 2 3"); "at" / "dot", "et" / "pikë", "(at)", "[dot]", "punt"/"Punkt"; numrat me fjalë në shqip, anglisht dhe gjermanisht ("zero katër katër", "zero four four", "null vier vier"), kur 6+ fjalë-numra vijnë njëra pas tjetrës. Teksti normalizohet (shkronja të vogla, pa theks, hapësirat e shumta bëhen një) para kontrollit.
- **Mesazhi te dërguesi** (shqip, poshtë kompozitorit, teksti mbetet në fushë që ta ndryshojë): te kërkuesi "Numrat, email-et dhe linqet s'dërgohen para se ta ndash identitetin. Nëse do t'ia japësh kompanisë, prek Ndaj identitetin." me butonin "Ndaj identitetin"; te punëdhënësi "Kontaktet s'dërgohen derisa kandidati ta ndajë identitetin. Bisedoni këtu; ai vendos kur zbulohet."
- **Kontrolli në app** është vetëm për ta treguar mesazhin pa pritur serverin; vendimi është gjithmonë i serverit.
- **Çka kalon gjithsesi** (asnjë filtër s'është i plotë): raporto → arsyeja `kontakt_para_zbulimit`, me kopjen e mesazhit; ekipi e shton rastin te testet e `ka_kontakt`. E themi hapur te dokumenti i privatësisë.
- Mesazhet e bllokuara s'ruhen; numërohen vetëm te kufijtë (shumë përpjekje → 10 minuta pa dërgim) dhe te `ngjarjet` si `kontakt_bllokuar`, pa tekst.

### 3.8 Njoftimet push

- Kërkojnë APK / development build: Expo Go në Android s'merr push nga serveri (SDK 53+, `src/lib/push.ts`). Në Expo Go mbeten Realtime në plan të parë dhe badge-i.
- `regjistroPerPush()` ekziston në kod; duhet tabela `push_tokenat`, `extra.eas.projectId`, kredencialet FCM për Android në EAS dhe flamuri `PUSH_NGA_SERVERI = true`.
- Edge Function `njofto-biseden`: e thërret një Database Webhook (ose `pg_net` nga trigger-i) pas insert-it te `mesazhet`; gjen marrësin me çelësin sekret dhe dërgon te Expo Push API.
- **Teksti s'përmban kurrë mesazhin:** "Mesazh i ri nga Dardania Soft" (te kërkuesi), "Mesazh i ri nga Kandidati #K27" (te punëdhënësi), "Dardania Soft ✓ dëshiron të bisedojë me ty për Junior Developer" (kërkesa). Ekrani i kyçur s'tregon asgjë private.
- Maks. 1 push për bisedë në 5 minuta; prekja hap `/bisedat/<id>` (zgjerim i `useHapjaNgaNjoftimi` te `_layout.tsx`).
- Token-at fshihen kur del nga llogaria dhe kur Expo kthen `DeviceNotRegistered`.

### 3.9 Ekranet (drejtimi D · Gjurmimi)

Rregulli i bordit: chrome i sistemit, marka në përmbajtje; portokallia vetëm për progresin (pra vetëm % e gatishmërisë në kokë, kurrë për flluskat apo pikat e palexuara).

**Kërkuesi**

| Ekrani | Rruga | Si duket |
|---|---|---|
| C1 · Bisedat | `/ftesat` (ndërtuar si "ftesat"): flluska lart djathtas te Kreu dhe Punët me shenjën e të rejave, rreshti "Ftesat dhe bisedat" te Profili dhe shenja te tab-i Profili (vendimi i Gentit, 28.11) | titull i madh; dy grupe: "Kërkesat" dhe "Bisedat"; rresht i listës iOS: inicialet e kompanisë në rreth neutral, emri + ✓, puna, ora, pikë e zezë/e bardhë për të palexuarat; gjendje bosh: "Kur një kompani të shkruan, e sheh këtu. Ti mbetesh anonim." |
| C2 · Biseda | `/bisedat/[id]` | koka e sistemit: kompania + puna si nëntitull; menyja ⋯ (Çka shohin · Ndaj identitetin · Raporto · Blloko · Fshi); shiriti "Je anonim · Dardania Soft të sheh si Kandidati #K27" (`karta2`, ikona e drynit) që zhduket pas zbulimit; flluskat: të miat me ngjyrën e tekstit si sfond, të tjerat `karta2`; mesazhet e sistemit në mes, të vogla; kompozitori me buton 44 pt dhe mesazhi i kontakteve të bllokuara poshtë tij (3.7); tastiera e trajtuar në Android (QA e gjeti si problem) |
| C3 · Kërkesa | brenda C2 kur `gjendja = 'kerkese'` | karta: kompania ✓, puna, mesazhi i parë, koha e përgjigjes së kompanisë; "Prano bisedën" (kryesor) · "Jo tani" |
| C4 · Çka shohin | fletë `fitToContents` | e njëjta kartë që sheh punëdhënësi (3.5), me "Kjo s'u tregohet: emri, email-i, CV-ja…" |
| C5 · Ndaj identitetin | fletë, detents `[0.6, 1]` | çelësat e sistemit (jeshilë), pamja paraprake, paralajmërimi, butoni poshtë |
| C6 · Raporto / blloko | fletë `fitToContents` | arsyet si listë zgjedhjeje, shënim opsional, çelësi "Blloko edhe kompaninë"; dridhje gabimi s'ka: kjo s'është gabim |
| Te detajet e punës | `pune/[id].tsx` → `/bisedat/e-re?puna=` | butoni "Pyet anonimisht" vetëm te punët e kompanive të verifikuara në Karrierë (jo te KosovaJob); fleta tregon C4 + mesazhin e parë |
| Te Cilësimet | `cilesimet.tsx` | seksioni "Bisedat": "Kompanitë mund të më shkruajnë" (i lidhur me `dukshmeria`), "Trego qytetin", "Sa kohë ruhen bisedat" |

**Punëdhënësi**

| Ekrani | Rruga | Si duket |
|---|---|---|
| E1 · Bisedat | tab i ri `organizata/bisedat` (Kreu · Pozitat · Kandidatët · Bisedat · Kompania), badge me numrin e vërtetë | rreshta: pseudonimi ose emri pas zbulimit, puna, % (portokalli, e vetmja ngjyrë), ora |
| E2 · Biseda | `organizata/bisedat/[id]` (i njëjti komponent si C2) | koka: "Kandidati #K27" + "84% · Junior Developer"; prekja e kokës hap profilin anonim (3.5); pas zbulimit: emri dhe "Shiko CV-në" |
| E3 · Shkruaj kandidatit | nga `kandidati/[kodi].tsx` (zëvendëson tekstin "Ftesa s'është ndërtuar ende") | fletë me mesazhin e parë, 3 shabllone, dhe rregulli: "Kandidati mbetet anonim derisa të vendosë vetë. Mos kërko kontakt këtu." |

Komponentët e përbashkët (`src/components/biseda/`): `Flluska`, `Kompozitori`, `ShiritiAnonim`, `RreshtiIBisedes`, `MesazhiISistemit`. Të dhënat vetëm përmes `src/lib/bisedat.ts`.

### 3.10 Fshirja dhe ruajtja

| Ngjarja | Çka ndodh |
|---|---|
| Kërkuesi fshin bisedën | mesazhet dhe identiteti fshihen menjëherë; rreshti `fshire` mbetet 30 ditë pa përmbajtje, pastaj fshihet |
| Biseda pa mesazhe 60 ditë | mbyllet (mesazh sistemi), fshihet 30 ditë më vonë (pg_cron ditor, si `portalet_orari`) |
| Kërkesa pa përgjigje 14 ditë | skadon dhe fshihet |
| Fshirja e llogarisë (cilado anë) | kaskadë: çdo bisedë e tij, mesazhet, identiteti, token-at |
| Pozita fshihet | biseda mbetet vetëm për lexim, "Pozita u mbyll"; fshihet sipas rregullit 60 + 30 |
| Raportimi | kopja e mesazheve të raportuara ruhet 90 ditë edhe pas fshirjes (interes legjitim; shkruhet te privatësia) |
| Analitika (`ngjarjet`) | vetëm numra: `biseda_nisur`, `mesazh_derguar`, `identiteti_ndare`, `biseda_raportuar`, `kontakt_bllokuar`; kurrë tekst. Kërkon zgjerimin e check-ut te `ngjarjet` |
| Log-et e funksioneve | kurrë teksti i mesazhit, kurrë email apo telefon |

Dokumenti i privatësisë (Edoniku, #8) merr një seksion për bisedën: çka sheh kompania, zbulimi, filtri i kontakteve, raportimi, afatet e ruajtjes dhe ligji i Kosovës për mbrojtjen e të dhënave personale.

### 3.11 Rastet e skajshme

1. **I njëjti kërkues, dy punë te e njëjta kompani:** dy biseda, dy pseudonime, s'bashkohen. Zbulimi te njëra s'zbulon tjetrën.
2. **Kërkuesi e fik dukshmërinë:** bisedat ekzistuese vazhdojnë (pëlqimi ishte për bisedën); kompanitë s'mund të nisin të reja.
3. **Kompania humb verifikimin ose pezullohet:** bisedat ngrihen ("Kompania s'është aktive"), kërkuesi mund t'i fshijë.
4. **Gatishmëria ndryshon:** koka e punëdhënësit tregon kontrollin e fundit (llogaritet live), jo atë të ditës kur nisi biseda.
5. **Kërkuesi s'ka kontroll gatishmërie për punën** (nisi vetë): "Pa kontroll gatishmërie për këtë punë" në vend të %.
6. **Rrjet i dobët:** mesazhi shfaqet me "Po dërgohet"; `klienti_id` e pengon dyfishimin; pas 3 përpjekjeve: "S'u dërgua · Provo përsëri".
7. **Dy pajisje:** Realtime + rileximi në plan të parë i mbajnë njësoj; `lexoi` merr vlerën më të re.
8. **Mesazhe pas bllokimit / mbylljes:** refuzohen në server me mesazh shqip.
9. **Punëdhënësi pyet për të dhëna që e identifikojnë** ("cilin universitet?", "sa vjeç?"): app-i s'e ndalon dot; shiriti anonim i kujton kërkuesit që s'është i detyruar; raporto → `kontakt_para_zbulimit` ose `diskriminim`.
10. **Screenshot pas zbulimit:** s'pengohet; paralajmërimi te C5 e thotë.
11. **Kërkuesi fshin llogarinë pas zbulimit:** kompania sheh "Llogaria u fshi"; kopja e identitetit zhduket në kaskadë.
12. **Kandidati s'është më në listë** (ra nën 60% ose 90 ditë) **por biseda ekziston:** biseda vazhdon; pseudonimi mbetet i ruajtur te `bisedat`.
13. **Përplasje pseudonimesh** brenda punës: shkronja shtesë (3.3).
14. **Gjuha:** app-i në shqip; mesazhet në çdo gjuhë; s'ka përkthim automatik.
15. **Punët e portaleve (KosovaJob) dhe punët private:** pa bisedë, sepse s'ka punëdhënës në platformë.
16. **Qendra:** s'ka bisedë në versionin e parë.
17. **Mysafiri:** "Pyet anonimisht" hap fletën "Krijo llogari".
18. **Llogaritë demo:** biseda me të dhëna të sajuara për prova dhe prezantime (PP25), kurrë me njerëz të vërtetë.

### 3.12 Varësitë e bisedës

PP02 (migrimi bazë) → PP04 (verifikimi) → PP06 (baza e bisedës) → PP07 (Realtime + push) dhe PP08 / PP09 (UI). Push-i kërkon edhe PP01 (APK me FCM). Fshirja e llogarisë (PP05) duhet para përdoruesve të vërtetë të bisedës. Dokumenti i privatësisë (PP20) duhet para se biseda të hapet për kompani të vërteta.

**Hapja (vendimi i Gentit):** biseda provohet fillimisht vetëm me llogaritë e ekipit dhe të dhënat e provës (PP25). Kompanitë e vërteta hyjnë vetëm pasi të jenë verifikuar (PP04) dhe teksti ligjor të jetë publik (PP20).

---


## 4 · Paketat e punës

Prefiksi **PP** (Plani i Plotë), që të mos përzihet me WP1–WP40 të "Planit Final". Pronarët: **Genti** = Genti me sesione Claude (ai jep po-në për migrime, deploy, sekrete dhe push); **Edoniku**; **agjenti** = agjenti lokal (vetëm natën ose kur Claude s'ka përdorim, sipas rregullit të 28.11). Madhësia: S ≤ ½ ditë pune, M 1–2 ditë, L 3–5 ditë.

### Përmbledhja

| ID | Paketa | Pronari | Madh. | Varet nga |
|---|---|---|---|---|
| PP00a | Rregullimet e QA-së, pa rrezik | agjenti | S | — |
| PP00b | Rregullimet e QA-së, me logjikë | Genti | M | — |
| PP01 | APK / development build + push në EAS | Genti | S | — |
| PP02 | Migrimi bazë i auth-it | Genti | S | — |
| PP03 | Konfirmimi me kod + harrova fjalëkalimin | Genti | M | PP02 |
| PP04 | Verifikimi i organizatave | Genti | M | PP02 |
| PP05 | Fshirja e llogarisë | Genti | M | PP02 |
| PP06 | Biseda: baza, RLS, funksionet, testet | Genti | L | PP04 |
| PP07 | Biseda: Realtime + push | Genti | M | PP06, PP01 |
| PP08 | Biseda: ekranet e kërkuesit | Genti | L | PP06 (kontrata) |
| PP09 | Biseda: ekranet e punëdhënësit | Genti | M | PP08 |
| PP10 | Moderimi + ruajtja | Genti | S | PP06 |
| PP11 | Ftesat, pipeline, "U punësova" | Genti | L | PP09 |
| PP12 | Aplikimet e mia | Genti + agjenti | M | PP02 |
| PP13 | Sot: plani i ditës, pyetja e ditës, distinktivët | agjenti + Genti | M | — |
| PP14 | Motori i simulimeve + Junior Developer + certifikata | Genti | L | PP02 |
| PP15 | Qendra e karrierës + studenti i verifikuar | Genti | L | PP04 |
| PP16 | Progresi (grafik) + raporti PDF | agjenti + Genti | M | — |
| PP17 | Cilësimet e plota | Genti + agjenti | S | PP05 |
| PP18 | Mëso + mësimi i shkurtër me kuiz | Edoniku | L | — |
| PP19 | Long-press + Punët e ruajtura + QA B3 | Edoniku | M | — |
| PP20 | Dokumentet ligjore + seksioni i bisedës | Edoniku | M | — |
| PP21 | Faqja e produktit | Edoniku | M | — |
| PP22 | Kërkimi + filtrat e Punëve | Edoniku | M | — |
| PP23 | Njohja: 8 familjet, gatishmëria e parë, plani i parë | Genti | L | — |
| PP24 | Punëdhënësi: shpallja nga linku + kërkimi sipas rolit | Genti | M | PP04 |
| PP25 | Të dhënat e provës (seed) | Genti | S | PP06 |
| PP26 | Lustrimi + qasshmëria | agjenti | M | — |
| PP27 | Simulimet e tjera: Kontabilist/e, Kamarier/e, call center | Genti | L | PP14 |
| PP28a | Aftësitë e buta me tekst: qendra, email-i, SJT, dëshmia | Genti | L | PP14, PP16 |
| PP28b | Aftësitë e buta me avatar/kamerë: role-play, prezantimi, turni | Genti | L | PP28a |
| PP29 | Gjuha: anglisht për punë (STT) + testi CEFR | Genti | L | PP14 |
| PP30 | Testet e rolit + detyra me shkrim + pyetjet me kod | Genti | M | PP14 |
| PP31 | Renditja ime + sfidat | Genti | L | PP14, PP15 |
| PP32 | Fast-track | Genti | M | PP31, PP11 |
| PP33 | Dosja ime + pakoja e aplikimit | Genti | L | PP12, PP16 |
| PP34 | CV: formatet, versionet, ndarja, zëri, dëshmitë e jashtme | Genti | L | — |
| PP35 | Hyrja me Google / Apple + llogaria anonime | Genti | M | PP03, PP01 |
| PP36 | Kutia e njoftimeve + përmbledhja javore e punëdhënësit | Genti | M | PP07 |
| PP37 | Të dhënat e tregut: trendet, paga, analitika e kompanisë | Genti | M | PP11 |
| PP38 | Faqja e kompanisë + vlerëso intervistën | Genti | M | PP11 |
| PP39 | Punëdhënësi: para-testi, ekipi, simulimi i sponsorizuar, biznesi i vogël | Genti | L | PP14, PP11 |
| PP40 | Pro dhe planet me pagesë | Genti | L | PP31, PP39 |
| PP41 | Jashtë vendit: punët dhe hapat | Genti | L | — |
| PP42 | Lidhja: kush mund të të ndihmojë | Genti | L | PP06 |
| PP43 | Pas punësimit: 90 ditët e para | Genti | M | PP11 |
| PP44 | Qendra: raporti i semestrit + partnerët | Genti | M | PP15, PP16 |
| PP45 | Certifikata publike (faqe ueb) | Genti | M | PP14 |
| PP46 | Stërvitja e plotë: mënyrat, kompetencat, mbyllja e ciklit, transkripti | Genti + agjenti | M | — |
| PP47 | Punët: harta te "Afër meje" + screenshot-i i shpalljes | Genti | M | — |
| PP48 | Profili si qendër (renditja, distinktivët, ftesat, aplikimet, bisedat) | agjenti + Genti | S | PP11, PP12, PP13 |

### Çdo ekran → paketa

Asnjë ekran i bordit s'mbetet pa paketë. ✅ = gati sot, s'ka nevojë.

| Ekranet | Paketa |
|---|---|
| 01, 03, 05, 06, 08, 12, 13, 15, 25, 26, 28, 34, 38, 39, 59 | ✅ |
| 23, 24 (koha, spinner-at) | PP26 |
| 27, 31 (QA B6, B8) | PP00a |
| 02, 71, 72 (pjesa e qëllimit), 73, 74, 85, 86 | PP23 |
| 04, 33, 37, 75, 76, 72 (lidhja e profileve) | PP34 |
| 07 | PP03 + PP35 |
| 09 (B5), 19 (B1) | PP00b |
| 09 (kërkimi), 54 (filtrat) | PP22 |
| 09b, 36 | PP19 |
| 10 (screenshot), 54 (harta) | PP47 |
| 11 (butoni i bisedës) | PP08 |
| 14 (pyetjet me kod), 35, 93 | PP30 |
| 16, 42 | PP18 |
| 17, 32, 44 | PP46 |
| 18 | PP48 |
| 19 (kutia), 92 | PP36 |
| 20, 68 | PP31 |
| 21 | PP42 |
| 22, 94 | PP41 |
| 29, 41, 56 | PP13 |
| 30, 50 | PP16 |
| 40 | PP17 |
| 43, 49 | PP29 |
| 45, 46, 48 | PP14 |
| 47, 87, 88, 95 | PP27 |
| 51, 52 | PP33 |
| 53 | PP12 |
| 55, 79, 66 (analitika) | PP37 |
| 57 (qendra), 77, 96, 97, 98, 99, 102 | PP15 |
| 58 | PP04 |
| 60, 61 (filtrat me dëshmi), 62 | PP24 |
| 63, 65, 69, 70 | PP11 |
| 64, 66 (ekipi), 67, 89 | PP39 |
| 66 (plani), 83 | PP40 |
| 78 | PP45 |
| 80, 81 | PP38 |
| 82 | PP32 |
| 84 | PP20 |
| 91 | PP43 |
| 100, 101 | PP44 |
| 103, 106, 108, 109 | PP28a |
| 104, 105, 107 | PP28b |
| Biseda anonime (C1–C6, E1–E3) | PP06–PP10 |

### Paketat një nga një

**PP00a · Rregullimet e QA-së, pa rrezik** (agjenti, S)
- Qëllimi: gabimet e vogla nga raporti i QA-së (`e82ce3c`) që s'prekin të dhëna.
- Skedarët: `src/components/ui.tsx:122` (B2, kutia e ikonës në 130%), `src/lib/mesazhet.ts` + ekrani pa internet (B6), `src/app/cilesimet.tsx` (B7, vetëm teksti), `src/app/intervista/historiku.tsx` (B8), `src/app/intervista/index.tsx` (B9), ngjyra e tab bar-it dhe segmenteve në Android.
- Gati kur: secili rast i rishikuar në emulator me screenshot; `tsc`, `expo lint`, `npm test` 0.
- B3 (`KartaPunes.tsx`) s'është këtu: i njëjti skedar me long-press-in e Edonikut; e merr PP19.

**PP00b · Rregullimet e QA-së, me logjikë** (Genti, M)
- Skedarët: `src/lib/kujtesat.ts` (B1, kanali i njoftimeve në Android), `src/lib/praktika.ts:155-169` (B4), `src/lib/punet.ts` vetëm `listoPunet` (B5, fshih `afati < sot`), `src/components/Prekshme.tsx` (Reduce Motion), tastiera në Android te `hyrja.tsx`, `pune/shto.tsx`, `intervista/[id].tsx`, `Share` që raporton sukses kur mbyllet.
- Gati kur: "Praktiko sot" ndizet në emulator; numri i praktikës përditësohet pas Back; asnjë punë e skaduar në listë.

**PP01 · APK / development build + push në EAS** (Genti vetë, sekrete, S)
- Hapat te `docs/apk.md`; `EXPO_PUBLIC_SUPABASE_*` në mjedisin `preview` të EAS; çelësi FCM V1 në EAS; `extra.eas.projectId`; një profil `development` për veçoritë që Expo Go s'i ka (push në Android, Google Sign-In, `expo-calendar`).
- Gati kur: APK hapet në Android të vërtetë, hyrja punon, `expo-doctor` pa gabime të reja (`expo-asset` me po-në e Gentit).

**PP02 · Migrimi bazë i auth-it** (Genti, S)
- Skedarët: `supabase/migrations/<ts>_hyrja_baza.sql` (nga `j6-hyrja-rls.sql`), `scripts/test-rls.mjs`, `ER-Diagram.md`.
- Gati kur: ekzekutohet dy herë pa gabim në Postgres lokal; live shënohet si i aplikuar pa u riekzekutuar; `test-rls` 34/34 + rastet e reja.

**PP03 · Konfirmimi me kod + harrova fjalëkalimin** (Genti, M)
- Skedarët: `src/app/hyrja.tsx`, `src/lib/hyrja.ts`, `src/lib/hyrja-offline.ts`, shablloni i email-it dhe "Confirm email" në Supabase.
- Gati kur: regjistrimi kërkon kodin 6-shifror; gabimet në shqip; "Harrova fjalëkalimin" punon në Expo Go dhe APK; llogaritë demo hyjnë si më parë.

**PP04 · Verifikimi i organizatave** (Genti, M)
- Modeli (vendimi i Gentit): **kompania = 1 llogari**, e mban personi i HR-it. `organizatat.llogaria_id` është `unique` (një llogari për kompani) dhe numri i biznesit `unique` (një kompani s'regjistrohet dy herë). Verifikimi bëhet me dorë nga ekipi (numri i biznesit + domeni i email-it) para se llogaria të shohë kandidatë apo të bisedojë. Më shumë vende HR për një kompani vijnë më vonë (PP39).
- Skedarët: migrim (`organizatat`, `profiles.organizata_id`, `organizata_e_verifikuar()`, `verifiko_organizaten()` vetëm `service_role`), ndryshim te `kandidatet_anonim()` dhe `numrat_e_pozitave()`, `hyrja.tsx` (numri i biznesit, domeni), `KreuIPunedhenesit.tsx` ("Në pritje të verifikimit"), `supabase/sql/verifikimi.sql`.
- Gati kur: punëdhënësi i ri s'sheh kandidatë derisa të verifikohet (test SQL në transaksion që kthehet mbrapsht); llogaritë demo të verifikuara.

**PP05 · Fshirja e llogarisë** (Genti, M)
- Skedarët: `supabase/functions/fshi-llogarine/`, `src/lib/hyrja.ts` (`fshiLlogarine`), rreshti te Cilësimet përmes PP17, CV-të në Storage.
- Gati kur: pas fshirjes s'mbetet asnjë rresht i atij përdoruesi në asnjë tabelë dhe asnjë skedar në bucket (kontroll me SQL).

**PP06 · Biseda: baza, RLS, funksionet, testet** (Genti, sesion Opus, L)
- Skedarët: migrimi `<ts>_bisedat.sql`, `supabase/functions/cv-e-zbuluar/`, `scripts/test-bisedat.mjs`, `src/lib/bisedat.ts` (tipet dhe thirrjet), `src/lib/bisedat-kontakti.ts` + `tests/bisedat-kontakti.test.mjs`.
- Gati kur: të gjitha rastet e 3.4 kalojnë në Postgres lokal dhe me çelësin publishable; një checker i veçantë (Opus) e rishikon RLS-në para po-së së Gentit.

**PP07 · Biseda: Realtime + push** (Genti, M)
- Skedarët: trigger-i i Broadcast në migrimin e vet, `push_tokenat`, `supabase/functions/njofto-biseden/`, `src/lib/push.ts`, `PUSH_NGA_SERVERI` te `src/lib/vecorite.ts`, `useHapjaNgaNjoftimi` te `_layout.tsx`.
- Gati kur: dy telefona (APK) e marrin mesazhin brenda 2 s; push-i pa tekstin e mesazhit; një përdorues i tretë s'abonohet dot në kanalin e tjetrit.

**PP08 · Biseda: ekranet e kërkuesit** (Genti, L)
- Skedarët: `src/app/bisedat/` (C1–C6), `src/components/biseda/*`, rreshti te `ProfiliIm.tsx`, butoni te `pune/[id].tsx`, rrugët te `_layout.tsx`.
- Mund të nisë me të dhëna të sajuara sapo kontrata e `src/lib/bisedat.ts` të jetë shkruar te PP06.
- Gati kur: rrjedha e plotë në emulator, light dhe dark, 130%, pa internet; portokallia vetëm te %.

**PP09 · Biseda: ekranet e punëdhënësit** (Genti, M)
- Skedarët: `src/app/organizata/bisedat/`, `src/app/organizata/_layout.tsx` (tab-i i ri), `kandidati/[kodi].tsx`.
- Gati kur: punëdhënës → kërkesë → pranim → bisedë → zbulim → "Shiko CV-në", me dy llogari prove.

**PP10 · Moderimi + ruajtja** (Genti, S)
- Skedarët: migrim me pg_cron (si `portalet_orari`), `supabase/sql/raportimet.sql`, funksioni i pezullimit.
- Gati kur: afatet e 3.10 të provuara në Postgres lokal me kohë të zhvendosur; një raportim i ndjekur nga fillimi deri te pezullimi.

**PP11 · Ftesat, pipeline, "U punësova"** (Genti, L)
- Ekranet 63 (3 orare + paga e detyrueshme), 69, 65, 70. Ftesa = mesazh `lloji = 'ftese'`; pranimi hap fletën e zbulimit (C5); pipeline = gjendjet Ftuar · Pranuar · Ofertë · Punësuar te punëdhënësi.
- Gati kur: ftesa → pranim → zbulim → "Punësuar" → kërkuesi sheh ekranin 70 dhe distinktivin.

**PP12 · Aplikimet e mia** (Genti për tabelën `aplikimet` + RLS; agjenti për listën, M)
- Ekrani 53, me "Aplikova" te detajet e punës; kur ekziston PP11, intervista e pranuar shtohet vetë.
- Gati kur: secili sheh vetëm aplikimet e veta (test RLS); gjendjet ndryshojnë me një prekje.

**PP13 · Sot: plani i ditës, pyetja e ditës, distinktivët** (agjenti për UI dhe bankën e pyetjeve në `src/data/`; Genti për rregullat e distinktivëve, M)
- Ekranet 41, 29, 56. Distinktivët vetëm për veprime të vërteta (intervistë e mbaruar, CV e analizuar, 7 ditë streak, simulim i kaluar), pa XP të sajuar (AGENTS.md).
- Gati kur: Sot tregon 3 hapa nga boshllëku i vërtetë; pyetja e ditës mban streak-un.

**PP14 · Motori i simulimeve + Junior Developer + certifikata** (Genti, L)
- Ekranet 45, 46, 48. Tabelat `simulimet` dhe `simulimet_rezultatet` (RLS: vetëm të miat; punëdhënësi vetëm notën përmes funksionit anonim), detyrat si të dhëna, Edge Function për vlerësimin (Zod, si `gati`), certifikata me kod (`KR-2026-…`).
- Motori është i përbashkët: PP27, PP28, PP29, PP30 dhe PP39 shtojnë vetëm detyra dhe rubrika.
- Gati kur: tri detyrat e Junior Developer vlerësohen me rubrikë; nota del te gatishmëria dhe te raporti anonim (`kandidatet_anonim()` merr kolonën e re).

**PP15 · Qendra e karrierës + studenti i verifikuar** (Genti, L)
- Ekranet 96 (kërkesa + verifikimi me domen), 97, 98 (vetëm grupe me k ≥ 5), 99 (postim vetëm te studentët e vet), 102, 77 (kodi OTP në email-in `@umib.net`), 57 (qendra si zgjedhje).
- Gati kur: qendra s'sheh asnjë student individualisht (test RLS); studenti i verifikuar ka shenjën.

**PP16 · Progresi + raporti PDF** (agjenti për grafikun nga leximet ekzistuese; Genti për PDF-në, M)
- Ekranet 30, 50. PDF me `expo-print` (pajtueshmëria me SDK 58 para instalimit; instalimi me po-në e Gentit); QR drejt certifikatës publike kur ekziston PP45.

**PP17 · Cilësimet e plota** (Genti; rreshtat pa logjikë nga agjenti, S)
- Ekrani 40: pamja, njoftimet, privatësia, bisedat, dokumentet ligjore (lidhjet e Edonikut), fshi llogarinë. **Vetëm kjo paketë e prek `cilesimet.tsx`** pas PP00a; paketat tjera i dërgojnë rreshtat këtu.

**PP18–PP22 · Paketat e Edonikut**
- PP18 Mëso (16) + mësimi i shkurtër me kuiz dhe përsëritje me hapësirë (42) · PP19 long-press + Punët e ruajtura + QA B3 (09b, 36) · PP20 dokumentet ligjore + seksioni i bisedës (84) · PP21 faqja e produktit · PP22 kërkimi + filtrat e Punëve (09, 54).
- Skedarët e tij: `src/app/(tabs)/pune/index.tsx`, `src/components/KartaPunes.tsx`, rrugët e Mësos dhe të të ruajturave, dokumentet ligjore. Asnjë paketë tjetër s'i prek; PP00b prek vetëm `listoPunet` te `punet.ts` dhe ai bën rebase.
- PP20 duhet para se biseda të hapet për kompani të vërteta. Nëse Edoniku s'e merr, Genti vendos kush e bën.

**PP23 · Njohja: 8 familjet, gatishmëria e parë, plani i parë** (Genti, L)
- Ekranet 02, 71, 72, 73, 74, 85, 86: onboarding me 8 familjet, ku dhe kur; mini-intervista me 3 pyetje që jep gatishmërinë e parë; plani i parë me lejet në kontekst. `profiles.roli_synuar` zgjerohet (migrim). Koordinim me issue #7 të Edonikut.

**PP24 · Punëdhënësi: shpallja nga linku + kërkimi sipas rolit** (Genti, M)
- Ekranet 60, 61 (filtrat sipas dëshmive, kur PP14/PP29 ekzistojnë), 62: `lexo-linkun` edhe për punëdhënësin; renditja sipas familjes pa shpallje, me të njëjtin model anonimiteti.

**PP25 · Të dhënat e provës** (Genti, S)
- Skript që krijon kompani, kandidatë dhe biseda të sajuara për llogaritë e ekipit: biseda provohet vetëm me to derisa PP04 dhe PP20 të jenë gati. Kurrë njerëz të vërtetë; kurrë në projektin live pa po-në e Gentit.

**PP26 · Lustrimi + qasshmëria** (agjenti, natën, M)
- Skeletonët në vend të spinner-ave, `Prekshme` te rreshtat, ngjyrat e ngurta (`gati/[id].tsx:652`, `KartaPunes.tsx:73` pas PP19), koha e hapjes 600 ms, etiketat e qasshmërisë.

**PP27 · Simulimet e tjera** (Genti, L)
- Ekranet 47 (Kontabilist/e: fatura, Excel, email), 87–88 (Kamarier/e: avatari është klienti, me role-play), 95 (call center në anglisht, chat). Detyra + rubrika mbi motorin e PP14; role-play-t me avatarin ekzistues.

**PP28a · Aftësitë e buta me tekst** (Genti, L)
- Ekranet 103 (qendra me 8 kompetenca), 106 (email-i profesional, rishkrim me shpjegim), 108 (SJT: 10 situata + "pse" me zë), 109 (dëshmia te raporti, PP16). Kompetencat maten nga sjellja te detyrat, jo nga vetëvlerësimi.

**PP28b · Aftësitë e buta me avatar dhe kamerë** (Genti, L)
- Ekranet 104 (role-play "Thuaj jo shefit"), 105 (prezantimi 2-minutësh: sytë, fjalët mbushëse, tempo, nga `kamera.ts`), 107 (turni i menaxherit: thirrje dhe mesazhe njëkohësisht). Avatari në WebView, siç e kërkon AGENTS.md.

**PP29 · Gjuha** (Genti, L)
- Ekranet 43 (anglisht për punë, shqiptimi me STT: Groq Whisper ekziston te `intervista-zeri`) dhe 49 (testi CEFR me zë dhe shkrim, i lidhur me shpalljet që kërkojnë gjuhë). Rezultati bëhet dëshmi ✓ te raporti anonim.

**PP30 · Testet e rolit + detyra me shkrim + pyetjet me kod** (Genti, M)
- Ekranet 93 (shkrimi, logjika, Excel, siguria ushqimore), 35 (detyra me shkrim për zyrën), 14 (pyetjet me kod për SWE brenda intervistës). Mbi motorin e PP14.

**PP31 · Renditja ime + sfidat** (Genti, L)
- Ekranet 68 (Klasa · Universiteti · Kosova · Globale, 3 veprime për t'u ngjitur, pikë vetëm nga dëshmi të verifikuara që bien me kohën) dhe 20 (nivelet, sfida e javës). "Klasa" dhe "Universiteti" kërkojnë PP15. Refuzimi i një ftese s'e ul renditjen. Vetëm të dukshmit (`dukshmeria`).

**PP32 · Fast-track** (Genti, M)
- Ekrani 82: Top 10% për 30 ditë → intervistë e garantuar me një kompani partnere (kompania e pranon me marrëveshje). Varet nga renditja (PP31) dhe ftesat (PP11).

**PP33 · Dosja ime + pakoja e aplikimit** (Genti, L)
- Ekranet 51 (dokumentet, skanimi me kamerë, Storage privat) dhe 52 (çka kërkon shpallja, letra me AI, PDF). Lidhet me Aplikimet (PP12) dhe me PDF-në e PP16.

**PP34 · CV: formatet, versionet, ndarja, zëri, dëshmitë e jashtme** (Genti, L)
- Ekranet 75 + 33 (6 formatet dhe versionet: hapja e `CV_PAS_DEMO_DAY_HAPUR` dhe riemërtimi i flamurit), 37 (Roast si Story), 04 (përgjigjet me zë te ndërtimi), 76 + 72 (GitHub me API publike; LinkedIn vetëm me screenshot, pa hyrje në emër të përdoruesit).

**PP35 · Hyrja me Google / Apple + llogaria anonime** (Genti, M)
- Ekrani 07 dhe parimi i bordit "vlera para llogarisë": `signInAnonymously` + lidhja me email-in më vonë pa humbur asgjë; Google kërkon development build (PP01); Apple kërkon llogari zhvilluesi me pagesë (vendim i Gentit). Mysafiri i sotëm mbetet derisa të zëvendësohet.

**PP36 · Kutia e njoftimeve + përmbledhja javore** (Genti, M)
- Ekranet 19 (lista e njoftimeve në app, tabela `njoftimet` me RLS) dhe 92 (përmbledhja javore për punëdhënësin, pg_cron + push/email). Mbi push-in e PP07.

**PP37 · Të dhënat e tregut** (Genti, M)
- Ekranet 55 (çka kërkojnë punëdhënësit nga `punet.kerkesat`), 79 (paga nga shpalljet dhe nga ofertat e PP11, vetëm me k ≥ 5), 66 (kërkesa/oferta për kompaninë). Asnjë numër pa kontekst (AGENTS.md).

**PP38 · Faqja e kompanisë + vlerëso intervistën** (Genti, M)
- Ekranet 81 (vlerësimi, koha e përgjigjes, pyetjet) dhe 80 (kërkuesi vlerëson intervistën reale pas ftesës së PP11). Vlerësimet shfaqen vetëm me k ≥ 5, që kompania të mos e njohë kush shkroi.

**PP39 · Punëdhënësi: para-testi, ekipi, simulimi i sponsorizuar, biznesi i vogël** (Genti, L)
- Ekranet 64 (para-testi me një prekje mbi motorin e PP14), 66 (ekipi: më shumë vende HR për një kompani; deri atëherë kompania = 1 llogari, PP04), 67 (rasti i kompanisë bëhet detyrë me rubrikë që kompania e miraton), 89 (restoranti gjen njerëz sot: rrjedha e shkurtër për punë praktike).

**PP40 · Pro dhe planet me pagesë** (Genti, L)
- Ekranet 83 (Pro i studentit) dhe 66 (planet e kompanisë: Falas / Pro me faturë / tarifë për punësim). Google Play s'jep llogari tregtari nga Kosova, prandaj kërkuesi paguan në ueb dhe kompania me faturë B2B. Kërkon vendimin e Gentit për subjektin ligjor dhe procesorin e pagesave (seksioni 6). Kufijtë "falas / Pro" zbatohen në server.

**PP41 · Jashtë vendit** (Genti, L)
- Ekranet 22 (remote ose zhvendosje, BE/SHBA) dhe 94 (hapat me kohë reale). Burimi i punëve (p.sh. Bundesagentur) lexohet vetëm me kushtet e tyre të përdorimit; kontrollohen para ndërtimit.

**PP42 · Lidhja** (Genti, L)
- Ekrani 21: kush e njeh kompaninë. Privatësia e njëjtë me bisedën: asnjë emër pa pëlqimin e të dy anëve; ndërtohet mbi modelin e PP06 (kërkesë → pranim). Kërkon vendimin e Gentit nëse modeli i pëlqimit të dyfishtë i mjafton.

**PP43 · Pas punësimit** (Genti, M)
- Ekrani 91: 90 ditët e para pas "Punësuar" (PP11), plani i ditës vazhdon për punën e re.

**PP44 · Qendra: raporti i semestrit + partnerët** (Genti, M)
- Ekranet 100 (PDF me numra të grumbulluar, k ≥ 5, mbi PP16) dhe 101 (kompanitë partnere dhe si sillen me studentët e qendrës, vetëm totale).

**PP45 · Certifikata publike** (Genti, M)
- Ekrani 78: faqe ueb `/c/<kodi>` që tregon vetëm certifikatën që përdoruesi e bëri publike (emri vetëm me zgjedhjen e tij), me mundësi tërheqjeje. Kërkon domen dhe hosting (vendim i Gentit, kosto).

**PP46 · Stërvitja e plotë** (Genti; UI pa logjikë nga agjenti, M)
- Ekranet 44 (kompetencat + 4 mënyrat e stërvitjes), 17 (mbyllja e ciklit "62% → 70%" pas intervistës), 32 (transkripti si ekran i vetin).

**PP47 · Punët: harta + screenshot-i** (Genti, M)
- Ekranet 54 (harta te "Afër meje": `react-native-maps` me `npx expo install`, çelësi i Google Maps për Android në EAS) dhe 10 (screenshot-i i shpalljes → tekst me AI në Edge Function). Prek `pune/qyteti.tsx` dhe `pune/sill-linkun.tsx`, jo skedarët e Edonikut.

**PP48 · Profili si qendër** (agjenti për paraqitjen, Genti për lidhjet; S)
- Ekrani 18: Profili mbledh renditjen, distinktivët, ftesat, aplikimet dhe bisedat që ndërtojnë paketat e tjera. Vetëm paraqitje mbi `src/lib/*` ekzistuese.

---

## 5 · Rendi dhe paralelizmi

### Valët (rendi, pa data)

Valët janë rendi i ndërtimit: vala tjetër nis kur paketat nga të cilat varet janë bashkuar në valën e mëparshme. Brenda valës paketat ecin paralelisht në korsitë më poshtë. Çdo valë mbledh dy shtresa të tabelës së varësive.

| Vala | Shtresat | Çka del në fund të valës | Paketat |
|---|---|---|---|
| A · Themeli dhe besimi | 0–1 | QA e mbyllur, APK, auth i fortë (kodi me email, verifikimi, fshirja), motori i simulimeve, Sot, onboarding-u, CV-ja e plotë | PP00a · PP00b · PP01 · PP02 · PP03 · PP04 · PP05 · PP12 · PP13 · PP14 · PP16 · PP18 · PP19 · PP20 · PP21 · PP22 · PP23 · PP26 · PP34 · PP41 · PP46 · PP47 |
| B · Biseda dhe dëshmitë | 2–3 | biseda anonime nga ana e kërkuesit, Realtime, qendra, simulimet e tjera, gjuha, testet e rolit, renditja, dosja | PP06 · PP07 · PP08 · PP10 · PP15 · PP17 · PP24 · PP25 · PP27 · PP28a · PP29 · PP30 · PP31 · PP33 · PP35 · PP42 · PP44 · PP45 |
| C · Punësimi | 4–5 | biseda e punëdhënësit, ftesat, pipeline, "U punësova", kutia e njoftimeve, aftësitë e buta me avatar | PP09 · PP11 · PP28b · PP36 |
| D · Tregu dhe pagesat | 6–7 | fast-track, të dhënat e tregut, faqja e kompanisë, mjetet e punëdhënësit, pas punësimit, Profili si qendër, Pro dhe planet | PP32 · PP37 · PP38 · PP39 · PP43 · PP48 · PP40 |

### Shtresat (rendi i varësive)

Një paketë nis kur paketat e shtresave më të ulëta nga të cilat varet janë bashkuar. Brenda një shtrese çdo gjë mund të ecë paralelisht, me kusht që të jetë në korsi të ndryshme (më poshtë).

| Shtresa | Paketat |
|---|---|
| 0 · Themeli | PP00a · PP00b · PP01 · PP02 · PP13 · PP16 · PP18 · PP19 · PP20 · PP21 · PP22 · PP23 · PP26 · PP34 · PP41 · PP46 · PP47 |
| 1 · Llogaria dhe besimi | PP03 · PP04 · PP05 · PP12 · PP14 |
| 2 · Biseda dhe dëshmitë | PP06 · PP15 · PP17 · PP24 · PP27 · PP29 · PP30 · PP35 · PP45 |
| 3 · Dy anët e lidhura | PP07 · PP08 · PP10 · PP25 · PP28a · PP31 · PP33 · PP42 · PP44 |
| 4 · Biseda e punëdhënësit | PP09 · PP28b · PP36 |
| 5 · Punësimi | PP11 |
| 6 · Pas punësimit dhe tregu | PP32 · PP37 · PP38 · PP39 · PP43 · PP48 |
| 7 · Pagesat | PP40 |

**Rruga kritike** (zinxhiri më i gjatë): PP02 → PP04 → PP06 → PP08 → PP09 → PP11 → PP39 → PP40. Paralelisht me të, zinxhiri i dëshmive PP02 → PP14 → PP29 / PP30 → PP31 → PP32. Çdo vonesë te PP04 ose PP06 e shtyn gjithë anën e punëdhënësit, prandaj ato marrin sesionin më të fortë dhe checker-in e parë.

### Korsitë (worktree paralele pa skedarë të përbashkët)

Brenda një korsie paketat ecin njëra pas tjetrës (prekin të njëjtat skedarë); korsitë ecin paralelisht.

| Korsia | Zona e skedarëve | Paketat, me radhë |
|---|---|---|
| 0 · Rregullimet e para | skedarët e raportit të QA-së, `app.json`, `eas.json` | PP00b → PP01 (para korsive A, E dhe F, që prekin të njëjtat skedarë) |
| A · Auth | `hyrja*`, `sesioni.tsx`, migrimet e auth-it | PP02 → PP03 → PP04 → PP05 → PP35 |
| B · Biseda dhe punësimi | `bisedat/`, `organizata/bisedat/`, `kandidati/`, `lidhja/`, `scripts/` e provës, migrimet e bisedës | PP06 → PP10 → PP25 → PP07 → PP08 → PP09 → PP11 → PP36 → PP38 → PP43 → PP42 |
| C · Dëshmitë | `simulimet/`, `supabase/functions/simulim-*` | PP14 → PP30 → PP27 → PP29 → PP28a → PP28b → PP45 |
| D · Rruga ditore | `(sot)/`, `stervitja/`, `profili/`, `src/data/` | PP13 → PP46 → PP31 → PP32 → PP48 |
| E · Dokumentet | `cv/`, `dosja/`, `aplikimet/`, PDF | PP16 → PP34 → PP12 → PP33 |
| F · Onboarding, Punët, jashtë vendit | `Fillimi.tsx`, `pune/qyteti.tsx`, `pune/sill-linkun.tsx`, `jashte/` | PP23 → PP47 → PP41 |
| G · Qendra dhe tregu | `organizata/` e qendrës, funksionet e grumbullimit | PP24 → PP15 → PP44 → PP37 → PP39 |
| H · Edoniku | `(tabs)/pune/index.tsx`, `KartaPunes.tsx`, Mëso, dokumentet ligjore | PP19 → PP22 → PP20 → PP18 → PP21 |
| I · Agjenti (natën) | vetëm skedarët e kartës | PP00a → PP26 → pjesët e sigurta të PP12, PP13, PP16, PP17, PP46, PP48 |
| Vetëm | `cilesimet.tsx` | PP17 (pas PP05); PP40 në fund |

Korsitë B dhe G prekin të dyja `organizata/`: B zotëron `organizata/bisedat/` dhe `kandidati/`, G zotëron ekranet e qendrës dhe `organizata/kompania/`. `organizata/_layout.tsx` ndryshohet vetëm me një commit të vogël në fund të paketës.

**Skedarët e përbashkët** që s'i prek asnjë paketë lirisht: `src/app/_layout.tsx`, `src/app/(tabs)/_layout.tsx`, `src/app/organizata/_layout.tsx`, `src/lib/vecorite.ts`, `package.json`, `src/lib/hyrja.ts` (`pastroTeDhenatELokale`), `cilesimet.tsx`. Çdo paketë shton rrugët në dosjen e vet; ndryshimi te këta skedarë është një commit i vogël në fund, dhe integruesi i bashkon një nga një.

**Migrimet:** kurrë dy sesione njëkohësisht mbi të njëjtin funksion SQL. `kandidatet_anonim()` e ndryshojnë PP04, PP06, PP14 dhe PP29: me këtë radhë, secila pasi e para të jetë bashkuar.

### Të sigurta për agjentin lokal

Pa auth, RLS, migrime, Edge Functions, varësi të reja apo sekrete: **PP00a, PP26**, dhe pjesët UI të **PP12** (pasi tabela të jetë live), **PP13** (UI + banka e pyetjeve), **PP16** (vetëm grafiku), **PP17** (rreshtat pa logjikë), **PP46** (ekranet pa logjikë), **PP48**; testet e funksioneve të pastra (p.sh. `tests/bisedat-kontakti.test.mjs` pasi PP06 ta shkruajë funksionin). **Kurrë:** PP02–PP11, PP14, PP15, PP24, PP25, PP27–PP45, PP47.

### Rreziqet

1. Rishikimi i RLS-së së bisedës dhe të simulimeve merr më shumë se sa ndërtimi; çdo migrim ka checker-in e vet para po-së së Gentit.
2. Paketat e Edonikut (PP18–PP22): nëse s'i merr, korsia H ngec; PP20 bllokon hapjen e bisedës për kompani të vërteta.
3. Push-i, Google Sign-In dhe harta kërkojnë build (PP01), jo Expo Go.
4. Pagesat (PP40) varen nga një vendim ligjor dhe financiar jashtë kodit.
5. Kostot e AI-së rriten me çdo motor të ri (simulimet, gjuha, aftësitë e buta): kufijtë ditorë si te `gati_thirrjet` për çdo funksion të ri.

---

## 6 · Vendimet

### Të marra (Genti, 28.11)

1. **Ku jeton biseda te kërkuesi (ndryshuar 28.11, zëvendëson "vetëm rresht te Profili"):** flluska e bisedave lart djathtas te koka e Kreut dhe e Punëve, me shenjën e ftesave/mesazheve të reja, që hap `/ftesat`; plus rreshti "Ftesat dhe bisedat" te Profili (me shenjë) dhe e njëjta shenjë te tab-i Profili. Tab-i i pestë është Mëso, jo biseda. Njoftimet push vijnë më vonë. → 3.9 (C1)
2. **Llogaria e punëdhënësit:** kompania = 1 llogari, e mban personi i HR-it. Verifikimi me dorë nga ekipi (numri i biznesit + domeni) para se të shohë kandidatë apo të bisedojë. Më shumë vende HR më vonë. → 1, 3.2, PP04, PP39
3. **Provat:** biseda fillimisht vetëm me llogaritë e ekipit; kompanitë e vërteta vetëm pas verifikimit dhe tekstit ligjor (PP20). → 3.12, PP25
4. **Kontaktet para zbulimit:** të bllokuara në server në të dy drejtimet (telefoni, email-i, linqet, llogaritë sociale), me mesazh të qartë dhe butonin "Ndaj identitetin"; anashkalimet bazë kapen; çka kalon raportohet. → 3.7
5. **Të ardhurat: paguajnë punëdhënësit, kurrë kërkuesit.** → PP40
   - Fillimi: nivel falas (1 pozitë + 3 ftesa në muaj), pastaj paketa kreditesh ose plan mujor për kompaninë.
   - Një tarifë fikse për çdo intervistë në person të pranuar (pas zbulimit të identitetit).
   - Më vonë: tarifë për punësim dhe "boost" (pozita të theksuara, shenja e verifikimit).
   - Faturimi B2B, me faturë ose në ueb, jo përmes Google Play (Kosova s'ka llogari tregtari në Play).

### Të hapura

1. **Pagesat (PP40):** modeli është vendosur (pika 5 më lart); mbeten subjekti që faturon dhe procesori i pagesave në ueb.
2. **Kostot jashtë kodit:** llogaria e zhvilluesit Apple (PP35), domeni dhe hosting-u për certifikatat publike (PP45), çelësi i Google Maps (PP47).
