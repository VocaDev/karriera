-- Diagnostika e zërit të intervistës (Genti, 30.11: "zëri është e gjithë pika e app-it"): app-i dërgon ngjarje pa
-- përmbajtje kur zëri dështon në telefona të vërtetë, që të shihet nga DB-ja çka prishet pa e pyetur përdoruesin.
--   zeri_tts_deshtoi       zëri i Artës s'u luajt (Gemini dhe/ose rezerva e telefonit)
--   zeri_regjistrimi_bosh  mikrofoni s'dha zë (skedar bosh) ose regjistrimi s'u ruajt
--   zeri_ngarkimi_deshtoi  përgjigjja me zë s'u dërgua te serveri
--   zeri_pa_ze             serveri ose matja në telefon s'dëgjoi zë
-- te_dhena: vetëm çelësat ekzistues (burimi = kodi i shkurtër i shkakut, menyra = ios|android). Asnjë audio, asnjë tekst.

alter table public.ngjarjet drop constraint if exists ngjarjet_emri_check;
alter table public.ngjarjet add constraint ngjarjet_emri_check check (emri in (
  -- nga app-i (src/lib/analitika-radha.ts)
  'app_hapur', 'ekrani', 'cv_ngarkuar', 'puna_ruajtur', 'puna_shtuar',
  'zeri_tts_deshtoi', 'zeri_regjistrimi_bosh', 'zeri_ngarkimi_deshtoi', 'zeri_pa_ze',
  -- nga Edge Functions
  'cv_analizuar', 'gati_llogaritur', 'intervista_nisur', 'intervista_perfunduar'
));

drop policy if exists "ngjarjet_shto_te_miat" on public.ngjarjet;
create policy "ngjarjet_shto_te_miat" on public.ngjarjet
  for insert to authenticated
  with check (
    user_id = auth.uid()
    and emri in (
      'app_hapur', 'ekrani', 'cv_ngarkuar', 'puna_ruajtur', 'puna_shtuar',
      'zeri_tts_deshtoi', 'zeri_regjistrimi_bosh', 'zeri_ngarkimi_deshtoi', 'zeri_pa_ze'
    )
  );

notify pgrst, 'reload schema';
