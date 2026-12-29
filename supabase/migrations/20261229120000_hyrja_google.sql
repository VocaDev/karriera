-- Hyrja me Google.
-- 1) Emri i profilit merret nga Google (full_name / name) kur app-i s'ka dërguar `emri`.
-- 2) Siguria: "Confirm email" është i fikur, ndaj dikush mund të hapë llogari me email-in e një tjetri. Supabase e lidh
--    Google me atë llogari sipas email-it. Kur lidhet Google për herë të parë, fjalëkalimi i vjetër fshihet dhe sesionet
--    e vjetra mbyllen: hyn vetëm ai që e ka vërtet email-in. Fjalëkalim të ri vë me "Harrove fjalëkalimin?".
--    Kufiri: një token i lëshuar para lidhjes vlen te API-ja e të dhënave derisa të skadojë (më së shumti 1 orë).

create or replace function public.krijo_profilin()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_lloji text := case when new.raw_user_meta_data ->> 'lloji' = 'punedhenes' then 'punedhenes' else 'kerkues' end;
  v_roli  text := new.raw_user_meta_data ->> 'roli_synuar';
begin
  insert into public.profiles (id, lloji, emri, organizata, roli_synuar)
  values (
    new.id,
    v_lloji,
    left(coalesce(
      new.raw_user_meta_data ->> 'emri',
      new.raw_user_meta_data ->> 'full_name',
      new.raw_user_meta_data ->> 'name',
      ''
    ), 80),
    left(nullif(trim(new.raw_user_meta_data ->> 'organizata'), ''), 80),
    case when v_lloji = 'kerkues' and v_roli in ('SWE', 'Asistent/PR') then v_roli end
  );
  return new;
end $$;
revoke execute on function public.krijo_profilin() from public, anon, authenticated;

create or replace function public.mbyll_hyrjet_e_vjetra()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  update auth.users set encrypted_password = null where id = new.user_id and encrypted_password is not null;
  delete from auth.sessions where user_id = new.user_id; -- refresh_tokens fshihen bashkë me to (cascade)
  return new;
end $$;
revoke execute on function public.mbyll_hyrjet_e_vjetra() from public, anon, authenticated;

drop trigger if exists kur_lidhet_google on auth.identities;
create trigger kur_lidhet_google
  after insert on auth.identities
  for each row when (new.provider <> 'email')
  execute function public.mbyll_hyrjet_e_vjetra();
