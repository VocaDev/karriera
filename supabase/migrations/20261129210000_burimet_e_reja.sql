-- 29.11 · Më shumë shpallje, të ligjshme: ATS-të e firmave që punësojnë në Kosovë (Greenhouse, Lever, Workable,
-- Personio), OSCE (Misioni në Kosovë), Jobicy dhe Himalayas (remote, të hapura për Kosovën), Bundesagentur (Gjermani,
-- vetëm vende fillestare), konkursi.rks-gov.net (administrata qendrore) dhe ReliefWeb (OKB/OJQ, pret appname-in).
-- NUK është aplikuar. Pas 20261129200000 dhe PARA deploy-it të funksionit "portalet" të degës claude/portalet-fix-2911.
-- Mund të ekzekutohet disa herë. Hollësitë: docs/burimet-e-puneve.md.
--
-- Kontrolli:
--   select * from public.burimet order by emri;
--   select * from public.burimet_ats order by platforma, slug;
--   select jobname, schedule from cron.job where jobname like 'portalet-%' order by schedule;
-- Ndalimi i një burimi pa kod (kill switch): update public.burimet set aktive = false where emri = 'bundesagentur';

create extension if not exists pg_cron with schema pg_catalog;

-- 1. Burimet e reja te "portali".
alter table public.punet drop constraint if exists punet_portali_vlera_check;
alter table public.punet
  add constraint punet_portali_vlera_check check (
    portali is null or portali in (
      'kosovajob', 'portalpune', 'ofertapune', 'telegrafi', 'aprk',
      'ats', 'osce', 'jobicy', 'himalayas', 'bundesagentur', 'konkursi', 'reliefweb'
    )
  ) not valid;
alter table public.punet validate constraint punet_portali_vlera_check;

-- 2. Atribuimi dhe vendi.
--    source_url:  faqja e shpalljes te burimi (Jobicy / Himalayas e kërkojnë linkun e drejtpërdrejtë).
--    attribution: teksti i kredisë që app-i e tregon te detajet ("Burimi: Jobicy").
--    remote:      punë nga distanca (Jobicy, Himalayas, ATS remote-Europë).
--    vendi:       shteti kur s'është Kosova ("Gjermani" te Bundesagentur); null = Kosovë.
alter table public.punet
  add column if not exists source_url  text check (source_url is null or (source_url ~ '^https://' and char_length(source_url) <= 500)),
  add column if not exists attribution text check (attribution is null or char_length(attribution) between 2 and 120),
  add column if not exists remote      boolean not null default false,
  add column if not exists vendi       text check (vendi is null or char_length(vendi) between 2 and 40);

-- Mysafiri (anon) i lexon edhe këto (grant-i i kolonave i 20261125120000_punet_mysafiri.sql).
grant select (source_url, attribution, remote, vendi) on public.punet to anon;

-- 3. Konfigurimi i burimeve: kill switch dhe kufiri, pa deploy. Vetëm funksioni (çelësi sekret) i lexon.
create table if not exists public.burimet (
  emri       text primary key check (emri ~ '^[a-z]{2,20}$'),
  aktive     boolean not null default true,
  kufiri     integer check (kufiri is null or kufiri between 1 and 1000),
  shenim     text check (shenim is null or char_length(shenim) <= 300),
  ndryshuar  timestamptz not null default now()
);
alter table public.burimet enable row level security;
revoke all on public.burimet from public, anon, authenticated;

insert into public.burimet (emri, aktive, kufiri, shenim) values
  ('kosovajob', true, null, 'robots.txt lejon'),
  ('telegrafi', true, null, 'robots.txt lejon, sitemap'),
  ('aprk', true, null, 'JSON publik i agjencisë'),
  ('ats', true, null, 'tabelat publike të firmave te burimet_ats'),
  ('osce', true, 10, 'vetëm /latest-jobs; kërkimi u kthen 403 botëve'),
  ('jobicy', true, 100, 'API publik; kredi + linku origjinal'),
  ('himalayas', true, 200, 'API publik; kredi + applicationLink'),
  ('bundesagentur', true, 200, 'kushtet s''janë publike: vëllim i vogël; fike këtu nëse kërkohet'),
  ('konkursi', true, 300, 'JSON publik i HRMIS-it, pa hyrje'),
  ('reliefweb', true, 100, 'kërkon RELIEFWEB_APPNAME; pa të anashkalohet')
on conflict (emri) do nothing;

-- 4. Tabelat e punëve (ATS) të firmave: shtohen pa kod. Vetëm ato që u verifikuan me punë në Kosovë janë aktive.
create table if not exists public.burimet_ats (
  id         bigint generated always as identity primary key,
  platforma  text not null check (platforma in ('greenhouse', 'lever', 'workable', 'personio')),
  slug       text not null check (slug ~ '^[a-z0-9][a-z0-9-]{0,62}$'),
  kompania   text not null check (char_length(kompania) between 2 and 80),
  -- Lever ka dy servera; null = api.lever.co, 'eu' = api.eu.lever.co.
  rajoni     text check (rajoni is null or rajoni = 'eu'),
  aktive     boolean not null default true,
  shenim     text check (shenim is null or char_length(shenim) <= 300),
  unique (platforma, slug)
);
alter table public.burimet_ats enable row level security;
revoke all on public.burimet_ats from public, anon, authenticated;

insert into public.burimet_ats (platforma, slug, kompania, aktive, shenim) values
  ('greenhouse', 'inspire11', 'Inspire11', true, '29.11: 1 punë në Prishtinë (Inspire11 sh.p.k.)'),
  ('greenhouse', 'wolt', 'Wolt', false, 'ka punësuar në Prishtinë; 29.11 asnjë punë në Kosovë: aktivizoje kur ka')
on conflict (platforma, slug) do nothing;

-- 5. Pastrimi: Bundesagentur lexohet vetëm pjesërisht (200 më të rejat nga mijëra), ndaj "mungon te lista" s'do të thotë
--    "u mbyll". Ato punë mbyllen kur s'janë parë 21 ditë. Pjesa tjetër e funksionit është ajo e 20261129110000_ftesat.sql.
create or replace function public.pastro_punet()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_sot      date := (now() at time zone 'Europe/Belgrade')::date;
  v_skaduar  integer := 0;
  v_vjeteruar integer := 0;
  v_fshire   integer := 0;
begin
  update public.punet
     set aktive = false
   where burimi = 'portal' and aktive and afati < v_sot;
  get diagnostics v_skaduar = row_count;

  update public.punet
     set aktive = false
   where burimi = 'portal' and aktive and portali = 'bundesagentur'
     and coalesce(pare_me, krijuar_me) < now() - interval '21 days';
  get diagnostics v_vjeteruar = row_count;

  delete from public.punet p
   where p.burimi = 'portal'
     and not p.aktive
     and coalesce(p.pare_me, p.krijuar_me) < now() - interval '60 days'
     and not exists (select 1 from public.punet_e_ruajtura r where r.puna_id = p.id)
     and not exists (select 1 from public.gatishmeria g where g.puna_id = p.id)
     and not exists (select 1 from public.intervistat i where i.puna_id = p.id)
     and not exists (select 1 from public.ftesat f where f.puna_id = p.id);
  get diagnostics v_fshire = row_count;

  return jsonb_build_object('skaduar', v_skaduar, 'vjeteruar', v_vjeteruar, 'fshire', v_fshire);
end;
$$;
revoke execute on function public.pastro_punet() from public, anon, authenticated;

-- 6. Orari: rreth 03:00 UTC, 8 minuta larg (funksioni ka 150 s; OSCE pret 10 s mes faqeve).
select cron.schedule('portalet-ats', '40 2 * * *', $$ select public.thirr_portalet('ats') $$);
select cron.schedule('portalet-osce', '48 2 * * *', $$ select public.thirr_portalet('osce') $$);
select cron.schedule('portalet-jobicy', '56 2 * * *', $$ select public.thirr_portalet('jobicy') $$);
select cron.schedule('portalet-himalayas', '4 3 * * *', $$ select public.thirr_portalet('himalayas') $$);
select cron.schedule('portalet-konkursi', '12 3 * * *', $$ select public.thirr_portalet('konkursi') $$);
select cron.schedule('portalet-bundesagentur', '20 3 * * *', $$ select public.thirr_portalet('bundesagentur') $$);
select cron.schedule('portalet-reliefweb', '28 3 * * *', $$ select public.thirr_portalet('reliefweb') $$);

notify pgrst, 'reload schema';
