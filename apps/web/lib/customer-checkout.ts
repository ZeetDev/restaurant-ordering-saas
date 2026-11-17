import { customerCartPricing } from "@/data/static/customer-cart";
import type { CustomerMenuData } from "@/data/static/customer-menu";

import type { AdminBillingSettings } from "../data/static/admin-records";

import { resolveMenuItem } from "./menu-options";
import { orderPricing } from "./order-pricing";

export type PaymentMethod = "later" | "upi" | "counter";
export type PaymentStatus = "idle" | "pending" | "paid" | "failed" | "canceled";
export type OrderStatus =
  "awaiting-staff" | "accepted" | "preparing" | "ready" | "picked-up" | "served" | "rejected";
export type CheckoutDetails = { instructions: string; needsCutlery: boolean };
export type CheckoutLine = {
  baseItemId?: string;
  selectedOptions?: { group: string; name: string; price: number }[];
  id: string;
  name: string;
  image: string;
  imageAlt: string;
  price: number;
  quantity: number;
  instructions: string;
};
export type Checkout = CheckoutDetails & {
  visitId?: string;
  tableNumber?: number;
  id: string;
  restaurantSlug: string;
  restaurantName: string;
  tableLabel: string;
  lines: CheckoutLine[];
  fingerprint: string;
  itemCount: number;
  subtotal: number;
  serviceFee: number;
  taxes: number;
  total: number;
  roundOff?: number;
  billingSettings?: AdminBillingSettings;
  method: PaymentMethod;
  upiApp: string;
  paymentStatus: PaymentStatus;
  paymentReference?: string;
  paymentStartedAt?: number;
  counterToken?: string;
  orderId?: string;
};
export type CustomerOrder = Checkout & {
  source?: "Customer QR" | "Floor staff" | "Cashier";
  revision?: number;
  settlementMethod?: "Cash" | "UPI" | "Other";
  orderId: string;
  submittedAt: number;
  status: OrderStatus;
  rejectionReason?: string;
  refundStatus?: "pending" | "refunded";
};

export function customerOrderPaymentLabel(order: CustomerOrder) {
  if (order.refundStatus === "refunded") return "Refunded";
  if (order.refundStatus === "pending") return "Refund pending";
  if (order.paymentStatus === "paid") {
    if (order.settlementMethod) return `Paid · ${order.settlementMethod}`;
    if (order.method === "counter") return "Paid at counter";
    return order.method === "upi" ? "Paid · UPI" : "Paid";
  }
  return order.status === "rejected" || order.status === "awaiting-staff"
    ? "Not charged"
    : "Pay after meal";
}

export function cartFingerprint(
  cart: Record<string, number>,
  instructions: Record<string, string>,
  details: CheckoutDetails,
) {
  return JSON.stringify({
    items: Object.entries(cart)
      .filter(([, quantity]) => quantity > 0)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([id, quantity]) => [id, quantity, instructions[id] ?? ""]),
    ...details,
  });
}

export function createCheckout(
  data: CustomerMenuData,
  restaurantSlug: string,
  cart: Record<string, number>,
  itemInstructions: Record<string, string>,
  details: CheckoutDetails,
): Checkout {
  const entries = Object.entries(cart).filter(([, quantity]) => quantity > 0);
  if (!entries.length) throw new Error("Your cart is empty. Add a dish before continuing.");
  const lines = entries.map(([id, quantity]): CheckoutLine => {
    const item = resolveMenuItem(data, id);
    if (!item || !item.available)
      throw new Error("A dish is no longer available. Review your cart before continuing.");
    if (
      !Number.isInteger(quantity) ||
      quantity < 1 ||
      quantity > customerCartPricing.maximumItemQuantity
    ) {
      throw new Error(
        `Choose between 1 and ${customerCartPricing.maximumItemQuantity} of each dish before continuing.`,
      );
    }
    return {
      id,
      baseItemId: item.baseItemId,
      selectedOptions: item.selectedOptions,
      name: item.name,
      image: item.image,
      imageAlt: item.imageAlt,
      price: item.price,
      quantity,
      instructions: item.allowInstructions === false ? "" : (itemInstructions[id] ?? ""),
    };
  });
  const subtotal = lines.reduce((sum, line) => sum + line.price * line.quantity, 0);
  const pricing = orderPricing(subtotal, data.billing);
  return {
    ...details,
    id: crypto.randomUUID(),
    restaurantSlug,
    restaurantName: data.restaurant.name,
    tableLabel: data.restaurant.tableLabel,
    lines,
    fingerprint: cartFingerprint(cart, itemInstructions, details),
    itemCount: lines.reduce((sum, line) => sum + line.quantity, 0),
    ...pricing,
    ...(data.billing ? { billingSettings: structuredClone(data.billing) } : {}),
    method:
      !data.billing || data.billing.guestMethods.later
        ? "later"
        : data.billing.guestMethods.counter
          ? "counter"
          : "upi",
    upiApp: "google-pay",
    paymentStatus: "idle",
  };
}

export function validateCheckout(checkout: Checkout, data: CustomerMenuData) {
  for (const line of checkout.lines) {
    const item = resolveMenuItem(data, line.id);
    if (!item?.available || item.price !== line.price) {
      throw new Error(
        "Your cart needs another look. A price or availability has changed. No order was sent.",
      );
    }
  }
}
