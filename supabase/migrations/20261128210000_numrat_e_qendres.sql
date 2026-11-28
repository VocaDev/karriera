-- B15: "Shpallje" te qendra numëronte çdo rresht të punet, edhe punët private të kërkuesve ("Sill linkun tënd")
-- dhe shpalljet joaktive ose me afat të kaluar. Tani numëron vetëm shpalljet publike që ende pranojnë aplikime
-- (i njëjti rregull si lista e app-it: aktive, jo private, afati bosh ose nga sot).
-- E PAAPLIKUAR: me OK-në e Gentit. Mund të ekzekutohet disa herë. Kërkon j6-hyrja-rls.sql, 20261114120000 dhe
-- 20261118100000. Lejet mbeten si më parë (vetëm authenticated; funksioni vetë lejon vetëm llojin "qender").

create or replace function public.numrat_e_qendres()
returns table (kerkues bigint, punedhenes bigint, punet bigint, ruajtje bigint)
language plpgsql stable security definer set search_path = '' as $$
begin
  if public.lloji_im() is distinct from 'qender' then
    raise exception 'Vetëm për qendrën e karrierës' using errcode = '42501';
  end if;
  return query select
    (select count(*) from public.profiles p where p.lloji = 'kerkues'),
    (select count(*) from public.profiles p where p.lloji = 'punedhenes'),
    (select count(*) from public.punet p
      where p.aktive and not p.private
        and (p.afati is null or p.afati >= (now() at time zone 'Europe/Belgrade')::date)),
    (select count(*) from public.punet_e_ruajtura);
end $$;

revoke execute on function public.numrat_e_qendres() from public, anon;
grant execute on function public.numrat_e_qendres() to authenticated;
