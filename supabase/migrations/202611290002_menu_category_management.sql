alter table public.restaurants
  add column menu_category_order text[] not null default '{}';

-- Apply the same category change to saved items and unfinished onboarding drafts.
create function private.replace_business_menu_category(
  p_item jsonb, p_from text, p_to text
) returns jsonb language sql immutable set search_path = '' as $$
  with category as (
    select case when p_item ->> 'category' = p_from
      then coalesce(p_to, 'Uncategorized') else p_item ->> 'category' end as name
    where p_item ->> 'category' = p_from
       or coalesce(p_item #> '{details,categories}', '[]'::jsonb) ? p_from
  ), candidates as (
    select name, 0 as position from category where name <> ''
    union all
    select case when value = p_from then p_to else value end, ordinality
    from jsonb_array_elements_text(coalesce(p_item #> '{details,categories}', '[]'::jsonb))
      with ordinality as entries(value, ordinality)
  ), unique_categories as (
    select distinct on (lower(name)) name, position
    from candidates where name is not null
    order by lower(name), position
  )
  select coalesce((
    select jsonb_set(
      jsonb_set(p_item, '{category}', to_jsonb(category.name)),
      '{details}', coalesce(p_item -> 'details', '{}'::jsonb) || jsonb_build_object(
        'categories', coalesce((select jsonb_agg(name order by position) from (
          select name, position from unique_categories order by position limit 5
        ) as ordered), '[]'::jsonb)
      )
    ) from category
  ), p_item)
$$;

revoke all on function private.replace_business_menu_category(jsonb, text, text) from public, anon, authenticated;

create function public.save_business_menu_categories(
  p_restaurant_id uuid, p_expected_version integer, p_order text[], p_from text, p_to text
) returns void language plpgsql security definer set search_path = '' as $$
declare v_draft jsonb; v_workspace public.restaurants;
begin
  v_workspace := private.lock_owned_workspace(p_restaurant_id, p_expected_version);
  if p_order is null or cardinality(p_order) > 1200
    or exists (select 1 from unnest(p_order) as categories(name)
      where name is null or name <> btrim(name) or length(name) not between 1 and 60)
    or cardinality(p_order) <> (select count(distinct name) from unnest(p_order) as categories(name))
    or (p_from is not null and length(p_from) not between 1 and 60)
    or (p_to is not null and (p_from is null or length(p_to) not between 1 and 60 or p_to <> btrim(p_to))) then
    raise exception 'Choose valid category names and order.' using errcode = '22023';
  end if;

  v_draft := v_workspace.setup_draft;
  if p_from is not null then
    with replacements as (
      select id, private.replace_business_menu_category(
        jsonb_build_object('category', category, 'details', details), p_from, p_to
      ) as item
      from public.restaurant_menu_items
      where restaurant_id = p_restaurant_id
        and (category = p_from or coalesce(details -> 'categories', '[]'::jsonb) ? p_from)
    )
    update public.restaurant_menu_items as existing
    set category = replacements.item ->> 'category', details = replacements.item -> 'details'
    from replacements
    where existing.id = replacements.id and existing.restaurant_id = p_restaurant_id;

    if v_draft ? 'menuDraft' then
      v_draft := jsonb_set(v_draft, '{menuDraft}',
        private.replace_business_menu_category(v_draft -> 'menuDraft', p_from, p_to));
    end if;
  end if;
  update public.restaurants
  set menu_category_order = p_order, setup_draft = v_draft,
      version = version + 1, updated_at = now()
  where id = p_restaurant_id;
end;
$$;

revoke all on function public.save_business_menu_categories(uuid, integer, text[], text, text) from public, anon, authenticated;
grant execute on function public.save_business_menu_categories(uuid, integer, text[], text, text) to authenticated;
