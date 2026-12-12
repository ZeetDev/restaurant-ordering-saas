import type { CustomerMenuData, MenuItem } from "../data/static/customer-menu";
import {
  customerMenuBatchSize,
  type customerMenuDietaryOptions,
  type customerMenuGroupOptions,
  type customerMenuSortOptions,
} from "../data/static/customer-menu-controls";

export type CustomerMenuFilters = {
  categories: string[];
  dietary: (typeof customerMenuDietaryOptions)[number]["value"];
  availableOnly: boolean;
  spices: MenuItem["spiceLabel"][];
  price: readonly [number, number] | null;
  sort: (typeof customerMenuSortOptions)[number]["value"];
  group: (typeof customerMenuGroupOptions)[number]["value"];
};

export type CustomerMenuBrowse = CustomerMenuFilters & {
  query: string;
  view: "photos" | "compact";
  limit: number;
};

export const defaultCustomerMenuFilters: CustomerMenuFilters = {
  categories: [],
  dietary: "all",
  availableOnly: false,
  spices: [],
  price: null,
  sort: "menu",
  group: "category",
};

export const defaultCustomerMenuBrowse: CustomerMenuBrowse = {
  ...defaultCustomerMenuFilters,
  query: "",
  view: "photos",
  limit: customerMenuBatchSize,
};

export const customerDishPrice = (item: MenuItem) => item.basePrice ?? item.price;

export function customerMenuPriceMaximum(data: CustomerMenuData) {
  return Math.max(
    1,
    ...data.items
      .filter((item) => item.visible !== false)
      .map(customerDishPrice)
      .map(Math.ceil),
  );
}

export function customerMenuResults(
  data: CustomerMenuData,
  filters: CustomerMenuFilters & { query: string },
) {
  const terms = filters.query.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
  const categories = new Map(data.categories.map(({ id, label }) => [id, label]));
  const results = data.items.filter((item) => {
    if (item.visible === false) return false;
    if (
      filters.categories.length &&
      !filters.categories.some((id) => item.categoryIds.includes(id))
    )
      return false;
    if (filters.dietary !== "all" && item.dietaryLabel !== filters.dietary) return false;
    if (filters.availableOnly && !item.available) return false;
    if (filters.spices.length && !filters.spices.includes(item.spiceLabel)) return false;
    const price = customerDishPrice(item);
    if (filters.price && (price < filters.price[0] || price > filters.price[1])) return false;
    const text = [
      item.name,
      item.description,
      item.fullDescription,
      item.dietaryLabel,
      item.spiceLabel,
      ...item.tags,
      ...item.categoryIds.map((id) => categories.get(id) ?? ""),
    ]
      .join(" ")
      .toLocaleLowerCase();
    return terms.every((term) => text.includes(term));
  });
  if (filters.sort === "name") results.sort((a, b) => a.name.localeCompare(b.name));
  if (filters.sort === "price-asc")
    results.sort((a, b) => customerDishPrice(a) - customerDishPrice(b));
  if (filters.sort === "price-desc")
    results.sort((a, b) => customerDishPrice(b) - customerDishPrice(a));
  return results;
}

export type CustomerMenuSection = { id: string; heading: string; items: MenuItem[] };

/** Each dish appears once, even with several categories or an uncategorized menu item. */
export function customerMenuSections(
  data: CustomerMenuData,
  items: MenuItem[],
  group: CustomerMenuFilters["group"],
): CustomerMenuSection[] {
  if (!items.length) return [];
  if (group === "none") return [{ id: "all", heading: "Dishes", items }];
  if (group === "dietary")
    return ["Vegetarian", "Non-vegetarian"]
      .map((heading) => ({
        id: heading,
        heading,
        items: items.filter((item) => item.dietaryLabel === heading),
      }))
      .filter((section) => section.items.length);
  const categories = new Set(data.categories.map(({ id }) => id));
  const uncategorized = Symbol();
  const grouped = new Map<string | symbol, MenuItem[]>();
  for (const item of items) {
    const id =
      item.categoryIds.find((id) => id !== "popular" && categories.has(id)) ??
      item.categoryIds.find((id) => categories.has(id)) ??
      uncategorized;
    const section = grouped.get(id) ?? [];
    section.push(item);
    grouped.set(id, section);
  }
  return [
    ...data.categories.map(({ id, label }) => ({
      id: `category:${id}`,
      heading: label,
      items: grouped.get(id) ?? [],
    })),
    { id: "uncategorized", heading: "More dishes", items: grouped.get(uncategorized) ?? [] },
  ].filter((section) => section.items.length);
}

export function limitCustomerMenuSections(sections: CustomerMenuSection[], limit: number) {
  let remaining = Math.max(0, limit);
  return sections
    .map((section) => {
      const items = section.items.slice(0, remaining);
      remaining -= items.length;
      return { ...section, items };
    })
    .filter((section) => section.items.length);
}
