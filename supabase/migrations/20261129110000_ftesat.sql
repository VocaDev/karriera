-- PP11 + §3 · 29.11 · Ftesat (punëdhënësi fton një kandidat anonim), pipeline-i, zbulimi i identitetit dhe biseda anonime
-- për çdo ftesë: kontaktet e bllokuara para zbulimit, raporto, blloko, kufijtë.
--
-- RENDI: pas 20261129100000_organizatat.sql (organizata_e_verifikuar(), bllokimet, kandidatet_brenda()).
-- Mund të ekzekutohet disa herë. NUK është aplikuar live: e aplikon Genti. Biseda provohet fillimisht vetëm me
-- llogaritë e ekipit (vendimi i Gentit, plani 3.12).
--
-- Rregulli i artë (plani 3.1): asnjë rrugë drejt user_id-së, emrit, email-it, telefonit, fotos apo CV-së së kërkuesit
-- për punëdhënësin para se kërkuesi ta ndajë vetë identitetin. E zbaton baza:
--   ftesat              ka kerkuesi_id, prandaj app-i s'ka AS grant AS policy mbi të. Lexohet vetëm përmes funksioneve
--                       security definer që s'e kthejnë kurrë kerkuesi_id (as punedhenesi_id).
--   ftesa_mesazhet      lexohet nga të dy anët (RLS: jam_ne_ftese), por s'ka id të dërguesit: vetëm "ana"
--                       ('kandidati' / 'punedhenesi' / 'sistemi'). Shkruhet vetëm nga dergo_mesazhin().
--                       Realtime (postgres_changes) e zbaton të njëjtin RLS për INSERT.
--   ftesa_identiteti    krijohet VETËM nga zbulo_identitetin() (vetëm kërkuesi, vetëm çka zgjodhi, si kopje).
--   raportimet, kontakt_perpjekjet   pa grant për app-in.
--
-- Pipeline-i (src/lib/pipeline.ts është pasqyra në app, me teste):
--   ftuar → pranuar (kandidati) | refuzuar (të dy)
--   pranuar → interviste (punëdhënësi) | refuzuar (të dy)
--   interviste → oferte (punëdhënësi) | refuzuar (të dy)
--   oferte → punesuar (të dy) | refuzuar (të dy)
--   punesuar, refuzuar: fundi.
-- Refuzimi i kandidatit i tregohet punëdhënësit si "Kandidati s'është i lirë tani" (plani 3.4).


-- ============================================================
-- 1 · Kontaktet para zbulimit: public.ka_kontakt() = arsyejaEKontaktit() te src/lib/bisedat-kontakti.ts
-- ============================================================
-- Rregull për rregull si në app (rastet e përbashkëta: tests/kontakti-rastet.json). PG: \y = kufiri i fjalës.
create or replace function public.ka_kontakt(p_teksti text)
returns boolean
language plpgsql immutable set search_path = '' as $$
declare
  t text;
  d text;
  tld constant text := 'com|net|org|al|de|io|me|co|info|biz|xyz|app|dev|eu|ch|at|uk|us|ks|rks|link|ly|to|gg|page|site|online|store|tech';
  fjalet constant text[] := array[
    'zero','nje','dy','tre','kater','pese','gjashte','shtate','tete','nente',
    'one','two','three','four','five','six','seven','eight','nine',
    'null','eins','zwei','drei','vier','funf','fuenf','sechs','sieben','acht','neun'];
  shifrat constant text[] := array[
    '0','1','2','3','4','5','6','7','8','9',
    '1','2','3','4','5','6','7','8','9',
    '0','1','2','3','4','5','5','6','7','8','9'];
  i int;
begin
  if p_teksti is null then
    return false;
  end if;
  -- Normalizimi (normalizoTekstin): shkronja të vogla, pa theks, pa shenja të padukshme, një hapësirë.
  t := lower(p_teksti);
  t := regexp_replace(t, '[' || chr(8203) || chr(8204) || chr(8205) || chr(8288) || chr(65279) || ']', '', 'g');
  t := replace(replace(t, 'ß', 'ss'), 'ẞ', 'ss');
  t := translate(t, 'ëçéèêáàâäíìîóòôöúùûüËÇÉÈÊÁÀÂÄÍÌÎÓÒÔÖÚÙÛÜ', 'eceeeaaaaiiioooouuuueceeeaaaaiiioooouuuu');
  t := trim(regexp_replace(t, '\s+', ' ', 'g'));
  -- Përjashtimet teknike: ASP.NET, .NET, Socket.IO.
  t := replace(t, 'asp.net', 'aspnet');
  t := regexp_replace(t, '(^|[[:space:]#(])\.net\y', '\1dotnet', 'g');
  t := replace(t, 'socket.io', 'socketio');

  -- Email-i dhe anashkalimet e tij.
  if t ~ '[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}' then return true; end if;
  if t ~ '[([{][[:space:]]*(at|et|dot|pike|punkt|punt)[[:space:]]*[])}]' then return true; end if;
  if t ~ ('[[:space:]](at|et|ett)[[:space:]]+[a-z0-9-]+[[:space:]]*(\.|[[:space:]](dot|pike|punkt|punt)[[:space:]])[[:space:]]*(' || tld || ')\y') then
    return true;
  end if;
  if t ~ ('\y(dot|pike|punkt|punt)[[:space:]]+(' || tld || ')\y') then return true; end if;
  if t ~ '\y(gmail|hotmail|yahoo|icloud|protonmail|gmx)\y' then return true; end if;

  -- Linqet dhe domenet.
  if t ~ '(https?://|www\.|\yt\.me/|\ywa\.me/)' then return true; end if;
  if t ~ ('\y[a-z0-9-]{2,}\.(' || tld || ')\y') then return true; end if;

  -- Llogaritë sociale.
  if t ~ '(^|[^a-z0-9])@(?=[a-z0-9_.]{2,})[a-z0-9_.]*[a-z]' then return true; end if;
  if t ~ '\y(whatsapp|whats app|watsap|wotsap|viber|instagram|insta|telegram|linkedin|linked in|facebook|fb|tiktok|tik tok|snapchat|messenger|skype|discord)\y' then
    return true;
  end if;

  -- 6+ fjalë-numra njëra pas tjetrës ("zero katër katër …").
  if t ~ ('(\y(' || array_to_string(fjalet, '|') || ')\y[[:space:],.-]*){6,}') then return true; end if;

  -- Telefoni: pa datat, fjalët → shifra, pa ndarësit mes shifrave.
  d := regexp_replace(t, '\y[0-9]{1,2}[./-][0-9]{1,2}[./-][0-9]{2,4}\y', ' ', 'g');
  d := regexp_replace(d, '\y[0-9]{4}-[0-9]{1,2}-[0-9]{1,2}\y', ' ', 'g');
  for i in 1 .. array_length(fjalet, 1) loop
    d := regexp_replace(d, '\y' || fjalet[i] || '\y', shifrat[i], 'g');
  end loop;
  d := regexp_replace(d, '\+[[:space:]]+(?=[0-9])', '+', 'g');
  d := regexp_replace(d, '([0-9])[[:space:].()/-]{1,3}(?=[0-9])', '\1', 'g');
  if d ~ '(\+[0-9]{7,}|(^|[^0-9])0[0-9]{7,}|[0-9]{9,})' then return true; end if;

  return false;
end $$;
revoke execute on function public.ka_kontakt(text) from public, anon;
grant execute on function public.ka_kontakt(text) to authenticated;


-- ============================================================
-- 2 · Pipeline-i
-- ============================================================
create or replace function public.kalimi_lejohet(p_nga text, p_ne text, p_ana text)
returns boolean
language sql immutable set search_path = '' as $$
  select case p_nga
    when 'ftuar' then (p_ne = 'pranuar' and p_ana = 'kandidati') or p_ne = 'refuzuar'
    when 'pranuar' then (p_ne = 'interviste' and p_ana = 'punedhenesi') or p_ne = 'refuzuar'
    when 'interviste' then (p_ne = 'oferte' and p_ana = 'punedhenesi') or p_ne = 'refuzuar'
    when 'oferte' then p_ne in ('punesuar', 'refuzuar')
    else false
  end and p_ana in ('kandidati', 'punedhenesi')
$$;
revoke execute on function public.kalimi_lejohet(text, text, text) from public, anon;
grant execute on function public.kalimi_lejohet(text, text, text) to authenticated;


-- ============================================================
-- 3 · Tabelat
-- ============================================================
create table if not exists public.ftesat (
  id                 uuid primary key default gen_random_uuid(),
  puna_id            text not null references public.punet (id) on delete cascade,
  punedhenesi_id     uuid not null references auth.users (id) on delete cascade,
  kerkuesi_id        uuid not null references auth.users (id) on delete cascade,
  pseudonimi         text not null check (char_length(pseudonimi) <= 40),  -- "Kandidati #K27", si te lista
  kodi               text not null check (kodi ~ '^[0-9a-f]{16}$'),         -- kodi i listës për këtë punëdhënës + punë
  lloji              text not null check (lloji in ('apliko', 'bisede')),
  faza               text not null default 'ftuar'
                     check (faza in ('ftuar', 'pranuar', 'interviste', 'oferte', 'punesuar', 'refuzuar')),
  refuzoi            text check (refuzoi in ('kandidati', 'punedhenesi')),
  zbuluar_me         timestamptz,
  bllokuar           boolean not null default false,
  kerkuesi_lexoi     timestamptz,
  punedhenesi_lexoi  timestamptz,
  mesazhi_fundit_me  timestamptz not null default now(),
  krijuar_me         timestamptz not null default now(),
  ndryshuar_me       timestamptz not null default now(),
  unique (punedhenesi_id, puna_id, kerkuesi_id)
);
create index if not exists ftesat_e_punedhenesit on public.ftesat (punedhenesi_id, mesazhi_fundit_me desc);
create index if not exists ftesat_e_kerkuesit on public.ftesat (kerkuesi_id, mesazhi_fundit_me desc);
alter table public.ftesat enable row level security;
revoke all on public.ftesat from anon, authenticated;   -- vetëm përmes funksioneve

create table if not exists public.ftesa_mesazhet (
  id          uuid primary key default gen_random_uuid(),
  ftesa_id    uuid not null references public.ftesat (id) on delete cascade,
  ana         text not null check (ana in ('kandidati', 'punedhenesi', 'sistemi')),  -- kurrë id e dërguesit
  teksti      text not null check (char_length(teksti) between 1 and 2000),
  klienti_id  uuid,                                                                 -- idempotenca pas rrjetit të dobët
  krijuar_me  timestamptz not null default now(),
  unique (ftesa_id, klienti_id)
);
create index if not exists ftesa_mesazhet_rendi on public.ftesa_mesazhet (ftesa_id, krijuar_me);
alter table public.ftesa_mesazhet enable row level security;

create table if not exists public.ftesa_identiteti (
  ftesa_id   uuid primary key references public.ftesat (id) on delete cascade,
  emri       text check (char_length(emri) <= 80),
  email      text check (char_length(email) <= 200),
  telefoni   text check (char_length(telefoni) <= 30),
  ndare_me   timestamptz not null default now()
);
alter table public.ftesa_identiteti enable row level security;
revoke all on public.ftesa_identiteti from anon, authenticated;

create table if not exists public.raportimet (
  id          uuid primary key default gen_random_uuid(),
  ftesa_id    uuid references public.ftesat (id) on delete set null,
  raportoi    text not null check (raportoi in ('kandidati', 'punedhenesi')),
  arsyeja     text not null
              check (arsyeja in ('ngacmim', 'spam', 'kontakt_para_zbulimit', 'mashtrim', 'diskriminim', 'tjeter')),
  shenimi     text check (char_length(shenimi) <= 500),
  kopja       jsonb not null default '[]',   -- mesazhet e fundit (ana, teksti, ora), ruhen 90 ditë (§10b)
  gjendja     text not null default 'hapur' check (gjendja in ('hapur', 'shqyrtuar')),
  raportues_id uuid references auth.users (id) on delete set null,  -- vetëm për kufirin e raportimeve; s'del askund
  anonimizuar boolean not null default false,  -- true = biseda u fshi, raportimi i hapur u mbajt pa të dhëna personale
  krijuar_me  timestamptz not null default now()
);
alter table public.raportimet enable row level security;
revoke all on public.raportimet from anon, authenticated;

-- Përpjekjet me kontakte para zbulimit: vetëm ora (pa tekst), për pauzën 10-minutëshe.
create table if not exists public.kontakt_perpjekjet (
  id          bigint generated always as identity primary key,
  user_id     uuid not null references auth.users (id) on delete cascade,
  krijuar_me  timestamptz not null default now()
);
create index if not exists kontakt_perpjekjet_ora on public.kontakt_perpjekjet (user_id, krijuar_me desc);
alter table public.kontakt_perpjekjet enable row level security;
revoke all on public.kontakt_perpjekjet from anon, authenticated;


-- ============================================================
-- 4 · Ndihmësit e anëve
-- ============================================================
-- Ana ime në këtë ftesë: 'kandidati', 'punedhenesi' ose null. Brendshëm (revoke).
create or replace function public.ana_ime_ne_ftese(p_id uuid)
returns text
language sql stable security definer set search_path = '' as $$
  select case
    when f.kerkuesi_id = auth.uid() then 'kandidati'
    when f.punedhenesi_id = auth.uid() then 'punedhenesi'
  end
  from public.ftesat f where f.id = p_id
$$;
revoke execute on function public.ana_ime_ne_ftese(uuid) from public, anon, authenticated;

-- Për RLS-in e mesazheve (security definer, që policy-ja të mos varet nga grant-et e ftesat).
create or replace function public.jam_ne_ftese(p_id uuid)
returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.ftesat f
    where f.id = p_id and auth.uid() is not null and (f.kerkuesi_id = auth.uid() or f.punedhenesi_id = auth.uid())
  )
$$;
revoke execute on function public.jam_ne_ftese(uuid) from public, anon;
grant execute on function public.jam_ne_ftese(uuid) to authenticated;

revoke all on public.ftesa_mesazhet from anon, authenticated;
grant select on public.ftesa_mesazhet to authenticated;
drop policy if exists "ftesa_mesazhet_lexo" on public.ftesa_mesazhet;
create policy "ftesa_mesazhet_lexo" on public.ftesa_mesazhet
  for select to authenticated
  using (public.jam_ne_ftese(ftesa_id));

-- Mesazh sistemi (brendshëm).
create or replace function public.mesazh_sistemi(p_id uuid, p_teksti text)
returns void
language sql volatile security definer set search_path = '' as $$
  insert into public.ftesa_mesazhet (ftesa_id, ana, teksti) values (p_id, 'sistemi', p_teksti);
  update public.ftesat set mesazhi_fundit_me = now(), ndryshuar_me = now() where id = p_id;
$$;
revoke execute on function public.mesazh_sistemi(uuid, text) from public, anon, authenticated;


-- ============================================================
-- 5 · Punëdhënësi: fton një kandidat anonim
-- ============================================================
-- Kandidati gjendet nga kodi i listës (16 hex), duke rillogaritur md5-në mbi kandidatët e dukshëm të punës SË TIJ:
-- punëdhënësi s'e prek kurrë user_id-në. Vetëm kompani e verifikuar, pozitë e vet aktive, kandidat jo i bllokuar.
-- Kufiri: 20 ftesa në ditë. Mesazhi i parë (opsional) kalon kontrollin e kontakteve.
create or replace function public.fto_kandidatin(
  p_puna_id text,
  p_kodi text,
  p_lloji text,
  p_mesazhi text default null
)
returns uuid
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_kandidati record;
  v_id uuid;
  v_mesazhi text := nullif(trim(coalesce(p_mesazhi, '')), '');
begin
  if v_uid is null or public.lloji_im() is distinct from 'punedhenes' then
    raise exception 'Vetëm për punëdhënësit' using errcode = '42501';
  end if;
  if not public.organizata_e_verifikuar() then
    raise exception 'Kompania juaj është në verifikim. Ftesat hapen pasi ekipi ta verifikojë.' using errcode = 'KRV01';
  end if;
  if p_lloji not in ('apliko', 'bisede') then
    raise exception 'Lloji i ftesës s''njihet' using errcode = '22023';
  end if;
  if not exists (
    select 1 from public.punet p
    where p.id = p_puna_id and p.pronari_id = v_uid and not p.private and p.aktive
  ) then
    raise exception 'Pozita është e mbyllur ose s''është e jotja' using errcode = '42501';
  end if;
  if v_mesazhi is not null and char_length(v_mesazhi) > 500 then
    raise exception 'Mesazhi është shumë i gjatë (maks. 500 shenja)' using errcode = '22023';
  end if;
  if v_mesazhi is not null and public.ka_kontakt(v_mesazhi) then
    raise exception 'Kontaktet s''dërgohen derisa kandidati ta ndajë identitetin.' using errcode = 'KRK01';
  end if;
  if (select count(*) from public.ftesat f where f.punedhenesi_id = v_uid and f.krijuar_me > now() - interval '1 day') >= 20 then
    raise exception 'Keni arritur kufirin: 20 ftesa në ditë.' using errcode = 'KRL01';
  end if;

  select x.user_id, x.h into v_kandidati
  from public.kandidatet_brenda(v_uid, p_puna_id) x
  where substr(x.h, 1, 16) = p_kodi;
  if not found then
    raise exception 'Ky kandidat s''shfaqet më te lista' using errcode = 'P0002';
  end if;

  insert into public.ftesat (puna_id, punedhenesi_id, kerkuesi_id, pseudonimi, kodi, lloji)
  values (p_puna_id, v_uid, v_kandidati.user_id, public.etiketa_nga_h(v_kandidati.h), p_kodi, p_lloji)
  on conflict (punedhenesi_id, puna_id, kerkuesi_id) do nothing
  returning id into v_id;
  if v_id is null then
    raise exception 'Ky kandidat është ftuar tashmë për këtë pozitë' using errcode = '23505';
  end if;

  insert into public.ftesa_mesazhet (ftesa_id, ana, teksti)
  values (v_id, 'sistemi', case when p_lloji = 'apliko' then 'Ftesë për të aplikuar.' else 'Ftesë për një bisedë.' end);
  if v_mesazhi is not null then
    insert into public.ftesa_mesazhet (ftesa_id, ana, teksti) values (v_id, 'punedhenesi', v_mesazhi);
  end if;
  update public.ftesat set punedhenesi_lexoi = now() where id = v_id;
  return v_id;
end $$;
revoke execute on function public.fto_kandidatin(text, text, text, text) from public, anon;
grant execute on function public.fto_kandidatin(text, text, text, text) to authenticated;


-- ============================================================
-- 6 · Listat (pa kerkuesi_id, pa punedhenesi_id)
-- ============================================================
create or replace function public.ftesat_e_punedhenesit(p_puna_id text default null)
returns table (
  id                 uuid,
  puna_id            text,
  titulli            text,
  pseudonimi         text,
  kodi               text,
  lloji              text,
  faza               text,
  refuzoi            text,
  zbuluar            boolean,
  emri               text,     -- vetëm pas zbulimit dhe vetëm nëse kandidati e ndau emrin
  bllokuar           boolean,
  mesazhi_fundit     text,
  mesazhi_fundit_me  timestamptz,
  te_palexuara       boolean,
  krijuar_me         timestamptz
)
language plpgsql stable security definer set search_path = '' as $$
#variable_conflict use_column
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null or public.lloji_im() is distinct from 'punedhenes' then
    raise exception 'Vetëm për punëdhënësit' using errcode = '42501';
  end if;
  return query
  select f.id, f.puna_id, p.titulli, f.pseudonimi, f.kodi, f.lloji, f.faza, f.refuzoi,
         f.zbuluar_me is not null, fi.emri, f.bllokuar,
         left(m.teksti, 120), f.mesazhi_fundit_me,
         exists (
           select 1 from public.ftesa_mesazhet x
           where x.ftesa_id = f.id and x.ana <> 'punedhenesi'
             and x.krijuar_me > coalesce(f.punedhenesi_lexoi, '-infinity'::timestamptz)
         ),
         f.krijuar_me
  from public.ftesat f
  join public.punet p on p.id = f.puna_id
  left join public.ftesa_identiteti fi on fi.ftesa_id = f.id
  left join lateral (
    select x.teksti from public.ftesa_mesazhet x where x.ftesa_id = f.id order by x.krijuar_me desc limit 1
  ) m on true
  where f.punedhenesi_id = v_uid and (p_puna_id is null or f.puna_id = p_puna_id)
  order by f.mesazhi_fundit_me desc;
end $$;
revoke execute on function public.ftesat_e_punedhenesit(text) from public, anon;
grant execute on function public.ftesat_e_punedhenesit(text) to authenticated;

create or replace function public.ftesat_e_mia()
returns table (
  id                   uuid,
  puna_id              text,
  titulli              text,
  kompania             text,
  qyteti               text,
  kompania_verifikuar  boolean,
  pseudonimi           text,
  lloji                text,
  faza                 text,
  refuzoi              text,
  zbuluar              boolean,
  bllokuar             boolean,
  mesazhi_fundit       text,
  mesazhi_fundit_me    timestamptz,
  te_palexuara         boolean,
  krijuar_me           timestamptz
)
language plpgsql stable security definer set search_path = '' as $$
#variable_conflict use_column
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null or public.lloji_im() is distinct from 'kerkues' then
    raise exception 'Vetëm për kërkuesit e punës' using errcode = '42501';
  end if;
  return query
  select f.id, f.puna_id, p.titulli, coalesce(o.emri, p.kompania), p.qyteti, coalesce(o.verifikuar, false),
         f.pseudonimi, f.lloji, f.faza, f.refuzoi, f.zbuluar_me is not null, f.bllokuar,
         left(m.teksti, 120), f.mesazhi_fundit_me,
         exists (
           select 1 from public.ftesa_mesazhet x
           where x.ftesa_id = f.id and x.ana <> 'kandidati'
             and x.krijuar_me > coalesce(f.kerkuesi_lexoi, '-infinity'::timestamptz)
         ),
         f.krijuar_me
  from public.ftesat f
  join public.punet p on p.id = f.puna_id
  left join public.organizatat o on o.llogaria_id = f.punedhenesi_id
  left join lateral (
    select x.teksti from public.ftesa_mesazhet x where x.ftesa_id = f.id order by x.krijuar_me desc limit 1
  ) m on true
  where f.kerkuesi_id = v_uid
  order by f.mesazhi_fundit_me desc;
end $$;
revoke execute on function public.ftesat_e_mia() from public, anon;
grant execute on function public.ftesat_e_mia() to authenticated;

-- Sa ftesa kanë diçka të re për mua (badge-i i rreshtit te Profili / tab-i Ftesat). Vetëm numri.
create or replace function public.numri_i_ftesave_te_reja()
returns int
language sql stable security definer set search_path = '' as $$
  select count(*)::int
  from public.ftesat f
  where (f.kerkuesi_id = auth.uid() or f.punedhenesi_id = auth.uid())
    and exists (
      select 1 from public.ftesa_mesazhet x
      where x.ftesa_id = f.id
        and x.ana <> case when f.kerkuesi_id = auth.uid() then 'kandidati' else 'punedhenesi' end
        and x.krijuar_me > coalesce(
          case when f.kerkuesi_id = auth.uid() then f.kerkuesi_lexoi else f.punedhenesi_lexoi end,
          '-infinity'::timestamptz)
    )
$$;
revoke execute on function public.numri_i_ftesave_te_reja() from public, anon;
grant execute on function public.numri_i_ftesave_te_reja() to authenticated;


-- Një ftesë për ekranin e saj (të dyja anët). Profili anonim llogaritet live nga kontrolli i fundit për këtë punë:
-- vetëm përqindja, etiketat e aftesive dhe nota e intervistës. Identiteti vetëm pas zbulimit.
create or replace function public.ftesa_e_detajuar(p_id uuid)
returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_ana text := public.ana_ime_ne_ftese(p_id);
  f public.ftesat;
  v_puna public.punet;
  v_org public.organizatat;
  v_profili jsonb;
  v_identiteti jsonb;
begin
  if v_ana is null then
    raise exception 'Kjo ftesë s''është e jotja' using errcode = '42501';
  end if;
  select * into f from public.ftesat where id = p_id;
  select * into v_puna from public.punet where id = f.puna_id;
  select * into v_org from public.organizatat where llogaria_id = f.punedhenesi_id;

  select jsonb_build_object(
           'perqindja', g.perqindja,
           'ke', to_jsonb(public.etiketat_e_aftesive(g.ke)),
           'mungon', to_jsonb(public.etiketat_e_aftesive(g.mungon)),
           'intervista_nota', (
             select i.nota from public.intervistat i
             where i.user_id = f.kerkuesi_id and i.puna_id = f.puna_id and i.gjendja = 'perfunduar' and i.nota is not null
             order by i.perfunduar_me desc nulls last limit 1))
    into v_profili
  from public.gatishmeria g
  where g.user_id = f.kerkuesi_id and g.puna_id = f.puna_id
  order by g.krijuar_me desc
  limit 1;

  select jsonb_build_object('emri', i.emri, 'email', i.email, 'telefoni', i.telefoni, 'ndare_me', i.ndare_me)
    into v_identiteti
  from public.ftesa_identiteti i where i.ftesa_id = p_id;

  return jsonb_build_object(
    'id', f.id,
    'ana', v_ana,
    'puna_id', f.puna_id,
    'titulli', v_puna.titulli,
    'kompania', coalesce(v_org.emri, v_puna.kompania),
    'qyteti', v_puna.qyteti,
    'kompania_verifikuar', coalesce(v_org.verifikuar, false),
    'pozita_aktive', v_puna.aktive,
    'pseudonimi', f.pseudonimi,
    'kodi', case when v_ana = 'punedhenesi' then f.kodi end,
    'lloji', f.lloji,
    'faza', f.faza,
    'refuzoi', f.refuzoi,
    'zbuluar', f.zbuluar_me is not null,
    'bllokuar', f.bllokuar,
    'kalimet', coalesce((
      select jsonb_agg(z.faza order by z.n)
      from unnest(array['pranuar', 'interviste', 'oferte', 'punesuar', 'refuzuar']) with ordinality as z (faza, n)
      where not f.bllokuar and public.kalimi_lejohet(f.faza, z.faza, v_ana)
    ), '[]'::jsonb),
    'profili', v_profili,
    'identiteti', v_identiteti
  );
end $$;
revoke execute on function public.ftesa_e_detajuar(uuid) from public, anon;
grant execute on function public.ftesa_e_detajuar(uuid) to authenticated;


-- ============================================================
-- 7 · Pipeline-i: ndryshimi i fazës (të dyja anët, sipas kalimi_lejohet)
-- ============================================================
create or replace function public.ndrysho_fazen(p_id uuid, p_faza text)
returns text
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_ana text := public.ana_ime_ne_ftese(p_id);
  f public.ftesat;
begin
  if v_ana is null then
    raise exception 'Kjo ftesë s''është e jotja' using errcode = '42501';
  end if;
  if v_ana = 'punedhenesi' and not public.organizata_e_verifikuar() then
    raise exception 'Kompania juaj s''është e verifikuar.' using errcode = 'KRV01';
  end if;
  select * into f from public.ftesat where id = p_id for update;
  if f.bllokuar then
    raise exception 'Kjo bisedë është e bllokuar.' using errcode = 'KRB01';
  end if;
  if not public.kalimi_lejohet(f.faza, p_faza, v_ana) then
    raise exception 'Ky hap s''lejohet nga faza "%".', f.faza using errcode = 'KRP01';
  end if;

  update public.ftesat
    set faza = p_faza,
        refuzoi = case when p_faza = 'refuzuar' then v_ana end,
        ndryshuar_me = now()
    where id = p_id;

  perform public.mesazh_sistemi(p_id, case
    when p_faza = 'pranuar' then 'Kandidati e pranoi ftesën. Tani mund të bisedoni.'
    when p_faza = 'interviste' then 'Faza e re: intervistë.'
    when p_faza = 'oferte' then 'Kompania dërgoi një ofertë.'
    when p_faza = 'punesuar' then 'U punësua. Urime!'
    when p_faza = 'refuzuar' and v_ana = 'kandidati' then 'Kandidati s''është i lirë tani.'
    else 'Kompania e mbylli procesin.'
  end);
  return p_faza;
end $$;
revoke execute on function public.ndrysho_fazen(uuid, text) from public, anon;
grant execute on function public.ndrysho_fazen(uuid, text) to authenticated;


-- ============================================================
-- 8 · Zbulimi i identitetit: vetëm kërkuesi, vetëm çka zgjodhi, një herë, si kopje (plani 3.5)
-- ============================================================
create or replace function public.zbulo_identitetin(p_id uuid, p_emri boolean, p_email boolean, p_telefoni text default null)
returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  f public.ftesat;
  v_emri text;
  v_email text;
  v_tel text := nullif(regexp_replace(trim(coalesce(p_telefoni, '')), '\s+', ' ', 'g'), '');
begin
  if public.ana_ime_ne_ftese(p_id) is distinct from 'kandidati' then
    raise exception 'Vetëm kandidati e ndan identitetin e vet' using errcode = '42501';
  end if;
  select * into f from public.ftesat where id = p_id for update;
  if f.bllokuar or f.faza in ('ftuar', 'refuzuar') then
    raise exception 'Identiteti ndahet vetëm pasi ta pranosh ftesën, në një proces të hapur.' using errcode = 'KRP01';
  end if;
  if f.zbuluar_me is not null then
    raise exception 'Identiteti është ndarë tashmë në këtë bisedë.' using errcode = '23505';
  end if;
  if v_tel is not null and v_tel !~ '^\+?[0-9 ()-]{6,24}$' then
    raise exception 'Numri i telefonit s''është në formën e duhur' using errcode = '22023';
  end if;
  if coalesce(p_emri, false) then
    select nullif(trim(p.emri), '') into v_emri from public.profiles p where p.id = v_uid;
    if v_emri is null then
      raise exception 'Shto emrin te profili para se ta ndash.' using errcode = '22023';
    end if;
  end if;
  if coalesce(p_email, false) then
    select u.email into v_email from auth.users u where u.id = v_uid;
  end if;
  if v_emri is null and v_email is null and v_tel is null then
    raise exception 'Zgjidh të paktën një gjë për ta ndarë' using errcode = '22023';
  end if;

  insert into public.ftesa_identiteti (ftesa_id, emri, email, telefoni) values (p_id, v_emri, v_email, v_tel);
  update public.ftesat set zbuluar_me = now() where id = p_id;
  perform public.mesazh_sistemi(p_id, 'Kandidati e ndau identitetin. Tani kontaktet lejohen.');
  return jsonb_build_object('emri', v_emri, 'email', v_email, 'telefoni', v_tel);
end $$;
revoke execute on function public.zbulo_identitetin(uuid, boolean, boolean, text) from public, anon;
grant execute on function public.zbulo_identitetin(uuid, boolean, boolean, text) to authenticated;


-- ============================================================
-- 9 · Mesazhet: dergo_mesazhin() është e vetmja rrugë shkrimi
-- ============================================================
-- Kthen { ok: true, mesazhi } ose { ok: false, gabimi } (jo exception), që përpjekja me kontakt të ruhet për pauzën:
--   'kontakt'   para zbulimit, me telefon/email/link/rrjet (3.7); s'ruhet, numërohet
--   'pauze'     5 përpjekje me kontakt në 10 minuta → 10 minuta pa dërgim
--   'kufiri'    30 mesazhe në 10 minuta për bisedë, ose 300 në ditë për përdorues
--   'pret'      punëdhënësi: 1 mesazh derisa kandidati ta pranojë; kandidati: pranoje ftesën para se të shkruash
--   'mbyllur'   procesi u mbyll ose biseda u bllokua
create or replace function public.dergo_mesazhin(p_id uuid, p_teksti text, p_klienti_id uuid default null)
returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_ana text := public.ana_ime_ne_ftese(p_id);
  v_teksti text := trim(coalesce(p_teksti, ''));
  f public.ftesat;
  m public.ftesa_mesazhet;
begin
  if v_ana is null then
    raise exception 'Kjo ftesë s''është e jotja' using errcode = '42501';
  end if;
  if v_ana = 'punedhenesi' and not public.organizata_e_verifikuar() then
    raise exception 'Kompania juaj s''është e verifikuar.' using errcode = 'KRV01';
  end if;
  if char_length(v_teksti) not between 1 and 2000 then
    raise exception 'Mesazhi duhet të ketë 1–2000 shenja' using errcode = '22023';
  end if;

  select * into f from public.ftesat where id = p_id for update;

  if p_klienti_id is not null then
    select * into m from public.ftesa_mesazhet x where x.ftesa_id = p_id and x.klienti_id = p_klienti_id;
    if m.id is not null then
      return jsonb_build_object('ok', true, 'mesazhi', to_jsonb(m));
    end if;
  end if;

  if f.bllokuar or f.faza = 'refuzuar' then
    return jsonb_build_object('ok', false, 'gabimi', 'mbyllur');
  end if;
  if f.faza = 'ftuar' then
    return jsonb_build_object('ok', false, 'gabimi', 'pret');
  end if;

  if (select count(*) from public.kontakt_perpjekjet k
      where k.user_id = v_uid and k.krijuar_me > now() - interval '10 minutes') >= 5 then
    return jsonb_build_object('ok', false, 'gabimi', 'pauze');
  end if;
  if f.zbuluar_me is null and public.ka_kontakt(v_teksti) then
    insert into public.kontakt_perpjekjet (user_id) values (v_uid);
    return jsonb_build_object('ok', false, 'gabimi', 'kontakt');
  end if;

  if (select count(*) from public.ftesa_mesazhet x
      where x.ftesa_id = p_id and x.ana = v_ana and x.krijuar_me > now() - interval '10 minutes') >= 30
     or (select count(*) from public.ftesa_mesazhet x
         join public.ftesat y on y.id = x.ftesa_id
         where x.krijuar_me > now() - interval '1 day'
           and ((x.ana = 'kandidati' and y.kerkuesi_id = v_uid) or (x.ana = 'punedhenesi' and y.punedhenesi_id = v_uid))) >= 300 then
    return jsonb_build_object('ok', false, 'gabimi', 'kufiri');
  end if;

  insert into public.ftesa_mesazhet (ftesa_id, ana, teksti, klienti_id)
  values (p_id, v_ana, v_teksti, p_klienti_id)
  returning * into m;
  update public.ftesat
    set mesazhi_fundit_me = m.krijuar_me,
        kerkuesi_lexoi = case when v_ana = 'kandidati' then m.krijuar_me else kerkuesi_lexoi end,
        punedhenesi_lexoi = case when v_ana = 'punedhenesi' then m.krijuar_me else punedhenesi_lexoi end
    where id = p_id;
  return jsonb_build_object('ok', true, 'mesazhi', to_jsonb(m));
end $$;
revoke execute on function public.dergo_mesazhin(uuid, text, uuid) from public, anon;
grant execute on function public.dergo_mesazhin(uuid, text, uuid) to authenticated;

create or replace function public.shenoje_lexuar(p_id uuid)
returns void
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_ana text := public.ana_ime_ne_ftese(p_id);
begin
  if v_ana is null then
    raise exception 'Kjo ftesë s''është e jotja' using errcode = '42501';
  end if;
  update public.ftesat
    set kerkuesi_lexoi = case when v_ana = 'kandidati' then now() else kerkuesi_lexoi end,
        punedhenesi_lexoi = case when v_ana = 'punedhenesi' then now() else punedhenesi_lexoi end
    where id = p_id;
end $$;
revoke execute on function public.shenoje_lexuar(uuid) from public, anon;
grant execute on function public.shenoje_lexuar(uuid) to authenticated;


-- ============================================================
-- 10 · Raporto dhe blloko (plani 3.7)
-- ============================================================
create or replace function public.raporto_ftesen(p_id uuid, p_arsyeja text, p_shenimi text default null)
returns uuid
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_ana text := public.ana_ime_ne_ftese(p_id);
  v_id uuid;
begin
  if v_ana is null then
    raise exception 'Kjo ftesë s''është e jotja' using errcode = '42501';
  end if;
  if (select count(*) from public.raportimet r where r.raportues_id = v_uid and r.krijuar_me > now() - interval '1 day') >= 10 then
    raise exception 'Keni dërguar shumë raportime sot. Ekipi i shqyrton ato që keni dërguar.' using errcode = 'KRL01';
  end if;
  insert into public.raportimet (ftesa_id, raportoi, arsyeja, shenimi, kopja, raportues_id)
  values (
    p_id, v_ana, p_arsyeja, left(nullif(trim(coalesce(p_shenimi, '')), ''), 500),
    coalesce((
      select jsonb_agg(jsonb_build_object('ana', x.ana, 'teksti', x.teksti, 'ora', x.krijuar_me) order by x.krijuar_me)
      from (
        select * from public.ftesa_mesazhet m where m.ftesa_id = p_id order by m.krijuar_me desc limit 30
      ) x
    ), '[]'::jsonb),
    v_uid
  )
  returning id into v_id;
  return v_id;
end $$;
revoke execute on function public.raporto_ftesen(uuid, text, text) from public, anon;
grant execute on function public.raporto_ftesen(uuid, text, text) to authenticated;

-- Bllokimi e mbyll bisedën menjëherë dhe e heq kandidatin nga lista e atij punëdhënësi (dhe anasjelltas).
create or replace function public.blloko_ftesen(p_id uuid)
returns void
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_ana text := public.ana_ime_ne_ftese(p_id);
  f public.ftesat;
begin
  if v_ana is null then
    raise exception 'Kjo ftesë s''është e jotja' using errcode = '42501';
  end if;
  select * into f from public.ftesat where id = p_id for update;
  if f.bllokuar then
    return;
  end if;
  update public.ftesat set bllokuar = true, ndryshuar_me = now() where id = p_id;
  insert into public.bllokimet (kerkuesi_id, punedhenesi_id, bllokoi)
  values (f.kerkuesi_id, f.punedhenesi_id, v_ana)
  on conflict (kerkuesi_id, punedhenesi_id) do nothing;
  perform public.mesazh_sistemi(p_id, 'Biseda u mbyll.');
end $$;
revoke execute on function public.blloko_ftesen(uuid) from public, anon;
grant execute on function public.blloko_ftesen(uuid) to authenticated;


-- ============================================================
-- 10b · Ruajtja e raportimeve (plani 3.10): kopjet e mesazheve mbahen 90 ditë, dhe s'i mbijetojnë fshirjes së llogarisë
-- ============================================================
-- Emailet, linqet dhe numrat në një tekst zëvendësohen me etiketa (për kopjet që duhen mbajtur pas fshirjes).
create or replace function public.anonimizo_tekstin(p_teksti text)
returns text
language sql immutable set search_path = '' as $$
  select regexp_replace(
           regexp_replace(
             regexp_replace(coalesce(p_teksti, ''), '[[:alnum:]._%+-]+@[[:alnum:].-]+', '[email]', 'g'),
             '(https?://|www\.)[^[:space:]]+', '[link]', 'gi'),
           '\+?[0-9][0-9 ()./-]{5,}[0-9]', '[numër]', 'g')
$$;
revoke execute on function public.anonimizo_tekstin(text) from public, anon, authenticated;

-- Pastrimi ditor (pg_cron): raportimet e shqyrtuara më të vjetra se 90 ditë fshihen krejt; te të hapurat më të vjetra se
-- 90 ditë fshihet kopja e mesazheve dhe shënimi (raportimi mbetet që ekipi ta mbyllë).
create or replace function public.pastro_raportimet()
returns int
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_fshire int;
  v_pastruar int;
begin
  delete from public.raportimet r where r.krijuar_me < now() - interval '90 days' and r.gjendja = 'shqyrtuar';
  get diagnostics v_fshire = row_count;
  update public.raportimet r
    set kopja = '[]'::jsonb, shenimi = null, raportues_id = null
    where r.krijuar_me < now() - interval '90 days' and r.gjendja = 'hapur' and r.kopja <> '[]'::jsonb;
  get diagnostics v_pastruar = row_count;
  return v_fshire + v_pastruar;
end $$;
revoke execute on function public.pastro_raportimet() from public, anon, authenticated;

create extension if not exists pg_cron with schema pg_catalog;
-- E njëjta emër = e njëjta punë (cron.schedule e zëvendëson): migrimi mund të ekzekutohet disa herë.
select cron.schedule('raportimet-90-dite', '30 3 * * *', $$ select public.pastro_raportimet() $$);

-- Fshirja e një ftese (edhe në kaskadë, kur fshihet llogaria e kërkuesit ose e punëdhënësit): kopjet e raportimeve të saj
-- fshihen, përveç raportimeve ende të hapura, që mbeten për ekipin por të anonimizuara (pa raportuesin, pa email /
-- telefon / linqe në tekst). Pas kësaj FK-ja e vendos ftesa_id = null.
create or replace function public.raportimet_kur_fshihet_ftesa()
returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.raportimet r where r.ftesa_id = old.id and r.gjendja <> 'hapur';
  update public.raportimet r
    set raportues_id = null,
        kopja = coalesce((
          select jsonb_agg(jsonb_build_object('ana', m ->> 'ana', 'ora', m -> 'ora',
                                              'teksti', public.anonimizo_tekstin(m ->> 'teksti')))
          from jsonb_array_elements(r.kopja) m), '[]'::jsonb),
        shenimi = case when r.shenimi is null then null else public.anonimizo_tekstin(r.shenimi) end,
        anonimizuar = true
    where r.ftesa_id = old.id and r.gjendja = 'hapur';
  return old;
end $$;
revoke execute on function public.raportimet_kur_fshihet_ftesa() from public, anon, authenticated;

drop trigger if exists raportimet_kur_fshihet_ftesa on public.ftesat;
create trigger raportimet_kur_fshihet_ftesa
  before delete on public.ftesat
  for each row execute function public.raportimet_kur_fshihet_ftesa();


-- ============================================================
-- 11 · Kandidatët e një pozite për ekranet e reja (lista e ngushtë + ftesa ime, nëse ka)
-- ============================================================
-- Si kandidatet_anonim(), plus cv (cv_permbledhja_anonime), certifikatat (TODO, shih 20261129100000 §5), ftesa_id dhe faza.
create or replace function public.kandidatet_e_pozites(p_puna_id text)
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
  intervista_nr    int,
  cv               jsonb,
  certifikatat     text[],
  ftesa_id         uuid,
  faza             text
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
  if p_puna_id is null then
    raise exception 'Zgjidh një pozitë' using errcode = '22004';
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
    x.intervista_nr,
    public.cv_permbledhja_anonime(x.user_id),
    '{}'::text[],  -- TODO(PP14/Mëso): certifikatat, kur të ekzistojë public.certifikatat
    ft.id,
    ft.faza
  from public.kandidatet_brenda(v_uid, p_puna_id) x
  left join public.ftesat ft
    on ft.punedhenesi_id = v_uid and ft.puna_id = x.puna_id and ft.kerkuesi_id = x.user_id
  order by x.perqindja desc, x.intervista_nota desc nulls last, 2;
end $$;
revoke execute on function public.kandidatet_e_pozites(text) from public, anon;
grant execute on function public.kandidatet_e_pozites(text) to authenticated;


-- ============================================================
-- 12 · Realtime: mesazhet e reja i shkojnë anës tjetër menjëherë. postgres_changes zbaton RLS-in (ftesa_mesazhet_lexo)
-- për INSERT; app-i s'abonohet te DELETE (ato s'filtrohen nga RLS-i). Rruga me Broadcast privat (plani 3.6) mbetet PP07.
-- ============================================================
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'ftesa_mesazhet'
  ) then
    alter publication supabase_realtime add table public.ftesa_mesazhet;
  end if;
end $$;


-- ============================================================
-- 13 · Pastrimi ditor s'prek punët me ftesa. Rishkruan pastro_punet() nga 20261128220000_punet_skadimi.sql: tabela
-- "ftesat" s'ekziston ende kur ekzekutohet ai migrim, dhe ftesat.puna_id është ON DELETE CASCADE (bisedat do të fshiheshin
-- bashkë me punën). Nëse 20261128220000 riekzekutohet, riekzekuto edhe këtë pjesë.
-- ============================================================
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
     and not exists (select 1 from public.intervistat i where i.puna_id = p.id)
     and not exists (select 1 from public.ftesat f where f.puna_id = p.id);
  get diagnostics v_fshire = row_count;

  return jsonb_build_object('skaduar', v_skaduar, 'fshire', v_fshire);
end;
$$;

revoke execute on function public.pastro_punet() from public, anon, authenticated;

notify pgrst, 'reload schema';
