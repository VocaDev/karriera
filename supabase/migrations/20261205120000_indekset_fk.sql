-- QA 05.12: indekset për 20 çelësat e huaj pa indeks (Supabase advisor "unindexed_foreign_keys", INFO).
-- Pa to, çdo fshirje e një CV-je / interviste / pune dhe çdo politikë RLS me user_id kërkon tabelën e plotë.
-- Tabelat janë ende të vogla (me qindra rreshta): `if not exists` e bën të sigurt edhe nëse ekziston diku.
-- NUK është aplikuar te projekti live; e aplikon Genti (ose dhoma e migrimeve) kur t'i duket mirë.

create index if not exists bllokimet_punedhenesi_id_idx on public.bllokimet (punedhenesi_id);
create index if not exists cv_reviews_cv_id_user_id_idx on public.cv_reviews (cv_id, user_id);
create index if not exists cv_reviews_user_id_idx on public.cv_reviews (user_id);
create index if not exists cvs_user_id_idx on public.cvs (user_id);
create index if not exists ftesat_puna_id_idx on public.ftesat (puna_id);
create index if not exists gatishmeria_cv_id_idx on public.gatishmeria (cv_id);
create index if not exists gatishmeria_intervista_id_user_id_idx on public.gatishmeria (intervista_id, user_id);
create index if not exists gatishmeria_puna_id_idx on public.gatishmeria (puna_id);
create index if not exists intervista_kthesat_intervista_id_user_id_idx on public.intervista_kthesat (intervista_id, user_id);
create index if not exists intervista_kthesat_user_id_idx on public.intervista_kthesat (user_id);
create index if not exists intervista_zeri_intervista_id_user_id_idx on public.intervista_zeri (intervista_id, user_id);
create index if not exists intervistat_cv_id_idx on public.intervistat (cv_id);
create index if not exists intervistat_puna_id_idx on public.intervistat (puna_id);
create index if not exists njoftimet_ftesa_id_idx on public.njoftimet (ftesa_id);
create index if not exists njoftimet_puna_id_idx on public.njoftimet (puna_id);
create index if not exists njoftimet_e_derguara_ftesa_id_idx on public.njoftimet_e_derguara (ftesa_id);
create index if not exists partneritetet_organizata_id_idx on public.partneritetet (organizata_id);
create index if not exists punet_e_ruajtura_puna_id_idx on public.punet_e_ruajtura (puna_id);
create index if not exists raportimet_ftesa_id_idx on public.raportimet (ftesa_id);
create index if not exists raportimet_raportues_id_idx on public.raportimet (raportues_id);
