-- Expand first-use setup for global food businesses. No operational service is enabled.
-- Apply after 202611120001_live_workspaces.sql; existing rows and UUIDs are retained.
-- Rollback: keep this additive schema/data and restore compatible application code.
-- A rollback reader must retain currency-aware amounts for non-INR businesses;
-- do not drop columns or reinterpret their prices with the old fixed /100 reader.
begin;

alter table public.restaurants
  add column if not exists country_code text not null default 'IN',
  add column if not exists currency_code text not null default 'INR',
  add column if not exists business_type text not null default 'restaurant',
  add column if not exists owner_name text not null default '',
  add column if not exists contact_email text not null default '',
  add column if not exists onboarding_step text not null default 'restaurant',
  add column if not exists setup_draft jsonb not null default '{}'::jsonb;

update public.restaurants r set
  owner_name = case when r.owner_name = '' then m.name else r.owner_name end,
  contact_email = case when r.contact_email = '' and length(m.email) <= 120 then m.email else r.contact_email end
from public.restaurant_members m
where m.restaurant_id = r.id and m.role = 'owner';

alter table public.restaurants
  drop constraint if exists restaurants_country_code_check,
  drop constraint if exists restaurants_currency_code_check,
  drop constraint if exists restaurants_business_type_check,
  drop constraint if exists restaurants_owner_name_check,
  drop constraint if exists restaurants_contact_email_check,
  drop constraint if exists restaurants_onboarding_step_check,
  drop constraint if exists restaurants_setup_draft_check;
alter table public.restaurants
  add constraint restaurants_country_code_check check (country_code = any(array['AF','AX','AL','DZ','AS','AD','AO','AI','AQ','AG','AR','AM','AW','AU','AT','AZ','BS','BH','BD','BB','BY','BE','BZ','BJ','BM','BT','BO','BA','BW','BV','BR','IO','VG','BN','BG','BF','BI','KH','CM','CA','CV','BQ','KY','CF','TD','CL','CN','CX','CC','CO','KM','CG','CD','CK','CR','CI','HR','CU','CW','CY','CZ','DK','DJ','DM','DO','EC','EG','SV','GQ','ER','EE','SZ','ET','FK','FO','FJ','FI','FR','GF','PF','TF','GA','GM','GE','DE','GH','GI','GR','GL','GD','GP','GU','GT','GG','GN','GW','GY','HT','HM','HN','HK','HU','IS','IN','ID','IR','IQ','IE','IM','IL','IT','JM','JP','JE','JO','KZ','KE','KI','KW','KG','LA','LV','LB','LS','LR','LY','LI','LT','LU','MO','MG','MW','MY','MV','ML','MT','MH','MQ','MR','MU','YT','MX','FM','MD','MC','MN','ME','MS','MA','MZ','MM','NA','NR','NP','NL','NC','NZ','NI','NE','NG','NU','NF','KP','MK','MP','NO','OM','PK','PW','PS','PA','PG','PY','PE','PH','PN','PL','PT','PR','QA','RE','RO','RU','RW','WS','SM','ST','SA','SN','RS','SC','SL','SG','SX','SK','SI','SB','SO','ZA','GS','KR','SS','ES','LK','BL','SH','KN','LC','MF','PM','VC','SD','SR','SJ','SE','CH','SY','TW','TJ','TZ','TH','TL','TG','TK','TO','TT','TN','TR','TM','TC','TV','UM','VI','UG','UA','AE','GB','US','UY','UZ','VU','VA','VE','VN','WF','EH','YE','ZM','ZW']::text[])),
  add constraint restaurants_currency_code_check check (currency_code = any(array['AED','AFN','ALL','AMD','ANG','AOA','ARS','AUD','AWG','AZN','BAM','BBD','BDT','BGN','BHD','BIF','BMD','BND','BOB','BRL','BSD','BTN','BWP','BYN','BZD','CAD','CDF','CHF','CLP','CNY','COP','CRC','CUC','CUP','CVE','CZK','DJF','DKK','DOP','DZD','EGP','ERN','ETB','EUR','FJD','FKP','GBP','GEL','GHS','GIP','GMD','GNF','GTQ','GYD','HKD','HNL','HRK','HTG','HUF','IDR','ILS','INR','IQD','IRR','ISK','JMD','JOD','JPY','KES','KGS','KHR','KMF','KPW','KRW','KWD','KYD','KZT','LAK','LBP','LKR','LRD','LSL','LYD','MAD','MDL','MGA','MKD','MMK','MNT','MOP','MRU','MUR','MVR','MWK','MXN','MYR','MZN','NAD','NGN','NIO','NOK','NPR','NZD','OMR','PAB','PEN','PGK','PHP','PKR','PLN','PYG','QAR','RON','RSD','RUB','RWF','SAR','SBD','SCR','SDG','SEK','SGD','SHP','SLE','SLL','SOS','SRD','SSP','STN','SVC','SYP','SZL','THB','TJS','TMT','TND','TOP','TRY','TTD','TWD','TZS','UAH','UGX','USD','UYU','UZS','VES','VND','VUV','WST','XAF','XCD','XCG','XDR','XOF','XPF','XSU','YER','ZAR','ZMW','ZWG','ZWL']::text[])),
  add constraint restaurants_business_type_check check (business_type in ('restaurant','cafe','street-food','food-truck','bakery','bar','takeaway','other')),
  add constraint restaurants_owner_name_check check (length(owner_name) <= 80),
  add constraint restaurants_contact_email_check check (length(contact_email) <= 120),
  add constraint restaurants_onboarding_step_check check (onboarding_step in ('restaurant','menu','tables','review')),
  add constraint restaurants_setup_draft_check check (jsonb_typeof(setup_draft) = 'object' and octet_length(setup_draft::text) <= 1500000);

alter table public.restaurant_menu_items add column if not exists details jsonb not null default '{}'::jsonb;
alter table public.restaurant_menu_items drop constraint if exists restaurant_menu_items_price_minor_check;
alter table public.restaurant_menu_items add constraint restaurant_menu_items_price_minor_check check (price_minor between 1 and 1000000000);
alter table public.restaurant_menu_items drop constraint if exists restaurant_menu_items_details_check;
alter table public.restaurant_menu_items add constraint restaurant_menu_items_details_check check (jsonb_typeof(details) = 'object' and octet_length(details::text) <= 800000);

alter table public.restaurant_tables drop constraint if exists restaurant_tables_number_check;
alter table public.restaurant_tables drop constraint if exists restaurant_tables_seats_check;
alter table public.restaurant_tables drop constraint if exists restaurant_tables_restaurant_id_number_key;
alter table public.restaurant_tables
  add constraint restaurant_tables_number_check check (number between 1 and 9999),
  add constraint restaurant_tables_seats_check check (seats between 1 and 100),
  add constraint restaurant_tables_restaurant_id_number_key unique (restaurant_id, number) deferrable initially immediate;

-- Same committed currency options/precision as apps/web/data/static/business-locales.ts.
-- These are denomination rules, never payment-provider coverage or exchange rates.
create or replace function private.business_currency_digits(p_currency text)
returns integer language sql immutable security definer set search_path = '' as $$
  select case
    when p_currency = any(array['AFN','ALL','BIF','CLP','DJF','GNF','IQD','IRR','ISK','JPY','KMF','KPW','KRW','LAK','LBP','MGA','MMK','PYG','RSD','RWF','SLL','SOS','SYP','UGX','VND','VUV','XAF','XOF','XPF','YER']::text[]) then 0
    when p_currency = any(array['BHD','JOD','KWD','LYD','OMR','TND']::text[]) then 3
    when p_currency = any(array[]::text[]) then 4
    when p_currency = any(array['AED','AFN','ALL','AMD','ANG','AOA','ARS','AUD','AWG','AZN','BAM','BBD','BDT','BGN','BHD','BIF','BMD','BND','BOB','BRL','BSD','BTN','BWP','BYN','BZD','CAD','CDF','CHF','CLP','CNY','COP','CRC','CUC','CUP','CVE','CZK','DJF','DKK','DOP','DZD','EGP','ERN','ETB','EUR','FJD','FKP','GBP','GEL','GHS','GIP','GMD','GNF','GTQ','GYD','HKD','HNL','HRK','HTG','HUF','IDR','ILS','INR','IQD','IRR','ISK','JMD','JOD','JPY','KES','KGS','KHR','KMF','KPW','KRW','KWD','KYD','KZT','LAK','LBP','LKR','LRD','LSL','LYD','MAD','MDL','MGA','MKD','MMK','MNT','MOP','MRU','MUR','MVR','MWK','MXN','MYR','MZN','NAD','NGN','NIO','NOK','NPR','NZD','OMR','PAB','PEN','PGK','PHP','PKR','PLN','PYG','QAR','RON','RSD','RUB','RWF','SAR','SBD','SCR','SDG','SEK','SGD','SHP','SLE','SLL','SOS','SRD','SSP','STN','SVC','SYP','SZL','THB','TJS','TMT','TND','TOP','TRY','TTD','TWD','TZS','UAH','UGX','USD','UYU','UZS','VES','VND','VUV','WST','XAF','XCD','XCG','XDR','XOF','XPF','XSU','YER','ZAR','ZMW','ZWG','ZWL']::text[]) then 2
    else null end;
$$;
revoke all on function private.business_currency_digits(text) from public, anon, authenticated;

-- Saved drafts can contain incomplete option names/prices; published setup items cannot.
-- Both forms reject unknown fields, invalid JSON types, executable image schemes and excess size.
create or replace function private.validate_business_menu_details(p_details jsonb, p_currency text, p_draft boolean default false)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_field text; v_limit integer; v_image text; v_group jsonb; v_choice jsonb;
  v_group_ids text[] := '{}'; v_choice_ids text[] := '{}'; v_group_names text[] := '{}'; v_labels text[];
  v_digits integer; v_price text; v_fraction text;
begin
  if p_details is null or jsonb_typeof(p_details) is distinct from 'object' or octet_length(p_details::text) > 800000
    or exists (select 1 from jsonb_object_keys(p_details) as fields(key) where key not in ('shortDescription','fullDescription','image','dietaryLabel','spiceLabel','customerLabel','available','visible','allowInstructions','optionGroups')) then
    raise exception 'Enter valid menu item details.' using errcode = '22023';
  end if;
  foreach v_field in array array['shortDescription','fullDescription','image','dietaryLabel','spiceLabel','customerLabel'] loop
    v_limit := case v_field when 'shortDescription' then 90 when 'fullDescription' then 240 when 'image' then 720000 when 'customerLabel' then 30 else 30 end;
    if p_details ? v_field and (jsonb_typeof(p_details -> v_field) is distinct from 'string' or length(p_details ->> v_field) > v_limit) then
      raise exception 'A menu detail has an invalid type or length.' using errcode = '22023';
    end if;
  end loop;
  v_image := coalesce(p_details ->> 'image', '');
  if v_image <> '' and v_image !~ '^data:image/(png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$'
    and v_image !~ '^/images/[a-zA-Z0-9/_-]+\.(png|jpg|jpeg|webp)$' then
    raise exception 'Choose a PNG, JPEG or WebP image.' using errcode = '22023';
  end if;
  if p_details ? 'dietaryLabel' and (p_details ->> 'dietaryLabel') not in ('Vegetarian','Vegan','Non-vegetarian','Not specified') then
    raise exception 'Choose a valid food type.' using errcode = '22023';
  end if;
  if p_details ? 'spiceLabel' and (p_details ->> 'spiceLabel') not in ('Mild','Medium','Hot','Not specified') then
    raise exception 'Choose a valid spice level.' using errcode = '22023';
  end if;
  foreach v_field in array array['available','visible','allowInstructions'] loop
    if p_details ? v_field and jsonb_typeof(p_details -> v_field) is distinct from 'boolean' then
      raise exception 'Choose valid menu ordering rules.' using errcode = '22023';
    end if;
  end loop;
  if not (p_details ? 'optionGroups') then return p_details; end if;
  if jsonb_typeof(p_details -> 'optionGroups') is distinct from 'array' or jsonb_array_length(p_details -> 'optionGroups') > 8 then
    raise exception 'Add up to eight option groups.' using errcode = '22023';
  end if;
  v_digits := private.business_currency_digits(p_currency);
  if v_digits is null then raise exception 'Choose a supported currency.' using errcode = '22023'; end if;
  for v_group in select value from jsonb_array_elements(p_details -> 'optionGroups') loop
    if jsonb_typeof(v_group) is distinct from 'object'
      or exists (select 1 from jsonb_object_keys(v_group) as fields(key) where key not in ('id','name','required','multiple','choices')) then
      raise exception 'Enter valid option group details.' using errcode = '22023';
    end if;
    if jsonb_typeof(v_group -> 'id') is distinct from 'string' or length(v_group ->> 'id') not between 1 and 100
      or jsonb_typeof(v_group -> 'name') is distinct from 'string' or length(v_group ->> 'name') > 60
      or jsonb_typeof(v_group -> 'required') is distinct from 'boolean' or jsonb_typeof(v_group -> 'multiple') is distinct from 'boolean'
      or jsonb_typeof(v_group -> 'choices') is distinct from 'array' then
      raise exception 'Enter valid option group fields.' using errcode = '22023';
    end if;
    if (v_group ->> 'id') = any(v_group_ids || v_choice_ids)
      or (not p_draft and (length(btrim(v_group ->> 'name')) = 0 or lower(btrim(v_group ->> 'name')) = any(v_group_names))) then
      raise exception 'Use unique option group identities and names.' using errcode = '22023';
    end if;
    v_group_ids := array_append(v_group_ids, v_group ->> 'id');
    v_group_names := array_append(v_group_names, lower(btrim(v_group ->> 'name')));
    if jsonb_array_length(v_group -> 'choices') > 12 or (not p_draft and jsonb_array_length(v_group -> 'choices') = 0) then
      raise exception 'Add one to twelve choices to each option group.' using errcode = '22023';
    end if;
    v_labels := '{}';
    for v_choice in select value from jsonb_array_elements(v_group -> 'choices') loop
      if jsonb_typeof(v_choice) is distinct from 'object'
        or exists (select 1 from jsonb_object_keys(v_choice) as fields(key) where key not in ('id','label','price')) then
        raise exception 'Enter valid option choice details.' using errcode = '22023';
      end if;
      if jsonb_typeof(v_choice -> 'id') is distinct from 'string' or length(v_choice ->> 'id') not between 1 and 100
        or jsonb_typeof(v_choice -> 'label') is distinct from 'string' or length(v_choice ->> 'label') > 60
        or jsonb_typeof(v_choice -> 'price') is distinct from 'string' or length(v_choice ->> 'price') > 16 then
        raise exception 'Enter valid option choice fields.' using errcode = '22023';
      end if;
      if (v_choice ->> 'id') = any(v_group_ids || v_choice_ids)
        or (not p_draft and (length(btrim(v_choice ->> 'label')) = 0 or lower(btrim(v_choice ->> 'label')) = any(v_labels))) then
        raise exception 'Use unique option choice identities and labels.' using errcode = '22023';
      end if;
      v_choice_ids := array_append(v_choice_ids, v_choice ->> 'id');
      v_labels := array_append(v_labels, lower(btrim(v_choice ->> 'label')));
      if not p_draft then
        v_price := v_choice ->> 'price';
        if v_price !~ '^[0-9]+(\.[0-9]+)?$' then raise exception 'Enter valid option prices.' using errcode = '22023'; end if;
        v_fraction := split_part(v_price, '.', 2);
        if length(v_fraction) > v_digits or v_price::numeric > 100000 then
          raise exception 'An option price exceeds the currency precision or limit.' using errcode = '22023';
        end if;
      end if;
    end loop;
  end loop;
  return p_details;
end;
$$;
revoke all on function private.validate_business_menu_details(jsonb, text, boolean) from public, anon, authenticated;

create or replace function public.save_business_profile(
  p_restaurant_id uuid, p_expected_version integer, p_country text, p_currency text,
  p_business_type text, p_name text, p_outlet text, p_owner_name text, p_email text, p_phone text, p_address text
)
returns void language plpgsql security definer set search_path = '' as $$
declare v_workspace public.restaurants;
begin
  v_workspace := private.lock_owned_workspace(p_restaurant_id, p_expected_version);
  if p_country is null or btrim(p_country) <> all(array['AF','AX','AL','DZ','AS','AD','AO','AI','AQ','AG','AR','AM','AW','AU','AT','AZ','BS','BH','BD','BB','BY','BE','BZ','BJ','BM','BT','BO','BA','BW','BV','BR','IO','VG','BN','BG','BF','BI','KH','CM','CA','CV','BQ','KY','CF','TD','CL','CN','CX','CC','CO','KM','CG','CD','CK','CR','CI','HR','CU','CW','CY','CZ','DK','DJ','DM','DO','EC','EG','SV','GQ','ER','EE','SZ','ET','FK','FO','FJ','FI','FR','GF','PF','TF','GA','GM','GE','DE','GH','GI','GR','GL','GD','GP','GU','GT','GG','GN','GW','GY','HT','HM','HN','HK','HU','IS','IN','ID','IR','IQ','IE','IM','IL','IT','JM','JP','JE','JO','KZ','KE','KI','KW','KG','LA','LV','LB','LS','LR','LY','LI','LT','LU','MO','MG','MW','MY','MV','ML','MT','MH','MQ','MR','MU','YT','MX','FM','MD','MC','MN','ME','MS','MA','MZ','MM','NA','NR','NP','NL','NC','NZ','NI','NE','NG','NU','NF','KP','MK','MP','NO','OM','PK','PW','PS','PA','PG','PY','PE','PH','PN','PL','PT','PR','QA','RE','RO','RU','RW','WS','SM','ST','SA','SN','RS','SC','SL','SG','SX','SK','SI','SB','SO','ZA','GS','KR','SS','ES','LK','BL','SH','KN','LC','MF','PM','VC','SD','SR','SJ','SE','CH','SY','TW','TJ','TZ','TH','TL','TG','TK','TO','TT','TN','TR','TM','TC','TV','UM','VI','UG','UA','AE','GB','US','UY','UZ','VU','VA','VE','VN','WF','EH','YE','ZM','ZW']::text[])
    or private.business_currency_digits(btrim(p_currency)) is null
    or p_business_type is null or p_business_type not in ('restaurant','cafe','street-food','food-truck','bakery','bar','takeaway','other')
    or p_name is null or length(btrim(p_name)) not between 1 and 80
    or p_outlet is null or length(btrim(p_outlet)) not between 1 and 80
    or p_owner_name is null or length(btrim(p_owner_name)) not between 1 and 80
    or p_email is null or length(btrim(p_email)) not between 3 and 120 or btrim(p_email) !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
    or p_phone is null or length(p_phone) > 40 or btrim(p_phone) !~ '^\+?[0-9[:space:]().-]+$'
    or length(regexp_replace(p_phone, '[^0-9]', '', 'g')) not between 8 and 15
    or p_address is null or length(btrim(p_address)) not between 1 and 240 then
    raise exception 'Enter valid business and contact details.' using errcode = '22023';
  end if;
  if v_workspace.currency_code <> btrim(p_currency) and exists (select 1 from public.restaurant_menu_items where restaurant_id = p_restaurant_id) then
    raise exception 'Keep the currency used by your saved menu prices.' using errcode = '22023';
  end if;
  update public.restaurants set country_code = btrim(p_country), currency_code = btrim(p_currency), business_type = p_business_type,
    name = btrim(p_name), outlet = btrim(p_outlet), owner_name = btrim(p_owner_name), contact_email = lower(btrim(p_email)),
    phone = btrim(p_phone), address = btrim(p_address), onboarding_step = 'menu', setup_draft = setup_draft - 'profile',
    version = version + 1, updated_at = now() where id = p_restaurant_id;
end;
$$;

create or replace function public.save_business_menu_item(
  p_restaurant_id uuid, p_expected_version integer, p_item_id uuid, p_name text, p_category text, p_price_minor integer, p_details jsonb
)
returns void language plpgsql security definer set search_path = '' as $$
declare v_workspace public.restaurants; v_existing public.restaurant_menu_items; v_details jsonb; v_digits integer;
begin
  v_workspace := private.lock_owned_workspace(p_restaurant_id, p_expected_version);
  v_digits := private.business_currency_digits(v_workspace.currency_code);
  if p_item_id is null or p_name is null or length(btrim(p_name)) not between 1 and 80
    or p_category is null or length(btrim(p_category)) not between 1 and 60
    or p_price_minor is null or p_price_minor < 1 or p_price_minor > 100000 * power(10, v_digits) then
    raise exception 'Enter a valid menu item and currency amount.' using errcode = '22023';
  end if;
  v_details := private.validate_business_menu_details(p_details, v_workspace.currency_code);
  select * into v_existing from public.restaurant_menu_items where id = p_item_id;
  if found and v_existing.restaurant_id <> p_restaurant_id then
    raise exception 'This item does not belong to your business.' using errcode = '42501';
  end if;
  if not found and (select count(*) from public.restaurant_menu_items where restaurant_id = p_restaurant_id) >= 100 then
    raise exception 'Add up to 100 menu items.' using errcode = '22023';
  end if;
  insert into public.restaurant_menu_items(id, restaurant_id, name, category, price_minor, details)
    values (p_item_id, p_restaurant_id, btrim(p_name), btrim(p_category), p_price_minor, v_details)
    on conflict (id) do update set name = excluded.name, category = excluded.category, price_minor = excluded.price_minor, details = excluded.details
      where public.restaurant_menu_items.restaurant_id = p_restaurant_id;
  if not found then raise exception 'This item does not belong to your business.' using errcode = '42501'; end if;
  update public.restaurants set onboarding_step = 'menu', setup_draft = setup_draft - 'menuDraft' - 'menuEditingId', version = version + 1, updated_at = now() where id = p_restaurant_id;
end;
$$;

create or replace function public.save_business_table_layout(p_restaurant_id uuid, p_expected_version integer, p_tables jsonb)
returns void language plpgsql security definer set search_path = '' as $$
declare v_row jsonb; v_ids uuid[] := '{}'; v_numbers integer[] := '{}'; v_id uuid; v_number integer; v_seats integer;
begin
  perform private.lock_owned_workspace(p_restaurant_id, p_expected_version);
  if p_tables is null or jsonb_typeof(p_tables) is distinct from 'array' or jsonb_array_length(p_tables) > 100 then
    raise exception 'Save up to 100 individual tables.' using errcode = '22023';
  end if;
  for v_row in select value from jsonb_array_elements(p_tables) loop
    if jsonb_typeof(v_row) is distinct from 'object'
      or exists (select 1 from jsonb_object_keys(v_row) as fields(key) where key not in ('id','number','seats'))
      or jsonb_typeof(v_row -> 'id') is distinct from 'string' or (v_row ->> 'id') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
      or jsonb_typeof(v_row -> 'number') is distinct from 'number' or (v_row ->> 'number') !~ '^[0-9]{1,4}$'
      or jsonb_typeof(v_row -> 'seats') is distinct from 'number' or (v_row ->> 'seats') !~ '^[0-9]{1,3}$' then
      raise exception 'Enter a valid table identity, number and capacity.' using errcode = '22023';
    end if;
    v_id := (v_row ->> 'id')::uuid; v_number := (v_row ->> 'number')::integer; v_seats := (v_row ->> 'seats')::integer;
    if v_number not between 1 and 9999 or v_seats not between 1 and 100 or v_id = any(v_ids) or v_number = any(v_numbers) then
      raise exception 'Use unique table numbers from 1-9999 and capacities from 1-100.' using errcode = '22023';
    end if;
    if exists (select 1 from public.restaurant_tables where id = v_id and restaurant_id <> p_restaurant_id) then
      raise exception 'This table does not belong to your business.' using errcode = '42501';
    end if;
    v_ids := array_append(v_ids, v_id); v_numbers := array_append(v_numbers, v_number);
  end loop;
  -- Deferral allows swapping table numbers without replacing table identities.
  set constraints public.restaurant_tables_restaurant_id_number_key deferred;
  delete from public.restaurant_tables where restaurant_id = p_restaurant_id and not (id = any(v_ids));
  for v_row in select value from jsonb_array_elements(p_tables) loop
    insert into public.restaurant_tables(id, restaurant_id, number, seats)
      values ((v_row ->> 'id')::uuid, p_restaurant_id, (v_row ->> 'number')::integer, (v_row ->> 'seats')::integer)
      on conflict (id) do update set number = excluded.number, seats = excluded.seats
        where public.restaurant_tables.restaurant_id = p_restaurant_id;
    if not found then raise exception 'This table does not belong to your business.' using errcode = '42501'; end if;
  end loop;
  set constraints public.restaurant_tables_restaurant_id_number_key immediate;
  update public.restaurants set onboarding_step = 'review', setup_draft = setup_draft - 'tableRows', version = version + 1, updated_at = now() where id = p_restaurant_id;
end;
$$;

-- Preserve the legacy RPC signature. Its previous ON CONFLICT(number) cannot
-- arbitrate against a deferrable unique constraint; delegate with existing UUIDs.
create or replace function public.save_restaurant_tables(p_restaurant_id uuid, p_expected_version integer, p_count integer, p_seats integer)
returns void language plpgsql security definer set search_path = '' as $$
declare v_tables jsonb;
begin
  perform private.lock_owned_workspace(p_restaurant_id, p_expected_version);
  if p_count is null or p_count not between 1 and 100 or p_seats is null or p_seats not between 1 and 30 then
    raise exception 'Choose 1-100 tables and 1-30 seats per table.' using errcode = '22023';
  end if;
  select coalesce(jsonb_agg(jsonb_build_object('id', coalesce(t.id, gen_random_uuid()), 'number', n.number, 'seats', p_seats) order by n.number), '[]'::jsonb)
    into v_tables from generate_series(1, p_count) n(number)
    left join public.restaurant_tables t on t.restaurant_id = p_restaurant_id and t.number = n.number;
  perform public.save_business_table_layout(p_restaurant_id, p_expected_version, v_tables);
end;
$$;

create or replace function public.save_business_onboarding_progress(p_restaurant_id uuid, p_expected_version integer, p_step text, p_draft jsonb)
returns void language plpgsql security definer set search_path = '' as $$
declare v_workspace public.restaurants; v_field text; v_profile jsonb; v_menu jsonb; v_row jsonb; v_limit integer; v_draft jsonb;
begin
  v_workspace := private.lock_owned_workspace(p_restaurant_id, p_expected_version);
  if p_step is null or p_step not in ('restaurant','menu','tables','review') or p_draft is null
    or jsonb_typeof(p_draft) is distinct from 'object' or octet_length(p_draft::text) > 1500000
    or exists (select 1 from jsonb_object_keys(p_draft) as fields(key) where key not in ('profile','menuDraft','menuEditingId','tableRows')) then
    raise exception 'Save a valid onboarding step and draft.' using errcode = '22023';
  end if;
  if p_draft ? 'profile' then
    v_profile := p_draft -> 'profile';
    if jsonb_typeof(v_profile) is distinct from 'object'
      or exists (select 1 from jsonb_object_keys(v_profile) as fields(key) where key not in ('country','currency','businessType','name','outlet','ownerName','email','phone','address')) then
      raise exception 'Save valid business profile draft fields.' using errcode = '22023';
    end if;
    for v_field in select jsonb_object_keys(v_profile) loop
      v_limit := case v_field when 'country' then 2 when 'currency' then 3 when 'businessType' then 30 when 'email' then 120 when 'phone' then 40 when 'address' then 240 else 80 end;
      if jsonb_typeof(v_profile -> v_field) is distinct from 'string' or length(v_profile ->> v_field) > v_limit then
        raise exception 'A profile draft field has an invalid type or length.' using errcode = '22023';
      end if;
    end loop;
  end if;
  if p_draft ? 'menuDraft' then
    v_menu := p_draft -> 'menuDraft';
    if jsonb_typeof(v_menu) is distinct from 'object'
      or exists (select 1 from jsonb_object_keys(v_menu) as fields(key) where key not in ('name','category','price','details')) then
      raise exception 'Save valid menu draft fields.' using errcode = '22023';
    end if;
    for v_field in select key from jsonb_object_keys(v_menu) as fields(key) where key <> 'details' loop
      v_limit := case v_field when 'name' then 80 when 'category' then 60 else 16 end;
      if jsonb_typeof(v_menu -> v_field) is distinct from 'string' or length(v_menu ->> v_field) > v_limit then
        raise exception 'A menu draft field has an invalid type or length.' using errcode = '22023';
      end if;
    end loop;
    if v_menu ? 'details' then perform private.validate_business_menu_details(v_menu -> 'details', v_workspace.currency_code, true); end if;
  end if;
  if p_draft ? 'menuEditingId' and jsonb_typeof(p_draft -> 'menuEditingId') is distinct from 'null' then
    if jsonb_typeof(p_draft -> 'menuEditingId') is distinct from 'string'
      or (p_draft ->> 'menuEditingId') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
      raise exception 'Choose a valid saved menu item to edit.' using errcode = '22023';
    end if;
    if not exists (select 1 from public.restaurant_menu_items where id = (p_draft ->> 'menuEditingId')::uuid and restaurant_id = p_restaurant_id) then
      raise exception 'This menu edit target is unavailable in your business.' using errcode = '42501';
    end if;
  end if;
  if p_draft ? 'tableRows' then
    if jsonb_typeof(p_draft -> 'tableRows') is distinct from 'array' or jsonb_array_length(p_draft -> 'tableRows') > 100 then
      raise exception 'Save up to 100 table draft rows.' using errcode = '22023';
    end if;
    for v_row in select value from jsonb_array_elements(p_draft -> 'tableRows') loop
      if jsonb_typeof(v_row) is distinct from 'object'
        or exists (select 1 from jsonb_object_keys(v_row) as fields(key) where key not in ('id','number','seats'))
        or jsonb_typeof(v_row -> 'id') is distinct from 'string' or (v_row ->> 'id') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
        or jsonb_typeof(v_row -> 'number') is distinct from 'string' or length(v_row ->> 'number') > 4
        or jsonb_typeof(v_row -> 'seats') is distinct from 'string' or length(v_row ->> 'seats') > 3 then
        raise exception 'Save valid table draft fields.' using errcode = '22023';
      end if;
    end loop;
  end if;
  v_draft := v_workspace.setup_draft || p_draft;
  if octet_length(v_draft::text) > 1500000 then raise exception 'This setup draft is too large.' using errcode = '22023'; end if;
  update public.restaurants set onboarding_step = p_step, setup_draft = v_draft, version = version + 1, updated_at = now() where id = p_restaurant_id;
end;
$$;

create or replace function public.complete_business_onboarding(p_restaurant_id uuid, p_expected_version integer)
returns void language plpgsql security definer set search_path = '' as $$
declare v_workspace public.restaurants;
begin
  v_workspace := private.lock_owned_workspace(p_restaurant_id, p_expected_version);
  if length(btrim(v_workspace.name)) = 0 or length(btrim(v_workspace.outlet)) = 0
    or length(btrim(v_workspace.owner_name)) = 0 or length(btrim(v_workspace.address)) = 0
    or v_workspace.contact_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
    or v_workspace.phone !~ '^\+?[0-9[:space:]().-]+$' or length(regexp_replace(v_workspace.phone, '[^0-9]', '', 'g')) not between 8 and 15 then
    raise exception 'Save the required business details before finishing setup.' using errcode = '22023';
  end if;
  update public.restaurants set setup_completed_at = coalesce(setup_completed_at, now()), onboarding_step = 'review',
    version = version + 1, updated_at = now() where id = p_restaurant_id;
end;
$$;

-- Older application builds parse price text as INR paise. Preserve their exact
-- API/idempotent identity behavior, but never reinterpret a global business's money.
create or replace function public.add_restaurant_menu_item(p_restaurant_id uuid, p_expected_version integer, p_item_id uuid, p_name text, p_category text, p_price_minor integer)
returns void language plpgsql security definer set search_path = '' as $$
declare v_workspace public.restaurants; v_existing public.restaurant_menu_items;
begin
  v_workspace := private.lock_owned_workspace(p_restaurant_id, p_expected_version);
  if v_workspace.currency_code <> 'INR' then
    raise exception 'Use the currency-aware menu editor for this business.' using errcode = '22023';
  end if;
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

-- Removing an item also retires only its own unfinished edit. Other setup
-- drafts survive, and refreshing cannot accidentally recreate a removed item.
create or replace function public.remove_restaurant_menu_item(p_restaurant_id uuid, p_expected_version integer, p_item_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare v_workspace public.restaurants; v_removed boolean; v_edit_removed boolean;
begin
  v_workspace := private.lock_owned_workspace(p_restaurant_id, p_expected_version);
  delete from public.restaurant_menu_items where restaurant_id = p_restaurant_id and id = p_item_id;
  v_removed := found;
  v_edit_removed := coalesce(v_workspace.setup_draft ->> 'menuEditingId' = p_item_id::text, false);
  if v_removed or v_edit_removed then
    update public.restaurants set
      setup_draft = case when v_edit_removed then setup_draft - 'menuDraft' - 'menuEditingId' else setup_draft end,
      version = version + 1, updated_at = now() where id = p_restaurant_id;
  end if;
end;
$$;

-- The legacy endpoint may not bypass the expanded required business details.
create or replace function public.complete_restaurant_setup(p_restaurant_id uuid, p_expected_version integer)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform public.complete_business_onboarding(p_restaurant_id, p_expected_version);
end;
$$;

revoke all on function public.save_business_profile(uuid, integer, text, text, text, text, text, text, text, text, text) from public, anon, authenticated;
revoke all on function public.save_business_menu_item(uuid, integer, uuid, text, text, integer, jsonb) from public, anon, authenticated;
revoke all on function public.save_business_table_layout(uuid, integer, jsonb) from public, anon, authenticated;
revoke all on function public.save_business_onboarding_progress(uuid, integer, text, jsonb) from public, anon, authenticated;
revoke all on function public.complete_business_onboarding(uuid, integer) from public, anon, authenticated;
revoke all on function public.save_restaurant_tables(uuid, integer, integer, integer) from public, anon, authenticated;
revoke all on function public.add_restaurant_menu_item(uuid, integer, uuid, text, text, integer) from public, anon, authenticated;
revoke all on function public.remove_restaurant_menu_item(uuid, integer, uuid) from public, anon, authenticated;
revoke all on function public.complete_restaurant_setup(uuid, integer) from public, anon, authenticated;
grant execute on function public.save_business_profile(uuid, integer, text, text, text, text, text, text, text, text, text) to authenticated;
grant execute on function public.save_business_menu_item(uuid, integer, uuid, text, text, integer, jsonb) to authenticated;
grant execute on function public.save_business_table_layout(uuid, integer, jsonb) to authenticated;
grant execute on function public.save_business_onboarding_progress(uuid, integer, text, jsonb) to authenticated;
grant execute on function public.complete_business_onboarding(uuid, integer) to authenticated;
grant execute on function public.save_restaurant_tables(uuid, integer, integer, integer) to authenticated;
grant execute on function public.add_restaurant_menu_item(uuid, integer, uuid, text, text, integer) to authenticated;
grant execute on function public.remove_restaurant_menu_item(uuid, integer, uuid) to authenticated;
grant execute on function public.complete_restaurant_setup(uuid, integer) to authenticated;

commit;
