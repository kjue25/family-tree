-- PHASE 4: media storage. Run once in Dashboard -> SQL Editor.
--
-- Two pieces:
--   1. a `media` TABLE — the catalog: which file belongs to which person,
--      what kind it is, what it's called. Same RLS as everything else.
--   2. a private storage BUCKET — the files themselves. Storage has its own
--      policy system (policies on storage.objects), locked the same way:
--      authenticated only. Files in a private bucket are unreachable by
--      URL alone; the app requests short-lived signed URLs to display them.

create table media (
  id bigint generated always as identity primary key,
  person_id text not null references people (id) on delete cascade,
  kind text not null check (kind in ('photo', 'audio')),
  storage_path text not null unique,
  title text,
  created_at timestamptz not null default now()
);

alter table media enable row level security;

create policy "family_only_media" on media
  for all to authenticated using (true) with check (true);

-- The bucket. If this insert errors in your project, create it in the
-- dashboard instead: Storage -> New bucket -> name "media", Private.
insert into storage.buckets (id, name, public)
values ('media', 'media', false);

-- Storage policies: the family can view, upload, and delete in this bucket.
create policy "family_read_media_files" on storage.objects
  for select to authenticated using (bucket_id = 'media');

create policy "family_upload_media_files" on storage.objects
  for insert to authenticated with check (bucket_id = 'media');

create policy "family_delete_media_files" on storage.objects
  for delete to authenticated using (bucket_id = 'media');
