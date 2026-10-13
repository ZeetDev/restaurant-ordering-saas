import { customerCartPricing } from "@/data/static/customer-cart";
import type { MenuItem } from "@/data/static/customer-menu";

/** One pricing calculation for cart review and the final order step. */
export function getCustomerCartSummary(items: MenuItem[], cart: Record<string, number>) {
  const selected = items.filter((item) => (cart[item.id] ?? 0) > 0);
  const available = selected.filter((item) => item.available);
  const itemCount = available.reduce((total, item) => total + (cart[item.id] ?? 0), 0);
  const subtotal = available.reduce((total, item) => total + item.price * (cart[item.id] ?? 0), 0);
  const serviceFee = subtotal > 0 ? customerCartPricing.serviceFee : 0;
  const taxes = Math.round(subtotal * customerCartPricing.taxRate);
  return {
    itemCount,
    subtotal,
    serviceFee,
    taxes,
    total: subtotal + serviceFee + taxes,
    hasUnavailableItems: selected.some((item) => !item.available),
  };
}
