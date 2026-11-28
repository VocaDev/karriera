-- DEMO · Pastrimi i supabase/sql/demo-qendra.sql: heq VETËM të dhënat që krijoi ai, asgjë tjetër.
-- Ekzekutohet në SQL Editor (si postgres). Mund të ekzekutohet disa herë. Shih docs/demo-qendra.md.
--
--   1. Llogaritë demo-student-NN@karriera.test dhe demo-kompania-N@karriera.test (vetëm ky format i saktë).
--      Fshirja e tyre heq në kaskadë profilet, gatishmërinë, intervistat, anëtarësitë te qendra, organizatat e kompanive
--      demo, pozitat e tyre, partneritetet dhe çdo ftesë/bisedë që lidhet me to.
--   2. Shenja demo e qendrës (llogarite_demo, burimi 'demo-qendra.sql'). Profili i qendrës demo: nëse e krijoi seed-i, fshihet (bashkë me rekomandimet që i dërgove gjatë provës);
--      nëse seed-i vetëm e verifikoi, kthehet i paverifikuar. Një profil që s'e preku seed-i mbetet siç është.

begin;

delete from auth.users
where email ~ '^demo-student-[0-9]{2}@karriera\.test$'
   or email ~ '^demo-kompania-[0-9]@karriera\.test$';

-- Shenja "demo" e qendrës (llogarite_demo); llogaritë demo të shtuara me dorë (burimi 'dore') mbeten.
delete from public.llogarite_demo where burimi = 'demo-qendra.sql';

delete from public.organizatat
where lloji = 'qender' and shenimi_ekipit = 'demo-qendra.sql: krijuar nga seed-i';

update public.organizatat
set verifikuar = false, verifikuar_me = null, shenimi_ekipit = null, ndryshuar_me = now()
where lloji = 'qender' and shenimi_ekipit = 'demo-qendra.sql: verifikuar nga seed-i';

-- Kontroll: s'duhet të mbetet asgjë demo.
do $$
begin
  if exists (select 1 from auth.users
             where email ~ '^demo-student-[0-9]{2}@karriera\.test$' or email ~ '^demo-kompania-[0-9]@karriera\.test$')
     or exists (select 1 from public.organizatat where shenimi_ekipit like 'demo-qendra.sql%')
     or exists (select 1 from public.gatishmeria where modeli = 'demo')
     or exists (select 1 from public.punet where demo)
     or exists (select 1 from public.llogarite_demo where burimi = 'demo-qendra.sql') then
    raise exception 'Pastrimi s''u krye plotësisht: mbetën të dhëna demo.';
  end if;
  raise notice 'OK: të dhënat demo të qendrës u hoqën.';
end $$;

commit;
