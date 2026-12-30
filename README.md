# Karriera

**Karriera të tregon sa je gati për një punë konkrete dhe të ushtron për intervistën derisa të bëhesh gati.** Për studentë dhe kandidatë të rinj në Kosovë. Projekt i lëndës 302-CSE, Zhvillimi i Aplikacioneve Mobile, UMIB.

## Shkarko për Android

**[Shkarko APK-në e fundit](https://github.com/VocaDev/karriera/releases/latest/download/karriera.apk)** (rreth 135 MB, Android 7 ose më i ri)

1. Hape linkun në telefon dhe shkarko skedarin.
2. Hape skedarin dhe, nëse Android-i pyet, lejo instalimin nga ky burim.
3. Punët shihen pa llogari; për CV-në, "A jam gati?" dhe intervistën krijo një llogari falas.

Në iPhone provohet me Expo Go, me ftesë nga ekipi: Expo Go i hap vetëm për anëtarët e ftuar.

[Të gjitha versionet](https://github.com/VocaDev/karriera/releases) · [Politika e privatësisë](https://vocadev.github.io/karriera/privatesia.html) · [Si ta fshish llogarinë](https://vocadev.github.io/karriera/fshi-llogarine.html)

## Videoja

**[Shiko videon e Karrierës](https://github.com/VocaDev/karriera/releases/download/v1.0.0-24.12/karriera-video.mp4)** (2:20, 24 MB) · [në 1080p](https://github.com/VocaDev/karriera/releases/download/v1.0.0-24.12/karriera-video-1080p.mp4) (61 MB)

Anila, kandidatja në video, është fiktive; zëri i saj dhe i telefonuesit janë gjeneruar me AI.

## Provoje: rrjedha kryesore

1. **CV:** ngarko CV-në në PDF, ose ndërtoje në app. AI-ja e lexon dhe jep notë me këshilla.
2. **Punët:** kërko ose filtro shpalljet nga portalet e Kosovës, dhe hape njërën.
3. **A jam gati?:** sheh përqindjen, çka ke dhe çka të mungon për atë punë.
4. **Intervista:** zgjidh Artën ose Arbërin, gjuhën (shqip, anglisht, gjermanisht) dhe përgjigju me zë ose me shkrim.
5. **Rezultatet:** nota, komenti për çdo përgjigje dhe hapat për herën tjetër.

| CV-ja | Punët | Zgjedhjet e intervistës | Rezultatet |
|---|---|---|---|
| <img src="docs/play/pamjet/2-cv-1.png" width="190" alt="Analiza e CV-së"> | <img src="docs/play/pamjet/3-filtri.png" width="190" alt="Filtrat e punëve"> | <img src="docs/play/pamjet/5-zgjedhjet.png" width="190" alt="Zgjedhjet para intervistës"> | <img src="docs/play/pamjet/6-rez-2.png" width="190" alt="Rezultatet e intervistës"> |

Personi dhe CV-ja në pamje janë të shpikur.

## Gjendja më 30.12.2026

| Pjesa | Gjendja | Si u provua |
|---|---|---|
| Hyrja, regjistrimi dhe faqja "Mirë se erdhe" | punojnë | në emulator: ekranet në APK; regjistrimi i plotë i kërkuesit dhe i kompanisë me server lokal |
| "Vazhdo me Google" (vetëm kërkuesit) | punon në iPhone | me një llogari ekzistuese, në Expo Go; në Android dhe me llogari krejt të re ende e paprovuar |
| Punët: lista, kërkimi, filtrat, ruajtja | punon | në APK, me dhe pa internet |
| Analiza e CV-së me AI | punon | në APK, me CV në PDF: analiza për rreth 21 sekonda |
| "A jam gati?" për një punë | punon | në APK, me shpallje të vërtetë |
| Intervista në shqip | punon | dy intervista të plota në APK, me shkrim dhe me zë, pa rrëzim |
| Intervista në anglisht | punon | e kryer me zë nga një testues jashtë ekipit |
| Intervista në gjermanisht | punon te testet tona | intervista të simuluara dhe zëri i kontrolluar; ende pa përdorues |
| Mikrofoni dhe kamera të refuzuara | intervista vazhdon me shkrim | në iPhone, nga një student i një ekipi tjetër ([30.12](TESTIMET.md)) |
| Llogaritë e punëdhënësit dhe të qendrës së karrierës | punojnë | testet e lejeve (RLS) |

**Çka mbetet:** APK-ja në telefonin e një ekipi tjetër dhe ngarkimi në Google Play për testim të brendshëm.

Historia javë pas jave: [PROGRES.md](PROGRES.md)

## Testimet me përdorues

8 persona jashtë ekipit e provuan app-in; 5 e kryen një intervistë deri në fund, një prej tyre me APK në Samsung. Çka gjetën dhe 7 rregullimet pas tyre: **[TESTIMET.md](TESTIMET.md)**

## Kur diçka s'shkon

| Rasti | Çka ndodh | Kodi |
|---|---|---|
| Pa internet | shiriti "pa internet", punët e fundit nga kujtesa e telefonit, "Provo përsëri" | [`rrjeti.ts`](src/lib/rrjeti.ts), [`punet-kesh.ts`](src/lib/punet-kesh.ts) |
| Fusha bosh ose e gabuar | mesazh pranë fushës, fokusi te e para që mungon | [`Forma.tsx`](src/components/Forma.tsx) |
| Leja e mikrofonit ose e kamerës e refuzuar | shpjegim dhe hapja e Cilësimeve; intervista vazhdon me shkrim | [`LejaModal.tsx`](src/lib/intervista/LejaModal.tsx), [`useKamera.ts`](src/lib/intervista/useKamera.ts) |
| AI-ja e zënë ose kuota e mbaruar | mesazh i qartë, pa rrëzim; përgjigjet s'humbin | [`kuota-ai.ts`](src/lib/kuota-ai.ts) |
| Zëri i serverit mungon | ofruesi rezervë, pastaj zëri i telefonit ose teksti në ekran | [`zeri-zinxhiri.ts`](supabase/functions/_shared/zeri-zinxhiri.ts) |

## Si është ndërtuar

```mermaid
flowchart LR
  A["App-i<br/>React Native + Expo"] -->|"çelësi publik + RLS"| B[("Supabase<br/>Auth, Postgres, Storage")]
  A -->|"me llogari"| C["Edge Functions"]
  C --> B
  C --> D["Claude<br/>CV, përputhja, intervista"]
  C --> E["Whisper<br/>zëri në tekst"]
  C --> F["Gemini TTS<br/>zëri i Artës dhe Arbërit"]
```

- **App-i:** Expo SDK 58, TypeScript, expo-router. Avatari 3D punon në WebView.
- **Të dhënat:** secili sheh vetëm të vetat; rregullat i zbaton databaza (RLS), jo app-i. Modeli: [MODELI.md](MODELI.md), [ER-Diagram.md](ER-Diagram.md)
- **AI-ja:** vetëm përmes serverit. Çelësat s'janë as në app, as në këtë repo.

| Ku | Çka gjen |
|---|---|
| `src/app/` | ekranet (një skedar për ekran) |
| `src/components/` | pjesët e përbashkëta të pamjes |
| `src/lib/` | logjika dhe lidhja me Supabase |
| `supabase/functions/` | funksionet e serverit dhe AI-ja |
| `supabase/migrations/` | tabelat dhe rregullat RLS |
| `tests/`, `supabase/functions/_provat/` | testet |

## Deklarimi i AI-së

**Brenda app-it**, AI-ja përdoret për këto:

| Ku | Çka bën AI-ja | Shërbimi |
|---|---|---|
| CV-ja | e lexon, jep notë dhe këshilla, propozon tekst | Claude (Anthropic) |
| A jam gati? | e krahason CV-në me kërkesat e punës | Claude |
| Intervista | bën pyetjet, u përgjigjet dhe i vlerëson përgjigjet | Claude; Groq si rezervë për tekst |
| Zëri | e kthen zërin në tekst dhe e lexon intervistuesin me zë | Whisper (Groq); Gemini TTS |

- Vlerësimet janë për ushtrim: mund të gabojnë dhe nuk garantojnë punësim. Përgjigjen e AI-së mund ta raportosh brenda app-it.
- Artën dhe Arbërin i luan AI-ja; nuk janë njerëz të vërtetë.
- Çka i dërgohet secilit shërbim shkruan te [Politika e privatësisë](https://vocadev.github.io/karriera/privatesia.html).

**Gjatë punës** përdorëm Claude Code (Anthropic) si asistent programimi: shkroi një pjesë të madhe të kodit, të testeve dhe të dokumenteve sipas kërkesave tona. Ideja, bisedat me kandidatë, vendimet, provat në telefon dhe testimet me përdorues janë tonat. Zërat në video janë gjeneruar me AI.

## Nise lokalisht

```bash
npm install
npx expo start
```

Duhet një `.env` me `EXPO_PUBLIC_SUPABASE_URL` dhe `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. Hape me Expo Go në të njëjtin WiFi; në rrjete që e bllokojnë, `npx expo start --tunnel`.

```bash
npx tsc --noEmit        # tipet
npx expo lint           # stili
npm run test:node       # 519 teste të logjikës së app-it
npm run test:deno       # testet e serverit (duhet Deno)
```

## Dokumentet

| Dokumenti | Për çka |
|---|---|
| [HARTA.md](HARTA.md) · [PITCH.md](PITCH.md) | ideja, rrjedha dhe çka është brenda e jashtë |
| [BISEDAT.md](BISEDAT.md) | bisedat me kandidatë para se ta ndërtonim |
| [TESTIMET.md](TESTIMET.md) | testuesit, gjetjet dhe rregullimet |
| [docs/play-store.md](docs/play-store.md) | tekstet, pamjet dhe hapat për Google Play |
| [docs/apk.md](docs/apk.md) | si ndërtohet APK-ja |
| [docs/shkallezimi-dhe-siguria.md](docs/shkallezimi-dhe-siguria.md) | siguria dhe kufijtë kur rriten përdoruesit |

## Ekipi

Genti ([@VocaDev](https://github.com/VocaDev)) · Edonik ([@ed0n1k](https://github.com/ed0n1k))
