-- 29.11 · Pajisjet për push (token-at Expo) dhe opt-out-i i njoftimeve. NUK është aplikuar: e aplikon Genti.
--
-- E njëjta formë si te dega e dizajnit (claude/ui-2911); në merge mbahet një kopje e vetme e këtij skedari.
-- RENDI: s'varet nga asnjë tabelë tjetër (vetëm auth.users). Mund të ekzekutohet disa herë.
--
-- Kush çka:
--   pronari (authenticated)  lexon, shton, ndryshon, fshin VETËM rreshtat e vet (user_id = auth.uid()).
--   app-i                    regjistro_pajisjen() pas lejes së njoftimeve; ndrysho_njoftimet() te Cilësimet;
--                            "delete from pajisjet where token = ..." kur del nga llogaria.
--   dergo-njoftim (Edge)     lexon token-at me çelësin sekret dhe fshin ata që Expo i kthen "DeviceNotRegistered".
--   anon                     asgjë.
--
-- Privatësia: token-i s'është e dhënë personale e lexueshme, por lidh telefonin me llogarinë: s'del kurrë te tjetri.

create table if not exists public.pajisjet (
  token             text primary key check (token ~ '^(ExponentPushToken|ExpoPushToken)\[[A-Za-z0-9_-]{10,}\]$'),
  user_id           uuid not null default auth.uid() references auth.users (id) on delete cascade,
  platform          text not null check (platform in ('ios', 'android')),
  -- Opt-out-i i përdoruesit (Cilësimet → Njoftimet). Mbahet njësoj në të gjitha pajisjet e tij (ndrysho_njoftimet).
  njoftimet_aktive  boolean not null default true,
  updated_at        timestamptz not null default now()
);
create index if not exists pajisjet_perdoruesi on public.pajisjet (user_id) where njoftimet_aktive;

alter table public.pajisjet enable row level security;
revoke all on public.pajisjet from anon, authenticated;
grant select, insert, update, delete on public.pajisjet to authenticated;

drop policy if exists "pajisjet_lexo_own" on public.pajisjet;
create policy "pajisjet_lexo_own" on public.pajisjet
  for select to authenticated using (user_id = auth.uid());
drop policy if exists "pajisjet_shto_own" on public.pajisjet;
create policy "pajisjet_shto_own" on public.pajisjet
  for insert to authenticated with check (user_id = auth.uid());
drop policy if exists "pajisjet_ndrysho_own" on public.pajisjet;
create policy "pajisjet_ndrysho_own" on public.pajisjet
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "pajisjet_fshi_own" on public.pajisjet;
create policy "pajisjet_fshi_own" on public.pajisjet
  for delete to authenticated using (user_id = auth.uid());


-- ============================================================
-- regjistro_pajisjen: upsert i token-it për përdoruesin aktual
-- ============================================================
-- Security definer sepse i njëjti telefon mund të ketë qenë i një llogarie tjetër (dalje → hyrje me llogari tjetër):
-- RLS-i do ta ndalonte përditësimin e rreshtit të tjetrit. Token-i i kalon atij që e ka telefonin TANI, që njoftimet e
-- llogarisë së vjetër të mos shfaqen te përdoruesi i ri. Opt-out-i merret nga pajisjet e tjera të përdoruesit, nëse ka.
create or replace function public.regjistro_pajisjen(p_token text, p_platform text)
returns void
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_aktive boolean;
begin
  if v_uid is null then
    raise exception 'Hyr në llogari' using errcode = '42501';
  end if;
  select bool_and(p.njoftimet_aktive) into v_aktive from public.pajisjet p where p.user_id = v_uid;
  insert into public.pajisjet (token, user_id, platform, njoftimet_aktive, updated_at)
  values (p_token, v_uid, p_platform, coalesce(v_aktive, true), now())
  on conflict (token) do update
    set user_id = excluded.user_id,
        platform = excluded.platform,
        njoftimet_aktive = excluded.njoftimet_aktive,
        updated_at = now();
end $$;
revoke execute on function public.regjistro_pajisjen(text, text) from public, anon;
grant execute on function public.regjistro_pajisjen(text, text) to authenticated;


-- ============================================================
-- ndrysho_njoftimet: opt-out / opt-in për të gjitha pajisjet e përdoruesit
-- ============================================================
create or replace function public.ndrysho_njoftimet(p_aktive boolean)
returns void
language sql volatile security invoker set search_path = '' as $$
  update public.pajisjet set njoftimet_aktive = p_aktive, updated_at = now() where user_id = auth.uid();
$$;
revoke execute on function public.ndrysho_njoftimet(boolean) from public, anon;
grant execute on function public.ndrysho_njoftimet(boolean) to authenticated;

notify pgrst, 'reload schema';

/* RLS, rastet që duhen provuar (në një transaksion që kthehet mbrapsht):
   1. A regjistron token-in e vet dhe e lexon; B s'e sheh (select = 0), s'e ndryshon, s'e fshin.
   2. B thërret regjistro_pajisjen me token-in e A-së (i njëjti telefon): rreshti kalon te B; A s'e sheh më.
   3. anon: select/insert refuzohen. Token "abc" refuzohet nga check-u.
   4. ndrysho_njoftimet(false) prek vetëm rreshtat e thirrësit.
*/
