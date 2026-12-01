-- Run once in Supabase Dashboard > SQL Editor after admin-features.sql.
-- Each signed-in account can make up to 20 non-refunded AI requests per UTC day.

create table if not exists public.ai_usage_daily (
  user_id uuid not null references auth.users (id) on delete cascade,
  usage_date date not null,
  request_count integer not null default 0 check (request_count >= 0),
  primary key (user_id, usage_date)
);

create table if not exists public.ai_usage_reservations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  usage_date date not null,
  status text not null default 'reserved' check (status in ('reserved', 'succeeded', 'refunded')),
  created_at timestamptz not null default now(),
  settled_at timestamptz
);

alter table public.ai_usage_daily enable row level security;
revoke all on table public.ai_usage_daily from public, anon, authenticated;
alter table public.ai_usage_reservations enable row level security;
revoke all on table public.ai_usage_reservations from public, anon, authenticated;

drop function if exists public.consume_ai_quota();

create or replace function public.reserve_ai_quota()
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  used_count integer;
  reservation_id uuid;
  requesting_user uuid := (select auth.uid());
  request_date date := (now() at time zone 'utc')::date;
begin
  if requesting_user is null then
    raise exception 'Authentication required.' using errcode = '42501';
  end if;

  delete from public.ai_usage_reservations
  where usage_date < request_date - 30;
  delete from public.ai_usage_daily
  where usage_date < request_date - 30;

  insert into public.ai_usage_daily (user_id, usage_date, request_count)
  values (requesting_user, request_date, 1)
  on conflict (user_id, usage_date)
  do update
    set request_count = public.ai_usage_daily.request_count + 1
    where public.ai_usage_daily.request_count < 20
  returning request_count into used_count;

  if used_count is null then
    raise exception 'Daily AI request limit reached.' using errcode = 'P0001';
  end if;

  insert into public.ai_usage_reservations (user_id, usage_date)
  values (requesting_user, request_date)
  returning id into reservation_id;

  return reservation_id;
end;
$$;

create or replace function public.settle_ai_quota(p_reservation_id uuid, p_succeeded boolean)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  reservation public.ai_usage_reservations%rowtype;
  settled_status text := case when p_succeeded then 'succeeded' else 'refunded' end;
begin
  if coalesce((select auth.role()), '') <> 'service_role' then
    raise exception 'Service role required.' using errcode = '42501';
  end if;
  if p_reservation_id is null or p_succeeded is null then
    raise exception 'Reservation and outcome are required.' using errcode = '22023';
  end if;

  select * into reservation
  from public.ai_usage_reservations
  where id = p_reservation_id
  for update;

  if not found then
    return false;
  end if;
  if reservation.status = settled_status then
    return true;
  end if;
  if reservation.status <> 'reserved' then
    return false;
  end if;

  update public.ai_usage_reservations
  set status = settled_status, settled_at = now()
  where id = p_reservation_id;

  if not p_succeeded then
    update public.ai_usage_daily
    set request_count = request_count - 1
    where user_id = reservation.user_id
      and usage_date = reservation.usage_date
      and request_count > 0;
  end if;

  return true;
end;
$$;

revoke all on function public.reserve_ai_quota() from public, anon, authenticated;
grant execute on function public.reserve_ai_quota() to authenticated;
revoke all on function public.settle_ai_quota(uuid, boolean) from public, anon, authenticated;
grant execute on function public.settle_ai_quota(uuid, boolean) to service_role;
