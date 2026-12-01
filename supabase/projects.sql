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
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Safe to rerun on projects tables created before template snapshots were added.
alter table public.projects add column if not exists template_snapshot jsonb;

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

insert into storage.buckets (id, name, public)
values ('project-media', 'project-media', false)
on conflict (id) do update set public = false;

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
