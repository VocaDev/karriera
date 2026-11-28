-- 28.11 · Matësi i përdorimit të AI-së (vendimi i Gentit: "gjithçka falas, pastaj shohim ku paguajmë").
-- Një rresht për çdo thirrje HTTP te një ofrues AI-je (tekst, STT, TTS), i shkruar nga Edge Functions me çelësin
-- sekret (supabase/functions/_shared/matesi-ai.ts). Leximi: supabase/sql/perdorimi.sql në SQL Editor.
--
-- RENDI: s'varet nga asnjë tabelë tjetër. Mund të ekzekutohet disa herë.
-- Pa këtë migrim funksionet punojnë njësoj: matësi shkruan një rresht gabimi në log dhe vazhdon.
--
-- Kush çka:
--   Edge Functions (service role)  VETËM shtojnë rreshta (service role kalon RLS-in).
--   app-i (anon / authenticated)   ASGJË: RLS pa asnjë policy + revoke. Tabela s'shihet as s'shkruhet nga telefoni.
--   Leximi                         vetëm Genti/Edoniku në SQL Editor (postgres).
--
-- Privatësia: asnjë tekst (prompt, CV, përgjigje, transkript), asnjë user_id, asnjë çelës. Vetëm etiketa dhe numra.

create table if not exists public.perdorimi_ai (
  id             bigint generated always as identity primary key,
  krijuar_me     timestamptz not null default now(),
  -- Dita UTC: kufijtë ditorë të Groq-ut dhe Gemini-t numërohen sipas ofruesit; UTC është reference e qëndrueshme.
  dita           date generated always as ((krijuar_me at time zone 'UTC')::date) stored,
  -- "cv-review", "gati", "intervista-kthesa", "intervista-zeri:stt", ...
  funksioni      text not null check (funksioni ~ '^[a-z0-9:_-]{1,40}$'),
  ofruesi        text not null check (ofruesi in ('groq', 'gemini', 'anthropic')),
  modeli         text not null check (char_length(modeli) between 1 and 80),
  modi           text not null check (modi in ('falas', 'pagese')),
  rezultati      text not null check (rezultati in ('ok', '429', 'gabim')),
  statusi_http   smallint check (statusi_http between 100 and 599),
  vonesa_ms      integer not null check (vonesa_ms between 0 and 600000),
  tokena_hyrje   integer check (tokena_hyrje >= 0),
  tokena_dalje   integer check (tokena_dalje >= 0),
  sekonda_audio  numeric(8, 1) check (sekonda_audio >= 0),
  -- true = thirrja ishte riparimi i një JSON-i që s'kaloi skemën
  riparim        boolean not null default false
);

create index if not exists perdorimi_ai_dita_ofruesi on public.perdorimi_ai (dita, ofruesi, modeli);
create index if not exists perdorimi_ai_429 on public.perdorimi_ai (krijuar_me) where rezultati = '429';

alter table public.perdorimi_ai enable row level security;
-- Asnjë policy: anon dhe authenticated s'kanë asnjë rresht. Revoke e mbyll edhe në nivel privilegjesh.
revoke all on table public.perdorimi_ai from anon, authenticated;
revoke all on sequence public.perdorimi_ai_id_seq from anon, authenticated;
grant insert, select on table public.perdorimi_ai to service_role;
grant usage on sequence public.perdorimi_ai_id_seq to service_role;

comment on table public.perdorimi_ai is
  'Një rresht për çdo thirrje te një ofrues AI-je (Edge Functions, service role). Pa tekst dhe pa përdorues. Lexo me supabase/sql/perdorimi.sql.';
