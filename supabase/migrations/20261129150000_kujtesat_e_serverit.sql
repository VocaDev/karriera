-- 29.11 · Kujtesat e serverit (lista UX e miratuar, #5): afatet e punëve të ruajtura dhe përmbledhja e javës.
-- NUK është aplikuar. RENDI: pas 20261129140000_njoftimet.sql (njoftimet, thirr_njoftimin). Mund të ekzekutohet disa herë.
--
-- Zilja (njoftimet) shkruhet GJITHMONË. Push-i:
--   - vetëm me pajisje aktive (opt-out: pajisjet.njoftimet_aktive), si çdo push;
--   - me KUFIRIN JAVOR: maksimumi 2 push në 7 ditë për përdorues nga "punet", "afati" dhe "java" bashkë. E zbaton
--     dergo-njoftim (dergimi.ts, zbatoKufirin) dhe e numëron te njoftimet_e_derguara. Ftesat dhe mesazhet s'numërohen.
-- Teksti i push-it është fiks pa të dhëna personale; rreshti i ziles s'ka as titullin e punës (lidhja çon te puna).
--
-- Oraret (UTC; Kosova = UTC+1 në dimër, +2 në verë):
--   njoftimet-afatet  07:00 çdo ditë     → 08:00 në Kosovë
--   njoftimet-java    18:00 të dielën    → 19:00 në Kosovë, të dielën mbrëma


-- ============================================================
-- 1 · Afatet e punëve të ruajtura: 2 ditë para afatit dhe ditën e fundit
-- ============================================================
create unique index if not exists njoftimet_afati_nje_ne_dite on public.njoftimet (user_id, puna_id, dita) where lloji = 'afati';

create or replace function public.njofto_afatet()
returns integer
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_sot date := (now() at time zone 'Europe/Belgrade')::date;   -- dita e Kosovës, si afati i shpalljes
  v_ids uuid[];
  v_i integer := 1;
begin
  with afatet as (
    select r.pronari_id as user_id, p.id as puna_id, (p.afati - v_sot) as dite
    from public.punet_e_ruajtura r
    join public.punet p on p.id = r.puna_id
    where p.aktive and p.afati in (v_sot, v_sot + 2)
  ),
  te_rinj as (
    insert into public.njoftimet (user_id, lloji, titulli, teksti, lidhja, puna_id)
    select a.user_id, 'afati',
           case when a.dite = 0 then 'Afati mbyllet sot' else 'Afati mbyllet pas 2 ditësh' end,
           case when a.dite = 0 then 'Një punë që ke ruajtur mbyllet sot.'
                else 'Një punë që ke ruajtur mbyllet pas 2 ditësh.' end,
           case when a.puna_id ~ '^[A-Za-z0-9_.:-]{1,190}$' then '/pune/' || a.puna_id else '/pune' end,
           a.puna_id
    from afatet a
    on conflict (user_id, puna_id, dita) where lloji = 'afati' do nothing
    returning user_id
  )
  select array_agg(distinct user_id) into v_ids from te_rinj;

  if v_ids is null then
    return 0;
  end if;
  -- Një push për përdorues në ditë, edhe kur ka disa afate (dergo-njoftim zbaton opt-out-in dhe kufirin javor).
  while v_i <= cardinality(v_ids) loop
    perform public.thirr_njoftimin('afati', v_ids[v_i : v_i + 999], null);
    v_i := v_i + 1000;
  end loop;
  return cardinality(v_ids);
end $$;
revoke execute on function public.njofto_afatet() from public, anon, authenticated;

select cron.schedule('njoftimet-afatet', '0 7 * * *', $$ select public.njofto_afatet() $$);


-- ============================================================
-- 2 · Përmbledhja e javës: punët e reja që përputhen + ndryshimi i gatishmërisë
-- ============================================================
-- Punët: portalet e 7 ditëve, aktive dhe publike, me fushën te fushat e profilit (si përmbledhja ditore).
-- Gatishmëria: për çdo punë që u kontrollua këtë javë dhe kishte edhe një kontroll më parë, rezultati i fundit minus
-- ai para 7 ditësh; mesatarja në pikë. Pa asnjë çift të tillë, rreshti s'e përmend gatishmërinë.
-- Vetëm kush ka diçka për të thënë (punë të reja ose ndryshim) merr rresht.
create unique index if not exists njoftimet_java_nje_ne_dite on public.njoftimet (user_id, dita) where lloji = 'permbledhje_javore';

create or replace function public.njofto_javen()
returns integer
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_ids uuid[];
  v_i integer := 1;
begin
  with punet_e_javes as (
    -- Vetëm punët e Kosovës (vendi null): lista e parazgjedhur te Punët s'i tregon ato të Gjermanisë. Fusha merret nga
    -- punet.kategoria (e shkruan importi), që numri të përputhet me app-in; funksioni SQL vetëm kur mungon.
    select coalesce(p.kategoria, public.kategoria_e_punes(p.titulli, p.roli)) as kategoria
    from public.punet p
    where p.burimi = 'portal' and p.aktive and not p.private and p.krijuar_me > now() - interval '7 days' and p.vendi is null
  ),
  numrat as (
    select d.user_id, count(*)::int as n
    from public.profili_detajet d
    join punet_e_javes r on r.kategoria = any (d.fushat)
    group by d.user_id
  ),
  cifte as (
    select g.user_id,
           (select g2.perqindja from public.gatishmeria g2
            where g2.user_id = g.user_id and g2.puna_id = g.puna_id
            order by g2.krijuar_me desc limit 1) as tani,
           (select g3.perqindja from public.gatishmeria g3
            where g3.user_id = g.user_id and g3.puna_id = g.puna_id and g3.krijuar_me <= now() - interval '7 days'
            order by g3.krijuar_me desc limit 1) as para
    from (select distinct user_id, puna_id from public.gatishmeria where krijuar_me > now() - interval '7 days') g
  ),
  ndryshimi as (
    select user_id, round(avg(tani - para))::int as pike from cifte where para is not null group by user_id
  ),
  marresit as (
    select coalesce(n.user_id, x.user_id) as user_id, coalesce(n.n, 0) as n, x.pike
    from numrat n
    full join ndryshimi x on x.user_id = n.user_id
  ),
  te_rinj as (
    insert into public.njoftimet (user_id, lloji, titulli, teksti, lidhja)
    select m.user_id, 'permbledhje_javore', 'Java jote',
           concat_ws(' · ',
             case when m.n = 1 then '1 punë e re për ty këtë javë'
                  when m.n > 1 then m.n || ' punë të reja për ty këtë javë' end,
             case when m.pike > 0 then 'gatishmëria +' || m.pike || ' pikë'
                  when m.pike < 0 then 'gatishmëria ' || m.pike || ' pikë'
                  when m.pike = 0 then 'gatishmëria e njëjtë' end),
           '/pune'
    from marresit m
    where m.n > 0 or m.pike is not null
    on conflict (user_id, dita) where lloji = 'permbledhje_javore' do nothing
    returning user_id
  )
  select array_agg(user_id) into v_ids from te_rinj;

  if v_ids is null then
    return 0;
  end if;
  while v_i <= cardinality(v_ids) loop
    perform public.thirr_njoftimin('java', v_ids[v_i : v_i + 999], null);
    v_i := v_i + 1000;
  end loop;
  return cardinality(v_ids);
end $$;
revoke execute on function public.njofto_javen() from public, anon, authenticated;

select cron.schedule('njoftimet-java', '0 18 * * 0', $$ select public.njofto_javen() $$);

/* Provat (në një transaksion që kthehet mbrapsht):
   1. Punë e ruajtur me afati = sot (Kosovë) dhe një me afati = sot + 2 → dy rreshta 'afati', një push për përdoruesin.
      njofto_afatet() sërish në të njëjtën ditë → 0.
   2. njofto_javen() me 3 punë të reja në fushën e profilit dhe gatishmëri 40% → 55% për të njëjtën punë →
      "3 punë të reja për ty këtë javë · gatishmëria +15 pikë".
   3. Kufiri: tre thirrje me kufi për të njëjtin përdorues brenda 7 ditëve → vetëm dy push (njoftimet_e_derguara ka 2
      rreshta punet/afati/java); zilja ka të tre rreshtat.
*/
