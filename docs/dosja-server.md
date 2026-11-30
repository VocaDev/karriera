# Dosja ime: ndryshimet në server (s'janë aplikuar) · 30.11.2026

App-i (degë `claude/bordi-nata5`) e ka "Dosja ime" dhe "Përgatit dokumentet". Para se të dalë te përdoruesit duhen dy hapa në server.

## 1 · Migrimi
`supabase/migrations/20261130120000_dokumentet.sql` (s'është aplikuar):
- tabela `public.dokumentet` (id, user_id → auth.users **on delete cascade**, lloji, titulli, skedari, formati, madhesia, krijuar_me), RLS vetëm pronari; shtimi vetëm nga `lloji_im() = 'kerkues'`; përditësim vetëm `titulli`, `lloji`.
- bucket privat `dokumentet` (10 MB; PDF, JPEG, PNG, WebP), policy-t select/insert/delete vetëm te dosja `<uid>/`.
- Punëdhënësi, qendra dhe anon: asnjë grant, asnjë policy.

Apliko nga skedari (memo: "Supabase exact-file SQL"): `supabase db query --file supabase/migrations/20261130120000_dokumentet.sql` ose `supabase db push`.

## 2 · `fshi-llogarine`: fshi edhe skedarët e Dosjes
Rreshtat e `dokumentet` ikin vetë kur fshihet përdoruesi (cascade). Skedarët në Storage jo: shto bucket-in.

`supabase/functions/fshi-llogarine/logjika.ts`
```diff
-/** Bucket-et private ku çdo përdorues ka dosjen e vet "<user_id>/…": CV-të dhe fotoja e profilit. */
-export const BUCKETS = ["cv", "fotot"] as const;
+/** Bucket-et private ku çdo përdorues ka dosjen e vet "<user_id>/…": CV-të, fotoja e profilit dhe Dosja ime. */
+export const BUCKETS = ["cv", "fotot", "dokumentet"] as const;
+
+const MESAZHI_I_BUCKETIT: Record<(typeof BUCKETS)[number], string> = {
+  cv: "Llogaria s'u fshi: skedarët e CV-së s'u fshinë. Provo përsëri.",
+  fotot: "Llogaria s'u fshi: fotoja e profilit s'u fshi. Provo përsëri.",
+  dokumentet: "Llogaria s'u fshi: dokumentet e Dosjes s'u fshinë. Provo përsëri.",
+};
```
```diff
     } catch (e) {
       v.shenoGabimin?.(`storage:${bucket}`, e);
-      return gabim(
-        bucket === "cv"
-          ? "Llogaria s'u fshi: skedarët e CV-së s'u fshinë. Provo përsëri."
-          : "Llogaria s'u fshi: fotoja e profilit s'u fshi. Provo përsëri.",
-        500,
-      );
+      return gabim(MESAZHI_I_BUCKETIT[bucket], 500);
     }
```

`supabase/functions/fshi-llogarine/index.ts` (bucket-i që s'ekziston ende s'është gabim, si `fotot`):
```diff
-      if (error && bucket === "fotot" && /not.?found/i.test(error.message ?? "")) return [];
+      if (error && (bucket === "fotot" || bucket === "dokumentet") && /not.?found/i.test(error.message ?? "")) return [];
```

`supabase/functions/fshi-llogarine/fshi-llogarine.test.ts`
```diff
-const DISKU = [`cv:${UNE}/a.pdf`, `cv:${TJETRI}/b.pdf`, `fotot:${UNE}/p.jpg`, `fotot:${TJETRI}/q.jpg`];
+const DISKU = [
+  `cv:${UNE}/a.pdf`, `cv:${TJETRI}/b.pdf`, `fotot:${UNE}/p.jpg`, `fotot:${TJETRI}/q.jpg`,
+  `dokumentet:${UNE}/d.pdf`, `dokumentet:${TJETRI}/e.pdf`,
+];
```
```diff
-  barazo([...b.disku], [`cv:${TJETRI}/b.pdf`, `fotot:${TJETRI}/q.jpg`]);
+  barazo([...b.disku], [`cv:${TJETRI}/b.pdf`, `fotot:${TJETRI}/q.jpg`, `dokumentet:${TJETRI}/e.pdf`]);
```
```diff
-  barazo(BUCKETS, ["cv", "fotot"]);
+  barazo(BUCKETS, ["cv", "fotot", "dokumentet"]);
```
Pastaj `deno test` (npm run test:deno) dhe deploy i `fshi-llogarine`.

**Radha e daljes:** migrimi → deploy `fshi-llogarine` → app-i. Pa migrimin, "Dosja ime" tregon "Dosja s'u lexua" (tabela mungon), jo crash.
