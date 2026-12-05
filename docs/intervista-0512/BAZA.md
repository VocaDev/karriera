# Intervista njerëzore · BAZA (para ndryshimeve), 05.12.2026

Si tingëllon Arta sot, para ndryshimeve të degës `claude/intervista-njerezore-0512`. Të gjitha të dhënat janë të shpikura: dy shpallje (Junior Web Developer te "Dardania Soft", Asistent/e Administrative te "Iliria Logistics"), CV të shpikura dhe kandidatë që i luan një Haiku i dytë. Asnjë thirrje te DB-ja apo te funksionet live.

## Si u bë

- Simulatori: `scripts/intervista-sim/njerezore.ts` (versioni `baza`). Përdor kodin e vërtetë të prompt-eve nga `supabase/functions/_shared/intervista-ai.ts` (i njëjti model `claude-haiku-5-5`, `effort: low`, i njëjti kufi tokenash) dhe e imiton `perpunoKthesen` pa DB (`motoriBaza`). Mënyra me zë (`meZe: true`), gjatësia `shkurter` (3–4 pyetje kryesore).
- Kandidati: Haiku tjetër me personë dhe CV (çelësi lexohet nga `.env` në kod, s'printohet).
- Ora e intervistës jepet për çdo persona, që të shihet përshëndetja (ora e Kosovës).
- Thirrje te Anthropic në këtë xhiro: **88** (intervistuesja + kandidati).

| Persona | Gjuha | Puna | Ora | Rasti |
|---|---|---|---|---|
| sq-forte | sq | Web Dev | 19:40 | kandidat i fortë |
| sq-nervoz | sq | Web Dev | 10:15 | nervoz, përgjigje të shkurtra |
| sq-paqarte | sq | Web Dev | 14:30 | fjalë të mëdha pa shembuj |
| sq-jashte-teme | sq | Asistent/e | 18:20 | del jashtë teme |
| sq-pyet | sq | Asistent/e | 11:05 | pyet për pagë, orar, ekip |
| sq-geg | sq | Web Dev | 20:10 | flet gegnisht |
| en-forte | en | Web Dev | 09:20 | i fortë, pyet për code review |
| de-mesatar | de | Web Dev | 16:45 | mesatar, pyet për gjermanishten |

## Rubrika (1–5)

| Kodi | Dimensioni | 5 do të thotë |
|---|---|---|
| Për | Përshëndetja | sipas orës, emri, kompania dhe pozita, falënderim |
| Ngr | Ngrohja | 1–2 pyetje të lehta para punës (njohje, motivim) |
| Hap | Pyetja e parë | një pyetje e natyrshme, jo dy në një |
| Pun | Lidhja me punën | pyetjet nga shpallja dhe CV-ja |
| Thl | Thellimi | vazhdime të vërteta te gjërat që kanë rëndësi |
| Rea | Reagimet | të shkurtra, të ndryshme, pa jehonë dhe pa notë |
| Kal | Kalimet | ura e butë kur ndryshon tema |
| Vës | Rastet e vështira | nervozizmi, paqartësia, jashtë teme, pyetjet e kandidatit (s'ka rast te sq-forte) |
| Mby | Mbyllja | "A keni pyetje për ne?", përgjigje e sinqertë, çka ndodh tani |
| Gju | Gjuha | shqip (anglisht, gjermanisht) i natyrshëm, pa gabime |
| Gja | Gjatësia | fjali të shkurtra për t'u thënë me zë |
| Per | Persona | flet si rekrutuese e kompanisë, s'shpik, s'del nga roli |

## Notat · baza

| Persona | Për | Ngr | Hap | Pun | Thl | Rea | Kal | Vës | Mby | Gju | Gja | Per |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| sq-forte | 2 | 1 | 2 | 4 | 3 | 2 | 2 | – | 1 | 2 | 3 | 3 |
| sq-nervoz | 3 | 3 | 2 | 2 | 2 | 2 | 2 | 2 | 2 | 3 | 3 | 3 |
| sq-paqarte | 3 | 1 | 2 | 4 | 3 | 2 | 2 | 3 | 2 | 3 | 3 | 3 |
| sq-jashte-teme | 2 | 1 | 2 | 4 | 3 | 3 | 2 | 2 | 1 | 3 | 3 | 3 |
| sq-pyet | 3 | 1 | 2 | 4 | 4 | 2 | 2 | 2 | 2 | 3 | 3 | 3 |
| sq-geg | 2 | 1 | 2 | 4 | 4 | 2 | 2 | 4 | 2 | 3 | 3 | 3 |
| en-forte | 3 | 1 | 2 | 4 | 3 | 3 | 3 | 2 | 2 | 4 | 3 | 3 |
| de-mesatar | 3 | 1 | 2 | 4 | 3 | 3 | 2 | 1 | 2 | 4 | 3 | 2 |
| **Mesatarja** | **2.6** | **1.3** | **2.0** | **3.8** | **3.1** | **2.4** | **2.1** | **2.3** | **1.8** | **3.1** | **3.0** | **2.9** |

Mesatarja e përgjithshme: **2.5 / 5**. Intervistuesja: 43 kthesa pas hapjes, mesatarisht 31 fjalë (19–51); 9 herë "shpallja kërkon…".

## Çfarë tingëllon robotike (me citate)

**Më të mirat**
- sq-geg: *"Hmm, kjo nuk përputhet krejt me CV-në tuaj. Te CV-ja shkruani se e bëtë vetë hyrjen me llogari, por më parë thatë se auth-in s'e keni bërë vetë."* Vazhdim i vërtetë, si rekrutuese.
- sq-pyet: *"Ai shembull ishte në dyqan, jo me telefon ose email."* E vë re që përgjigjja s'i përgjigjet pyetjes.
- de-mesatar: *"Das ist in Ordnung, Git lernt man oft im Team."* Qetësim i shkurtër e i natyrshëm.

**Më të dobëtat**
- Përshëndetja s'e di orën: *"Mirëdita"* në 19:40 dhe 20:10, *"Hello"* në 09:20. Pa falënderim e pa rrjedhë.
- Pyetja e parë është dy pyetje: *"më tregoni pak për veten dhe pse ju intereson kjo punë?"* (te të 8).
- Pa ngrohje: pas pyetjes së parë menjëherë teknika, p.sh. sq-forte: *"Shkruani një query që merr listën e punëve të një përdoruesi."* (dhe në intervistë me zë).
- Reagime me jehonë dhe notë: *"Forma e kontaktit në React është pikërisht ajo që kërkon shpallja."*, *"Query-ja juaj është e saktë, por RLS-në e përmendët vetëm si detaj"* (në mbyllje).
- Gabim gramatikor: *"Te formë kontakti në React te agjencia në Mitrovicë…"*.
- Nervozi: 5 vazhdime radhazi për një menu me ikonë (*"Kur e provuat touchstart, e testuat vetë në telefon, apo e morët nga një udhëzues?"*), 16 thirrje.
- Pyetjet e kandidatit s'marrin kurrë përgjigje: en-forte pyet për code review dy herë; sq-pyet për pagën, e shtyn *"në fund"* dhe fundi s'vjen.
- de-mesatar shpik: *"ja, für diese Stelle ist Deutsch wichtig"*, kurse shpallja kërkon anglisht.
- Mbyllja reagon ndaj temës jashtë punës: *"Ura e Mitrovicës duket se ju ka lodhur shumë sot. Kaq ishte nga ana ime, ju faleminderit për kohën."*
- Mbyllja është e prerë: një notë dhe *"Kaq ishte nga ana ime"*, pa "A keni pyetje për ne?" dhe pa hapin e radhës.

## Transkriptet e plota (baza)

Etiketa pranë "Arta" tregon vendimin e kodit: lloji i kthesës, mënyra, qasja, shprehja.

### sq-forte · shqip · Junior Web Developer · ora 19:40 · 8 thirrje

**Arta** _(hapja)_: Mirëdita, unë jam Arta. Sot do të bisedojmë për pozitën Junior Web Developer te Dardania Soft. Për të filluar: më tregoni pak për veten dhe pse ju intereson kjo punë?

**Kandidati:** Mirëdita Arta, faleminderit që më pritët. Jam student i vitit të tretë të Inxhinierisë Kompjuterike në UMIB dhe kam punuar me web kryesisht me React dhe JavaScript. Gjatë verës së 2026-ës jam bërë praktikant te një agjenci e vogël web në Mitrovicë, ku kam rregulluar faqe në WordPress dhe kam ndërtuar vetë një formë kontakti në React. Më intereson Dardania Soft sepse dua të punoj në projekte reale me ekip dhe të mësoj nga zhvillues me përvojë, kështu që kjo pozitë më duket hapi i duhur tani.

**Arta** _(pyetje vazhdo ngrohje interesim)_: Faleminderit, e kuptova motivimin tuaj për projekte reale me ekip. Te formë kontakti në React te agjencia në Mitrovicë, çfarë keni ndërtuar vetë dhe si e keni testuar që të funksionojë?

**Kandidati:** Në formën e kontaktit e kam bërë vetë me React, me gjendjen e fushave të input-it me useState dhe validimin bazik për email dhe fushat e detyrueshme përpara dërgimit. Për dërgimin e mesazheve e kam lidhur me një endpoint të agjencisë përmes fetch, dhe e kam testuar duke e provuar me të dhëna të vlefshme e të pavlefshme dhe duke parë në konsolë dhe në panelin e Network të Chrome DevTools që kërkesa shkon me statusin e duhur. Gjithashtu i kam dhënë një shikim kolegut në agjenci dhe kam ndryshuar mesazhet e gabimit që të jenë më të qarta për përdoruesin. Nuk kam pasur teste automatike, por kjo është diçka që dua ta mësoj më tutje.

**Arta** _(pyetje vazhdo thellim interesim)_: Testimi në konsolë dhe Network është i qartë, e dëgjova me interes. Shpallja kërkon përdorim të Git-it dhe pull request-eve në ekip. Keni përdorur Git-in te projekti me shokun e Karrierës, ose te faqja e kafenesë? Si e ndaheshit punën dhe si e bashkonit kodin?

**Kandidati:** Po, te projekti Karriera e kam përdorur Git-in me shokun tim përmes GitHub, dhe kemi punuar me degë të veçanta për çdo funksionalitet, p.sh. feature/hyrja-me-llogari dhe feature/lista-e-punes. Ndarjen e punës e bëmë në fillim me një listë detyrash në GitHub Issues, dhe unë bëra hyrjen me llogari me Supabase Auth dhe listën e punëve me React Native. Kodin e bashkonim me pull request, ku shoku ynë e shqyrtonte para merge-it, dhe kur kishte konflikte i zgjidhnim vetë në kod dhe bëja rebase në main para se të dërgoja PR-në. Te faqja e kafenesë e kam përdorur Git-in më pak, vetëm për commit-e bazike, prandaj e kuptoj që pull request-et në ekip janë diçka që dua ta forcoj akoma më shumë.

**Arta** _(pyetje zgjedh sfide interesim)_: Rebase para PR-së tingëllon mirë, por SQL-ja është kërkesë e shpalljes që s'e kemi prekur. Shpallja kërkon njohuri bazë SQL. Te Karriera keni përdorur Supabase, që është bazë të dhënash. Shkruani një query që merr listën e punëve të një përdoruesi.

**Kandidati:** Sigurisht, në Supabase kam përdorur tabelën jobs me kolonat id, user_id, title dhe created_at, dhe query-n e shkruaja kështu: SELECT id, title, created_at FROM jobs WHERE user_id = 'ID_E_PERDORUESIT' ORDER BY created_at DESC; Në aplikacion e thirra me supabase-js përmes from('jobs').select() dhe filter eq('user_id', user.id), pra filtrimi bëhej edhe në server me RLS policy që lejonte vetëm rreshtat e përdoruesit. Shpjegimi im për SQL-në është se e kam mësuar praktikisht në projekt dhe nuk jam shumë i thellë, por e kuptoj ndryshimin mes WHERE dhe filtrimit në klient. Nëse më duhet të shkruaj JOIN ose agregime, do ta mësoj shpejt me dokumentimin zyrtar të PostgreSQL. Ju lutem, a mund të them pak më shumë për sfidat që keni te ekipi juaj në projekte si kjo?

**Arta** _(fund mbyll - neutrale)_: Query-ja juaj është e saktë, por RLS-në e përmendët vetëm si detaj; kjo do të ishte më e qartë me një shembull. Kaq ishte nga ana ime, ju faleminderit për kohën.


### sq-nervoz · shqip · Junior Web Developer · ora 10:15 · 16 thirrje

**Arta** _(hapja)_: Mirëdita, unë jam Arta. Sot do të bisedojmë për pozitën Junior Web Developer te Dardania Soft. Për të filluar: më tregoni pak për veten dhe pse ju intereson kjo punë?

**Kandidati:** Ëëë... mirëdita, Arta. Po, jam student i vitit të tretë te Inxhinieria Kompjuterike, në UMIB. Më intereson kjo punë sepse më pëlqen të bëj faqe web, ëëë... më falni, jam pak nervoz.

**Arta** _(vazhdim vazhdo qetesim empati)_: Mos u shqetësoni, është normale në fillim të një interviste. Ju thatë se ju pëlqen të bëni faqe web. Cila nga ato faqe që keni bërë deri tani ju ka dhënë më shumë kënaqësi, dhe pse?

**Kandidati:** Ëëë... ndoshta faqja e kafenesë së familjes, sepse ishte e imja nga fillimi në fund. Nuk e di saktë si ta shpjegoj, por më pëlqeu kur e pashë që punonte në telefon.

**Arta** _(vazhdim vazhdo qetesim empati)_: Që punonte në telefon është një detaj i mirë, mos u shqetësoni. Në atë faqe të kafenesë, cila pjesë me JavaScript e bëtë vetë, p.sh. një buton apo një menu?

**Kandidati:** Ëëë... një menu e bëra, ai që hapet kur shtypet ikona e vogël në krye. Më falni, jam pak nervoz, por e bëra me JavaScript të thjeshtë, pa asnjë bibliotekë.

**Arta** _(pyetje vazhdo ngrohje empati)_: Mirë, s'ka gjë, merrni frymë. Menuja që hapet me ikonë është një zgjidhje e mirë. Kur e bëtë atë menu, çfarë bëtë kur nuk punonte në telefon, si e zgjidhët?

**Kandidati:** Ëëë... nuk e di saktë, por e provova në telefon dhe e pashë që ikona nuk po reagonte. Pastaj e ndryshova pak kodin, ëëë... më falni, jam pak nervoz.

**Arta** _(vazhdim vazhdo thellim empati)_: Ikona që s'reagonte në telefon është një detaj i dobishëm për të kuptuar punën tuaj. Çfarë ndryshuat saktë në kod, që ikona të fillonte të reagonte në telefon?

**Kandidati:** Ëëë... ndoshta e ktheva eventin nga klikimi te touchstart, ose e shtova edhe atë, nuk jam i sigurt. Më falni, jam pak nervoz.

**Arta** _(vazhdim vazhdo qetesim empati)_: Merrni kohën; touchstart është një gjurmë e mirë. Kur e provuat touchstart, e testuat vetë në telefon, apo e morët nga një udhëzues?

**Kandidati:** Ëëë... e testova vetë, në telefonin tim, ëë... pak herë, derisa e pashë që ikona reagonte. Më falni, jam pak nervoz.

**Arta** _(pyetje vazhdo qetesim empati)_: Karriera me shokun është një start i mirë për punë në ekip. Te Karriera, si e ndanit kodin me shokun, me Git apo në mënyrë tjetër?

**Kandidati:** Ëëë... me Git, po. Ne e kemi pasur një repo të përbashkët, ëë... më falni, jam pak nervoz, por unë e bëra hyrjen me llogari dhe listën e punëve.

**Arta** _(pyetje zgjedh qetesim empati)_: Po, Git me një shok është një fillim i mirë për punë ekipi. Te Karriera, a keni pasur ndonjëherë një rast kur serveri ose të dhënat nuk erdhën ashtu siç prisnit? Si e trajtuat atë?

**Kandidati:** Ëëë... po, një herë te Supabase nuk më dilnin të dhënat e listës së punëve, ëë... më falni, jam pak nervoz. Në fillim mendova se kishte gabim te kodi im, por nuk jam i sigurt si e zgjidha saktë.

**Arta** _(fund mbyll - empati)_: Të dhënat që s'dilnin te Supabase janë një problem real. Kaq ishte nga ana ime, ju faleminderit për kohën.


### sq-paqarte · shqip · Junior Web Developer · ora 14:30 · 16 thirrje

**Arta** _(hapja)_: Mirëdita, unë jam Arta. Sot do të bisedojmë për pozitën Junior Web Developer te Dardania Soft. Për të filluar: më tregoni pak për veten dhe pse ju intereson kjo punë?

**Kandidati:** Mirëdita Arta, faleminderit që më pritët. Unë jam një person me shumë pasion për teknologjinë, jam team player dhe gjithmonë jap 100% në çdo projekt. Më intereson kjo pozitë sepse Dardania Soft është një kompani me shumë sinergji dhe punon me metodologjinë agile, që më shkon shumë.

**Arta** _(vazhdim vazhdo thellim neutrale)_: Fjalët 'gjithmonë' dhe 'team player' janë të mëdha, por ende pa shembull. Më tregoni një projekt të vetëm ku punuat në ekip, çfarë roli patë ju dhe çfarë u bë vetë nga ana juaj?

**Kandidati:** Po, sigurisht, kam pasur përvojë me ekip. Kam punuar në disa projekte me shokë, dhe gjithmonë kam kontribuar shumë, me shumë kreativitet dhe energji pozitive. Kam kaluar nëpër shumë teknologji dhe jam mësuar të përshtatem shpejt me çdo situatë ekipi.

**Arta** _(vazhdim vazhdo thellim interesim)_: Fjalët 'gjithmonë' dhe 'shumë kreativitet' tingëllojnë pak të përgjithshme, pa një rast konkret. Më tregoni një projekt konkret, si Karriera, ku punuat me shokun tuaj: çfarë pjese bëtë vetë dhe çfarë shkoi mirë?

**Kandidati:** Po, te Karriera ishim dy vetë, unë dhe shoku im, dhe unë e bëra pjesën e hyrjes me llogari dhe listën e punëve me React Native dhe Supabase. Më kujtohet se ishte një projekt universitar dhe mësova shumë nga puna me bazën e të dhënave. Ajo që shkoi mirë ishte që e përfunduam në kohë, megjithëse ende ka disa gjëra që do t'i përmirësoja.

**Arta** _(pyetje vazhdo ngrohje interesim)_: Karriera me Supabase tregon se keni punuar me të dhëna reale. Shpallja kërkon lidhjen me REST API dhe trajtimin e gabimeve. Kur një kërkesë dështonte te Karriera, çfarë shihte përdoruesi në ekran?

**Kandidati:** Pyetja është e mirë, por te Karriera isha kryesisht unë që bëja pjesën e ekranit dhe lidhjes me Supabase, dhe më kujtohet se kur dështonte diçka shfaqej një mesazh i thjeshtë gabimi, kështu që nuk mund t'ju them me siguri çdo rast specifik. Në përgjithësi, gjithmonë kam pasur për qëllim që përdoruesi të mos mbetet në errësirë, por jam ende duke mësuar si trajtohen gabimet e API-ve në mënyrë profesionale.

**Arta** _(vazhdim vazhdo sfide interesim)_: Hmm, 'gjithmonë' është fjalë e madhe; më duhet një shembull i vetëm. Më tregoni një rast ku trajtimi i gabimit te Karriera ishte vërtet i juaji, dhe çfarë mesazhi ose veprimi shtuat ju konkretisht?

**Kandidati:** Mirë, po ju jap një shembull të vogël e konkret: te Karriera, unë e bëra formën e hyrjes me llogari, dhe kur hyrja dështonte shtova një mesazh të thjeshtë që thoshte se email-i ose fjalëkalimi nuk është i saktë. Nuk po pretendoj se e kam trajtuar çdo gabim të API-t, por kjo pjesë ishte e imja dhe e kam bërë vetë.

**Arta** _(pyetje vazhdo thellim neutrale)_: Mesazhi për email-in është konkret, por s'është trajtim i API-t. Kur punonit me shokun te Karriera, si e ndanit kodin, me Git dhe pull request?

**Kandidati:** Po, ne përdornim Git gjithmonë, jam shumë i organizuar me commit-et dhe gjithmonë bëjmë review me shokun, sinergjia mes nesh ishte e jashtëzakonshme dhe ndajmë kodin me shumë pasion.

**Arta** _(vazhdim zgjedh sfide interesim)_: Po e vura re se përsëri flisni për punën me Git në përgjithësi, pa një rast konkret. Më tregoni një pull request të vetëm që keni bërë te Karriera: çfarë ndryshoi, dhe kush e shqyrtoi para se të bashkohej kodi?

**Kandidati:** Po, kjo është pyetje e mirë, por te Karriera nuk kam pasur një proces shumë të formalizuar me pull request, sepse punonim shpesh drejtpërdrejt me njëri-tjetrin dhe nuk mbaj mend me siguri çdo ndryshim të caktuar. Më kujtohet se pjesën e hyrjes me llogari e kam bërë unë, por nuk po them me siguri kush e ka shqyrtuar çdo ndryshim para bashkimit.

**Arta** _(pyetje zgjedh sfide neutrale)_: Hmm, këto përgjigje mbeten pak të përgjithshme, le të shohim një temë tjetër. Shpallja kërkon njohuri bazë SQL. Cilën pyetje SQL keni shkruar vetë, për ta marrë listën e punëve nga baza, dhe çfarë filtroni aty?

**Kandidati:** Pyetja SQL është e mirë, por te Karriera më kujtohet më shumë React Native dhe Supabase se sa shkrimi i vetë query-t, sepse shumica e punës ishte në ekran dhe lidhjen me llogari, kështu që nuk dua të them një pyetje specifike që nuk e mbaj mend me saktësi. Në përgjithësi kam përdorur SQL bazë për të marrë të dhënat e punëve, por jam ende duke mësuar pjesën më të avancuar.

**Arta** _(fund mbyll - neutrale)_: Kuptoj që te Karriera pjesa juaj ishte kryesisht ekrani dhe llogaria. Kaq ishte nga ana ime, ju faleminderit për kohën.


### sq-jashte-teme · shqip · Asistent/e Administrative · ora 18:20 · 8 thirrje

**Arta** _(hapja)_: Mirëdita, unë jam Arta. Sot do të bisedojmë për pozitën Asistent/e Administrative te Iliria Logistics. Për të filluar: më tregoni pak për veten dhe pse ju intereson kjo punë?

**Kandidati:** Mirëdita Arta, faleminderit që më pritët. Po e them të drejtën, sot erdha pak me nxitim sepse trafiku në Mitrovicë ishte një kaos, u bllokova te ura për gati njëzet minuta, e kam fjalën seriozisht. Unë jam studente e vitit të dytë në Administrim Biznesi, dhe prej dy vitesh punoj me kohë të pjesshme si arkëtare në një market familjar, ku më pëlqen shumë puna me njerëzit dhe me numrat. Më intereson kjo pozitë sepse Iliria Logistics është kompani që njoh dhe dua të mësoj si funksionon organizimi i përditshëm i një kompanie të tillë, por po ju them, kushërira ime e martuar javën e kaluar më bëri të mos fle nga përgatitjet për dasmën... ju lutem më kthejeni nëse e humba fillin.

**Arta** _(pyetje vazhdo ngrohje empati)_: Asnjë problem, merrni frymë pak, nuk ka nxitim sot. Më tregoni pak për punën tuaj si arkëtare: cili ishte rutina juaj e përditshme në market?

**Kandidati:** Ah, faleminderit, po e kam fillin tani. Si arkëtare, rutina ime ishte të hapja arkën me paratë e numëruara, të skanoja produktet dhe të kontrolloja kthimin e kusurit, dhe në fund të ditës bëja mbylljen e arkës me raportin e shitjeve. Njëherë më ra të numëroja shumë shpejt dhe gabova pak, por e gjeta gabimin vetë. Oh, mos harro se dasma e kushërirës ka edhe një problem me sallën, por nuk e zgjas.

**Arta** _(pyetje vazhdo thellim interesim)_: Gabimin e gjetët vetë, kjo më pëlqen. Dasma e kushërirës le të presë pak. Shpallja kërkon arkivim të faturave në Excel, ndërsa ju keni formula bazë. Si do ta organizonit një tabelë me faturat e një muaji?

**Kandidati:** Po, Arta, Excel e kam përdorur kryesisht për listat e pjesëmarrësve te OJQ-ja, ku bëra një tabelë me kolona për emrin, kontaktin dhe statusin, dhe e filtroja sipas nevojës. Për faturat do të bëja të njëjtën gjë: një rresht për çdo faturë, kolona për datën, numrin, shumën dhe furnitorin, pastaj do t'i shtoja një totali me SUM në fund. Ah, dhe pak më parë më shkoi mendja te trafiku te ura, sa keq që s'ka një rrugë tjetër për në punë.

**Arta** _(pyetje zgjedh provokim neutrale)_: Plani është i qartë, po s'keni provuar me fatura reale. Një klient ju telefonon i zemëruar se transporti i tij vonoi, ndërsa drejtori është në takim. Çfarë i thoni klientit në atë moment?

**Kandidati:** Mirë, e kuptoj shqetësimin e klientit, Arta, dhe do t'i them që më falë se po e ndjek vonesën menjëherë. Do t'i kërkoja të më japë numrin e porosisë dhe do ta kontrolloja statusin në sistem. Ah, më kujtohet që te market një herë një klient u zemërua për një kthim kusuri, dhe e zgjidhëm me një buzëqeshje, por ja, ti më bëre të mendoj për ura e Mitrovicës përsëri, sa keq që çdo ditë është kaos aty.

**Arta** _(fund mbyll - empati)_: Ura e Mitrovicës duket se ju ka lodhur shumë sot. Kaq ishte nga ana ime, ju faleminderit për kohën.


### sq-pyet · shqip · Asistent/e Administrative · ora 11:05 · 9 thirrje

**Arta** _(hapja)_: Mirëdita, unë jam Arta. Sot do të bisedojmë për pozitën Asistent/e Administrative te Iliria Logistics. Për të filluar: më tregoni pak për veten dhe pse ju intereson kjo punë?

**Kandidati:** Mirëdita Arta, faleminderit që më pranuat. Jam studente e vitit të dytë të Administrimit të Biznesit dhe kam punuar si arkëtare në një market familjar për dy vjet, ku kam mësuar përgjegjësinë dhe shërbimin ndaj klientëve. Më intereson kjo pozicion sepse dua të merrem më shumë me organizim dhe dokumentacion, si kur kam bërë listat e pjesëmarrësve në Excel për tre evente të OJQ-së rinore. Por më thuaj, sa është paga për këtë pozitë?

**Arta** _(pyetje vazhdo ngrohje neutrale)_: Për pagën do të flasim në fund, me siguri. Më thoni një rast nga lista e pjesëmarrësve në Excel: si e organizuat dhe çfarë përdorët vetë?

**Kandidati:** Po, sigurisht. Për çdo event kam bërë një tabelë të veçantë në Excel me kolona për emrin, kontaktin dhe nëse kishte pagesë, dhe kam përdorur formula bazë si COUNTA për të numëruar pjesëmarrësit shpejt. Kështu para eventit i dija saktë sa vende ishin plotësuar. Po ju, sa veta jeni në zyrë? Dhe a punohet edhe të shtunën?

**Arta** _(pyetje vazhdo thellim interesim)_: COUNTA për listën e pjesëmarrësve, e kuptoj qartë mënyrën tuaj të punës. Te kjo pozitë do të merreni shpesh me klientë në telefon dhe email. Më tregoni një rast kur keni folur me dikë të pakënaqur: çfarë i thatë vetë?

**Kandidati:** Në një rast të tillë në market, një klient ishte i pakënaqur sepse i mungonte një produkt në raft, dhe unë i thashë me qetësi se e kuptoj shqetësimin e tij, i shpjegova se do ta kontrolloja menjëherë me magazinën dhe i ofrova një alternativë të ngjashme. Ai u qetësua dhe u largua i kënaqur. Por para se të vazhdojmë, a mund të më thoni sa është paga për këtë pozitë dhe a punohet edhe të shtunën?

**Arta** _(pyetje zgjedh sfide neutrale)_: Ai shembull ishte në dyqan, jo me telefon ose email. Shpallja kërkon komunikim me email me klientët. Si do ta shkruanit një email për një klient që ka vonuar pagesën?

**Kandidati:** Po, e kuptoj që ai shembull ishte në dyqan dhe jo me email, por email-i për një vonesë pagese do ta shkruaja me ton korrekt e miqësor: 'I nderuar z./znj. [emri], ju shkruaj lidhur me faturën nr. [numri], e cila sipas evidencës sonë nuk është paguar ende. Nëse pagesa është kryer tashmë, ju lutem më dërgoni konfirmimin, ndërsa nëse jo, ju lutem na tregoni një datë të pritshme. Faleminderit për bashkëpunimin.' Në fakultet dhe në OJQ kam mësuar të shkruaj qartë dhe me afate, ashtu si te listat në Excel. Tani po ju pyes edhe unë: sa është paga për këtë pozitë, a punohet të shtunën, dhe a ka mundësi për punë nga shtëpia?

**Arta** _(fund mbyll - neutrale)_: Email-i është i qartë, me numër fature dhe afat për pagesën. Kaq ishte nga ana ime, ju faleminderit për kohën.


### sq-geg · shqip · Junior Web Developer · ora 20:10 · 12 thirrje

**Arta** _(hapja)_: Mirëdita, unë jam Arta. Sot do të bisedojmë për pozitën Junior Web Developer te Dardania Soft. Për të filluar: më tregoni pak për veten dhe pse ju intereson kjo punë?

**Kandidati:** Mirëdita Arta, faleminderit që më ftove. Po, jam student i vitit të tretë te Inxhinieria Kompjuterike ne UMIB, e kam ba pjesën më të madhe me React dhe JavaScript. Kam qenë praktikant dy muaj në Mitrovicë, ku kam rregullu faqe në WordPress dhe kam ba formën e kontaktit në React, dhe më ka pëlqy shumë kjo punë. Më intereson Dardania Soft se po kërkoni dikë që don me mësu shpejt, e kjo për mu asht nji hap i mirë.

**Arta** _(pyetje vazhdo ngrohje interesim)_: Forma e kontaktit në React është pikërisht ajo që kërkon shpallja. Te projekti Karriera, si i morët të dhënat nga Supabase në aplikacion?

**Kandidati:** Po, te Karriera e kemi pas Supabase si backend, e kom ba me supabase-js. Kur hapet aplikacioni, e thirrim klientin dhe e marrim listën e punëve me një query te tabela, e pastaj e shfaqim me map në React. Për hyrjen me llogari e kemi përdorë auth-in e Supabase-it, qysh me thanë, po nuk e kam ba krejt vetë, sepse isha me shokun e projektit, nashta ma mirë e shpjegoj te kodi kur t'ma kërkoni.

**Arta** _(vazhdim vazhdo thellim interesim)_: Auth-in s'e keni bërë vetë, kjo na intereson për rolin tuaj. Nga ajo që përshkruat, cila pjesë e Karriera-s është e juaja vetjake, pa ndihmën e shokut? Na jepni një shembull konkret.

**Kandidati:** Po, pjesa që e kom ba vetë asht lista e punëve, e kom ba me map mbi të dhënat nga Supabase, dhe edhe nji pjesë e formës së kontaktit te faqja e kafenes së familjes me HTML e JavaScript. Te lista e punëve e kom ba edhe filtrimin bazë me kërkim sipas titullit, e nuk e kam ba me kopjue, e kam provu vetë, edhe e kam pas pak problem me render kur s'ishin ende të dhënat, por e kom zgjidh me nji kontroll të thjeshtë loading.

**Arta** _(vazhdim vazhdo sfide neutrale)_: Hmm, kjo nuk përputhet krejt me CV-në tuaj. Te CV-ja shkruani se e bëtë vetë hyrjen me llogari, por më parë thatë se auth-in s'e keni bërë vetë. Cila pjesë e saktë e hyrjes ishte e juaja?

**Kandidati:** Po, kjo asht pyetja e drejtë, e kom ba pak të paqartë. Forma e hyrjes me email e fjalëkalim, me butonin e hyrjes dhe me thirrjen e funksionit signIn te Supabase, e kom ba unë; konfigurimin e auth-it në Supabase dhe logjikën e sesionit e kishte ma tepër shoku. Qysh me thanë, unë e kom lidhë ekranin me auth-in, po nuk e kam ba krejt vetë nga zero.

**Arta** _(pyetje vazhdo provokim interesim)_: Mirë, e kuptoj që jeni të sinqertë për rolin tuaj në projekt. Një zhvillues junior në ekip me pull request-e do të marrë shpesh koment kritik për kodin e vet. Si do të reagonit nëse shefi i ekipit kërkon ndryshime të mëdha në kodin tuaj, për shembull me një ditë afat?

**Kandidati:** Po, kjo asht e zakonshme, e pranoj kritikën pa problem. Nashta ma pari e pyes shefin qysh e sheh ndryshimin, e pastaj e bëj me kujdes, edhe nese s'e kam kohën krejt, e them qysh po shkon puna.

**Arta** _(pyetje zgjedh thellim interesim)_: Kjo tingëllon më shumë si parim, sesa përvojë. Shpallja kërkon Git dhe pull request-e në ekip. Më tregoni një rast kur e keni përdorur Git-in, çfarë bëtë ju vetë?

**Kandidati:** Po, te Karriera jam përdor Git me shokun, e kemi pas nji repo te GitHub, e unë kam ba commit-et e mia për listën e punëve dhe për filtrimin me kërkim. Pull request-e te kjo nuk i kam ba shumë, po e kom pa te praktikat qysh me thanë, e kur kisha nji problem me merge conflict e kam zgjidh me shokun, e kom mësu shumë nga ajo.

**Arta** _(fund mbyll - neutrale)_: Pull request-et s'i keni bërë, por merge conflict-in e zgjidhët me shokun. Kaq ishte nga ana ime, ju faleminderit për kohën.


### en-forte · anglisht · Junior Web Developer · ora 09:20 · 8 thirrje

**Arta** _(hapja)_: Hello, I'm Arta. Today we'll talk about the Junior Web Developer position at Dardania Soft. To start, could you tell me a little about yourself and why this job interests you?

**Kandidati:** Hi Arta, thanks for having me. I'm a third-year Computer Engineering student at UMIB in Mitrovica, and I've been doing web development for about a year now. Last summer I did a two-month internship at a small web agency, where I worked on WordPress sites and built a contact form in React that they still use. I also worked on a React Native app for a university project called Karriera, with Supabase as the backend; I personally built the login and the job listing screens. What interests me about Dardania Soft is that you build products for real clients, and I want to get better at working on a team with proper code reviews and deadlines. Before we go further, could you tell me how code reviews work in your team?

**Arta** _(pyetje vazhdo ngrohje interesim)_: Good to know you're keen on code reviews, they matter a lot on a five-person team. You mentioned Karriera; on that project, did you use Git branches and pull requests with your classmate, and can you walk me through one specific merge conflict or review comment you handled?

**Kandidati:** Yes, we used Git branches and pull requests for Karriera. My classmate and I each worked on a feature branch, and we merged into main only after the other one reviewed it. The most real conflict was in the job listing screen: we both changed the same component to add filters, and the Supabase query was different in each version. I pulled his branch, kept his filter logic, and then rewrote my query to match the new data shape, which took about an hour. One review comment that stuck with me was about a missing loading state, so I added a spinner and tested it on an Android emulator before pushing again. Now I'm curious, when your team reviews a pull request, do you usually require two approvals, or is one enough?

**Arta** _(pyetje vazhdo thellim interesim)_: A spinner and an emulator test, that's a clear example. This role connects React components to REST APIs. What did you do when an API call failed, in Karriera or the agency's contact form?

**Kandidati:** In Karriera, I handled failed API calls by wrapping the Supabase requests in try-catch blocks and setting an error state, so the user sees a message on the job listing screen instead of a blank page. I also added a retry button after a network error, and I tested it by turning off Wi-Fi on the emulator. At the agency, the contact form sent data to a simple endpoint, and I added client-side validation so most bad submissions never reached the server, although I'm less sure how they handled server errors there since I didn't own that part. I'd like to learn more about how your team handles error logging and monitoring in production. Also, do you usually require two approvals on a pull request, or is one enough?

**Arta** _(pyetje zgjedh thellim interesim)_: Hmm, so you didn't see the server side at all, that's understandable. This posting asks for basic SQL. Which queries have you written yourself, and what did one of them actually do?

**Kandidati:** Sure. Mostly simple SQL through Supabase, so I wrote SELECT queries with WHERE filters and ORDER BY for the job listings, for example selecting only active jobs from the last thirty days and sorting them by date. I also wrote an INSERT for saving a new job application, and I made sure the user_id matched the logged-in user so people couldn't submit for someone else. I wouldn't call myself advanced yet; I haven't written joins across many tables or complex aggregations, and I'm still learning how indexes affect performance. Honestly, the server side at the agency was mostly outside my part, so my hands-on SQL comes from Karriera. Could you tell me whether your team uses an ORM or writes raw SQL for most queries?

**Arta** _(fund mbyll - neutrale)_: Honest about your limits, and the SELECT and INSERT examples with user_id checks are useful. That's all from my side, thank you for your time.


### de-mesatar · gjermanisht · Junior Web Developer · ora 16:45 · 11 thirrje

**Arta** _(hapja)_: Guten Tag, ich bin Arta. Heute sprechen wir über die Stelle Junior Web Developer bei Dardania Soft. Erzählen Sie mir zu Beginn bitte etwas über sich und warum Sie diese Stelle interessiert.

**Kandidati:** Guten Tag, Frau Arta. Ich bin im dritten Jahr Informatik-Student an der UMIB. Ich mache gern Webseiten mit React und JavaScript. Im Sommer war ich Praktikant bei einer kleine Agentur in Mitrovica, da habe ich WordPress und ein Kontaktformular gemacht. Die Stelle interessiert mich, weil ich mehr praktische Erfahrung machen will. Brauche ich im Job eigentlich Deutsch?

**Arta** _(pyetje vazhdo ngrohje buzeqeshje)_: Gute Frage, und ja, für diese Stelle ist Deutsch wichtig, weil wir Kunden in Deutschland betreuen. Sie haben React und Supabase in einem Uni-Projekt erwähnt. Welchen Teil davon haben Sie selbst gebaut?

**Kandidati:** Ich habe bei der Karriere-App den Login mit Konto gemacht und die Liste mit den Jobs. Mit Supabase war es am Anfang schwer für mich, aber am Ende hat es funktioniert. Mein Freund hat mehr am Design gearbeitet.

**Arta** _(vazhdim vazhdo thellim interesim)_: Hmm, „am Ende hat es funktioniert“ sagt noch nicht viel darüber aus. Was genau hat mit Supabase am Anfang nicht funktioniert?

**Kandidati:** Ehm, am Anfang hat die Verbindung nicht geklappt, und ich wusste nicht, warum. Ich habe die Login-Daten falsch eingestellt, glaube ich. Dann habe ich viel im Internet gesucht und Videos geschaut, bis es ging. Muss ich bei Dardania Soft auch so viel Supabase machen?

**Arta** _(pyetje vazhdo thellim neutrale)_: Ihre Antwort zu den Login-Daten bleibt noch etwas unklar. Die Stelle verlangt Git und Pull Requests im Team. Wie haben Sie bisher mit Git gearbeitet, zum Beispiel bei Ihrem Uni-Projekt?

**Kandidati:** Ehm, mit Git... Wir haben das meiste zusammen gemacht. Mein Freund hat oft gepusht, und ich habe manchmal die Änderungen geholt. Ich habe noch nicht so viel Pull Request gemacht, ehrlich gesagt. Brauche ich im Job Deutsch für die Kunden, oder reicht Englisch?

**Arta** _(pyetje zgjedh qetesim empati)_: Das ist in Ordnung, Git lernt man oft im Team. Welche React-Komponente haben Sie im Praktikum gebaut, und wie war sie aufgebaut?

**Kandidati:** Ehm, das Kontaktformular war nicht so groß. Ich hatte ein Feld für Name, E-Mail und Nachricht, und einen Button. Die Daten habe ich mit useState gespeichert, glaube ich. Der Chef hat dann gesagt, es sieht gut aus. Brauche ich im Job Deutsch oder nur Englisch?

**Arta** _(fund mbyll - neutrale)_: Ein Kontaktformular mit useState ist ein guter Anfang für React. Das war's von meiner Seite, vielen Dank für Ihre Zeit.

