alter function private.validate_business_menu_details(jsonb, text, boolean)
  rename to validate_business_menu_details_v3;

create function private.validate_business_menu_details(
  p_details jsonb, p_currency text, p_draft boolean default false
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_photo jsonb;
  v_src text;
  v_length integer := 0;
begin
  if p_details is null or jsonb_typeof(p_details) is distinct from 'object'
    or octet_length(p_details::text) > 800000 then
    raise exception 'Enter valid menu item details.' using errcode = '22023';
  end if;

  perform private.validate_business_menu_details_v3(p_details - 'galleryImages', p_currency, p_draft);
  if not (p_details ? 'galleryImages') then return p_details; end if;

  if jsonb_typeof(p_details -> 'galleryImages') is distinct from 'array' then
    raise exception 'Enter valid extra photos.' using errcode = '22023';
  end if;
  if jsonb_array_length(p_details -> 'galleryImages') > 3 then
    raise exception 'Add up to 3 extra photos.' using errcode = '22023';
  end if;

  for v_photo in select value from jsonb_array_elements(p_details -> 'galleryImages') loop
    if jsonb_typeof(v_photo) is distinct from 'string' then
      raise exception 'Choose a PNG, JPEG or WebP image.' using errcode = '22023';
    end if;
    v_src := v_photo #>> '{}';
    if v_src !~ '^data:image/(png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$'
      and v_src !~ '^/images/[a-zA-Z0-9/_-]+\.(png|jpg|jpeg|webp)$' then
      raise exception 'Choose a PNG, JPEG or WebP image.' using errcode = '22023';
    end if;
    v_length := v_length + length(v_src);
  end loop;

  if v_length + coalesce(length(p_details ->> 'image'), 0) > 720000 then
    raise exception 'These photos are too large together. Try smaller images.' using errcode = '22023';
  end if;
  return p_details;
end;
$$;

revoke all on function private.validate_business_menu_details(jsonb, text, boolean)
  from public, anon, authenticated;
