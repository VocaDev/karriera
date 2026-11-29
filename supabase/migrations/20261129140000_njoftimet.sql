-- 29.11 · Push nga serveri: ftesë e re, mesazh i ri, punë të reja (një herë në ditë). NUK është aplikuar.
--
-- RENDI: pas 20261129110000_ftesat.sql, 20261129120000_qendra.sql (kategoria_e_punes), 20261128235000_profili_detajet.sql
-- dhe 20261129130000_pajisjet.sql; pas deploy-it të funksionit dergo-njoftim. Mund të ekzekutohet disa herë.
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
-- 1 · Regjistri i njoftimeve të dërguara (kufijtë: 1 për bisedë në 5 minuta, 1 përmbledhje punësh në ditë)
-- ============================================================
create table if not exists public.njoftimet_e_derguara (
  id          bigint generated always as identity primary key,
  user_id     uuid not null references auth.users (id) on delete cascade,
  lloji       text not null check (lloji in ('ftese', 'mesazh', 'punet')),
  ftesa_id    uuid references public.ftesat (id) on delete cascade,
  krijuar_me  timestamptz not null default now(),
  dita        date generated always as ((krijuar_me at time zone 'UTC')::date) stored
);
create unique index if not exists njoftimet_punet_nje_ne_dite on public.njoftimet_e_derguara (user_id, dita) where lloji = 'punet';
create index if not exists njoftimet_mesazh_kufiri on public.njoftimet_e_derguara (user_id, ftesa_id, krijuar_me) where lloji = 'mesazh';
alter table public.njoftimet_e_derguara enable row level security;
revoke all on public.njoftimet_e_derguara from anon, authenticated;   -- vetëm serveri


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
  v_pjesa uuid[];
  v_i integer := 1;
begin
  delete from public.njoftimet_e_derguara where krijuar_me < now() - interval '14 days';

  with fushat_e_reja as (
    select array_agg(distinct public.kategoria_e_punes(p.titulli, p.roli)) as fushat
    from public.punet p
    where p.burimi = 'portal' and p.aktive and not p.private and p.krijuar_me > now() - interval '1 day'
  ),
  te_rinj as (
    insert into public.njoftimet_e_derguara (user_id, lloji)
    select distinct d.user_id, 'punet'
    from public.profili_detajet d, fushat_e_reja r
    where r.fushat is not null
      and d.fushat && r.fushat
      and exists (select 1 from public.pajisjet pj where pj.user_id = d.user_id and pj.njoftimet_aktive)
    on conflict (user_id, dita) where lloji = 'punet' do nothing
    returning user_id
  )
  select array_agg(user_id) into v_ids from te_rinj;

  if v_ids is null then
    return 0;
  end if;
  -- dergo-njoftim pranon deri në 1000 përdorues në një thirrje
  while v_i <= cardinality(v_ids) loop
    v_pjesa := v_ids[v_i : v_i + 999];
    perform public.thirr_njoftimin('punet', v_pjesa, null);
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
   4. njofto_punet_e_reja() dy herë në të njëjtën ditë → herën e dytë 0.
*/
