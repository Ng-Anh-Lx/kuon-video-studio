-- Run once in Supabase Dashboard > SQL Editor after admin-features.sql.
-- Each signed-in account can make up to 20 AI requests per UTC day.

create table if not exists public.ai_usage_daily (
  user_id uuid not null references auth.users (id) on delete cascade,
  usage_date date not null,
  request_count integer not null default 0 check (request_count >= 0),
  primary key (user_id, usage_date)
);

alter table public.ai_usage_daily enable row level security;
revoke all on table public.ai_usage_daily from public, anon, authenticated;

create or replace function public.consume_ai_quota()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  used_count integer;
begin
  if (select auth.uid()) is null then
    raise exception 'Authentication required.' using errcode = '42501';
  end if;

  insert into public.ai_usage_daily (user_id, usage_date, request_count)
  values ((select auth.uid()), (now() at time zone 'utc')::date, 1)
  on conflict (user_id, usage_date)
  do update
    set request_count = public.ai_usage_daily.request_count + 1
    where public.ai_usage_daily.request_count < 20
  returning request_count into used_count;

  if used_count is null then
    raise exception 'Daily AI request limit reached.' using errcode = 'P0001';
  end if;

  return used_count;
end;
$$;

revoke all on function public.consume_ai_quota() from public, anon, authenticated;
grant execute on function public.consume_ai_quota() to authenticated;
