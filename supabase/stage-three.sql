-- Run after setup.sql, admin-features.sql, and projects.sql.
-- Adds persistence and owner-only publication for immediately public templates.

alter table public.projects
  add column if not exists subtitles jsonb not null default '[]'::jsonb;

alter table public.projects
  drop constraint if exists projects_subtitles_valid;
alter table public.projects
  add constraint projects_subtitles_valid
  check (jsonb_typeof(subtitles) = 'array' and jsonb_array_length(subtitles) <= 500);

alter table public.templates
  add column if not exists owner_id uuid references auth.users(id) on delete set null;
alter table public.templates
  add column if not exists author_name text not null default '';

drop policy if exists "Users can publish community templates" on public.templates;
create policy "Users can publish community templates"
  on public.templates
  for insert
  to authenticated
  with check (
    owner_id = (select auth.uid())
    and is_published
    and char_length(name) between 1 and 70
    and char_length(tag) <= 60
    and char_length(description) <= 240
    and jsonb_typeof(scenes) = 'array'
    and jsonb_array_length(scenes) between 1 and 12
    and pg_column_size(scenes) <= 32768
  );

drop policy if exists "Owners can update community templates" on public.templates;
create policy "Owners can update community templates"
  on public.templates
  for update
  to authenticated
  using (owner_id = (select auth.uid()))
  with check (
    owner_id = (select auth.uid())
    and is_published
    and char_length(name) between 1 and 70
    and char_length(tag) <= 60
    and char_length(description) <= 240
    and jsonb_typeof(scenes) = 'array'
    and jsonb_array_length(scenes) between 1 and 12
    and pg_column_size(scenes) <= 32768
  );

drop policy if exists "Owners can delete community templates" on public.templates;
create policy "Owners can delete community templates"
  on public.templates
  for delete
  to authenticated
  using (owner_id = (select auth.uid()));
