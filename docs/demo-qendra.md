# Demo · Qendra e Karrierës

Të dhëna të sajuara që paneli i qendrës (PP15) të ketë çka të tregojë gjatë provës. Vetëm për provë; kurrë njerëz të vërtetë.

## Para se ta nisësh

- Migrimet `20261129100000_organizatat.sql`, `20261129110000_ftesat.sql`, `20261129120000_qendra.sql` duhet të jenë aplikuar.
- Llogaria demo e qendrës duhet të ekzistojë (`profiles.lloji = 'qender'`) dhe të ketë "demo" në email, emër ose organizatë. Skripti s'merr kurrë një qendër tjetër: pa përputhje ndalon me gabim. Nëse ka disa qendra demo, shkruaj email-in e asaj që do te `v_email_i_qendres` në krye të skriptit, vetëm në SQL Editor (mos e bëj commit: repo-ja është publike).
- Mos e nis në projektin live pa po-në e Gentit.

## Nisja

Ngjite `supabase/sql/demo-qendra.sql` në SQL Editor dhe ekzekutoje. Mund ta nisësh sërish kur të duash: s'krijon dyfishime, vetëm rifreskon datat e historikut.

## Çka krijon

| Çka | Sa | Si njihet |
|---|---|---|
| Studentë | 30 | `demo-student-01..30@karriera.test`, "Student Demo 01..30" |
| Kompani të verifikuara | 2, me 3 pozita të hapura secila | `demo-kompania-1/2@karriera.test`, "Demo Tech SH.P.K.", "Demo Shërbime SH.P.K." |
| Kontrolle "A jam gati?" | 8 për student e punë (8 javë, në rritje) | `gatishmeria.modeli = 'demo'` |
| Intervista praktike | 2–3 për student | `intervistat.konteksti = {"demo": true}` |
| Partneritet | Demo Tech është partnere; Demo Shërbime jo (provo "Fto") | lidhet me kompanitë demo |

Të gjitha llogaritë demo janë të bllokuara (`banned_until` +100 vjet), pa fjalëkalim dhe pa email të konfirmuar. Pozitat demo kanë `punet.demo = true`: s'u shfaqen kërkuesve, mysafirëve dhe qendrave të vërteta, as te totalet. I shohin vetëm llogaritë te `llogarite_demo` (qendra demo, studentët, kompanitë). Që t'i shohë edhe llogaria demo e kërkuesit: `insert into public.llogarite_demo (user_id) select id from auth.users where email = '...';` (burimi 'dore', pastrimi s'e prek).

Studentët janë në teknologji (15, vitet 2/3/4), zyrë (5, viti 3), shitje (5, viti 4) dhe marketing (5, viti 2): çdo grup (fushë + vit) ka të paktën 5, ndaj numrat dalin (paneli numëron vetëm grupe të tilla).

Nëse qendra demo s'kishte profil organizate, skripti krijon "Qendra e Karrierës · Demo" të verifikuar; nëse e kishte pa verifikim, e verifikon. Të dyja shënohen te `organizatat.shenimi_ekipit` ("demo-qendra.sql: …") dhe shfaqen te app-i si shënim i ekipit.

## Çka sheh në app (si qendër)

Paneli: gatishmëria mesatare dhe shpërndarja, trendi 8-javor, "Çka u mungon më shpesh" (Docker, Testimi, Excel, Anglisht…) me "Rekomando", praktika e intervistës, punët sipas fushës, filtrat sipas fushës dhe vitit, raporti PDF/CSV. Partnerët: dy kompanitë demo.

## Heqja

Ekzekuto `supabase/sql/demo-qendra-pastro.sql`. Heq vetëm llogaritë `demo-student-NN@karriera.test` dhe `demo-kompania-N@karriera.test` (me gjithçka të tyre në kaskadë, edhe pozitat demo), shenjën demo të qendrës dhe e kthen profilin e qendrës siç ishte para seed-it. Kujdes: nëse profilin e qendrës e krijoi seed-i, heqja e fshin bashkë me rekomandimet që i dërgove gjatë provës.
