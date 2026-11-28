# Plani i plotë · Karriera (28.11.2026 → Demo Day 13.01.2027)

**Vendimi (Genti, 28.11):** HARTA nuk e kufizon më punën. Ndërtojmë app-in e plotë nga `design/karriera-ui.html` (drejtimi D · Gjurmimi) dhe shtojmë një veçori të re që s'është në bord: **biseda anonime mes kërkuesit dhe punëdhënësit** (punësim "i verbër").

Ky dokument është vetëm plan: s'ka kod, migrime apo deploy. Përmban:

1. [Gjendja e auth-it](#1--gjendja-e-auth-it-lexoje-e-para): s'ka degë të veçantë; çka duhet para bisedës
2. [Inventari i boshllëqeve](#2--inventari-i-boshllëqeve): 109 ekranet e bordit, secili gati / pjesërisht / mungon
3. [Specifikimi i bisedës anonime](#3--biseda-anonime-specifikimi-i-plotë)
4. [Paketat e punës](#4--paketat-e-punës)
5. [Kalendari](#5--kalendari-dhe-çka-nuk-hyn): çka hyn deri 13.01 dhe çka jo
6. [Vendimet që presin Gentin](#6--vendimet-që-presin-gentin)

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
| Rivendosja e fjalëkalimit | mungon (asnjë `resetPasswordForEmail` në `src/`) | përdorues të vërtetë 09–23.12 |
| Fshirja e llogarisë | mungon | e detyrueshme në Google Play për app-e me llogari; mbi të mbështetet rregulli i fshirjes së bisedave |
| Regjistrimi i qendrës | vetëm me SQL | jo për bisedën; për paketën e qendrës |
| `j6-hyrja-rls.sql` jashtë `supabase/migrations/` | e aplikuar me dorë | migrimet e bisedës varen nga `profiles` dhe `lloji_im()`; një bazë e re s'ndërtohet dot vetëm nga migrimet |
| Google, Apple, magic link, llogaria anonime (bordi 07) | mungon | jo e nevojshme për bisedën; pas Demo Day-t (Google kërkon development build, Apple kërkon llogari zhvilluesi me pagesë) |

### Saktësisht çka duhet bërë para bisedës (paketat PP02–PP05)

1. **PP02:** kalo `supabase/j6-hyrja-rls.sql` te `supabase/migrations/20261130090000_hyrja_baza.sql` (idempotent, `create … if not exists` / `drop policy if exists`), dhe regjistroje live si të aplikuar pa e riekzekutuar (`supabase migration repair --status applied`). Zgjero `scripts/test-rls.mjs` me rastet e reja.
2. **PP03:** ndiz "Confirm email" në Supabase Auth dhe përdor **kodin 6-shifror (OTP)**, jo linkun: kodi punon në Expo Go pa deep link. `regjistrohu()` sot hedh gabim kur s'kthehet sesion; bëhet hap i ri "Shkruaj kodin". E njëjta rrugë për "Harrova fjalëkalimin" (`verifyOtp` me `type: 'recovery'`, pastaj `updateUser`).
3. **PP04:** tabela `organizatat` dhe gjendja "në pritje të verifikimit". `kandidatet_anonim()`, `numrat_e_pozitave()` dhe çdo funksion i bisedës kontrollojnë `organizata_e_verifikuar()`. Ekipi verifikon me një funksion që e thërret vetëm `service_role` (s'ka panel admini).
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

### 12 · Pas Demo Day-t (vizioni)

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
| Punëdhënësi (`punedhenes`, i verifikuar) | i shkruan një kandidati anonim nga lista e vet (një mesazh i parë, si kërkesë); bisedon pasi kërkuesi pranon; raporton, bllokon, mbyll |
| Qendra (`qender`) | s'ka bisedë në versionin e parë |
| Mysafiri | s'ka bisedë; butoni hap fletën "Krijo llogari" (`kycja.tsx`) |
| Ekipi (`service_role`) | shqyrton raportimet, pezullon llogari; s'i lexon bisedat përveç atyre të raportuara |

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
  permban_kontakt   boolean default false
  krijuar_me        timestamptz default now()   (ora e serverit, rendi)

biseda_identiteti             krijohet VETËM nga zbulo_identitetin()
  biseda_id         uuid pk → bisedat on delete cascade
  emri, email, telefoni   text null (vetëm çka zgjodhi kërkuesi)
  cv_id             uuid null → cvs(id) on delete set null
  raporti           boolean
  ndare_me          timestamptz

raportimet                    asnjë grant për app-in; shkruhet me raporto()
  id, biseda_id (on delete set null), mesazhi_id null, raportoi ('kandidati'|'punedhenesi'),
  arsyeja check in ('ngacmim','spam','kerkese_kontakti','mashtrim','diskriminim','tjeter'),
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
| `dergo_mesazhin(biseda_id, teksti, klienti_id)` | të dy | vendos `ana` vetë; kontrollon kufijtë dhe kontaktet (3.7); kthen rreshtin |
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

**Kontaktet para zbulimit:** funksioni `ka_kontakt(teksti)` në SQL dhe i njëjti në `src/lib/bisedat-kontakti.ts` (me teste në `tests/`): email, numra telefoni (+383, 04x, 8+ shifra me hapësira, pika ose viza), URL, "@emri", fjalët WhatsApp / Viber / Instagram / Telegram.

- **Kërkuesi:** app-i e kap para dërgimit dhe hap fletën: "Ky mesazh e zbulon kush je. Ndaje identitetin si duhet, ose dërgoje gjithsesi." Nëse e dërgon, lejohet (e drejta e tij), por shënohet `permban_kontakt`.
- **Punëdhënësi:** linqet lejohen vetëm drejt domenit të verifikuar të kompanisë; email-i dhe telefoni i kompanisë lejohen. Kur një mesazh i punëdhënësit duket si kërkesë për kontakt ("na dërgo numrin"), kërkuesi sheh poshtë tij: "Mos e ndaj numrin këtu. Përdor 'Ndaj identitetin' kur je gati."
- Filtri është shtytje, jo mur: kush do, e anashkalon ("zero katër katër…"). E themi hapur te dokumenti i privatësisë.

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
| C1 · Bisedat | `/bisedat` (rresht "Ftesat dhe bisedat" te Profili, me badge të vërtetë te tab-i Profili) | titull i madh; dy grupe: "Kërkesat" dhe "Bisedat"; rresht i listës iOS: inicialet e kompanisë në rreth neutral, emri + ✓, puna, ora, pikë e zezë/e bardhë për të palexuarat; gjendje bosh: "Kur një kompani të shkruan, e sheh këtu. Ti mbetesh anonim." |
| C2 · Biseda | `/bisedat/[id]` | koka e sistemit: kompania + puna si nëntitull; menyja ⋯ (Çka shohin · Ndaj identitetin · Raporto · Blloko · Fshi); shiriti "Je anonim · Dardania Soft të sheh si Kandidati #K27" (`karta2`, ikona e drynit) që zhduket pas zbulimit; flluskat: të miat me ngjyrën e tekstit si sfond, të tjerat `karta2`; mesazhet e sistemit në mes, të vogla; kompozitori me buton 44 pt; tastiera e trajtuar në Android (QA e gjeti si problem) |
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
| Analitika (`ngjarjet`) | vetëm numra: `biseda_nisur`, `mesazh_derguar`, `identiteti_ndare`, `biseda_raportuar`; kurrë tekst. Kërkon zgjerimin e check-ut te `ngjarjet` |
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
9. **Punëdhënësi pyet për të dhëna që e identifikojnë** ("cilin universitet?", "sa vjeç?"): app-i s'e ndalon dot; shiriti anonim i kujton kërkuesit që s'është i detyruar; raporto → `kerkese_kontakti` ose `diskriminim`.
10. **Screenshot pas zbulimit:** s'pengohet; paralajmërimi te C5 e thotë.
11. **Kërkuesi fshin llogarinë pas zbulimit:** kompania sheh "Llogaria u fshi"; kopja e identitetit zhduket në kaskadë.
12. **Kandidati s'është më në listë** (ra nën 60% ose 90 ditë) **por biseda ekziston:** biseda vazhdon; pseudonimi mbetet i ruajtur te `bisedat`.
13. **Përplasje pseudonimesh** brenda punës: shkronja shtesë (3.3).
14. **Gjuha:** app-i në shqip; mesazhet në çdo gjuhë; s'ka përkthim automatik.
15. **Punët e portaleve (KosovaJob) dhe punët private:** pa bisedë, sepse s'ka punëdhënës në platformë.
16. **Qendra:** s'ka bisedë në versionin e parë.
17. **Mysafiri:** "Pyet anonimisht" hap fletën "Krijo llogari".
18. **Llogaritë demo:** biseda demo me të dhëna të sajuara për Demo Day (PP25), kurrë me njerëz të vërtetë.

### 3.12 Varësitë e bisedës

PP02 (migrimi bazë) → PP04 (verifikimi) → PP06 (baza e bisedës) → PP07 (Realtime + push) dhe PP08 / PP09 (UI). Push-i kërkon edhe PP01 (APK me FCM). Fshirja e llogarisë (PP05) duhet para përdoruesve të vërtetë të bisedës. Dokumenti i privatësisë (PP20) duhet para se biseda të hapet për kompani të vërteta.

---

## 4 · Paketat e punës

Prefiksi **PP** (Plani i Plotë), që të mos përzihet me WP1–WP40 të "Planit Final". Pronarët: **Genti** = Genti me sesione Claude (ai jep po-në për migrime, deploy dhe push); **Edoniku**; **agjenti** = agjenti lokal (vetëm natën ose kur Claude s'ka përdorim, sipas rregullit të 28.11). Madhësia: S ≤ ½ ditë, M 1–2 ditë, L 3–5 ditë.

### Përmbledhja

| ID | Paketa | Pronari | Madh. | Kur |
|---|---|---|---|---|
| PP00a | Rregullimet e QA-së, pa rrezik | agjenti | S | 29.11–01.12 |
| PP00b | Rregullimet e QA-së, me logjikë | Genti | M | 29.11–02.12 |
| PP01 | APK-ja e parë + push në EAS | Genti | S | 30.11–02.12 |
| PP02 | Migrimi bazë i auth-it | Genti | S | 30.11 |
| PP03 | Konfirmimi me kod + harrova fjalëkalimin | Genti | M | 01–03.12 |
| PP04 | Verifikimi i organizatave | Genti | M | 02–04.12 |
| PP05 | Fshirja e llogarisë | Genti | M | 04–06.12 |
| PP06 | Biseda: baza, RLS, funksionet, testet | Genti | L | 04–09.12 |
| PP07 | Biseda: Realtime + push | Genti | M | 08–11.12 |
| PP08 | Biseda: ekranet e kërkuesit | Genti | L | 05–11.12 |
| PP09 | Biseda: ekranet e punëdhënësit | Genti | M | 10–13.12 |
| PP10 | Moderimi + ruajtja (pg_cron) | Genti | S | 11–13.12 |
| PP11 | Ftesat, pipeline, "U punësova" | Genti | L | 12–18.12 |
| PP12 | Aplikimet e mia | Genti (baza) + agjenti (UI) | M | 10–15.12 |
| PP13 | Sot: plani i ditës, pyetja e ditës, distinktivet | agjenti + Genti | M | 03–10.12 |
| PP14 | Simulimi Junior Developer + certifikata | Genti | L | 16–23.12 (nëse ka kohë) |
| PP15 | Qendra e karrierës (96–99, 102) + studenti i verifikuar | Genti | L | 15–22.12 |
| PP16 | Progresi (grafik) + raporti PDF | agjenti (grafik) + Genti (PDF) | M | 14–20.12 |
| PP17 | Cilësimet e plota | Genti + agjenti | S | 05–08.12 |
| PP18 | Mëso | Edoniku | M | sipas tij, para 23.12 |
| PP19 | Long-press + Punët e ruajtura | Edoniku | M | sipas tij |
| PP20 | Dokumentet ligjore + seksioni i bisedës | Edoniku | M | para 09.12 |
| PP21 | Faqja e produktit | Edoniku | M | para 30.12 |
| PP22 | Kërkimi + filtri i rolit te Punët | Edoniku | M | sipas tij |
| PP23 | Njohja: 8 familjet në onboarding | Genti | M | 07–10.12 |
| PP24 | Punëdhënësi: shpallja nga linku + kërkimi sipas rolit | Genti | M | 14–18.12 |
| PP25 | Gati për Demo Day | Genti | M | 31.12–12.01 |
| PP26 | Lustrimi + qasshmëria | agjenti | M | natën, gjatë gjithë kohës |

### Paketat një nga një

**PP00a · Rregullimet e QA-së, pa rrezik** (agjenti)
- Qëllimi: gabimet e vogla nga `qa-report-e82ce3c` që s'prekin të dhëna.
- Skedarët: `src/components/ui.tsx:122` (B2, kutia e ikonës në 130%), `src/lib/mesazhet.ts` dhe ekrani pa internet (B6), `src/app/cilesimet.tsx` (B7, vetëm teksti), `src/app/intervista/historiku.tsx` (B8), `src/app/intervista/index.tsx` (B9, gabimi pranë listës), ngjyra e tab bar-it dhe segmenteve në Android.
- Varësitë: asnjë. Gati kur: secili rast i rishikuar në emulator me screenshot; `tsc`, `expo lint`, `npm test` 0.
- B3 (`KartaPunes.tsx`) **s'është këtu**: i njëjti skedar me long-press-in e Edonikut; e merr Edoniku te PP19.

**PP00b · Rregullimet e QA-së, me logjikë** (Genti)
- Skedarët: `src/lib/kujtesat.ts` (B1, kanali i njoftimeve në Android), `src/lib/praktika.ts:155-169` (B4), `src/lib/punet.ts` vetëm `listoPunet` (B5, fshih `afati < sot`; Edoniku bën rebase), `src/components/Prekshme.tsx` (Reduce Motion), `KeyboardAvoidingView` në Android te `hyrja.tsx`, `pune/shto.tsx`, `intervista/[id].tsx`, `Share` që raporton sukses kur mbyllet.
- Gati kur: "Praktiko sot" ndizet në emulator; numri i praktikës përditësohet pas Back; asnjë punë e skaduar në listë.

**PP01 · APK-ja e parë + push në EAS** (Genti vetë, sekrete)
- Hapat te `docs/apk.md`; shto `EXPO_PUBLIC_SUPABASE_*` në mjedisin `preview` të EAS; ngarko çelësin FCM V1 në EAS; `extra.eas.projectId` te `app.json`.
- Gati kur: APK hapet në një Android të vërtetë, hyrja punon, `expo-doctor` s'ka gabime të reja (18/20 i njohur; `expo-asset` me po-në e Gentit).

**PP02 · Migrimi bazë i auth-it** (Genti)
- Skedarët: `supabase/migrations/20261130090000_hyrja_baza.sql` (nga `j6-hyrja-rls.sql`), `scripts/test-rls.mjs`, `ER-Diagram.md` (referenca).
- Gati kur: migrimi ekzekutohet dy herë pa gabim në Postgres lokal; live shënohet si i aplikuar pa u riekzekutuar; `test-rls` 34/34 (+ rastet e reja).

**PP03 · Konfirmimi me kod + harrova fjalëkalimin** (Genti)
- Skedarët: `src/app/hyrja.tsx`, `src/lib/hyrja.ts`, `src/lib/hyrja-offline.ts`, shablloni i email-it në Supabase (Genti), cilësimi "Confirm email".
- Varësitë: PP02. Gati kur: regjistrimi kërkon kodin; kodi i gabuar jep gabim shqip; "Harrova fjalëkalimin" punon në Expo Go dhe APK; llogaritë demo hyjnë si më parë.

**PP04 · Verifikimi i organizatave** (Genti)
- Skedarët: migrim i ri (`organizatat`, `profiles.organizata_id`, `organizata_e_verifikuar()`, `verifiko_organizaten()` vetëm `service_role`), ndryshim te `kandidatet_anonim()` dhe `numrat_e_pozitave()`, `hyrja.tsx` (numri i biznesit, domeni), `components/KreuIPunedhenesit.tsx` (gjendja "Në pritje të verifikimit"), `supabase/sql/verifikimi.sql`.
- Varësitë: PP02. Gati kur: punëdhënësi i ri s'sheh kandidatë derisa të verifikohet; testi SQL në transaksion që kthehet mbrapsht; llogaritë demo të verifikuara.

**PP05 · Fshirja e llogarisë** (Genti)
- Skedarët: `supabase/functions/fshi-llogarine/`, `src/lib/hyrja.ts` (`fshiLlogarine`), rreshti te `cilesimet.tsx` (përmes PP17), CV-të në Storage.
- Gati kur: pas fshirjes s'mbetet asnjë rresht i atij përdoruesi në asnjë tabelë (kontroll me SQL) dhe asnjë skedar në bucket.

**PP06 · Biseda: baza, RLS, funksionet, testet** (Genti, sesion Opus)
- Skedarët: `supabase/migrations/2026120xxxxxxx_bisedat.sql`, `supabase/functions/cv-e-zbuluar/`, `scripts/test-bisedat.mjs`, `src/lib/bisedat.ts` (vetëm tipet dhe thirrjet), `src/lib/bisedat-kontakti.ts` + `tests/bisedat-kontakti.test.mjs`.
- Varësitë: PP02, PP04. Gati kur: të gjitha rastet e 3.4 kalojnë në Postgres lokal dhe me çelësin publishable; një checker i veçantë (Opus) e rishikon RLS-në para po-së së Gentit.

**PP07 · Biseda: Realtime + push** (Genti)
- Skedarët: trigger-i i Broadcast në një migrim të vetin, `push_tokenat`, `supabase/functions/njofto-biseden/`, `src/lib/push.ts`, `src/lib/vecorite.ts` (`PUSH_NGA_SERVERI`), `useHapjaNgaNjoftimi` te `_layout.tsx`.
- Varësitë: PP06, PP01. Gati kur: dy telefona (APK) marrin mesazhin brenda 2 s; push me tekst të përgjithshëm; një përdorues i tretë s'abonohet dot në kanalin e tjetrit (test).

**PP08 · Biseda: ekranet e kërkuesit** (Genti)
- Skedarët: `src/app/bisedat/` (C1–C6), `src/components/biseda/*`, rreshti te `ProfiliIm.tsx`, butoni te `pune/[id].tsx`, regjistrimi i rrugëve te `_layout.tsx`.
- Varësitë: kontrata e `src/lib/bisedat.ts` nga PP06 (mund të nisë me të dhëna të sajuara pas 05.12). Gati kur: rrjedha e plotë në emulator në light dhe dark, 130%, pa internet; asnjë ngjyrë e fortë në ekran.

**PP09 · Biseda: ekranet e punëdhënësit** (Genti)
- Skedarët: `src/app/organizata/bisedat/`, `src/app/organizata/_layout.tsx` (tab-i i ri), `kandidati/[kodi].tsx`.
- Varësitë: PP08 (komponentët e përbashkët), PP06. Gati kur: rrjedha punëdhënës → kërkesë → pranim → bisedë → zbulim → "Shiko CV-në", me dy llogari demo.

**PP10 · Moderimi + ruajtja** (Genti)
- Skedarët: migrim me pg_cron (si `portalet_orari`), `supabase/sql/raportimet.sql`, funksioni i pezullimit.
- Gati kur: afatet e 3.10 të provuara në Postgres lokal me kohë të zhvendosur; një raportim i provuar nga fillimi te pezullimi.

**PP11 · Ftesat, pipeline, "U punësova"** (Genti)
- Ekranet 63 (ftesa me 3 orare + paga e detyrueshme), 69, 65, 70. Ftesa = mesazh `lloji = 'ftese'` në bisedë; pranimi hap C5; pipeline = gjendjet e bisedës te punëdhënësi (Ftuar · Pranuar · Ofertë · Punësuar).
- Varësitë: PP06, PP08, PP09. Gati kur: ftesa → pranim → zbulim → "Punësuar" → kërkuesi sheh ekranin 70.

**PP12 · Aplikimet e mia** (Genti për tabelën `aplikimet` + RLS; agjenti për listën)
- Ekrani 53, plus lidhja nga detajet e punës ("Aplikova") dhe nga PP11 (intervista e pranuar shtohet vetë).
- Gati kur: secili sheh vetëm aplikimet e veta (test RLS); gjendjet ndryshojnë me një prekje.

**PP13 · Sot: plani i ditës, pyetja e ditës, distinktivet** (agjenti për UI dhe bankën e pyetjeve në `src/data/`; Genti për rregullat e distinktivëve)
- Ekranet 41, 29, 56. Distinktivët vetëm për veprime të vërteta (intervistë e mbaruar, CV e analizuar, 7 ditë streak), sipas AGENTS.md. Pa XP të sajuar.
- Gati kur: Sot tregon 3 hapa nga boshllëku i vërtetë; pyetja e ditës mban streak-un.

**PP14 · Simulimi Junior Developer + certifikata** (Genti) · vetëm nëse PP06–PP11 janë gati para 16.12
- Ekranet 45, 46, 48. Tabela `simulimet`, Edge Function për vlerësimin (Zod, si `gati`).

**PP15 · Qendra e karrierës** (Genti)
- Ekranet 96, 97, 98 (vetëm grupe me k ≥ 5, si `numrat_e_pozitave`), 99 (postim vetëm te studentët e vet), 102, dhe 77 (studenti i verifikuar me kodin OTP në email-in `@umib.net`).
- Gati kur: qendra s'sheh asnjë student individualisht (test RLS).

**PP16 · Progresi + raporti PDF** (agjenti për grafikun nga leximet ekzistuese; Genti për PDF-në)
- Ekranet 30, 50. PDF-ja me `expo-print` (kontrollo pajtueshmërinë me SDK 58 para instalimit; instalimi me po-në e Gentit).

**PP17 · Cilësimet e plota** (Genti; rreshtat pa logjikë nga agjenti)
- Ekrani 40: pamja, njoftimet, privatësia, bisedat, dokumentet ligjore (lidhjet e Edonikut), fshi llogarinë. **Vetëm kjo paketë e prek `cilesimet.tsx`** pas PP00a; Edoniku i dërgon lidhjet, jo kod te ky skedar.

**PP18–PP22 · Paketat e Edonikut**
- PP18 Mëso (16, 42; WP16), PP19 long-press + Punët e ruajtura + QA B3 (09b, 36; #4, #5), PP20 dokumentet ligjore + seksioni i bisedës (84; #8), PP21 faqja e produktit (WP23), PP22 kërkimi + filtri i rolit (09, 54).
- Skedarët e tij: `src/app/(tabs)/pune/index.tsx`, `src/components/KartaPunes.tsx`, rrugët e reja të Mësos dhe të të ruajturave, `docs/` ligjore. Asnjë paketë PP tjetër s'i prek.
- Nëse Edoniku hesht deri 05.12 për PP20: Genti vendos (Plani Final kishte rrugën rezervë për WP18 më 01.12).

**PP23 · Njohja: 8 familjet** (Genti)
- Ekranet 02, 71, 85: onboarding me 8 familjet; `profiles.roli_synuar` zgjerohet (migrim). Koordinim me issue #7 të Edonikut (pyetjet).

**PP24 · Punëdhënësi: shpallja nga linku + kërkimi sipas rolit** (Genti)
- Ekranet 60, 62: `lexo-linkun` edhe për punëdhënësin; renditja sipas familjes pa shpallje (funksion i ri, i njëjti model anonimiteti).

**PP25 · Gati për Demo Day** (Genti)
- Të dhëna demo të sajuara (kompani, kandidatë, biseda), video, pitch-i, numrat nga `metrikat.sql`.

**PP26 · Lustrimi + qasshmëria** (agjenti, natën)
- Kartat e `kartat-lokale`: skeletonët në vend të spinner-ave, `Prekshme` te rreshtat, ngjyrat e ngurta (`gati/[id].tsx:652`, `KartaPunes.tsx:73` pas PP19), etiketat e qasshmërisë.

### Çka mund të ecë paralelisht (worktree të veçanta)

Skedarët e përbashkët që shkaktojnë përplasje: `src/app/_layout.tsx`, `src/app/(tabs)/_layout.tsx`, `src/app/organizata/_layout.tsx`, `src/lib/vecorite.ts`, `package.json`, `src/lib/hyrja.ts`, `cilesimet.tsx`. Rregulli: secila paketë shton rrugët në dosjen e vet; ndryshimi te `_layout.tsx` bëhet një commit i vogël në fund të paketës dhe integruesi e bashkon një nga një.

| Vala | Paralel (s'prekin të njëjtat skedarë) |
|---|---|
| A · 29.11–02.12 | PP00a · PP00b · PP01 · PP02→PP03 · Edoniku PP19/PP20/PP22 |
| B · 02–06.12 | PP04→PP05 (një sesion auth-i) · PP13 · PP17 · PP08 (me të dhëna të sajuara) |
| C · 06–13.12 | PP06→PP07 · PP08→PP09 · PP12 (pas PP06) · PP23 |
| D · 13–23.12 | PP10 · PP11 · PP15 · PP16 · PP24 · PP14 (nëse ka kohë) |

Kurrë dy sesione në të njëjtën kohë mbi migrime që prekin të njëjtin funksion (p.sh. PP04 dhe PP06 te `kandidatet_anonim()`): PP04 së pari.

### Të sigurta për agjentin lokal

Pa auth, RLS, migrime, Edge Functions apo sekrete: **PP00a, PP13 (UI + banka e pyetjeve), PP16 (vetëm grafiku), PP17 (rreshtat pa logjikë), PP26**, testet e funksioneve të pastra (`tests/bisedat-kontakti.test.mjs` pasi PP06 ta shkruajë funksionin), lista e PP12 pasi tabela të jetë live. **Kurrë:** PP02–PP07, PP10, PP11, PP14, PP15, PP24, PP25.

---

## 5 · Kalendari dhe çka nuk hyn

| Data | Çka |
|---|---|
| 29.11–01.12 | Vala A: QA, APK-ja e parë, migrimi bazë, konfirmimi me kod |
| **02.12** (J9, AI) | asgjë e re për kursin: CV, "A jam gati?" dhe intervista janë gati |
| 02–06.12 | Vala B: verifikimi, fshirja, Sot, Cilësimet; UI e bisedës me të dhëna të sajuara |
| 06–09.12 | baza e bisedës + checker-i + po-ja e Gentit për migrimin |
| **09.12** (J10, telefoni) | APK #2 me push; kamera, lokacioni, njoftimet janë gati |
| 09–15.12 | testimi me përdorues, java 1: rrjedha kryesore; biseda në beta me llogaritë e ekipit dhe 1–3 kompani të verifikuara, nëse pranojnë |
| **16.12** (J11) | testi i kursit (WP20) |
| 16–23.12 | java 2: ftesat + pipeline, qendra, progresi/PDF, aplikimet; simulimi vetëm nëse çdo gjë tjetër është gati |
| 24–27.12 | vetëm rregullime nga përdoruesit; **ngrirja e veçorive 27.12** |
| **30.12** | APK-ja përfundimtare |
| 31.12–12.01 | vetëm gabime, të dhëna demo, video, pitch |
| **13.01** | Demo Day |

### Çka hyn (realisht)

- Auth i fortë (kod me email, rivendosja, verifikimi, fshirja).
- **Biseda anonime e plotë:** zbulimi, Realtime, push në APK, raporto/blloko, kufijtë, fshirja.
- Ftesat me orare dhe pagë, pipeline, "U punësova": historia e plotë e dy anëve për Demo Day (kërkuesi bëhet gati → shfaqet anonim → kompania i shkruan → ai zbulohet kur do → punësohet).
- Sot me planin e ditës, pyetja e ditës, distinktivët e vërtetë; Aplikimet e mia; Cilësimet e plota; 8 familjet në onboarding.
- Qendra e karrierës bazë (96–99, 102) dhe studenti i verifikuar.
- Progresi dhe raporti PDF, nëse PP16 s'vonohet.
- Paketat e Edonikut, nëse ai i bën.

### Çka s'hyn deri 13.01 (thënë hapur)

Bordi ka 109 ekrane; sot 24 janë gati dhe 33 pjesërisht. Me 6 javë, një sesion rishikimi për çdo migrim dhe po-në e Gentit për çdo gjë live, **app-i i plotë i bordit s'përfundon para Demo Day-t.** Mbeten pas 13.01:

- Simulimet e tjera (47, 87–88, 95) dhe ndoshta edhe 46 (PP14 është "nëse ka kohë")
- Aftësitë e buta (103–109), anglishtja me STT (43), testi i gjuhës (49), testet e rolit (93)
- Renditja dhe sfidat (20, 68 e plotë), Lidhja (21), jashtë vendit (22, 94)
- Para-testi (64), simulimi i sponsorizuar (67), përmbledhja javore (92), pas punësimit (91)
- Dosja (51), pakoja e aplikimit (52), trendet (55), paga (79), vlerësimi i intervistës (80), faqja e kompanisë (81)
- Certifikata publike (78), dëshmitë e jashtme (76), fast-track (82)
- Pro dhe pagesat (83): Google Play s'jep llogari tregtari nga Kosova; duhet rrugë tjetër (faturë B2B ose ueb)
- Google / Apple / magic link / llogaria anonime (07), formatet e CV-së (75), raporti i semestrit (100), partnerët (101)

Rreziqet më të mëdha: (1) rishikimi i RLS-së së bisedës merr më shumë se 2 ditë; (2) Edoniku s'i bën PP18–PP22, sidomos dokumentet ligjore para se biseda të hapet për të tjerët; (3) push-i varet nga APK-ja dhe FCM; (4) përdorimi i Claude-it mbaron në mes të një paketë L.

---

## 6 · Vendimet që presin Gentin

1. **Ku jeton biseda te kërkuesi:** rresht te Profili me badge (si bordi 69, rekomandimi) apo tab i pestë.
2. **Verifikimi i kompanive me dorë nga ekipi** (numri i biznesit + domeni, brenda 1 dite) për testimin: po / jo.
3. **Biseda në testimin 09–23.12** me kompani të vërteta apo vetëm me llogaritë e ekipit deri 30.12.
4. **Lista "s'hyn"** më lart: e pranon, apo diçka prej saj ka përparësi mbi PP14–PP16.
5. **Rregulli i kontakteve te kërkuesi:** paralajmërim + lejim (rekomandimi) apo bllokim i plotë para zbulimit.
