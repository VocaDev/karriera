-- PP04 · 29.11 · Organizatat (kompanitë dhe qendrat e karrierës) dhe verifikimi me dorë nga ekipi.
--
-- RENDI: pas 20261125110000_kandidatet_anonim.sql (e ripërkufizon kandidatet_anonim() dhe numrat_e_pozitave()).
-- Varet edhe nga supabase/j6-hyrja-rls.sql (profiles, lloji_im(), punet.pronari_id) dhe 20261114120000_punet_portalet.sql
-- (punet.aktive). Mund të ekzekutohet disa herë. NUK është aplikuar live: e aplikon Genti.
--
-- Vendimet e Gentit (28.11):
--   1. Kompania = 1 llogari (personi i HR-it). organizatat.llogaria_id është unique; numri i biznesit unique, që e njëjta
--      kompani të mos regjistrohet dy herë.
--   2. Verifikimi bëhet me dorë nga ekipi (numri i biznesit + domeni i email-it). "verifikuar" s'ka asnjë rrugë shkrimi
--      nga app-i: as grant, as policy. E ndryshon vetëm verifiko_organizaten(), që e thërret vetëm service_role
--      (SQL Editor-i, supabase/sql/verifikimi.sql).
--   3. Pa verifikim: s'sheh kandidatë, s'fton, s'bisedon. kandidatet_anonim() dhe çdo funksion i ftesave/bisedës
--      kontrollojnë organizata_e_verifikuar() dhe kthejnë gabimin KRV01 ("në verifikim"), që app-i e tregon si gjendje.
--
-- Këtu jetojnë edhe:
--   bllokimet           kush e bllokoi kë (kërkues ↔ punëdhënës). Pa grant për app-in; shkruhet nga blloko_ftesen()
--                       (20261129110000_ftesat.sql). kandidatet_anonim() s'i tregon kandidatët që e bllokuan punëdhënësin.
--   kandidatet_brenda() ndihmësi i brendshëm (vetëm për funksionet security definer): kandidatët e dukshëm me user_id.
--                       App-i s'e thërret dot (revoke).
--   ruaj_poziten(), mbyll_poziten()  ndryshimi dhe mbyllja e pozitave të mia, me kërkesat e punës.


-- ============================================================
-- 1 · Organizatat
-- ============================================================
create table if not exists public.organizatat (
  id              uuid primary key default gen_random_uuid(),
  llogaria_id     uuid not null unique references auth.users (id) on delete cascade,
  lloji           text not null check (lloji in ('kompani', 'qender')),
  emri            text not null check (char_length(emri) between 2 and 80),
  -- Numri unik i biznesit (ARBK). Vetëm shifra; unique: një kompani, një llogari.
  numri_biznesit  text unique check (numri_biznesit ~ '^[0-9]{8,10}$'),
  -- Domeni i email-it të kompanisë (p.sh. "dardaniasoft.com"): ekipi e krahason me email-in e llogarisë.
  domeni          text check (char_length(domeni) <= 100 and domeni ~ '^[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,63}$'),
  qyteti          text not null check (char_length(qyteti) between 2 and 60),
  universiteti    text check (char_length(universiteti) between 2 and 120),
  verifikuar      boolean not null default false,
  verifikuar_me   timestamptz,
  -- Shënimi i ekipit kur refuzon ose kërkon diçka ("Numri i biznesit s'përputhet"). E lexon vetëm organizata.
  shenimi_ekipit  text check (char_length(shenimi_ekipit) <= 300),
  krijuar_me      timestamptz not null default now(),
  ndryshuar_me    timestamptz not null default now(),
  constraint organizatat_kompania_ka_numer check (lloji <> 'kompani' or numri_biznesit is not null),
  constraint organizatat_qendra_ka_universitet check (lloji <> 'qender' or universiteti is not null)
);

alter table public.organizatat enable row level security;

-- App-i lexon vetëm rreshtin e vet; s'shkruan kurrë drejtpërdrejt (as insert, as update: verifikuar mbetet i paprekshëm).
revoke all on public.organizatat from anon, authenticated;
grant select on public.organizatat to authenticated;

drop policy if exists "organizatat_lexo_own" on public.organizatat;
create policy "organizatat_lexo_own" on public.organizatat
  for select to authenticated
  using (llogaria_id = auth.uid());


-- A është organizata ime e verifikuar? (security definer: s'varet nga RLS-i; kthen vetëm po/jo për veten.)
create or replace function public.organizata_e_verifikuar()
returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.organizatat o
    where o.llogaria_id = auth.uid() and o.verifikuar
  )
$$;
revoke execute on function public.organizata_e_verifikuar() from public, anon;
grant execute on function public.organizata_e_verifikuar() to authenticated;

-- Id-ja e organizatës sime të verifikuar (ose null). Për funksionet e tjera security definer; app-i s'ka nevojë.
create or replace function public.organizata_ime_e_verifikuar()
returns uuid
language sql stable security definer set search_path = '' as $$
  select o.id from public.organizatat o where o.llogaria_id = auth.uid() and o.verifikuar
$$;
revoke execute on function public.organizata_ime_e_verifikuar() from public, anon, authenticated;


-- Regjistro ose përditëso organizatën time. Lloji vjen nga profili (punedhenes → kompani, qender → qender), kurrë nga app-i.
-- Pasi verifikohet: emri, numri i biznesit, domeni dhe universiteti s'ndryshojnë më nga app-i (vetëm qyteti),
-- përndryshe një kompani e verifikuar do të bëhej një tjetër pa u parë nga ekipi.
create or replace function public.regjistro_organizaten(
  p_emri text,
  p_numri_biznesit text,
  p_domeni text,
  p_qyteti text,
  p_universiteti text default null
)
returns public.organizatat
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_lloji_im text := public.lloji_im();
  v_lloji text;
  v_emri text := nullif(regexp_replace(trim(coalesce(p_emri, '')), '\s+', ' ', 'g'), '');
  v_nrb text := nullif(regexp_replace(coalesce(p_numri_biznesit, ''), '[^0-9]', '', 'g'), '');
  v_domeni text := nullif(
    regexp_replace(regexp_replace(lower(trim(coalesce(p_domeni, ''))), '^(https?://)?(www\.)?@?', ''), '/.*$', ''),
    '');
  v_qyteti text := nullif(trim(coalesce(p_qyteti, '')), '');
  v_uni text := nullif(trim(coalesce(p_universiteti, '')), '');
  v_ekziston public.organizatat;
  v_rreshti public.organizatat;
begin
  if v_uid is null or v_lloji_im not in ('punedhenes', 'qender') then
    raise exception 'Vetëm për kompanitë dhe qendrat e karrierës' using errcode = '42501';
  end if;
  v_lloji := case when v_lloji_im = 'punedhenes' then 'kompani' else 'qender' end;

  select * into v_ekziston from public.organizatat o where o.llogaria_id = v_uid;

  if v_ekziston.id is not null and v_ekziston.verifikuar then
    if v_emri is distinct from v_ekziston.emri
       or v_nrb is distinct from v_ekziston.numri_biznesit
       or v_domeni is distinct from v_ekziston.domeni
       or v_uni is distinct from v_ekziston.universiteti then
      raise exception 'Organizata është e verifikuar. Për ta ndryshuar emrin, numrin ose domenin, shkruaji ekipit.'
        using errcode = 'KRV02';
    end if;
    update public.organizatat o set qyteti = v_qyteti, ndryshuar_me = now()
      where o.id = v_ekziston.id
      returning * into v_rreshti;
    return v_rreshti;
  end if;

  if v_ekziston.id is not null then
    update public.organizatat o
      set emri = v_emri, numri_biznesit = v_nrb, domeni = v_domeni, qyteti = v_qyteti,
          universiteti = case when v_lloji = 'qender' then v_uni end,
          shenimi_ekipit = null, ndryshuar_me = now()
      where o.id = v_ekziston.id
      returning * into v_rreshti;
  else
    insert into public.organizatat (llogaria_id, lloji, emri, numri_biznesit, domeni, qyteti, universiteti)
    values (v_uid, v_lloji, v_emri, v_nrb, v_domeni, v_qyteti, case when v_lloji = 'qender' then v_uni end)
    returning * into v_rreshti;
  end if;

  -- profiles.organizata (emri që shfaqet te ekranet e vjetra) ndjek emrin e organizatës.
  update public.profiles p set organizata = left(v_emri, 80) where p.id = v_uid;
  return v_rreshti;
exception
  when unique_violation then
    raise exception 'Ky numër biznesi është i regjistruar tashmë nga një llogari tjetër.' using errcode = '23505';
end $$;
revoke execute on function public.regjistro_organizaten(text, text, text, text, text) from public, anon;
grant execute on function public.regjistro_organizaten(text, text, text, text, text) to authenticated;


-- Verifikimi: VETËM ekipi (service_role, SQL Editor-i). Asnjë grant për authenticated.
create or replace function public.verifiko_organizaten(p_id uuid, p_po boolean, p_shenimi text default null)
returns public.organizatat
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_rreshti public.organizatat;
begin
  update public.organizatat o
    set verifikuar = coalesce(p_po, false),
        verifikuar_me = case when p_po then now() end,
        shenimi_ekipit = left(p_shenimi, 300),
        ndryshuar_me = now()
    where o.id = p_id
    returning * into v_rreshti;
  if v_rreshti.id is null then
    raise exception 'Organizata s''u gjet' using errcode = 'P0002';
  end if;
  return v_rreshti;
end $$;
revoke execute on function public.verifiko_organizaten(uuid, boolean, text) from public, anon, authenticated;
grant execute on function public.verifiko_organizaten(uuid, boolean, text) to service_role;


-- ============================================================
-- 2 · Bllokimet (kërkues ↔ punëdhënës). Pa grant: shkruhen vetëm nga blloko_ftesen().
-- ============================================================
create table if not exists public.bllokimet (
  kerkuesi_id     uuid not null references auth.users (id) on delete cascade,
  punedhenesi_id  uuid not null references auth.users (id) on delete cascade,
  bllokoi         text not null check (bllokoi in ('kandidati', 'punedhenesi')),
  krijuar_me      timestamptz not null default now(),
  primary key (kerkuesi_id, punedhenesi_id)
);
alter table public.bllokimet enable row level security;
revoke all on public.bllokimet from anon, authenticated;


-- ============================================================
-- 3 · Kandidatët e dukshëm, me user_id: VETËM për funksionet security definer (revoke nga app-i)
-- ============================================================
-- Të njëjtat rregulla si te 20261125110000: pëlqimi (dukshmeria.anonim), kërkues, ≥ 60%, 90 ditë, kontrolli i fundit
-- për punën. E re: pa kandidatët që e kanë bllokuar këtë punëdhënës (ose që ai i bllokoi).
create or replace function public.kandidatet_brenda(p_punedhenesi uuid, p_puna_id text)
returns table (
  user_id          uuid,
  puna_id          text,
  h                text,
  perqindja        int,
  ke               jsonb,
  mungon           jsonb,
  burimi           text,
  krijuar_me       timestamptz,
  intervista_nota  int,
  intervista_nr    int
)
language sql stable security definer set search_path = '' as $$
  with punet_e_mia as (
    select p.id
    from public.punet p
    where p.pronari_id = p_punedhenesi
      and not p.private
      and (p_puna_id is null or p.id = p_puna_id)
  ),
  te_fundit as (
    select distinct on (g.user_id, g.puna_id)
      g.user_id, g.puna_id, g.perqindja, g.ke, g.mungon, g.burimi, g.krijuar_me
    from public.gatishmeria g
    join punet_e_mia m on m.id = g.puna_id
    order by g.user_id, g.puna_id, g.krijuar_me desc
  ),
  te_dukshem as (
    select f.*, md5(p_punedhenesi::text || ':' || f.puna_id || ':' || f.user_id::text) as h
    from te_fundit f
    join public.dukshmeria d on d.user_id = f.user_id and d.anonim
    join public.profiles pr on pr.id = f.user_id and pr.lloji = 'kerkues'
    where f.perqindja >= 60
      and f.krijuar_me > now() - interval '90 days'
      and not exists (
        select 1 from public.bllokimet b
        where b.kerkuesi_id = f.user_id and b.punedhenesi_id = p_punedhenesi
      )
  )
  select x.user_id, x.puna_id, x.h, x.perqindja, x.ke, x.mungon, x.burimi, x.krijuar_me, iv.nota, iv.nr::int
  from te_dukshem x
  left join lateral (
    select count(*) as nr,
           (array_agg(i.nota order by i.perfunduar_me desc nulls last, i.krijuar_me desc))[1] as nota
    from public.intervistat i
    where i.user_id = x.user_id
      and i.puna_id = x.puna_id
      and i.gjendja = 'perfunduar'
      and i.nota is not null
  ) iv on true
$$;
revoke execute on function public.kandidatet_brenda(uuid, text) from public, anon, authenticated;

-- Etiketa "Kandidati #K27" nga md5-ja (e njëjta formulë si te 20261125110000).
create or replace function public.etiketa_nga_h(p_h text)
returns text
language sql immutable set search_path = '' as $$
  select 'Kandidati #'
    || substr('ABCDEFGHJKLMNPRSTUVZ', 1 + get_byte(decode(substr(p_h, 1, 2), 'hex'), 0) % 20, 1)
    || (10 + (('x' || substr(p_h, 3, 4))::bit(16)::int % 90))::text
$$;
revoke execute on function public.etiketa_nga_h(text) from public, anon, authenticated;


-- ============================================================
-- 4 · kandidatet_anonim(): e njëjta formë si më parë, por vetëm për organizatë të verifikuar dhe pa të bllokuarit
-- ============================================================
create or replace function public.kandidatet_anonim(p_puna_id text default null)
returns table (
  puna_id          text,
  kodi             text,
  etiketa          text,
  perqindja        int,
  ke               text[],
  mungon           text[],
  burimi           text,
  llogaritur_kur   text,
  intervista_nota  int,
  intervista_nr    int
)
language plpgsql stable security definer set search_path = '' as $$
#variable_conflict use_column
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null or public.lloji_im() is distinct from 'punedhenes' then
    raise exception 'Vetëm për punëdhënësit' using errcode = '42501';
  end if;
  if not public.organizata_e_verifikuar() then
    raise exception 'Kompania juaj është në verifikim. Kandidatët shfaqen pasi ekipi ta verifikojë.' using errcode = 'KRV01';
  end if;

  return query
  select
    x.puna_id,
    substr(x.h, 1, 16),
    public.etiketa_nga_h(x.h),
    x.perqindja,
    public.etiketat_e_aftesive(x.ke),
    public.etiketat_e_aftesive(x.mungon),
    x.burimi,
    case
      when x.krijuar_me > now() - interval '7 days' then 'kete_jave'
      when x.krijuar_me > now() - interval '30 days' then 'kete_muaj'
      else 'me_heret'
    end,
    x.intervista_nota,
    x.intervista_nr
  from public.kandidatet_brenda(v_uid, p_puna_id) x
  order by x.perqindja desc, x.intervista_nota desc nulls last, 2;
end $$;
revoke execute on function public.kandidatet_anonim(text) from public, anon;
grant execute on function public.kandidatet_anonim(text) to authenticated;


-- numrat_e_pozitave(): si më parë; organizata e paverifikuar merr gati = 0 (s'ka kandidatë për të) në vend të gabimit,
-- që lista e pozitave të hapet edhe gjatë verifikimit.
create or replace function public.numrat_e_pozitave()
returns table (puna_id text, gati bigint, ruajtur bigint, kontrolluan bigint)
language plpgsql stable security definer set search_path = '' as $$
#variable_conflict use_column
declare
  v_uid uuid := auth.uid();
  v_verifikuar boolean := public.organizata_e_verifikuar();
  k_min constant bigint := 5;
begin
  if v_uid is null or public.lloji_im() is distinct from 'punedhenes' then
    raise exception 'Vetëm për punëdhënësit' using errcode = '42501';
  end if;

  return query
  select
    n.id,
    n.gati,
    case when n.ruajtur >= k_min then n.ruajtur end,
    case when n.kontrolluan >= k_min then n.kontrolluan end
  from (
    select
      p.id,
      p.krijuar_me,
      case when v_verifikuar then (select count(*) from public.kandidatet_brenda(v_uid, p.id)) else 0 end as gati,
      (select count(*) from public.punet_e_ruajtura r where r.puna_id = p.id) as ruajtur,
      (select count(distinct g.user_id) from public.gatishmeria g where g.puna_id = p.id) as kontrolluan
    from public.punet p
    where p.pronari_id = v_uid and not p.private
  ) n
  order by n.krijuar_me desc;
end $$;
revoke execute on function public.numrat_e_pozitave() from public, anon;
grant execute on function public.numrat_e_pozitave() to authenticated;


-- ============================================================
-- 5 · Përmbledhja anonime e CV-së (e përdor kandidatet_e_pozites() te 20261129110000_ftesat.sql)
-- ============================================================
-- kandidatet_e_pozites() kthen çka kthen kandidatet_anonim(), plus:
--   cv         përmbledhja anonime e CV-së së fundit të analizuar: nota e CV-së, sa përvoja dhe projekte (vetëm numri),
--                gjuhët (emri + niveli, vetëm si etiketë e shkurtër) dhe aftësitë (etiketat_e_aftesive). Kurrë emri,
--                email-i, telefoni, qyteti, datëlindja, institucioni, vendet e punës apo teksti.
--   certifikatat TODO (PP14 / Mëso): s'ekziston ende tabela public.certifikatat. Kur të ekzistojë, lexohet këtu përmes
--                një view-je security definer (vetëm emri i certifikatës dhe kodi publik). Deri atëherë: '{}'.
--   ftesa_id, faza  ftesa ime për këtë kandidat te kjo pozitë, nëse ekziston (20261129110000_ftesat.sql).
create or replace function public.cv_permbledhja_anonime(p_user_id uuid)
returns jsonb
language sql stable security definer set search_path = '' as $$
  with e_fundit as (
    select r.nota, r.analiza -> 'cv' as cv
    from public.cv_reviews r
    where r.user_id = p_user_id
    order by r.krijuar_me desc
    limit 1
  )
  select case when e.nota is null then null else jsonb_build_object(
    'nota', e.nota,
    'pervoja', case when jsonb_typeof(e.cv -> 'pervoja') = 'array' then jsonb_array_length(e.cv -> 'pervoja') else 0 end,
    'projektet', case when jsonb_typeof(e.cv -> 'projektet') = 'array' then jsonb_array_length(e.cv -> 'projektet') else 0 end,
    'gjuhet', coalesce((
      select jsonb_agg(trim(g ->> 'gjuha') || ' ' || trim(g ->> 'niveli'))
      from jsonb_array_elements(case when jsonb_typeof(e.cv -> 'gjuhet') = 'array' then e.cv -> 'gjuhet' else '[]' end) as x (g)
      where jsonb_typeof(g) = 'object'
        and trim(g ->> 'gjuha') ~ '^[[:alpha:]ëËçÇäöüÄÖÜß ]{2,20}$'
        and trim(g ->> 'niveli') ~* '^(A1|A2|B1|B2|C1|C2|amtare)$'
    ), '[]'::jsonb),
    'aftesite', to_jsonb(public.etiketat_e_aftesive((
      select coalesce(jsonb_agg(jsonb_build_object('aftesia', a)), '[]'::jsonb)
      from jsonb_array_elements_text(case when jsonb_typeof(e.cv -> 'aftesite') = 'array' then e.cv -> 'aftesite' else '[]' end) as y (a)
    )))
  ) end
  from (select 1) s
  left join e_fundit e on true
$$;
revoke execute on function public.cv_permbledhja_anonime(uuid) from public, anon, authenticated;


-- ============================================================
-- 6 · Pozitat e mia: ndrysho (me kërkesat) dhe mbyll / rihap
-- ============================================================
-- Grant-i i kolonave të J6 s'e lejon aktive dhe kerkesat nga app-i (me qëllim: rreshtat e portaleve i shkruan
-- Edge Function). Këtu pronari (punëdhënës ose qendër) ndryshon vetëm shpalljet e veta "perdoruesi", jo private.
-- Kërkesat: vetëm lista të shkurtra tekstesh (kërkesat, përparësitë, gjuhët) dhe dy fusha tekst (përvoja, paga).
create or replace function public.lista_tekstesh_ok(p jsonb, p_maks int, p_gjatesia int)
returns boolean
language sql immutable set search_path = '' as $$
  select p is null or (
    jsonb_typeof(p) = 'array'
    and jsonb_array_length(p) <= p_maks
    and not exists (
      select 1 from jsonb_array_elements(p) e
      where jsonb_typeof(e) <> 'string' or char_length(e #>> '{}') not between 1 and p_gjatesia
    )
  )
$$;
revoke execute on function public.lista_tekstesh_ok(jsonb, int, int) from public, anon, authenticated;

create or replace function public.ruaj_poziten(
  p_id text,
  p_titulli text,
  p_qyteti text,
  p_roli text,
  p_pershkrimi text,
  p_aftesite text[],
  p_kerkesat jsonb
)
returns text
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_kerkesat jsonb;
  v_permbledhja text := left(regexp_replace(trim(coalesce(p_pershkrimi, '')), '\s+', ' ', 'g'), 240);
begin
  if v_uid is null or public.lloji_im() not in ('punedhenes', 'qender') then
    raise exception 'Vetëm për kompanitë dhe qendrat' using errcode = '42501';
  end if;
  if not exists (
    select 1 from public.punet p
    where p.id = p_id and p.pronari_id = v_uid and p.burimi = 'perdoruesi' and not p.private
  ) then
    raise exception 'Kjo pozitë s''është e jotja' using errcode = '42501';
  end if;
  if p_kerkesat is not null and (
       jsonb_typeof(p_kerkesat) <> 'object'
       or not public.lista_tekstesh_ok(p_kerkesat -> 'kerkesat', 6, 160)
       or not public.lista_tekstesh_ok(p_kerkesat -> 'perparesi', 4, 160)
       or not public.lista_tekstesh_ok(p_kerkesat -> 'gjuhet', 5, 40)
       or char_length(coalesce(p_kerkesat ->> 'pervoja', '')) > 120
       or char_length(coalesce(p_kerkesat ->> 'paga', '')) > 80
     ) then
    raise exception 'Kërkesat s''janë në formën e duhur' using errcode = '22023';
  end if;
  -- Vetëm fushat e lejuara ruhen (çdo çelës tjetër hidhet). "permbledhja" = fillimi i përshkrimit, që lexoKerkesat
  -- në app ta pranojë objektin (pa të, ekrani tregon vetëm përshkrimin).
  v_kerkesat := case when p_kerkesat is null then null else jsonb_strip_nulls(jsonb_build_object(
    'permbledhja', coalesce(nullif(v_permbledhja, ''), left(trim(p_titulli), 240)),
    'kerkesat', coalesce(p_kerkesat -> 'kerkesat', '[]'::jsonb),
    'perparesi', coalesce(p_kerkesat -> 'perparesi', '[]'::jsonb),
    'gjuhet', coalesce(p_kerkesat -> 'gjuhet', '[]'::jsonb),
    'pervoja', nullif(trim(p_kerkesat ->> 'pervoja'), ''),
    'paga', nullif(trim(p_kerkesat ->> 'paga'), '')
  )) end;

  update public.punet p
    set titulli = trim(p_titulli),
        qyteti = trim(p_qyteti),
        roli = p_roli,
        pershkrimi = coalesce(p_pershkrimi, ''),
        aftesite = coalesce(p_aftesite, '{}'),
        kerkesat = v_kerkesat
    where p.id = p_id;
  return p_id;
end $$;
revoke execute on function public.ruaj_poziten(text, text, text, text, text, text[], jsonb) from public, anon;
grant execute on function public.ruaj_poziten(text, text, text, text, text, text[], jsonb) to authenticated;

-- Mbyll (aktive = false) ose rihap një pozitë timen. E mbyllura s'del më te kërkuesit (listoPunet lexon vetëm aktive)
-- dhe te mysafiri (RLS: not private and aktive); ftesat ekzistuese vazhdojnë, të reja s'dërgohen.
create or replace function public.mbyll_poziten(p_id text, p_mbyll boolean)
returns boolean
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_n int;
begin
  if v_uid is null or public.lloji_im() not in ('punedhenes', 'qender') then
    raise exception 'Vetëm për kompanitë dhe qendrat' using errcode = '42501';
  end if;
  update public.punet p set aktive = not coalesce(p_mbyll, true)
    where p.id = p_id and p.pronari_id = v_uid and p.burimi = 'perdoruesi' and not p.private;
  get diagnostics v_n = row_count;
  if v_n = 0 then
    raise exception 'Kjo pozitë s''është e jotja' using errcode = '42501';
  end if;
  return not coalesce(p_mbyll, true);
end $$;
revoke execute on function public.mbyll_poziten(text, boolean) from public, anon;
grant execute on function public.mbyll_poziten(text, boolean) to authenticated;

-- ============================================================
-- 7 · Të dhënat demo (supabase/sql/demo-qendra.sql) s'u shfaqen përdoruesve të vërtetë
-- ============================================================
-- punet.demo: pozitat e kompanive demo. llogarite_demo: llogaritë që i shohin të dhënat demo (qendra demo, studentët dhe
-- kompanitë demo; seed-i i shton vetë, ekipi mund të shtojë llogarinë demo të kërkuesit me SQL). Pa grant për app-in.
alter table public.punet add column if not exists demo boolean not null default false;

create table if not exists public.llogarite_demo (
  user_id     uuid primary key references auth.users (id) on delete cascade,
  burimi      text not null default 'dore' check (burimi in ('dore', 'demo-qendra.sql')),  -- kush e shtoi: pastrimi heq vetëm të veten
  krijuar_me  timestamptz not null default now()
);
alter table public.llogarite_demo enable row level security;
revoke all on public.llogarite_demo from anon, authenticated;

-- A jam llogari demo? (security definer: tabela s'ka grant; kthen vetëm po/jo për veten.)
create or replace function public.jam_demo()
returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.llogarite_demo d where d.user_id = auth.uid())
$$;
revoke execute on function public.jam_demo() from public, anon;
grant execute on function public.jam_demo() to authenticated;

-- Leximi i punëve (si te 20261118100000), plus: pozitat demo i sheh vetëm pronari dhe një llogari demo.
drop policy if exists "punet_lexo" on public.punet;
create policy "punet_lexo" on public.punet
  for select to authenticated
  using ((public.lloji_im() = 'kerkues' and not private and (not demo or public.jam_demo())) or pronari_id = auth.uid());

-- Mysafiri (si te 20261125120000): asnjë pozitë demo.
grant select (demo) on public.punet to anon;
drop policy if exists "punet_lexo_mysafiri" on public.punet;
create policy "punet_lexo_mysafiri" on public.punet
  for select to anon
  using (not private and aktive and not demo);


notify pgrst, 'reload schema';
