# Testimet me përdorues të vërtetë

Ditari i provave me njerëz jashtë ekipit: çka provuan, çka gjetën dhe çka ndreqëm. Pa emra dhe pa email: testuesit shënohen T1–T8.

## Kush e provoi

Tetë persona jashtë ekipit e provuan app-in. Shtatë krijuan llogari vetë dhe e përdorën në telefonat e tyre (Expo Go, me ftesë nga ekipi); i teti (T8) e bëri intervistën në një Samsung me APK-në, me një llogari të ekipit. Numrat janë nga databaza, më 24.12.2026.

| Raundi | Testues | Çka bënë |
|---|---|---|
| 1 · 30.11.2026 | T1–T5 | CV, "A jam gati?", intervista |
| 2 · 09.12.2026 | T6–T7 | CV-ja (ngarkimi, ndërtimi dhe analiza) |
| APK në Samsung · 10.12.2026 | T8 | instalimi i APK-së dhe intervistë e plotë, në anglisht |
| 3 · nga 23.12.2026 | një nga T6–T7, vazhdon | intervistë e plotë me zë, në anglisht |

| Hapi | Sa testues |
|---|---|
| Kanë CV në app | 7 (T1–T7) |
| Provuan "A jam gati?" | 4 |
| Nisën një intervistë | 6 |
| E kryen intervistën deri në fund | 5 |

## Çka gjetën dhe çka ndreqëm

| # | Data | Gjetja | Rregullimi |
|---|---|---|---|
| 1 | 30.11 | Rruga mbrapa nga ekranet e brendshme s'gjendej | Shigjeta "‹ Prapa" në çdo ekran: [`7e8e2aa`](https://github.com/VocaDev/karriera/commit/7e8e2aa) |
| 2 | 30.11 | Gjatë analizës së CV-së s'kuptohej çka po ndodh | Pritja me hapa: [`7e8e2aa`](https://github.com/VocaDev/karriera/commit/7e8e2aa) |
| 3 | 30.11 | Te formularët butoni dridhej, por s'shihej cila fushë mungon | Fusha e parë e gabuar merr fokusin: [`cd42918`](https://github.com/VocaDev/karriera/commit/cd42918) |
| 4 | 30.11 | Intervista propozoi një punë jashtë fushës së zgjedhur | Punët renditen sipas profilit: [`9b06ac5`](https://github.com/VocaDev/karriera/commit/9b06ac5) |
| 5 | 09.12 | Në një Samsung s'ngarkohej PDF-ja dhe CV-ja s'ndërtohej pa emër | Zgjedhësi i skedarit dhe emri në CV: [`e87c61e`](https://github.com/VocaDev/karriera/commit/e87c61e) |
| 6 | 09.12 | "Analiza nuk u bë · AI-ja s'u përgjigj" | Pjesa që dështon riprovohet vetë: [`8c7c1cd`](https://github.com/VocaDev/karriera/commit/8c7c1cd) |
| 7 | 23.12 | Në mes të intervistës zëri i Artës mbaroi: kufiri falas i shërbimit u mbush për të gjithë | Zëri kalon te një shërbim me pagesë, me atë falas si rezervë: [#57](https://github.com/VocaDev/karriera/pull/57) |

Pas feedback-ut të Ass. Agon (23.12): zgjedhjet para intervistës u bënë karta të qarta ([#50](https://github.com/VocaDev/karriera/pull/50)) dhe intervista bëhet përsëri edhe në shqip ([#51](https://github.com/VocaDev/karriera/pull/51)).

## APK-ja në telefonin e një ekipi tjetër · 30.12.2026

E bëri një student nga një ekip tjetër (një nga T6–T7, me llogarinë e tij të 9 dhjetorit), në Samsung-un e vet.

| Çka bëri | Çka ndodhi | Rezultati |
|---|---|---|
| Instaloi APK-në nga linku dhe e hapi | u instalua dhe u hap | kaloi |
| Intervistë e plotë me zë, në shqip | 9 përgjigje, të gjitha me zë; mbaroi dhe mori vlerësimin | kaloi |

Fjalët e tij: "Nuk pata ndonjë pengesë gjatë përdorimit."

Kjo është intervista e parë me zë në shqip nga një përdorues jashtë ekipit.

## Prova pa leje · 30.12.2026

E bëri një student nga një ekip tjetër, në iPhone-in e ekipit tonë (Expo Go).

| Çka bëri | Çka prisnim | Çka ndodhi | Rezultati |
|---|---|---|---|
| Intervistë me zë, me mikrofonin dhe kamerën të refuzuar | app-i shpjegon pse i duhen lejet dhe intervista s'ndalet | doli shpjegimi dhe intervista vazhdoi me shkrim | kaloi, pa nevojë për rregullim |

Ende e hapur: e njëjta provë në Android, me APK-në.

## Pa internet dhe pa leje, çdo ekran · 30.12.2026

Prova jonë, jo e përdoruesve: 37 ekrane të kërkuesit, 12 të punëdhënësit dhe të qendrës, dhe mysafiri, me internetin të ndërprerë (version web me të dhëna prove). Pastaj në emulatorin Android me Expo Go: modaliteti "aeroplan" dhe secila leje e refuzuar.

| Rasti | Para | Tani |
| --- | --- | --- |
| Hapja pa internet | shumë ekrane mbeteshin rreth 7 sekonda në skelete gri, disa edhe më gjatë me hyrje të skaduar | mesazh i qartë ose kopja e fundit brenda rreth 3 sekondash |
| Sot pa internet | "S'u lexua" | hapi i radhës, përqindja dhe punët e herës së fundit |
| Interneti kthehet | te disa ekrane duhej prekur "Provo përsëri" | ekrani rifreskohet vetë |
| Mikrofoni ose kamera, "Jo tani" | dërgonte te Cilësimet, ku ende s'kishte çka të ndizej | ofron "Lejo mikrofonin" / "Lejo kamerën", ose vazhdon pa to |
| Leja jepet më vonë te Cilësimet | te vendndodhja mbetej butoni "Lejoje te cilësimet" | njihet pas kthimit, për mikrofonin, kamerën dhe vendndodhjen |
| Vendndodhja e refuzuar | punonte me listën e qyteteve | njësoj; mesazhi thotë "S'ka problem: zgjidh qytetin tënd më poshtë" |

Ende pa provuar: të njëjtat raste në një telefon të vërtetë me këtë version.

## Çka mbetet

- Synimi u arrit më 24.12: 5 persona jashtë ekipit e kryen një intervistë të plotë. Vazhdojmë me testues nga ekipe të tjera.
- Intervista në gjermanisht s'është provuar ende nga një përdorues jashtë ekipit.

## Raundi 3 (në vazhdim)

Çdo testues: instalon APK-në, ngarkon CV-në, zgjedh një punë, e kryen intervistën dhe u përgjigjet tri pyetjeve.

1. Ku ngece ose s'e dije çka të bësh?
2. A të ndihmoi vlerësimi? Çka s'ishte e saktë?
3. A do ta përdorje para një interviste të vërtetë? Pse?

| Testuesi | Telefoni | Data | Intervista (gjuha, e kryer?) | Çka gjeti |
|---|---|---|---|---|
| T6 ose T7 | | 23.12 | anglisht, me zë, e kryer (9 përgjigje, nota 25/100); provën e parë e la në mes | zëri mbaroi në mes (gjetja 7) |
| një nga T1–T5 | | 24.12 | anglisht, e shkurtër, e kryer (nota 35/100); hera e parë që e mbaron | presim përgjigjet |
| një nga T6–T7 | Samsung, APK | 30.12 | shqip, me zë, e kryer (9 përgjigje) | asnjë pengesë |
| T8 | Samsung, APK | 10.12 | anglisht, e kryer | pa shënime të ruajtura |
| T9 | | | | |
| T10 | | | | |
| T11 | | | | |
| T12 | | | | |
