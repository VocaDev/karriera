-- Bucket publik për imazhet e email-eve të Supabase Auth (p.sh. logoja Unaza te email-i i rivendosjes).
-- Publik = lexohet me URL pa leje (email-i s'ka sesion). Asnjë policy për shkrim: ngarkohet vetëm me service role (CLI).
-- Vetëm PNG, deri 100 KB: s'bëhet vend për skedarë të tjerë.
-- Ngarkimi (Genti, me konfirmim): npx supabase --experimental storage cp supabase/templates/unaza-96.png ss:///email/unaza-96.png --remote=<ref> --content-type image/png
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('email', 'email', true, 102400, array['image/png'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;
