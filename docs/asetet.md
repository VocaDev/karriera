# Asetet vizuale të intervistës: burimi dhe licenca

| Aseti | Ku | Burimi dhe licenca | Madhësia |
|---|---|---|---|
| Zyra prapa Artës (25.11) | `src/lib/intervista/sfondi-zyra.ts` (SVG brenda faqes së avatarit) | Vizatim origjinal për Karrierën, bërë me dorë si SVG (forma dhe ngjyra): **asnjë foto, figurë, ikonë, font apo material i huaj**. Vlen licenca e repo-s (`LICENSE`). | 3 180 bajte (SVG), pa rrjet, pa hot-link |
| Avatari i Artës (modeli 3D) | `assets/avatar/arta.glb`; faqja e ngarkon nga jsDelivr te commit-i i ngrirë `VocaDev/karriera@461cbaa` (`spike/mpfb-opt.glb`) | i mëparshëm: i bërë me MPFB (MakeHuman). Licenca e daljes së MPFB-së dhe e paketave të aseteve s'është verifikuar nga burimi zyrtar (shih raportin e 24.11); duhet kontrolluar para publikimit. | 2,9 MB |
| "Dhoma" te menyja e intervistës (30.11) | `src/components/intervista/DhomaEIntervistuesit.tsx`: zyra (SVG, rreshti i parë) me unazën neutrale | Vetëm vizatimi ynë; **asnjë figurë e re**. Dy figurat e fytyrës së Artës u hoqën para publikimit (poshtë). | 0 skedarë të rinj |
| Portreti i Artës te heroi i Stërvitjes (09.12) | `assets/avatar/arta-portreti.webp` (edhe te bordi, kuadri 44) | Kapur nga **i njëjti model** `arta.glb` me TalkingHead 1.8 (pamja "upper" e intervistës, gjendja "happy", sytë te kamera) në Edge headless, sfond transparent. Asnjë material i ri: vlen licenca e modelit (poshtë). Prerë mbi logon e bluzës, që s'duket. | 29 KB (1089×932, WebP me alfa) |

## Modeli i Artës: çka u vërtetua (30.11)

Pjesët sipas metadatave të `assets/avatar/arta.glb`, të krahasuara vetëm me faqet zyrtare:

| Pjesa | Gjetja |
|---|---|
| Rrobat `female_casualsuit01`, flokët `ponytail01`, sytë `high-poly`, dhëmbët, gjuha | CC0: [MakeHuman system assets](https://static.makehumancommunity.org/assets/assetpacks/makehuman_system_assets.html) |
| `mindfront_eyebrows_02`, `mindfront_eyelashes_02` (Mindfront) | CC0: [eyebrows01](https://static.makehumancommunity.org/assets/assetpacks/eyebrows01.html), [eyelashes01](https://static.makehumancommunity.org/assets/assetpacks/eyelashes01.html) |
| Tekstura e lëkurës `young_lightskinned_female_diffuse2` | **E pavërtetuar.** MakeHuman thotë se asetet bazë, përfshirë lëkurat, janë CC0 ([licenca](https://static.makehumancommunity.org/about/license.html)), por ky emër s'u gjet te asnjë paketë a skedar zyrtar. |
| Logoja mbi bluzë (duket si e MakeHuman) | CC0 s'jep të drejta marke; për logon s'u gjet asnjë rregull. |

Prandaj dy figurat (`dhoma-arta*.webp`) u hoqën nga app-i dhe bordi. **Vetë avatari 3D te intervista përdor të njëjtin
model dhe të njëjtën teksturë** (ishte aty para menysë së re): para publikimit duhet vërtetuar tekstura, p.sh. duke
hapur paketën zyrtare "MakeHuman system assets", ose duke e ndërruar lëkurën me një nga paketat CC0.

Rregullat e sfondit: mesi i qetë (koka dallohet), mjegullim i lehtë me CSS (thellësi fushe), në temën e errët
`brightness(0.42)` (mbrëmje). Kamera te faqja: pamja "upper", `cameraDistance -1.15`, `cameraY -0.07`: sytë rreth një të
tretës nga lart (matur në shfletues mbi kornizën 358×254: 0,31–0,34), koka dhe supet brenda kornizës.

Përditësim 09.12: kontrolli para Google Play (05.12, Manager Log i Karrierës) e gjeti lëkurën te paketa CC0 "MakeHuman
system assets" dhe e quajti avatarin në rregull për Play; mbeti e hapur vetëm logoja mbi bluzë. Prandaj portreti i
Stërvitjes kthehet, i prerë mbi logon. Kujdes: ai kontroll e shënon lëkurën si `young_caucasian_female2`, kurse metadatat
e mësipërme `young_lightskinned_female_diffuse2`; emri duhet përputhur para dyqanit.
