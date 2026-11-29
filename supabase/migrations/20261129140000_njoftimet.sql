-- 29.11 · Njoftimet: zilja në app (tabela njoftimet) dhe push nga serveri, për ftesë të re, mesazh të ri dhe punë të
-- reja (një herë në ditë). NUK është aplikuar.
--
-- Zilja: çdo ngjarje shkruan një rresht te public.njoftimet për marrësin, GJITHMONË (edhe pa telefon, edhe me push të
-- fikur). Push-i është shtesë: vetëm me pajisje aktive, dhe për përmbledhjet me kufirin javor (dergo-njoftim).
--
-- RENDI: pas 20261129110000_ftesat.sql, 20261129120000_qendra.sql (kategoria_e_punes), 20261128235000_profili_detajet.sql
-- dhe 20261129130000_pajisjet.sql; pas deploy-it të funksionit dergo-njoftim. Mund të ekzekutohet disa herë.
-- Numërimi i punëve të reja (këtu dhe te 20261129150000) lexon punet.kategoria (20261129200000) dhe punet.vendi
-- (20261129210000): funksionet krijohen edhe pa to, por cron-i dështon derisa të aplikohen edhe ato dy.
--
-- Para këtij migrimi (si te portalet, 20261128170000):
--   1. supabase functions deploy dergo-njoftim --no-verify-jwt --project-ref mlnfamjdkmyszvxxhddr
--   2. Edge secret NJOFTIMET_SEKRETI = një varg i rastësishëm (32+ shenja)
--   3. Supabase Vault: sekreti njoftimet_sekreti me TË NJËJTËN vlerë (Dashboard → Vault; vlera s'shkon në git)
-- Pa sekretin në Vault asgjë s'prishet: ftesat dhe mesazhet ruhen si zakonisht, thjesht s'del push (një WARNING në log).
--
-- Si funksionon: trigger-at thërrasin public.thirr_njoftimin(), që i dërgon funksionit dergo-njoftim vetëm llojin e
-- njoftimit dhe id-të e marrësve (pg_net, asinkron: ruajtja e mesazhit s'pret Expo-n). Teksti i push-it është fiks dhe
-- pa të dhëna personale (dergo-njoftim/dergimi.ts, TEKSTET). Vetëm përdoruesit me një pajisje aktive (opt-in) thirren.
--
-- Rregulli i Gentit (29.11): kërkuesi S'MUND ta nisë bisedën me punëdhënësin. E zbaton baza që te 20261129110000:
--   - një bisedë = një rresht te ftesat; ftesat s'ka asnjë grant për app-in dhe krijohet VETËM nga fto_kandidatin(),
--     që lejon vetëm punëdhënësit (lloji_im() = 'punedhenes') të verifikuar;
--   - ftesa_mesazhet ka vetëm SELECT për app-in; shkruhet vetëm nga dergo_mesazhin(), që kërkon një ftesë ku thirrësi
--     është palë, dhe i kthen kërkuesit 'pret' derisa ta pranojë ftesën (faza 'ftuar').
-- Këtu shtohet një roje e dytë në vetë tabelën (mesazhet_rregulli_i_bisedes), që asnjë funksion i ardhshëm të mos e anashkalojë.
--
-- Kontrolli: select status_code, left(content, 300), created from net._http_response order by id desc limit 5;
--            select lloji, count(*) from public.njoftimet_e_derguara where krijuar_me > now() - interval '1 day' group by 1;
-- Ndalimi i push-eve: delete from vault.secrets where name = 'njoftimet_sekreti';  (ose cron.unschedule('njoftimet-punet'))

create extension if not exists pg_cron with schema pg_catalog;
create extension if not exists pg_net with schema extensions;


-- ============================================================
-- 1 · Regjistri i push-eve të dërguara (1 për bisedë në 5 minuta; kufiri javor i përmbledhjeve te dergo-njoftim)
-- ============================================================
create table if not exists public.njoftimet_e_derguara (
  id          bigint generated always as identity primary key,
  user_id     uuid not null references auth.users (id) on delete cascade,
  lloji       text not null check (lloji in ('ftese', 'mesazh', 'punet', 'afati', 'java')),
  ftesa_id    uuid references public.ftesat (id) on delete cascade,
  krijuar_me  timestamptz not null default now(),
  dita        date generated always as ((krijuar_me at time zone 'UTC')::date) stored
);
-- Kufiri javor i push-eve (dergo-njoftim numëron punet / afati / java në 7 ditë dhe i shkruan këto rreshta vetë).
create index if not exists njoftimet_e_derguara_kufiri on public.njoftimet_e_derguara (user_id, krijuar_me)
  where lloji in ('punet', 'afati', 'java');
create index if not exists njoftimet_mesazh_kufiri on public.njoftimet_e_derguara (user_id, ftesa_id, krijuar_me) where lloji = 'mesazh';
alter table public.njoftimet_e_derguara enable row level security;
revoke all on public.njoftimet_e_derguara from anon, authenticated;   -- vetëm serveri


-- ============================================================
-- 1b · Zilja: public.njoftimet
-- ============================================================
-- Pronari lexon rreshtat e vet dhe ndryshon VETËM lexuar_me (grant me kolonë); s'shton e s'fshin. I shkruan serveri.
-- lloji:  pune_te_reja · ftese · mesazh · afati (20261129150000) · permbledhje_javore (20261129150000)
-- lidhja: rruga në app ku çon trokitja (p.sh. /ftesat/<id>, /organizata/ftesat/<id>, /pune, /pune/<id>).
-- mesazh: një rresht i PALEXUAR për bisedë; mesazhet e reja e rifreskojnë (krijuar_me, teksti) në vend që të shtojnë.
-- Ruajtja: 60 ditë (pastro_njoftimet, çdo ditë 03:20 UTC).
create table if not exists public.njoftimet (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users (id) on delete cascade,
  lloji       text not null check (lloji in ('pune_te_reja', 'ftese', 'mesazh', 'afati', 'permbledhje_javore')),
  titulli     text not null check (char_length(titulli) between 1 and 80),
  teksti      text not null check (char_length(teksti) between 1 and 200),
  lidhja      text check (lidhja is null or lidhja ~ '^/[A-Za-z0-9/_.:-]{0,200}$'),
  ftesa_id    uuid references public.ftesat (id) on delete cascade,   -- vetëm ftese / mesazh
  puna_id     text references public.punet (id) on delete cascade,    -- vetëm afati
  lexuar_me   timestamptz,
  krijuar_me  timestamptz not null default now(),
  dita        date generated always as ((krijuar_me at time zone 'UTC')::date) stored
);
create index if not exists njoftimet_e_mia on public.njoftimet (user_id, krijuar_me desc);
create unique index if not exists njoftimet_mesazh_nje_i_palexuar on public.njoftimet (user_id, ftesa_id)
  where lloji = 'mesazh' and lexuar_me is null;
create unique index if not exists njoftimet_punet_nje_ne_dite on public.njoftimet (user_id, dita) where lloji = 'pune_te_reja';

alter table public.njoftimet enable row level security;
revoke all on public.njoftimet from anon, authenticated;
grant select on public.njoftimet to authenticated;
grant update (lexuar_me) on public.njoftimet to authenticated;

drop policy if exists "njoftimet_lexo_own" on public.njoftimet;
create policy "njoftimet_lexo_own" on public.njoftimet
  for select to authenticated using (user_id = auth.uid());
drop policy if exists "njoftimet_lexuar_own" on public.njoftimet;
create policy "njoftimet_lexuar_own" on public.njoftimet
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Shënon të lexuara njoftimet e thirrësit: ids = null → të gjitha. Kthen sa u shënuan.
create or replace function public.shenjo_te_lexuara(ids uuid[] default null)
returns integer
language sql volatile security invoker set search_path = '' as $$
  with u as (
    update public.njoftimet
      set lexuar_me = now()
      where user_id = auth.uid() and lexuar_me is null and (ids is null or id = any (ids))
      returning 1
  )
  select count(*)::int from u;
$$;
revoke execute on function public.shenjo_te_lexuara(uuid[]) from public, anon;
grant execute on function public.shenjo_te_lexuara(uuid[]) to authenticated;

-- Badge-i i ziles pa e lexuar listën: numri i të palexuarave.
create or replace function public.numri_i_njoftimeve()
returns integer
language sql stable security invoker set search_path = '' as $$
  select count(*)::int from public.njoftimet where user_id = auth.uid() and lexuar_me is null;
$$;
revoke execute on function public.numri_i_njoftimeve() from public, anon;
grant execute on function public.numri_i_njoftimeve() to authenticated;

-- Realtime (opsional për app-in): zilja përditësohet pa rifreskim; RLS-i zbatohet edhe këtu.
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (select 1 from pg_publication_tables
                     where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'njoftimet') then
    alter publication supabase_realtime add table public.njoftimet;
  end if;
end $$;

-- Rreshti i ziles; brendshëm (vetëm trigger-at dhe cron-i).
create or replace function public.shto_njoftimin(
  p_user uuid, p_lloji text, p_titulli text, p_teksti text, p_lidhja text,
  p_ftesa_id uuid default null, p_puna_id text default null
)
returns void
language sql volatile security definer set search_path = '' as $$
  insert into public.njoftimet (user_id, lloji, titulli, teksti, lidhja, ftesa_id, puna_id)
  values (p_user, p_lloji, p_titulli, p_teksti, p_lidhja, p_ftesa_id, p_puna_id);
$$;
revoke execute on function public.shto_njoftimin(uuid, text, text, text, text, uuid, text) from public, anon, authenticated;

-- Ruajtja: zilja 60 ditë, regjistri i push-eve 14 ditë.
create or replace function public.pastro_njoftimet()
returns integer
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_n integer;
begin
  delete from public.njoftimet where krijuar_me < now() - interval '60 days';
  get diagnostics v_n = row_count;
  delete from public.njoftimet_e_derguara where krijuar_me < now() - interval '14 days';
  return v_n;
end $$;
revoke execute on function public.pastro_njoftimet() from public, anon, authenticated;
select cron.schedule('njoftimet-pastro', '20 3 * * *', $$ select public.pastro_njoftimet() $$);


-- ============================================================
-- 2 · thirr_njoftimin: një kërkesë pg_net te dergo-njoftim. Kurrë s'e prish transaksionin që e thërret.
-- ============================================================
-- Kthen true kur kërkesa u nis (të paktën një marrës me pajisje aktive dhe sekreti ekziston).
create or replace function public.thirr_njoftimin(p_lloji text, p_user_ids uuid[], p_ftesa_id uuid default null)
returns boolean
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_ids uuid[];
  v_sekreti text;
begin
  select array_agg(distinct p.user_id) into v_ids
  from public.pajisjet p
  where p.user_id = any (p_user_ids) and p.njoftimet_aktive;
  if v_ids is null then
    return false;
  end if;

  select decrypted_secret into v_sekreti from vault.decrypted_secrets where name = 'njoftimet_sekreti';
  if coalesce(v_sekreti, '') = '' then
    raise warning 'Mungon sekreti njoftimet_sekreti te Supabase Vault: push-i s''u dërgua.';
    return false;
  end if;

  perform net.http_post(
    url := 'https://mlnfamjdkmyszvxxhddr.supabase.co/functions/v1/dergo-njoftim',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-njoftimet-sekreti', v_sekreti),
    body := jsonb_build_object('lloji', p_lloji, 'user_ids', to_jsonb(v_ids), 'ftesa_id', p_ftesa_id),
    timeout_milliseconds := 20000
  );
  return true;
exception when others then
  -- Push-i është shtesë: një gabim këtu s'duhet ta kthejë mbrapsht ftesën ose mesazhin.
  raise warning 'Push-i s''u nis: %', sqlerrm;
  return false;
end $$;
revoke execute on function public.thirr_njoftimin(text, uuid[], uuid) from public, anon, authenticated;


-- ============================================================
-- 3 · Ftesë e re → kërkuesi
-- ============================================================
create or replace function public.njofto_ftesen()
returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  begin
    perform public.shto_njoftimin(new.kerkuesi_id, 'ftese', 'Ftesë e re', 'Ke një ftesë të re nga një kompani.',
                                  '/ftesat/' || new.id, new.id);
  exception when others then
    raise warning 'Njoftimi i ziles s''u ruajt: %', sqlerrm;   -- zilja s'e prish kurrë ftesën
  end;
  if public.thirr_njoftimin('ftese', array[new.kerkuesi_id], new.id) then
    insert into public.njoftimet_e_derguara (user_id, lloji, ftesa_id) values (new.kerkuesi_id, 'ftese', new.id);
  end if;
  return null;
end $$;
revoke execute on function public.njofto_ftesen() from public, anon, authenticated;

drop trigger if exists ftesat_njofto on public.ftesat;
create trigger ftesat_njofto after insert on public.ftesat
  for each row execute function public.njofto_ftesen();


-- ============================================================
-- 4 · Mesazh i ri → pala tjetër (maks. 1 push për bisedë në 5 minuta për marrësin)
-- ============================================================
create or replace function public.njofto_mesazhin()
returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  f public.ftesat;
  v_marresi uuid;
begin
  if new.ana not in ('kandidati', 'punedhenesi') then
    return null;   -- mesazhet e sistemit (ndryshimi i fazës) s'bëjnë push
  end if;
  select * into f from public.ftesat where id = new.ftesa_id;
  if not found or f.bllokuar then
    return null;
  end if;
  -- Mesazhi i parë i punëdhënësit vjen në të njëjtin transaksion me ftesën (now() i njëjtë): push-i i ftesës mjafton.
  if new.krijuar_me = f.krijuar_me then
    return null;
  end if;
  v_marresi := case when new.ana = 'kandidati' then f.punedhenesi_id else f.kerkuesi_id end;
  -- Zilja: një rresht i palexuar për bisedë; mesazhet e reja e sjellin lart në vend që të shtojnë rreshta.
  begin
    insert into public.njoftimet (user_id, lloji, titulli, teksti, lidhja, ftesa_id)
    values (v_marresi, 'mesazh', 'Mesazh i ri', 'Mesazh i ri në bisedë.',
            case when new.ana = 'kandidati' then '/organizata/ftesat/' else '/ftesat/' end || f.id, f.id)
    on conflict (user_id, ftesa_id) where lloji = 'mesazh' and lexuar_me is null
    do update set krijuar_me = now(), teksti = 'Mesazhe të reja në bisedë.';
  exception when others then
    raise warning 'Njoftimi i ziles s''u ruajt: %', sqlerrm;
  end;
  if exists (
    select 1 from public.njoftimet_e_derguara n
    where n.user_id = v_marresi and n.lloji = 'mesazh' and n.ftesa_id = f.id and n.krijuar_me > now() - interval '5 minutes'
  ) then
    return null;
  end if;
  if public.thirr_njoftimin('mesazh', array[v_marresi], f.id) then
    insert into public.njoftimet_e_derguara (user_id, lloji, ftesa_id) values (v_marresi, 'mesazh', f.id);
  end if;
  return null;
end $$;
revoke execute on function public.njofto_mesazhin() from public, anon, authenticated;

drop trigger if exists ftesa_mesazhet_njofto on public.ftesa_mesazhet;
create trigger ftesa_mesazhet_njofto after insert on public.ftesa_mesazhet
  for each row execute function public.njofto_mesazhin();


-- ============================================================
-- 5 · Roja e dytë: kërkuesi shkruan vetëm në një bisedë që e hapi ftesa e punëdhënësit dhe që ai e pranoi
-- ============================================================
create or replace function public.mesazhet_rregulli_i_bisedes()
returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_faza text;
begin
  select f.faza into v_faza from public.ftesat f where f.id = new.ftesa_id;
  if v_faza is null then
    raise exception 'Biseda s''ekziston' using errcode = '23503';
  end if;
  if new.ana = 'kandidati' and v_faza = 'ftuar' then
    raise exception 'Kërkuesi s''mund ta nisë bisedën: pranoje ftesën e punëdhënësit.' using errcode = '42501';
  end if;
  return new;
end $$;
revoke execute on function public.mesazhet_rregulli_i_bisedes() from public, anon, authenticated;

drop trigger if exists ftesa_mesazhet_rregulli on public.ftesa_mesazhet;
create trigger ftesa_mesazhet_rregulli before insert on public.ftesa_mesazhet
  for each row execute function public.mesazhet_rregulli_i_bisedes();


-- ============================================================
-- 6 · Punë të reja që i përshtaten profilit: një përmbledhje në ditë, pas importit të mëngjesit
-- ============================================================
-- "I përshtaten" = fusha e punës (kategoria_e_punes, si te Punët) është te fushat e "Na trego për veten". Vetëm punët
-- nga portalet e 24 orëve të fundit, aktive dhe publike. Përputhja e plotë (vendi, lloji) mbetet në app.
-- 05:45 UTC: pas importeve (05:00 · 05:08 · 05:16) dhe pastrimit (05:30); 06:45 në Kosovë në dimër.
create or replace function public.njofto_punet_e_reja()
returns integer
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_ids uuid[];
  v_i integer := 1;
begin
  -- Zilja: "N punë të reja që të përshtaten", një herë në ditë (indeksi unik), për çdo kërkues me fusha që përputhen.
  with punet_e_reja as (
    -- Vetëm punët e Kosovës (vendi null): lista e parazgjedhur te Punët s'i tregon ato të Gjermanisë. Fusha merret nga
    -- punet.kategoria (e shkruan importi), që numri të përputhet me app-in; funksioni SQL vetëm kur mungon.
    select coalesce(p.kategoria, public.kategoria_e_punes(p.titulli, p.roli)) as kategoria
    from public.punet p
    where p.burimi = 'portal' and p.aktive and not p.private and p.krijuar_me > now() - interval '1 day' and p.vendi is null
  ),
  numrat as (
    select d.user_id, count(*)::int as n
    from public.profili_detajet d
    join punet_e_reja r on r.kategoria = any (d.fushat)
    group by d.user_id
  ),
  te_rinj as (
    insert into public.njoftimet (user_id, lloji, titulli, teksti, lidhja)
    select n.user_id, 'pune_te_reja', 'Punë të reja për ty',
           case when n.n = 1 then '1 punë e re që të përshtatet' else n.n || ' punë të reja që të përshtaten' end,
           '/pune'
    from numrat n
    on conflict (user_id, dita) where lloji = 'pune_te_reja' do nothing
    returning user_id
  )
  select array_agg(user_id) into v_ids from te_rinj;

  if v_ids is null then
    return 0;
  end if;
  -- Push vetëm për rreshtat e rinj; dergo-njoftim zbaton opt-out-in dhe kufirin javor (2 push me kufi në 7 ditë).
  while v_i <= cardinality(v_ids) loop
    perform public.thirr_njoftimin('punet', v_ids[v_i : v_i + 999], null);
    v_i := v_i + 1000;
  end loop;
  return cardinality(v_ids);
end $$;
revoke execute on function public.njofto_punet_e_reja() from public, anon, authenticated;

-- I njëjti emër = i njëjti job (riekzekutimi s'e dyfishon).
select cron.schedule('njoftimet-punet', '45 5 * * *', $$ select public.njofto_punet_e_reja() $$);

/* Provat (në një transaksion që kthehet mbrapsht, pa sekretin në Vault: thirr_njoftimin kthen false me WARNING):
   1. fto_kandidatin → ftesa ruhet edhe pa sekret; me sekret, net._http_response ka një kërkesë 'ftese'.
   2. Kandidati: insert direkt te ftesa_mesazhet me ana 'kandidati' dhe faza 'ftuar' → 42501 (edhe si postgres).
   3. Dy mesazhe brenda 5 minutave → një njoftim 'mesazh' te njoftimet_e_derguara.
   4. njofto_punet_e_reja() dy herë në të njëjtën ditë → herën e dytë 0 (zilja një rresht).
   5. Si A: select te njoftimet kthen vetëm rreshtat e A-së; update i titulli → refuzohet (vetëm lexuar_me);
      insert / delete → refuzohen; shenjo_te_lexuara(null) i shënon të gjitha të A-së, asnjë të B-së.
   6. Tre mesazhe në të njëjtën bisedë pa i lexuar → një rresht 'mesazh'; pasi lexohet, mesazhi tjetër hap rresht të ri.
*/
