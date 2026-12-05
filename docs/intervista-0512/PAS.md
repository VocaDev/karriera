# Intervista njerëzore · PAS (pas ndryshimeve), 05.12.2026

Të njëjtat 8 intervista si te [BAZA.md](BAZA.md), me të njëjtat personë, CV, shpallje dhe orë, pas ndryshimeve te `_shared/intervista-ai.ts` dhe `_shared/intervista-kthesa.ts`. Simulatori: `scripts/intervista-sim/njerezore.ts pas` (motori `njerezore-pas.ts` imiton `perpunoKthesen` e re). Të dhënat janë të shpikura; asnjë thirrje te DB-ja apo te funksionet live.

Xhiroja e parë (`te-dhenat/pas.json`) nxori dy rrëshqitje në shqip: një pyetje te en-forte dhe gjithë mbyllja te de-mesatar. U rregullua (kujtesa e gjuhës në fund të prompt-it, shembujt e mbylljes në gjuhën e intervistës, rezerva kur mbyllja del shqip) dhe en-forte e de-mesatar u xhiruan sërish (`pas-gjuha-*.json`). Notat më poshtë për en/de janë nga xhiroja e dytë; të dyja xhirot janë te transkriptet.

## Notat krah për krah (baza → pas)

| Dimensioni | Baza | Pas | Ndryshimi |
|---|---|---|---|
| Përshëndetja | 2.6 | 5.0 | +2.4 |
| Ngrohja | 1.3 | 3.9 | +2.6 |
| Pyetja e parë | 2.0 | 5.0 | +3.0 |
| Lidhja me punën | 3.8 | 4.0 | +0.2 |
| Thellimi | 3.1 | 3.5 | +0.4 |
| Reagimet | 2.4 | 3.6 | +1.2 |
| Kalimet | 2.1 | 3.9 | +1.8 |
| Rastet e vështira | 2.3 | 3.6 | +1.3 |
| Mbyllja | 1.8 | 4.3 | +2.5 |
| Gjuha | 3.1 | 3.9 | +0.8 |
| Gjatësia | 3.0 | 3.0 | 0 |
| Persona | 2.9 | 3.9 | +1.0 |
| **Mesatarja** | **2.5** | **4.0** | **+1.5** |

### Notat pas, për çdo intervistë

| Persona | Për | Ngr | Hap | Pun | Thl | Rea | Kal | Vës | Mby | Gju | Gja | Per |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| sq-forte | 5 | 4 | 5 | 4 | 4 | 4 | 4 | – | 5 | 4 | 3 | 4 |
| sq-nervoz | 5 | 4 | 5 | 4 | 3 | 3 | 3 | 4 | 4 | 3 | 3 | 4 |
| sq-paqarte | 5 | 4 | 5 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 3 | 4 |
| sq-jashte-teme | 5 | 3 | 5 | 4 | 4 | 3 | 4 | 3 | 4 | 3 | 3 | 4 |
| sq-pyet | 5 | 4 | 5 | 4 | 3 | 3 | 4 | 4 | 5 | 4 | 3 | 4 |
| sq-geg | 5 | 4 | 5 | 4 | 4 | 4 | 4 | 4 | 4 | 4 | 3 | 4 |
| en-forte | 5 | 4 | 5 | 4 | 3 | 4 | 4 | 3 | 4 | 5 | 3 | 4 |
| de-mesatar | 5 | 4 | 5 | 4 | 3 | 4 | 4 | 3 | 4 | 4 | 3 | 3 |

Kodet e kolonave janë te rubrika e [BAZA.md](BAZA.md).

### Matje të thjeshta (intervistuesja, pa hapjen)

| | Baza | Pas |
|---|---|---|
| Kthesa | 43 | 50 (+ kthesa "a keni pyetje" te secila) |
| Fjalë për kthesë, mesatarja | 31 | 36 (en/de pas rregullimit: 41 dhe 44) |
| Më e gjata | 51 | 68 (mbyllja me përgjigje) |
| "Shpallja kërkon…" | 9 | 5 |
| Pyetja e parë me dy pyetje | 8 nga 8 | 0 nga 8 |

Gjatësia s'u përmirësua: reagimet janë më të shkurtra, por ura e kalimit dhe mbyllja me përgjigje shtojnë fjalë.

## Tri pjesë, para dhe pas

**1. Hapja (sq-forte, 19:40)**

> Para: *Mirëdita, unë jam Arta. Sot do të bisedojmë për pozitën Junior Web Developer te Dardania Soft. Për të filluar: më tregoni pak për veten dhe pse ju intereson kjo punë?*

> Pas: *Mirëmbrëma, unë jam Arta. Faleminderit që e gjetët kohën. Sot do të flasim për pozitën Junior Web Developer te Dardania Soft: pak për ju, pastaj për punën, dhe në fund mund të më pyesni ju. Për t'u njohur, na tregoni pak për veten.*

**2. Kandidati pyet (en-forte)**

> Para: kandidati pyet dy herë si bëhet code review. Arta: *Good to know you're keen on code reviews, they matter a lot on a five-person team.* … Mbyllja: *Honest about your limits, and the SELECT and INSERT examples with user_id checks are useful. That's all from my side, thank you for your time.* Pyetja s'merr përgjigje.

> Pas: *Noted on the review questions, we'll come back to them at the end.* … *That's all my questions. Now it's your turn: what would you like to know about us?* … *New juniors get a mentor for the first three months who looks more closely at their early pull requests. We'll review our conversation and get back to you soon. That's all from my side, thank you for your time.*

**3. Jashtë teme dhe mbyllja (sq-jashte-teme, 18:20)**

> Para: *Ura e Mitrovicës duket se ju ka lodhur shumë sot. Kaq ishte nga ana ime, ju faleminderit për kohën.*

> Pas: *Nga ana ime, kaq ishin pyetjet. A keni ndonjë pyetje për ne, për punën apo për ekipin?* (kandidatja pyet për ditën e zakonshme, mjetet dhe trafikun) *Mirë që e pyetët, për ditën e zakonshme ua tregon ekipi në takimin e parë, e për mjetet, Excel-i është kryesori te ne. Për pagën dhe orarin, detajet ua jep ekipi në hapin e radhës. Do ta shqyrtojmë bisedën dhe do t'ju njoftojmë së shpejti. Kaq ishte nga ana ime, ju faleminderit për kohën.*

## Çfarë ndryshoi në kod

1. **Hapja sipas orës** (`pyetjaEPare`, `oraNeKosove`, `pjesaEDites`): Mirëmëngjes / Mirëdita / Mirëmbrëma sipas orës në Kosovë (Europe/Belgrade, edhe me orën verore), falënderim, rrjedha e bisedës dhe një pyetje e vetme e lehtë. `intervista-nis` e thërret me `new Date()`.
2. **Fazat dhe pyetjet e kandidatit** (`tekstiIFazes`, `kaloTePyetjetEKandidatit`, `gjeneroMbylljen`): ngrohja (pyetja 2 = motivimi), puna, pastaj kodi s'e mbyll intervistën, por pyet "A keni ndonjë pyetje për ne?" (një herë; nëse kandidati sapo pyeti, "Tani është radha juaj"). Përgjigjja e tij merr një mbyllje me AI: përgjigje vetëm nga shpallja, gjërat e panjohura (paga, orari) bashkë te "ekipi në hapin e radhës", çka ndodh tani. Fjalinë e fundit me falënderim e shton app-i si më parë. Kjo kthesë s'numërohet te pyetjet kryesore (numëruesi i app-it s'kalon max) dhe s'hyn te nota e raportit.
3. **Si flet** (`sistemiIIntervistueses`): rekrutuese e kompanisë, reagime 4–15 fjalë pa jehonë e pa notë, fillime të ndryshme (kodi i kujton tri fillimet e fundit), ura kur ndryshon tema, pyetje ≤25 fjalë, asnjë "shkruani kod/query" me zë, gegërishtja kuptohet e s'korrigjohet, rastet e vështira (nervoz, i paqartë, jashtë teme, pyet gjatë intervistës: përgjigju nga shpallja ose shtyje një herë, mos shpik).
4. **Gjuha** (`KUJTESA_E_GJUHES`, `SHEMBUJT_E_MBYLLJES`, `rreshqitiNeShqip`): kujtesa në fund të prompt-it për en/de, shembujt e mbylljes në gjuhën e intervistës, tekst rezervë kur mbyllja e en/de del shqip.
5. **Kufiri i tokenave**: kthesa 1200 → 2000, mbyllja 1500. Me 1200, mendimi i Haiku-së i hante të gjithë (`stop_reason: max_tokens`, `thinking_tokens: 1200`, JSON i prerë). Kjo ndodhte edhe te baza.

Testet e reja: `supabase/functions/_provat/intervista-njerezore-testet.ts` (11 teste, në `npm run test:deno`).

## Çfarë tingëllon ende robotike

- **Shpik detaje të vogla në mbyllje**: en-forte *"Code reviews usually need one reviewer, and the author merges after approval"*; de-mesatar *"Deutsch ist für Kundenkontakt wichtig"* (shpallja kërkon anglisht; xhiroja e parë e tha saktë: *"Deutsch wird hier nicht verlangt"*). U shtua një rresht kundër përfundimeve nga shpallja, por s'është provuar me xhiro të re.
- **Jashtë teme**: reagon ende njëherë ndaj temës (*"dasma ka qenë me siguri një ngjarje e madhe"*) dhe në kthesën e fundit jep një këshillë si pyetje: *"…por kujtoni një rast konkret kur një faturë u gjet me vështirësi."*
- **Shtyrje të përsëritura**: sq-pyet pyet për pagën katër herë; Arta e shtyn katër herë me fjalë të ndryshme, dhe para fundit thotë *"S'ka problem, merreni me qetësi"* pa qenë kandidatja nervoze.
- **Gjatësia**: 36 fjalë mesatarisht për kthesë; me zë janë rreth 12–15 sekonda. Hapja ka 43–52 fjalë.
- **Gabime të vogla**: *"Mmirë"*, *"junionin"*, *"e kuptoj pëlqimin tuaj"*, *"Mentori ekziston, sepse…"*.
- **Gjithë intervistat e Haiku-së**: dy herë `Unterminated string` në JSON edhe me 2000 tokena (simulatori riprovoi). Në app, mënyra `haiku` kalon te zinxhiri falas.

## Thirrjet te modeli

| Xhiroja | Thirrje |
|---|---|
| Baza (8 intervista) | 88 |
| Pas (8 intervista) | 103 |
| Pas rregullimit të gjuhës (en, de) | 22 |
| Provat dhe gjetja e gabimit të tokenave (jashtë simulatorit, vlerësim) | ~65 |
| **Gjithsej** | **~280** |

## Transkriptet e plota (pas)

Xhiroja e parë (`te-dhenat/pas.json`). Te en-forte dhe de-mesatar këtu shihen rrëshqitjet në shqip; versionet e rregulluara janë në fund.

### sq-forte · shqip · Junior Web Developer · ora 19:40 · 12 thirrje

**Arta** _(hapja)_: Mirëmbrëma, unë jam Arta. Faleminderit që e gjetët kohën. Sot do të flasim për pozitën Junior Web Developer te Dardania Soft: pak për ju, pastaj për punën, dhe në fund mund të më pyesni ju. Për t'u njohur, na tregoni pak për veten.

**Kandidati:** Mirëmbrëma, Arta, faleminderit që më pritët. Jam student i vitit të tretë i Inxhinierisë Kompjuterike në UMIB dhe po e përfundoj studimin me fokus te zhvillimi i aplikacioneve web dhe mobile. Verën e kaluar bëra praktikën dy muaj te një agjenci e vogël web në Mitrovicë, ku punova me WordPress dhe bëra një formë kontakti në React. Në projektet e mia më pëlqen të ndërtoj gjëra nga fillimi, si aplikacioni mobil Karriera me React Native dhe Supabase, ku unë bëra hyrjen me llogari dhe listën e punëve. Gjuhët e programimit i përdor me JavaScript, React, Git dhe SQL bazë, dhe jam i gatshëm të mësoj shpejt gjithçka tjetër që kërkon pozita.

**Arta** _(vazhdim vazhdo thellim buzeqeshje)_: Mirë, e kuptoj. Po ju thoni se mund të mësoni shpejt gjithçka, kjo është shumë e gjerë. Më tregoni një rast të vetëm kur keni mësuar një teknologji të re shpejt, çfarë bëtë ju vetë?

**Kandidati:** Po, një rast konkret ishte te Karriera. Kur fillova me React Native nuk e kisha përdorur kurrë më parë, kështu që ditët e para i kalova duke ndjekur dokumentimin zyrtar dhe disa tutorialë në YouTube, pastaj bëra një aplikacion testues me vetëm një ekran. Pasi e kuptova si funksionon navigimi dhe state-i, e lidha me Supabase për autentikimin me email dhe e ndërtova vetë hyrjen me llogari brenda rreth dy javësh. Për listën e punëve e përdora tabelën bazë në SQL dhe kur më doli një problem me leximin e të dhënave, e zgjidha duke lexuar dokumentimin e Supabase dhe duke testuar query-t direkt në panelin e tyre.

**Arta** _(pyetje vazhdo ngrohje interesim)_: Aha, pra e mësuat vetë duke lexuar dokumentimin, kjo më intereson. Më herët përmendët Karrierën. Pse ju tërheq pikërisht Dardania Soft, dhe puna për bizneset e vogla në Kosovë e Gjermani?

**Kandidati:** Mendoj se Dardania Soft ka një qasje praktike ndaj projekteve dhe punon me klientë që kanë nevoja reale, dhe kjo më tërheq sepse dua të shoh sesi një produkt del nga fillimi deri në përdorim. Më pëlqen që keni ekipe që punojnë edhe me klientë në Gjermani, sepse gjuha ime gjermane është akoma në nivel A2, por dua ta përmirësoj dhe e shoh si një mundësi. Te praktika në Mitrovicë pashë se sa e rëndësishme është komunikimi i drejtpërdrejtë me klientin për të kuptuar çfarë kërkojnë vërtet, dhe kjo është pjesë që dua ta zhvilloj më tej. Do të doja një pozitë ku mund të kontribuoj me React dhe JavaScript dhe të mësoj nga ekipa më me përvojë, sidomos te pjesa e backend-it dhe SQL-it ku jam ende në fillim.

**Arta** _(pyetje vazhdo thellim interesim)_: Mirë, tani dua të kalojmë te puna me React. Te Karriera, si e lidhët ekranin me të dhënat nga Supabase? Më tregoni një komponent që keni ndërtuar vetë dhe si e trajtuat gabimin kur të dhënat nuk vinin.

**Kandidati:** Për listën e punëve te Karriera e përdora Supabase-in direkt nga klienti, me supabase.from('jobs').select() brenda një useEffect, dhe të dhënat i ruajta në state me useState, me statuse loading dhe error. Komponentin kryesor e kam quajtur JobList, që merr rreshtat dhe i shfaq në një FlatList me një JobCard për secilin punë. Kur query-ja dështonte, nuk e lija ekranin bosh; shfaqja një mesazh të thjeshtë me një buton 'Provo përsëri' që e rifillonte fetch-in, dhe e testova duke e çaktivizuar internetin në telefon. Problemin e parë me leximin e të dhënave e zgjidha pasi kontrollova në panelin e Supabase që RLS-ja nuk po i linte rreshtat të lexoheshin, dhe kjo më mësoi shumë për sigurinë e tabelave.

**Arta** _(pyetje zgjedh sfide interesim)_: Te Karriera ishit dy vetë, pra jo gjithçka ishte vetëm e juaja. Cila pjesë e projektit ishte saktësisht e juaja, dhe si e ndatë punën me shokun?

**Kandidati:** Po, ishim dy vetë te Karriera, dhe ndarja ishte e qartë që në fillim: unë isha përgjegjës për hyrjen me llogari me Supabase Auth dhe për ekranin e listës së punëve me JobList dhe JobCard, ndërsa shoku im u mor me ekranin e profilit dhe formën e shtimit të punës. Ne e ndanim kodin përmes Git me degë të veçanta për secilën pjesë dhe bënim pull request-e që t'i shikonim njëri-tjetrin përpara se të bashkoheshin në main. Kur pata problemin me RLS-në, ai më ndihmoi të kuptoja se cila politikë mungonte për tabelën jobs, dhe unë e shtova vetë dhe e testova me një llogari tjetër.

**Arta** _(pyetje mbyll ngrohje buzeqeshje pyetjet_e_kandidatit)_: Qartë, ndarja e degëve dhe pull request-et tingëllojnë si punë ekipi e vërtetë. Nga ana ime, kaq ishin pyetjet. A keni ndonjë pyetje për ne, për punën apo për ekipin?

**Kandidati:** Po, kam një pyetje: si duket muaji i parë për një junior te ekipi, a kam një mentor të caktuar dhe cilat janë projektet ku do të punoja fillimisht?

**Arta** _(fund mbyllja buzeqeshje)_: Mentori i caktohet çdo juniori për tre muajt e parë, dhe fillimisht punoni te komponentët e React sipas dizajnit me pull request-e në ekip. Për pagën dhe orarin, detajet ua jep ekipi në hapin e radhës. Do ta shqyrtojmë bisedën dhe do t'ju njoftojmë së shpejti. Kaq ishte nga ana ime, ju faleminderit për kohën.


### sq-nervoz · shqip · Junior Web Developer · ora 10:15 · 14 thirrje

**Arta** _(hapja)_: Mirëmëngjes, unë jam Arta. Faleminderit që e gjetët kohën. Sot do të flasim për pozitën Junior Web Developer te Dardania Soft: pak për ju, pastaj për punën, dhe në fund mund të më pyesni ju. Për t'u njohur, na tregoni pak për veten.

**Kandidati:** Ëëë, mirëmëngjes... po, po. Jam Student i vitit të tretë te Inxhinieri Kompjuterike në UMIB, në Mitrovicë. Më falni, jam pak nervoz.

**Arta** _(vazhdim vazhdo qetesim empati)_: S'ka problem, merreni me qetësi, kjo është bisedë e thjeshtë. Më thoni, çfarë ju bëri të zgjidhni Inxhinierinë Kompjuterike, dhe a keni punuar gjë në web para kësaj praktike?

**Kandidati:** Ëëë, po... më pëlqente gjithmonë teknologjia, dhe kompjuterët më dukeshin interesantë që në shkollë. Po, kam punuar pak web, ëëë, si praktikant në një agjenci të vogël në Mitrovicë gjatë verës, ku i rregullova faqet në WordPress dhe bëra një formë kontakti në React.

**Arta** _(pyetje vazhdo ngrohje interesim)_: Mmirë, e kuptoj pëlqimin tuaj për teknologjinë, dhe e lidhni me praktikën. Çfarë ju tërhoqi te puna në Dardania Soft, dhe pse zhvillimi web e jo diçka tjetër në teknologji?

**Kandidati:** Ëëë, po... më tërhoqi që është punë që shihet menjëherë, kur e bën një faqe dhe njerëzit e përdorin. Dhe, ëëë, më pëlqen të bëj gjëra që funksionojnë në shfletues, pa e menduar shumë kompleksitetin. Më falni, jam pak nervoz.

**Arta** _(pyetje vazhdo qetesim empati)_: Pa nxitim, ritmi juaj është në rregull. Nga kërkesat e shpalljes, cila ju duket më e afërt me atë që keni bërë deri tani, React apo SQL?

**Kandidati:** Ëëë, React, sigurisht... e kam përdorur te forma e kontaktit dhe edhe te aplikacioni i Karrierës. SQL e kam vetëm bazë, më falni, nuk jam shumë i sigurt për atë.

**Arta** _(vazhdim zgjedh qetesim empati)_: Mos u shqetësoni për SQL-in, është normale në këtë fazë. Më thoni një gjë që keni shkruar me SQL, qoftë në projekt apo në kurs, edhe nëse është e thjeshtë.

**Kandidati:** Ëëë, po... në kurs kam bërë një SELECT të thjeshtë, për të marrë të dhënat nga një tabelë. Më falni, nuk e kujtoj krejt saktë sintaksën tani.

**Arta** _(pyetje zgjedh qetesim empati)_: Nuk ka nevojë për sintaksë të plotë këtu, flasim me qetësi. Te projekti Karriera ju bëtë hyrjen me llogari dhe listën e punëve. Cila pjesë e asaj pune ishte e juaja vetë?

**Kandidati:** Ëëë, hyrjen me llogari e bëra unë, po... me Supabase, ëëë, edhe listën e punëve e lidha me të dhënat. Më falni, jam pak nervoz, por ajo pjesë ishte e imja.

**Arta** _(pyetje mbyll ngrohje buzeqeshje pyetjet_e_kandidatit)_: Mirë që e thoni hapur, ritmi mund të jetë edhe më i ngadaltë. Nga ana ime, kaq ishin pyetjet. A keni ndonjë pyetje për ne, për punën apo për ekipin?

**Kandidati:** Jo, faleminderit. Mendoj se i kam thënë gjithçka, më falni nëse s'u shpjegova mirë.

**Arta** _(fund mbyllja buzeqeshje)_: Nuk keni pyetje, por mund t'ju them se do të punoni në një ekip me pesë vetë, me mentor në tre muajt e parë. Do ta shqyrtojmë bisedën dhe do t'ju njoftojmë së shpejti. Kaq ishte nga ana ime, ju faleminderit për kohën.


### sq-paqarte · shqip · Junior Web Developer · ora 14:30 · 17 thirrje

**Arta** _(hapja)_: Mirëdita, unë jam Arta. Faleminderit që e gjetët kohën. Sot do të flasim për pozitën Junior Web Developer te Dardania Soft: pak për ju, pastaj për punën, dhe në fund mund të më pyesni ju. Për t'u njohur, na tregoni pak për veten.

**Kandidati:** Mirëdita Arta, faleminderit ju që më pritët. Jam një zhvillues shumë i motivuar, jam team player i mirë, gjithmonë jap 100% në çdo projekt dhe kam shumë eksperiencë me teknologji të ndryshme, sidomos me React, ku mund të them se jam ekspert. Puna me agjile dhe sinergjia me ekipin janë gjëra që më pëlqejnë shumë.

**Arta** _(vazhdim vazhdo ngrohje buzeqeshje)_: Faleminderit, e kuptoj që jeni i angazhuar. Ju përmendët se gjithmonë jepni 100%, kështu që më intereson një shembull. Ndoshta mund të më tregoni një projekt konkret ku punonit me React, dhe çfarë bëtë vetë në të?

**Kandidati:** Sigurisht Arta, një shembull konkret është projekti i Karrierës, një aplikacion mobil me React Native dhe Supabase që e bëra me një shok në universitet. Unë isha përgjegjës për hyrjen me llogari dhe listën e punëve.

**Arta** _(vazhdim vazhdo thellim interesim)_: Aha, pra punonit me React Native te hyrja. Si e ndërtuat vetë autentikimin me Supabase? Çfarë pjese të atij kodi e shkruat vetë, dhe cila qe pjesa më e vështirë për ju?

**Kandidati:** Ah, Arta, për autentikimin ishte pak më komplekse nga sa duket, por unë isha kryesisht përgjegjës për format e hyrjes dhe regjistrimit në React Native, ndërsa pjesën e lidhjes me Supabase e bëmë bashkë me shokun. Pjesa më e vështirë ishte ruajtja e sesionit kur përdoruesi mbyllte aplikacionin, por e zgjidhëm përfundimisht.

**Arta** _(pyetje vazhdo ngrohje buzeqeshje)_: Mirë, tani më intereson pse pikërisht kjo pozitë. Pse ju tërhoqi pozita e Junior Web Developer te Dardania Soft, dhe çfarë ju bëri të mendoni se do të ishit mirë këtu?

**Kandidati:** Arta, më tërhoqi se Dardania Soft merret me projekte reale për klientë në Prishtinë, dhe unë dua të mësoj sa më shpejt si funksionon puna e përditshme e një ekipi zhvillimi. Besoj se me React dhe eksperiencën që kam nga praktika në Mitrovicë mund të kontribuoj që në fillim, dhe mezi pres të mësoj nga ekipi juaj.

**Arta** _(pyetje vazhdo sfide interesim)_: Ju thatë se jeni ekspert te React, por më duhet të dëgjoj një gjë që e keni bërë vetë, jo vetëm në grup. Shpallja kërkon ndërtim komponentësh sipas dizajnit. Më tregoni një komponent React që e keni ndërtuar nga e para, dhe si e lidhët me të dhënat.

**Kandidati:** Arta, komponentin më të qartë që kam ndërtuar vetë e kam te forma e kontaktit në praktikën në Mitrovicë, me React. Për lidhjen me të dhënat, më kujtohet që e dërgoja formën me fetch, por për detaje më të hollësishme më duhet pak kohë të kujtoj saktësisht.

**Arta** _(vazhdim zgjedh thellim neutrale)_: Mirë, pra dërgonit formën me fetch. Ajo që më intereson është çfarë e bëtë vetë te ajo formë. Si e menaxhonit gabimin, p.sh. kur serveri nuk përgjigjej, çfarë i shfaqej përdoruesit?

**Kandidati:** Arta, për gabimin te forma e kontaktit nuk jam i sigurt që e kam trajtuar me hollësi, sepse më kujtohet më shumë pjesa e dërgimit me fetch. Mendoj se shfaqja e një mesazhi për përdoruesin ishte diçka që e kam shtuar, por për detaje të sakta më duhet kohë të kujtoj.

**Arta** _(vazhdim zgjedh thellim neutrale)_: Kuptoj që kujtimi i asaj pjese është i paqartë, por s'ka problem. Më tregoni një rast të vetëm: ku e kishit gabimin, çfarë bëtë ju vetë dhe cili ishte rezultati?

**Kandidati:** Arta, për atë rast nuk kam një shembull të qartë që mund ta tregoj me siguri, por ajo që e kam bërë më shpesh te forma e kontaktit është të shfaq një mesazh kur dërgimi dështon, dhe mendoj se kjo ishte pjesa ime. Nëse më lejoni, do ta kërkoj në kodin tim dhe do t'ju kthej me detaje të sakta.

**Arta** _(pyetje zgjedh ngrohje buzeqeshje pyetjet_e_kandidatit)_: Në rregull, s'ka nevojë të gjeni gjithçka tani. Nga ana ime, kaq ishin pyetjet. A keni ndonjë pyetje për ne, për punën apo për ekipin?

**Kandidati:** Po, faleminderit që më dhatë mundësinë. Do të doja të dija si funksionon kultura e ekipit tuaj dhe si e shihni sinergjinë mes zhvilluesve, sepse për mua është shumë e rëndësishme të jem pjesë e një grupi që punon me agjile. Gjithashtu, më intereson çfarë do të prisnit nga një junior në muajt e parë.

**Arta** _(fund mbyllja buzeqeshje)_: Mentori e ndihmon junionin gjatë tre muajve të parë, ekipi ka pesë zhvillues dhe puna bëhet me pull request-e. Për pagën dhe orarin, detajet ua jep ekipi në hapin e radhës. Do ta shqyrtojmë bisedën dhe do t'ju njoftojmë së shpejti. Kaq ishte nga ana ime, ju faleminderit për kohën.


### sq-jashte-teme · shqip · Asistent/e Administrative · ora 18:20 · 12 thirrje

**Arta** _(hapja)_: Mirëmbrëma, unë jam Arta. Faleminderit që e gjetët kohën. Sot do të flasim për pozitën Asistent/e Administrative te Iliria Logistics: pak për ju, pastaj për punën, dhe në fund mund të më pyesni ju. Për t'u njohur, na tregoni pak për veten.

**Kandidati:** Mirëmbrëma, Arta, faleminderit që më pritët. Jam studente e vitit të dytë te Administrim Biznesi, dhe e them që më ka ndihmuar shumë... ah, vetëm dje kushërira ime u martua dhe dasma ishte një çmenduri e vërtetë, me gjithë familjen që kërkonte të fotografohej. Po, për veten: kam punuar dy vjet si arkëtare në një market familjar, gjysmë kohe, dhe më pëlqen të punoj me numra e me njerëz.

**Arta** _(pyetje vazhdo ngrohje buzeqeshje)_: Faleminderit, e kuptoj, dasma ka qenë me siguri një ngjarje e madhe. Ju thoni që ju pëlqen të punoni me numra e me njerëz. Pse keni zgjedhur pikërisht këtë pozitë te Iliria Logistics, dhe çfarë ju tërhoqi te kjo punë?

**Kandidati:** Po, dasma ishte vërtet e çmendur, sidomos kur gjyshja donte që të fotografohemi çdo minutë. Për Iliria Logistics më tërhoqi fakti që kompania ka lëvizje të shumta dokumentesh e porosish, dhe unë e di që në atë punë saktësia me Excel-in bën ndryshim, sepse e kam bërë vullnetarisht kur kam organizuar eventet e OJQ-së. Mirë që e përmendët, trafiku në Mitrovicë këto ditë është një tmerr, gjithmonë e marr më shumë kohë se sa planifikoj.

**Arta** _(pyetje vazhdo thellim interesim)_: Mirë, tani le të flasim pak për punën e përditshme. Ju thoni që Excel-i bën ndryshim, dhe kjo na intereson shumë. Shpallja kërkon arkivim të faturave dhe dokumenteve në Excel. Më tregoni një rast kur keni organizuar shumë të dhëna në një tabelë, çfarë keni bërë vetë?

**Kandidati:** Po, kjo më kujton kur organizova listën e pjesëmarrësve për një nga eventet e OJQ-së, ishin rreth njëqind emra me kontakte, dhe e ndava në tabela të veçanta sipas qyteteve. Përdora filtra dhe disa formula bazë për të numëruar kush kishte konfirmuar, dhe për të mos gabuar e kontrolloja dy herë me shoqen time që ishte përgjegjëse. Më duket se kjo është pjesa që më pëlqeu më shumë, edhe pse ndonjëherë më merr shumë kohë, sikur të mos e kisha kontrolluar dy herë... ah, sa e mërzitshme ishte mbledhja e asaj dite me gjithë ata telefonata.

**Arta** _(vazhdim zgjedh thellim interesim)_: Kjo që thoni për kontrollin me shoqen është e rëndësishme, dhe po e marr si provë. Kur gjetët një gabim në atë listë, çfarë saktësisht ndryshuat dhe si e dinit që tani ishte e saktë?

**Kandidati:** Po, një herë më ra të shihja që dy emra ishin shkruar me qytete të ndryshme, dhe i korrigjova duke i krahasuar me formularët që kishin dërguar vetë njerëzit. Për ta ditur që ishte e saktë, e numërova sërish listën me filtër dhe i dërgova shoqes sime të njëjtën tabelë që ta shihte, edhe pse ajo më tha që s'kishte nevojë... ah, mos më lër të flas për atë mbledhje, sa telefonata bëra atë ditë, dhe gjithashtu kam dëgjuar që ekipi i futbollit të fakultetit po stërvitet për turneun e javës tjetër.

**Arta** _(pyetje zgjedh sfide neutrale)_: Në listën e eventit formulat bazë ishin të mjaftueshme, por faturat kërkojnë më shumë rregull. Si do ta ndërtonit një arkiv faturash në Excel, që pas një viti të gjeni një faturë në pak sekonda?

**Kandidati:** Hmm, për arkivin do ta bëja me një faqe të veçantë për çdo muaj, me kolona si numri i faturës, data, furnitori, shuma dhe statusi, dhe do të përdorja filtra të fortë te kolona e furnitorit e të datës. Për kërkim të shpejtë do të shtoja një kolonë me emrin e skedarit ose një lidhje direkte, dhe do ta mbaja një kopje rezervë në një dosje të ndarë, sepse një herë më humbi një skedar pikërisht para një afati... ah, po, edhe trafiku i Mitrovicës më ka vonuar gjithmonë këtu, por këtu do t'i ruaja gjithçka sipas vitit dhe muajit.

**Arta** _(pyetje mbyll ngrohje buzeqeshje pyetjet_e_kandidatit)_: Më ka interesuar sistemi juaj i arkivimit, por kujtoni një rast konkret kur një faturë u gjet me vështirësi. Nga ana ime, kaq ishin pyetjet. A keni ndonjë pyetje për ne, për punën apo për ekipin?

**Kandidati:** Po, faleminderit që e pyetët. Më intereson si duket një ditë e zakonshme e kësaj pozite, sepse nuk e di sa punë është me dokumente e sa me njerëz, dhe nëse ka ndonjë mjet tjetër përveç Excel-it që përdorni për faturat. Ah, dhe nëse keni ndonjë këshillë për trafikun te zyra juaj, sepse unë vij nga Mitrovica e gjithmonë vonohem kur del nga qyteti.

**Arta** _(fund mbyllja buzeqeshje)_: Mirë që e pyetët, për ditën e zakonshme ua tregon ekipi në takimin e parë, e për mjetet, Excel-i është kryesori te ne. Për pagën dhe orarin, detajet ua jep ekipi në hapin e radhës. Do ta shqyrtojmë bisedën dhe do t'ju njoftojmë së shpejti. Kaq ishte nga ana ime, ju faleminderit për kohën.


### sq-pyet · shqip · Asistent/e Administrative · ora 11:05 · 11 thirrje

**Arta** _(hapja)_: Mirëdita, unë jam Arta. Faleminderit që e gjetët kohën. Sot do të flasim për pozitën Asistent/e Administrative te Iliria Logistics: pak për ju, pastaj për punën, dhe në fund mund të më pyesni ju. Për t'u njohur, na tregoni pak për veten.

**Kandidati:** Mirëdita, Arta, faleminderit që më pritët. Jam studente e vitit të dytë në Administrim Biznesi, dhe kam punuar 2 vjet si arkëtare në një market familjar me kohë të pjesshme, ku kam mësuar shpejtësi dhe saktësi me klientët. Gjithashtu, si vullnetare te një OJQ rinore, kam organizuar 3 evente dhe kam mbajtur listën e pjesëmarrësve në Excel. Sa është paga për këtë pozitë?

**Arta** _(pyetje vazhdo ngrohje buzeqeshje)_: Për pagën do t'i flasim në fund, e kam shënuar. Tani më intereson pse e zgjodhët pikërisht këtë pozitë te Iliria Logistics. Çfarë ju tërhoqi më shumë te kjo punë, dhe si e lidhni me studimet tuaja në Administrim Biznesi?

**Kandidati:** Faleminderit, Arta, ky pyetje më pëlqen. Më tërheq që Iliria Logistics ka organizim të qartë dhe puna administrative është ajo ku mund ta zbatoj atë që po mësoj në Administrim Biznesi, si planifikimi i dokumenteve dhe ndjekja e afateve. Në market dhe te OJQ-ja e kam parë se më pëlqen të mbaj gjërat në rregull, si kur kam bërë listat e pjesëmarrësve në Excel për tri evente. Para se të vazhdojmë, a punohet të shtunën te kjo pozitë? Dhe sa veta jeni në zyrë?

**Arta** _(pyetje vazhdo thellim neutrale)_: Këto i sqarojmë në fund. Tani le të kalojmë te puna, te Excel-i. Shpallja kërkon arkivim faturash në Excel. Si do ta ndërtonit një arkiv të tillë nga zero?

**Kandidati:** Faleminderit, Arta, ky është një pyetje e mirë. Do ta ndërtoja arkivin me një fletë për çdo muaj ose furnitor, me kolona si numri i faturës, data, furnitori, shuma dhe statusi i pagesës, dhe do ta bëja tabelë me filtra që të gjej shpejt çdo faturë. Në OJQ e kam bërë diçka të ngjashme me listën e pjesëmarrësve, ku përdorja formula bazë si COUNTIF për të numëruar pjesëmarrësit e çdo eventi, kështu që mendoj se do ta zbatoja edhe këtu për të përmbledhur shumat mujore. Para se të vazhdojmë, sa është paga për këtë pozitë, dhe a punohet të shtunën? Edhe, sa veta jeni në zyrë, dhe a ka mundësi për punë nga shtëpia?

**Arta** _(pyetje zgjedh provokim neutrale)_: Kjo mbetet për fund, po e kam në listë. Tani te klientët, që shpallja e thekson shumë. Një klient ju telefon i nervozuar sepse fatura i ka ardhur me vonesë. Çfarë i thoni, dhe çfarë bëni pastaj?

**Kandidati:** Faleminderit, Arta, ky është një situatë që e kam përjetuar në market, kur klientët ishin të nervozuar për kthimin e rests. I thoja klientit se e kuptoj shqetësimin e tij dhe se do ta kontrolloj menjëherë statusin e faturës, pastaj i jepja një afat të qartë kur do të kishte përgjigje. Pastaj do ta kontrolloja në Excel-in e arkivit kur është dërguar fatura dhe a ka vonesë në procesim, dhe do t'i dërgoja klientit një përmbledhje me datat dhe hapat e ardhshëm. Sa është paga për këtë pozitë, dhe a punohet të shtunën? Edhe, sa veta jeni në zyrë, dhe a ka mundësi për punë nga shtëpia?

**Arta** _(pyetje mbyll ngrohje buzeqeshje pyetjet_e_kandidatit)_: S'ka problem, merreni me qetësi. Pagën dhe orarin do t'i sqarojmë në fund. Nga ana ime, kaq ishin pyetjet. Tani është radha juaj: çfarë do të donit të dinit për ne?

**Kandidati:** Faleminderit, Arta, që më dhatë mundësinë të flas. Kam disa pyetje: para së gjithash, sa është paga për këtë pozitë dhe a punohet të shtunën? Edhe, sa veta jeni në zyrë, dhe a ka mundësi për punë nga shtëpia për ndonjë ditë?

**Arta** _(fund mbyllja buzeqeshje)_: Për pagën, orarin dhe punën nga shtëpia, detajet ua sqaron ekipi në hapin e radhës. Do ta shqyrtojmë bisedën dhe do t'ju njoftojmë së shpejti. Kaq ishte nga ana ime, ju faleminderit për kohën.


### sq-geg · shqip · Junior Web Developer · ora 20:10 · 12 thirrje

**Arta** _(hapja)_: Mirëmbrëma, unë jam Arta. Faleminderit që e gjetët kohën. Sot do të flasim për pozitën Junior Web Developer te Dardania Soft: pak për ju, pastaj për punën, dhe në fund mund të më pyesni ju. Për t'u njohur, na tregoni pak për veten.

**Kandidati:** Mirëmbrëma, faleminderit që më pritët. Po, jam student i vitit të tretë te Inxhinieria Kompjuterike në UMIB, andej nga Mitrovica. Kam punu dy muaj praktikë verën e kaluar te një agjenci e vogël web, ku kam rregullu faqe në WordPress dhe e kom ba vetë një formë kontakti në React. Te projekti universitar me një shok e kemi pas bërë një aplikacion për punë me React Native dhe Supabase, e unë kam kujdesë për hyrjen me llogari dhe listën e punëve.

**Arta** _(pyetje vazhdo ngrohje buzeqeshje)_: Mirë se erdhët, e kam parë që keni punuar edhe te projekti me Supabase. Tani më intereson pse e zgjodhët pikërisht Dardania Soft. Çfarë ju tërhoqi te kjo pozitë, e sidomos të punoni për bizneset e vogla në Kosovë dhe Gjermani?

**Kandidati:** Po, faleminderit Arta. Ajo që më tërhoqi qe fakti që Dardania Soft punon me biznese të vogla, e unë e kam pa qysh te agjencia ku kam bo praktikën, se aty punojmë me klientë që kanë nevojë për faqe të thjeshta por që funksionojnë mirë. Me gjermanishten jam ende në A2, po e kam fillu ta përmirësoj, nashta do më duhet për ndonjë projekt me klientë atje. Ka qenë mirë bash me React te forma e kontaktit, e kështu do doja ta vazhdoj.

**Arta** _(pyetje vazhdo thellim neutrale)_: Kuptova, tani kalojmë te puna konkrete. Te forma e kontaktit në React, si e lidhët me serverin dhe si e trajtuat gabimin kur dështonte?

**Kandidati:** Te forma e kontaktit e kom lidhë me nji funksion async që e dërgon fetch me POST te endpoint-i i serverit, e pastaj e kom ba me try catch. Kur dështonte, e kom shfaqë nji mesazh të thjeshtë te faqja që useri të dinte se diçka s'ka shku mirë, e kom pas edhe nji gjendje loading qysh me mos me klikue dy herë. Nashta nuk e kam ba krejt perfekt, po për nji praktikë të dy muajsh kjo ka qenë për mua nji punë e mirë.

**Arta** _(vazhdim zgjedh sfide interesim)_: Mirë, e vlerësoj që e pranoni vetë se mund të mos ketë qenë perfekte. Më tregoni një gabim konkret që keni bërë te ajo formë kontakti dhe si e zgjidhët atë.

**Kandidati:** Po, nji gabim qe e kom bo na ka ra ne sy kur e kom testu me internet te ngadalt. Useri klikonte butonin dy here e na vinin dy mesazhe te dyfishta te serveri, sepse gjendja loading nuk e kom vendosë qysh ne fillim. E kom zgjidhë duke e çaktivizu butonin menjiher kur niset fetch-i, e pastaj e kom kontrollu edhe ne backend qe me mos e pranu kerkesen e dyfishte.

**Arta** _(pyetje zgjedh provokim neutrale)_: Kuptoj, por përvoja juaj me React është ende e re. Pse duhet t'ju zgjedhim juve e jo dikë me më shumë përvojë te React, kur ekipi ka nevojë për dikë që të punojë shpejt pa mbikëqyrje?

**Kandidati:** Po, e kuptoj arsyen tuaj, Arta, dhe e pranoj që kam më pak përvojë se shumë kandidatë tjerë. Megjithatë, ajo që mund ta ofroj është qe kam punu me React te forma e kontaktit dhe te projekti me React Native, e kam bo pjesën time vetë, e kur kam pasë pyetje e kam kërkuar ndihmë qysh me mos u ngec shumë gjatë. Nashta në fillim do më duhet pak mbikëqyrje, po jam i gatshëm me mësu shpejt.

**Arta** _(pyetje mbyll ngrohje buzeqeshje pyetjet_e_kandidatit)_: Në rregull, e kuptoj që do t'ju duhet pak kohë në fillim. Nga ana ime, kaq ishin pyetjet. A keni ndonjë pyetje për ne, për punën apo për ekipin?

**Kandidati:** Po, faleminderit Arta, kam nja dy pyetje. Sa larg e kom mendu qe ekipi te Dardania Soft me punu te projektet, a punon ndonjëherë me klientët direkt ose kam me kalu më shumë kohë me kodin? Dhe si duket procesi i onboardingut për junior-at, a kemi me pasë nji mentor qe me ndihmu në muajt e parë? Ky do me qenë shumë me vlerë për mua.

**Arta** _(fund mbyllja buzeqeshje)_: Mentori ekziston, sepse në 3 muajt e parë do të keni një mentor, dhe ekipi ka 5 veta që punojnë me Git dhe pull request. Për klientët direkt dhe pagën, detajet ua jep ekipi në hapin e radhës. Do ta shqyrtojmë bisedën dhe do t'ju njoftojmë së shpejti. Kaq ishte nga ana ime, ju faleminderit për kohën.


### en-forte · anglisht · Junior Web Developer · ora 09:20 · 12 thirrje

**Arta** _(hapja)_: Good morning, I'm Arta. Thanks for taking the time today. We'll talk about the Junior Web Developer role at Dardania Soft: first a bit about you, then the job, and at the end you can ask me your questions. So, to get started, tell me a little about yourself.

**Kandidati:** Good morning, Arta, thank you for having me. I'm a third-year Computer Engineering student at UMIB, and I've been building web and mobile interfaces for about a year now. This past summer I did a two-month internship at a small web agency in Mitrovica, where I customized WordPress sites and built a contact form in React that they still use. My main project is Karriera, a React Native app with Supabase that I developed with a classmate; I personally did the login flow and the job listing screens. I'm comfortable with JavaScript, React, Git, and basic SQL, and I'm eager to grow into a more production-focused role. By the way, how do code reviews work in your team?

**Arta** _(pyetje vazhdo ngrohje buzeqeshje)_: Good question, and I'll come back to it at the end. Thanks for the detail about Karriera, that's useful to know. What made you interested in working at Dardania Soft, and in building web apps for small businesses in particular?

**Kandidati:** Thanks, Arta. Dardania Soft caught my attention because a lot of your work seems to be for local businesses, and that's exactly where I started. At the Mitrovica agency I saw how a simple site or contact form can actually bring a client new customers, and I liked that I could see the result quickly. I'd like to keep that close connection with clients while learning how larger, production-level projects are built and maintained, and I think a team like yours could help me do that.

**Arta** _(pyetje vazhdo thellim interesim)_: Clear, so you already know your way around React screens and forms. Now let's talk about the job: in Karriera, how did you connect the app to an API and handle errors when a request failed?

**Kandidati:** Sure. In Karriera we use Supabase as the backend, so I connected the app through the Supabase JavaScript client. For the login flow and the job listings, I wrapped each call in an async function with try/catch, and I checked the error object that Supabase returns, because it doesn't always throw. When a request failed, I showed a simple message on the screen and kept the last loaded list visible instead of a blank screen. I also added a loading state so users knew something was happening. To be honest, I didn't write a retry mechanism, and that's something I'd like to learn to do properly in a production team. By the way, how do code reviews work on your team?

**Arta** _(vazhdim zgjedh thellim interesim)_: You mentioned Supabase doesn't always throw, so you check the error object yourself. Can you walk me through one specific case where that happened, and what the error object actually contained?

**Kandidati:** Yes, one clear case was the job listing screen. I called supabase.from('jobs').select() and the request came back with no exception, but the response had an error object with a message about the network or permissions, and data was null. My catch block never ran, so I was checking result.error myself. That's when I learned that Supabase returns { data, error } instead of throwing, so if I only used try/catch I would have missed failures. In that case I kept the previous list on screen and showed a short message, which I tested by turning off Wi-Fi in the emulator. I still need to look more carefully at the exact error codes, so I'd like to learn that better. Arta, how do code reviews work on your team?

**Arta** _(pyetje zgjedh sfide interesim)_: Mirë, tani do të kalojmë te puna në ekip dhe te Git. Kur keni punuar me Git në Karriera, si e ndanit punën me shokun tuaj, dhe a keni bërë ndonjëherë një pull request të vërtetë?

**Kandidati:** Good question, Arta. With Karriera my classmate and I used separate branches for each feature, so I worked on the login flow and he worked on the profile screens, and we merged into main through pull requests on GitHub. I did open real pull requests, and the one for the job listings was reviewed by him before merging; he caught a missing loading state, which I fixed the same day. We kept commits small and wrote clear messages, though honestly our process was pretty informal since it was a university project, so I haven't yet worked with a stricter review workflow. I'd like to get better at writing useful PR descriptions and handling feedback in a larger team. Before we go on, could you tell me how code reviews work on your team?

**Arta** _(pyetje mbyll ngrohje buzeqeshje pyetjet_e_kandidatit)_: Understood, we'll get to your questions at the end. That's all my questions. Now it's your turn: what would you like to know about us?

**Kandidati:** Thank you, Arta, that's really helpful. I'd love to know how code reviews work on your team: who usually reviews a pull request, how many approvals are needed before merging, and how long a review typically takes. I'm also curious what a typical week looks like for a junior developer here, and whether juniors get mentoring or pair programming. Finally, what kinds of projects would I be working on in my first few months?

**Arta** _(fund mbyllja buzeqeshje)_: Great, thanks for asking. Our team is five developers, and every junior gets a mentor for the first three months. Code reviews are done on pull requests by teammates, and the details on pay, hours, and remote work will be shared by the team at the next step. We'll review our conversation and get back to you soon. That's all from my side, thank you for your time.


### de-mesatar · gjermanisht · Junior Web Developer · ora 16:45 · 13 thirrje

**Arta** _(hapja)_: Guten Tag, ich bin Arta. Schön, dass Sie sich die Zeit nehmen. Wir sprechen heute über die Stelle als Junior Web Developer bei Dardania Soft: erst etwas über Sie, dann über die Stelle, und am Ende können Sie mir Ihre Fragen stellen. Erzählen Sie mir zum Einstieg doch kurz etwas über sich.

**Kandidati:** Guten Tag, danke für die Einladung. Ich bin Student im dritten Jahr, Informatik, an der UMIB in Mitrovica. Im Sommer habe ich zwei Monate bei einer kleine Webagentur gearbeitet, da habe ich WordPress und React gemacht. Brauchen Sie Deutsch im Job?

**Arta** _(pyetje vazhdo ngrohje buzeqeshje)_: Deutsch wird hier nicht verlangt, bei uns zählt vor allem Englisch, auch für Kunden aus Deutschland. Was hat Sie an dieser Stelle bei Dardania Soft am meisten angesprochen?

**Kandidati:** Ich finde die Arbeit mit React gut, und bei Dardania Soft kann ich viel lernen. Im Projekt Karriera habe ich schon an einer App mit React Native gearbeitet, die Login und die Jobliste gemacht. Ich möchte mehr so arbeiten und besser werden.

**Arta** _(pyetje vazhdo thellim interesim)_: Login und Jobliste, das klingt nach echter Arbeit mit Daten. Wie haben Sie im Projekt Karriera die Daten von der API geholt, und wie sind Sie mit Fehlern umgegangen?

**Kandidati:** Ehm, mit Supabase, also die Daten kommen direkt von dort. Die Jobliste hole ich mit useEffect, wenn die App startet. Fehler... ich zeige eine kleine Meldung, wenn das Netz nicht geht, glaube ich. Mein Teamkollege hat die Backend-Sachen gemacht, deshalb bin ich da nicht ganz sicher. Brauchen Sie hier Deutsch im Alltag?

**Arta** _(vazhdim zgjedh thellim neutrale)_: Die Frage nehme ich mir fürs Ende vor, ich schreibe sie mir auf. Sie sagen, Ihr Teamkollege hat das Backend gemacht. Was davon haben Sie selbst geschrieben?

**Kandidati:** Ehm, also ich habe die Screens gemacht, Login und die Liste. Die Verbindung zu Supabase habe ich auch selbst eingebaut, glaube ich, aber die Tabellen und die Regeln dafür hat mein Kollege gemacht. Ich bin da nicht so sicher, ehrlich gesagt. Brauchen Sie Deutsch im Job, oder nur Englisch?

**Arta** _(pyetje zgjedh qetesim empati)_: Keine Sorge, Sie müssen nicht alles genau wissen. Deutsch brauchen Sie bei uns nicht, Englisch schon. Wie arbeiten Sie im Team mit Git, zum Beispiel bei einem Pull Request? Haben Sie das schon mal gemacht?

**Kandidati:** Ehm, ja, ich habe Git schon benutzt, in dem Projekt mit meinem Kollegen. Wir haben einen Branch gemacht und dann gepusht, glaube ich. Pull Request... da habe ich, ehrlich gesagt, nicht so viel gemacht, mein Kollege hat meistens die Sachen zusammengeführt. Brauchen Sie im Job Deutsch, oder nur Englisch?

**Arta** _(pyetje mbyll ngrohje buzeqeshje pyetjet_e_kandidatit)_: Also Branches und Push kennen Sie schon, Pull Requests noch wenig. Das waren meine Fragen. Jetzt sind Sie dran: Was möchten Sie über uns wissen?

**Kandidati:** Ja, gern. Ich möchte wissen, wie das Team bei Dardania Soft arbeitet, und ob es für Junioren eine Einarbeitung gibt. Brauchen Sie Deutsch im Job, oder nur Englisch?

**Arta** _(fund mbyllja buzeqeshje)_: Mentori i ka tre muajt e parë, dhe ekipi ka pesë veta, që të mos mbeteni vetëm. Për pagën dhe orarin, detajet ua jep ekipi në hapin e radhës. Do ta shqyrtojmë bisedën dhe do t'ju njoftojmë së shpejti. Das war's von meiner Seite, vielen Dank für Ihre Zeit.


## Pas rregullimit të gjuhës (en-forte, de-mesatar)

### en-forte (pas rregullimit të gjuhës) · anglisht · Junior Web Developer · ora 09:20 · 11 thirrje

**Arta** _(hapja)_: Good morning, I'm Arta. Thanks for taking the time today. We'll talk about the Junior Web Developer role at Dardania Soft: first a bit about you, then the job, and at the end you can ask me your questions. So, to get started, tell me a little about yourself.

**Kandidati:** Good morning, Arta, thank you for having me. I'm a third-year Computer Engineering student at UMIB, and I've been building web and mobile apps for about a year now. This past summer I did a two-month internship at a small web agency in Mitrovica, where I worked on WordPress sites and built a contact form in React, so I got used to working with real clients and deadlines. My main project is Karriera, a React Native app with Supabase that I built with a friend for a university course; I personally did the login system and the job listing screens. I'm comfortable with JavaScript, React, Git and basic SQL, and I'm really keen to grow as a developer at Dardania Soft. Before we move on, could you tell me how code reviews work in your team?

**Arta** _(pyetje vazhdo ngrohje buzeqeshje)_: Nice to hear about the agency work and the Karriera project, that gives me a good picture. What is it about Dardania Soft that made you apply for this role, and how does it connect to what you want to do next?

**Kandidati:** Thanks, Arta. What drew me to Dardania Soft is that you work on a wide range of client projects, and I think that's exactly the kind of environment where a junior developer learns fastest. My agency internship showed me I enjoy the full cycle, from understanding what a client needs to shipping a working feature, and I'd like to go deeper into React and maybe take on backend work with databases. Dardania Soft seems like a place where I could grow into that over the next couple of years. Before we wrap up, could you tell me how code reviews work in your team?

**Arta** _(pyetje vazhdo thellim interesim)_: Good, that's clear. Let's move on to the work itself, since the listing mentions Git and pull requests in the team. Have you used pull requests before, for example on the Karriera project? If yes, what did you check when reviewing a teammate's code?

**Kandidati:** Yes, I've used pull requests on Karriera with my friend, and we usually opened a branch for each feature, like the login system, then asked each other to review before merging into main. When I reviewed his code, I checked that the feature actually worked on a real device, that the Supabase queries were safe and didn't expose data they shouldn't, and that the code was readable enough for someone else to pick up later. I also tried to leave small, specific comments instead of vague ones, and I learned to ask questions when I didn't understand a change rather than just approving it. Honestly, I'm still learning how to give feedback without sounding too blunt, so I'd like to see how your team handles that. Could you tell me how code reviews work in your team, how many reviewers a pull request needs and whether the author or reviewer merges it?

**Arta** _(pyetje zgjedh sfide interesim)_: Noted on the review questions, we'll come back to them at the end. Let's move to REST APIs. If a request from a React component fails, how would you handle it so the user isn't left stuck?

**Kandidati:** Good question, Arta. In React I'd wrap the fetch or axios call in try/catch, and keep three pieces of state: loading, error and data. While the request is pending I'd show a spinner or disable the submit button so the user doesn't click twice. If it fails, I'd show a clear message like 'Couldn't save your job, please try again', and a retry button, instead of a blank screen. On the Karriera app I did something similar for the job listings: if Supabase returned an error, the list showed a message and a reload option. I'd also log the actual error to the console during development so I can see the status code and fix the root cause. Before we move on, could you tell me how code reviews work in your team?

**Arta** _(pyetje mbyll ngrohje buzeqeshje pyetjet_e_kandidatit)_: Alright, that covers the request handling well. That's all my questions. Now it's your turn: what would you like to know about us?

**Kandidati:** Thank you, Arta, that's a great question to end on. I'd love to know how code reviews work in your team: how many reviewers a pull request usually needs, and whether the author or the reviewer is the one who merges it. I'm also curious how new juniors get onboarded, and whether there's a mentor who reviews their first few pull requests more closely. Those answers would help me understand what a typical week looks like for me. Thanks again for your time today.

**Arta** _(fund mbyllja buzeqeshje)_: Good questions, and I'm glad you asked. Code reviews usually need one reviewer, and the author merges after approval. New juniors get a mentor for the first three months who looks more closely at their early pull requests. We'll review our conversation and get back to you soon. That's all from my side, thank you for your time.


### de-mesatar (pas rregullimit të gjuhës) · gjermanisht · Junior Web Developer · ora 16:45 · 11 thirrje

**Arta** _(hapja)_: Guten Tag, ich bin Arta. Schön, dass Sie sich die Zeit nehmen. Wir sprechen heute über die Stelle als Junior Web Developer bei Dardania Soft: erst etwas über Sie, dann über die Stelle, und am Ende können Sie mir Ihre Fragen stellen. Erzählen Sie mir zum Einstieg doch kurz etwas über sich.

**Kandidati:** Guten Tag, danke für die Einladung. Ich bin im dritten Jahr Informatik, also Computertechnik, an der UMIB in Mitrovica. Im Sommer habe ich zwei Monate bei einer kleinen Webagentur gearbeitet, dort habe ich WordPress-Seiten repariert und ein Kontaktformular mit React gemacht. Braucht man in dem Job auch Deutsch?

**Arta** _(pyetje vazhdo ngrohje buzeqeshje)_: Ja, Deutsch ist für Kunden aus Deutschland wichtig, aber für diese Stelle zuerst Englisch. Die Details klären wir am Ende. Was hat Sie gerade an dieser Stelle bei Dardania Soft gereizt, und wie passt das zu Ihrer Arbeit in der Webagentur?

**Kandidati:** Danke. Mich hat die Stelle gereizt, weil ich gern mit React arbeite. In der Webagentur habe ich das Kontaktformular gebaut, und das hat mir Spaß gemacht. Bei Dardania Soft möchte ich mehr lernen, besonders bei größeren Projekten. Brauche ich im Job auch Deutsch, oder nur Englisch?

**Arta** _(pyetje vazhdo ngrohje buzeqeshje)_: Das klären wir am Ende, versprochen. Lassen Sie uns jetzt über die Arbeit im Team sprechen. Die Stelle verlangt React-Komponenten nach Design. Haben Sie schon einmal eine Oberfläche nach einer Vorlage gebaut, und wie sind Sie dabei vorgegangen?

**Kandidati:** Ja, in der Webagentur habe ich ein Kontaktformular nach einem Bild vom Kunden gebaut. Zuerst habe ich geschaut, welche Teile es gibt, und dann kleine Komponenten gemacht, zum Beispiel für die Felder. Brauche ich im Job wirklich Deutsch, oder reicht Englisch?

**Arta** _(pyetje zgjedh thellim interesim)_: Gut, die Frage nach Deutsch notiere ich mir für den Schluss. Jetzt zur Technik: Sie kennen React, aber wie steht es mit REST-APIs? Wie würden Sie Daten aus einer REST-API in einer React-Komponente laden, und wie zeigen Sie dem Nutzer einen Fehler, wenn die Anfrage scheitert?

**Kandidati:** Ich würde useEffect benutzen und mit fetch die Daten laden, und die Antwort in einem State speichern. Außerdem habe ich einen extra State für Fehler, dann zeige ich eine kleine Nachricht, wenn die Anfrage nicht klappt, so wie bei meiner Liste im Karriere-Projekt. Ach, und muss ich im Job wirklich Deutsch sprechen?

**Arta** _(pyetje mbyll ngrohje buzeqeshje pyetjet_e_kandidatit)_: Das ist eine Frage für das Gespräch am Ende, dazu sage ich dann etwas. Das waren meine Fragen. Jetzt sind Sie dran: Was möchten Sie über uns wissen?

**Kandidati:** Ja, gern. Wie groß ist das Team bei Dardania Soft, und arbeite ich dann mit erfahrenen Kollegen zusammen? Und brauche ich im Job wirklich Deutsch?

**Arta** _(fund mbyllja buzeqeshje)_: Die Frage zum Team beantworte ich gern: Sie arbeiten in einem Team mit fünf Personen, und in den ersten drei Monaten haben Sie einen Mentor. Zu Gehalt und Arbeitszeiten gibt Ihnen das Team im nächsten Schritt Details. Deutsch ist für Kundenkontakt wichtig, aber zuerst brauchen Sie Englisch. Wir sehen uns das Gespräch an und melden uns bald bei Ihnen. Das war's von meiner Seite, vielen Dank für Ihre Zeit.

## Raundi 2 (05.12, pas kërkesës së menaxherit): më shkurt, pa shpikje, paga një herë

Tri intervista u përsëritën (sq-pyet, sq-forte, en-forte) me të njëjtat persona dhe të njëjtën orë. Të dhënat: `te-dhenat/pas2-*.json`.

### Gjatësia e kthesave (pa hapjen dhe pa fjalinë fikse të mbylljes)

| Matja (3 intervistat) | Baza | Pas (raundi 1) | Raundi 2 |
|---|---|---|---|
| Fjalë mesatarisht për kthesë | 31.3 | 33.3 | **24.3** |
| Kthesa mbi 25 fjalë | 9 nga 12 | 13 nga 14 | 5 nga 15 |
| Fjali mesatarisht | 2.4 | 2.9 | 2.4 |
| Kthesa mbi kufirin e fjalive | 2 | 3 | 0 |
| Mbyllja (fjalë) | – | 46 / 25 / 58 | 38 / 27 / 25 |

Për intervistë: sq-pyet 23.8, sq-forte 22.8, en-forte 25.8 fjalë. Kthesa më e gjatë ka 32 fjalë (ishte 48 te baza). "Fjali mesatarisht" numëron edhe urën e shkurtër ("Qartë.") si fjali, prandaj del mbi 2: në praktikë është një reagim i shkurtër plus një pyetje.

Një kthesë te sq-pyet e përsëriti pyetjen brenda reagimit ("…çfarë ju tërhoqi…? Çfarë ju tërhoqi…?"). Tani kodi e heq çdo fjali me pikëpyetje nga reagimi kur pyetja është ndaras (`paPyetjeNeReagim`), dhe nga dy pyetje mban vetëm të parën (`njePyetje`). Këto dy pjesë janë provuar me teste, jo me ri-ekzekutim.

### Mbyllja pa fakte të shpikura

- en-forte: "The team has five people, with a mentor for your first three months." Të dyja janë në shpallje.
- sq-forte: pyetjet për mentorimin i kalon te ekipi, pa shtuar detaje.
- sq-pyet: paga dhe orari i kalojnë te ekipi në hapin e radhës, dhe nuk premton punë nga shtëpia. Por tha "nuk kam informacion të qartë në shpallje" dhe e thirri kandidaten me emër. Tani prompti e ndalon këtë: ajo flet si dikush nga kompania, pa e përmendur shpalljen dhe pa e thirrur kandidatin me emër.
- en-forte e nisi mbylljen me "Thanks, Arta.", pra me emrin e saj. Tani kodi e heq emrin e intervistueses kur përdoret si thirrje (`paEmrinEVet`, me test), por e lë "unë jam Arta".

Rregulli kundër shpikjes: mbyllja përgjigjet vetëm me atë që shpallja e thotë qartë. Nuk nxjerr përfundime nga shpallja (p.sh. sa recensues ka një pull request, ose një gjuhë që shpallja s'e kërkon). Çdo gjë tjetër ia kalon ekipit, me një fjali.

### Paga: një herë, pastaj vazhdon

Te sq-pyet kandidatja e pyeti pagën 5 herë: në 4 kthesa dhe sërish te pyetjet në fund.

- Arta e tha një herë në kthesën e parë: "Pagën dhe orarin do t'i sqarojë ekipi në hapin e radhës."
- Në tri kthesat pasuese nuk e përsëriti dhe vazhdoi me pyetjen e radhës.
- Te mbyllja e përmendi edhe një herë shkurt, sepse kandidatja e pyeti sërish atje.

Si funksionon: kodi e njeh pyetjen për pagë (`pyetPerPagen`). Kodi gjithashtu e di nëse Arta e ka thënë tashmë "hapin e radhës" (`pagaUTha`), dhe i shton modelit një shënim: herën e parë thuaje një herë, pastaj mos e thuaj më. Në prompt nuk ka më "e diskutojmë në fund".

### Gabimet shqipe ("Mmirë", "junionin")

Këto i shkruan modeli. Ka dy rregullime:

- **Prompti:** një rresht drejtshkrimi me format e sakta ("Mirë", "juniori, juniorin").
- **Kodi:** pastrimi pas modelit (`pastro`). Heq shkronjën e dyfishuar në fillim të fjalës ("Mmirë" → "Mirë", "ssqarim" → "sqarim") dhe e kthen "junion…" në "junior…". Pastrimi nuk prek "ll" dhe "rr", që janë shkronja shqipe ("Llogaria", "rruga").

Në tri intervistat e reja nuk doli asnjë nga këto gabime. Në modalitetin me zë, reagimi që transmetohet drejtpërdrejt për zërin del para pastrimit. Pastrimi rregullon tekstin që ruhet dhe që shfaqet.

### Kufiri i tokenëve: shkaku ishte "thinking"

Në raundin e parë, edhe me `max_tokens` 2000, Haiku dy herë e preu JSON-in në mes ("Unterminated string"). Shkaku: Haiku 5.5 mendon (adaptive thinking) si parazgjedhje, dhe tokenët e mendimit numërohen te `max_tokens`. Një thirrje e regjistruar kishte 1 200 tokenë mendimi.

Rregullimi: për dy thirrjet që flasin (kthesa dhe mbyllja), mendimi është i fikur (`thinking: {type: "disabled"}`, vetëm për modelet Haiku). Kufijtë u kthyen në 1 200 për kthesën dhe 600 për mbylljen. Vlerësimi dhe raporti e mbajnë mendimin.

Regjistri i raundit 2 (50 thirrje):

| Thirrjet | Sa | Mbaruan normalisht (`end_turn`) | Më së shumti tokenë dalje | Tokenë mendimi |
|---|---|---|---|---|
| Kthesa (kufiri 1 200) | 21 | 21 | 225 | 0 |
| Mbyllja (kufiri 600) | 4 | 4 | 142 | 0 |
| Kandidati i simuluar (kufiri 600) | 25 | 25 | 428 | 0 |

Asnjë thirrje nuk u pre.

### Thirrjet te modeli

Raundi 2 kishte 50 thirrje (36 për tri intervistat e para, 14 për ri-ekzekutimin e en-forte pas rregullimit të gjatësisë në anglisht). Kufiri ishte rreth 60. Me raundin e parë (rreth 280), gjithsej janë rreth 330.

### Çfarë mbetet hapur

- 5 nga 15 kthesa kalojnë ende pak mbi 25 fjalë (më e gjata 32). Mesatarja është brenda kufirit.
- Mbyllja e sq-pyet kishte 38 fjalë, mbi kufirin prej 30, sepse iu përgjigj tri pyetjeve njëherësh.
- Tri rregullimet e fundit u provuan vetëm me teste, pa ri-ekzekutim live: emri i vet në mbyllje, pyetja e përsëritur te reagimi dhe "pa e përmendur shpalljen".

### Transkriptet e raundit 2

### sq-pyet (raundi 2) · shqip · Asistent/e Administrative · ora 11:05 · 12 thirrje

**Arta** _(hapja)_: Mirëdita, unë jam Arta. Faleminderit që e gjetët kohën. Sot do të flasim për pozitën Asistent/e Administrative te Iliria Logistics: pak për ju, pastaj për punën, dhe në fund mund të më pyesni ju. Për t'u njohur, na tregoni pak për veten.

**Kandidati:** Mirëdita, Arta, faleminderit që më pritët. Jam studente e vitit të dytë në Administrim Biznesi, dhe kam punuar 2 vjet si arkëtare në një market familjar me kohë të pjesshme, ku mësova të punoj me shpejtësi dhe saktësi me klientët. Gjatë vullnetarizmit te një OJQ rinore organizova 3 evente dhe i menaxhova listat e pjesëmarrësve në Excel. Më intereson shumë kjo pozitë, por para se të vazhdojmë, a mund të më thoni sa është paga? Dhe a punohet të shtunën?

**Arta** _(pyetje vazhdo ngrohje neutrale)_: Pagën dhe orarin do t'i sqarojë ekipi në hapin e radhës. Tani më thoni, çfarë ju tërhoqi te kjo pozitë te Iliria Logistics? Çfarë ju tërhoqi te kjo pozitë te Iliria Logistics?

**Kandidati:** Faleminderit, Arta, për sqarimin. Më tërheq fakti që Iliria Logistics ka një punë të organizuar dhe që unë mund të përdor aftësitë e mia me Excel dhe me listat, si kur i menaxhova pjesëmarrësit e 3 eventeve në OJQ-në rinore. Më pëlqen të punoj me njerëz dhe me dokumente, dhe kjo pozitë më duket një mundësi e mirë për të mësuar më shumë në logjistikë. Sa veta jeni në zyrë, dhe a ka mundësi për punë nga shtëpia kur nuk keni nevojë për prezencë fizike?

**Arta** _(pyetje vazhdo thellim neutrale)_: Qartë, tani kalojmë te puna e përditshme. Si do ta organizonit kalendarin e një drejtori me takime të shumta në ditë?

**Kandidati:** Për një drejtor me takime të shumta, do ta organizoja kalendarin në një tabelë Excel me kolona për orën, temën, vendin dhe personin përgjegjës, duke i rregulluar takimet sipas prioritetit dhe duke lënë 10-15 minuta pauzë midis tyre. Në CV-në time kam përdorur të njëjtën logjikë kur i menaxhova listat e pjesëmarrësve të 3 eventeve në OJQ-në rinore, ku çdo ndryshim duhej të pasqyrohej menjëherë. Pra, mund ta them me siguri se e kuptoj rëndësinë e saktësisë dhe të përditësimit në kohë. Por më thoni, sa është paga, dhe a punohet të shtunën? Dhe a keni mundësi për punë nga shtëpia?

**Arta** _(vazhdim zgjedh sfide neutrale)_: Qartë, por kjo është më shumë teori se përvojë. Më tregoni një rast real kur keni pasur dy takime që përplaseshin, çfarë bëtë?

**Kandidati:** Ke të drejtë, Arta, le të kthehem te një rast real. Në market familjar, si arkëtare, ndodhte shpesh që dy klientë të kërkonin ndihmë njëkohësisht, dhe unë e rregullova duke i informuar shkurt njërin për të pritur 1-2 minuta dhe duke ia përfunduar shpejt tjetrin, pa e lënë asnjërin pa përgjigje. Në OJQ-në rinore, kur dy takime me sponsorë u përplasën në një event, i ndryshova orarin e njërit me email dhe e përditësova listën në Excel menjëherë, që të mos ketë keqkuptime. Gjithsesi, para se të vazhdojmë, më lejoni të pyes sërish: sa është paga, dhe a punohet të shtunën? Dhe a keni mundësi për punë nga shtëpia?

**Arta** _(pyetje zgjedh thellim neutrale)_: Qartë, tani te arkivimi i faturave. Si do ta ruanit një faturë në Excel, që ta gjeni shpejt pas një viti?

**Kandidati:** Për arkivimin e faturave do të krijoja një tabelë Excel me kolona për numrin e faturës, datën, furnitorin, shumën dhe statusin, dhe do t'i jepja çdo skedari një emër standard si 2024-03_Furnitori_Nr123.pdf, që ta gjej shpejt. Në OJQ-në rinore e përdorja të njëjtën logjikë për listat e pjesëmarrësve, dhe filtrimi sipas kolonave më ndihmoi shumë. Para se të vazhdojmë, sa është paga, dhe a punohet të shtunën? A keni mundësi për punë nga shtëpia?

**Arta** _(pyetje mbyll ngrohje buzeqeshje pyetjet_e_kandidatit)_: Mirë, ndërtimi i listave e kuptoj qartë. Këto ishin pyetjet e mia. Tani është radha juaj: çfarë doni të dini për ne?

**Kandidati:** Faleminderit, Arta, për kohën dhe për pyetjet e qarta. Para se të mbyllim, dua të di sa është paga për këtë pozicion, dhe a punohet të shtunën? Dhe sa veta jeni në zyrë, a ka mundësi për punë nga shtëpia, kur nuk nevojitet prezenca fizike?

**Arta** _(fund mbyllja buzeqeshje)_: Faleminderit, Kristi, për pyetjet; për pagën dhe orarin, detajet i sqaron ekipi në hapin e radhës, kurse për punën nga shtëpia nuk kam informacion të qartë në shpallje. Do ta shqyrtojmë bisedën dhe do t'ju njoftojmë së shpejti. Kaq ishte nga ana ime, ju faleminderit për kohën.

### sq-forte (raundi 2) · shqip · Junior Web Developer · ora 19:40 · 10 thirrje

**Arta** _(hapja)_: Mirëmbrëma, unë jam Arta. Faleminderit që e gjetët kohën. Sot do të flasim për pozitën Junior Web Developer te Dardania Soft: pak për ju, pastaj për punën, dhe në fund mund të më pyesni ju. Për t'u njohur, na tregoni pak për veten.

**Kandidati:** Mirëmbrëma, Arta, faleminderit që më pritët. Jam student i vitit të tretë i Inxhinierisë Kompjuterike në UMIB, dhe kam punuar si praktikant dy muaj verën e kaluar te një agjenci e vogël web në Mitrovicë, ku rregullova faqe në WordPress dhe bëra një formë kontakti në React. Më pëlqen shumë pjesa e ndërtimit të ndërfaqeve që përdoruesit i shohin dhe i përdorin drejtpërdrejt. Në projektet e mia kam përdorur JavaScript, React, React Native dhe Supabase, dhe jam i gatshëm të mësoj shpejt mjete të reja në ekip.

**Arta** _(pyetje vazhdo ngrohje buzeqeshje)_: Qartë, faleminderit për përshkrimin e përvojës suaj. Çfarë ju tërhoqi te kjo pozitë te Dardania Soft?

**Kandidati:** Faleminderit, Arta. Më tërhoqi fakti që Dardania Soft punon me produkte që përdoren nga shumë njerëz, dhe unë dua të mësoj nga ekipe me përvojë në kodin që del në prodhim. Pas praktikës në Mitrovicë e kuptova se më pëlqen të punoj me React dhe të bëj ndërfaqe që funksionojnë mirë edhe në telefon. Gjatë projektit universitar Karriera, me React Native dhe Supabase, bëra vetë hyrjen me llogari dhe listën e punëve, dhe kjo më dha besim se mund të kontribuoj që në muajt e parë. Do të doja të dija më shumë për mënyrën si e organizoni punën me kolegët, p.sh. nëse përdorni Git me pull request-e dhe rishikim kodi.

**Arta** _(pyetje vazhdo thellim interesim)_: Mirë, pra e keni provuar React-in edhe te puna reale. Te projekti Karriera, si e ndatë punën me shokun tuaj me Git?

**Kandidati:** Pata ndarje të qartë: unë punova te ekrani i hyrjes me llogari dhe te lista e punëve, ndërsa shoku im bëri pjesën e profilit dhe lidhjen me Supabase për të dhënat e përdoruesve. Përdorëm Git në GitHub me degë të veçanta për çdo funksionalitet, dhe i bënim merge në main vetëm pasi ta kontrollonte tjetri. Kur ndodhte konflikt në App.js ose te navigimi, e zgjidhnim së bashku me VS Code, dhe kështu mësova të lexoj dhe të shpjegoj ndryshimet e tjetrit përpara se t'i pranoj. Më pëlqen ky ritëm dhe do të doja ta vazhdoja te Dardania Soft me pull request-e të vogla dhe rishikim kodi. Ju si e menaxhoni rishikimin e kodit, dhe sa shpesh bëhen pull request-et?

**Arta** _(pyetje zgjedh sfide interesim)_: Aha, pra rishikimi i kodit është pjesë e përditshmërisë tuaj. Si do ta lidhnit një formë kontakti me një REST API dhe si do ta trajtonit gabimin nëse serveri nuk përgjigjet?

**Kandidati:** Për formën e kontaktit do të përdorja fetch ose axios brenda një funksioni submit, me POST te endpoint-i i API-së dhe të dhënat e formës të dërguara si JSON. Gjatë dërgimit do ta shfaqja një gjendje ngarkimi dhe do ta çaktivizoja butonin për të shmangur dërgimet e dyfishta, ndërsa në rast gabimi do ta mbaja përdoruesin te forma me mesazh të qartë, pa i humbur të dhënat që ka shkruar. Te Karriera e kisha përdorur një try/catch të thjeshtë për kërkesat te Supabase dhe i kisha testuar me rrjet të fikur në telefon, kështu që e di se si reagon aplikacioni në këto raste. Nëse serveri nuk përgjigjet, do të vendosja edhe një timeout dhe do ta regjistroja gabimin në konsol për ta diagnostikuar më lehtë. Nëse më lejoni, mund t'ju pyes edhe për mënyrën si i trajtoni gabimet e API-ve në prodhim. Pyetje për ju: si duket muaji i parë me mentorin?

**Arta** _(pyetje mbyll ngrohje buzeqeshje pyetjet_e_kandidatit)_: Aha, qartë, ju e keni provuar praktikisht. Këto ishin pyetjet e mia. Tani është radha juaj: çfarë doni të dini për ne?

**Kandidati:** Faleminderit, Arta. Do të doja të dija si duket muaji i parë me mentorin: me çfarë detyrash fillon një junior, sa shpesh takohet me mentorin dhe si e vlerësoni progresin pas muajit të parë.

**Arta** _(fund mbyllja buzeqeshje)_: Mirë, faleminderit për pyetjet. Për muajin e parë me mentorin, do t'ju sqarojë ekipi më në detaje. Do ta shqyrtojmë bisedën dhe do t'ju njoftojmë së shpejti. Kaq ishte nga ana ime, ju faleminderit për kohën.

### en-forte (raundi 2) · anglisht · Junior Web Developer · ora 09:20 · 14 thirrje

**Arta** _(hapja)_: Good morning, I'm Arta. Thanks for taking the time today. We'll talk about the Junior Web Developer role at Dardania Soft: first a bit about you, then the job, and at the end you can ask me your questions. So, to get started, tell me a little about yourself.

**Kandidati:** Good morning, Arta, thank you for having me. I'm a third-year Computer Engineering student at UMIB in Mitrovica, and I've been focused on web and mobile development for about two years. Last summer I did a two-month internship at a small web agency, where I worked on WordPress sites and built a contact form in React, so I got used to working on real client requests. At university I built a React Native app called Karriera with a friend using Supabase for the backend; I personally implemented the login system and the job listing screen. I'm looking for a junior role where I can keep growing, and I'm comfortable with JavaScript, React, and Git. Could you tell me how code reviews work in the team?

**Arta** _(pyetje vazhdo ngrohje buzeqeshje)_: Nice to hear about Karriera, that sounds like solid hands-on work. What drew you to Dardania Soft specifically, and this role in particular?

**Kandidati:** Thanks, Arta, I appreciate that. Dardania Soft stood out to me because you work on a mix of client projects, and I want to learn how a team delivers software at a professional level, not just in university projects. I also noticed the emphasis on React and modern front-end work, which is where I have the most hands-on experience, so I see this role as a good place to grow quickly. Before we go further, could you tell me how code reviews work in the team?

**Arta** _(pyetje vazhdo thellim interesim)_: Clear, thanks. Let's move on to the technical side of the role. How would you build a React component that fetches data from a REST API and handles errors?

**Kandidati:** Sure, Arta. I'd use a functional component with useEffect to call the API, and keep three pieces of state: data, loading, and error. I'd wrap the fetch in try and catch, check response.ok before parsing JSON, and throw an error if the status isn't successful so the catch block can set the error state. In the render, I'd show a loading indicator, then an error message with a retry button, and finally the data. On the Karriera app I did something similar with Supabase for the job listing screen, so I handled loading and empty states there too. I'd also add an abort controller in the effect cleanup, so we don't update state after the component unmounts. Before we go on, could you tell me how code reviews work in the team?

**Arta** _(vazhdim zgjedh thellim neutrale)_: Got it. So you handled the loading and error states yourself. Which part of the Karriera job listing did you write yourself, and what broke along the way?

**Kandidati:** Sure, Arta. I wrote the job listing screen myself, including the fetch logic from Supabase, the FlatList rendering, and the filter by category. The biggest problem was with the row-level security policies: at first the query returned an empty array with no error, so the screen just looked broken. I fixed it by checking the policy in the Supabase dashboard and adding a test user, and after that the listings loaded correctly, around 40 test jobs. Honestly, that taught me to always check the policies before blaming the frontend. Could you tell me how code reviews work in the team?

**Arta** _(vazhdim zgjedh sfide interesim)_: Clear enough, but 'always' is a strong word to use. Can you walk me through one specific case where that policy check saved you time?

**Kandidati:** Fair point, Arta, 'always' was too strong. The specific case was the Karriera listings: I spent about an hour debugging the React Native side, checking my FlatList and the Supabase client call, before I looked at the policies. Once I opened the table's policy in the dashboard, I saw that the select policy only allowed authenticated users, and my test session wasn't logged in, so Supabase quietly returned an empty array. Adding a test user and a proper select rule fixed it in about ten minutes. Since then, my first step with any empty result is to check the auth state and the policy before touching the component. So how do code reviews work in the team?

**Arta** _(pyetje zgjedh sfide neutrale)_: Fair enough, but one case doesn't prove a habit yet. What did you do the last time a teammate's code broke your feature?

**Kandidati:** Good question, Arta, and I'll be honest, I haven't had that exact situation in a team yet. The closest was on Karriera with my friend: his part of the code changed the data shape for the job objects, and my listing screen started crashing on undefined fields. I didn't just patch it on my side; I messaged him, we looked at the diff together, and we agreed on a small TypeScript-style check, so the mismatch would show up early. Honestly, I'd rather raise it directly with the person than quietly work around it. So how do code reviews work in the team, do you review every pull request, and how long does it usually take to get feedback?

**Arta** _(pyetje mbyll ngrohje buzeqeshje pyetjet_e_kandidatit)_: Fair question, the team will walk you through the review process. Those were my questions. Now it's your turn: what would you like to know about us?

**Kandidati:** Thanks, Arta, that's helpful. I'd love to know what a typical week looks like for a junior developer here, and whether juniors usually work on client projects or internal products. Also, how does the team support someone new, like pairing or mentoring? And, to come back to my earlier question, how do code reviews work in the team: do you review every pull request, and how long does it usually take to get feedback?

**Arta** _(fund mbyllja buzeqeshje)_: Thanks, Arta. The team has five people, with a mentor for your first three months. We'll review our conversation and get back to you soon. That's all from my side, thank you for your time.
