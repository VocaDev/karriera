# Fshirja e llogarisë

## Çka bën

| Kush | Ku | Çka fshihet |
|---|---|---|
| Kërkuesi | Profili → Cilësimet → "Fshije llogarinë" | llogaria dhe çdo rresht i saj, PDF-të te bucket-i `cv` |
| Punëdhënësi, qendra | Profili → "Fshije llogarinë" | llogaria dhe shpalljet e veta |
| Vetëm CV-ja | CV-ja ime → ikona e koshit te versioni | PDF-ja, rreshti dhe analizat e tij |

App-i thërret Edge Function `fshi-llogarine` (`supabase/functions/fshi-llogarine/`). Id-ja që fshihet vjen vetëm nga
sesioni i verifikuar. Skedarët fshihen para përdoruesit; nëse dështojnë, llogaria mbetet dhe provohet sërish.

## Rishikimi i të dhënave dhe i RLS-it (nga migrimet te repo-ja, jo nga baza live)

- Çdo tabelë me të dhëna përdoruesi ka `references auth.users(id) on delete cascade`: `profiles`, `punet.pronari_id`,
  `punet_e_ruajtura`, `cvs`, `cv_reviews`, `cv_ai_thirrjet`, `gatishmeria`, `gati_thirrjet`, `intervistat`,
  `intervista_kthesat`, `intervista_zeri`, `dukshmeria`, `ngjarjet`. Prandaj s'ka migrim të ri për fshirjen.
- `zeri_kesh` mban vetëm audio të teksteve fikse (pa përdorues).
- Storage: vetëm bucket-i `cv`, rrugët `{user_id}/…`. Cascade-i s'i prek skedarët, ndaj i fshin funksioni.
- Fshirja e CV-së nga app-i mbështetet te policy-t ekzistuese `cvs_fshi_own` dhe `cv_storage_fshi_own` (vetëm pronari).
- **Pasojë për të tjerët:** kur fshihet një punëdhënës, fshihen shpalljet e tij, dhe me to ⭐ dhe "A jam gati?" e
  kërkuesve për ato shpallje (`on delete cascade` mbi `punet`). Intervistat mbeten (`puna_id` bëhet null).

## Para se të punojë (me OK-në e Gentit)

1. `supabase functions deploy fshi-llogarine --no-verify-jwt` (funksioni e verifikon vetë thirrësin).
2. Para deploy-t, vendos sekretin `LLOGARI_TE_MBROJTURA` me email-at e llogarive demo (me presje), që testimi i
   butonit të mos fshijë llogaritë e demos.
3. Derisa funksioni s'është vendosur, app-i thotë: "Fshirja e llogarisë s'është e gatshme ende."

## Çka kërkon ende Google Play

Përveç butonit në app, Play Console kërkon një **faqe web** ku përdoruesi mund të kërkojë fshirjen pa e instaluar
app-in, dhe linkun e saj te formulari "Data safety". Ajo faqe s'është ndërtuar.
