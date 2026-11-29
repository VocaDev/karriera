-- 29.11 · Fusha e punës dhe plotësimi i rreshtave të importuar vetëm nga lista. NUK është aplikuar.
-- Aplikohet PARA deploy-it të funksionit "portalet" të degës claude/portalet-fix-2911 (funksioni i shkruan këto kolona).
-- Mund të ekzekutohet disa herë (idempotent). S'prek RLS-in: anon s'i lexon (grant-i i kolonave të mysafirit s'ndryshon).
--
-- kategoria: fusha nga titulli (supabase/functions/_shared/kategorite.ts): teknologji, zyre, shitje, hoteleri,
--            shendetesi, arsim, marketing, financa, transport, teknike, tjeter. Rreshtat e vjetër e marrin nga
--            funksioni (plotesoKategorite) në ekzekutimin e parë. Null = ende pa llogaritur.
-- detaje_me: kur u lexua faqja e shpalljes. Null = rreshti hyri vetëm nga lista (kompania nga slug-u i linkut, ose karta
--            /jobs?id=N); funksioni e rihap deri në 30 rreshta në ditë dhe e plotëson kompaninë dhe kërkesat.
--
-- Kontrolli:
--   select kategoria, count(*) from public.punet where burimi = 'portal' and aktive group by 1 order by 2 desc;
--   select count(*) filter (where detaje_me is null) as pa_detaje, count(*) filter (where kerkesat is null) as pa_kerkesa
--     from public.punet where burimi = 'portal' and aktive;

alter table public.punet
  add column if not exists kategoria text,
  add column if not exists detaje_me timestamptz;

alter table public.punet drop constraint if exists punet_kategoria_check;
alter table public.punet
  add constraint punet_kategoria_check check (
    kategoria is null or kategoria in (
      'teknologji', 'zyre', 'shitje', 'hoteleri', 'shendetesi', 'arsim', 'marketing', 'financa', 'transport', 'teknike', 'tjeter'
    )
  ) not valid;
alter table public.punet validate constraint punet_kategoria_check;

-- Radha e plotësimit: aktive, pa detaje ose pa kërkesa, më të vjetrat së pari.
create index if not exists punet_plotesimi_idx on public.punet (portali, detaje_me nulls first, krijuar_me)
  where burimi = 'portal' and aktive;

notify pgrst, 'reload schema';
