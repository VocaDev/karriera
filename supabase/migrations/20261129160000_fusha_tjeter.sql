-- "Tjetër: shkruaje vetë" te fushat (Genti, 29.11). Kontrolli profili_detajet_fushat_check mbetet si është (vetëm
-- kodet e njohura te `fushat`); teksti i lirë ruhet në një kolonë të veçantë, deri në 60 shenja.
-- Pronësia: të drejtat dhe policy-t e tabelës (vetëm rreshti im, 20261128235000) vlejnë edhe për këtë kolonë.
-- MOS E APLIKO pa Gentin: app-i punon edhe pa të (lexon pa kolonën dhe e mban tekstin në telefon).

alter table public.profili_detajet
  add column if not exists fusha_tjeter text;

alter table public.profili_detajet
  drop constraint if exists profili_detajet_fusha_tjeter_check;
alter table public.profili_detajet
  add constraint profili_detajet_fusha_tjeter_check
  check (fusha_tjeter is null or (char_length(btrim(fusha_tjeter)) between 1 and 60));

comment on column public.profili_detajet.fusha_tjeter is
  'Fusha e shkruar nga vetë kërkuesi kur zgjedh "Tjetër" (p.sh. "Fotografi"). Private: vetëm pronari e lexon.';

-- Prova pas aplikimit (si përdorues i kyçur):
--   1. update profili_detajet set fusha_tjeter = 'Fotografi' where user_id = auth.uid();   → ok
--   2. update ... set fusha_tjeter = repeat('a', 61)                                          → refuzohet
--   3. update ... set fusha_tjeter = '   '                                                    → refuzohet
--   4. një përdorues tjetër s'e sheh rreshtin (RLS si më parë).
