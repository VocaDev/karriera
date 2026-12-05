# Rolet 05.12: punëdhënësi dhe qendra e karrierës

Auditimi, çka u zgjodh, çka u ndërtua dhe çka duhet aplikuar. Dega `claude/rolet-0512`, pa push.
Pamjet janë marrë në web me një Supabase lokal të rremë dhe një sesion të rremë (pa çelësa, pa login). Të gjitha të dhënat në to janë shembuj të shpikur.

- `para/`: si ishte (10 pamje)
- `bordi/`: vizatimi i ri në `design/karriera-ui.html` (dir-d, i çelët + i errët): 61c, 64b, 69c, 97b, 99b, 102b
- `pas/`: si është tani (7 pamje)

---

## 1. Punëdhënësi: çka mund të bënte (para)

| Ekrani | Çka bën | Kodi |
|---|---|---|
| Kreu | 3 numra, "Shto një pozitë", top 3 për pozitën më të re | `src/components/KreuIPunedhenesit.tsx:36` |
| Pozitat → një pozitë | numrat (gati / ⭐ / kontrolle, k ≥ 5), Ndrysho / Mbyll / Shpallja, lista e renditur me filtra, "Fto" | `src/app/organizata/pozitat/[id].tsx` |
| Kandidatët | renditja e të gjithë kandidatëve, chip-a sipas pozitës | `src/app/organizata/kandidatet/index.tsx:30` |
| Raporti anonim | %, çka ka / i mungon, nota e intervistës, CV anonime, "Dërgo ftesë" | `src/app/kandidati/[kodi].tsx:24` |
| Ftesat | pipeline (ftuar → pranuar → intervistë → ofertë → punësuar), bisedë anonime, kandidati zbulon identitetin vetë, raporto / blloko | `src/app/organizata/ftesat/`, `src/components/rolet/EkraniIFteses.tsx` |
| Kompania | verifikimi, ftesat e partneritetit nga qendrat, analitika e aftësive | `src/app/organizata/kompania/index.tsx:62` |

Privatësia (e mirë që më parë): punëdhënësi sheh vetëm kërkuesit që zgjodhën dukshmërinë, ≥ 60% gati, 90 ditët e fundit, me kod pseudonim për çdo pozitë; s'sheh kurrë emrin pa pëlqimin e kandidatit.

### Çka ishte e prishur ose mashtruese

1. **Crash (e rregulluar):** hapja e një pozite ku një kandidat ishte ftuar tashmë e rrëzonte ekranin ("array of styles to a child of `<Slot>`"). Butoni i fazës te `src/components/rolet/KartaEKandidatit.tsx` i jepte `Link asChild` stil-varg. Pamjet: `para/p2-pozita-rrezohet.jpg` → `para/p3-pozita-pas-rregullimit.jpg`. Commit 473bc54.
2. **Partneriteti s'bënte asgjë.** Kompania lexonte "Studentët e saj i shohin pozitat e tua dhe qendra të rekomandon", por asnjë kod s'e përdorte partneritetin. Shiko `para/p4-kompania.jpg`.
3. **Lista s'thoshte çka u mungon kandidatëve** si grup, as cilët janë të rinj që nga vizita e fundit: punëdhënësi duhej të lexonte çdo kartë.
4. **Ftesa kishte vetëm "bisedë" ose "apliko".** Para-testi i bordit (64) s'ekzistonte, edhe pse intervista praktike për një punë ekziston te kërkuesi.
5. Mungojnë nga bordi: oraret e takimit (63), kërkesa / oferta për pozitë (66). Mbeten për më vonë.

## 2. Punëdhënësi: çka mund të bëjë tani

| Ndryshimi | Pse ndihmon "a je gati për këtë punë" | Kodi | Pamja |
|---|---|---|---|
| **E1** Crash-i u rregullua | lista e ngushtë hapet sërish | `KartaEKandidatit.tsx` | `para/p3-…` |
| **E2** Ftesë "Praktiko intervistën" (bordi 64b, 69c) | punëdhënësi kërkon prova para bisedës; kandidati praktikon intervistën **për atë punë**, kompania sheh vetëm notën që e shihte edhe më parë, kurrë përgjigjet | `src/components/rolet/FletaEFteses.tsx:97`, `src/app/ftesat/index.tsx:156`, `src/components/rolet/EkraniIFteses.tsx:236` | `pas/e2-fto-praktiko.jpg`, `pas/s2-ftesa-praktike.jpg` |
| **E3** "Çka u mungon kandidatëve" (bordi 61c) | 3 aftësitë që mungojnë më shpesh, "4 nga 4"; kur shumica s'e kanë, sugjeron ta kalojë te "Të mirëseardhurat" | `src/app/organizata/pozitat/[id].tsx:325` | `pas/e1-pozita-mungesat-te-rinj.jpg`, `pas/e1-pozita-dark.jpg` |
| **E4** "Të rinj" + "E re" (bordi 61c) | chip "Të rinj N" dhe shenja "E re" te kandidatët që erdhën pas vizitës së fundit. Ruhen vetëm kodet anonime, lokalisht | `pozitat/[id].tsx:96`, `src/lib/te-parat.ts` | `pas/e1-…` |
| **E5** Teksti i partneritetit tani thotë të vërtetën | "qendra mund t'ua rekomandojë pozitat e tua aktive studentëve", gjë që tani ndodh (C3) | `src/app/organizata/kompania/index.tsx:110` | |

Kandidati "praktike": "Praktiko tani" e pranon ftesën dhe hap `/intervista?puna=<id>`. Brenda bisedës ka edhe një kartë "Praktiko intervistën" sa pozita është aktive.

## 3. Qendra e karrierës: çka mund të bënte (para)

| Ekrani | Çka bën | Kodi |
|---|---|---|
| Paneli | kohortat (fushë, vit), gatishmëria + shpërndarja, trendi, çka u mungon, intervistat, punët sipas fushës; k ≥ 5 dhe fshehja e plotësit | `src/components/rolet/PaneliIQendres.tsx` |
| Veprimet | raporti PDF / CSV, "Rekomando një burim nga Mëso", partnerët, fto studentët | po aty |
| Thirrjet | poston praktikë / thirrje si punë | `src/components/PunetEMia.tsx` |
| Partnerët | fton kompani të verifikuara | `src/lib/qendra.ts` |
| Studenti | bashkohet / largohet, sheh rekomandimet | `src/app/qendra/index.tsx` |

### Çka ishte e prishur ose mashtruese

1. **"Rekomando një burim nga Mëso" s'lidhej me Mëso.** Ishte tekst i lirë. Karta e studentit s'kishte asnjë veprim. Shiko `para/q2-paneli-mungesat.jpg` dhe `para/q3-paneli-veprimet.jpg`.
2. **Qendra s'shihte ku ngecin studentët.** Kishte gatishmërinë mesatare, por jo se te cili hap i rrugës bien (bordi 98).
3. **Partneriteti s'kishte asnjë efekt** (shih punëdhënësin, pika 2).
4. Thirrjet: "Numrat e Karrierës" janë numra të gjithë platformës, jo të qendrës, dhe `Number()` pa mbrojtje mund të nxjerrë NaN (`src/lib/hyrja.ts:223`). E vogël, s'u prek.

## 4. Qendra: çka mund të bëjë tani

| Ndryshimi | Pse ndihmon | Kodi | Pamja |
|---|---|---|---|
| **C1** "Ku ngecin studentët" (bordi 97b) | CV → Kontroll pune → Intervistë → Mëso → Gati ≥ 80%, me hapin ku bien më shumë ("nga 38 në 19, −50%") dhe një buton me rekomandimin e gatshëm për atë hap | `PaneliIQendres.tsx:453`, `src/lib/rolet-logjika.ts` | `pas/q1-ku-ngecin.jpg` |
| **C2** Rekomando **një punë** (bordi 99b) | segment "Një punë / Një burim"; punët janë vetëm pozita aktive të partnerëve ose thirrjet e qendrës | `PaneliIQendres.tsx:628`, `src/lib/qendra.ts` | `pas/q2-rekomando-pune.jpg` |
| **C3** Rekomandimet e studentit me veprim (bordi 102b) | puna → "Shiko sa gati je" (`/gati/[id]`); burimi → "Hap Mëso" me aftësinë | `src/app/qendra/index.tsx:282` | `pas/s1-studenti-rekomandimet.jpg` |
| **C4** Partneriteti tani ka efekt | pozitat e partnerëve dalin te C2 | migrimi | |

## 5. Privatësia (kontrolli në server, jo në app)

- `rruga_e_kohortes()`: vetëm qendër e verifikuar; numërohen vetëm grupet (fushë + vit) me ≥ 5; çdo hap kalon `k_fsheh(kohorta, plotësi)`, si te paneli. S'kthen asnjë student.
- `rruga_te_dhenat()` dhe `puna_e_rekomandueshme()` janë të brendshme (revoke nga `authenticated`).
- `rekomando_punen()`: vetëm pozitë aktive, publike, e partnerit me partneritet të **pranuar** dhe kompani të verifikuar, ose thirrje e vetë qendrës. Kufiri 20 në ditë.
- `rekomandimet_per_mua()`: studenti sheh një punë vetëm sa është aktive dhe publike.
- Ftesa "praktike" kalon në të njëjtin `fto_kandidatin()`: verifikimi, kufiri 20/ditë, kontaktet e ndaluara dhe kandidati vetëm nga `kandidatet_brenda()` (opt-in). Kompania s'merr asgjë të re: nota e intervistës ishte tashmë te lista.
- "Të rinj" ruan vetëm kodet anonime (16 hex) në telefonin e punëdhënësit.

## 6. Çka duhet aplikuar (NUK është aplikuar)

1. **Migrimi** `supabase/migrations/20261205100000_rolet_0512.sql` (pas `20261129110000_ftesat.sql`, `20261129120000_qendra.sql`, `20261128233000_meso.sql`). Mund të ekzekutohet disa herë:
   - `ftesat_lloji_check` + `fto_kandidatin(text,text,text,text)` me `praktike`
   - kolona `qendra_rekomandimet.puna_id` + indeksi
   - `puna_e_rekomandueshme`, `punet_per_rekomandim`, `rekomando_punen`
   - `rekomandimet_per_mua()` (drop + create, kolona të reja)
   - `rruga_te_dhenat`, `rruga_e_kohortes`
   - Pas aplikimit: blloku `TESTI` në fund të skedarit (begin … rollback) duhet të japë vetëm `NOTICE OK`.
2. **Asnjë Edge Function** s'ndryshoi. S'ka asgjë për deploy.
3. Pa migrimin, app-i s'rrëzohet: karta "Ku ngecin" shfaq "S'u lexua" me "Provo përsëri", lista e punëve te rekomandimi shfaq gabimin, dhe ftesa "praktike" refuzohet nga serveri me mesazh. Pjesa tjetër punon si më parë.

## 7. Kontrollet

- `npx tsc --noEmit`: 0 gabime
- `npx expo lint`: 0 gabime, 0 paralajmërime
- `npm run test:node`: 390 / 390 (12 të reja te `tests/rolet-0512.test.mjs`: logjika + kontroll statik i migrimit)
- `npm run test:deno`: 232 / 232
- Klikuar në web (i çelët dhe i errët): lista e pozitës, "Të rinj", fleta e ftesës, paneli i qendrës, rekomandimi i punës (dërgimi deri te toast-i), rekomandimet e studentit, ftesa "praktike" te kandidati.
- **Pa u provuar:** migrimi në një Postgres të vërtetë dhe iPhone / Android i vërtetë.

## 8. Çka vjen më pas

Oraret e takimit te ftesa (bordi 63), që punëdhënësi dhe kandidati të caktojnë intervistën e vërtetë pa dalë nga biseda anonime.
