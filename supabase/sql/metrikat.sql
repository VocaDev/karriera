-- Metrikat e përdorimit real (WP19 + J12 · 23.12): pyetja e ruajtur për dëshminë 09–23.12.
-- Ekzekutohet në Supabase → SQL Editor (si postgres: lexon gjithçka, edhe ngjarjet që app-i s'i lexon dot).
-- Vetëm lexim. Asnjë kolonë me përmbajtje private s'del: vetëm numra për ditë.
--
-- Burimet: ngjarjet (WP19, migrimi 20261128100000), intervistat, gatishmeria, cvs. Aktiv = llogari që në atë ditë
-- ka të paktën një ngjarje, intervistë, kontroll gatishmërie ose CV. Kështu numrat qëndrojnë edhe për ditët
-- para se analitika të ishte live. Dita sipas orës së Kosovës (Europe/Belgrade).
--
-- Llogaritë e ekipit (Genti, Edoniku, llogaritë e provës) hiqen te `ekipi`: shto email-et para 09.12.
-- Periudha: ndrysho dy datat te `ditet` (p.sh. për një provë sot).


-- ============================================================
-- 1 · Për çdo ditë: përdorues aktivë, intervista të mbyllura, ndryshimi mesatar i gatishmërisë
-- ============================================================
with
ekipi as (
  select id from auth.users where email = any (array[
    -- 'email@shembull.com'
  ]::text[])
),
ditet as (
  select d::date as dita from generate_series('2026-12-09'::date, '2026-12-23'::date, interval '1 day') d
),
aktiviteti as (
  select user_id, (krijuar_me at time zone 'Europe/Belgrade')::date as dita from public.ngjarjet
  union
  select user_id, (krijuar_me at time zone 'Europe/Belgrade')::date from public.intervistat
  union
  select user_id, (krijuar_me at time zone 'Europe/Belgrade')::date from public.gatishmeria
  union
  select user_id, (krijuar_me at time zone 'Europe/Belgrade')::date from public.cvs
),
aktive as (
  select a.dita,
         count(distinct a.user_id) as perdorues_aktive,
         count(distinct a.user_id) filter (where p.lloji = 'kerkues') as kerkues_aktive
  from aktiviteti a
  left join public.profiles p on p.id = a.user_id
  where a.user_id not in (select id from ekipi)
  group by a.dita
),
intervista as (
  select (perfunduar_me at time zone 'Europe/Belgrade')::date as dita, count(*) as intervista_te_mbyllura
  from public.intervistat
  where gjendja = 'perfunduar' and perfunduar_me is not null
    and user_id not in (select id from ekipi)
  group by 1
),
-- Ndryshimi = përqindja e re − përqindja e mëparshme e të njëjtit përdorues për të njëjtën punë (cv ose intervistë).
gatishmeria as (
  select user_id, krijuar_me,
         perqindja - lag(perqindja) over (partition by user_id, puna_id order by krijuar_me) as ndryshimi
  from public.gatishmeria
  where user_id not in (select id from ekipi)
),
ndryshimi as (
  select (krijuar_me at time zone 'Europe/Belgrade')::date as dita,
         round(avg(ndryshimi), 1) as ndryshimi_mes_gatishmerise,
         count(*) as rikontrolle
  from gatishmeria
  where ndryshimi is not null
  group by 1
)
select d.dita,
       coalesce(a.perdorues_aktive, 0)       as perdorues_aktive,
       coalesce(a.kerkues_aktive, 0)         as kerkues_aktive,
       coalesce(i.intervista_te_mbyllura, 0) as intervista_te_mbyllura,
       n.ndryshimi_mes_gatishmerise,          -- null = s'pati rikontroll atë ditë
       coalesce(n.rikontrolle, 0)            as rikontrolle
from ditet d
left join aktive a      on a.dita = d.dita
left join intervista i  on i.dita = d.dita
left join ndryshimi n   on n.dita = d.dita
order by d.dita;


-- ============================================================
-- 2 · Numri i çdo ngjarjeje sipas ditës (WP19 "gati kur"; edhe për provën e parë pas migrimit)
-- ============================================================
select (krijuar_me at time zone 'Europe/Belgrade')::date as dita,
       emri,
       count(*)                as sa,
       count(distinct user_id) as perdorues
from public.ngjarjet
where krijuar_me >= '2026-12-09 00:00 Europe/Belgrade'
  and krijuar_me <  '2026-12-24 00:00 Europe/Belgrade'
group by 1, 2
order by 1, 2;


-- ============================================================
-- 3 · Gjithë periudha 09–23.12 (për slajdin): sa studentë, sa intervista, si lëvizi gatishmëria
--     Lëvizja = e fundit − e para për çdo (përdorues, punë) me ≥ 2 kontrolle në periudhë.
-- ============================================================
with
ekipi as (
  select id from auth.users where email = any (array[
    -- 'email@shembull.com'
  ]::text[])
),
periudha as (
  select '2026-12-09 00:00 Europe/Belgrade'::timestamptz as nga, '2026-12-24 00:00 Europe/Belgrade'::timestamptz as deri
),
gat as (
  select g.user_id, g.puna_id,
         (array_agg(g.perqindja order by g.krijuar_me desc))[1] - (array_agg(g.perqindja order by g.krijuar_me))[1] as levizja
  from public.gatishmeria g, periudha
  where g.krijuar_me >= periudha.nga and g.krijuar_me < periudha.deri
    and g.user_id not in (select id from ekipi)
  group by g.user_id, g.puna_id
  having count(*) >= 2
)
select
  (select count(distinct n.user_id) from public.ngjarjet n join public.profiles p on p.id = n.user_id, periudha
     where p.lloji = 'kerkues' and n.krijuar_me >= periudha.nga and n.krijuar_me < periudha.deri
       and n.user_id not in (select id from ekipi))                                         as kerkues_me_ngjarje,
  (select count(*) from public.intervistat i, periudha
     where i.gjendja = 'perfunduar' and i.perfunduar_me >= periudha.nga and i.perfunduar_me < periudha.deri
       and i.user_id not in (select id from ekipi))                                         as intervista_te_mbyllura,
  (select count(*) from gat)                                                                as pune_te_rikontrolluara,
  (select round(avg(levizja), 1) from gat)                                                  as levizja_mes_e_gatishmerise;
