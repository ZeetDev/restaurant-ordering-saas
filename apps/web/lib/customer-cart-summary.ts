import type { MenuItem } from "@/data/static/customer-menu";

import type { AdminBillingSettings } from "../data/static/admin-records";
import { customerCartPricing } from "../data/static/customer-cart";

import { orderPricing } from "./order-pricing";

export function adjustCustomerCartQuantity(
  cart: Record<string, number>,
  itemId: string,
  delta: 1 | -1,
) {
  const quantity = Math.min(
    customerCartPricing.maximumItemQuantity,
    Math.max(0, (cart[itemId] ?? 0) + delta),
  );
  const next = { ...cart };
  if (quantity === 0) delete next[itemId];
  else next[itemId] = quantity;
  return next;
}

/** One pricing calculation for cart review and the final order step. */
export function getCustomerCartSummary(
  items: MenuItem[],
  cart: Record<string, number>,
  billing?: AdminBillingSettings,
) {
  const selected = items.filter((item) => (cart[item.id] ?? 0) > 0);
  const available = selected.filter((item) => item.available);
  const itemCount = available.reduce((total, item) => total + (cart[item.id] ?? 0), 0);
  const subtotal = available.reduce((total, item) => total + item.price * (cart[item.id] ?? 0), 0);
  return {
    itemCount,
    ...orderPricing(subtotal, billing),
    hasUnavailableItems: selected.some((item) => !item.available),
  };
}

export type CustomerCartPreview = {
  id: string;
  name: string;
  image: string;
  imageAlt: string;
};

/** Compact dish previews for the guest cart dock (thumbs + overflow). */
export function getCustomerCartPreviews(
  items: MenuItem[],
  cart: Record<string, number>,
  limit = 2,
) {
  const selected = items.filter((item) => item.available && (cart[item.id] ?? 0) > 0);
  return {
    previews: selected.slice(0, limit).map((item) => ({
      id: item.id,
      name: item.name,
      image: item.image,
      imageAlt: item.imageAlt,
    })),
    overflow: Math.max(0, selected.length - limit),
  };
}
