-- WP19 · 28.11 · Analitika minimale (vendimi 13: tabela jonë në Supabase, pa palë të treta).
-- Dëshmia e përdorimit real 09–23.12 (J12) del nga kjo tabelë + intervistat + gatishmeria (supabase/sql/metrikat.sql).
--
-- RENDI: pas 20261115120000_intervistat.sql (s'varet nga to, por metrikat i lexojnë bashkë). Mund të ekzekutohet disa herë.
--
-- Kush shkruan çka:
--   app-i (authenticated)  VETËM shton rreshtat e vet, vetëm ngjarjet e app-it (lista te policy-ja), s'lexon asgjë.
--   Edge Functions         shtojnë ngjarjet e serverit (cv_analizuar, gati_llogaritur, intervista_*) me çelësin
--                          sekret, me user_id të qartë (service role kalon RLS-in). Rreshtat vijnë më 02–06.12.
--   anon (mysafiri)        asgjë. Vendimi: mysafiri NUK regjistrohet. (1) Një INSERT për anon do të ishte një
--                          endpoint publik me çelësin publishable: kushdo mbush tabelën dhe i prish numrat. (2) Për ta
--                          numëruar mysafirin duhet një id e qëndrueshme e telefonit = identifikues personal i ri.
--                          (3) Dëshmia (J12) numëron studentë me llogari, intervista dhe gatishmëri: mysafiri s'i ka.
--   Leximi                 vetëm Genti/Edoniku në SQL Editor (postgres) me supabase/sql/metrikat.sql.
--
-- Privatësia: asnjë kolonë s'ka tekst CV-je, përgjigje intervistash, tekst pune ose emra. `ekrani` është rruga e
-- ekranit pa id (/pune/:id, jo /pune/abc123); `te_dhena` është një objekt i vogël me etiketa (burimi, roli), jo tekst.


-- ============================================================
-- te_dhena: vetëm çelësat e listës së app-it (CELESAT te src/lib/analitika-radha.ts), secila vlerë tekst ≤ 40
-- shkronja, numër ose po/jo. Kështu edhe një klient i shkruar me dorë s'fut dot tekst CV-je ose përgjigje këtu.
-- ============================================================
create or replace function public.ngjarjet_te_dhena_ok(j jsonb)
returns boolean language sql immutable set search_path = '' as $$
  select j is null or (
    jsonb_typeof(j) = 'object'
    and j - array['burimi', 'roli', 'gjuha', 'menyra', 'ekzistonte'] = '{}'::jsonb
    and not exists (
      select 1 from jsonb_each(j) e
      where jsonb_typeof(e.value) not in ('string', 'number', 'boolean')
         or char_length(e.value #>> '{}') > 40
    )
  )
$$;


-- ============================================================
-- Tabela
-- ============================================================
create table if not exists public.ngjarjet (
  id          bigint generated always as identity primary key,
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  emri        text not null check (emri in (
                -- nga app-i (src/lib/analitika.ts)
                'app_hapur', 'ekrani', 'cv_ngarkuar', 'puna_ruajtur', 'puna_shtuar',
                -- nga Edge Functions (WP19 faza 2, 02–06.12)
                'cv_analizuar', 'gati_llogaritur', 'intervista_nisur', 'intervista_perfunduar'
              )),
  -- Rruga e ekranit pa grupet dhe pa id: vetëm shkronja të vogla latine, shifra, _ - / :
  ekrani      text check (ekrani ~ '^/[a-z0-9_:/-]{0,79}$'),
  te_dhena    jsonb check (public.ngjarjet_te_dhena_ok(te_dhena) and pg_column_size(te_dhena) <= 256),
  -- Koha e ngjarjes në telefon (ngjarjet offline dërgohen më vonë). Trigger-i më poshtë e mban brenda 7 ditëve.
  krijuar_me  timestamptz not null default now()
);

create index if not exists ngjarjet_dita on public.ngjarjet (krijuar_me);
create index if not exists ngjarjet_perdoruesi on public.ngjarjet (user_id, krijuar_me desc);


-- ============================================================
-- Trigger-i: koha dhe kufiri ditor
--   · krijuar_me në të ardhmen (ora e telefonit gabim) → now(); më e vjetër se 7 ditë → rreshti s'ruhet.
--   · Një llogari s'shton dot më shumë se 2000 ngjarje në 24 orë (kundër mbushjes së tabelës me çelësin publik).
--     Rreshti i tepërt hidhet në heshtje (return null), pa gabim: app-i s'riprovon pa fund.
--   · Thirrjet nga Edge Functions (service role, auth.uid() = null) s'kanë kufi.
--   security definer: numërimi duhet të shohë rreshtat, që përdoruesi vetë s'i lexon dot.
-- ============================================================
create or replace function public.ngjarjet_para_shtimit()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.krijuar_me is null or new.krijuar_me > now() then
    new.krijuar_me := now();
  elsif new.krijuar_me < now() - interval '7 days' then
    return null;
  end if;

  if auth.uid() is not null and (
    select count(*) from public.ngjarjet n
    where n.user_id = new.user_id and n.krijuar_me > now() - interval '1 day'
  ) >= 2000 then
    return null;
  end if;

  return new;
end $$;
revoke execute on function public.ngjarjet_para_shtimit() from public, anon, authenticated;

drop trigger if exists ngjarjet_para_shtimit on public.ngjarjet;
create trigger ngjarjet_para_shtimit
  before insert on public.ngjarjet
  for each row execute function public.ngjarjet_para_shtimit();


-- ============================================================
-- RLS: app-i vetëm shton të vetat; askush nga app-i s'lexon, ndryshon ose fshin.
--   · Pa grant SELECT/UPDATE/DELETE: edhe një policy e gabuar më vonë s'do të hapte leximin.
--   · INSERT vetëm në 4 kolona: user_id s'mund të dërgohet, e vendos default auth.uid().
--   · with check: rreshti është imi dhe emri është ngjarje e app-it (jo e serverit, që numrat e intervistave
--     dhe gatishmërisë të mos sajohen nga telefoni).
--   · App-i shton pa `.select()` (Prefer: return=minimal), ndaj s'i duhet leje leximi.
-- ============================================================
alter table public.ngjarjet enable row level security;

revoke all on public.ngjarjet from anon, authenticated;
grant insert (emri, ekrani, te_dhena, krijuar_me) on public.ngjarjet to authenticated;

drop policy if exists "ngjarjet_shto_te_miat" on public.ngjarjet;
create policy "ngjarjet_shto_te_miat" on public.ngjarjet
  for insert to authenticated
  with check (
    user_id = auth.uid()
    and emri in ('app_hapur', 'ekrani', 'cv_ngarkuar', 'puna_ruajtur', 'puna_shtuar')
  );

notify pgrst, 'reload schema';


-- ------------------------------------------------------------
-- Provat e RLS-së (pas ekzekutimit; nga app-i ose me çelësin publishable + JWT, si scripts/test-rls.mjs):
--
--   anon (pa hyrë):
--     1. insert into ngjarjet (emri) values ('app_hapur')                        → DENY  permission denied (s'ka grant)
--     2. select * from ngjarjet                                                    → DENY  permission denied
--
--   authenticated (kërkues A):
--     3. insert (emri, ekrani) values ('ekrani', '/pune/:id')                      → ALLOW 1 rresht, user_id = A
--     4. insert (emri, te_dhena) values ('puna_shtuar', '{"burimi":"linku"}')      → ALLOW
--     5. insert (user_id, emri) values (B, 'app_hapur')                            → DENY  permission denied for table ngjarjet (s'ka leje kolone)
--     6. insert (emri) values ('intervista_perfunduar')                            → DENY  new row violates row-level security policy
--     7. insert (emri) values ('cv_teksti')                                        → DENY  new row violates row-level security policy
--     8. insert (emri, ekrani) values ('ekrani', '/pune/Punë e mirë')              → DENY  check constraint ngjarjet_ekrani_check
--     9. insert (emri, te_dhena) values ('ekrani', '"tekst"')                      → DENY  check constraint (jo objekt)
--    9a. insert (emri, te_dhena) values ('ekrani', '{"pergjigja":"x"}')           → DENY  check constraint (çelës jashtë listës)
--    9b. insert (emri, te_dhena) values ('ekrani', '{"roli":"<41 shkronja>"}')    → DENY  check constraint (vlerë > 40)
--    9c. insert (emri, te_dhena) values ('ekrani', '{"roli":{"a":1}}')            → DENY  check constraint (vlerë jo e thjeshtë)
--    10. insert (emri, krijuar_me) values ('ekrani', now() + interval '1 day')    → ALLOW, krijuar_me = now()
--    11. insert (emri, krijuar_me) values ('ekrani', now() - interval '30 days')  → 0 rreshta (trigger-i e hedh), pa gabim
--    12. select / update / delete on ngjarjet                                     → DENY  permission denied (edhe për rreshtat e mi)
--    13. ngjarja nr. 2001 brenda 24 orëve                                         → 0 rreshta (kufiri ditor), pa gabim
--
--   punedhenes / qender (authenticated, lloj tjetër): si kërkuesi (3–13); ngjarjet e tyre ndahen te metrikat me profiles.lloji.
--
--   service_role (Edge Functions): insert (user_id, emri) values (A, 'intervista_nisur') → ALLOW (kalon RLS-in), pa kufi ditor.
--   postgres (SQL Editor): lexon gjithçka → supabase/sql/metrikat.sql.
--
--   Fshirja e llogarisë: on delete cascade → ngjarjet e saj zhduken bashkë me të.
-- ------------------------------------------------------------
