-- 29.11 · Mëso+: katalogu i burimeve falas nga API-të (Microsoft Learn, YouTube), freeCodeCamp (vetëm linke) dhe
-- OpenLearn (vetëm linke), plus burimet e YouTube-it që lexohen çdo javë.
--
-- RENDI: pas 20261128233000_meso.sql. Mund të ekzekutohet disa herë. NUK është aplikuar live.
-- PARA CRON-IT: deploy "meso-katalogu" (--no-verify-jwt), sekreti MESO_KATALOGU_SEKRETI te Edge Functions dhe e
-- njëjta vlerë te Vault me emrin meso_katalogu_sekreti (nga Dashboard-i: vlera s'shkon në git).
-- YOUTUBE_API_KEY është opsional: pa të, YouTube kapërcehet.
--
-- Kush shkruan e lexon çka:
--   meso_katalogu   lexojnë llogaritë (authenticated); shkruan VETËM serveri (çelësi sekret). anon: asgjë.
--   meso_kanalet    vetëm serveri.


-- ============================================================
-- 1. Katalogu
-- ============================================================
create table if not exists public.meso_katalogu (
  id              text primary key,
  burimi          text not null,
  lloji           text not null,
  titulli         text not null,
  pershkrimi      text,
  lidhja          text not null,
  kohezgjatja     int,                 -- minuta, vetëm kur burimi e thotë
  niveli          text,
  gjuha           text not null,
  aftesite        text[] not null,     -- id-të e src/data/meso/aftesite.ts, e para kryesorja
  autori          text,                -- kanali i YouTube-it ose kush kreditohet
  foto            text,
  -- JO-KOMERCIALE (OpenLearn: CC BY-NC-SA, sipas ikonës së licencës te faqet e kurseve). Licenca NC përplaset me
  -- çdo plan me pagesë: para tij këta rreshta hiqen me "delete from public.meso_katalogu where jo_komerciale".
  -- (Te app-i: PA_BURIMET_JOKOMERCIALE, src/lib/meso-logjika.ts.)
  jo_komerciale   boolean not null default false,
  renditja        int not null default 0,
  perditesuar     timestamptz not null default now(),
  constraint meso_katalogu_id_check check (id ~ '^(ms|yt|fcc|ol)\.[A-Za-z0-9._-]{1,155}$'),
  constraint meso_katalogu_burimi_check check (burimi in ('mslearn', 'youtube', 'freecodecamp', 'openlearn')),
  constraint meso_katalogu_lloji_check check (lloji in ('modul', 'rruge', 'video', 'certifikim', 'seksion', 'kurs')),
  constraint meso_katalogu_titulli_check check (char_length(titulli) between 1 and 300),
  constraint meso_katalogu_pershkrimi_check check (pershkrimi is null or char_length(pershkrimi) <= 600),
  constraint meso_katalogu_lidhja_check check (lidhja ~ '^https://[^[:space:]]+$' and char_length(lidhja) <= 600),
  constraint meso_katalogu_foto_check check (foto is null or (foto ~ '^https://[^[:space:]]+$' and char_length(foto) <= 600)),
  constraint meso_katalogu_koha_check check (kohezgjatja is null or kohezgjatja > 0),
  constraint meso_katalogu_niveli_check check (niveli is null or niveli in ('beginner', 'intermediate', 'advanced')),
  constraint meso_katalogu_gjuha_check check (gjuha in ('sq', 'en')),
  constraint meso_katalogu_aftesite_check check (cardinality(aftesite) between 1 and 8),
  constraint meso_katalogu_autori_check check (autori is null or char_length(autori) <= 200),
  constraint meso_katalogu_nc_check check (burimi <> 'openlearn' or jo_komerciale)
);

create index if not exists meso_katalogu_aftesite on public.meso_katalogu using gin (aftesite);
create index if not exists meso_katalogu_burimi on public.meso_katalogu (burimi, perditesuar);

alter table public.meso_katalogu enable row level security;

revoke all on public.meso_katalogu from anon, authenticated;
grant select on public.meso_katalogu to authenticated;

-- YouTube (Developer Policies III.E.4): të dhënat pa leje të përdoruesit s'mbahen mbi 30 ditë pa u rifreskuar.
-- Edhe nëse cron-i i fshirjes s'ecën, rreshtat e vjetër s'i lexon askush nga app-i.
drop policy if exists "meso_katalogu_lexo" on public.meso_katalogu;
create policy "meso_katalogu_lexo" on public.meso_katalogu
  for select to authenticated
  using (burimi <> 'youtube' or perditesuar > now() - interval '30 days');


-- ============================================================
-- 2. Burimet e YouTube-it (lista të zgjedhura me dorë; një njësi kuote secila)
-- ============================================================
create table if not exists public.meso_kanalet (
  id              text primary key,    -- id-ja e kanalit (UC…) ose e listës (PL…)
  lloji           text not null,
  emri            text not null,
  gjuha           text not null,
  aftesite        text[] not null,
  maks            int not null default 25,
  aktiv           boolean not null default true,
  kontrolluar_me  timestamptz,
  gabimi          text,                -- gabimi i leximit të fundit, null kur shkoi mirë
  constraint meso_kanalet_id_check check (
    (lloji = 'kanal' and id ~ '^UC[A-Za-z0-9_-]{22}$') or (lloji = 'playliste' and id ~ '^PL[A-Za-z0-9_-]{9,48}$')
  ),
  constraint meso_kanalet_lloji_check check (lloji in ('kanal', 'playliste')),
  constraint meso_kanalet_gjuha_check check (gjuha in ('sq', 'en')),
  constraint meso_kanalet_aftesite_check check (cardinality(aftesite) between 1 and 8),
  constraint meso_kanalet_maks_check check (maks between 1 and 50)
);

alter table public.meso_kanalet enable row level security;
revoke all on public.meso_kanalet from anon, authenticated;


-- ============================================================
-- 3. Progresi edhe për artikujt e katalogut
-- ============================================================
-- Id-të e katalogut kanë shkronja të mëdha, pika dhe "_" (p.sh. yt.dQw4w9WgXcQ).
alter table public.meso_progresi drop constraint if exists meso_progresi_burimi_check;
alter table public.meso_progresi
  add constraint meso_progresi_burimi_check check (burimi_id ~ '^[A-Za-z0-9._-]{1,160}$');

-- Aftësitë e artikullit në çastin që u shënua: hapi "Mëso" i rrugës mbetet i saktë edhe kur artikulli del nga katalogu
-- (p.sh. një video e YouTube-it pas 30 ditësh). Për burimet e zgjedhura në app mbetet bosh.
alter table public.meso_progresi add column if not exists aftesite text[] not null default '{}';
alter table public.meso_progresi drop constraint if exists meso_progresi_aftesite_check;
alter table public.meso_progresi add constraint meso_progresi_aftesite_check check (cardinality(aftesite) <= 8);


-- ============================================================
-- 4. Orari (UTC). Një thirrje për burim, 8 minuta larg: funksioni ka 150 s.
--    E hënë: 04:10 Microsoft Learn · 04:18 freeCodeCamp · 04:26 YouTube. Çdo ditë 04:45: fshirja 30-ditore.
-- Kontrolli:  select jobname, schedule, active from cron.job where jobname like 'meso-%';
--             select status_code, left(content, 600), created from net._http_response order by id desc limit 5;
-- Ndalimi:    select cron.unschedule('meso-katalogu-youtube'); (njësoj për të tjerat)
-- ============================================================
create extension if not exists pg_cron with schema pg_catalog;
create extension if not exists pg_net with schema extensions;

-- security invoker (parazgjedhja): vetëm kush e lexon vetë Vault-in (cron-i si postgres) mund ta përdorë.
create or replace function public.thirr_meso_katalogu(burimi text)
returns bigint
language plpgsql
set search_path = ''
as $$
declare
  sekreti text;
begin
  select decrypted_secret into sekreti from vault.decrypted_secrets where name = 'meso_katalogu_sekreti';
  if coalesce(sekreti, '') = '' then
    raise exception 'Mungon sekreti meso_katalogu_sekreti te Supabase Vault.';
  end if;

  return net.http_post(
    url := 'https://mlnfamjdkmyszvxxhddr.supabase.co/functions/v1/meso-katalogu',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-meso-sekreti', sekreti),
    body := jsonb_build_object('burimet', jsonb_build_array(burimi)),
    timeout_milliseconds := 150000
  );
end;
$$;

revoke execute on function public.thirr_meso_katalogu(text) from public, anon, authenticated;

select cron.schedule('meso-katalogu-mslearn', '10 4 * * 1', $$ select public.thirr_meso_katalogu('mslearn') $$);
select cron.schedule('meso-katalogu-freecodecamp', '18 4 * * 1', $$ select public.thirr_meso_katalogu('freecodecamp') $$);
select cron.schedule('meso-katalogu-youtube', '26 4 * * 1', $$ select public.thirr_meso_katalogu('youtube') $$);
select cron.schedule(
  'meso-youtube-30-dite', '45 4 * * *',
  $$ delete from public.meso_katalogu where burimi = 'youtube' and perditesuar < now() - interval '30 days' $$
);


-- ============================================================
-- 5. Farat: listat e YouTube-it. Secila u hap më 29.11.2026 (oEmbed) dhe u kontrolluan titujt e videove të para.
--    Riekzekutimi s'i mbishkruan ndryshimet e bëra me dorë.
-- ============================================================
insert into public.meso_kanalet (id, lloji, emri, gjuha, aftesite) values
  ('PL-4XNR5HKgqSfchhLk6cWx_De8BfqxJw8', 'playliste', 'Edustation · Trajnim Microsoft Excel', 'sq', '{excel}'),
  ('PL_syGVyniqbvEWXMy9IH4k3Hgs_n9_ITz', 'playliste', 'Mëso Shqip Akademi · Excel', 'sq', '{excel}'),
  ('PLJTZR1P2tilLal2oj7i5LUFRV_ZQD1Qf3', 'playliste', 'Bledi Alushaj · Excel Shqip', 'sq', '{excel}'),
  ('PLnqW6xxztw8st3PQ4SPXzasti_LAuO47T', 'playliste', 'Excel SHQIP', 'sq', '{excel}'),
  ('PLYZpPjl-6VkUi79yZRA1vcn1GcF_GL92R', 'playliste', 'Renix Po · Microsoft Word', 'sq', '{word-office}'),
  ('PLkb6iMmjDw77q6yIJyoi2SNwLZncoB12F', 'playliste', 'PËR PROGRAMERA · JavaScript', 'sq', '{javascript,programim}'),
  ('PLkb6iMmjDw744zLpA8d-ORSQRxzWZ3bYi', 'playliste', 'PËR PROGRAMERA · Python', 'sq', '{python,programim}'),
  ('PLkb6iMmjDw76ZYHSy3iUGQsl5OAlRpw9V', 'playliste', 'PËR PROGRAMERA · MySQL', 'sq', '{sql}'),
  ('PLE4Tv4FqOG3XFjpYFbZglIgUtjB1Q0HUq', 'playliste', 'ProgramimShqip · HTML dhe CSS', 'sq', '{html-css}'),
  ('PLE4Tv4FqOG3UECiKAcupfoBnvcurPOFNb', 'playliste', 'ProgramimShqip · Python', 'sq', '{python}'),
  ('PLSHOLmcdTCi_4g-HEjhnrzVPhQQHOHKwL', 'playliste', 'Mësonjëtorja · JavaScript', 'sq', '{javascript}'),
  ('PLIVmN9QzYD-k', 'playliste', 'Creative Hub Kosovo · Front-end', 'sq', '{html-css,react}'),
  ('PLa5RW5-vb6Gk', 'playliste', 'Creative Hub Kosovo · Power BI dhe Python', 'sq', '{analiza-te-dhenave,python}'),
  ('PLYYuK4y-D5dg', 'playliste', 'Creative Hub Kosovo · Digital Marketing', 'sq', '{marketing}'),
  ('PL-4XNR5HKgqSJL17lzF8mzC-PPbHkg8uI', 'playliste', 'Edustation · Digital Marketing', 'sq', '{marketing,rrjetet-sociale}'),
  ('PLdiPI-HrQylnrRdazMeA6geTxubWIfhk3', 'playliste', 'Leksione Kontabiliteti', 'sq', '{kontabiliteti}'),
  ('PLR1gXhF5AuuvjjIke98mtPrIWMB7YwJtM', 'playliste', 'Shaban B. Abazi · Kontabilitet', 'sq', '{kontabiliteti,financat}'),
  ('PL89EHDZ1uMY0BQGpIiaky5zU3ijHgUkTo', 'playliste', 'Maluki Accounting', 'sq', '{kontabiliteti}'),
  ('PLWN-brI7dUEl5tRRglCks_2LZLCdvOWTZ', 'playliste', 'MËSO ANGLISHT (Flori)', 'sq', '{anglisht}'),
  ('PLNL2DuaQVtVAc-G6_XbYc-JKIjcmGN3Bv', 'playliste', 'Mëso Gjermanisht Shqip', 'sq', '{gjermanisht}'),
  ('PL68jcWxpJaZiuJdiJEk5voHOY_uTgPD94', 'playliste', 'Albert Mustafa · AutoCAD shqip', 'sq', '{autocad}'),
  ('PLSI-5mkiQPBVu5nPa36GhE05xySYQ8tml', 'playliste', 'Mëso Falas · Gjej punë pa shumë eksperiencë', 'sq', '{cv,intervista}'),
  ('PLlKpQrBME6xLYoubjOqowzcCCd0ivQVLY', 'playliste', 'Kevin Stratvert · Excel', 'en', '{excel}'),
  ('PLmHVyfmcRKyx1KSoobwukzf1Nf-Y97Rw0', 'playliste', 'Leila Gharani · Excel basics', 'en', '{excel}'),
  ('UCkndrGoNpUDV-uia6a9jwVg', 'kanal', 'excelisfun', 'en', '{excel}'),
  ('PL6qIzGkkiXFEnk5z4yNFgz4CrLyOeHH7s', 'playliste', 'Indeed · Interview Tips', 'en', '{intervista}'),
  ('PLCcteVWYyBttgFMp1ihqWo2ZVgO3kAetA', 'playliste', 'CareerVidz · Customer Service', 'en', '{klientet}'),
  ('PLWKjhJtqVAbnqBxcdjVGgT3uVR10bzTEB', 'playliste', 'freeCodeCamp.org · Python', 'en', '{python}'),
  ('PLWKjhJtqVAbkFiqHnNaxpOPhh9tSWMXIF', 'playliste', 'freeCodeCamp.org · Git dhe GitHub', 'en', '{git}'),
  ('PLWKjhJtqVAbkArDMazoARtNz1aMwNWmvC', 'playliste', 'freeCodeCamp.org · React', 'en', '{react}'),
  ('PL0Zuz27SZ-6OH3xackTS2KLcnmxx5wW7c', 'playliste', 'Dave Gray · React Native', 'en', '{react-native}'),
  ('PLxcVdHxGGxDG7PqajHUxL1Mcj4hTlYmJd', 'playliste', 'The Waiter''s Academy', 'en', '{restorant}'),
  ('PL1DcgJC444qDBqdYFgzkoVPQvYlgrzRCr', 'playliste', 'Bailies Coffee Roasters · Barista', 'en', '{barista}'),
  ('PL5zKSeS09l339nB6ujJPQ9Rsv99_b-aTb', 'playliste', 'Accounting Stuff · Basics', 'en', '{kontabiliteti}'),
  ('PLhNZoh-Z6znn7K70tFC0Q0GpzuYI6kv9s', 'playliste', 'Professor Rockey · Public Relations', 'en', '{pr}')
on conflict (id) do nothing;


-- ============================================================
-- 6. Farat: OpenLearn, VETËM linke me kredit (© The Open University), jo_komerciale.
--    Secili u hap më 29.11.2026 (faqja i bllokon skriptet, prandaj u kontrolluan me shfletim dhe funksioni s'i rifreskon).
-- ============================================================
insert into public.meso_katalogu (id, burimi, lloji, titulli, lidhja, kohezgjatja, gjuha, aftesite, autori, jo_komerciale, renditja) values
  ('ol.companies-and-financial-accounting', 'openlearn', 'kurs', 'Companies and financial accounting',
   'https://www.open.edu/openlearn/money-business/companies-and-financial-accounting/content-section-0',
   360, 'en', '{financat,kontabiliteti}', 'The Open University · OpenLearn', true, 0),
  ('ol.managing-my-money', 'openlearn', 'kurs', 'Managing my money',
   'https://www.open.edu/openlearn/money-business/managing-my-money/content-section-overview',
   null, 'en', '{financat}', 'The Open University · OpenLearn', true, 1),
  ('ol.computers-and-computer-systems', 'openlearn', 'kurs', 'An introduction to computers and computer systems',
   'https://www.open.edu/openlearn/digital-computing/an-introduction-computers-and-computer-systems/content-section-0',
   960, 'en', '{mbeshtetje-it}', 'The Open University · OpenLearn', true, 0),
  ('ol.cyber-security-stay-safe-online', 'openlearn', 'kurs', 'Introduction to cyber security: stay safe online',
   'https://www.open.edu/openlearn/digital-computing/introduction-cyber-security-stay-safe-online/content-section-overview',
   null, 'en', '{siguria-kibernetike}', 'The Open University · OpenLearn', true, 0),
  ('ol.learn-to-code-for-data-analysis', 'openlearn', 'kurs', 'Learn to code for data analysis',
   'https://www.open.edu/openlearn/digital-computing/learn-code-data-analysis/content-section-overview',
   null, 'en', '{analiza-te-dhenave,python}', 'The Open University · OpenLearn', true, 0),
  ('ol.take-your-teaching-online', 'openlearn', 'kurs', 'Take your teaching online',
   'https://www.open.edu/openlearn/education-development/education/take-your-teaching-online/content-section-overview',
   null, 'en', '{mesimdhenia}', 'The Open University · OpenLearn', true, 0),
  ('ol.marketing-in-the-21st-century', 'openlearn', 'kurs', 'Marketing in the 21st Century',
   'https://www.open.edu/openlearn/money-business/marketing-the-21st-century/content-section-overview',
   360, 'en', '{marketing}', 'The Open University · OpenLearn', true, 0)
on conflict (id) do nothing;

notify pgrst, 'reload schema';


-- ------------------------------------------------------------
-- Provat (pas ekzekutimit; ende s'janë ekzekutuar):
--   anon:          select * from meso_katalogu / meso_kanalet                    → DENY permission denied
--   authenticated: select * from meso_katalogu                                   → ALLOW (pa video > 30 ditë)
--                  insert / update / delete te meso_katalogu                     → DENY permission denied
--                  select * from meso_kanalet                                    → DENY permission denied
--                  select public.thirr_meso_katalogu('youtube')                  → DENY permission denied
--                  insert into meso_progresi (burimi_id, gjendja, aftesite)
--                    values ('yt.dQw4w9WgXcQ', 'nisur', '{excel}')               → ALLOW, vetëm e imja
--   service_role:  upsert / delete te meso_katalogu                              → ALLOW
-- ------------------------------------------------------------
