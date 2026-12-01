import { type BusinessMenuItem, changeMenuCategory } from "./business-setup";
import type { ManualSetup } from "./manual-setup-preview";

export const manualMenuSortOptions = [
  { value: "menu", label: "Menu order" },
  { value: "name-asc", label: "Name A–Z" },
  { value: "name-desc", label: "Name Z–A" },
  { value: "price-asc", label: "Price low to high" },
  { value: "price-desc", label: "Price high to low" },
] as const;

export const manualMenuStatusOptions = [
  { value: "all", label: "All statuses" },
  { value: "available", label: "Available to order" },
  { value: "sold-out", label: "Sold out" },
  { value: "hidden", label: "Hidden from guests" },
] as const;

export type ManualMenuSort = (typeof manualMenuSortOptions)[number]["value"];
export type ManualMenuStatus = (typeof manualMenuStatusOptions)[number]["value"];

export function manualMenuItemStatus(item: BusinessMenuItem): Exclude<ManualMenuStatus, "all"> {
  if (!item.details.visible) return "hidden";
  return item.details.available ? "available" : "sold-out";
}

export const manualMenuStatusLabels = {
  available: "Available to order",
  "sold-out": "Sold out",
  hidden: "Hidden from guests",
} as const;

export function manualMenuCategories({ menu, menuCategoryOrder }: ManualSetup) {
  return [
    ...new Set([
      ...menuCategoryOrder,
      ...menu.flatMap(({ category, details }) => [category, ...details.categories]),
    ]),
  ];
}

export function manualMenuResults(
  items: BusinessMenuItem[],
  {
    query,
    category,
    status,
    sort,
  }: {
    query: string;
    category: string | null;
    status: ManualMenuStatus;
    sort: ManualMenuSort;
  },
) {
  const terms = query.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
  const visible = items.filter((item) => {
    const { details } = item;
    if (category && item.category !== category && !details.categories.includes(category))
      return false;
    if (status !== "all" && manualMenuItemStatus(item) !== status) return false;
    const text = [
      item.name,
      item.category,
      ...details.categories,
      details.shortDescription,
      details.fullDescription,
      details.dietaryLabel,
      details.spiceLabel,
      details.customerLabel,
      ...details.tags,
    ]
      .join(" ")
      .toLocaleLowerCase();
    return terms.every((term) => text.includes(term));
  });

  switch (sort) {
    case "name-asc":
      return visible.sort((a, b) => a.name.localeCompare(b.name));
    case "name-desc":
      return visible.sort((a, b) => b.name.localeCompare(a.name));
    case "price-asc":
      return visible.sort((a, b) => a.price - b.price);
    case "price-desc":
      return visible.sort((a, b) => b.price - a.price);
    default:
      return visible;
  }
}

export function manualMenuGroups(items: BusinessMenuItem[], categoryOrder: string[]) {
  const groups = new Map<string, BusinessMenuItem[]>();
  for (const category of categoryOrder) groups.set(category, []);
  for (const item of items) {
    const group = groups.get(item.category);
    if (group) group.push(item);
    else groups.set(item.category, [item]);
  }
  const positions = new Map(categoryOrder.map((category, index) => [category, index]));
  return [...groups.entries()]
    .filter(([, group]) => group.length)
    .sort(
      ([a], [b]) =>
        (positions.get(a) ?? categoryOrder.length) - (positions.get(b) ?? categoryOrder.length) ||
        a.localeCompare(b),
    );
}

/** Apply the order of the displayed subset to its existing slots in storage. */
export function reorderManualMenu(menu: BusinessMenuItem[], displayedOrder: readonly string[]) {
  const byId = new Map(menu.map((item) => [item.id, item]));
  const reordered = new Set(displayedOrder);
  if (reordered.size !== displayedOrder.length || displayedOrder.some((id) => !byId.has(id)))
    return menu;
  let slot = 0;
  return menu.map((item) => (reordered.has(item.id) ? byId.get(displayedOrder[slot++]!)! : item));
}

export type ManualMenuEdit = { available: boolean } | { visible: boolean } | { category: string };

export function editManualMenuItems(
  value: ManualSetup,
  itemIds: ReadonlySet<string>,
  edit: ManualMenuEdit,
): ManualSetup {
  function apply<T extends ManualSetup["menuDraft"] | BusinessMenuItem>(item: T): T {
    if ("category" in edit) {
      if (item.category === edit.category) return item;
      if (!item.category) return { ...item, category: edit.category };
      return changeMenuCategory(item, { order: [], from: item.category, to: edit.category });
    }
    return { ...item, details: { ...item.details, ...edit } };
  }

  return {
    ...value,
    menu: value.menu.map((item) => (itemIds.has(item.id) ? apply(item) : item)),
    menuDraft:
      value.editingId && itemIds.has(value.editingId) ? apply(value.menuDraft) : value.menuDraft,
  };
}
