-- Gartenhelfer: Update 3 (Fotos in der Cloud)
-- In Supabase: SQL Editor -> New query -> alles einfügen -> Run. Einmal ausführen reicht.

-- Privater Speicher "fotos": nur das eigene Konto kann seine Fotos sehen, hochladen und löschen.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fotos', 'fotos', false, 3145728, array['image/jpeg', 'image/png', 'image/webp', 'image/gif'])
on conflict (id) do nothing;

-- Jede Person darf nur im Ordner mit ihrer eigenen Nutzer-ID arbeiten (fotos/<Nutzer-ID>/...)
drop policy if exists "fotos lesen" on storage.objects;
drop policy if exists "fotos hochladen" on storage.objects;
drop policy if exists "fotos ersetzen" on storage.objects;
drop policy if exists "fotos löschen" on storage.objects;

create policy "fotos lesen" on storage.objects for select to authenticated
  using (bucket_id = 'fotos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "fotos hochladen" on storage.objects for insert to authenticated
  with check (bucket_id = 'fotos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "fotos ersetzen" on storage.objects for update to authenticated
  using (bucket_id = 'fotos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "fotos löschen" on storage.objects for delete to authenticated
  using (bucket_id = 'fotos' and (storage.foldername(name))[1] = auth.uid()::text);
