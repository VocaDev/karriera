-- PP04 · Verifikimi i organizatave me dorë (vetëm ekipi, në SQL Editor si postgres / service_role).
-- App-i s'ka asnjë rrugë për ta vendosur "verifikuar" (20261129100000_organizatat.sql).
--
-- Çka kontrollon ekipi para se të verifikojë:
--   1. Numri i biznesit ekziston në ARBK dhe emri përputhet (https://arbk.rks-gov.net).
--   2. Email-i i llogarisë është në domenin e kompanisë (kolona "email_ne_domen"). Gmail/Hotmail = pyet para se ta pranosh.
--   3. Qendra e karrierës: email-i në domenin e universitetit (p.sh. umib.net) dhe një kontakt i njohur.

-- 1 · Kush pret verifikimin
select o.id, o.lloji, o.emri, o.numri_biznesit, o.domeni, o.qyteti, o.universiteti,
       u.email,
       split_part(u.email, '@', 2) = o.domeni as email_ne_domen,
       o.krijuar_me, o.shenimi_ekipit
from public.organizatat o
join auth.users u on u.id = o.llogaria_id
where not o.verifikuar
order by o.krijuar_me;

-- 2 · Verifiko (zëvendëso id-në)
-- select public.verifiko_organizaten('00000000-0000-0000-0000-000000000000', true);

-- 3 · Refuzo ose kërko diçka (organizata e sheh shënimin te "Kompania")
-- select public.verifiko_organizaten('00000000-0000-0000-0000-000000000000', false,
--   'Numri i biznesit s''përputhet me emrin. Na shkruani nga email-i i kompanisë.');

-- 4 · Hiq verifikimin (p.sh. pas një raportimi për mashtrim): ftesat dhe bisedat e saj ngrihen menjëherë.
-- select public.verifiko_organizaten('00000000-0000-0000-0000-000000000000', false, 'Pezulluar pas një raportimi.');

-- 5 · Si bëhet një llogari "qender" (vetëm këtu), pastaj qendra plotëson profilin në app dhe e verifikon ekipi:
-- update public.profiles set lloji = 'qender' where id = (select id from auth.users where email = '...');

-- 6 · Raportimet e hapura të bisedave (plani 3.7): kopja e mesazheve, pa id të kërkuesit
select r.id, r.krijuar_me, r.raportoi, r.arsyeja, r.shenimi, f.pseudonimi, p.titulli, o.emri as kompania, r.kopja
from public.raportimet r
left join public.ftesat f on f.id = r.ftesa_id
left join public.punet p on p.id = f.puna_id
left join public.organizatat o on o.llogaria_id = f.punedhenesi_id
where r.gjendja = 'hapur'
order by r.krijuar_me;
-- update public.raportimet set gjendja = 'shqyrtuar' where id = '...';
