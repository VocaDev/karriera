# Google Play: gjithçka për testimin e brendshëm

Tekstet, përgjigjet dhe hapat për Play Console. Kërkesat e pamjeve: [Google, 23.12.2026](https://support.google.com/googleplay/android-developer/answer/9866151).

## 1. Faqja e app-it

| Fusha | Vlera |
|---|---|
| Emri (≤ 30) | Karriera: CV dhe intervista |
| Përshkrimi i shkurtër (≤ 80) | Shiko sa je gati për një punë dhe ushtrohu për intervistën me AI. |
| Gjuha kryesore | Shqip |
| Kategoria | Business |
| Email-i i kontaktit | karriera.app@gmail.com |
| Politika e privatësisë | https://vocadev.github.io/karriera/privatesia.html |
| Fshirja e llogarisë | https://vocadev.github.io/karriera/fshi-llogarine.html |

**Përshkrimi i plotë (≤ 4000)**

```text
Karriera të ndihmon ta dish sa je gati për një punë konkrete dhe ta ushtrosh intervistën derisa të bëhesh gati.

PUNËT
Shpallje pune dhe praktike nga portalet e Kosovës, me kërkim dhe filtra. Ruaji ato që të interesojnë ose shto një shpallje me linkun e saj.

CV-JA
Ngarko CV-në në PDF dhe merr këshilla të qarta: çka është mirë dhe çka duhet ndrequr. Nëse s'ke CV, ndërtoje në app dhe shkarkoje si PDF.

A JAM GATI?
Krahaso CV-në tënde me kërkesat e një pune. Sheh përqindjen, aftësitë që i ke, ato që të mungojnë dhe hapin e radhës.

INTERVISTA ME AI
Ushtrohu me Artën ose Arbërin për punën që zgjedh, me shkrim ose me zë, në shqip, anglisht ose gjermanisht. Në fund merr vlerësim për çdo përgjigje dhe tre hapa për herën tjetër.

MËSO
Burime mësimi për aftësitë që të mungojnë.

PRIVATËSIA
CV-ja dhe përgjigjet e tua janë private. Llogarinë dhe të dhënat i fshin vetë, brenda app-it.

Vlerësimet i bën inteligjenca artificiale për ushtrim: mund të gabojnë dhe nuk garantojnë punësim.
```

**Shënimet e versionit (≤ 500)**

```text
Versioni i parë për testim: punët, CV-ja, "A jam gati?", intervista me AI në shqip, anglisht dhe gjermanisht, dhe Mëso.
```

## 2. Pamjet

| Çka | Kërkesa | Gjendja |
|---|---|---|
| Ikona | 512 × 512, PNG | gati: `docs/play/ikona-512.png` |
| Banneri | 1024 × 500, pa transparencë | gati: `docs/play/banneri-1024x500.png` |
| Pamjet e telefonit | së paku 2, PNG ose JPEG, 320–3840 px | gati: 6 pamje 1080×1920 te [`docs/play/pamjet/`](play/pamjet/), nga APK-ja `8b751df`, me CV të shpikur |

## 3. Data safety (përgjigjet)

Burimi: [ligjore/te-dhenat.md](ligjore/te-dhenat.md). Ofruesit e AI-së përpunojnë të dhënat për app-in, si shërbime.

| Të dhënat | Mblidhen | Pse | E detyrueshme? |
|---|---|---|---|
| Emri, email-i, ID e përdoruesit | po (nga formulari ose nga Google) | llogaria | po |
| CV-ja, dokumentet (Files and docs) | po | funksioni i app-it | jo |
| Fotoja e profilit | po | profili | jo |
| Zëri (Voice recordings) | po, për ta kthyer në tekst; app-i s'e ruan audion | intervista me zë | jo |
| Përgjigjet dhe mesazhet në app | po | intervista, bisedat | jo |
| Veprimet në app dhe diagnostika | po | përmirësimi, kuotat | po |
| Token-i i njoftimeve (Device ID) | po | njoftimet | jo |
| Vendndodhja | jo: qyteti llogaritet në telefon | | |
| Kamera | jo: pamja mbetet në telefon | | |

- Të dhënat enkriptohen gjatë dërgimit: **po**.
- Përdoruesi mund të kërkojë fshirjen: **po** (në app dhe te faqja e fshirjes).
- Të dhënat shiten: **jo**. Reklama: **jo**.

## 4. Deklaratat e tjera

- **Qasja (App access):** punët shihen pa llogari; CV-ja, "A jam gati?" dhe intervista kërkojnë llogari. Jep një llogari prove me email dhe fjalëkalim te Play Console, jo në repo; rishikuesi s'duhet të përdorë "Vazhdo me Google".
- **Përmbajtje nga AI:** po. Vlerësimet raportohen brenda app-it.
- **Mosha:** 18 vjeç e lart (kërkues pune, studentë).
- **Content rating:** pa dhunë, pa kumar, pa përmbajtje seksuale; ka biseda mes përdoruesve (punëdhënësi dhe kandidati), me raportim dhe bllokim.

## 5. Hapat

1. Krijo app-in te Play Console: "Karriera: CV dhe intervista", shqip, app, falas.
2. Ndërto AAB-në nga `main`:

```powershell
npx eas-cli@27.11.0 build -p android --profile production
```

   Profili `production` i merr çelësat publikë nga mjedisi `preview` i EAS-it: `production` është bosh atje, dhe pa ta app-i rrëzohet sapo hapet.

3. Testing → Internal testing → Create release → ngarko AAB-në → shto testuesit me email → dërgo linkun.
4. Plotëso faqen, pamjet dhe Data safety me tekstet më lart.
5. Pamja e ekranit nga Play Console është prova për kriterin 4.
