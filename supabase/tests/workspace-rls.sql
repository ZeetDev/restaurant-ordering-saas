-- Run ONLY against a disposable staging/local Supabase database after migrations.
-- All fixture users and workspaces are rolled back. This is executable SQL, not
-- proof that the target deployment has been verified until it has actually run.
begin;

insert into auth.users(id, email, email_confirmed_at, raw_user_meta_data)
values
  ('a0000000-0000-4000-8000-000000000001', 'owner-a@example.test', now(), '{"name":"Owner A","role":"owner"}'),
  ('b0000000-0000-4000-8000-000000000002', 'owner-b@example.test', now(), '{"name":"Owner B"}'),
  ('c0000000-0000-4000-8000-000000000003', 'unverified@example.test', null, '{}');

set local role authenticated;
select set_config('request.jwt.claim.sub', 'a0000000-0000-4000-8000-000000000001', true);
select set_config('test.restaurant_a', public.bootstrap_restaurant_workspace()::text, true);
do $$ begin
  if public.bootstrap_restaurant_workspace()::text <> current_setting('test.restaurant_a') then raise exception 'Bootstrap created a duplicate workspace'; end if;
  if (select count(*) from public.restaurants) <> 1 then raise exception 'Owner A cannot read exactly their workspace'; end if;
  if (select count(*) from public.restaurant_members) <> 1 then raise exception 'Owner membership missing'; end if;
  if (select count(*) from public.restaurant_menu_items) <> 0 then raise exception 'Sample menu seeded into live workspace'; end if;
  if (select count(*) from public.restaurant_tables) <> 0 then raise exception 'Sample tables seeded into live workspace'; end if;
end $$;
select public.save_business_profile(current_setting('test.restaurant_a')::uuid, 0, 'IN', 'INR', 'cafe', 'Café A', 'Main', 'Owner A', 'owner-a@example.test', '+91 9876543210', '12 Main Street');
select public.add_restaurant_menu_item(current_setting('test.restaurant_a')::uuid, 1, 'd0000000-0000-4000-8000-000000000004', 'Coffee', 'Drinks', 1999);
select public.save_restaurant_tables(current_setting('test.restaurant_a')::uuid, 2, 3, 4);
select public.complete_restaurant_setup(current_setting('test.restaurant_a')::uuid, 3);
do $$ begin
  if (select ordering_enabled from public.restaurants) then raise exception 'Completing setup enabled live ordering'; end if;
  if (select count(*) from public.restaurant_tables) <> 3 then raise exception 'Table save was not atomic'; end if;
  if (select price_minor from public.restaurant_menu_items limit 1) <> 1999 then raise exception 'Menu price lost paise'; end if;
  begin
    perform public.save_restaurant_profile(current_setting('test.restaurant_a')::uuid, 0, 'Stale', 'Main', '9876543210', '12 Main Street');
    raise exception 'Stale save was accepted';
  exception when serialization_failure then null; end;
  begin
    update public.restaurant_members set role = 'manager' where user_id = auth.uid();
    raise exception 'Client could mutate its role';
  exception when insufficient_privilege then null; end;
end $$;

-- Global setup keeps individual table UUIDs through number swaps and never changes prices.
do $$ declare v_version integer; v_first uuid; v_second uuid; begin
  select version into v_version from public.restaurants where id=current_setting('test.restaurant_a')::uuid;
  select id into v_first from public.restaurant_tables where restaurant_id=current_setting('test.restaurant_a')::uuid and number=1;
  select id into v_second from public.restaurant_tables where restaurant_id=current_setting('test.restaurant_a')::uuid and number=2;
  perform public.save_business_table_layout(current_setting('test.restaurant_a')::uuid,v_version,jsonb_build_array(jsonb_build_object('id',v_first,'number',21,'seats',2),jsonb_build_object('id',v_second,'number',7,'seats',6)));
  if not exists(select 1 from public.restaurant_tables where id=v_first and number=21 and seats=2) or not exists(select 1 from public.restaurant_tables where id=v_second and number=7 and seats=6) then raise exception 'Individual table identities or capacities changed'; end if;
  select version into v_version from public.restaurants where id=current_setting('test.restaurant_a')::uuid;
  perform public.save_business_table_layout(current_setting('test.restaurant_a')::uuid,v_version,jsonb_build_array(jsonb_build_object('id',v_first,'number',7,'seats',2),jsonb_build_object('id',v_second,'number',21,'seats',6)));
  if not exists(select 1 from public.restaurant_tables where id=v_first and number=7) then raise exception 'Table number swap replaced identity'; end if;
  select version into v_version from public.restaurants where id=current_setting('test.restaurant_a')::uuid;
  begin
    perform public.save_business_profile(current_setting('test.restaurant_a')::uuid,v_version,'JP','JPY','cafe','Café A','Main','Owner A','owner-a@example.test','+81 123456789','12 Main Street');
    raise exception 'Currency changed underneath saved menu prices';
  exception when invalid_parameter_value then null; end;
end $$;

select set_config('request.jwt.claim.sub', 'b0000000-0000-4000-8000-000000000002', true);
select set_config('test.restaurant_b', public.bootstrap_restaurant_workspace()::text, true);
do $$ begin
  if (select count(*) from public.restaurants) <> 1 then raise exception 'Owner B can see another restaurant'; end if;
  if exists(select 1 from public.restaurants where id = current_setting('test.restaurant_a')::uuid) then raise exception 'Cross-tenant restaurant read'; end if;
  if exists(select 1 from public.restaurant_members where restaurant_id = current_setting('test.restaurant_a')::uuid) then raise exception 'Cross-tenant member read'; end if;
  if exists(select 1 from public.restaurant_menu_items where restaurant_id = current_setting('test.restaurant_a')::uuid) then raise exception 'Cross-tenant menu read'; end if;
  if exists(select 1 from public.restaurant_tables where restaurant_id = current_setting('test.restaurant_a')::uuid) then raise exception 'Cross-tenant table read'; end if;
  begin
    perform public.save_restaurant_profile(current_setting('test.restaurant_a')::uuid, 4, 'Attacker', 'Main', '9876543210', 'Elsewhere');
    raise exception 'Cross-tenant profile update';
  exception when insufficient_privilege then null; end;
  begin
    perform public.save_restaurant_workspace_view(current_setting('test.restaurant_a')::uuid, 'dedicated');
    raise exception 'Cross-tenant preference update';
  exception when insufficient_privilege then null; end;
end $$;

do $$ declare v_version integer; begin
  select version into v_version from public.restaurants where id=current_setting('test.restaurant_b')::uuid;
  perform public.save_business_profile(current_setting('test.restaurant_b')::uuid,v_version,'KW','KWD','street-food','Street Food B','Market Stall','Owner B','owner-b@example.test','+965 12345678','Market Lane');
  select version into v_version from public.restaurants where id=current_setting('test.restaurant_b')::uuid;
  perform public.save_business_menu_item(current_setting('test.restaurant_b')::uuid,v_version,'e0000000-0000-4000-8000-000000000005','Tea','Drinks',1234,'{}');
  if (select price_minor from public.restaurant_menu_items limit 1) <>1234 then raise exception 'Three-digit currency precision lost'; end if;
  select version into v_version from public.restaurants where id=current_setting('test.restaurant_b')::uuid;
  begin
    perform public.add_restaurant_menu_item(current_setting('test.restaurant_b')::uuid,v_version,'e0000000-0000-4000-8000-000000000006','Wrong currency','Drinks',1999);
    raise exception 'Legacy INR writer accepted global currency';
  exception when invalid_parameter_value then null; end;
  begin
    perform public.save_business_table_layout(current_setting('test.restaurant_a')::uuid,v_version,'[]');
    raise exception 'Cross-tenant global table update';
  exception when insufficient_privilege then null; end;
  perform public.save_business_table_layout(current_setting('test.restaurant_b')::uuid,v_version,'[]');
  select version into v_version from public.restaurants where id=current_setting('test.restaurant_b')::uuid;
  perform public.complete_business_onboarding(current_setting('test.restaurant_b')::uuid,v_version);
  if (select ordering_enabled from public.restaurants) then raise exception 'Global onboarding activated service'; end if;
end $$;

select set_config('request.jwt.claim.sub', 'c0000000-0000-4000-8000-000000000003', true);
do $$ begin
  begin
    perform public.bootstrap_restaurant_workspace();
    raise exception 'Unverified account created a restaurant';
  exception when insufficient_privilege then null; end;
end $$;

reset role;
-- Verification must still be current after membership was granted. This also
-- covers direct RPC callers bypassing the application's getUser check.
update auth.users set email_confirmed_at = null
where id = 'a0000000-0000-4000-8000-000000000001';
set local role authenticated;
select set_config('request.jwt.claim.sub', 'a0000000-0000-4000-8000-000000000001', true);
do $$ begin
  if exists(select 1 from public.restaurants) then raise exception 'Unverified member can still read restaurant data'; end if;
  begin
    perform public.save_restaurant_workspace_view(current_setting('test.restaurant_a')::uuid, 'dedicated');
    raise exception 'Unverified member can still change workspace preference';
  exception when insufficient_privilege then null; end;
end $$;

reset role;
set local role anon;
do $$ begin
  begin
    perform public.bootstrap_restaurant_workspace();
    raise exception 'Anonymous account created a restaurant';
  exception when insufficient_privilege then null; end;
end $$;

reset role;
rollback;
