begin;

alter function private.validate_business_menu_details(jsonb, text, boolean)
  rename to validate_business_menu_details_v4;

create function private.validate_business_menu_details(
  p_details jsonb, p_currency text, p_draft boolean default false
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_groups jsonb;
  v_previous_groups jsonb;
  v_earlier jsonb := '{}';
  v_group jsonb;
  v_rule jsonb;
  v_when jsonb;
  v_condition jsonb;
  v_change jsonb;
  v_parent jsonb;
  v_rule_ids text[];
  v_seen text[];
  v_id text;
  v_price text;
  v_digits integer := private.business_currency_digits(p_currency);
begin
  if p_details is null or jsonb_typeof(p_details) is distinct from 'object'
    or octet_length(p_details::text) > 800000 then
    raise exception 'Enter valid menu item details.' using errcode = '22023';
  end if;

  v_groups := p_details -> 'optionGroups';
  if jsonb_typeof(v_groups) is distinct from 'array' then
    return private.validate_business_menu_details_v4(p_details, p_currency, p_draft);
  end if;
  if jsonb_array_length(v_groups) > 8 then
    raise exception 'Add up to eight option groups.' using errcode = '22023';
  end if;

  select coalesce(jsonb_agg(
    case when jsonb_typeof(g.value) = 'object' then g.value - 'choiceRules' else g.value end
    order by g.ordinality
  ), '[]'::jsonb) into v_previous_groups
  from jsonb_array_elements(v_groups) with ordinality as g(value, ordinality);

  perform private.validate_business_menu_details_v4(
    jsonb_set(p_details, '{optionGroups}', v_previous_groups), p_currency, p_draft
  );

  for v_group in select value from jsonb_array_elements(v_groups) loop
    if v_group ? 'choiceRules' then
      if jsonb_typeof(v_group -> 'choiceRules') is distinct from 'array' then
        raise exception 'Enter valid choice rules.' using errcode = '22023';
      end if;
      if jsonb_array_length(v_group -> 'choiceRules') > 24
        or (v_group ? 'priceMode' and jsonb_array_length(v_group -> 'choiceRules') > 0) then
        raise exception 'Only groups with extra charges can have conditional choice rules, up to 24 per group.' using errcode = '22023';
      end if;

      v_rule_ids := '{}';
      for v_rule in select value from jsonb_array_elements(v_group -> 'choiceRules') loop
        if jsonb_typeof(v_rule) is distinct from 'object'
          or (v_rule - 'id' - 'when' - 'changes') <> '{}'::jsonb
          or jsonb_typeof(v_rule -> 'id') is distinct from 'string'
          or length(v_rule ->> 'id') not between 1 and 100
          or (v_rule ->> 'id') = any(v_rule_ids)
          or jsonb_typeof(v_rule -> 'changes') is distinct from 'array' then
          raise exception 'Enter a valid, unique choice rule.' using errcode = '22023';
        end if;
        v_rule_ids := array_append(v_rule_ids, v_rule ->> 'id');
        v_when := v_rule -> 'when';
        if jsonb_typeof(v_when) is distinct from 'object'
          or (v_when - 'match' - 'conditions') <> '{}'::jsonb
          or coalesce(v_when ->> 'match', '') not in ('all', 'any')
          or jsonb_typeof(v_when -> 'conditions') is distinct from 'array' then
          raise exception 'Choose whether all or any rule conditions must match.' using errcode = '22023';
        end if;
        if jsonb_array_length(v_when -> 'conditions') > 12
          or jsonb_array_length(v_rule -> 'changes') > 12
          or (not p_draft and (jsonb_array_length(v_when -> 'conditions') = 0
            or jsonb_array_length(v_rule -> 'changes') = 0)) then
          raise exception 'Use one to twelve conditions and changes per choice rule.' using errcode = '22023';
        end if;

        v_seen := '{}';
        for v_condition in select value from jsonb_array_elements(v_when -> 'conditions') loop
          if jsonb_typeof(v_condition) is distinct from 'object'
            or (v_condition - 'groupId' - 'choiceId' - 'operator') <> '{}'::jsonb
            or jsonb_typeof(v_condition -> 'groupId') is distinct from 'string'
            or jsonb_typeof(v_condition -> 'choiceId') is distinct from 'string'
            or coalesce(v_condition ->> 'operator', '') not in ('selected', 'notSelected') then
            raise exception 'Enter a valid choice rule condition.' using errcode = '22023';
          end if;
          v_id := v_condition ->> 'choiceId';
          v_parent := v_earlier -> (v_condition ->> 'groupId');
          if v_parent is null or v_id = any(v_seen) or not (
            v_parent -> 'choices' @> jsonb_build_array(jsonb_build_object('id', v_id))
          ) then
            raise exception 'Each condition must use a different choice from an earlier group.' using errcode = '22023';
          end if;
          v_seen := array_append(v_seen, v_id);
        end loop;

        v_seen := '{}';
        for v_change in select value from jsonb_array_elements(v_rule -> 'changes') loop
          if jsonb_typeof(v_change) is distinct from 'object'
            or (v_change - 'choiceId' - 'visible' - 'price') <> '{}'::jsonb
            or jsonb_typeof(v_change -> 'choiceId') is distinct from 'string'
            or (v_change ? 'visible' and jsonb_typeof(v_change -> 'visible') is distinct from 'boolean')
            or (v_change ? 'price' and jsonb_typeof(v_change -> 'price') is distinct from 'string')
            or (not p_draft and not (v_change ? 'visible' or v_change ? 'price')) then
            raise exception 'Set availability or an extra charge for this change.' using errcode = '22023';
          end if;
          v_id := v_change ->> 'choiceId';
          if v_id = any(v_seen) or not (
            v_group -> 'choices' @> jsonb_build_array(jsonb_build_object('id', v_id))
          ) then
            raise exception 'Each change must target a different choice in the group.' using errcode = '22023';
          end if;
          v_seen := array_append(v_seen, v_id);
          v_price := v_change ->> 'price';
          if v_price is not null then
            if length(v_price) > 16 or (not p_draft and (
              v_price !~ '^[0-9]+(\.[0-9]+)?$' or length(split_part(v_price, '.', 2)) > v_digits
            )) then
              raise exception 'Enter a valid extra charge.' using errcode = '22023';
            end if;
            if not p_draft and v_price::numeric > 100000 then
              raise exception 'The extra charge exceeds the limit.' using errcode = '22023';
            end if;
          end if;
        end loop;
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
