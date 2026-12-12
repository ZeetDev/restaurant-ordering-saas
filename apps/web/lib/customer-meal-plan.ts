import { customerCartPricing } from "../data/static/customer-cart";
import type { CustomerMenuData, MenuItem } from "../data/static/customer-menu";

import { orderPricing } from "./order-pricing";

type MealPlanLine = { item: MenuItem; quantity: number };
export type CustomerMealPlan = { lines: MealPlanLine[]; total: number };

type MealPlanInput = {
  diners: number;
  perDiner: number;
  vegetarian: boolean;
  mild: boolean;
  cart: Record<string, number>;
  itemInstructions: Record<string, string>;
};

const sideCategories = ["small-plates", "drinks", "desserts"];

export function suggestCustomerMeals(
  menu: CustomerMenuData,
  { diners, perDiner, vegetarian, mild, cart, itemInstructions }: MealPlanInput,
): CustomerMealPlan[] {
  const categories = new Set(menu.categories.map(({ id }) => id));
  const eligible = menu.items
    .filter(
      (item) =>
        item.available &&
        item.visible !== false &&
        item.categoryIds.some((id) => categories.has(id)) &&
        !item.optionGroups?.length &&
        (!vegetarian || item.dietaryLabel === "Vegetarian") &&
        (!mild || item.spiceLabel === "Mild") &&
        !itemInstructions[item.id]?.trim(),
    )
    .sort((a, b) => a.price - b.price || a.name.localeCompare(b.name));
  const fitsQuantity = (item: MenuItem, quantity: number) =>
    (cart[item.id] ?? 0) + quantity <= customerCartPricing.maximumItemQuantity;
  const starterQuantity = Math.ceil(diners / 3);
  const base = eligible.filter(
    (item) =>
      fitsQuantity(item, diners) &&
      item.categoryIds.some((id) => id !== "popular" && !sideCategories.includes(id)),
  );
  // Limit each optional course to the best-priced candidates. Menus can have
  // many dishes, but the sheet only needs a few complete, distinct suggestions.
  const starters = eligible
    .filter(
      (item) => fitsQuantity(item, starterQuantity) && item.categoryIds.includes("small-plates"),
    )
    .slice(0, 4);
  const extras = eligible
    .filter(
      (item) =>
        fitsQuantity(item, diners) &&
        item.categoryIds.some((id) => id === "drinks" || id === "desserts"),
    )
    .slice(0, 4);

  const budget = diners * perDiner;
  const candidates: CustomerMealPlan[] = [];
  for (const main of base) {
    for (const starter of [undefined, ...starters]) {
      for (const extra of [undefined, ...extras]) {
        const lines: MealPlanLine[] = [{ item: main, quantity: diners }];
        if (starter) lines.push({ item: starter, quantity: starterQuantity });
        if (extra) lines.push({ item: extra, quantity: diners });
        if (new Set(lines.map(({ item }) => item.id)).size !== lines.length) continue;
        const subtotal = lines.reduce((sum, { item, quantity }) => sum + item.price * quantity, 0);
        const { total } = orderPricing(subtotal, menu.billing);
        if (total <= budget) candidates.push({ lines, total });
      }
    }
  }

  const ranked = candidates.sort((a, b) => b.lines.length - a.lines.length || a.total - b.total);
  const seenMains = new Set<string>();
  const distinct = ranked.filter(({ lines }) => {
    const id = lines[0]!.item.id;
    if (seenMains.has(id)) return false;
    seenMains.add(id);
    return true;
  });
  // Prefer variety without trading a full meal for a main alone.
  const complete = distinct.filter((plan) => plan.lines.length === ranked[0]?.lines.length);
  return (complete.length > 1 ? complete : ranked).slice(0, 3);
}
