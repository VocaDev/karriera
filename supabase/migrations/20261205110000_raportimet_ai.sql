-- Raporto tekstin e AI-së (05.12): Google Play (politika e përmbajtjes së krijuar me AI) kërkon që përdoruesi ta
-- raportojë brenda app-it një përgjigje fyese ose të gabuar të AI-së. Bordi 15r–15t.
--
-- Kush çka mund:
--   authenticated   shton vetëm raportet e veta dhe lexon vetëm të vetat. S'ka update as delete nga app-i.
--                   Kufiri: 30 raporte në 24 orë për llogari (kundër mbushjes së tabelës).
--   anon            asgjë (mysafiri s'sheh tekst AI-je: çdo gjë me AI kërkon llogari).
--   Shqyrtimi       Genti/Edoniku në SQL Editor ose Table Editor (postgres / service role).
--
-- `teksti` është kopja e tekstit që u raportua (≤ 2000 shenja): përgjigja e AI-së mund të rikrijohet ose të fshihet,
-- dhe pa të s'dihet çka pa përdoruesi. Është tekst i vetë përdoruesit (nga CV-ja ose intervista e tij), i mbrojtur
-- nga RLS-i; ikën bashkë me llogarinë ("on delete cascade").
-- Mund të ekzekutohet disa herë.

create table if not exists public.raportimet_ai (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  burimi     text not null check (burimi in ('intervista', 'raporti', 'cv', 'cv_krijuar', 'gati')),
  -- Id-ja e rreshtit ku është teksti (intervistat.id, cv_reviews.id, cvs.id, gatishmeria.id). Tekst, jo FK:
  -- raporti mbetet edhe kur rreshti fshihet ose rikrijohet.
  objekt_id  text not null check (char_length(objekt_id) between 1 and 80),
  -- Cila pjesë brenda objektit, p.sh. "pyetja 3" ose "vleresimi 2". Null = i gjithë teksti.
  pjesa      text check (pjesa is null or char_length(pjesa) <= 60),
  arsyeja    text not null check (arsyeja in ('fyese', 'e_gabuar', 'tjeter')),
  shenimi    text check (shenimi is null or char_length(shenimi) <= 500),
  teksti     text check (teksti is null or char_length(teksti) <= 2000),
  krijuar    timestamptz not null default now(),
  -- "Tjetër" pa asnjë fjalë s'i thotë asgjë atij që e shqyrton (e njëjta rregull si te app-i).
  constraint raportimet_ai_tjeter_me_shenim check (arsyeja <> 'tjeter' or char_length(btrim(coalesce(shenimi, ''))) >= 3)
);

create index if not exists raportimet_ai_user_idx on public.raportimet_ai (user_id, krijuar desc);
create index if not exists raportimet_ai_krijuar_idx on public.raportimet_ai (krijuar desc);

alter table public.raportimet_ai enable row level security;

revoke all on public.raportimet_ai from anon, authenticated;
grant select on public.raportimet_ai to authenticated;
-- id, user_id dhe krijuar i vendos baza: klienti s'i zgjedh.
grant insert (burimi, objekt_id, pjesa, arsyeja, shenimi, teksti) on public.raportimet_ai to authenticated;

-- Sa raporte ka bërë përdoruesi që thërret, në 24 orët e fundit. Pa parametër: askush s'numëron raportet e tjetrit.
create or replace function public.raportimet_ai_sot()
returns integer language sql stable security definer set search_path = '' as $$
  select count(*)::integer from public.raportimet_ai r
  where r.user_id = auth.uid() and r.krijuar > now() - interval '24 hours'
$$;
revoke all on function public.raportimet_ai_sot() from public, anon;
grant execute on function public.raportimet_ai_sot() to authenticated;

drop policy if exists "raportimet_ai_lexo_own" on public.raportimet_ai;
create policy "raportimet_ai_lexo_own" on public.raportimet_ai
  for select to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "raportimet_ai_shto_own" on public.raportimet_ai;
create policy "raportimet_ai_shto_own" on public.raportimet_ai
  for insert to authenticated
  with check (user_id = (select auth.uid()) and public.raportimet_ai_sot() < 30);

-- Asnjë policy për update ose delete: app-i s'mund t'i ndryshojë as t'i fshijë raportet.
