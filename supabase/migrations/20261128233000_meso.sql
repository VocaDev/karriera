-- 28.11 · Mëso: progresi me burimet falas dhe "Certifikatat e mia".
--
-- RENDI: s'varet nga migrimet tjera (vetëm auth.users). Mund të ekzekutohet disa herë. NUK është aplikuar live.
--
-- Katalogu i burimeve jeton në app (src/data/meso/burimet.ts), jo në bazë: këtu ruhet vetëm id-ja e burimit.
--
-- Kush shkruan e lexon çka:
--   meso_progresi   VETËM pronari: lexon, shton, ndryshon dhe fshin rreshtat e vet. Gjendjen e shënon vetë përdoruesi.
--   certifikatat    VETËM pronari, njëlloj.
--   anon            asgjë.
--   punëdhënësi     asgjë. kandidatet_anonim() s'ndryshon: emri i një certifikate, lëshuesi ose linku e identifikojnë
--                   personin, ndaj s'hyjnë te raporti anonim. Certifikata është dëshmi te profili i vet përdoruesit.
--   qendra          asgjë.
--
-- Certifikata e shtuar nga përdoruesi është deklaratë e tij: app-i s'e verifikon dhe s'e quan të verifikuar.


-- ============================================================
-- 1. Progresi: një rresht për përdorues dhe burim.
-- ============================================================
create table if not exists public.meso_progresi (
  user_id         uuid not null default auth.uid() references auth.users(id) on delete cascade,
  burimi_id       text not null,
  gjendja         text not null,
  nisur_me        timestamptz not null default now(),
  mbaruar_me      timestamptz,
  perditesuar_me  timestamptz not null default now(),
  primary key (user_id, burimi_id),
  constraint meso_progresi_burimi_check check (burimi_id ~ '^[a-z0-9-]{1,80}$'),
  constraint meso_progresi_gjendja_check check (gjendja in ('nisur', 'mbaruar'))
);

-- Kohët i vendos baza, jo telefoni. Dhe një llogari s'mbush dot tabelën me id të sajuara (500 janë shumë më tepër
-- se katalogu).
create or replace function public.meso_progresi_para_ruajtjes()
returns trigger language plpgsql set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    new.nisur_me := now();
    new.mbaruar_me := case when new.gjendja = 'mbaruar' then now() end;
    -- Upsert-i (on conflict) e thërret këtë trigger edhe kur rreshti ekziston: kufiri vlen vetëm për burime të reja.
    if (select count(*) from public.meso_progresi p where p.user_id = new.user_id and p.burimi_id <> new.burimi_id) >= 500 then
      raise exception 'meso_progresi: kufiri i rreshtave u arrit' using errcode = 'check_violation';
    end if;
  else
    new.nisur_me := old.nisur_me;
    new.mbaruar_me := case when new.gjendja = 'mbaruar' then coalesce(old.mbaruar_me, now()) end;
  end if;
  new.perditesuar_me := now();
  return new;
end $$;
revoke execute on function public.meso_progresi_para_ruajtjes() from public, anon, authenticated;

drop trigger if exists meso_progresi_para_ruajtjes on public.meso_progresi;
create trigger meso_progresi_para_ruajtjes
  before insert or update on public.meso_progresi
  for each row execute function public.meso_progresi_para_ruajtjes();

alter table public.meso_progresi enable row level security;

revoke all on public.meso_progresi from anon, authenticated;
grant select, insert, update, delete on public.meso_progresi to authenticated;

drop policy if exists "meso_progresi_lexo_te_miat" on public.meso_progresi;
create policy "meso_progresi_lexo_te_miat" on public.meso_progresi
  for select to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "meso_progresi_shto_te_miat" on public.meso_progresi;
create policy "meso_progresi_shto_te_miat" on public.meso_progresi
  for insert to authenticated
  with check (user_id = (select auth.uid()));

drop policy if exists "meso_progresi_ndrysho_te_miat" on public.meso_progresi;
create policy "meso_progresi_ndrysho_te_miat" on public.meso_progresi
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

drop policy if exists "meso_progresi_fshi_te_miat" on public.meso_progresi;
create policy "meso_progresi_fshi_te_miat" on public.meso_progresi
  for delete to authenticated
  using (user_id = (select auth.uid()));


-- ============================================================
-- 2. Certifikatat e mia.
-- ============================================================
create table if not exists public.certifikatat (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null default auth.uid() references auth.users(id) on delete cascade,
  emri            text not null,
  leshuesi        text not null,
  data_leshimit   date not null,
  url             text,
  krijuar_me      timestamptz not null default now(),
  constraint certifikatat_emri_check check (char_length(btrim(emri)) between 1 and 120),
  constraint certifikatat_leshuesi_check check (char_length(btrim(leshuesi)) between 1 and 120),
  constraint certifikatat_data_check check (data_leshimit >= date '1980-01-01'),
  -- E njëjta rregull si LINKU te src/lib/meso-logjika.ts: vetëm https, emër domeni, pa user@host dhe pa hapësira.
  constraint certifikatat_url_check check (
    url is null or (char_length(url) <= 500 and url ~* '^https://[^[:space:]/?#@]+\.[^[:space:]/?#@]{2,}([/?#][^[:space:]]*)?$')
  )
);

create index if not exists certifikatat_te_miat on public.certifikatat (user_id, data_leshimit desc);

-- Data e ardhshme (s'hyn te check: current_date s'është e pandryshueshme; një ditë tolerancë, se data e telefonit
-- mund të jetë para UTC-së) dhe maksimumi 100 për llogari.
create or replace function public.certifikatat_para_ruajtjes()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.data_leshimit > current_date + 1 then
    raise exception 'certifikatat: data është në të ardhmen' using errcode = 'check_violation';
  end if;
  if tg_op = 'INSERT' then
    new.krijuar_me := now();
    if (select count(*) from public.certifikatat c where c.user_id = new.user_id) >= 100 then
      raise exception 'certifikatat: kufiri i rreshtave u arrit' using errcode = 'check_violation';
    end if;
  else
    new.krijuar_me := old.krijuar_me;
  end if;
  return new;
end $$;
revoke execute on function public.certifikatat_para_ruajtjes() from public, anon, authenticated;

drop trigger if exists certifikatat_para_ruajtjes on public.certifikatat;
create trigger certifikatat_para_ruajtjes
  before insert or update on public.certifikatat
  for each row execute function public.certifikatat_para_ruajtjes();

alter table public.certifikatat enable row level security;

revoke all on public.certifikatat from anon, authenticated;
grant select, insert, update, delete on public.certifikatat to authenticated;

drop policy if exists "certifikatat_lexo_te_miat" on public.certifikatat;
create policy "certifikatat_lexo_te_miat" on public.certifikatat
  for select to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "certifikatat_shto_te_miat" on public.certifikatat;
create policy "certifikatat_shto_te_miat" on public.certifikatat
  for insert to authenticated
  with check (user_id = (select auth.uid()));

drop policy if exists "certifikatat_ndrysho_te_miat" on public.certifikatat;
create policy "certifikatat_ndrysho_te_miat" on public.certifikatat
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

drop policy if exists "certifikatat_fshi_te_miat" on public.certifikatat;
create policy "certifikatat_fshi_te_miat" on public.certifikatat
  for delete to authenticated
  using (user_id = (select auth.uid()));

notify pgrst, 'reload schema';


-- ------------------------------------------------------------
-- Provat e RLS-së (pas ekzekutimit, me çelësin publishable + JWT; ende s'janë ekzekutuar):
--
--   anon (pa hyrë):
--     1. select / insert / update / delete te meso_progresi dhe certifikatat     → DENY  permission denied (s'ka grant)
--
--   kërkues A:
--     2. insert into meso_progresi (burimi_id, gjendja) values ('sqlbolt','nisur')      → ALLOW, user_id = A
--     3. upsert i të njëjtit me 'mbaruar'                                               → ALLOW, mbaruar_me ≠ null, nisur_me i pandryshuar
--     4. insert ... values (user_id = B, ...)                                           → DENY  row-level security
--     5. insert ... values ('ID E GABUAR', 'nisur') / ('sqlbolt', 'gati')               → DENY  check constraint
--     6. insert into certifikatat (emri, leshuesi, data_leshimit, url) e rregullt       → ALLOW, user_id = A
--     7. e njëjta me url 'http://...' ose 'javascript:...', data nesër+2, emri ''       → DENY  check constraint / trigger
--     8. update certifikatat set user_id = B where id = <e A-së>                        → DENY  row-level security
--
--   kërkues B:
--     9. select * from meso_progresi / certifikatat                                      → 0 rreshta të A-së
--    10. update / delete te rreshtat e A-së                                              → 0 rreshta
--
--   punedhenes / qender (me kandidatin A të dukshëm anonim):
--    11. select * from certifikatat / meso_progresi                                      → 0 rreshta
--    12. kandidatet_anonim()                                                             → pa asnjë fushë certifikate
--
--   Fshirja e llogarisë: on delete cascade → rreshtat e saj zhduken bashkë me të.
-- ------------------------------------------------------------
