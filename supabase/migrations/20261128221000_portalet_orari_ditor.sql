-- 28.11 · Çdo mëngjes shpallje të reja nga tre burime (KosovaJob, Telegrafi Jobs, APRK). NUK është aplikuar.
-- Pas 20261128220000_punet_skadimi.sql dhe pas deploy-it të funksionit "portalet" të ri.
--
-- Një thirrje për çdo burim, 8 minuta larg: funksioni ka 150 s, dhe çdo portal lexohet me pauzë 2 s mes faqeve
-- (robots.txt), deri në 20 faqe detajesh + 8 thirrje AI falas. Kështu një portal i ngadaltë s'ua ha kohën të tjerëve,
-- dhe kufiri i Groq-ut (8K tokena në minutë) s'goditet nga tre portale njëherësh.
--   05:00 UTC kosovajob · 05:08 UTC telegrafi · 05:16 UTC aprk · 05:30 UTC pastro_punet (migrimi i mëparshëm)
--   (05:00 UTC = 06:00 në Kosovë në dimër, 07:00 në verë.)
--
-- Sekreti mbetet te Supabase Vault me emrin portalet_sekreti (public.thirr_portalet e lexon; 20261128170000).
-- Pa të, çdo thirrje ngre gabimin "Mungon sekreti portalet_sekreti te Supabase Vault." dhe s'dërgon asgjë.
--
-- Kontrolli:
--   select jobname, schedule, command, active from cron.job order by jobname;
--   select status_code, timed_out, left(content, 500), created from net._http_response order by id desc limit 5;
-- Ndalimi: select cron.unschedule('portalet-telegrafi'); (njësoj për kosovajob, aprk)

create extension if not exists pg_cron with schema pg_catalog;

-- cron.schedule me një emër që ekziston e përditëson job-in (s'e dyfishon).
select cron.schedule('portalet-kosovajob', '0 5 * * *', $$ select public.thirr_portalet('kosovajob') $$);
select cron.schedule('portalet-telegrafi', '8 5 * * *', $$ select public.thirr_portalet('telegrafi') $$);
select cron.schedule('portalet-aprk', '16 5 * * *', $$ select public.thirr_portalet('aprk') $$);
