-- Importi ditor nga portalet (pg_cron + pg_net), sipas docs "Scheduling Edge Functions" (WP21).
-- NUK është aplikuar. Aplikohet vetëm me "po"-në e Gentit.
--
-- Para këtij migrimi:
--   1. funksioni "portalet" është deploy-uar dhe një thirrje me {"provo": true} kthen raport të mirë;
--   2. sekreti ruhet te Supabase Vault me emrin portalet_sekreti, me të njëjtën vlerë si sekreti
--      PORTALET_SEKRETI i Edge Functions. Shtohet nga Dashboard-i (Vault), jo nga ky skedar: vlera s'shkon në git.
--
-- Vetëm KosovaJob ka orar:
--   PortalPune i kthen 403 serverit tonë dhe kushtet e tij kërkojnë pëlqim me shkrim. S'e anashkalojmë.
--   OfertaPune i ktheu botit tonë 403 (14.11). Vetëm me leje.
--   Me leje, një portal shtohet me një cron.schedule tjetër, të paktën 10 minuta larg (funksioni ka 150 s).
--
-- Orari është në UTC: 05:00 UTC = 06:00 në Kosovë në dimër (07:00 në verë).
--
-- Kontrolli. pg_net është asinkron: "succeeded" te cron do të thotë vetëm që kërkesa u nis.
--   select status, return_message, start_time from cron.job_run_details order by start_time desc limit 10;
--   Përgjigja e funksionit (duhet status_code 200; ruhet vetëm 6 orë):
--   select status_code, timed_out, error_msg, left(content, 500), created from net._http_response order by id desc limit 5;
-- Ndalimi: select cron.unschedule('portalet-kosovajob');

create extension if not exists pg_cron with schema pg_catalog;
create extension if not exists pg_net with schema extensions;

-- security invoker (parazgjedhja): vetëm kush e lexon vetë Vault-in (cron-i si postgres) mund ta përdorë.
create or replace function public.thirr_portalet(portali text)
returns bigint
language plpgsql
set search_path = ''
as $$
declare
  sekreti text;
begin
  select decrypted_secret into sekreti from vault.decrypted_secrets where name = 'portalet_sekreti';
  -- Pa këtë, thirrja do të nisej pa sekret, do të merrte 401 dhe cron-i prapë do të dilte "succeeded".
  if coalesce(sekreti, '') = '' then
    raise exception 'Mungon sekreti portalet_sekreti te Supabase Vault.';
  end if;

  return net.http_post(
    url := 'https://mlnfamjdkmyszvxxhddr.supabase.co/functions/v1/portalet',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-portalet-sekreti', sekreti),
    body := jsonb_build_object('portalet', jsonb_build_array(portali)),
    timeout_milliseconds := 150000
  );
end;
$$;

revoke execute on function public.thirr_portalet(text) from public, anon, authenticated;

-- I njëjti emër = i njëjti job: riekzekutimi i migrimit s'krijon dyfishim.
select cron.schedule('portalet-kosovajob', '0 5 * * *', $$ select public.thirr_portalet('kosovajob') $$);
