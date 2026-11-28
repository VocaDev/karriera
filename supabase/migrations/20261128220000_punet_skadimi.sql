-- 28.11 · Shpalljet e vjetra dhe të mbyllura dalin vetë nga app-i (kërkesa e Gentit: "old, closed listings ... need to
-- be removed from our App too"). NUK është aplikuar. Aplikohet PARA deploy-it të funksionit "portalet" të ri
-- (funksioni thërret public.portalet_pas_leximit dhe shkruan portali = 'telegrafi' / 'aprk').
-- Mund të ekzekutohet disa herë (idempotent).
--
-- 1. Dy burime të reja: Telegrafi Jobs dhe APRK (docs/burimet-e-puneve.md).
-- 2. mungon_here: sa lexime radhazi të portalit s'e treguan shpalljen. 3 = e mbyllur.
--    linku_kontrolluar_me: hera e fundit që funksioni e provoi linkun (404/410 = e mbyllur).
-- 3. public.portalet_pas_leximit(...): e thërret funksioni "portalet" (çelësi sekret) pas çdo portali të lexuar pa gabim.
-- 4. public.pastro_punet(): çdo ditë 05:30 UTC (pas importit 05:00–05:16):
--    a) afati kaloi → aktive = false;
--    b) shpallje portali joaktive që s'janë parë 60 ditë fshihen, VETËM kur s'i referon asgjë:
--       ⭐ (punet_e_ruajtura), "A jam gati?" (gatishmeria: ON DELETE CASCADE do t'i fshinte rezultatet!) dhe intervistat.
--       Ato mbeten joaktive dhe app-i i tregon "Mbyllur" te ai përdorues.
--    Rreshtat "perdoruesi" (punëdhënësi, linqet private) dhe "seed" s'preken kurrë.
--    KUJDES: një tabelë e re me puna_id → punet duhet shtuar te "not exists". Versioni i fundit i pastro_punet() (me
--    "ftesat") është te 20261129110000_ftesat.sql, pjesa 13.
--
-- Kontrolli pas aplikimit:
--   select public.pastro_punet();   -- kthen {"skaduar": n, "fshire": n}
--   select jobname, schedule, command from cron.job order by jobname;
--   select status, return_message, start_time from cron.job_run_details where command like '%pastro_punet%'
--     order by start_time desc limit 5;
-- Ndalimi: select cron.unschedule('punet-pastrimi');

create extension if not exists pg_cron with schema pg_catalog;

-- 1. Vlerat e "portali" (kontrolli i 20261118100000_punet_e_mia.sql, me dy burimet e reja).
alter table public.punet drop constraint if exists punet_portali_vlera_check;
alter table public.punet
  add constraint punet_portali_vlera_check
  check (portali is null or portali in ('kosovajob', 'portalpune', 'ofertapune', 'telegrafi', 'aprk')) not valid;
alter table public.punet validate constraint punet_portali_vlera_check;

-- 2. Gjurmimi i mungesave dhe i linqeve.
alter table public.punet
  add column if not exists mungon_here          smallint not null default 0 check (mungon_here between 0 and 100),
  add column if not exists linku_kontrolluar_me timestamptz;

create index if not exists punet_portali_aktive_idx on public.punet (portali, aktive) where burimi = 'portal';

-- 3. Pas leximit të një portali. p_te_para = çdo id ("<portali>-<id>") që lista e sotme e tregoi.
--    Mbrojtja: nëse lista ka më pak se 30% të shpalljeve aktive (faqe e prishur ose e ndryshuar), mungesat s'numërohen.
create or replace function public.portalet_pas_leximit(p_portali text, p_te_para text[], p_dita date default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_dita        date := coalesce(p_dita, (now() at time zone 'Europe/Belgrade')::date);
  v_aktive      integer;
  v_rifreskuar  integer := 0;
  v_munguan     integer := 0;
  v_mbyllur     integer := 0;
  v_mbrojtur    boolean := false;
begin
  if p_portali is null or p_te_para is null then
    raise exception 'portalet_pas_leximit: mungon portali ose lista';
  end if;

  -- Të parat sot: rifreskohen. Një shpallje që u kthye te lista hapet sërish (përveç kur afati ka kaluar).
  update public.punet
     set pare_me = now(), mungon_here = 0, aktive = (afati is null or afati >= v_dita)
   where burimi = 'portal' and portali = p_portali and id = any (p_te_para);
  get diagnostics v_rifreskuar = row_count;

  select count(*) into v_aktive
    from public.punet
   where burimi = 'portal' and portali = p_portali and aktive;

  if v_aktive >= 10 and cardinality(p_te_para) * 10 < v_aktive * 3 then
    v_mbrojtur := true;
  else
    update public.punet
       set mungon_here = least(mungon_here + 1, 100)
     where burimi = 'portal' and portali = p_portali and aktive and not (id = any (p_te_para));
    get diagnostics v_munguan = row_count;
  end if;

  update public.punet
     set aktive = false
   where burimi = 'portal' and portali = p_portali and aktive and (mungon_here >= 3 or afati < v_dita);
  get diagnostics v_mbyllur = row_count;

  return jsonb_build_object('rifreskuar', v_rifreskuar, 'munguan', v_munguan, 'mbyllur', v_mbyllur, 'mbrojtur', v_mbrojtur);
end;
$$;

revoke execute on function public.portalet_pas_leximit(text, text[], date) from public, anon, authenticated;
grant execute on function public.portalet_pas_leximit(text, text[], date) to service_role;

-- 4. Pastrimi ditor.
create or replace function public.pastro_punet()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_sot      date := (now() at time zone 'Europe/Belgrade')::date;
  v_skaduar  integer := 0;
  v_fshire   integer := 0;
begin
  update public.punet
     set aktive = false
   where burimi = 'portal' and aktive and afati < v_sot;
  get diagnostics v_skaduar = row_count;

  delete from public.punet p
   where p.burimi = 'portal'
     and not p.aktive
     and coalesce(p.pare_me, p.krijuar_me) < now() - interval '60 days'
     and not exists (select 1 from public.punet_e_ruajtura r where r.puna_id = p.id)
     and not exists (select 1 from public.gatishmeria g where g.puna_id = p.id)
     and not exists (select 1 from public.intervistat i where i.puna_id = p.id);
  get diagnostics v_fshire = row_count;

  return jsonb_build_object('skaduar', v_skaduar, 'fshire', v_fshire);
end;
$$;

revoke execute on function public.pastro_punet() from public, anon, authenticated;

-- I njëjti emër = i njëjti job: riekzekutimi i migrimit s'krijon dyfishim.
select cron.schedule('punet-pastrimi', '30 5 * * *', $$ select public.pastro_punet() $$);

notify pgrst, 'reload schema';
