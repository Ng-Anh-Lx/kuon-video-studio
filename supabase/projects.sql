-- Run once after setup.sql and admin-features.sql.

create table if not exists public.projects (
  id uuid primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  template_id text not null,
  template_snapshot jsonb,
  format text not null default 'portrait',
  scenes jsonb not null default '[]'::jsonb,
  audio_path text,
  audio_size_bytes integer not null default 0,
  audio_settings jsonb not null default '{}'::jsonb,
  music_volume real not null default 1,
  video_volume real not null default 0.8,
  beat_markers jsonb not null default '[]'::jsonb,
  timeline_tracks jsonb not null default '[]'::jsonb,
  timeline_clips jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Safe to rerun on projects tables created before template snapshots were added.
alter table public.projects add column if not exists template_snapshot jsonb;
alter table public.projects add column if not exists audio_size_bytes integer not null default 0;
alter table public.projects add column if not exists audio_settings jsonb not null default '{}'::jsonb;
alter table public.projects add column if not exists music_volume real not null default 1;
alter table public.projects add column if not exists video_volume real not null default 0.8;
alter table public.projects add column if not exists beat_markers jsonb not null default '[]'::jsonb;
alter table public.projects add column if not exists timeline_tracks jsonb not null default '[]'::jsonb;
alter table public.projects add column if not exists timeline_clips jsonb not null default '[]'::jsonb;

alter table public.projects drop constraint if exists projects_beat_markers_valid;
alter table public.projects
  add constraint projects_beat_markers_valid
  check (jsonb_typeof(beat_markers) = 'array' and jsonb_array_length(beat_markers) <= 1000);

alter table public.projects drop constraint if exists projects_timeline_clips_valid;
alter table public.projects
  add constraint projects_timeline_clips_valid
  check (jsonb_typeof(timeline_clips) = 'array' and jsonb_array_length(timeline_clips) <= 64);

alter table public.projects drop constraint if exists projects_timeline_tracks_valid;
alter table public.projects
  add constraint projects_timeline_tracks_valid
  check (jsonb_typeof(timeline_tracks) = 'array' and jsonb_array_length(timeline_tracks) <= 16);

create table if not exists public.project_revisions (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  snapshot jsonb not null,
  created_at timestamptz not null default now()
);

create index if not exists project_revisions_project_created_idx
  on public.project_revisions(project_id, created_at desc);

alter table public.project_revisions enable row level security;
revoke all on table public.project_revisions from anon, authenticated;
grant select, insert, delete on table public.project_revisions to authenticated;

drop policy if exists "Users manage their own project revisions" on public.project_revisions;
create policy "Users manage their own project revisions"
  on public.project_revisions
  for all
  to authenticated
  using (auth.uid() = project_revisions.user_id)
  with check (
    auth.uid() = project_revisions.user_id
    and exists (
      select 1 from public.projects as project
      where project.id = project_revisions.project_id
        and project.user_id = auth.uid()
    )
  );

-- Preserve the current template definition for existing projects when it is still available.
update public.projects as project
set template_snapshot = jsonb_build_object(
  'id', template.id,
  'name', template.name,
  'tag', template.tag,
  'description', template.description,
  'category', template.category,
  'visual', template.visual,
  'art', template.art,
  'scenes', template.scenes
)
from public.templates as template
where project.template_snapshot is null
  and project.template_id = template.id;

alter table public.projects enable row level security;
revoke all on table public.projects from anon, authenticated;
grant select, insert, update, delete on table public.projects to authenticated;

drop policy if exists "Users manage their own projects" on public.projects;
create policy "Users manage their own projects"
  on public.projects
  for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

insert into storage.buckets (id, name, public, file_size_limit)
values ('project-media', 'project-media', false, 104857600)
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit;

drop policy if exists "Users upload project media" on storage.objects;
create policy "Users upload project media"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'project-media'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users read project media" on storage.objects;
create policy "Users read project media"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'project-media'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users update project media" on storage.objects;
create policy "Users update project media"
  on storage.objects for update to authenticated
  using (
    bucket_id = 'project-media'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'project-media'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users delete project media" on storage.objects;
create policy "Users delete project media"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'project-media'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
