-- Sa larg shkojnë nivelet falas? (28.11) Lexon public.perdorimi_ai (migrimi 20261128200000_perdorimi_ai.sql).
-- Ekzekutohet në Supabase → SQL Editor (si postgres). Vetëm lexim; asnjë tekst, asnjë përdorues.
-- Dita është UTC (kolona `dita`). Ndrysho intervalin te çdo pyetje sipas nevojës.
--
-- Kufijtë falas për krahasim (28.11.2026): Groq openai/gpt-oss-120b 30 RPM · 1K RPD · 8K TPM · 200K TPD;
-- Groq whisper-large-v3 20 RPM · 2K RPD · 7.2K s audio/orë · 28.8K s audio/ditë; Gemini: shih aistudio.google.com/rate-limit.


-- ============================================================
-- 1 · Thirrjet për ofrues dhe model, për çdo ditë: ok / 429 / gabim, tokenat, audio, vonesa
-- ============================================================
select
  dita,
  ofruesi,
  modeli,
  count(*)                                              as thirrje,
  count(*) filter (where rezultati = 'ok')              as ok,
  count(*) filter (where rezultati = '429')             as kufi_429,
  count(*) filter (where rezultati = 'gabim')           as gabime,
  count(*) filter (where riparim)                       as riparime_json,
  coalesce(sum(tokena_hyrje), 0) + coalesce(sum(tokena_dalje), 0) as tokena,
  round(coalesce(sum(sekonda_audio), 0))                as sekonda_audio,
  percentile_disc(0.5) within group (order by vonesa_ms) filter (where rezultati = 'ok') as vonesa_mediane_ms
from public.perdorimi_ai
where dita >= current_date - 14
group by dita, ofruesi, modeli
order by dita desc, ofruesi, modeli;


-- ============================================================
-- 2 · Përqindja e 429 për ofrues, për çdo ditë
-- ============================================================
select
  dita,
  ofruesi,
  count(*)                                                        as thirrje,
  count(*) filter (where rezultati = '429')                       as kufi_429,
  round(100.0 * count(*) filter (where rezultati = '429') / nullif(count(*), 0), 1) as perqindja_429
from public.perdorimi_ai
where dita >= current_date - 14
group by dita, ofruesi
order by dita desc, ofruesi;


-- ============================================================
-- 3 · Kufiri i parë i goditur çdo ditë, për model: kur (UTC), pas sa thirrjeve OK dhe sa tokenave/sekondave
--     Kjo është përgjigjja e "sa zgjat falas": p.sh. Groq gpt-oss mbaron pas ~N thirrjeve ose ~200K tokenave.
-- ============================================================
with e_para as (
  select dita, ofruesi, modeli, min(krijuar_me) as koha_e_pare_429
  from public.perdorimi_ai
  where rezultati = '429'
  group by dita, ofruesi, modeli
)
select
  p.dita,
  p.ofruesi,
  p.modeli,
  p.koha_e_pare_429,
  count(a.*) filter (where a.rezultati = 'ok')                                as ok_para_kufirit,
  coalesce(sum(a.tokena_hyrje), 0) + coalesce(sum(a.tokena_dalje), 0)         as tokena_para_kufirit,
  round(coalesce(sum(a.sekonda_audio), 0))                                    as sekonda_audio_para_kufirit
from e_para p
left join public.perdorimi_ai a
  on a.dita = p.dita and a.ofruesi = p.ofruesi and a.modeli = p.modeli and a.krijuar_me < p.koha_e_pare_429
group by p.dita, p.ofruesi, p.modeli, p.koha_e_pare_429
order by p.dita desc, p.koha_e_pare_429;


-- ============================================================
-- 4 · Sa herë ra zinxhiri te rezerva: thirrjet sipas funksionit dhe ofruesit (sot)
-- ============================================================
select
  funksioni,
  ofruesi,
  modeli,
  count(*) filter (where rezultati = 'ok')  as ok,
  count(*) filter (where rezultati <> 'ok') as deshtime
from public.perdorimi_ai
where dita = (now() at time zone 'UTC')::date
group by funksioni, ofruesi, modeli
order by funksioni, ofruesi, modeli;


-- ============================================================
-- 5 · Kulmi i kërkesave në minutë për ofrues (afër 30 RPM te Groq = kufiri i minutës, jo i ditës)
-- ============================================================
select
  ofruesi,
  modeli,
  date_trunc('minute', krijuar_me) as minuta,
  count(*)                         as kerkesa
from public.perdorimi_ai
where krijuar_me >= now() - interval '1 day'
group by ofruesi, modeli, date_trunc('minute', krijuar_me)
order by kerkesa desc
limit 10;
