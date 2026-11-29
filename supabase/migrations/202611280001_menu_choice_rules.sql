-- Expand the existing JSON contract in place. Old menu rows and RPC signatures stay intact.
-- Deploy this validator before clients begin writing optional choice rules.
begin;

alter function private.validate_business_menu_details(jsonb, text, boolean)
  rename to validate_business_menu_details_v1;

create function private.validate_business_menu_details(p_details jsonb, p_currency text, p_draft boolean default false)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_field text; v_label jsonb; v_limit integer; v_labels text[];
  v_details jsonb; v_groups jsonb; v_legacy_groups jsonb := '[]'; v_legacy_choices jsonb;
  v_group jsonb; v_choice jsonb; v_parent jsonb; v_rule jsonb; v_override jsonb;
  v_earlier jsonb := '{}'; v_branches text[]; v_overridden text[];
  v_min integer; v_max integer; v_visible integer; v_has_price_group boolean := false;
  v_price text; v_digits integer := private.business_currency_digits(p_currency);
begin
  if p_details is null or jsonb_typeof(p_details) is distinct from 'object'
    or octet_length(p_details::text) > 800000 then
    raise exception 'Enter valid menu item details.' using errcode = '22023';
  end if;

  foreach v_field in array array['categories', 'tags'] loop
    if not (p_details ? v_field) then continue; end if;
    v_limit := case when v_field = 'categories' then 60 else 30 end;
    if jsonb_typeof(p_details -> v_field) is distinct from 'array'
      or jsonb_array_length(p_details -> v_field) > (case when v_field = 'categories' then 5 else 8 end) then
      raise exception 'Enter valid menu categories and tags.' using errcode = '22023';
    end if;
    v_labels := '{}';
    for v_label in select value from jsonb_array_elements(p_details -> v_field) loop
      if jsonb_typeof(v_label) is distinct from 'string'
        or length(btrim(v_label #>> '{}')) not between 1 and v_limit
        or lower(btrim(v_label #>> '{}')) = any(v_labels) then
        raise exception 'Use unique names for menu categories and tags.' using errcode = '22023';
      end if;
      v_labels := array_append(v_labels, lower(btrim(v_label #>> '{}')));
    end loop;
  end loop;

  v_details := p_details - 'categories' - 'tags';
  if not (p_details ? 'optionGroups') then
    perform private.validate_business_menu_details_v1(v_details, p_currency, p_draft);
    return p_details;
  end if;
  v_groups := p_details -> 'optionGroups';
  if jsonb_typeof(v_groups) is distinct from 'array' or jsonb_array_length(v_groups) > 8 then
    raise exception 'Add up to eight option groups.' using errcode = '22023';
  end if;

  -- The previous validator still checks all the legacy fields, IDs and base prices.
  for v_group in select value from jsonb_array_elements(v_groups) loop
    if jsonb_typeof(v_group) is distinct from 'object'
      or jsonb_typeof(v_group -> 'choices') is distinct from 'array'
      or jsonb_array_length(v_group -> 'choices') > 12 then
      raise exception 'Enter valid menu choices.' using errcode = '22023';
    end if;
    v_legacy_choices := '[]';
    for v_choice in select value from jsonb_array_elements(v_group -> 'choices') loop
      if jsonb_typeof(v_choice) is distinct from 'object'
        or (v_choice ? 'description' and (
          jsonb_typeof(v_choice -> 'description') is distinct from 'string'
          or length(v_choice ->> 'description') > 80
        )) then
        raise exception 'Enter valid choice details.' using errcode = '22023';
      end if;
      v_legacy_choices := v_legacy_choices || jsonb_build_array(v_choice - 'description');
    end loop;
    v_legacy_groups := v_legacy_groups || jsonb_build_array(
      (v_group - 'min' - 'max' - 'priceMode' - 'defaultChoiceId' - 'follows')
      || jsonb_build_object('choices', v_legacy_choices)
    );
  end loop;
  perform private.validate_business_menu_details_v1(
    v_details || jsonb_build_object('optionGroups', v_legacy_groups), p_currency, p_draft
  );

  for v_group in select value from jsonb_array_elements(v_groups) loop
    foreach v_field in array array['min', 'max'] loop
      if v_group ? v_field and (
        jsonb_typeof(v_group -> v_field) is distinct from 'number'
        or (v_group ->> v_field) !~ '^([1-9]|1[0-2])$'
      ) then
        raise exception 'Choose a selection limit from 1 to 12.' using errcode = '22023';
      end if;
    end loop;
    v_min := case when (v_group ->> 'required')::boolean then coalesce((v_group ->> 'min')::integer, 1) else 0 end;
    v_max := case when (v_group ->> 'multiple')::boolean
      then coalesce((v_group ->> 'max')::integer, jsonb_array_length(v_group -> 'choices')) else 1 end;
    if not p_draft and (
      ((v_group ? 'min' or v_group ? 'max') and not (v_group ->> 'multiple')::boolean)
      or (v_group ? 'min' and not (v_group ->> 'required')::boolean)
      or v_min > least(v_max, jsonb_array_length(v_group -> 'choices'))
    ) then
      raise exception 'Choose selection limits that fit the group.' using errcode = '22023';
    end if;
    if v_group ? 'defaultChoiceId' and (
      jsonb_typeof(v_group -> 'defaultChoiceId') is distinct from 'string'
      or not (v_group -> 'choices' @> jsonb_build_array(jsonb_build_object('id', v_group -> 'defaultChoiceId')))
    ) then
      raise exception 'Choose a default from the group.' using errcode = '22023';
    end if;
    if v_group ? 'priceMode' then
      if (v_group ->> 'priceMode') is distinct from 'replace' or v_has_price_group
        or (v_group ->> 'multiple')::boolean or not (v_group ->> 'required')::boolean
        or v_group ? 'follows' then
        raise exception 'Only one required, always-visible single-choice group can set the price.' using errcode = '22023';
      end if;
      v_has_price_group := true;
      if not p_draft and exists (
        select 1 from jsonb_array_elements(v_group -> 'choices') as choices(choice)
        where (choice ->> 'price')::numeric <= 0
      ) then
        raise exception 'Enter positive item prices.' using errcode = '22023';
      end if;
    end if;
    if v_group ? 'follows' then
      if jsonb_typeof(v_group -> 'follows') is distinct from 'object'
        or ((v_group -> 'follows') - 'groupId' - 'rules') <> '{}'::jsonb
        or jsonb_typeof(v_group #> '{follows,groupId}') is distinct from 'string'
        or jsonb_typeof(v_group #> '{follows,rules}') is distinct from 'array'
        or jsonb_array_length(v_group #> '{follows,rules}') > 12 then
        raise exception 'Enter valid follow-up rules.' using errcode = '22023';
      end if;
      v_parent := v_earlier -> (v_group #>> '{follows,groupId}');
      if v_parent is null or (v_parent ->> 'multiple')::boolean then
        raise exception 'A follow-up group must follow an earlier single-choice group.' using errcode = '22023';
      end if;
      if not p_draft and not (v_group #> '{follows,rules}' @> '[{"enabled":true}]'::jsonb) then
        raise exception 'Show the group for at least one earlier choice.' using errcode = '22023';
      end if;
      v_branches := '{}';
      for v_rule in select value from jsonb_array_elements(v_group #> '{follows,rules}') loop
        if jsonb_typeof(v_rule) is distinct from 'object'
          or (v_rule - 'choiceId' - 'enabled' - 'overrides') <> '{}'::jsonb
          or jsonb_typeof(v_rule -> 'choiceId') is distinct from 'string'
          or jsonb_typeof(v_rule -> 'enabled') is distinct from 'boolean'
          or jsonb_typeof(v_rule -> 'overrides') is distinct from 'array'
          or jsonb_array_length(v_rule -> 'overrides') > 12
          or not (v_parent -> 'choices' @> jsonb_build_array(jsonb_build_object('id', v_rule -> 'choiceId')))
          or (v_rule ->> 'choiceId') = any(v_branches) then
          raise exception 'Each follow-up rule needs a different choice from the earlier group.' using errcode = '22023';
        end if;
        v_branches := array_append(v_branches, v_rule ->> 'choiceId');
        v_overridden := '{}';
        v_visible := jsonb_array_length(v_group -> 'choices');
        for v_override in select value from jsonb_array_elements(v_rule -> 'overrides') loop
          if jsonb_typeof(v_override) is distinct from 'object'
            or (v_override - 'choiceId' - 'price') <> '{}'::jsonb
            or jsonb_typeof(v_override -> 'choiceId') is distinct from 'string'
            or coalesce(jsonb_typeof(v_override -> 'price'), '') not in ('string', 'null')
            or not (v_group -> 'choices' @> jsonb_build_array(jsonb_build_object('id', v_override -> 'choiceId')))
            or (v_override ->> 'choiceId') = any(v_overridden) then
            raise exception 'Choose each override from this group only once.' using errcode = '22023';
          end if;
          v_overridden := array_append(v_overridden, v_override ->> 'choiceId');
          v_price := v_override ->> 'price';
          if v_price is null then
            v_visible := v_visible - 1;
          elsif length(v_price) > 16 or (not p_draft and (
            v_price !~ '^[0-9]+(\.[0-9]+)?$' or length(split_part(v_price, '.', 2)) > v_digits
          )) then
            raise exception 'Enter a valid price override.' using errcode = '22023';
          elsif not p_draft and v_price::numeric > 100000 then
            raise exception 'A price override exceeds the limit.' using errcode = '22023';
          end if;
        end loop;
        if not p_draft and (v_rule ->> 'enabled')::boolean and v_visible < greatest(1, v_min) then
          raise exception 'Make enough choices available for each visible follow-up group.' using errcode = '22023';
        end if;
      end loop;
    end if;
    v_earlier := v_earlier || jsonb_build_object(v_group ->> 'id', v_group);
  end loop;
  return p_details;
end;
$$;
revoke all on function private.validate_business_menu_details(jsonb, text, boolean) from public, anon, authenticated;

commit;
