-- Dosja ime (bordi 51–52): dokumentet që kërkuesi i mban gati për aplikime (diploma, certifikata, referenca…).
-- Vendimi i Gentit, 30.11: "the documents you would need to apply for a job, you save them inside our app".
--
-- Kush çka mund:
--   dokumentet               vetëm pronari lexon, shton, riemërton (titulli, lloji) dhe fshin rreshtat e vet.
--                            Punëdhënësi, qendra dhe anon s'kanë asnjë qasje. Shtimi vetëm nga kërkuesi.
--   storage "dokumentet"     bucket privat; çdo përdorues vetëm dosjen e vet "<user_id>/…"; PDF, JPG, PNG, WebP; ≤ 10 MB.
-- CV-ja e ngarkuar s'kopjohet këtu: app-i e lexon nga tabela "cvs" dhe bucket-i "cv" (pa skedarë të dyfishtë).
-- Fshirja e llogarisë: rreshtat ikin me "on delete cascade"; skedarët i fshin funksioni fshi-llogarine
-- (bucket-i "dokumentet" shtohet te BUCKETS, shih raportin e 30.11).

create table if not exists public.dokumentet (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  lloji       text not null
              check (lloji in ('cv', 'diplome', 'certifikate', 'leter_motivimi', 'reference', 'portofol', 'tjeter')),
  titulli     text not null check (char_length(btrim(titulli)) between 1 and 120),
  skedari     text not null,
  formati     text not null check (formati in ('pdf', 'jpg', 'png', 'webp')),
  madhesia    integer not null check (madhesia > 0 and madhesia <= 10485760),
  krijuar_me  timestamptz not null default now(),
  -- Rruga e skedarit është gjithmonë në dosjen e pronarit (si te "cvs").
  constraint dokumentet_skedari_i_pronarit check (skedari like (user_id::text || '/%')),
  constraint dokumentet_skedari_unik unique (skedari)
);

create index if not exists dokumentet_user_idx on public.dokumentet (user_id, krijuar_me desc);

alter table public.dokumentet enable row level security;

revoke all on public.dokumentet from anon, authenticated;
grant select, delete on public.dokumentet to authenticated;
grant insert (lloji, titulli, skedari, formati, madhesia) on public.dokumentet to authenticated;
-- Vetëm titulli dhe lloji ndryshojnë (riemërtimi); skedari, pronari dhe madhësia s'preken.
grant update (lloji, titulli) on public.dokumentet to authenticated;

drop policy if exists "dokumentet_lexo_own" on public.dokumentet;
create policy "dokumentet_lexo_own" on public.dokumentet
  for select to authenticated
  using (user_id = auth.uid());

drop policy if exists "dokumentet_shto_own" on public.dokumentet;
create policy "dokumentet_shto_own" on public.dokumentet
  for insert to authenticated
  with check (user_id = auth.uid() and public.lloji_im() = 'kerkues');

drop policy if exists "dokumentet_perditeso_own" on public.dokumentet;
create policy "dokumentet_perditeso_own" on public.dokumentet
  for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "dokumentet_fshi_own" on public.dokumentet;
create policy "dokumentet_fshi_own" on public.dokumentet
  for delete to authenticated
  using (user_id = auth.uid());

-- ============================================================
-- Storage: bucket privat "dokumentet" (≤ 10 MB; PDF, JPG, PNG, WebP).
-- Skedarët: dokumentet/{user_id}/{uuid}.{pdf|jpg|png|webp}
-- ============================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('dokumentet', 'dokumentet', false, 10485760, array['application/pdf', 'image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set
  public = false,
  file_size_limit = 10485760,
  allowed_mime_types = array['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];

drop policy if exists "dokumentet_storage_lexo_own" on storage.objects;
create policy "dokumentet_storage_lexo_own" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'dokumentet'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "dokumentet_storage_shto_own" on storage.objects;
create policy "dokumentet_storage_shto_own" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'dokumentet'
    and (storage.foldername(name))[1] = auth.uid()::text
    and public.lloji_im() = 'kerkues'
  );

-- Pa mbishkrim: çdo ngarkim është skedar i ri.
drop policy if exists "dokumentet_storage_fshi_own" on storage.objects;
create policy "dokumentet_storage_fshi_own" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'dokumentet'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

notify pgrst, 'reload schema';
