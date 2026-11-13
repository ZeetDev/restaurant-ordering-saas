-- Durable first-use workspaces. This migration does not enable restaurant service.
-- Apply to a staging Supabase project and run supabase/tests/workspace-rls.sql
-- before production. No preview records, orders, receipts or payment outcomes are seeded.
begin;

create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

create table public.restaurants (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid not null unique references auth.users(id) on delete restrict,
  name text not null default '' check (length(name) <= 80),
  outlet text not null default 'Main Outlet' check (length(outlet) between 1 and 80),
  phone text not null default '' check (length(phone) <= 40),
  address text not null default '' check (length(address) <= 240),
  version integer not null default 0 check (version >= 0),
  setup_completed_at timestamptz,
  -- Intentionally cannot be enabled by any workspace RPC or direct client write.
  ordering_enabled boolean not null default false check (ordering_enabled = false),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.restaurant_members (
  restaurant_id uuid not null references public.restaurants(id) on delete cascade,
  user_id uuid not null unique references auth.users(id) on delete cascade,
  name text not null check (length(name) between 1 and 80),
  email text not null check (length(email) between 3 and 320),
  role text not null check (role in ('owner', 'manager', 'floor', 'kitchen', 'cashier')),
  responsibilities text[] not null default '{}' check (responsibilities <@ array['kitchen', 'floor', 'cashier']::text[]),
  active boolean not null default true,
  workspace_view text not null default 'combined' check (workspace_view in ('combined', 'dedicated')),
  created_at timestamptz not null default now(),
  primary key (restaurant_id, user_id)
);
create unique index restaurant_one_owner on public.restaurant_members(restaurant_id) where role = 'owner';

create table public.restaurant_menu_items (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants(id) on delete cascade,
  name text not null check (length(btrim(name)) between 1 and 80),
  category text not null check (length(btrim(category)) between 1 and 60),
  price_minor integer not null check (price_minor between 1 and 10000000),
  created_at timestamptz not null default now()
);
create unique index restaurant_menu_item_name on public.restaurant_menu_items(restaurant_id, lower(btrim(name)));

create table public.restaurant_tables (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants(id) on delete cascade,
  number integer not null check (number between 1 and 100),
  seats integer not null check (seats between 1 and 30),
  created_at timestamptz not null default now(),
  unique (restaurant_id, number)
);

alter table public.restaurants enable row level security;
alter table public.restaurant_members enable row level security;
alter table public.restaurant_menu_items enable row level security;
alter table public.restaurant_tables enable row level security;

-- This narrowly scoped helper avoids recursive membership RLS. It answers only
-- the calling user's current role; callers cannot supply a different user ID.
create function private.restaurant_role(p_restaurant_id uuid)
returns text language sql stable security definer set search_path = '' as $$
  select m.role from public.restaurant_members m
  join auth.users u on u.id = m.user_id
  where m.restaurant_id = p_restaurant_id and m.user_id = (select auth.uid())
    and m.active and u.email_confirmed_at is not null;
$$;
revoke all on function private.restaurant_role(uuid) from public, anon, authenticated;
grant execute on function private.restaurant_role(uuid) to authenticated;

create policy restaurant_members_read on public.restaurants for select to authenticated
  using (private.restaurant_role(id) is not null);
create policy membership_read on public.restaurant_members for select to authenticated
  using (user_id = (select auth.uid()) or private.restaurant_role(restaurant_id) = 'owner');
create policy menu_members_read on public.restaurant_menu_items for select to authenticated
  using (private.restaurant_role(restaurant_id) is not null);
create policy tables_members_read on public.restaurant_tables for select to authenticated
  using (private.restaurant_role(restaurant_id) is not null);

-- Authenticated clients may read through RLS. All writes go through the exact
-- commands below; clients cannot set owner IDs, roles or ordering_enabled.
revoke all on public.restaurants, public.restaurant_members, public.restaurant_menu_items, public.restaurant_tables from public, anon, authenticated;
grant select on public.restaurants, public.restaurant_members, public.restaurant_menu_items, public.restaurant_tables to authenticated;

create function private.lock_owned_workspace(p_restaurant_id uuid, p_expected_version integer)
returns public.restaurants language plpgsql security definer set search_path = '' as $$
declare v_workspace public.restaurants;
begin
  if auth.uid() is null or not exists (
    select 1 from auth.users u where u.id = auth.uid() and u.email_confirmed_at is not null
  ) then raise exception 'Sign in with a verified email before changing a workspace.' using errcode = '42501'; end if;
  select r.* into v_workspace from public.restaurants r
  where r.id = p_restaurant_id and r.owner_user_id = auth.uid()
    and private.restaurant_role(r.id) = 'owner' for update;
  if not found then raise exception 'Owner access is required for this restaurant.' using errcode = '42501'; end if;
  if p_expected_version is null or v_workspace.version <> p_expected_version then
    raise exception 'This workspace changed. Refresh and review the latest saved details.' using errcode = '40001';
  end if;
  return v_workspace;
end;
$$;
revoke all on function private.lock_owned_workspace(uuid, integer) from public, anon, authenticated;

-- Idempotent even under simultaneous OAuth callbacks or repeated browser tabs.
create function public.bootstrap_restaurant_workspace()
returns uuid language plpgsql security definer set search_path = '' as $$
declare v_user auth.users; v_restaurant_id uuid; v_name text;
begin
  if auth.uid() is null then raise exception 'Sign in before creating a workspace.' using errcode = '42501'; end if;
  select u.* into v_user from auth.users u where u.id = auth.uid();
  if not found or v_user.email is null or v_user.email_confirmed_at is null then
    raise exception 'Verify your email before creating a workspace.' using errcode = '42501';
  end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(auth.uid()::text, 0));
  select m.restaurant_id into v_restaurant_id from public.restaurant_members m where m.user_id = auth.uid();
  if found then
    if private.restaurant_role(v_restaurant_id) is null then raise exception 'This account is inactive. Contact the restaurant owner.' using errcode = '42501'; end if;
    return v_restaurant_id;
  end if;
  v_name := left(btrim(coalesce(nullif(v_user.raw_user_meta_data ->> 'full_name', ''), nullif(v_user.raw_user_meta_data ->> 'name', ''), split_part(v_user.email, '@', 1))), 80);
  if v_name = '' then v_name := 'Restaurant owner'; end if;
  insert into public.restaurants(owner_user_id) values (auth.uid()) returning id into v_restaurant_id;
  insert into public.restaurant_members(restaurant_id, user_id, name, email, role, responsibilities)
    values (v_restaurant_id, auth.uid(), v_name, v_user.email, 'owner', array['kitchen', 'floor', 'cashier']);
  return v_restaurant_id;
end;
$$;

create function public.save_restaurant_profile(p_restaurant_id uuid, p_expected_version integer, p_name text, p_outlet text, p_phone text, p_address text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform private.lock_owned_workspace(p_restaurant_id, p_expected_version);
  if p_name is null or length(btrim(p_name)) not between 1 and 80
    or p_outlet is null or length(btrim(p_outlet)) not between 1 and 80
    or p_phone is null or length(p_phone) > 40 or btrim(p_phone) !~ '^\+?[0-9[:space:]().-]+$'
    or length(regexp_replace(p_phone, '[^0-9]', '', 'g')) not between 8 and 15
    or p_address is null or length(btrim(p_address)) not between 1 and 240 then
    raise exception 'Enter valid restaurant details.' using errcode = '22023';
  end if;
  update public.restaurants set name = btrim(p_name), outlet = btrim(p_outlet), phone = btrim(p_phone), address = btrim(p_address), version = version + 1, updated_at = now() where id = p_restaurant_id;
end;
$$;

create function public.add_restaurant_menu_item(p_restaurant_id uuid, p_expected_version integer, p_item_id uuid, p_name text, p_category text, p_price_minor integer)
returns void language plpgsql security definer set search_path = '' as $$
declare v_existing public.restaurant_menu_items;
begin
  perform private.lock_owned_workspace(p_restaurant_id, p_expected_version);
  if p_item_id is null or p_name is null or length(btrim(p_name)) not between 1 and 80
    or p_category is null or length(btrim(p_category)) not between 1 and 60
    or p_price_minor is null or p_price_minor not between 1 and 10000000 then
    raise exception 'Enter a valid menu item and price.' using errcode = '22023';
  end if;
  select * into v_existing from public.restaurant_menu_items where id = p_item_id;
  if found then
    if v_existing.restaurant_id = p_restaurant_id and v_existing.name = btrim(p_name) and v_existing.category = btrim(p_category) and v_existing.price_minor = p_price_minor then return; end if;
    raise exception 'This item request already has different saved details.' using errcode = '22023';
  end if;
  if (select count(*) from public.restaurant_menu_items where restaurant_id = p_restaurant_id) >= 100 then
    raise exception 'This workspace supports up to 100 menu items.' using errcode = '22023';
  end if;
  insert into public.restaurant_menu_items(id, restaurant_id, name, category, price_minor) values (p_item_id, p_restaurant_id, btrim(p_name), btrim(p_category), p_price_minor);
  update public.restaurants set version = version + 1, updated_at = now() where id = p_restaurant_id;
end;
$$;

create function public.remove_restaurant_menu_item(p_restaurant_id uuid, p_expected_version integer, p_item_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform private.lock_owned_workspace(p_restaurant_id, p_expected_version);
  delete from public.restaurant_menu_items where restaurant_id = p_restaurant_id and id = p_item_id;
  if found then update public.restaurants set version = version + 1, updated_at = now() where id = p_restaurant_id; end if;
end;
$$;

create function public.save_restaurant_tables(p_restaurant_id uuid, p_expected_version integer, p_count integer, p_seats integer)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform private.lock_owned_workspace(p_restaurant_id, p_expected_version);
  if p_count is null or p_count not between 1 and 100 or p_seats is null or p_seats not between 1 and 30 then
    raise exception 'Choose 1-100 tables and 1-30 seats per table.' using errcode = '22023';
  end if;
  -- No live visits exist in this setup-only schema; table identity is retained
  -- for unchanged numbers. Operational visit FKs must restrict deletion later.
  delete from public.restaurant_tables where restaurant_id = p_restaurant_id and number > p_count;
  insert into public.restaurant_tables(restaurant_id, number, seats)
    select p_restaurant_id, number, p_seats from generate_series(1, p_count) as number
    on conflict (restaurant_id, number) do update set seats = excluded.seats;
  update public.restaurants set version = version + 1, updated_at = now() where id = p_restaurant_id;
end;
$$;

create function public.complete_restaurant_setup(p_restaurant_id uuid, p_expected_version integer)
returns void language plpgsql security definer set search_path = '' as $$
declare v_workspace public.restaurants;
begin
  v_workspace := private.lock_owned_workspace(p_restaurant_id, p_expected_version);
  if length(btrim(v_workspace.name)) = 0 or length(btrim(v_workspace.address)) = 0 or length(btrim(v_workspace.phone)) = 0 then
    raise exception 'Save the required restaurant details first.' using errcode = '22023';
  end if;
  update public.restaurants set setup_completed_at = coalesce(setup_completed_at, now()), version = version + 1, updated_at = now() where id = p_restaurant_id;
end;
$$;

create function public.save_restaurant_workspace_view(p_restaurant_id uuid, p_view text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or private.restaurant_role(p_restaurant_id) is null then raise exception 'Restaurant access is required.' using errcode = '42501'; end if;
  if p_view is null or p_view not in ('combined', 'dedicated') then raise exception 'Choose a valid workspace view.' using errcode = '22023'; end if;
  update public.restaurant_members set workspace_view = p_view where restaurant_id = p_restaurant_id and user_id = auth.uid() and active;
end;
$$;

revoke all on function public.bootstrap_restaurant_workspace() from public, anon, authenticated;
revoke all on function public.save_restaurant_profile(uuid, integer, text, text, text, text) from public, anon, authenticated;
revoke all on function public.add_restaurant_menu_item(uuid, integer, uuid, text, text, integer) from public, anon, authenticated;
revoke all on function public.remove_restaurant_menu_item(uuid, integer, uuid) from public, anon, authenticated;
revoke all on function public.save_restaurant_tables(uuid, integer, integer, integer) from public, anon, authenticated;
revoke all on function public.complete_restaurant_setup(uuid, integer) from public, anon, authenticated;
revoke all on function public.save_restaurant_workspace_view(uuid, text) from public, anon, authenticated;
grant execute on function public.bootstrap_restaurant_workspace() to authenticated;
grant execute on function public.save_restaurant_profile(uuid, integer, text, text, text, text) to authenticated;
grant execute on function public.add_restaurant_menu_item(uuid, integer, uuid, text, text, integer) to authenticated;
grant execute on function public.remove_restaurant_menu_item(uuid, integer, uuid) to authenticated;
grant execute on function public.save_restaurant_tables(uuid, integer, integer, integer) to authenticated;
grant execute on function public.complete_restaurant_setup(uuid, integer) to authenticated;
grant execute on function public.save_restaurant_workspace_view(uuid, text) to authenticated;

commit;
