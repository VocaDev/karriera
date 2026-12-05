# Integrimi 05.12: lista për go-live

Dega `claude/integrimi-0512` (nga `origin/main` 2be22c8) bashkon gjashtë degë: `codex/fixes-0512`, `codex/ligjore-0512`, `claude/qa-sweep-0512`, `claude/rolet-0512`, `claude/intervista-njerezore-0512`, `claude/kreu-raporto-0512` (vetëm Raporto; Kreu mbetet si sot).

Bëje vetëm me "po"-në e Gentit, në këtë rend: **PR → merge → migrimet → funksionet → EAS Update**. App-i i ri pret tabelën `raportimet_ai` dhe RPC-të e reja të roleve, prandaj migrimet shkojnë para EAS Update.

## 1. Migrimet (projekti `karriera`, `mlnfamjdkmyszvxxhddr`), në këtë rend

Mos përdor `supabase db push`: versionet live s'përputhen me emrat e skedarëve dhe do të aplikonte edhe migrime që qëllimisht s'janë aplikuar. Ekzekuto secilin skedar ashtu siç është (SQL Editor ose `supabase db query --linked -f <rruga absolute>`), pastaj shtoje te `supabase_migrations.schema_migrations`.

| # | Skedari | Varet nga | Testi |
|---|---|---|---|
| 1 | `supabase/migrations/20261205100000_rolet_0512.sql` | `ftesat`, `qendra`, `meso` (live) | blloku `TESTI` në fund të skedarit |
| 2 | `supabase/migrations/20261205110000_raportimet_ai.sql` | asgjë e re | pyetjet më poshtë |
| 3 | `supabase/migrations/20261205120000_indekset_fk.sql` | vetëm tabela që ekzistojnë live | pyetja më poshtë |

**Testi 1 (rolet_0512).** Kopjo bllokun `/* TESTI … */` nga fundi i skedarit (pa shenjat e komentit) dhe ekzekutoje si `postgres`. Ai hapet me `begin;` dhe mbyllet me `rollback;`. Sukses = vetëm `NOTICE: OK`; çdo dështim ndalon me `TESTI DËSHTOI: …`.

**Testi 2 (raportimet_ai).** Skedari s'ka bllok testi; pas aplikimit:

```sql
select relrowsecurity from pg_class where oid = 'public.raportimet_ai'::regclass;          -- true
select policyname, cmd from pg_policies where tablename = 'raportimet_ai' order by 1;       -- raportimet_ai_lexo_own (SELECT), raportimet_ai_shto_own (INSERT), asgjë tjetër
select has_table_privilege('anon', 'public.raportimet_ai', 'select');                        -- false
select has_table_privilege('authenticated', 'public.raportimet_ai', 'update');               -- false
select has_function_privilege('anon', 'public.raportimet_ai_sot()', 'execute');              -- false
```

**Testi 3 (indekset_fk).** Pas aplikimit, advisor-i "unindexed_foreign_keys" duhet të mos tregojë më 20 çelësat; ose:

```sql
select count(*) from pg_indexes where schemaname = 'public' and indexname in (
  'bllokimet_punedhenesi_id_idx','cv_reviews_cv_id_user_id_idx','cv_reviews_user_id_idx','cvs_user_id_idx',
  'ftesat_puna_id_idx','gatishmeria_cv_id_idx','gatishmeria_intervista_id_user_id_idx','gatishmeria_puna_id_idx',
  'intervista_kthesat_intervista_id_user_id_idx','intervista_kthesat_user_id_idx','intervista_zeri_intervista_id_user_id_idx',
  'intervistat_cv_id_idx','intervistat_puna_id_idx','njoftimet_ftesa_id_idx','njoftimet_puna_id_idx',
  'njoftimet_e_derguara_ftesa_id_idx','partneritetet_organizata_id_idx','punet_e_ruajtura_puna_id_idx',
  'raportimet_ftesa_id_idx','raportimet_raportues_id_idx');                                   -- 20
```

## 2. Funksionet (Edge Functions)

Vetëm këto katër ndryshuan (`_shared/intervista-ai.ts`, `_shared/intervista-kthesa.ts`, dhe vetë `intervista-nis`, `intervista-raporti`). Live, të gjitha funksionet kanë `verify_jwt: false` (kontrolluar 05.12 me `list_edge_functions`), prandaj:

```powershell
foreach ($f in "intervista-nis","intervista-kthesa","intervista-zeri","intervista-raporti") { npx supabase functions deploy $f --project-ref mlnfamjdkmyszvxxhddr --no-verify-jwt }
```

Asnjë sekret i ri. Kontrata me app-in s'ndryshon (`{fund, kthesa, nr_pyetjeve, min, max}`), kështu që funksionet mund të shkojnë edhe para EAS Update.

## 3. EAS Update (Expo Go, kanali `preview`)

Nga një dosje me `node_modules` të vërtetë (jo junction) dhe pa `EXPO_PUBLIC_QUICK_LOGIN`:

```powershell
npx eas-cli update --branch preview --environment preview --message "05.12: Raporto, rolet, intervista më njerëzore, rregullime"
```

## 4. Pas go-live

- Raporto: hap rezultatet e një interviste → "Raporto" → dërgo; rreshti del te `raportimet_ai` (Table Editor).
- Punëdhënësi: Kompania → "Fshije llogarinë" duket poshtë "Dil" (mos e shtyp në llogarinë e vërtetë).
- Qendra: Paneli → "Ku ngecin studentët".
- Intervista: një intervistë e shkurtër në telefon; hapja sipas orës dhe "A keni pyetje për ne?".

## Kontrollet në degë (05.12)

`npx tsc --noEmit` 0 · `npx expo lint --no-cache` 0 · `npm run test:node` 402/402 · `npm run test:deno` 248/248 · `npx expo-doctor` 18/20 (të njohurat: `expo-asset` peer, 24 paketa të vjetra). Web me Supabase të rremë: rezultatet me Raporto, Kompania me "Fshije llogarinë", paneli i qendrës me "Ku ngecin studentët".
