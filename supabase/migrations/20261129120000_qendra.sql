-- PP15 · 29.11 · Qendra e karrierës: studentët ndajnë VETË gatishmërinë e grumbulluar me qendrën e universitetit të tyre;
-- qendra sheh vetëm grupe (k ≥ 5), kurrë një student, dhe ka veprime: raporti, rekomandimet nga Mëso, partnerët.
--
-- RENDI: pas 20261129100000_organizatat.sql (organizatat, organizata_ime_e_verifikuar(), jam_demo(), punet.demo) dhe
-- 20261128210000_numrat_e_qendres.sql (këtu ripërkufizohet numrat_e_qendres()). Varet nga gatishmeria,
-- intervistat, punet (aktive, private, roli). Mund të ekzekutohet disa herë. NUK është aplikuar live.
--
-- Privatësia:
--   qendra_anetaret     pëlqimi i studentit (qendra, fusha, viti). Lexon vetëm studenti rreshtin e vet. Shkruhet vetëm me
--                       bashkohu_me_qendren() / largohu_nga_qendra(). Largimi e heq menjëherë nga çdo numër.
--   paneli_i_qendres()  vetëm qendër e verifikuar, vetëm anëtarët e vet, vetëm agregate. Çdo numër që përshkruan
--                       studentë del vetëm kur grupi ka ≥ 5 studentë (përndryshe null = "më pak se 5"). Numërohen vetëm
--                       studentët e grupeve (fusha + viti) me ≥ 5, dhe çdo qelizë fshihet edhe kur plotësi i saj brenda
--                       qendrës ka 1–4: kohortat e mbivendosura s'izolojnë dot një student (shih §3).
--                       Pa eksport rreshtash: as raporti s'ka rreshta personalë.
--   Studenti i verifikuar (kodi me email-in @umib.net, ekrani 77) s'është këtu: deri atëherë kushdo mund të bashkohet,
--   prandaj numrat janë "studentë që u bashkuan", jo "studentët e universitetit".


-- ============================================================
-- 1 · Fusha e një pune (e njëjta si kategoriaEPunes() te supabase/functions/_shared/kategorite.ts, WP7)
-- ============================================================
-- Rregull për rregull, me të njëjtën radhë (fiton i pari). PG: \y = kufiri i fjalës (\b në JS).
create or replace function public.kategoria_e_punes(p_titulli text, p_roli text default null)
returns text
language plpgsql immutable set search_path = '' as $$
declare
  t text;
begin
  -- Format gjinore ("Dizajner/e", "Agjent(e)") hiqen, pastaj normalizo(): pa theks, vetëm a-z 0-9 #.
  t := regexp_replace(coalesce(p_titulli, ''), '(?<=[[:alpha:]])(/(e|ja|re)|\((e|ja|re)\))(?![[:alpha:]])', '', 'gi');
  t := lower(t);
  t := translate(t, 'ëçéèêáàâäíìîóòôöúùûüËÇÉÈÊÁÀÂÄÍÌÎÓÒÔÖÚÙÛÜ', 'eceeeaaaaiiioooouuuueceeeaaaaiiioooouuuu');
  t := regexp_replace(t, '\.net\y', ' dotnet ', 'g');
  t := trim(regexp_replace(regexp_replace(t, '[^a-z0-9#]+', ' ', 'g'), '\s+', ' ', 'g'));

  if t ~ '\y(mesimdhen\w*|mesues\w*|profesor\w*|ligjerues\w*|teacher\w*|teaching|tutor|edukator\w*|kopsht(i|it)?|instruktor\w*|trainer)\y' then
    return 'arsim';
  end if;
  if t ~ '\y(shitj\w*|shites\w*|sales|telesales|call ?(center|centre|qend\w*)|arkatar\w*|cashier|agjent\w*\y(?! (i |te )?siguris)|zhvill\w* (i |e |te )?biznes\w*|business develop\w*|account (manager|executive)|(customer|client) (service|support|care|success)|sherbim\w* (ndaj|me) klient\w*|perkrahje\w* (te |e )?klient\w*)\y' then
    return 'shitje';
  end if;
  if t ~ '\y(kamarier\w*|waiter|waitress|banak\w*|barist\w*|bartender|kuzhin\w*|kitchen|chef|cook|picamjesht\w*|pastiqer\w*|furrtar\w*|hostes\w*|housekeep\w*|turiz\w*|turistik\w*|mikpritj\w*|hospitality|catering)\y' then
    return 'hoteleri';
  end if;
  if t ~ '\y(infermier\w*|nurse|nursing|mjek\w*|doktor\w*|doctor|dentar\w*|dental|dentist\w*|stomatolog\w*|farmac\w*|pharma\w*|laborant\w*|laborator\w*|fizioterap\w*|mami|psikolog\w*|medic\w*|radiolog\w*|caregiver)\y' then
    return 'shendetesi';
  end if;
  if t ~ '\y(marketing\w*|social media|media sociale|rrjete\w* sociale|copywriter|seo|content (creator|writer)|graphic design\w*|(grafik\w* dizajn\w*|dizajn\w* grafik\w*))\y' then
    return 'marketing';
  end if;
  if t ~ '\y(developer\w*|zhvillues\w*|programer\w*|programues\w*|programmer\w*|programim\w*|software|softuer\w*|front ?end|back ?end|full ?stack|devops|android|ios|flutter|react|angular|vue|node|java|javascript|php|python|laravel|dotnet|c#|qa|quality assurance|tester|test automation|data (engineer|analyst|scientist)|machine learning|web dev\w*|cyber\w*|help ?desk|sysadmin|system admin\w*|network\w*|rrjet\w*|databaz\w*|database|it|ict)\y' then
    return 'teknologji';
  end if;
  if t ~ '\y(kontabil\w*|financ\w*|accountant|accounting|auditor\w*|audit|bank\w*|kredi\w*|loan|teller|ekonomist\w*|tatim\w*|payroll)\y' then
    return 'financa';
  end if;
  if t ~ '\y(shofer\w*|vozites\w*|driver|kurier\w*|courier|delivery|shperndar\w*|logjistik\w*|logistic\w*|magazin\w*|depo\w*|warehouse|dispatcher|transport\w*|forklift)\y' then
    return 'transport';
  end if;
  if t ~ '\y(inxhinier\w*|engineer\w*|elektri\w*|elektroteknik\w*|mekanik\w*|mechanic\w*|ndertim\w*|construction|arkitekt\w*|architect\w*|montues\w*|montazh\w*|saldues\w*|welder|prodhim\w*|production|teknik\w*|technician|instalues\w*|mirembajt\w*|hidraulik\w*|marangoz\w*|zdrukthtar\w*)\y' then
    return 'teknike';
  end if;
  if t ~ '\y(hotel\w*|restorant\w*|restaurant\w*)\y' then
    return 'hoteleri';
  end if;
  if t ~ '\y(asistent\w*|assistant\w*|administrat\w*|zyre\w*|zyra|office|recepsion\w*|reception\w*|front desk|sekretar\w*|secretary|protokoll\w*|arkiv\w*|pr|public relations|marredhenie\w* me publik\w*|komunikim\w*|communication\w*|community manager|hr|human resources|burime\w* njerezore|data entry|perkthyes\w*|translator|koordinator\w*|coordinator)\y' then
    return 'zyre';
  end if;
  if p_roli = 'SWE' then return 'teknologji'; end if;
  if p_roli = 'Asistent/PR' then return 'zyre'; end if;
  return 'tjeter';
end $$;
revoke execute on function public.kategoria_e_punes(text, text) from public, anon;
grant execute on function public.kategoria_e_punes(text, text) to authenticated;

create or replace function public.eshte_kategori(p text)
returns boolean
language sql immutable set search_path = '' as $$
  select p in ('teknologji', 'zyre', 'shitje', 'hoteleri', 'shendetesi', 'arsim', 'marketing', 'financa', 'transport', 'teknike', 'tjeter')
$$;
-- Përdoret te check-et e tabelave: thirret me të drejtat e kush shkruan, prandaj authenticated e ka (funksion i pastër).
revoke execute on function public.eshte_kategori(text) from public, anon;
grant execute on function public.eshte_kategori(text) to authenticated;


-- ============================================================
-- 2 · Pëlqimi i studentit: anëtarësia te një qendër
-- ============================================================
create table if not exists public.qendra_anetaret (
  user_id     uuid primary key references auth.users (id) on delete cascade,
  qendra_id   uuid not null references public.organizatat (id) on delete cascade,
  fusha       text not null check (public.eshte_kategori(fusha)),  -- fusha e studimeve, si fushat e punëve (WP7)
  viti        int check (viti between 1 and 6),                    -- 1–5 viti i studimeve, 6 = i diplomuar
  ndare_me    timestamptz not null default now()
);
create index if not exists qendra_anetaret_qendra on public.qendra_anetaret (qendra_id, fusha, viti);
alter table public.qendra_anetaret enable row level security;
revoke all on public.qendra_anetaret from anon, authenticated;
grant select on public.qendra_anetaret to authenticated;
drop policy if exists "qendra_anetaret_lexo_own" on public.qendra_anetaret;
create policy "qendra_anetaret_lexo_own" on public.qendra_anetaret
  for select to authenticated using (user_id = auth.uid());

-- Qendrat e verifikuara, për zgjedhjen e studentit (vetëm emri, universiteti, qyteti).
create or replace function public.qendrat_e_verifikuara()
returns table (id uuid, emri text, universiteti text, qyteti text)
language sql stable security definer set search_path = '' as $$
  select o.id, o.emri, o.universiteti, o.qyteti
  from public.organizatat o
  where o.lloji = 'qender' and o.verifikuar and auth.uid() is not null
    -- Qendra demo (supabase/sql/demo-qendra.sql) i shfaqet vetëm një llogarie demo.
    and (public.jam_demo() or not exists (select 1 from public.llogarite_demo d where d.user_id = o.llogaria_id))
  order by o.universiteti, o.emri
$$;
revoke execute on function public.qendrat_e_verifikuara() from public, anon;
grant execute on function public.qendrat_e_verifikuara() to authenticated;

-- Qendra ime (studenti): emri i qendrës + zgjedhjet e mia, ose asnjë rresht.
create or replace function public.qendra_ime()
returns table (qendra_id uuid, emri text, universiteti text, fusha text, viti int, ndare_me timestamptz)
language sql stable security definer set search_path = '' as $$
  select a.qendra_id, o.emri, o.universiteti, a.fusha, a.viti, a.ndare_me
  from public.qendra_anetaret a
  join public.organizatat o on o.id = a.qendra_id
  where a.user_id = auth.uid()
$$;
revoke execute on function public.qendra_ime() from public, anon;
grant execute on function public.qendra_ime() to authenticated;

-- Bashkimi mbetet i hapur për çdo kërkues (pa verifikimin e studentit me email-in e universitetit, PP15 ekrani 77).
-- Prandaj: numrat e një qendre janë "studentë që u bashkuan", dhe qendra duhet të jetë e verifikuar nga ekipi para se
-- numrat e saj t'i besohen (paneli s'hapet pa verifikim; studentët zgjedhin vetëm qendra të verifikuara).
create or replace function public.bashkohu_me_qendren(p_qendra_id uuid, p_fusha text, p_viti int default null)
returns boolean
language plpgsql volatile security definer set search_path = '' as $$
begin
  if auth.uid() is null or public.lloji_im() is distinct from 'kerkues' then
    raise exception 'Vetëm për studentët (llogari kërkuesi)' using errcode = '42501';
  end if;
  if not exists (select 1 from public.organizatat o where o.id = p_qendra_id and o.lloji = 'qender' and o.verifikuar) then
    raise exception 'Qendra s''u gjet ose s''është e verifikuar' using errcode = 'P0002';
  end if;
  if not public.eshte_kategori(p_fusha) or (p_viti is not null and p_viti not between 1 and 6) then
    raise exception 'Fusha ose viti s''janë të sakta' using errcode = '22023';
  end if;
  insert into public.qendra_anetaret (user_id, qendra_id, fusha, viti, ndare_me)
  values (auth.uid(), p_qendra_id, p_fusha, p_viti, now())
  on conflict (user_id) do update
    set qendra_id = excluded.qendra_id, fusha = excluded.fusha, viti = excluded.viti, ndare_me = excluded.ndare_me;
  return true;
end $$;
revoke execute on function public.bashkohu_me_qendren(uuid, text, int) from public, anon;
grant execute on function public.bashkohu_me_qendren(uuid, text, int) to authenticated;

create or replace function public.largohu_nga_qendra()
returns boolean
language sql volatile security definer set search_path = '' as $$
  delete from public.qendra_anetaret where user_id = auth.uid();
  select true;
$$;
revoke execute on function public.largohu_nga_qendra() from public, anon;
grant execute on function public.largohu_nga_qendra() to authenticated;


-- ============================================================
-- 3 · Paneli i qendrës: vetëm agregate, k ≥ 5, pa diferencim mes kohortave
-- ============================================================
-- Gatishmëria e një studenti = më e larta nga kontrollet e tij të fundit për çdo punë (90 ditët e fundit):
-- "sa gati është për të paktën një punë konkrete" (HARTA).
--
-- Mbrojtja nga diferencimi (kontrolli i 29.11): dy kohorta të mbivendosura ("të gjithë" minus "teknologji" minus "zyrë")
-- mund të izolonin një student. Prandaj:
--   1. Numërohen VETËM studentët, grupi i të cilëve (fusha + viti) ka ≥ 5 anëtarë te qendra. Çdo filtër (fusha, viti)
--      zgjedh grupe të plota, kështu që çdo kohortë dhe plotësi i saj kanë 0 ose ≥ 5 studentë.
--   2. Çdo numër i kohortës (edhe zero) fshihet kur është 1–4, ose kur plotësi i tij brenda qendrës (e njëjta qelizë për
--      gjithë qendrën minus kjo kohortë) është 1–4. Mesataret dalin vetëm kur del numri i tyre.

-- Numrat e papërpunuar për një kohortë (pa fshehje). Brendshëm: e thërret vetëm paneli_i_qendres() (revoke nga app-i).
create or replace function public.paneli_te_dhenat(p_org uuid, p_fusha text, p_viti int)
returns jsonb
language sql stable security definer set search_path = '' as $$
  with anetaret_ok as (
    select a.user_id, a.fusha, a.viti
    from public.qendra_anetaret a
    where a.qendra_id = p_org
      and (select count(*) from public.qendra_anetaret b
           where b.qendra_id = p_org and b.fusha = a.fusha and b.viti is not distinct from a.viti) >= 5
  ),
  kohorta as (
    select o.user_id from anetaret_ok o
    where (p_fusha is null or o.fusha = p_fusha) and (p_viti is null or o.viti = p_viti)
  ),
  te_fundit as (
    select distinct on (g.user_id, g.puna_id) g.user_id, g.puna_id, g.perqindja, g.mungon
    from public.gatishmeria g
    join kohorta ko on ko.user_id = g.user_id
    where g.krijuar_me > now() - interval '90 days'
    order by g.user_id, g.puna_id, g.krijuar_me desc
  ),
  per_student as (
    select t.user_id, max(t.perqindja) as p from te_fundit t group by t.user_id
  ),
  gat as (
    select count(*)::int as n,
           round(avg(ps.p))::int as mes,
           count(*) filter (where ps.p < 40)::int as k0,
           count(*) filter (where ps.p >= 40 and ps.p < 60)::int as k1,
           count(*) filter (where ps.p >= 60 and ps.p < 80)::int as k2,
           count(*) filter (where ps.p >= 80)::int as k3
    from per_student ps
  ),
  trendi as (
    select date_trunc('week', g.krijuar_me)::date as java,
           round(avg(g.perqindja))::int as mes,
           count(distinct g.user_id)::int as studente
    from public.gatishmeria g
    join kohorta ko on ko.user_id = g.user_id
    where g.krijuar_me >= date_trunc('week', now()) - interval '11 weeks'
    group by 1
  ),
  mungesat as (
    select lower(a.emri) as celesi,
           min(a.emri) as aftesia,
           count(distinct t.user_id)::int as studente,
           mode() within group (order by public.kategoria_e_punes(p.titulli, case when p.private then null else p.roli end)) as kategoria
    from te_fundit t
    join public.punet p on p.id = t.puna_id
    cross join lateral unnest(public.etiketat_e_aftesive(t.mungon)) as a (emri)
    group by lower(a.emri)
  ),
  iv as (
    select date_trunc('week', i.perfunduar_me)::date as java,
           count(*)::int as intervista,
           count(distinct i.user_id)::int as studente,
           round(avg(i.nota))::int as nota
    from public.intervistat i
    join kohorta ko on ko.user_id = i.user_id
    where i.gjendja = 'perfunduar' and i.perfunduar_me >= date_trunc('week', now()) - interval '7 weeks'
    group by 1
  ),
  iv30 as (
    select count(*)::int as intervista, count(distinct i.user_id)::int as studente, round(avg(i.nota))::int as nota
    from public.intervistat i
    join kohorta ko on ko.user_id = i.user_id
    where i.gjendja = 'perfunduar' and i.perfunduar_me > now() - interval '30 days'
  )
  select jsonb_build_object(
    'n', (select count(*)::int from kohorta),
    'gat', (select to_jsonb(g) from gat g),
    'trendi', coalesce((select jsonb_object_agg(tr.java::text, jsonb_build_object('mes', tr.mes, 'studente', tr.studente))
                        from trendi tr), '{}'::jsonb),
    'mungesat', coalesce((select jsonb_object_agg(m.celesi, jsonb_build_object('aftesia', m.aftesia, 'studente', m.studente,
                                                                               'kategoria', m.kategoria))
                          from mungesat m), '{}'::jsonb),
    'iv', coalesce((select jsonb_object_agg(w.java::text, jsonb_build_object('intervista', w.intervista, 'studente', w.studente,
                                                                            'nota', w.nota))
                    from iv w), '{}'::jsonb),
    'iv30', (select to_jsonb(x) from iv30 x),
    'fushat', coalesce((select jsonb_object_agg(q.fusha, q.n)
                        from (select o.fusha, count(*)::int as n from anetaret_ok o group by 1) q), '{}'::jsonb),
    'vitet', coalesce((select jsonb_object_agg(q.viti::text, q.n)
                       from (select o.viti, count(*)::int as n from anetaret_ok o
                             where o.viti is not null and (p_fusha is null or o.fusha = p_fusha) group by 1) q), '{}'::jsonb)
  )
$$;
revoke execute on function public.paneli_te_dhenat(uuid, text, int) from public, anon, authenticated;

-- Fshehja e një qelize: null kur kohorta ka 1–4, ose kur plotësi i saj brenda qendrës (gjithë − kohorta) ka 1–4.
create or replace function public.k_fsheh(p_c int, p_gjithe int, p_k int default 5)
returns int
language sql immutable set search_path = '' as $$
  select case
    when p_c is null then null
    when p_c between 1 and p_k - 1 then null
    when coalesce(p_gjithe, p_c) - p_c between 1 and p_k - 1 then null
    else p_c
  end
$$;
revoke execute on function public.k_fsheh(int, int, int) from public, anon, authenticated;

create or replace function public.paneli_i_qendres(p_fusha text default null, p_viti int default null)
returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_org uuid := public.organizata_ime_e_verifikuar();
  k constant int := 5;
  a jsonb;     -- gjithë qendra (vetëm grupet ≥ 5)
  c jsonb;     -- kohorta e zgjedhur
  v_n int;
  v_me_kontroll int;
  v_punet jsonb;
  v_grupet jsonb;
  v_demo boolean := public.jam_demo();
begin
  if auth.uid() is null or public.lloji_im() is distinct from 'qender' then
    raise exception 'Vetëm për qendrën e karrierës' using errcode = '42501';
  end if;
  if v_org is null then
    raise exception 'Qendra juaj është në verifikim. Paneli hapet pasi ekipi ta verifikojë.' using errcode = 'KRV01';
  end if;
  if p_fusha is not null and not public.eshte_kategori(p_fusha) then
    raise exception 'Fusha s''njihet' using errcode = '22023';
  end if;

  a := public.paneli_te_dhenat(v_org, null, null);
  c := case when p_fusha is null and p_viti is null then a else public.paneli_te_dhenat(v_org, p_fusha, p_viti) end;

  -- Punët publike aktive sipas fushës (60 ditë) dhe sa studentë të qendrës (vetëm grupet ≥ 5) janë në atë fushë.
  -- Pozitat demo numërohen vetëm për një llogari demo.
  select coalesce(jsonb_agg(jsonb_build_object(
           'kategoria', x.kategoria,
           'punet', x.punet,
           'studentet', public.k_fsheh(coalesce((a -> 'fushat' ->> x.kategoria)::int, 0), null, k))
         order by x.punet desc, x.kategoria), '[]'::jsonb)
    into v_punet
  from (
    select public.kategoria_e_punes(p.titulli, p.roli) as kategoria, count(*)::int as punet
    from public.punet p
    where not p.private and p.aktive and (not p.demo or v_demo) and p.krijuar_me > now() - interval '60 days'
    group by 1
  ) x;

  -- Grupet për filtrat: fushat dhe vitet që përbëhen nga grupe të plota ≥ 5.
  v_grupet := jsonb_build_object(
    'fushat', coalesce((select jsonb_agg(jsonb_build_object('fusha', e.key, 'n', e.value::int) order by e.value::int desc, e.key)
                        from jsonb_each_text(a -> 'fushat') e where e.value::int >= k), '[]'::jsonb),
    'vitet', coalesce((select jsonb_agg(jsonb_build_object('viti', e.key::int, 'n', e.value::int) order by e.key::int)
                       from jsonb_each_text(c -> 'vitet') e where e.value::int >= k), '[]'::jsonb));

  v_n := public.k_fsheh((c ->> 'n')::int, (a ->> 'n')::int, k);
  if v_n is null or v_n < k then
    return jsonb_build_object('k', k, 'mjaft', false, 'studentet', null, 'grupet', v_grupet, 'punet_sipas_fushes', v_punet);
  end if;

  v_me_kontroll := public.k_fsheh((c -> 'gat' ->> 'n')::int, (a -> 'gat' ->> 'n')::int, k);

  return jsonb_build_object(
    'k', k,
    'mjaft', true,
    'studentet', v_n,
    'grupet', v_grupet,
    'gatishmeria', jsonb_build_object(
      'me_kontroll', v_me_kontroll,
      'mesatarja', case when v_me_kontroll >= k then (c -> 'gat' ->> 'mes')::int end,
      'shperndarja', case when v_me_kontroll >= k then (
        select jsonb_agg(jsonb_build_object(
                 'kova', z.kova,
                 'n', public.k_fsheh((c -> 'gat' ->> z.celesi)::int, (a -> 'gat' ->> z.celesi)::int, k)) order by z.nr)
        from (values (1, 'k0', '0–39'), (2, 'k1', '40–59'), (3, 'k2', '60–79'), (4, 'k3', '80–100')) as z (nr, celesi, kova)
      ) end),
    'trendi', coalesce((
      select jsonb_agg(jsonb_build_object(
               'java', w.java,
               'mesatarja', case when w.s is not null then w.mes end,
               'studente', w.s) order by w.java)
      from (
        select e.key as java, (e.value ->> 'mes')::int as mes,
               public.k_fsheh((e.value ->> 'studente')::int, (a -> 'trendi' -> e.key ->> 'studente')::int, k) as s
        from jsonb_each(c -> 'trendi') e
      ) w), '[]'::jsonb),
    'mungesat', coalesce((
      select jsonb_agg(jsonb_build_object('aftesia', x.aftesia, 'studente', x.s, 'kategoria', x.kategoria)
                       order by x.s desc, x.aftesia)
      from (
        select e.value ->> 'aftesia' as aftesia, e.value ->> 'kategoria' as kategoria,
               public.k_fsheh((e.value ->> 'studente')::int, (a -> 'mungesat' -> e.key ->> 'studente')::int, k) as s
        from jsonb_each(c -> 'mungesat') e
        order by 3 desc nulls last, 1
        limit 10
      ) x
      where x.s is not null), '[]'::jsonb),
    'intervistat', jsonb_build_object(
      'javet', coalesce((
        select jsonb_agg(jsonb_build_object(
                 'java', w.java,
                 'intervista', case when w.s is not null then w.iv end,
                 'studente', w.s,
                 'nota', case when w.s is not null then w.nota end) order by w.java)
        from (
          select e.key as java, (e.value ->> 'intervista')::int as iv, (e.value ->> 'nota')::int as nota,
                 public.k_fsheh((e.value ->> 'studente')::int, (a -> 'iv' -> e.key ->> 'studente')::int, k) as s
          from jsonb_each(c -> 'iv') e
        ) w), '[]'::jsonb),
      'dite30', (
        select jsonb_build_object(
                 'intervista', case when x.s is not null then (c -> 'iv30' ->> 'intervista')::int end,
                 'studente', x.s,
                 'nota', case when x.s is not null then (c -> 'iv30' ->> 'nota')::int end)
        from (select public.k_fsheh((c -> 'iv30' ->> 'studente')::int, (a -> 'iv30' ->> 'studente')::int, k) as s) x)),
    'punet_sipas_fushes', v_punet
  );
end $$;
revoke execute on function public.paneli_i_qendres(text, int) from public, anon;
grant execute on function public.paneli_i_qendres(text, int) to authenticated;


-- ============================================================
-- 4 · Rekomandimet për një kohortë (burime nga Mëso)
-- ============================================================
create table if not exists public.qendra_rekomandimet (
  id          uuid primary key default gen_random_uuid(),
  qendra_id   uuid not null references public.organizatat (id) on delete cascade,
  fusha       text check (fusha is null or public.eshte_kategori(fusha)),  -- null = të gjithë
  viti        int check (viti between 1 and 6),
  titulli     text not null check (char_length(titulli) between 3 and 120),
  teksti      text check (char_length(teksti) <= 500),
  aftesia     text check (char_length(aftesia) <= 60),                       -- p.sh. mungesa nga paneli
  kategoria   text check (kategoria is null or public.eshte_kategori(kategoria)),  -- kategoria e Mësos ku të çon
  krijuar_me  timestamptz not null default now()
);
create index if not exists qendra_rekomandimet_qendra on public.qendra_rekomandimet (qendra_id, krijuar_me desc);
alter table public.qendra_rekomandimet enable row level security;
revoke all on public.qendra_rekomandimet from anon, authenticated;

create or replace function public.rekomando_kohortes(
  p_fusha text, p_viti int, p_titulli text, p_teksti text, p_aftesia text, p_kategoria text)
returns uuid
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_org uuid := public.organizata_ime_e_verifikuar();
  v_id uuid;
begin
  if auth.uid() is null or public.lloji_im() is distinct from 'qender' then
    raise exception 'Vetëm për qendrën e karrierës' using errcode = '42501';
  end if;
  if v_org is null then
    raise exception 'Qendra juaj është në verifikim.' using errcode = 'KRV01';
  end if;
  if (select count(*) from public.qendra_rekomandimet r where r.qendra_id = v_org and r.krijuar_me > now() - interval '1 day') >= 20 then
    raise exception 'Kufiri: 20 rekomandime në ditë.' using errcode = 'KRL01';
  end if;
  insert into public.qendra_rekomandimet (qendra_id, fusha, viti, titulli, teksti, aftesia, kategoria)
  values (v_org, p_fusha, p_viti, trim(p_titulli), nullif(trim(coalesce(p_teksti, '')), ''),
          nullif(trim(coalesce(p_aftesia, '')), ''), p_kategoria)
  returning id into v_id;
  return v_id;
end $$;
revoke execute on function public.rekomando_kohortes(text, int, text, text, text, text) from public, anon;
grant execute on function public.rekomando_kohortes(text, int, text, text, text, text) to authenticated;

create or replace function public.rekomandimet_e_qendres()
returns setof public.qendra_rekomandimet
language sql stable security definer set search_path = '' as $$
  select r.* from public.qendra_rekomandimet r
  where r.qendra_id = public.organizata_ime_e_verifikuar()
  order by r.krijuar_me desc
  limit 50
$$;
revoke execute on function public.rekomandimet_e_qendres() from public, anon;
grant execute on function public.rekomandimet_e_qendres() to authenticated;

create or replace function public.fshi_rekomandimin(p_id uuid)
returns boolean
language sql volatile security definer set search_path = '' as $$
  delete from public.qendra_rekomandimet r
  where r.id = p_id and r.qendra_id = public.organizata_ime_e_verifikuar();
  select true;
$$;
revoke execute on function public.fshi_rekomandimin(uuid) from public, anon;
grant execute on function public.fshi_rekomandimin(uuid) to authenticated;

-- Studenti: rekomandimet e qendrës sime që i përkasin kohortës sime.
create or replace function public.rekomandimet_per_mua()
returns table (id uuid, qendra text, titulli text, teksti text, aftesia text, kategoria text, krijuar_me timestamptz)
language sql stable security definer set search_path = '' as $$
  select r.id, o.emri, r.titulli, r.teksti, r.aftesia, r.kategoria, r.krijuar_me
  from public.qendra_anetaret a
  join public.qendra_rekomandimet r on r.qendra_id = a.qendra_id
  join public.organizatat o on o.id = a.qendra_id
  where a.user_id = auth.uid()
    and (r.fusha is null or r.fusha = a.fusha)
    and (r.viti is null or r.viti = a.viti)
  order by r.krijuar_me desc
  limit 20
$$;
revoke execute on function public.rekomandimet_per_mua() from public, anon;
grant execute on function public.rekomandimet_per_mua() to authenticated;


-- ============================================================
-- 5 · Kompanitë partnere (punëdhënës të verifikuar) dhe ftesat e partneritetit
-- ============================================================
create table if not exists public.partneritetet (
  qendra_id      uuid not null references public.organizatat (id) on delete cascade,
  organizata_id  uuid not null references public.organizatat (id) on delete cascade,
  gjendja        text not null default 'ftuar' check (gjendja in ('ftuar', 'pranuar', 'refuzuar')),
  krijuar_me     timestamptz not null default now(),
  ndryshuar_me   timestamptz not null default now(),
  primary key (qendra_id, organizata_id)
);
alter table public.partneritetet enable row level security;
revoke all on public.partneritetet from anon, authenticated;

-- Qendra: kompanitë e verifikuara, me pozitat e hapura dhe gjendjen e partneritetit.
create or replace function public.kompanite_per_qendren()
returns table (id uuid, emri text, qyteti text, pozita_te_hapura int, gjendja text)
language plpgsql stable security definer set search_path = '' as $$
#variable_conflict use_column
declare
  v_org uuid := public.organizata_ime_e_verifikuar();
begin
  if auth.uid() is null or public.lloji_im() is distinct from 'qender' then
    raise exception 'Vetëm për qendrën e karrierës' using errcode = '42501';
  end if;
  if v_org is null then
    raise exception 'Qendra juaj është në verifikim.' using errcode = 'KRV01';
  end if;
  return query
  select o.id, o.emri, o.qyteti,
         (select count(*)::int from public.punet p where p.pronari_id = o.llogaria_id and not p.private and p.aktive),
         pt.gjendja
  from public.organizatat o
  left join public.partneritetet pt on pt.qendra_id = v_org and pt.organizata_id = o.id
  where o.lloji = 'kompani' and o.verifikuar
    and (public.jam_demo() or not exists (select 1 from public.llogarite_demo d where d.user_id = o.llogaria_id))
  order by (pt.gjendja = 'pranuar') desc nulls last, 4 desc, o.emri;
end $$;
revoke execute on function public.kompanite_per_qendren() from public, anon;
grant execute on function public.kompanite_per_qendren() to authenticated;

create or replace function public.fto_partnerin(p_organizata_id uuid)
returns text
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_org uuid := public.organizata_ime_e_verifikuar();
begin
  if auth.uid() is null or public.lloji_im() is distinct from 'qender' or v_org is null then
    raise exception 'Vetëm për qendër të verifikuar' using errcode = '42501';
  end if;
  if not exists (select 1 from public.organizatat o where o.id = p_organizata_id and o.lloji = 'kompani' and o.verifikuar) then
    raise exception 'Kompania s''u gjet' using errcode = 'P0002';
  end if;
  insert into public.partneritetet (qendra_id, organizata_id) values (v_org, p_organizata_id)
  on conflict (qendra_id, organizata_id) do update
    set gjendja = case when public.partneritetet.gjendja = 'pranuar' then 'pranuar' else 'ftuar' end,
        ndryshuar_me = now();
  return 'ftuar';
end $$;
revoke execute on function public.fto_partnerin(uuid) from public, anon;
grant execute on function public.fto_partnerin(uuid) to authenticated;

-- Kompania: ftesat e partneritetit nga qendrat.
create or replace function public.partneritetet_e_mia()
returns table (qendra_id uuid, emri text, universiteti text, gjendja text, krijuar_me timestamptz)
language sql stable security definer set search_path = '' as $$
  select q.id, q.emri, q.universiteti, pt.gjendja, pt.krijuar_me
  from public.organizatat k
  join public.partneritetet pt on pt.organizata_id = k.id
  join public.organizatat q on q.id = pt.qendra_id
  where k.llogaria_id = auth.uid() and k.lloji = 'kompani'
  order by pt.krijuar_me desc
$$;
revoke execute on function public.partneritetet_e_mia() from public, anon;
grant execute on function public.partneritetet_e_mia() to authenticated;

create or replace function public.pergjigju_partneritetit(p_qendra_id uuid, p_pranon boolean)
returns text
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_org uuid := public.organizata_ime_e_verifikuar();
  v_n int;
begin
  if auth.uid() is null or public.lloji_im() is distinct from 'punedhenes' or v_org is null then
    raise exception 'Vetëm për kompani të verifikuar' using errcode = '42501';
  end if;
  update public.partneritetet
    set gjendja = case when p_pranon then 'pranuar' else 'refuzuar' end, ndryshuar_me = now()
    where qendra_id = p_qendra_id and organizata_id = v_org;
  get diagnostics v_n = row_count;
  if v_n = 0 then
    raise exception 'Ftesa s''u gjet' using errcode = 'P0002';
  end if;
  return case when p_pranon then 'pranuar' else 'refuzuar' end;
end $$;
revoke execute on function public.pergjigju_partneritetit(uuid, boolean) from public, anon;
grant execute on function public.pergjigju_partneritetit(uuid, boolean) to authenticated;


-- ============================================================
-- 6 · QA: totalet e qendrës numëronin edhe punët private ("Sill linkun tënd"), të mbyllurat dhe ato demo
-- ============================================================
create or replace function public.numrat_e_qendres()
returns table (kerkues bigint, punedhenes bigint, punet bigint, ruajtje bigint)
language plpgsql stable security definer set search_path = '' as $$
declare
  v_demo boolean := public.jam_demo();
begin
  if public.lloji_im() is distinct from 'qender' then
    raise exception 'Vetëm për qendrën e karrierës' using errcode = '42501';
  end if;
  -- Si 20261128210000 (aktive, jo private, afati bosh ose nga sot), plus: pa llogaritë dhe pozitat demo, përveç për një
  -- llogari demo (supabase/sql/demo-qendra.sql).
  return query select
    (select count(*) from public.profiles p where p.lloji = 'kerkues'
       and (v_demo or not exists (select 1 from public.llogarite_demo d where d.user_id = p.id))),
    (select count(*) from public.profiles p where p.lloji = 'punedhenes'
       and (v_demo or not exists (select 1 from public.llogarite_demo d where d.user_id = p.id))),
    (select count(*) from public.punet p
       where p.aktive and not p.private and (v_demo or not p.demo)
         and (p.afati is null or p.afati >= (now() at time zone 'Europe/Belgrade')::date)),
    (select count(*) from public.punet_e_ruajtura r join public.punet p on p.id = r.puna_id
       where not p.private and (v_demo or not p.demo));
end $$;
revoke execute on function public.numrat_e_qendres() from public, anon;
grant execute on function public.numrat_e_qendres() to authenticated;

notify pgrst, 'reload schema';
