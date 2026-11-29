-- Old rows continue through the existing validator. Deploy this before the new editor.
begin;

alter function private.validate_business_menu_details(jsonb, text, boolean)
  rename to validate_business_menu_details_v2;

create function private.validate_business_menu_details(
  p_details jsonb, p_currency text, p_draft boolean default false
)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_earlier jsonb := '{}';
  v_group jsonb;
  v_parent jsonb;
  v_visibility jsonb;
  v_condition jsonb;
  v_effective_groups jsonb;
  v_used text[];
begin
  if p_details is null or jsonb_typeof(p_details) is distinct from 'object'
    or octet_length(p_details::text) > 800000 then
    raise exception 'Enter valid menu item details.' using errcode = '22023';
  end if;

  if jsonb_typeof(p_details -> 'optionGroups') is distinct from 'array' then
    return private.validate_business_menu_details_v2(p_details, p_currency, p_draft);
  end if;
  if jsonb_array_length(p_details -> 'optionGroups') > 8 then
    raise exception 'Add up to eight option groups.' using errcode = '22023';
  end if;

  select coalesce(jsonb_agg(
    case when jsonb_typeof(g.value) = 'object' then g.value - 'visibility' else g.value end
    order by g.ordinality
  ), '[]'::jsonb) into v_effective_groups
  from jsonb_array_elements(p_details -> 'optionGroups') with ordinality as g(value, ordinality);

  perform private.validate_business_menu_details_v2(
    jsonb_set(p_details, '{optionGroups}', v_effective_groups), p_currency, p_draft
  );

  for v_group in select value from jsonb_array_elements(p_details -> 'optionGroups') loop
    if v_group ? 'visibility' then
      v_visibility := v_group -> 'visibility';
      if jsonb_typeof(v_visibility) is distinct from 'object' then
        raise exception 'Enter valid display conditions.' using errcode = '22023';
      end if;
      if (v_visibility - 'match' - 'conditions') <> '{}'::jsonb
        or coalesce(v_visibility ->> 'match', '') not in ('all', 'any')
        or jsonb_typeof(v_visibility -> 'conditions') is distinct from 'array' then
        raise exception 'Choose whether all or any display conditions must match.' using errcode = '22023';
      end if;
      if jsonb_array_length(v_visibility -> 'conditions') > 12
        or (not p_draft and jsonb_array_length(v_visibility -> 'conditions') = 0) then
        raise exception 'Use one to twelve display conditions.' using errcode = '22023';
      end if;
      if v_group ? 'priceMode' then
        raise exception 'A group that sets the item price must always be shown.' using errcode = '22023';
      end if;
      v_used := '{}';
      for v_condition in select value from jsonb_array_elements(v_visibility -> 'conditions') loop
        if jsonb_typeof(v_condition) is distinct from 'object' then
          raise exception 'Enter a valid display condition.' using errcode = '22023';
        end if;
        if (v_condition - 'groupId' - 'choiceId' - 'operator') <> '{}'::jsonb
          or jsonb_typeof(v_condition -> 'groupId') is distinct from 'string'
          or jsonb_typeof(v_condition -> 'choiceId') is distinct from 'string'
          or coalesce(v_condition ->> 'operator', '') not in ('selected', 'notSelected') then
          raise exception 'Enter a valid display condition.' using errcode = '22023';
        end if;
        v_parent := v_earlier -> (v_condition ->> 'groupId');
        if v_parent is null or not (
          v_parent -> 'choices' @> jsonb_build_array(jsonb_build_object('id', v_condition ->> 'choiceId'))
        ) or (v_condition ->> 'choiceId') = any(v_used) then
          raise exception 'Each display condition must use a different choice from an earlier group.' using errcode = '22023';
        end if;
        v_used := array_append(v_used, v_condition ->> 'choiceId');
      end loop;
    end if;
    v_earlier := v_earlier || jsonb_build_object(v_group ->> 'id', v_group);
  end loop;
  return p_details;
end;
$$;

revoke all on function private.validate_business_menu_details(jsonb, text, boolean)
  from public, anon, authenticated;

commit;
