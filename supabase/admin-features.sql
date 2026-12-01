-- Run once in Supabase Dashboard > SQL Editor after setup.sql.
-- Safe to re-run: policies/functions are replaced and seed rows are only added
-- when their IDs do not already exist.

-- Keep profile roles within the two supported values.
alter table public.profiles drop constraint if exists profiles_role_valid;
alter table public.profiles
  add constraint profiles_role_valid check (role in ('user', 'admin'));

-- Admin access requires both an AAL2 session and a verified TOTP factor.
create or replace function public.is_current_user_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where id = (select auth.uid())
      and role = 'admin'
  )
  and (select auth.jwt() ->> 'aal') = 'aal2'
  and (select auth.jwt() -> 'amr' -> 0 ->> 'method') = 'totp'
  and exists (
    select 1
    from auth.mfa_factors
    where user_id = (select auth.uid())
      and factor_type = 'totp'
      and status = 'verified'
  );
$$;

revoke all on function public.is_current_user_admin() from public, anon, authenticated;
grant execute on function public.is_current_user_admin() to authenticated;

-- Video template metadata and editable scene copy.
create table if not exists public.templates (
  id text primary key,
  name text not null,
  tag text not null,
  description text not null default '',
  category text not null default 'studio' check (category in ('studio', 'game')),
  visual text not null check (visual in ('visual-birthday', 'visual-travel', 'visual-memory', 'visual-lienquan')),
  art text not null check (art in ('art-1', 'art-2', 'art-3', 'art-game')),
  scenes jsonb not null check (jsonb_typeof(scenes) = 'array'),
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.templates enable row level security;
revoke all on table public.templates from anon, authenticated;
grant select on table public.templates to anon, authenticated;
grant insert, update, delete on table public.templates to authenticated;

drop policy if exists "Anyone can read published templates" on public.templates;
create policy "Anyone can read published templates"
  on public.templates
  for select
  to anon, authenticated
  using (is_published);

drop policy if exists "Admins can read every template" on public.templates;
create policy "Admins can read every template"
  on public.templates
  for select
  to authenticated
  using ((select public.is_current_user_admin()));

drop policy if exists "Admins can create templates" on public.templates;
create policy "Admins can create templates"
  on public.templates
  for insert
  to authenticated
  with check ((select public.is_current_user_admin()));

drop policy if exists "Admins can update templates" on public.templates;
create policy "Admins can update templates"
  on public.templates
  for update
  to authenticated
  using ((select public.is_current_user_admin()))
  with check ((select public.is_current_user_admin()));

drop policy if exists "Admins can delete templates" on public.templates;
create policy "Admins can delete templates"
  on public.templates
  for delete
  to authenticated
  using ((select public.is_current_user_admin()));

-- Initial templates match the versions previously hard-coded in app.js.
insert into public.templates (id, name, tag, description, category, visual, art, scenes, is_published)
values
  (
    'birthday', 'Birthday Edit', 'MẪU 01 · 9:16', 'Một lời chúc, vài khoảnh khắc đáng nhớ.',
    'studio', 'visual-birthday', 'art-1',
    jsonb_build_array(
      jsonb_build_object('kicker', 'A LITTLE CELEBRATION', 'title', E'Ngày đặc biệt\ncủa bạn', 'caption', 'Bắt đầu bằng một khoảnh khắc thật đẹp.', 'duration', 3),
      jsonb_build_object('kicker', 'MAKE A WISH', 'title', E'Ước điều\nbạn muốn', 'caption', 'Điều tuyệt vời đang ở phía trước.', 'duration', 3),
      jsonb_build_object('kicker', 'HERE’S TO YOU', 'title', 'Happy Birthday', 'caption', 'Chúc bạn một tuổi mới thật rực rỡ.', 'duration', 4)
    ), true
  ),
  (
    'travel', 'Travel Diary', 'MẪU 02 · 9:16', 'Gom chuyến đi thành một đoạn phim.',
    'studio', 'visual-travel', 'art-2',
    jsonb_build_array(
      jsonb_build_object('kicker', 'POSTCARD FROM', 'title', E'Một nơi\nđể nhớ', 'caption', 'Chuyến đi bắt đầu từ đây.', 'duration', 3),
      jsonb_build_object('kicker', 'SLOW MOMENTS', 'title', 'Đi thật xa', 'caption', 'Và giữ lại những điều nhỏ bé.', 'duration', 4),
      jsonb_build_object('kicker', 'UNTIL NEXT TIME', 'title', 'Hẹn gặp lại', 'caption', 'Một hành trình, thật nhiều kỷ niệm.', 'duration', 3)
    ), true
  ),
  (
    'memory', 'Memory Recap', 'MẪU 03 · 1:1', 'Những tấm hình thành một câu chuyện.',
    'studio', 'visual-memory', 'art-3',
    jsonb_build_array(
      jsonb_build_object('kicker', 'LITTLE MOMENTS', 'title', E'Có những ngày\nmuốn nhớ mãi', 'caption', 'Một nụ cười cũng đủ làm nên kỷ niệm.', 'duration', 3),
      jsonb_build_object('kicker', 'TOGETHER', 'title', 'Ở bên nhau', 'caption', 'Thời gian trôi, khoảnh khắc còn lại.', 'duration', 4),
      jsonb_build_object('kicker', 'THE GOOD TIMES', 'title', E'Điều đẹp đẽ\nluôn ở đây', 'caption', 'Lưu lại để một ngày cùng xem.', 'duration', 3)
    ), true
  ),
  (
    'lien-quan', 'Liên Quân Highlight', 'LIÊN QUÂN · 9:16', 'Intro neon, khoe tướng và highlight combat.',
    'game', 'visual-lienquan', 'art-game',
    jsonb_build_array(
      jsonb_build_object('kicker', 'NEON ARENA · INTRO', 'title', E'TÊN / TAG\nCỦA BẠN', 'caption', 'Thay bằng tên game hoặc câu intro ngắn.', 'duration', 3),
      jsonb_build_object('kicker', 'HERO SHOWCASE', 'title', E'CHỌN TƯỚNG\nYÊU THÍCH', 'caption', 'Thay cảnh này bằng video giới thiệu tướng.', 'duration', 4),
      jsonb_build_object('kicker', 'COMBAT HIGHLIGHT', 'title', E'PENTA KILL?\nĐẾN LƯỢT BẠN', 'caption', 'Thay bằng video combat hoặc pha xử lý.', 'duration', 4),
      jsonb_build_object('kicker', 'END CARD · GG', 'title', 'GG WP', 'caption', 'Tên người chơi · Tướng yêu thích · Mùa giải', 'duration', 3)
    ), true
  )
on conflict (id) do nothing;

create or replace function public.set_template_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

revoke all on function public.set_template_updated_at() from public, anon, authenticated;

drop trigger if exists set_template_updated_at on public.templates;
create trigger set_template_updated_at
  before update on public.templates
  for each row execute function public.set_template_updated_at();

-- Admin-only list of Auth users. Emails never become public table data.
create or replace function public.admin_list_users()
returns table (user_id uuid, email text, role text, created_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select users.id, coalesce(users.email, ''), profiles.role, users.created_at
  from auth.users as users
  join public.profiles as profiles on profiles.id = users.id
  where public.is_current_user_admin()
  order by users.created_at desc;
$$;

revoke all on function public.admin_list_users() from public, anon, authenticated;
grant execute on function public.admin_list_users() to authenticated;

-- Admins can change other users' roles. They cannot demote themselves or the
-- last remaining administrator.
create or replace function public.admin_set_user_role(target_user_id uuid, target_role text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  existing_role text;
  admin_count bigint;
begin
  if (select auth.uid()) is null or not public.is_current_user_admin() then
    raise exception 'Administrator access required.' using errcode = '42501';
  end if;

  perform pg_catalog.pg_advisory_xact_lock(741852963, 1);
  if not public.is_current_user_admin() then
    raise exception 'Administrator access required.' using errcode = '42501';
  end if;

  if target_role is null or target_role not in ('user', 'admin') then
    raise exception 'Role must be user or admin.' using errcode = '22023';
  end if;

  if target_user_id = (select auth.uid()) then
    raise exception 'You cannot change your own role.' using errcode = '42501';
  end if;

  select profiles.role into existing_role
  from public.profiles as profiles
  where profiles.id = target_user_id;

  if existing_role is null then
    raise exception 'Account not found.' using errcode = 'P0002';
  end if;

  if existing_role = 'admin' and target_role = 'user' then
    select count(*) into admin_count
    from public.profiles as profiles
    where profiles.role = 'admin';

    if admin_count <= 1 then
      raise exception 'The last administrator cannot be demoted.' using errcode = '42501';
    end if;
  end if;

  update public.profiles as profiles
  set role = target_role
  where profiles.id = target_user_id;
end;
$$;

revoke all on function public.admin_set_user_role(uuid, text) from public, anon, authenticated;
grant execute on function public.admin_set_user_role(uuid, text) to authenticated;
