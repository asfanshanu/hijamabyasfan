-- Public bucket for site images (certificate). Anyone can view; only admins can upload or change.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('site-media', 'site-media', true, 5242880, array['image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do update set public = true, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Admins upload site media" on storage.objects;
drop policy if exists "Admins update site media" on storage.objects;
drop policy if exists "Admins delete site media" on storage.objects;

create policy "Admins upload site media" on storage.objects
  for insert to authenticated with check (bucket_id = 'site-media' and (select public.is_admin()));
create policy "Admins update site media" on storage.objects
  for update to authenticated using (bucket_id = 'site-media' and (select public.is_admin()));
create policy "Admins delete site media" on storage.objects
  for delete to authenticated using (bucket_id = 'site-media' and (select public.is_admin()));
