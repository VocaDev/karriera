# Bordi → aplikacioni · harta e besnikërisë · 30.11.2026

**Vendimi i Gentit (30.11):** "Make the board the app. Everything in the board is in the app."
**Burimi i së vërtetës:** `design/karriera-ui.html`, drejtimi **dir-d · Gjurmimi**, i çelët dhe i errët.
**Kufiri:** kromi i sistemit mbetet native (NativeTabs, Stack me titull të madh, formSheet, Switch, segmented control, Link.Menu), siç e thotë vetë bordi te seksioni "Në app këto janë komponentët e vërtetë të sistemit". Gjithçka brenda tij ndjek bordin.
**Baza e analizës:** `main` @ `55a797e`, 110 korniza të bordit (lexuar në shfletues, light + dark), screenshot-et e iPhone-it të 30.11 dhe kodi në `src/`. Ndërtimi bëhet mbi `claude/nata5-3011`; dallimet që i ndryshon ajo degë rishikohen kur të vijë.

Shkurtesat: **L** = layout, **N** = ngjyra, **T** = tipografia, **K** = komponentët, **M** = mungon në app.

---

## 0 · Themeli (tokenat dhe komponentët e përbashkët)

Vlerat e bordit (dir-d) kundrejt `src/lib/tema.ts` dhe `src/components/ui.tsx`:

| Çka | Bordi (dir-d) | App sot | Veprimi |
|---|---|---|---|
| Ngjyrat light | bg `#F5F5F4`, surface `#FFF`, surface2 `#EEEDEB`, text `#141414`, muted `#75726D`, line `#E4E2DE`, accent `#F2611D`, accent-soft `#FDE8DA`, ok `#1E9E5A`, warn `#C77700`, bad `#D93A2B` | të njëjtat, përveç `zbehur #66635E`, `ok #157A45`, `kujdes #8A5300`, `keq #C22F1F` (korrigjime AA) | **Mbaj korrigjimet AA** (bordi i ka muted 4.39:1, ok/warn/bad nën 4.5:1 për tekst të vogël). Gjithçka tjetër = bordi. |
| Ngjyrat dark | bg `#0E0E0F`, surface `#1A1A1C`, surface2 `#262628`, text `#F4F4F5`, muted `#9C9CA3`, line `#2E2E31`, accent `#FF7A3D`, accent-soft `#2B1A10`, ok `#3DD68C`, warn `#F0A43A`, bad `#FF6B6B` | të njëjtat; `kujdes #F2B441`, `keq #FF7B70` | Merr `warn #F0A43A`, `bad #FF6B6B` të bordit (kalojnë AA mbi surface). |
| Sfondi i ekranit | gradient `accent-soft → bg` në 250 px, në çdo ekran përveç intervistës, splash dhe ekranit të kyçur | `GradientiSiper` 320 px | 250 px; e njëjta listë përjashtimesh. |
| Fonti | Plus Jakarta Sans për titujt dhe tekstin; shiriti i statusit/tab-at SF | Plus Jakarta Sans | Njëlloj. |
| Shkalla e tekstit | h-xl **36** (dir-d) · h-l 28 · h-m 21 · h-s 17 · body **16**/1.4 · small 14 · xs 12.5 · tag 12/600 · titulli i kartës 16.5/**700** · meta 14 · fundi i kartës 12.5 · numri i gatishmërisë 800 (19 në kartë, 64 i madh) | `SHKALLA_TEKSTIT` 30/26/18/15/12 + 24 madhësi të lira | Shkalla e bordit si token; `madhesia=` e lirë hiqet në ekranet që preken. |
| Pesha e titujve | 700, gjurma −0.025em | 700, pa gjurmë | Shto `letterSpacing` −0.025em (≈ −0.9 në 36 pt). |
| Rrezet | karta 22 · e vogël 14 · fusha 16 · butoni 999 (kapsulë) · tag 6 | karta 22, të tjerat të ndryshme | Tokena `RREZJA`. |
| Hija e kartës | light `0 1px 2px rgba(20,20,20,.04), 0 10px 28px -14px rgba(20,20,20,.14)` · dark `0 1px 0 rgba(255,255,255,.04)` | `shadowOpacity .08, radius 18` | Token `HIJA` për light; dark pa hije (vijë 1 px lart). |
| Hapësira | ekrani 20 anash, hendeku mes blloqeve 16, karta 16, rreshti i listës 14/16 me min 56 | 18 anash, 12 hendek | 20 / 16. |
| Butoni kryesor | 54 lartë, kapsulë, sfond **text** (i zi në light, i bardhë në dark), tekst bg 17/700 | `ButoniKryesor` (Forma.tsx), madhësi të ndryshme | Njëlloj me bordin. `ghost` = pa sfond, tekst `text`; `soft` = surface + hije. |
| Chip | 34 lartë, kapsulë, surface + hije e lehtë, 14/600; `on` = sfond text, tekst bg; numëruesi `cnt` 20 px në surface2 | chip-a të ndryshme sipas ekranit | Një `Chip` me `numri?`. |
| Tag | 12/600, rreze 6, surface2 + text (SWE, ZYRË) | `Chip` 12 | `Tag` i veçantë. |
| Fusha (input) | 50 lartë, rreze 16, surface + hije, pa kufi | të ndryshme | Një `Fusha`. |
| Lista e grupuar | surface, rreze 22, hije, rreshta min 56, vijë 1 px `text 9%` | `Karta` + `rreshtiIListes` | `Lista` + `Rreshti` (ikonë 22, titull, nëntitull, chevron, vlerë djathtas). |
| Segmenti | kapsulë surface2, i zgjedhuri sfond text + tekst bg | `@expo/ui` SegmentedControl (sistem) | **Mbaj sistemin** (rregulli i AGENTS "Native feel" #6); në iOS 26 ka formë kapsule. Shënim te Genti: ngjyra e zgjedhjes mbetet e sistemit. |
| Rruga (CV → … → Gati) | pika 16 px të mbushura accent me vijë të plotë; hapi aktual rreth me pikë; të ardhshmet rreth gri me vijë me pika; etiketa 11 nën to në ekranin 12 | `RrugaEMadhe`, `RrugaEVogel` | Përputh me bordin (vija me pika për hapat e ardhshëm). |
| Gatishmëria e vogël (`rd`) | numri 19/800 + "%" 0.55em; poshtë shirit 66 px: vijë me pika + vijë accent + kokë rrethi 12 px | numër 18 + "gati" | Komponent i ri `GatiVogel`. |
| Gatishmëria e madhe | 64/800, "gati" 15 muted poshtë, pa unazë (ekranet 12, 17, 25) | `UnazaEGatishmerise` 120 me unazë | Bordi s'ka unazë në dir-d: numër i madh. Unaza mbetet vetëm për ikonën/splash-in. |
| Shiriti diagonal | "NË PROCES" (accent, tekst i bardhë), "E RE" (text/bg), "GATI" (ok), 9/800, gjurmë .08em, i rrotulluar 40° | hequr ("UX #6") | **Rikthehet** (bordi). |
| Butoni mbrapa | rreth 40 px, surface + hije, chevron | "‹ Mbrapa" në kapsulë | `headerBackButtonDisplayMode: "minimal"` (iOS 26 e vizaton rreth xhami, sa më afër bordit). |
| Butonat e kokës | kapsulë xhami me ikona pa tekst (Punët: diell/“Afër meje”, bookmark, link; Kreu: flaka me numrin e serisë) | kapsulë me ikonë + tekst (Njoftimet, Bisedat, Filtro) | Ikona pa tekst; etiketat mbeten për VoiceOver. Zilja dhe bisedat: shih zonën C. |
| Tab bar | kapsulë xhami (NativeTabs), 4 tab-a: Sot · Punët · Stërvitja · Profili | NativeTabs, 5 tab-a: Kreu · Punët · Intervista · Mëso · Profili | **Pyetje për Gentin** (shih fund): emrat dhe numri i tab-ave ndryshuan me vendime të mëvonshme (UX #7). |
| Shtypja | `scale(.97)` 120 ms në butona, karta, chip-a | `Prekshme` | Njëlloj. |
| Ikonat | vijë 1.8, 22 px (sm 18, lg 28), rrumbullakët | SF Symbols / Material | Njëlloj (SF Symbols i afrohen; pesha `regular`). |

---

## Zona A · themeli + thelbi i kërkuesit

| Korniza | Rruga në app | Çka ndryshon |
|---|---|---|
| **08 · Kreu** (tab 1) | `src/app/(tabs)/(sot)/index.tsx`, `StreakKarta`, `RrugaEGatishmerise`, `GatiPjeset` | **L:** bordi: data e vogël sipër ("E enjte, 22 tetor"), pastaj **"Mirëmbrëma, Genti" 36/700** si titull; app: përshëndetje 17 gri + data poshtë + brez bosh lart. Bordi: **një kartë "Hapi i radhës"** (titull 21 me emrin e punës, kompania, `GatiVogel` 62% djathtas, rruga, butoni i zi "🎙 Fillo, rreth 8 minuta"); app: unazë 120 + titull anash, pastaj kartë e veçantë "Rruga drejt punës" me buton. Bordi: **"Punët për ty · Të gjitha"** me kartat e punëve (shirit, tag, rrugë, %); app: listë e grupuar CV-ja ime / N punë / Përmbledhja, "Gatishmëria jote", karta e javës, "Si funksionon". **K:** kapsula lart djathtas ka vetëm flakën me serinë (5); app ka zilen + bisedat me tekst. **M:** `GatiVogel`, shiriti diagonal. |
| **41 · Sot · plani i ditës** | (s'ka) | Variant i Kreut me "Sot, 10 minuta", XP dhe "Sfida e javës +50 pikë". **XP dhe pikët bien ndesh me AGENTS.md** ("No points or rewards that are not tied to an actual action"). Propozim: mos e ndërto; 08 është Kreu. Vendim i Gentit. |
| **09 · Punët** (tab 2) | `src/app/(tabs)/pune/index.tsx`, `KartaPunes`, `KokaEPuneve`, `Skeleti` | **L:** bordi: titull i madh, fusha e kërkimit (50, surface), segment **Të gjitha · SWE · Zyrë**, pastaj chip-a me numër (Afër meje 2 · Remote 1 · Jashtë vendit 1); app: banner "Ngarko CV-në", 10 chip-a fushash horizontale, "Afër meje" në rresht të vetëm. **K (karta):** bordi: shirit diagonal, tag "SWE", titull 16.5/700, kompania + qyteti, rreshti **burimi + "Afati 05.11"**, rruga e vogël, "Tani: **Intervista** · 2 hapa deri te gati" + **62%** (19/800) djathtas; app: chip fushe + "E re", monogram, bookmark në kartë, "Pse të sugjerohet", rruga vetëm me rezultat. **K (koka):** 3 ikona pa tekst (Afër meje, Të ruajturat, Sill linkun) kundrejt "Njoftimet · Bisedat · Filtro". **Shënim:** 11 fushat e WP7 s'hyjnë në një segment me 3; propozim: segmenti me 3 për rolet e HARTA-s (Të gjitha · SWE · Zyrë) + fushat e tjera te filtri. Edonik e ka kërkimin dhe filtrin. |
| **09b · Shtyp gjatë kartën** | `KartaPunes` (Link.Menu) | Menyja e sistemit me parapamje: Ruaje · Ndaje · Hape në shfletues. Verifiko që ekziston në app dhe që kartat përreth zbehen. |
| **10 · Sill linkun tënd** | `src/app/pune/sill-linkun.tsx`, `pune/teksti.tsx`, `RreshtiSillLinkun` | **L:** fletë me fushën e linkut, segment "Lexoje · Screenshot", pastaj hapat e AI-së me pika (stp: rreth që rrotullohet → ✓ jeshile). Krahaso hapat me `stp` të bordit; screenshot-i varet nga Edge Function (s'ndryshohet serveri). |
| **11 · Detajet e punës** | `src/app/pune/[id].tsx` | **L:** bordi: rreth mbrapa · kapsulë (Ndaje, Ruaje) lart; tag; titull **28/700** në dy rreshta; **pill "• Tani: intervista praktike · 2 hapa deri te gati"** (surface2, pikë accent); **listë e grupuar me ikona**: 💼 kompania · qyteti (+ "★ 4,6 · përgjigjet në 2 ditë" kur ka të dhëna), 🕓 Afati, 🔗 Hape në KosovaJob ›; përshkrimi si tekst i lirë; "Aftësitë që kërkohen" me tag-e; poshtë **butoni i zi "A jam gati për këtë?"** + butoni ghost. App: 3 chip-a lart, butoni i bardhë/i zi, "Apliko" me kufi, **Ruaje/Ndaje si butona të mëdhenj** (duhet në kokë), përshkrimi në kartë, kartë rruge me pika pa emra. **M:** vlerësimi ★ dhe koha e përgjigjes s'ekzistojnë si të dhëna: s'shfaqen (pa të dhëna të shpikura). "Përgatit dokumentet" (Dosja, 51–52) s'ekziston: butoni dytësor bëhet "Apliko te {burimi}". |
| **12 · A jam gati?** | `src/app/gati/[id].tsx` | Bordi: rreth mbrapa; **62% 64/800 në qendër**, "gati", puna · kompania; rruga **me etiketa** (✓ në rreth accent për të kryerat); kartë **"Çka ke"** (tag-e jeshile me ✓) + **"Çka të mungon"** (tag-e të kuqe me ✗); "Si ta mbyllësh boshllëkun" me hapa të numëruar (rreth i zi me numër); butoni i zi "Praktiko intervistën" + ghost "Mëso çka të mungon". Krahaso me app-in në pajisje (s'ka screenshot); unaza e app-it zëvendësohet me numrin e madh. |
| **25 · AI po llogarit** | `gati/[id].tsx` (gjendja e ngarkimit) | Numri "62% po llogaris…", rruga, "Po e krahasoj CV-në tënde me shpalljen", tag-et e aftësive, "5 aftësi · rreth 5 sekonda". Krahaso tekstin dhe radhën. |
| **17 · Gatishmëria u rrit** | `gati/[id].tsx` pas rikontrollit; `intervista/rezultatet.tsx` | 78% i madh, **"+16 këtë javë"** jeshile 21/800, rruga e plotë me ✓ jeshile, pill jeshil "• Gati për të aplikuar", "Je gati të aplikosh." h-m, listë "Intervista e parë +8 …", "🔥 6 ditë rresht", butoni "🔗 Apliko në KosovaJob", ghost "Kthehu te Kreu". Delta tregohet vetëm kur ka dy matje (siç e bën app-i). |
| **24 · Skeleti i Punëve** | `src/components/Skeleti.tsx` | Skeleti ka kokën e plotë (kërkimi, segmenti, chip-a burimesh) dhe kartat me formën e kartës së re (shirit, rrugë, %). |
| **27 · Pa internet** | `ShiritiPaInternet`, `pune/index.tsx` | Banner në krye "Pa internet. Po i shfaq punët e ruajtura.", kartat e ruajtura me tag "ruajtur", kartë "Intervista kërkon internet …" + butoni "Provo përsëri". |
| **36 · Të ruajturat** | (s'ka ekran; filtri "Vetëm të ruajturat" + `gati/index.tsx`) | **M:** ekran më vete, i hapur nga bookmark-u në kokën e Punëve: titull + pill i zi "Sipas afatit", banner kujdesi "Afati për … mbaron pas 2 ditësh", kartat e punëve, "Rrëshqit majtas për ta hequr një punë". Rrugë e re `src/app/pune/te-ruajturat.tsx` (pa ndryshim serveri: `listoTeRuajturatMePune`). |
| **54 · Filtrat** | `src/components/FletaEFiltrave.tsx`, `src/app/pune/qyteti.tsx` | Bordi: fletë "Filtrat · Pastro"; **harta "Afër meje"** (rreth me rreze, pikat e punëve) + "Mitrovicë · 3 punë brenda 10 km"; chip-a **10 · 25 · 50 km · Gjithë Kosova**; "Roli dhe niveli" (SWE, Zyrë, Call center, Praktikant, Junior); listë me çelësa (Remote, Pa përvojë të kërkuar, Afati këtë javë, Paga e shënuar); "Gjuha e kërkuar"; "Burimi" (KosovaJob, Ofertapune, Portalpune, Remote BE/SHBA); butoni "Shfaq 14 punë". App: 38 chip-a qytetesh, lloji, burimi, 2 çelësa. **M:** harta: vizatim SVG statik (si bordi), pa paketë hartash. Filtrat pa të dhëna (paga, gjuha e kërkuar, pa përvojë, distanca në km) **s'shtohen** derisa të ketë fusha në `punet`; shfaqen vetëm ato që punojnë. Edonik e ka filtrin. |
| **30 · Progresi** | `src/app/permbledhja.tsx` | Bordi: "Progresi yt", segment për punën, **grafik i gatishmërisë 6 javë** (78%, +40, vija 75% "gati"), 3 statistika (intervista, nota mesatare, aftësi), "Kontakti me sy 48% → 66%". App: përmbledhje nga snapshot-i. Krahaso; grafiku ekziston te `GrafikuITrendit`. |
| **31 · Historiku i intervistave** | `src/app/intervista/historiku.tsx` | Bordi: rreth mbrapa, "Intervistat e tua", pill jeshil "+16 pikë", listë me **katror 44 me notën** (surface2, 800), titulli, "Sot · 4 pyetje · Shqip", delta jeshile djathtas ("e para" për të parën). |
| **23 · Splash** | `src/components/Ngarkimi.tsx` | Tashmë sipas bordit (Unaza). Kontrollo vetëm ngjyrat e reja. |

---

## Zona B · intervista, Mëso, Profili/cilësimet, njohja dhe hyrja

| Korniza | Rruga në app | Çka ndryshon (për seancën B) |
|---|---|---|
| 01 · Mirësevjen | `src/app/hyrja.tsx` | Zgjedhësi i gjuhës "Shqip" lart, unaza 78%, titulli, dy butona. Krahaso. |
| 57 · Zgjidh llogarinë | `hyrja.tsx` | Dy opsione të mëdha (Kërkoj punë · Punëdhënës); bordi përdor `.option` me kufi 2 px `text` kur zgjidhet. |
| 02/71 · Roli dhe gjuha / Qëllimi | `src/components/Fillimi.tsx`, `src/app/njohja/index.tsx` | Bordi 71 ka pllaka me emoji (💻 🧾 …): **emoji në UI bien ndesh me rregullat e /designer**; përdor SF Symbols. Hapat "1 nga 4". |
| 03 · CV-ja (onboarding), 72 · Njohja | `njohja/index.tsx`, `src/app/cv/index.tsx` | Dy rrugë të barabarta (Ngarko · 5 pyetje); "Deri në 5 MB". |
| 04 · Ndërto CV-në me AI | `src/app/cv/ndertoje.tsx` | "Pyetja 1 nga 5", shembulli, "Fol në vend të shkrimit". |
| 05 · AI po e lexon CV-në | `src/app/cv/analiza.tsx` (gjendja), `SkeletetECv` | Hapat `stp` me rreth që rrotullohet → ✓. |
| 06 · Analiza e CV-së (Roast) | `cv/analiza.tsx` | Nota 64/100, "Roast", seksionet me hapje. |
| 07 · Ruaje progresin | `hyrja.tsx` / regjistrimi | "Vazhdo me Google/Apple": **s'ka Google/Apple sign-in në app** → mos shfaq butona që s'punojnë (vendim i Gentit). |
| 73 · Gatishmëria e parë | `njohja/index.tsx` hapi 3 | 54% i madh, "Profili u plotësua 12 aftësi…", "Çka të mungon tani", butoni. |
| 74 · Plani i parë | `njohja/index.tsx` hapi 4 | Plani "Nesër, 10 minuta" (lidhet me 41: pa XP). |
| 13 · Para intervistës | `src/app/intervista/index.tsx` / `[id].tsx` | Kontrolli i kamerës/mikrofonit me hapa; "4 pyetje ~8 min Shqip". |
| 34 · Zgjidh intervistën (tab 3) | `intervista/index.tsx`, `(tabs)/stervitja/index.tsx` | Bordi: "Për një punë · Për rolin" segment; lista e punëve me "62% gati"; "Sa e gjatë?" dhe "Gjuha" si segmente. |
| 44 · Stërvitja (qendra) | `(tabs)/stervitja/index.tsx` | Kompetencat me numra, intervista me avatar, simulime (simulimet 45–48 s'ekzistojnë → mos i shto). |
| 38 / 39 · Leja / Leja u refuzua | `src/lib/intervista/LejaModal.tsx` | Teksti dhe hapat "1 Hap Cilësimet…". |
| 14 · Intervista live | `src/app/intervista/[id].tsx` (WebView: mos e kthe në native) | "Pyetja 3 nga 4", koha 00:30, "Sy 67%", pyetja e madhe. |
| 35 · Detyrë me shkrim (PR) | `intervista/[id].tsx` | Kohëmatësi, detyra, fusha e tekstit. |
| 26 · Po i përgatis rezultatet | `intervista/rezultatet.tsx` (ngarkimi) | 4 shirita (Përmbajtja, Qartësia, Gjuha e trupit, Integriteti), "Rreth 15 sekonda". |
| 15 · Rezultatet (3 skeda) | `intervista/rezultatet.tsx` | Segment me 3 skeda; 62% → 70% +8; pyetjet me nota. |
| 32 · Transkripti | `intervista/rezultatet.tsx` | "Pyetja 1 nga 4", koha, transkripti me fjalët mbushëse të theksuara. |
| 16 · Mëso | `src/app/(tabs)/meso/**`, `components/meso/**` | "Mëso: testimi në React Native 1 nga 3 hapa", burimet me kohë, detyra. |
| 42 · Mësimi i shkurtër | (s'ka; `praktika/kartat.tsx` është më afër) | Mësim 3 min me hapa: **M**. |
| 29 · Pyetja e ditës | (s'ka) | **M**; vendim i Gentit (HARTA e ka streak-un për Demo Day). |
| 43 · Anglisht për punë | (s'ka) | **M**, kërkon STT. |
| 18 · Profili (tab 4) | `src/app/(tabs)/profili/index.tsx`, `ProfiliIm` | Avatar "GV", roli, "Kjo javë 5 ditë" me ditët, Progresi 78% +40, lista. |
| 40 · Cilësimet | `src/app/cilesimet.tsx` | **"Gjuha e app-it: Shqip · English · Deutsch"** (app-i s'e ka; kërkon i18n), "Pamja: E çelët · E errët" (app-i ndjek sistemin), Njoftimet me çelësa, Privatësia. |
| 84 · Privatësia | `cilesimet.tsx` (Grupi "Privatësia") | Tekstet e bordit. |
| 33 / 75 · CV-ja e re / formatet | `src/app/cv/dokumenti.tsx` | Bordi 75 (5 formate) është pas Demo Day sipas komentit në kod. |
| 37 · Ndaje | `src/app/cv/ndaje.tsx` (i mbyllur deri pas Demo Day) | Mbetet i mbyllur. |
| 56 · Distinktivet | (s'ka) | Emoji + pikë: jashtë rregullave; **mos e ndërto**. |
| 102 · Universiteti im | `src/app/qendra/index.tsx` | Ana e studentit e qendrës. |
| 28 · Ikona | `assets/images/icon.png` | Tashmë Unaza. |

## Zona C · punëdhënësi, qendra e karrierës, bisedat/ftesat, zilja

| Korniza | Rruga në app | Çka ndryshon (për seancën C) |
|---|---|---|
| 58 · Regjistro kompaninë | `src/components/rolet/Verifikimi.tsx` | Qyteti, fusha, "Falas për të postuar", verifikimi. |
| 59 · Punëdhënësi · Kreu | `src/app/organizata/(kreu)/index.tsx`, `KreuIPunedhenesit` | "Mirëdita, Arta", "E verifikuar", 3 statistika, "Sill shpalljen nga linku", "Më të mirët për Junior Developer". |
| 60 · Sill shpalljen nga linku | `src/app/organizata/pozitat/ndrysho.tsx` / shto | Fusha e linkut + hapat e AI-së. |
| 61 · Lista e ngushtë (tab 2) | `src/app/organizata/pozitat/[id].tsx`, `Kandidatet` | Chip-a me numër (Simulim ✓ 5, Anglisht C1 6 …), kandidatët #A7 me %. |
| 62 · Renditja për rolin (tab 3) | `src/app/organizata/kandidatet/index.tsx` | Segmenti i roleve, Kosova/Globale, chip-a. |
| 63 · Kandidati #A7 | `src/app/kandidati/[kodi].tsx`, `FletaEFteses` | Raporti anonim, kompetencat, butoni i ftesës. |
| 64 · Para-testi | (s'ka) | **M** (simulimet s'ekzistojnë). |
| 65 · Pipeline | `src/app/organizata/ftesat/**` | Kolonat FTUAR · PRANUAR · … deri "Punësuar". |
| 66 · Kompania (tab 4) | `src/app/organizata/kompania/index.tsx` | Analitika e kërkesës, plani. |
| 69 · Ftesat (kërkuesi) | `src/app/ftesat/index.tsx`, `ftesat/[id].tsx`, `rolet/Biseda.tsx`, `ButoniIBisedave` | Kartat e ftesave me "DS", paga kur ka, "pëlqimi i dyfishtë". |
| 81 · Faqja e kompanisë | (s'ka) | ★ vlerësimet s'ekzistojnë: **M**. |
| 89 · Punëdhënësi i vogël | `organizata/**` (i njëjti rrjedhë) | Chip-a "Të lirë tani", "≤ 10 km". |
| 96 · Regjistro qendrën | `Verifikimi.tsx` (lloji qendër) | Fakultetet, "Studentët verifikohen vetë". |
| 97 / 98 / 100 · Qendra | `src/components/rolet/PaneliIQendres.tsx` | Kreu me statistika, studentët e grumbulluar, raporti. |
| 99 · Praktikat (qendra) | (pjesërisht `PunetEMia`) | "+ Posto" praktikë/thirrje. |
| 101 · Partnerët | `src/app/organizata/partneret/index.tsx` | Lista + "Fto kompani". |
| 19 · Njoftimet (ekrani i kyçur) | push (`src/lib/push.ts`) + `src/app/njoftimet.tsx`, `ButoniINjoftimeve` | Teksti i njoftimeve si në bord; **zilja në kokë si ikonë pa tekst** (bordi s'e ka zilen në Kreu: ka flakën; vendim: zilja mbetet, si ikonë xhami). |

## Jashtë fushës (bordi i shënon "pas MVP-së" ose s'ka të dhëna/veçori)
20, 21, 22, 41 (XP), 45–49, 50, 51, 52, 53, 55, 56, 64, 67, 68, 70, 76, 77, 78, 79, 80, 81, 82, 83, 85–88, 90–95, 103–109. Nuk ndërtohen si placeholder (AGENTS.md: "Do not introduce placeholder functionality"). Nëse Genti i do, secila është veçori më vete.

---

## Pyetje për Gentin (para ndërtimit të zonës A)
1. **Tab-at:** bordi ka 4 (Sot · Punët · Stërvitja · Profili); app-i ka 5 (Kreu · Punët · Intervista · Mëso · Profili) pas rishikimit UX #7. Rekomandim: mbaj 5 tab-at e app-it (Mëso është në HARTA) me pamjen e bordit.
2. **Segmenti i Punëve:** bordi ka 3 role (Të gjitha · SWE · Zyrë); app-i ka 11 fusha (WP7). Rekomandim: segmenti me 3 si në bord, fushat te Filtrat.
3. **Kreu 08 apo 41:** rekomandim 08 (41 ka XP dhe pikë që AGENTS.md i ndalon).
4. **Korrigjimet AA:** mbaj `muted #66635E` dhe ngjyrat e gjendjes më të errëta në light (bordi s'kalon 4.5:1). Ndryshimi s'duket me sy.

## Rendi i ndërtimit (zona A)
1. **Themeli** (commit më vete, SHA te menaxheri): `tema.ts` (ngjyrat, `SHKALLA`, `RREZJA`, `HAPESIRA`, `HIJA`), `ui.tsx` (Butoni, Chip, Tag, Fusha, Lista/Rreshti, Karta), `GatiVogel`, `GatiMadhe`, `Shiriti` diagonal, `RrugaE*`, `TabEkrani` (gradient 250, padding 20), kokat (ikona pa tekst, mbrapa minimal). Zonat B dhe C s'i prekin këto skedarë.
2. Kreu (08) → Punët + karta (09, 09b, 24, 27) → Detajet (11) → A jam gati (12, 25, 17) → Të ruajturat (36) → Filtrat (54, me Edonikun) → Progresi/Historiku (30, 31).
3. Çdo ekran: light + dark, 130 %, VoiceOver, `tsc`, `lint`, `npm test`.
