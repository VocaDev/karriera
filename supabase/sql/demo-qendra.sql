-- DEMO · Të dhëna të sajuara për Qendrën e Karrierës (PP15), që paneli të ketë çka të tregojë gjatë provës.
-- Shih docs/demo-qendra.md. Pastrimi: supabase/sql/demo-qendra-pastro.sql (heq vetëm këto).
--
-- Kërkon migrimet 20261129100000_organizatat.sql, 20261129110000_ftesat.sql dhe 20261129120000_qendra.sql.
-- Ekzekutohet në SQL Editor (si postgres). Mund të ekzekutohet disa herë: s'krijon dyfishime (id-të janë të qëndrueshme,
-- dhe historiku i gatishmërisë / intervistave të studentëve demo rikrijohet me data të freskëta).
--
-- Çka krijon (çdo gjë e njohshme si demo):
--   30 studentë   demo-student-01..30@karriera.test, "Student Demo 01..30", pa fjalëkalim, pa email të konfirmuar dhe
--                 të bllokuar (banned_until +100 vjet): askush s'hyn dot si ata. Të bashkuar me qendrën demo: teknologji 15 (vitet 2, 3, 4 · 5 secili),
--                 zyrë 5 (viti 3), shitje 5 (viti 4), marketing 5 (viti 2). Çdo grup ka ≥ 5, ndaj numrat shfaqen.
--   2 kompani     demo-kompania-1/2@karriera.test (të bllokuara si studentët), të verifikuara, me 3 pozita të hapura
--                 secila, me punet.demo = true: pozitat s'u shfaqen kërkuesve, mysafirëve dhe qendrave të vërteta.
--   llogarite_demo  qendra demo, studentët dhe kompanitë (burimi 'demo-qendra.sql'): vetëm ato i shohin të dhënat demo.
--                 E para është partnere e qendrës (pranuar); e dyta s'është ftuar, që ta provosh "Fto".
--   gatishmëria   8 kontrolle për çdo student e punë, një në javë për 8 javë, që rriten (trend i dukshëm), me aftësi që
--                 mungojnë e mbivendosen (Testimi, Docker, SQL, Excel, …) dhe zvogëlohen me kohën. modeli = 'demo'.
--   intervistat   2–3 intervista praktike të përfunduara për çdo student në 6 javët e fundit.
--
-- Qendra demo: VETËM llogaria me profiles.lloji = 'qender' dhe "demo" në email, emër ose organizatë (kurrë një qendër
-- tjetër). Nëse ka disa, shkruaj email-in e saj te v_email_i_qendres më poshtë (vetëm në SQL Editor; mos e bëj commit).
-- Pa asnjë përputhje skripti ndalon me gabim dhe s'krijon asgjë.
-- Nëse qendra s'ka ende profil organizate, krijohet një ("Qendra e Karrierës · Demo"), i verifikuar; nëse e ka por s'është
-- e verifikuar, verifikohet. Të dyja shënohen te organizatat.shenimi_ekipit, që pastrimi t'i kthejë saktë.

do $$
declare
  v_email_i_qendres text := null;   -- vetëm kur ka disa qendra demo: email-i i asaj që do (me "demo" brenda)
  v_qendra_llogaria uuid;
  v_qendra uuid;
  v_n int;
  v_org public.organizatat;
  v_kompani uuid[] := array[]::uuid[];
  v_kompani_org uuid[] := array[]::uuid[];
  v_uid uuid;
  v_email text;
  v_i int;
  v_k int;
  v_j int;
  v_fusha text;
  v_viti int;
  v_punet text[];
  v_puna text;
  v_baza int;
  v_perqindja int;
  v_pool text[];
  v_ke text[];
  v_mungon jsonb;
  v_ke_json jsonb;
  v_roli text;
  -- Pozitat e kompanive demo: (kompania 1..2, çelësi, titulli, roli, aftësitë)
  v_pozitat constant text[][] := array[
    array['1', 'p1', 'Junior Developer (React)', 'SWE', 'React,TypeScript,Git'],
    array['1', 'p2', 'QA Tester (praktikë)', 'SWE', 'Testimi,SQL,Jira'],
    array['1', 'p3', 'Praktikant/e IT Help Desk', 'SWE', 'Rrjetet,Windows,Komunikim'],
    array['2', 'p4', 'Asistent/e Administrative', 'Asistent/PR', 'Excel,Komunikim,Anglisht'],
    array['2', 'p5', 'Agjent/e Shitjesh', 'Tjetër', 'Shitje,Komunikim,CRM'],
    array['2', 'p6', 'Koordinator/e Marketingu', 'Asistent/PR', 'Canva,Instagram,Shkrim']
  ];
begin
  -- ---------- 1 · Qendra demo: VETËM me shenjën "demo" (email, emër ose organizatë), kurrë "qendra e vetme" ----------
  select count(*) into v_n
  from public.profiles p join auth.users u on u.id = p.id
  where p.lloji = 'qender'
    and (u.email ilike '%demo%' or p.emri ilike '%demo%' or coalesce(p.organizata, '') ilike '%demo%')
    and (v_email_i_qendres is null or lower(u.email) = lower(trim(v_email_i_qendres)));
  if v_n <> 1 then
    raise exception 'Qendra demo s''u gjet pa dyshim: % llogari "qender" me "demo" në email/emër%. Shkruaj email-in e saj te v_email_i_qendres (duhet të ketë "demo" në email ose emër).',
      v_n, case when v_email_i_qendres is null then '' else ' dhe këtë email' end;
  end if;
  select p.id into v_qendra_llogaria
  from public.profiles p join auth.users u on u.id = p.id
  where p.lloji = 'qender'
    and (u.email ilike '%demo%' or p.emri ilike '%demo%' or coalesce(p.organizata, '') ilike '%demo%')
    and (v_email_i_qendres is null or lower(u.email) = lower(trim(v_email_i_qendres)));

  -- Llogaria e qendrës demo i sheh të dhënat demo (punet.demo, studentët demo te totalet).
  insert into public.llogarite_demo (user_id, burimi) values (v_qendra_llogaria, 'demo-qendra.sql')
  on conflict (user_id) do nothing;

  select * into v_org from public.organizatat o where o.llogaria_id = v_qendra_llogaria;
  if v_org.id is null then
    insert into public.organizatat (llogaria_id, lloji, emri, domeni, qyteti, universiteti, verifikuar, verifikuar_me, shenimi_ekipit)
    values (v_qendra_llogaria, 'qender', 'Qendra e Karrierës · Demo', 'karriera.test', 'Mitrovicë', 'Universiteti Demo',
            true, now(), 'demo-qendra.sql: krijuar nga seed-i')
    returning id into v_qendra;
  else
    v_qendra := v_org.id;
    if not v_org.verifikuar then
      update public.organizatat
        set verifikuar = true, verifikuar_me = now(), shenimi_ekipit = 'demo-qendra.sql: verifikuar nga seed-i'
        where id = v_qendra;
    end if;
  end if;

  -- ---------- 2 · Dy kompani demo, të verifikuara, me pozita të hapura ----------
  for v_k in 1 .. 2 loop
    v_email := format('demo-kompania-%s@karriera.test', v_k);
    v_uid := md5('karriera-demo:' || v_email)::uuid;
    insert into auth.users (instance_id, id, aud, role, email, raw_app_meta_data, raw_user_meta_data,
                            confirmation_token, recovery_token, email_change_token_new, email_change, banned_until,
                            created_at, updated_at)
    values ('00000000-0000-0000-0000-000000000000', v_uid, 'authenticated', 'authenticated', v_email,
            '{"provider":"email","providers":["email"]}',
            jsonb_build_object('lloji', 'punedhenes', 'emri', format('Kompania Demo %s', v_k),
                               'organizata', case v_k when 1 then 'Demo Tech SH.P.K.' else 'Demo Shërbime SH.P.K.' end),
            '', '', '', '', now() + interval '100 years', now(), now())
    on conflict (id) do update set banned_until = now() + interval '100 years';   -- trigger-i kur_krijohet_llogaria krijon profilin "punedhenes"
    insert into public.llogarite_demo (user_id, burimi) values (v_uid, 'demo-qendra.sql') on conflict (user_id) do nothing;

    insert into public.organizatat (llogaria_id, lloji, emri, numri_biznesit, domeni, qyteti, verifikuar, verifikuar_me, shenimi_ekipit)
    values (v_uid, 'kompani', case v_k when 1 then 'Demo Tech SH.P.K.' else 'Demo Shërbime SH.P.K.' end,
            format('999000000%s', v_k), 'karriera.test', case v_k when 1 then 'Prishtinë' else 'Mitrovicë' end,
            true, now(), 'demo-qendra.sql')
    on conflict (llogaria_id) do update set verifikuar = true;

    v_kompani := v_kompani || v_uid;
    v_kompani_org := v_kompani_org || (select o.id from public.organizatat o where o.llogaria_id = v_uid);
  end loop;

  for v_j in 1 .. array_length(v_pozitat, 1) loop
    insert into public.punet (id, titulli, kompania, qyteti, roli, pershkrimi, aftesite, burimi, pronari_id, aktive, kerkesat, demo)
    values (
      md5('karriera-demo:puna:' || v_pozitat[v_j][2])::uuid::text,
      v_pozitat[v_j][3],
      case v_pozitat[v_j][1] when '1' then 'Demo Tech SH.P.K.' else 'Demo Shërbime SH.P.K.' end,
      case v_pozitat[v_j][1] when '1' then 'Prishtinë' else 'Mitrovicë' end,
      v_pozitat[v_j][4],
      'Pozitë DEMO për provën e Qendrës së Karrierës. S''është shpallje e vërtetë.',
      string_to_array(v_pozitat[v_j][5], ','),
      'perdoruesi',
      v_kompani[v_pozitat[v_j][1]::int],
      true,
      jsonb_build_object('permbledhja', 'Pozitë DEMO (e sajuar).', 'kerkesat', to_jsonb(string_to_array(v_pozitat[v_j][5], ','))),
      true   -- punet.demo: s'u shfaqet kërkuesve, mysafirëve dhe qendrave të vërteta
    )
    on conflict (id) do update set aktive = true, demo = true, krijuar_me = now();
  end loop;

  -- Kompania 1 është partnere e qendrës; kompania 2 s'është ftuar (që ta provosh "Fto").
  insert into public.partneritetet (qendra_id, organizata_id, gjendja)
  values (v_qendra, v_kompani_org[1], 'pranuar')
  on conflict (qendra_id, organizata_id) do update set gjendja = 'pranuar', ndryshuar_me = now();

  -- ---------- 3 · 30 studentë demo ----------
  for v_i in 1 .. 30 loop
    v_email := format('demo-student-%s@karriera.test', lpad(v_i::text, 2, '0'));
    v_uid := md5('karriera-demo:' || v_email)::uuid;
    -- Fusha dhe viti: teknologji 1–15 (vitet 2/3/4), zyrë 16–20 (3), shitje 21–25 (4), marketing 26–30 (2).
    v_fusha := case when v_i <= 15 then 'teknologji' when v_i <= 20 then 'zyre' when v_i <= 25 then 'shitje' else 'marketing' end;
    v_viti := case when v_i <= 15 then 2 + ((v_i - 1) % 3) when v_i <= 20 then 3 when v_i <= 25 then 4 else 2 end;
    v_punet := case v_fusha
      when 'teknologji' then array[md5('karriera-demo:puna:p1')::uuid::text, md5('karriera-demo:puna:p2')::uuid::text,
                                   md5('karriera-demo:puna:p3')::uuid::text]
      when 'zyre' then array[md5('karriera-demo:puna:p4')::uuid::text]
      when 'shitje' then array[md5('karriera-demo:puna:p5')::uuid::text]
      else array[md5('karriera-demo:puna:p6')::uuid::text]
    end;
    v_pool := case v_fusha
      when 'teknologji' then array['Testimi', 'Docker', 'SQL', 'Git', 'TypeScript']
      when 'zyre' then array['Excel', 'Anglisht', 'Shkrimi zyrtar', 'Komunikim']
      when 'shitje' then array['CRM', 'Negocimi', 'Anglisht', 'Excel']
      else array['Canva', 'Analitika', 'Shkrim', 'Anglisht']
    end;
    v_roli := case v_fusha when 'teknologji' then 'SWE' when 'shitje' then 'Tjetër' else 'Asistent/PR' end;

    insert into auth.users (instance_id, id, aud, role, email, raw_app_meta_data, raw_user_meta_data,
                            confirmation_token, recovery_token, email_change_token_new, email_change, banned_until,
                            created_at, updated_at)
    values ('00000000-0000-0000-0000-000000000000', v_uid, 'authenticated', 'authenticated', v_email,
            '{"provider":"email","providers":["email"]}',
            jsonb_build_object('lloji', 'kerkues', 'emri', format('Student Demo %s', lpad(v_i::text, 2, '0'))),
            '', '', '', '', now() + interval '100 years', now(), now())
    on conflict (id) do update set banned_until = now() + interval '100 years';   -- trigger-i krijon profilin "kerkues"
    insert into public.llogarite_demo (user_id, burimi) values (v_uid, 'demo-qendra.sql') on conflict (user_id) do nothing;

    insert into public.qendra_anetaret (user_id, qendra_id, fusha, viti, ndare_me)
    values (v_uid, v_qendra, v_fusha, v_viti, now() - interval '60 days')
    on conflict (user_id) do update set qendra_id = excluded.qendra_id, fusha = excluded.fusha, viti = excluded.viti;

    -- Historiku rikrijohet në çdo ekzekutim (vetëm për studentët demo), me data të freskëta.
    delete from public.gatishmeria g where g.user_id = v_uid;
    delete from public.intervistat i where i.user_id = v_uid;

    -- Gatishmëria fillestare 30–55%, rritet ~4–6 pikë në javë; mungesat zvogëlohen (4 → 2) dhe mbivendosen mes studentëve.
    v_baza := 30 + (v_i * 7) % 26;
    foreach v_puna in array v_punet loop
      for v_j in 0 .. 7 loop
        v_perqindja := least(95, v_baza + v_j * (4 + v_i % 3) + (v_i + v_j) % 5 - (array_position(v_punet, v_puna) - 1) * 6);
        v_mungon := (
          -- Studentët tek/çift ndajnë të njëjtën aftësi të dytë: kështu "çka mungon më shpesh" ka grupe ≥ 5 edhe në fund.
          select coalesce(jsonb_agg(jsonb_build_object('aftesia', v_pool[1 + ((v_i % 2 + x) % array_length(v_pool, 1))],
                                                       'pse', 'Demo', 'si', 'Demo')), '[]'::jsonb)
          from generate_series(0, greatest(1, 3 - v_j / 2)) as x
        );
        v_ke := (
          select array_agg(a) from unnest(v_pool) a
          where a not in (select m ->> 'aftesia' from jsonb_array_elements(v_mungon) m)
        );
        v_ke_json := (select coalesce(jsonb_agg(jsonb_build_object('aftesia', a, 'deshmia', 'Demo')), '[]'::jsonb) from unnest(v_ke) a);
        insert into public.gatishmeria (user_id, puna_id, burimi, perqindja, ke, mungon, hapat, arsyeja, modeli, krijuar_me)
        values (v_uid, v_puna, 'cv', v_perqindja, v_ke_json, v_mungon, '["Demo"]',
                'Të dhëna DEMO për provën e qendrës.', 'demo',
                now() - make_interval(days => (7 - v_j) * 7 + (v_i % 5)));
      end loop;
    end loop;

    -- 2–3 intervista praktike të përfunduara në 6 javët e fundit, me nota që rriten.
    for v_j in 1 .. 2 + (v_i % 2) loop
      insert into public.intervistat (user_id, puna_id, gjuha, roli, gjatesia, gjendja, nr_pyetjeve, konteksti, nota,
                                      raporti, krijuar_me, perfunduar_me)
      values (v_uid, v_punet[1], 'sq', v_roli, 'shkurter', 'perfunduar', 5, '{"demo":true}',
              least(95, 50 + v_j * 8 + (v_i * 3) % 20), '{"demo":true}',
              now() - make_interval(days => 42 - v_j * 13 - (v_i % 6)),
              now() - make_interval(days => 42 - v_j * 13 - (v_i % 6)) + interval '12 minutes');
    end loop;
  end loop;

  raise notice 'OK: qendra demo %, 30 studentë, 2 kompani, % pozita.', v_qendra, array_length(v_pozitat, 1);
end $$;
