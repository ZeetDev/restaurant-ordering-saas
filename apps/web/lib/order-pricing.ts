import type { AdminBillingSettings } from "../data/static/admin-records";
// @ts-expect-error Native Node tests load TypeScript source directly.
import { customerCartPricing } from "../data/static/customer-cart.ts";

export function orderTaxLabel(settings?: Pick<AdminBillingSettings, "taxPercent">) {
  const percent = Number(settings?.taxPercent ?? customerCartPricing.taxRate * 100);
  return `Taxes (${percent}%)`;
}

/** Preview pricing shared by guest checkout and staff-assisted orders. */
export function orderPricing(subtotal: number, settings?: AdminBillingSettings) {
  const serviceFee =
    subtotal > 0
      ? settings
        ? Math.round(
            (settings.chargeMode === "percent" ? subtotal / 100 : 1) *
              Number(settings.serviceFee) *
              100,
          ) / 100
        : customerCartPricing.serviceFee
      : 0;
  const taxes = settings
    ? Math.round(subtotal * Number(settings.taxPercent)) / 100
    : Math.round(subtotal * customerCartPricing.taxRate);
  const raw = Math.round((subtotal + serviceFee + taxes) * 100) / 100;
  const total = settings?.roundOff ? Math.round(raw) : raw;
  return { subtotal, serviceFee, taxes, roundOff: Math.round((total - raw) * 100) / 100, total };
}

export function isBillableOrder(order: { status: string }) {
  return order.status !== "New" && order.status !== "Rejected";
}

export function billableOrderTotal(orders: readonly { status: string; total: number }[]) {
  return orders.filter(isBillableOrder).reduce((total, order) => total + order.total, 0);
}
