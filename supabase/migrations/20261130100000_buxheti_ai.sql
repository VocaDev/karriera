-- 30.11 · Buxheti i AI-së me pagesë (Haiku 5.5 për gjithçka, provë me përdorues të vërtetë) dhe kesh-i i AI-së.
-- NUK është aplikuar. RENDI: pas 20261128200000_perdorimi_ai.sql. Mund të ekzekutohet disa herë.
--
-- 1. perdorimi_ai merr kosto_usd (vlerësim: tokenat × çmimet e Haiku 5.5, supabase/functions/_shared/buxheti.ts) dhe
--    user_id (kush e shkaktoi thirrjen; null për portalet). rezultati pranon edhe 'buxheti' (kufiri u arrit → falas).
-- 2. shpenzimi_ai(): shpenzimi i sotëm dhe i këtij muaji (UTC) në USD. Vetëm service_role (Edge Functions).
--    Pa këtë funksion, buxheti.ts s'e di shpenzimin dhe çdo thirrje shkon te zinxhiri falas (s'e kalon kurrë buxhetin).
-- 3. ai_kesh: rezultatet e lexo-linkun për 7 ditë (kesh-ai.ts). Pa asnjë policy: vetëm serveri. Pastrim çdo ditë.
--
-- Privatësia: user_id lejon "kush harxhon më shumë" te supabase/sql/perdorimi.sql (vetëm SQL Editor). Asnjë tekst.
-- Fshirja e llogarisë: user_id bëhet null (rreshti i kostos mbetet për buxhetin, pa lidhje me personin).

create extension if not exists pg_cron with schema pg_catalog;

-- ============================================================
-- 1 · Kostoja dhe përdoruesi te perdorimi_ai
-- ============================================================
alter table public.perdorimi_ai
  add column if not exists kosto_usd numeric(12, 6) check (kosto_usd is null or kosto_usd >= 0),
  add column if not exists user_id uuid references auth.users (id) on delete set null;

alter table public.perdorimi_ai drop constraint if exists perdorimi_ai_rezultati_check;
alter table public.perdorimi_ai
  add constraint perdorimi_ai_rezultati_check check (rezultati in ('ok', '429', 'gabim', 'buxheti'));

create index if not exists perdorimi_ai_kosto on public.perdorimi_ai (krijuar_me) where kosto_usd > 0;
create index if not exists perdorimi_ai_perdoruesi on public.perdorimi_ai (user_id, krijuar_me) where user_id is not null;


-- ============================================================
-- 2 · shpenzimi_ai(): sot dhe këtë muaj (UTC), në USD
-- ============================================================
create or replace function public.shpenzimi_ai()
returns table (dita_usd numeric, muaji_usd numeric)
language sql stable security definer set search_path = '' as $$
  select
    coalesce(sum(p.kosto_usd) filter (
      where p.krijuar_me >= (date_trunc('day', now() at time zone 'UTC') at time zone 'UTC')
    ), 0),
    coalesce(sum(p.kosto_usd), 0)
  from public.perdorimi_ai p
  where p.krijuar_me >= (date_trunc('month', now() at time zone 'UTC') at time zone 'UTC')
    and p.kosto_usd > 0;
$$;
revoke execute on function public.shpenzimi_ai() from public, anon, authenticated;
grant execute on function public.shpenzimi_ai() to service_role;


-- ============================================================
-- 3 · ai_kesh (lexo-linkun: i njëjti link → i njëjti rezultat për 7 ditë)
-- ============================================================
create table if not exists public.ai_kesh (
  celesi      text primary key check (celesi ~ '^[0-9a-f]{64}$'),   -- SHA-256 i llojit + linkut + rolit
  lloji       text not null check (lloji in ('lexo-linkun')),
  vlera       jsonb not null check (jsonb_typeof(vlera) = 'object' and pg_column_size(vlera) <= 16384),
  krijuar_me  timestamptz not null default now()
);
alter table public.ai_kesh enable row level security;
revoke all on public.ai_kesh from anon, authenticated;
grant select, insert, update, delete on public.ai_kesh to service_role;

select cron.schedule('ai-kesh-pastro', '40 3 * * *', $$ delete from public.ai_kesh where krijuar_me < now() - interval '7 days' $$);

notify pgrst, 'reload schema';

/* Provat:
   1. Si authenticated: select te perdorimi_ai dhe ai_kesh → 0 rreshta / i refuzuar; rpc shpenzimi_ai → refuzohet.
   2. Si service_role: insert te perdorimi_ai me kosto_usd 0.0012 dhe rezultati 'buxheti' → pranohen;
      select * from public.shpenzimi_ai() → dita_usd dhe muaji_usd përfshijnë 0.0012.
   3. Fshirja e një përdoruesi → rreshtat e tij te perdorimi_ai mbeten me user_id null.
*/
