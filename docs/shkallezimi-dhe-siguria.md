# Shkallëzimi dhe siguria: çka ndodh kur vijnë shumë përdorues

Auditim më 10.12.2026, para listimit në Google Play. Pyetja e Gentit: "nëse vijnë shumë përdorues: siguria, të dhënat, rrjedhjet, sulmet, shumë kërkesa; a kemi rezerva dhe mbështetje? Mirëmbajtja dhe shkallëzimi."

Si u bë: kodi te `main` (634ec17), kontrolle vetëm për lexim te projekti live `mlnfamjdkmyszvxxhddr` (advisor-ët e Supabase, SQL vetëm `select`, lista e funksioneve dhe migrimeve) dhe çmimet live nga faqet e ofruesve më 10.12. Asgjë s'u ndryshua live. Lidhjet janë në fund ("Burimet").

Përmbledhja në tri fjali:

- **Siguria e të dhënave është e mirë**: RLS në çdo tabelë, bucket-et private, çdo funksion e kontrollon vetë thirrësin, fshirja e llogarisë fshin edhe skedarët.
- **Rreziku më i madh është privatësia te rezerva falas**: kur mbaron buxheti i Haiku-së, CV-të dhe përgjigjet shkojnë te Gemini falas, ku Google i përdor të dhënat dhe njerëzit mund t'i lexojnë.
- **Gjërat që prishen të parat janë email-i, zëri dhe buxheti ditor**, jo databaza.

---

## 1. Siguria dhe rrjedhjet

### 1.1 Çka u kontrollua dhe çka gjeta

| Fusha | Gjendja | Prova |
|---|---|---|
| RLS në tabela | ✅ 41 nga 41 tabela në `public` kanë RLS; `anon` s'lexon asnjë drejtpërdrejt | SQL te `pg_class` (10.12) |
| Tabela pa politika | ✅ 20 tabela (p.sh. `perdorimi_ai`, `cv_ai_thirrjet`, `intervista_zeri`, `raportimet`) s'kanë asnjë politikë: app-i s'i lexon fare, vetëm çelësi sekret | advisor `rls_enabled_no_policy` (INFO) |
| Funksionet SECURITY DEFINER | ✅ 40 i thërret `authenticated`, asnjë `anon`; të gjitha me `search_path=""` dhe me kontroll të thirrësit (`auth.uid()`, `ana_ime_ne_ftese`, `organizata_ime_e_verifikuar`) | advisor `0029` (WARN, i pritur) + SQL te `pg_proc` |
| Bucket-et | ✅ `cv`, `fotot`, `dokumentet` private, rruga `{user_id}/…`, madhësi dhe MIME të kufizuara | `storage.buckets`, 10 politika te `storage.objects` |
| Bucket publik | ⚠️ `email` është publik (PNG, 100 KB, 0 skedarë): për logon e email-it. S'ka politikë shkrimi, pra vetëm serveri shkruan. OK | `storage.buckets` |
| Edge Functions | ✅ të 12 janë `verify_jwt: false`, por secili kontrollon vetë: 8 me JWT (`auth.getUser`), 3 me sekret në header (`portalet`, `dergo-njoftim`, `meso-katalogu`), `fshi-llogarine` me JWT | `_shared/thirresi.ts:83`, `portalet/index.ts:388`, `dergo-njoftim/dergimi.ts:172`, `meso-katalogu/index.ts:143`, `fshi-llogarine/index.ts:42` |
| SSRF te `lexo-linkun` | ✅ vetëm https dhe porti 443, DNS → vetëm IP publike edhe pas çdo ridrejtimi, 8 s, 1 MB. Mbetet DNS rebinding (i njohur, rrezik i ulët) | `lexo-linkun/linku.ts:143`, `faqja.ts:79` |
| Prompt injection | ✅ CV-ja dhe shpallja trajtohen si të dhëna, jo udhëzime; dalja kontrollohet me skema Zod | `cv-review/prompt.ts:85`, `portalet/kerkesat.ts:80` (e përdor edhe `lexo-linkun/ai.ts:7`), `_shared/intervista-ai.ts:622` |
| Sekretet në repo | ✅ asnjë çelës i vërtetë: kërkova `sk-ant-`, `sb_secret_`, `gsk_`, `AIza` në `HEAD` dhe në historinë e git-it; vetëm vlera testi (`sb_secret_prove`) | `git grep`, `git log -S` |
| Sekretet në app | ✅ app-i merr vetëm URL-në dhe çelësin publik | `src/lib/supabase.ts:9-10` |
| Llogaritë demo | ⚠️ `EXPO_PUBLIC_DEMO_*_PASSWORD` futen në bundle nëse vendosen në një build. Sot EAS `preview` s'i ka. Mos i vendos kurrë në `production` | `.env.example` |
| Fshirja e llogarisë | ✅ fshin skedarët te `cv`, `fotot`, `dokumentet`, pastaj përdoruesin; 26 tabela kanë `on delete cascade`, `perdorimi_ai` dhe `raportimet` bëhen anonime (`set null`) | `fshi-llogarine/logjika.ts:100`, `index.ts:58`, SQL te `pg_constraint` |
| Log-et | ✅ asnjë CV, email apo përgjigje AI në log; vetëm emra hapash, statuse HTTP dhe numra | `grep console.*` te `supabase/functions` |
| Fjalëkalimet e rrjedhura | ❌ mbrojtja HaveIBeenPwned është e fikur | advisor `auth_leaked_password_protection` (WARN) |
| CORS | ℹ️ `Access-Control-Allow-Origin: *`; s'ka rëndësi për app mobil, sepse çdo thirrje kërkon JWT | `_shared/thirresi.ts:11` |

### 1.2 Rreziku kryesor: rezerva falas e Gemini-t

- Buxheti i Haiku-së: €2 në ditë, €60 në muaj (`_shared/buxheti.ts:43-44`). Kur mbaron, ose kur Anthropic dështon, thirrja shkon pa zë te zinxhiri falas Groq → Gemini (`_shared/llm.ts:99-105`). PDF-ja e CV-së shkon direkt te Gemini, sepse Groq s'lexon PDF.
- Kushtet e Gemini API për shërbimet pa pagesë: Google i përdor kërkesat dhe përgjigjet "për të përmirësuar produktet", dhe "rishikuesit njerëzorë mund t'i lexojnë". Edhe kodi e thotë: `_shared/llm.ts:17`.
- Kushtet thonë edhe: për përdorues në EEA, Zvicër ose Mbretërinë e Bashkuar lejohen **vetëm shërbimet me pagesë**. Ne kemi intervista në gjermanisht dhe 1,337 punë aktive në Gjermani (`punet.vendi = 'Gjermani'`), pra presim përdorues atje.
- Ka ndodhur tashmë: `perdorimi_ai` ka 8 thirrje `cv-review` te Gemini (2 ok, 6 gabim) dhe 41 thirrje TTS te Gemini falas.
- Edhe zëri i intervistuesit (TTS) shkon te Gemini falas. Teksti i pyetjeve pasuese mund të përmendë përgjigjet e përdoruesit.

**Vendimi që duhet:** asnjë e dhënë përdoruesi te Gemini falas. Ose Gemini me pagesë (Tier 1 = $5 parapagim), ose rezerva vetëm Groq (s'ruan kërkesat si parazgjedhje; ruan deri në 30 ditë vetëm për abuzim) dhe për PDF një mesazh "provo pas pak".

---

## 2. Abuzimi dhe shumë kërkesa

### 2.1 Kufijtë që kemi

| Funksioni | Kufiri për përdorues | Ku |
|---|---|---|
| `cv-review` | 5 në 24 orë | `cv-review/index.ts:38` |
| `cv-create` | 5 në 24 orë | `cv-create/index.ts:29` |
| `gati` | 10 në 24 orë (+ kesh 24 orë) | `gati/index.ts:26` |
| `lexo-linkun` | 10 në 24 orë (+ kesh 7 ditë) | `lexo-linkun/index.ts:28` |
| Intervista | 3 të reja në 24 orë; çdo kthesë vetëm për pyetjen aktuale; raporti idempotent | `_shared/intervista-ai.ts:24`, `_shared/intervista-kthesa.ts:151`, `intervista-raporti/index.ts:84` |
| Zëri | 30 minuta në 24 orë, përgjigje deri në 90 s | `_shared/zeri.ts:18` |
| Buxheti global | €2/ditë, €60/muaj, pastaj zinxhiri falas | `_shared/buxheti.ts:43-44` |
| Regjistrimi (Supabase Auth) | 30 kërkesa në 5 minuta për IP | rate limits të Auth-it |

### 2.2 Çka mungon

- **Kufi sipas IP-së te funksionet**: s'ka. Kufijtë janë për llogari.
- **Konfirmimi i email-it**: i fikur (konfigurimi i Auth-it, lexuar 10.12 nga sesioni `reset-fjalekalimi`). Regjistrimi jep sesion menjëherë.
- **CAPTCHA**: s'ka. Supabase mbështet hCaptcha dhe Cloudflare Turnstile.
- **Email-i**: s'ka SMTP tonin. Dërguesi i Supabase-it u dërgon vetëm anëtarëve të ekipit, 2 email në orë për gjithë projektin. Prandaj rivendosja e fjalëkalimit s'arrin te përdoruesit e vërtetë.

### 2.3 Çka ndodh kur dikush i skripton funksionet tona

1. Krijon llogari pa email të vërtetë dhe pa CAPTCHA: deri në 360 në orë nga një IP.
2. Çdo llogari merr kufijtë e plotë. Maksimumi për llogari në ditë ≈ $0.12 te Haiku (llogaritur nga kostot e matura më poshtë).
3. Me ~20 llogari, buxheti €2 mbaron brenda minutave.
4. **Paratë janë të mbrojtura** (buxheti s'kalohet), por **gjithë përdoruesit e tjerë** kalojnë te zinxhiri falas deri në mesnatë UTC: cilësi më e dobët dhe të dhëna te Gemini falas (pika 1.2).

Pra buxheti e kthen një sulm parash në një ndërprerje cilësie dhe privatësie. Zgjidhja: CAPTCHA + konfirmim email-i + rezervë pa Gemini falas.

---

## 3. Ofruesit: kufijtë, rezervat dhe kostot

### 3.1 Kostot e matura (`perdorimi_ai`, 28.11–10.12)

| Thirrja | Thirrje | Kosto mesatare | Kohë mesatare |
|---|---|---|---|
| `cv-review` (Haiku, 3–4 pjesë paralele) | 19 | $0.0023 për pjesë ≈ $0.01 për CV | 15 s |
| `intervista-kthesa` (Haiku) | 31 | $0.0009 | 3.1 s |
| `intervista-raporti` (Haiku) | 4 | $0.0021 | 18 s |
| `gati` (Haiku) | 3 | $0.0018 | 17 s |
| `portalet` (Haiku, kërkesat e shpalljeve) | 159 | $0.0006 | 4.7 s |
| STT Groq | 33 | 22.6 s audio për përgjigje | 0.4 s |

Totali që nga 28.11: **$0.20** për 394 thirrje. Një intervistë me 6 pyetje ≈ $0.01 te Haiku + ~2.3 minuta audio te Groq ($0.004).

**Supozim për planifikim:** një përdorues aktiv në muaj = 2 CV + 4 intervista + 5 "A jam gati?" ≈ **$0.07**.

### 3.2 Çdo ofrues

| Ofruesi | Sot | Kur dështon, përdoruesi sheh | Kufiri live | Çmimi live |
|---|---|---|---|---|
| Anthropic, Haiku 5.5 | me pagesë, buxhet €2/€60 | asgjë: kalon te zinxhiri falas | niveli Start: 4,000 RPM, kufi $500/muaj | $0.10 / $0.50 për 1M tokena hyrje / dalje (batch −50%) |
| Groq, `whisper-large-v3` (STT) | falas | "S'u dëgjua", vazhdon me shkrim | Developer: 20 RPM, 7,200 s audio/orë, 28,800 s/ditë. Kufijtë e planit Free s'u shfaqën | $0.111 / orë audio (`-turbo` $0.04) |
| Groq, `gpt-oss-120b` (rezerva e tekstit) | falas | asgjë (rezervë) | 1K RPD, 200K tokena/ditë (`_shared/llm.ts:12`) | $0.33 / $0.71 për 1M tokena |
| Gemini TTS (`gemini-3.8-flash-tts` + 2 të tjerë) | falas | zëri i telefonit (`expo-speech`) | falas: 3 RPM për model, 10 në ditë për 3.8 Flash TTS (`_shared/zeri-rrotullimi.ts:27`), për **gjithë përdoruesit** | falas: $0; me pagesë (deri 31.12.2026): flash-lite-tts $0.50 tekst / $6.00 audio për 1M tokena; nga 01.01.2027 dyfish (*) |
| Azure Speech (TTS) | **s'punon**: migrimi `zeri_azure` s'është aplikuar (s'ka `zeri_azure_rezervo` live; 0 thirrje Azure) | – | F0 falas: 0.5M shkronja/muaj; kodi ndalon te 480K (`_shared/zeri-azure.ts:24`) | S0: çmimi s'u shfaq në faqe (UNKNOWN) |
| Zëri i telefonit (`expo-speech`) | rezerva e fundit | zë robotik; shqipja varet nga telefoni | pa kufi | falas |

(*) Rreshtat e TTS-së te faqja e çmimeve të Gemini-t u lexuan nga një përmbledhje e faqes, jo fjalë për fjalë. Kontrolloji para blerjes.

### 3.3 Çka të blejmë ose ndryshojmë

| Përdorues aktivë | Anthropic | Zëri (TTS) | STT (Groq) | Gemini |
|---|---|---|---|---|
| **100** | ~$7/muaj: brenda buxhetit €60 | Azure F0 (aplikoje migrimin + çelësin): ~0.5M shkronja falas; Gemini falas s'mjafton as për 3 intervista me zë në ditë | ~$2/muaj; kalo në planin Developer (me pagesë sipas përdorimit) | Tier 1 ($5 parapagim) ose hiqe nga rezerva |
| **1,000** | ~$70/muaj: ngri `AI_BUXHETI_MUJOR_EUR` në ~€100 dhe ditorin në ~€6 | Azure F0 mbaron: S0 me pagesë ose Gemini Tier 1 | ~$15/muaj; 28,800 s/ditë ≈ 200 intervista me zë në ditë | Tier 1, kufi $250 |
| **10,000** | ~$700/muaj: mbi kufirin $500 të nivelit Start; duhet niveli Build (kufi $1,000) | me pagesë; mat koston me `perdorimi_ai` pas javës së parë | ~$170/muaj; kërko kufij më të lartë | Tier 2 ($100 gjithsej) |

Shifrat për përdorues janë vlerësime nga supozimi $0.07 në muaj. Matja reale do t'i ndryshojë.

---

## 4. Kapaciteti i Supabase-it

### 4.1 Plani dhe përdorimi sot

Organizata "Voca" është në planin **Free**. Projekti: eu-central-1 (Frankfurt), Postgres 17.

| Burimi | Përdorur sot | Free | Pro ($25/muaj) |
|---|---|---|---|
| Databaza | 27 MB | 500 MB | 8 GB, pastaj $0.125/GB |
| Storage | ~2.1 MB (10 PDF) | 1 GB | 100 GB |
| Egress | (s'u mat) | 5 GB | 250 GB, pastaj $0.09/GB |
| MAU | 47 llogari | 50,000 | 100,000 |
| Edge Functions | 12 funksione | 500,000 thirrje/muaj | 2M, pastaj $2 për 1M |
| Backup | **asnjë** | s'përfshihet | çdo ditë, 7 ditë; PITR +$100/muaj |
| Pauzimi | – | pas 1 jave pa aktivitet | s'pauzohet |

Kufijtë e Edge Functions: CPU 2 s, memorie 256 MB, kohë 150 s (Free) / 400 s (Pro). `cv-review` zgjat 15 s mesatarisht: brenda kufirit.

### 4.2 Pyetjet e nxehta

- **Lista e punëve s'ka faqe.** `listoPunet` lexon çdo punë aktive me `pershkrimi` dhe `kerkesat` (`src/lib/punet.ts:145`). Lista e Kosovës (680 punë) = **777 KB JSON** për një hapje; Gjermania (1,337 punë) = 995 KB.
- **Gjermania kalon 1,000 rreshta.** Supabase e kufizon parazgjedhjen e API-së te 1,000 rreshta për kërkesë (kontrollo "Max rows" te API settings). Nëse s'është ndryshuar, lista e Gjermanisë pritet në heshtje.
- **Egress:** 100 përdorues në ditë × 3 hapje × 777 KB ≈ 7 GB në muaj pa kompresim, mbi 5 GB të Free-së. Me gzip del më pak (s'u mat). Faqet (20–50 punë) dhe pa `pershkrimi` në listë e zgjidhin.
- **RLS:** 35 politika e llogarisin `auth.uid()` për çdo rresht (advisor `auth_rls_initplan`). Zgjidhja: `(select auth.uid())`. `punet` ka dy politika INSERT për `authenticated` (`multiple_permissive_policies`).
- **Indekset:** 22 indekse "të papërdorura" (advisor `unused_index`). Me kaq pak trafik kjo s'thotë asgjë; mos i fshi tani.

### 4.3 Cron dhe portalet

21 punë në `pg_cron`: 11 portale çdo natë (02:40–05:16 UTC), 3 katalogë Mëso çdo të hënë, njoftimet dhe pastrimet. Portalet kushtojnë ~$0.0006 për shpallje te Haiku; ngarkesa s'varet nga numri i përdoruesve. Groq ka kthyer 9 herë 429 te `portalet`: zinxhiri falas mbushet edhe nga cron-i.

### 4.4 Kur kalojmë në Pro

**Para lansimit**, për backup-in: sot një gabim në një migrim ose një fshirje e gabuar s'ka kthim. Pro kushton $25/muaj (me $10 kredit për kompjutimin). Pa Pro, minimumi: `supabase db dump` një herë në javë në një vend privat (skedarët e Storage-it s'janë brenda).

---

## 5. Besueshmëria dhe mbështetja

| Fusha | Gjendja | Çka duhet |
|---|---|---|
| Crash-et në app | ❌ s'ka raportim; s'ka `ErrorBoundary` te `src/app` | Sentry Developer (falas, 5,000 gabime/muaj) ose Expo Observe (Errors vetëm nga Starter $19); Android vitals te Play Console pas publikimit |
| Gabimet e serverit | ⚠️ vetëm `perdorimi_ai` dhe log-et 1 ditë (Free) | pyetjet te `supabase/sql/perdorimi.sql` çdo javë |
| Alarmet | ❌ s'ka | një provë e jashtme çdo 15 min ndaj një funksioni të lehtë (më vonë) |
| Backup | ❌ asnjë (Free) | Pro ose dump javor (pika 4.4) |
| OTA | ⚠️ kanalet `preview` dhe `production` ekzistojnë (`eas.json`), por `runtimeVersion.policy = sdkVersion` (`app.json`): një modul native i ri pa SDK të re i shkon APK-së së vjetër dhe e rrëzon | `policy: "fingerprint"`; publiko me `eas update --rollout-percentage=10`; kthim me `eas update:rollback` |
| Plani i EAS-it | Free: 1,000 MAU për përditësime, pa mundësi për më shumë | Starter $19/muaj: 3,000 MAU, pastaj $0.005/MAU |
| Play | ⚠️ llogari personale: test i mbyllur me 12 testues, 14 ditë rresht, para prodhimit | pastaj publikim me përqindje (staged rollout) |
| "Raporto" | ✅ për tekstin e AI-së (`src/app/raporto.tsx`, kërkesë e Play-it) | – |
| Kontakti i mbështetjes | ❌ asnjë email apo "Na shkruaj" në app | një email mbështetjeje te Cilësimet dhe te faqja e Play-it |
| AI s'punon | ⚠️ çdo funksion kthen një fjali në shqip; s'ka shirit të përbashkët "AI-ja s'punon tani" | një flamur `statusi` që app-i e lexon në fillim (më vonë) |

---

## 6. Privatësia dhe ligji për Play

### 6.1 Çka kërkon Play

- **Fshirja e llogarisë:** rrugë brenda app-it ✅ (`FshiLlogarine`) dhe **lidhje web** ❌. `docs/ligjore/fshi-llogarine.html` ka ende `[EMAIL]`, `[EMRI I ZHVILLUESIT]`, `[DATA]`, `[AFATI]` dhe s'është online.
- **Politika e privatësisë:** `docs/ligjore/privatesia.html` ka `[EMAIL]`, `[EMRI I ZHVILLUESIT]`, `[DATA]`, s'është online dhe app-i s'ka lidhje drejt saj.
- **Data safety:** përgjigjet më poshtë.

### 6.2 Përgjigjet për Data safety (propozim)

| Lloji i të dhënave | Mblidhet | Pse | Shënim |
|---|---|---|---|
| Emri, email-i | Po | llogaria | e detyrueshme |
| Skedarë dhe dokumente (CV, Dosja) | Po | analiza, ruajtja | opsionale; fshihet nga përdoruesi |
| Foto (profili) | Po | profili | opsionale |
| Audio (përgjigjet me zë) | Po, përpunim i përkohshëm | kthim në tekst | s'ruhet (`app.json`, leja e mikrofonit) |
| Vendndodhja | Jo | – | koordinatat s'dërgohen (`app.json`, leja e vendndodhjes) |
| Kamera | Jo | – | përpunohet në telefon |
| Aktiviteti në app | Po | analitikë (`ngjarjet`) | – |
| ID e pajisjes (token push) | Po | njoftimet | `pajisjet` |

Ndarje me palë të treta: **Jo**, nëse ofruesit (Supabase, Anthropic, Groq, Google, Microsoft, Expo) trajtohen si përpunues për ne. Kjo vlen vetëm nëse s'i përdorin të dhënat për veten: Gemini falas e prish këtë (pika 1.2). Enkriptim gjatë transferimit: Po. Fshirje me kërkesë: Po.

### 6.3 Mbajtja e të dhënave

`docs/ligjore/te-dhenat.md` ka ende shumë `UNKNOWN`. Propozim për t'u vendosur dhe shkruar te politika:

- Audio: s'ruhet kurrë (ashtu si sot).
- CV, intervistat, "A jam gati?": derisa përdoruesi i fshin ose fshin llogarinë; llogari pa hyrje 24 muaj → email paralajmërimi, pastaj fshirje.
- `ngjarjet`, `perdorimi_ai`: 12 muaj, pastaj fshirje me cron.
- Njoftimet 60 ditë, raportimet 90 ditë (si sot).

### 6.4 Ligji

- **GDPR** vlen për përdoruesit në BE (presim nga Gjermania). Supabase është në Frankfurt ✅; Anthropic, Groq (bucket-e GCP në SHBA) dhe Google janë jashtë BE-së: duhen përmendur te politika.
- **Kosova:** Ligji për Mbrojtjen e të Dhënave Personale (Nr. 06/L-082) dhe Agjencia për Informim dhe Privatësi. Kontrollo tekstin zyrtar para listimit; ky dokument s'e citon fjalë për fjalë.
- **Kamera dhe mikrofoni:** tekstet e lejeve janë të qarta dhe në shqip (`app.json`, plugin-at `expo-audio`, `expo-camera`). ✅

---

## 7. Mirëmbajtja

| Fusha | Gjendja | Çka duhet |
|---|---|---|
| CI | ❌ s'ka `.github/`; testet ekzistojnë (`npm run test:node`, `test:deno`) por s'nisin vetë | GitHub Actions në çdo PR: `npx tsc --noEmit`, `npx expo lint`, `npm run test:node` |
| Deploy i funksioneve | ⚠️ 4 funksione live (`intervista-*`) janë deploy-uar nga worktree-ja `integrimi-0512`, jo nga `main`; s'dihet nëse live = `main` | deploy vetëm nga `main`, me një skript që shkruan hash-in |
| Migrimet | ⚠️ 40 skedarë te repo, 37 në historinë live, me numra versionesh të tjerë (data e aplikimit); `zeri_azure` s'është aplikuar; `punet` dhe `email_publik` u aplikuan me dorë | riparo historinë (`supabase migration repair`) që `supabase db push` të mos i rinisë |
| Varësitë | Expo SDK 58, RN 0.88 | çdo muaj `npx expo-doctor` dhe `npx expo install --check`; SDK e re vetëm me PR të vetin |

### 7.1 Kush çka (propozim)

| Fusha | Pronari | Rezerva |
|---|---|---|
| Backend, funksionet, AI, buxheti | Genti | Edonik |
| Punët: kërkimi, filtrat, lista | Edonik | Genti |
| Supabase (plani, backup, Auth, SMTP) | Genti | – |
| Play Console, OTA, publikimet | Genti | Edonik |
| Përgjigjet te "Raporto" dhe email-i i mbështetjes | të dy, me radhë javore | – |

### 7.2 Lista javore (15 minuta, e hënë)

1. `supabase/sql/perdorimi.sql`: shpenzimi i javës, kufijtë e goditur, gabimet sipas ofruesit.
2. Raportimet e reja te `raportimet_ai` dhe `raportimet`.
3. Crash-et (Sentry ose Play vitals).
4. Advisor-ët e sigurisë: asnjë e re WARN.
5. Kotat: Groq 429, Gemini 429, buxheti "dita".

### 7.3 Lista mujore

1. Madhësia e DB-së dhe e Storage-it kundër kufijve.
2. `npx expo-doctor`, varësitë.
3. Çmimet e ofruesve (ndryshojnë: Gemini dyfishohet më 01.01.2027).
4. Prova e kthimit të një backup-i (pasi të kemi Pro).
5. Fshirja e një llogarie testi nga fillimi në fund.

---

## 8. Top 10: renditur sipas rrezikut × punës

Secila është një PR ose një detyrë e vetme.

### Para lansimit

1. **Asnjë e dhënë përdoruesi te Gemini falas.** Hiq Gemini-n nga rezerva për CV-në dhe intervistën (`_shared/llm.ts:99-105`), ose aktivizo Gemini Tier 1 ($5). PDF pa rezervë → "Provo pas pak". *PR i vogël.*
2. **SMTP yni + konfirmimi i email-it.** Brevo/Gmail te Auth → SMTP, ngri kufirin e email-eve, ndiz "Confirm email". *Detyrë në Dashboard, pa kod.*
3. **CAPTCHA në regjistrim** (Turnstile ose hCaptcha te Supabase Auth + fusha te `src/lib/hyrja.ts`). *PR i vogël.*
4. **Faqet ligjore online**: plotëso `privatesia.html` dhe `fshi-llogarine.html`, publikoji, shto lidhjet dhe email-in e mbështetjes te Cilësimet. *PR i vogël + hosting.*
5. **Backup**: kalo në Pro ($25/muaj) ose dump javor. *Vendim + detyrë.*
6. **Zëri për më shumë se 2 njerëz**: apliko `20261125122000_zeri_azure.sql`, vendos çelësin Azure F0. *Detyrë + provë.*
7. **Raportimi i crash-eve**: Sentry (paketa duhet miratuar nga Genti) + `ErrorBoundary` te `src/app/_layout.tsx`. *PR i vogël.*

### Muaji i parë

8. **OTA i sigurt**: `runtimeVersion.policy = "fingerprint"`, publikim me `--rollout-percentage`, rregulla e kthimit te `docs/apk.md`. *PR i vogël.*
9. **Punët me faqe**: `range()` 30 në një kohë, pa `pershkrimi` në listë; rregullon edhe kufirin 1,000 te Gjermania dhe egress-in. *PR mesatar (Edonik).*
10. **CI në çdo PR**: tsc + lint + `test:node`. *PR i vogël.*

### Më vonë

- `(select auth.uid())` te 35 politikat RLS.
- Riparimi i historisë së migrimeve; deploy vetëm nga `main`.
- Mbrojtja e fjalëkalimeve të rrjedhura (Auth → Password security, nëse plani e lejon).
- Niveli Build te Anthropic kur shpenzimi i afrohet $500/muaj.
- Flamuri `statusi` për "AI-ja s'punon tani".
- Kufi sipas IP-së te funksionet e AI-së.

---

## 9. Çka prishet e para

Me radhë, sipas asaj që shpenzohet më shpejt:

1. **Email-i (tashmë i prishur).** Dërguesi i Supabase-it s'u dërgon përdoruesve jashtë ekipit. Rivendosja e fjalëkalimit s'arrin. Ndodh me përdoruesin e parë të vërtetë që harron fjalëkalimin.
2. **Zëri i intervistuesit, me 2–3 intervista me zë në ditë.** Gemini falas: 10 në ditë për modelin kryesor, 3 në minutë për çdo model, për gjithë app-in. Pastaj zëri i telefonit. S'prish asgjë, por intervista tingëllon robotike.
3. **Buxheti ditor €2, me ~100–200 përdorues aktivë në ditë ose me një bot me ~20 llogari.** Pastaj gjithë përdoruesit kalojnë te rezerva falas deri në mesnatë UTC: privatësi (Gemini) dhe kufij të tjerë (Groq 1K kërkesa në ditë).
4. **Egress 5 GB, me ~100 përdorues në ditë**, për shkak të listës së punëve prej 777 KB.
5. **STT i Groq-ut, me ~200 intervista me zë në ditë** (28,800 s audio në ditë).
6. **Databaza 500 MB**, pas disa muajsh me ~1,000 përdorues.

Databaza, RLS-i dhe Edge Functions s'janë problemi i parë. Problemi i parë janë shërbimet falas që i ndajnë të gjithë përdoruesit.

---

## Burimet (lexuar më 10.12.2026)

Çmimet dhe kufijtë:

- Anthropic, çmimet: https://platform.claude.com/docs/en/about-claude/pricing
- Anthropic, kufijtë dhe nivelet: https://platform.claude.com/docs/en/api/rate-limits
- Groq, çmimi i Whisper dhe i modeleve: https://console.groq.com/docs/speech-to-text dhe https://console.groq.com/docs/models
- Groq, kufijtë: https://console.groq.com/docs/rate-limits
- Groq, të dhënat: https://console.groq.com/docs/your-data
- Gemini, çmimet: https://aistudio.google.com/docs/pricing
- Gemini, kufijtë dhe nivelet: https://aistudio.google.com/docs/rate-limits
- Gemini, kushtet (shërbimet pa pagesë, EEA): https://aistudio.google.com/docs/terms
- Azure Speech: https://azure.microsoft.com/en-us/pricing/details/cognitive-services/speech-services/
- Supabase, planet: https://supabase.com/pricing
- Supabase, kufijtë e Edge Functions: https://supabase.com/docs/guides/functions/limits
- Supabase, kufijtë e Auth-it: https://supabase.com/docs/guides/auth/rate-limits
- Supabase, CAPTCHA: https://supabase.com/docs/guides/auth/auth-captcha
- Expo, planet: https://expo.dev/pricing
- Expo, rollout dhe rollback: https://docs.expo.dev/eas-update/rollouts/ dhe https://docs.expo.dev/eas/cli/
- Sentry: https://sentry.io/pricing/
- Play, fshirja e llogarisë: https://support.google.com/googleplay/android-developer/answer/13327111
- Play, testimi për llogaritë personale: https://support.google.com/googleplay/android-developer/answer/14151465

Kontrollet live (vetëm lexim): `get_advisors` (siguria, performanca), `list_edge_functions`, `list_migrations`, SQL te `pg_class`, `pg_policies`, `pg_proc`, `pg_constraint`, `storage.buckets`, `cron.job`, `perdorimi_ai`, `auth.users` (vetëm numra).
