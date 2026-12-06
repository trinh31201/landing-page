-- Photos and files people send Ora from the app. Run once in the Supabase SQL editor (safe to re-run).

-- A message can carry one attachment: {"path", "name", "type", "size"}. Its text may then be empty.
alter table public.ora_messages add column if not exists attachment jsonb;

alter table public.ora_messages drop constraint if exists ora_messages_text_check;
alter table public.ora_messages add constraint ora_messages_text_check
  check (length(text) <= 20000 and (length(text) >= 1 or attachment is not null));

-- Private storage: each person's files live under a folder named with their user id.
insert into storage.buckets (id, name, public, file_size_limit)
values ('ora-files', 'ora-files', false, 20971520)
on conflict (id) do nothing;

drop policy if exists "Users read their own Ora files" on storage.objects;
create policy "Users read their own Ora files"
  on storage.objects for select to authenticated
  using (bucket_id = 'ora-files' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "Users upload their own Ora files" on storage.objects;
create policy "Users upload their own Ora files"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'ora-files' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "Users delete their own Ora files" on storage.objects;
create policy "Users delete their own Ora files"
  on storage.objects for delete to authenticated
  using (bucket_id = 'ora-files' and (storage.foldername(name))[1] = auth.uid()::text);
