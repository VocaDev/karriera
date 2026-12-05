-- 05.12 · Rolet: punëdhënësi dhe qendra e karrierës (docs/rolet-0512/AUDITI.md, bordi 61c, 64b, 69c, 97b, 99b, 102b).
-- NUK është aplikuar live: e aplikon Genti (SQL Editor ose `supabase db query --file`). Mund të ekzekutohet disa herë.
--
-- RENDI: pas 20261129110000_ftesat.sql (ftesat, fto_kandidatin, kandidatet_brenda, ka_kontakt, etiketa_nga_h),
-- 20261129120000_qendra.sql (qendra_anetaret, qendra_rekomandimet, partneritetet, k_fsheh) dhe 20261128233000_meso.sql
-- (meso_progresi). Pa to dështon menjëherë, pa ndryshuar asgjë.
--
-- Çka shton:
--   1. Ftesa "praktike" (para-testi, bordi 64b): punëdhënësi fton një kandidat anonim ta praktikojë intervistën për
--      pozitën. S'ka asnjë tabelë të re: është lloji i tretë i ftesës. Kompania sheh vetëm notën që shihte edhe më parë
--      (kandidatet_e_pozites.intervista_nota), kurrë përgjigjet.
--   2. Rekomando një punë (bordi 99b, 102b): qendra rekomandon kohortës një pozitë aktive publike, VETËM të një kompanie
--      partnere (partneriteti 'pranuar') ose të vetën (thirrjet). Studenti e sheh me lidhjen te "A jam gati?".
--   3. Rruga e kohortës (bordi 97b): sa studentë të qendrës kanë kaluar secilin hap të rrugës (CV → Përputhja →
--      Intervista → Mëso → Gati). Vetëm agregate, me të njëjtën mbrojtje si paneli_i_qendres(): numërohen vetëm grupet
--      (fusha + viti) me ≥ 5 dhe çdo qelizë fshihet kur kohorta ose plotësi i saj brenda qendrës ka 1–4.
--
-- Privatësia: asnjë funksion s'kthen një user_id apo një rresht të një studenti. RLS-i i tabelave mbetet si ishte
-- (qendra_rekomandimet dhe ftesat s'kanë grant për app-in: shkruhen vetëm me funksionet security definer këtu).


-- ============================================================
-- 1 · Ftesa për intervistë praktike
-- ============================================================
alter table public.ftesat drop constraint if exists ftesat_lloji_check;
alter table public.ftesat add constraint ftesat_lloji_check check (lloji in ('apliko', 'bisede', 'praktike'));

-- E njëjta si te 20261129110000_ftesat.sql, vetëm me llojin e tretë dhe mesazhin e tij të sistemit.
create or replace function public.fto_kandidatin(
  p_puna_id text,
  p_kodi text,
  p_lloji text,
  p_mesazhi text default null
)
returns uuid
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_kandidati record;
  v_id uuid;
  v_mesazhi text := nullif(trim(coalesce(p_mesazhi, '')), '');
begin
  if v_uid is null or public.lloji_im() is distinct from 'punedhenes' then
    raise exception 'Vetëm për punëdhënësit' using errcode = '42501';
  end if;
  if not public.organizata_e_verifikuar() then
    raise exception 'Kompania juaj është në verifikim. Ftesat hapen pasi ekipi ta verifikojë.' using errcode = 'KRV01';
  end if;
  if p_lloji is null or p_lloji not in ('apliko', 'bisede', 'praktike') then
    raise exception 'Lloji i ftesës s''njihet' using errcode = '22023';
  end if;
  if not exists (
    select 1 from public.punet p
    where p.id = p_puna_id and p.pronari_id = v_uid and not p.private and p.aktive
  ) then
    raise exception 'Pozita është e mbyllur ose s''është e jotja' using errcode = '42501';
  end if;
  if v_mesazhi is not null and char_length(v_mesazhi) > 500 then
    raise exception 'Mesazhi është shumë i gjatë (maks. 500 shenja)' using errcode = '22023';
  end if;
  if v_mesazhi is not null and public.ka_kontakt(v_mesazhi) then
    raise exception 'Kontaktet s''dërgohen derisa kandidati ta ndajë identitetin.' using errcode = 'KRK01';
  end if;
  if (select count(*) from public.ftesat f where f.punedhenesi_id = v_uid and f.krijuar_me > now() - interval '1 day') >= 20 then
    raise exception 'Keni arritur kufirin: 20 ftesa në ditë.' using errcode = 'KRL01';
  end if;

  select x.user_id, x.h into v_kandidati
  from public.kandidatet_brenda(v_uid, p_puna_id) x
  where substr(x.h, 1, 16) = p_kodi;
  if not found then
    raise exception 'Ky kandidat s''shfaqet më te lista' using errcode = 'P0002';
  end if;

  insert into public.ftesat (puna_id, punedhenesi_id, kerkuesi_id, pseudonimi, kodi, lloji)
  values (p_puna_id, v_uid, v_kandidati.user_id, public.etiketa_nga_h(v_kandidati.h), p_kodi, p_lloji)
  on conflict (punedhenesi_id, puna_id, kerkuesi_id) do nothing
  returning id into v_id;
  if v_id is null then
    raise exception 'Ky kandidat është ftuar tashmë për këtë pozitë' using errcode = '23505';
  end if;

  insert into public.ftesa_mesazhet (ftesa_id, ana, teksti)
  values (v_id, 'sistemi', case p_lloji
    when 'apliko' then 'Ftesë për të aplikuar.'
    when 'praktike' then 'Ftesë për të praktikuar intervistën për këtë pozitë. Kompania sheh vetëm notën, jo përgjigjet.'
    else 'Ftesë për një bisedë.' end);
  if v_mesazhi is not null then
    insert into public.ftesa_mesazhet (ftesa_id, ana, teksti) values (v_id, 'punedhenesi', v_mesazhi);
  end if;
  update public.ftesat set punedhenesi_lexoi = now() where id = v_id;
  return v_id;
end $$;
revoke execute on function public.fto_kandidatin(text, text, text, text) from public, anon;
grant execute on function public.fto_kandidatin(text, text, text, text) to authenticated;


-- ============================================================
-- 2 · Rekomando një punë (vetëm partnerë ose thirrjet e qendrës)
-- ============================================================
alter table public.qendra_rekomandimet
  add column if not exists puna_id text references public.punet (id) on delete cascade;
create index if not exists qendra_rekomandimet_puna on public.qendra_rekomandimet (puna_id) where puna_id is not null;

-- A mund ta rekomandojë qendra këtë punë? Aktive, publike, dhe e një kompanie partnere ('pranuar') ose e vetë qendrës.
-- Brendshëm: e thërrasin vetëm funksionet më poshtë (revoke nga app-i).
create or replace function public.puna_e_rekomandueshme(p_org uuid, p_puna_id text)
returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1
    from public.punet p
    join public.organizatat q on q.id = p_org
    where p.id = p_puna_id and p.aktive and not p.private
      and (not p.demo or public.jam_demo())
      and (
        p.pronari_id = q.llogaria_id
        or exists (
          select 1 from public.partneritetet pt
          join public.organizatat k on k.id = pt.organizata_id
          where pt.qendra_id = p_org and pt.gjendja = 'pranuar' and k.verifikuar and k.llogaria_id = p.pronari_id
        )
      )
  )
$$;
revoke execute on function public.puna_e_rekomandueshme(uuid, text) from public, anon, authenticated;

-- Qendra: pozitat që mund t'i rekomandojë (të partnerëve dhe të vetat), më të rejat para.
create or replace function public.punet_per_rekomandim()
returns table (id text, titulli text, kompania text, qyteti text, afati date, e_imja boolean)
language plpgsql stable security definer set search_path = '' as $$
#variable_conflict use_column
declare
  v_org uuid := public.organizata_ime_e_verifikuar();
begin
  if auth.uid() is null or public.lloji_im() is distinct from 'qender' then
    raise exception 'Vetëm për qendrën e karrierës' using errcode = '42501';
  end if;
  if v_org is null then
    raise exception 'Qendra juaj është në verifikim.' using errcode = 'KRV01';
  end if;
  return query
  select p.id, p.titulli, p.kompania, p.qyteti, p.afati, p.pronari_id = auth.uid()
  from public.punet p
  where public.puna_e_rekomandueshme(v_org, p.id)
  order by (p.pronari_id = auth.uid()), p.krijuar_me desc
  limit 50;
end $$;
revoke execute on function public.punet_per_rekomandim() from public, anon;
grant execute on function public.punet_per_rekomandim() to authenticated;

create or replace function public.rekomando_punen(p_fusha text, p_viti int, p_puna_id text, p_teksti text)
returns uuid
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_org uuid := public.organizata_ime_e_verifikuar();
  v_puna record;
  v_id uuid;
  v_teksti text := nullif(trim(coalesce(p_teksti, '')), '');
begin
  if auth.uid() is null or public.lloji_im() is distinct from 'qender' then
    raise exception 'Vetëm për qendrën e karrierës' using errcode = '42501';
  end if;
  if v_org is null then
    raise exception 'Qendra juaj është në verifikim.' using errcode = 'KRV01';
  end if;
  if p_fusha is not null and not public.eshte_kategori(p_fusha) then
    raise exception 'Fusha s''njihet' using errcode = '22023';
  end if;
  if p_viti is not null and p_viti not between 1 and 6 then
    raise exception 'Viti s''njihet' using errcode = '22023';
  end if;
  if v_teksti is not null and char_length(v_teksti) > 500 then
    raise exception 'Mesazhi është shumë i gjatë (maks. 500 shenja)' using errcode = '22023';
  end if;
  if not public.puna_e_rekomandueshme(v_org, p_puna_id) then
    raise exception 'Mund të rekomandoni vetëm pozita aktive të partnerëve ose thirrjet tuaja.' using errcode = 'KRP01';
  end if;
  if (select count(*) from public.qendra_rekomandimet r where r.qendra_id = v_org and r.krijuar_me > now() - interval '1 day') >= 20 then
    raise exception 'Kufiri: 20 rekomandime në ditë.' using errcode = 'KRL01';
  end if;
  select p.titulli, public.kategoria_e_punes(p.titulli, p.roli) as kategoria into v_puna
  from public.punet p where p.id = p_puna_id;
  insert into public.qendra_rekomandimet (qendra_id, fusha, viti, titulli, teksti, aftesia, kategoria, puna_id)
  values (v_org, p_fusha, p_viti, left(v_puna.titulli, 120), v_teksti, null, v_puna.kategoria, p_puna_id)
  returning id into v_id;
  return v_id;
end $$;
revoke execute on function public.rekomando_punen(text, int, text, text) from public, anon;
grant execute on function public.rekomando_punen(text, int, text, text) to authenticated;

-- Studenti: si më parë, plus puna (vetëm kur është ende aktive dhe publike; ndryshe rekomandimi s'shfaqet).
drop function if exists public.rekomandimet_per_mua();
create or replace function public.rekomandimet_per_mua()
returns table (
  id uuid, qendra text, titulli text, teksti text, aftesia text, kategoria text, krijuar_me timestamptz,
  puna_id text, kompania text, afati date
)
language sql stable security definer set search_path = '' as $$
  select r.id, o.emri, r.titulli, r.teksti, r.aftesia, r.kategoria, r.krijuar_me,
         r.puna_id, p.kompania, p.afati
  from public.qendra_anetaret a
  join public.qendra_rekomandimet r on r.qendra_id = a.qendra_id
  join public.organizatat o on o.id = a.qendra_id
  left join public.punet p on p.id = r.puna_id
  where a.user_id = auth.uid()
    and (r.fusha is null or r.fusha = a.fusha)
    and (r.viti is null or r.viti = a.viti)
    and (r.puna_id is null or (p.aktive and not p.private))
  order by r.krijuar_me desc
  limit 20
$$;
revoke execute on function public.rekomandimet_per_mua() from public, anon;
grant execute on function public.rekomandimet_per_mua() to authenticated;


-- ============================================================
-- 3 · Rruga e kohortës: ku ngecin studentët (vetëm agregate, k ≥ 5)
-- ============================================================
-- Hapat (për studentët e kohortës, vetëm grupet fushë + vit me ≥ 5 anëtarë, si te paneli_te_dhenat):
--   cv          ka të paktën një CV
--   perputhja   ka bërë "A jam gati?" për të paktën një punë (90 ditët e fundit)
--   intervista  ka përfunduar të paktën një intervistë praktike (90 ditët e fundit)
--   meso        ka nisur të paktën një burim te Mëso
--   gati        ≥ 80% për të paktën një punë (kontrolli i fundit për çdo punë, 90 ditët e fundit)
create or replace function public.rruga_te_dhenat(p_org uuid, p_fusha text, p_viti int)
returns jsonb
language sql stable security definer set search_path = '' as $$
  with anetaret_ok as (
    select a.user_id, a.fusha, a.viti
    from public.qendra_anetaret a
    where a.qendra_id = p_org
      and (select count(*) from public.qendra_anetaret b
           where b.qendra_id = p_org and b.fusha = a.fusha and b.viti is not distinct from a.viti) >= 5
  ),
  kohorta as (
    select o.user_id from anetaret_ok o
    where (p_fusha is null or o.fusha = p_fusha) and (p_viti is null or o.viti = p_viti)
  ),
  te_fundit as (
    select distinct on (g.user_id, g.puna_id) g.user_id, g.perqindja
    from public.gatishmeria g
    join kohorta ko on ko.user_id = g.user_id
    where g.krijuar_me > now() - interval '90 days'
    order by g.user_id, g.puna_id, g.krijuar_me desc
  )
  select jsonb_build_object(
    'n', (select count(*)::int from kohorta),
    'cv', (select count(*)::int from kohorta ko
           where exists (select 1 from public.cvs c where c.user_id = ko.user_id)),
    'perputhja', (select count(distinct t.user_id)::int from te_fundit t),
    'intervista', (select count(*)::int from kohorta ko
                   where exists (select 1 from public.intervistat i
                                 where i.user_id = ko.user_id and i.gjendja = 'perfunduar'
                                   and i.perfunduar_me > now() - interval '90 days')),
    'meso', (select count(*)::int from kohorta ko
             where exists (select 1 from public.meso_progresi m where m.user_id = ko.user_id)),
    'gati', (select count(*)::int from (select t.user_id from te_fundit t group by t.user_id having max(t.perqindja) >= 80) x)
  )
$$;
revoke execute on function public.rruga_te_dhenat(uuid, text, int) from public, anon, authenticated;

create or replace function public.rruga_e_kohortes(p_fusha text default null, p_viti int default null)
returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_org uuid := public.organizata_ime_e_verifikuar();
  k constant int := 5;
  a jsonb;  -- gjithë qendra (vetëm grupet ≥ 5)
  c jsonb;  -- kohorta e zgjedhur
  v_n int;
begin
  if auth.uid() is null or public.lloji_im() is distinct from 'qender' then
    raise exception 'Vetëm për qendrën e karrierës' using errcode = '42501';
  end if;
  if v_org is null then
    raise exception 'Qendra juaj është në verifikim. Paneli hapet pasi ekipi ta verifikojë.' using errcode = 'KRV01';
  end if;
  if p_fusha is not null and not public.eshte_kategori(p_fusha) then
    raise exception 'Fusha s''njihet' using errcode = '22023';
  end if;

  a := public.rruga_te_dhenat(v_org, null, null);
  c := case when p_fusha is null and p_viti is null then a else public.rruga_te_dhenat(v_org, p_fusha, p_viti) end;

  v_n := public.k_fsheh((c ->> 'n')::int, (a ->> 'n')::int, k);
  if v_n is null or v_n < k then
    return jsonb_build_object('k', k, 'mjaft', false);
  end if;

  return jsonb_build_object(
    'k', k,
    'mjaft', true,
    'studentet', v_n,
    'hapat', jsonb_build_object(
      'cv',         public.k_fsheh((c ->> 'cv')::int,         (a ->> 'cv')::int, k),
      'perputhja',  public.k_fsheh((c ->> 'perputhja')::int,  (a ->> 'perputhja')::int, k),
      'intervista', public.k_fsheh((c ->> 'intervista')::int, (a ->> 'intervista')::int, k),
      'meso',       public.k_fsheh((c ->> 'meso')::int,       (a ->> 'meso')::int, k),
      'gati',       public.k_fsheh((c ->> 'gati')::int,       (a ->> 'gati')::int, k)
    )
  );
end $$;
revoke execute on function public.rruga_e_kohortes(text, int) from public, anon;
grant execute on function public.rruga_e_kohortes(text, int) to authenticated;


notify pgrst, 'reload schema';


/* ============================================================
   TESTI (SQL Editor, si postgres). Brenda një transaksioni që kthehet mbrapsht: s'mbetet asgjë në bazë.
   Sukses = vetëm NOTICE "OK". Çdo kontroll që dështon ndalon testin me "TESTI DËSHTOI: ...".

begin;
do $$
declare
  v_kerkues uuid := gen_random_uuid();
begin
  -- 1. Lloji i ri pranohet nga check-u, një lloj i panjohur jo.
  if not exists (select 1 from pg_constraint where conname = 'ftesat_lloji_check'
                 and pg_get_constraintdef(oid) like '%praktike%') then
    raise exception 'TESTI DËSHTOI: ftesat_lloji_check pa praktike';
  end if;
  -- 2. Funksionet e brendshme s'thirren nga app-i.
  if has_function_privilege('authenticated', 'public.rruga_te_dhenat(uuid, text, int)', 'execute')
     or has_function_privilege('authenticated', 'public.puna_e_rekomandueshme(uuid, text)', 'execute') then
    raise exception 'TESTI DËSHTOI: funksion i brendshëm i hapur për authenticated';
  end if;
  -- 3. Një kërkues s'e thërret dot rrugën e kohortës.
  perform set_config('request.jwt.claims', json_build_object('sub', v_kerkues, 'role', 'authenticated')::text, true);
  begin
    perform public.rruga_e_kohortes(null, null);
    raise exception 'TESTI DËSHTOI: kërkuesi lexoi rrugën e kohortës';
  exception when others then
    if sqlerrm like 'TESTI DËSHTOI%' then raise; end if;
  end;
  -- 4. k_fsheh: 3 nga 40 fshihet; 37 fshihet kur plotësi është 3; 20 nga 40 del.
  if public.k_fsheh(3, 40) is not null or public.k_fsheh(37, 40) is not null or public.k_fsheh(20, 40) <> 20 then
    raise exception 'TESTI DËSHTOI: k_fsheh';
  end if;
  raise notice 'OK';
end $$;
rollback;
============================================================ */
