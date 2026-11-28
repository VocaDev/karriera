-- 28.11 · "Na trego për veten" (Njohja) + fotoja e profilit.
--
-- RENDI: pas 20261128233000_meso.sql; s'varet nga asnjë tabelë tjetër (vetëm auth.users dhe storage). Mund të
-- ekzekutohet disa herë. NUK është aplikuar live. `profiles` S'NDRYSHON (e prek sesioni i roleve).
--
-- Kush shkruan e lexon çka:
--   profili_detajet   VETËM pronari: lexon, shton, ndryshon, fshin rreshtin e vet. Një rresht për përdorues.
--   fotot (Storage)   bucket PRIVAT; VETËM pronari lexon/ngarkon/fshin skedarët te dosja e vet (<user_id>/...).
--   anon              asgjë.
--   punëdhënësi       asgjë. kandidatet_anonim() s'ndryshon: universiteti, qyteti, linqet dhe fotoja e identifikojnë
--                     personin. Rregulli i anonimitetit: asgjë nga kjo s'i shkon punëdhënësit para se kërkuesi të zbulohet.
--   qendra            asgjë (numrat sipas universitetit, kur të vijnë, do të jenë vetëm totale me k ≥ 5, përmes funksionit).
--
-- Përdorimi në app: plotëson filtrin e Punëve dhe përputhjen ("Pse të sugjerohet"), në telefon. Asnjë AI.


-- ============================================================
-- 1. profili_detajet
-- ============================================================
create table if not exists public.profili_detajet (
  user_id        uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  fushat         text[] not null default '{}',
  niveli         text,
  universiteti   text,
  fakulteti      text,
  viti           smallint,
  qyteti         text,
  remote         boolean not null default false,
  zhvendosje     boolean not null default false,
  llojet         text[] not null default '{}',
  aftesite       text[] not null default '{}',
  pikat_e_forta  text[] not null default '{}',
  gjuhet         jsonb not null default '[]',
  prioritetet    text[] not null default '{}',
  paga_min       integer,
  paga_max       integer,
  linqet         jsonb not null default '{}',
  foto_path      text,
  perditesuar_me timestamptz not null default now(),
  constraint profili_detajet_fushat_check check (
    cardinality(fushat) <= 3
    and fushat <@ array['teknologji','zyre','shitje','hoteleri','shendetesi','arsim','marketing','financa','transport','teknike','tjeter']
  ),
  constraint profili_detajet_niveli_check check (niveli is null or niveli in ('student', 'i_diplomuar', '0_2_vjet')),
  constraint profili_detajet_tekstet_check check (
    coalesce(char_length(universiteti), 0) <= 120
    and coalesce(char_length(fakulteti), 0) <= 120
    and coalesce(char_length(qyteti), 0) <= 120
  ),
  constraint profili_detajet_viti_check check (viti is null or viti between 1 and 8),
  constraint profili_detajet_llojet_check check (llojet <@ array['praktike','full_time','part_time','remote']),
  constraint profili_detajet_aftesite_check check (cardinality(aftesite) <= 15),
  constraint profili_detajet_pikat_check check (cardinality(pikat_e_forta) <= 5),
  constraint profili_detajet_gjuhet_check check (jsonb_typeof(gjuhet) = 'array' and jsonb_array_length(gjuhet) <= 8),
  constraint profili_detajet_prioritetet_check check (prioritetet <@ array['paga','mesimi','stabiliteti','fleksibiliteti']),
  constraint profili_detajet_paga_check check (
    (paga_min is null or paga_min between 0 and 20000)
    and (paga_max is null or paga_max between 0 and 20000)
    and (paga_min is null or paga_max is null or paga_min <= paga_max)
  ),
  constraint profili_detajet_linqet_check check (jsonb_typeof(linqet) = 'object' and pg_column_size(linqet) <= 1024),
  -- Fotoja vetëm te dosja e vet: "<user_id>/..." (policy-t e Storage e zbatojnë edhe atje).
  constraint profili_detajet_foto_check check (foto_path is null or foto_path like user_id::text || '/%')
);

-- Çdo aftësi deri në 40 shenja (check s'mund të ketë nën-pyetje: trigger).
create or replace function public.profili_detajet_para_ruajtjes()
returns trigger language plpgsql set search_path = '' as $$
begin
  if exists (select 1 from unnest(new.aftesite) a where char_length(a) not between 1 and 40) then
    raise exception 'Një aftësi ka 1–40 shenja' using errcode = '23514';
  end if;
  if exists (select 1 from unnest(new.pikat_e_forta) a where char_length(a) not between 1 and 40) then
    raise exception 'Një pikë e fortë ka 1–40 shenja' using errcode = '23514';
  end if;
  new.perditesuar_me := now();
  return new;
end $$;

drop trigger if exists profili_detajet_para_ruajtjes on public.profili_detajet;
create trigger profili_detajet_para_ruajtjes
  before insert or update on public.profili_detajet
  for each row execute function public.profili_detajet_para_ruajtjes();

alter table public.profili_detajet enable row level security;
revoke all on public.profili_detajet from anon, authenticated;
grant select, insert, update, delete on public.profili_detajet to authenticated;

drop policy if exists "profili_detajet_lexo_own" on public.profili_detajet;
create policy "profili_detajet_lexo_own" on public.profili_detajet
  for select to authenticated using (user_id = auth.uid());
drop policy if exists "profili_detajet_shto_own" on public.profili_detajet;
create policy "profili_detajet_shto_own" on public.profili_detajet
  for insert to authenticated with check (user_id = auth.uid());
drop policy if exists "profili_detajet_ndrysho_own" on public.profili_detajet;
create policy "profili_detajet_ndrysho_own" on public.profili_detajet
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "profili_detajet_fshi_own" on public.profili_detajet;
create policy "profili_detajet_fshi_own" on public.profili_detajet
  for delete to authenticated using (user_id = auth.uid());


-- ============================================================
-- 2. Fotoja e profilit: bucket privat, vetëm pronari
-- ============================================================
-- Pa URL publike: app-i e lexon me URL të nënshkruar të shkurtër, vetëm për pronarin. Punëdhënësi s'ka asnjë policy.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fotot', 'fotot', false, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "fotot_lexo_own" on storage.objects;
create policy "fotot_lexo_own" on storage.objects
  for select to authenticated using (bucket_id = 'fotot' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "fotot_shto_own" on storage.objects;
create policy "fotot_shto_own" on storage.objects
  for insert to authenticated with check (bucket_id = 'fotot' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "fotot_ndrysho_own" on storage.objects;
create policy "fotot_ndrysho_own" on storage.objects
  for update to authenticated using (bucket_id = 'fotot' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'fotot' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "fotot_fshi_own" on storage.objects;
create policy "fotot_fshi_own" on storage.objects
  for delete to authenticated using (bucket_id = 'fotot' and (storage.foldername(name))[1] = auth.uid()::text);

notify pgrst, 'reload schema';

/* RLS, rastet që duhen provuar (si te 20261125110000_kandidatet_anonim.sql, në një transaksion që kthehet mbrapsht):
   1. A shton dhe lexon rreshtin e vet; B s'e sheh rreshtin e A-së (select = 0), s'e ndryshon dhe s'e fshin.
   2. anon: select/insert refuzohen.
   3. punëdhënësi: select = 0; kandidatet_anonim() s'kthen asnjë kolonë të re.
   4. fushat me 4 vlera, "abc" te fushat, paga_min > paga_max, viti 9, aftësi 41 shenja → refuzohen.
   5. foto_path "<B>/x.jpg" te rreshti i A-së → refuzohet; Storage: A s'lexon "<B>/x.jpg".
*/
