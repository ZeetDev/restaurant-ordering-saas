import { customerDesignPreview } from "@/data/static/customer-design-preview";

import type { Checkout, CustomerOrder } from "./customer-checkout";

/** Local design preview. Replace with visit-scoped APIs, server pricing,
 * idempotency keys, provider webhooks, and cashier-confirmed payment.
 * Never trust a client redirect as proof of payment. */
export const checkoutPreview = customerDesignPreview || process.env.NODE_ENV !== "production";

function assertAvailable() {
  // DESIGN PHASE: live availability guards are suspended, not removed.
  if (customerDesignPreview) return;
  if (!checkoutPreview)
    throw new Error(
      "Online ordering isn’t connected yet. Please ask your table team to place this order.",
    );
  if (!navigator.onLine)
    throw new Error("You’re offline. Your order is saved. Reconnect and try again.");
}

const pause = () =>
  customerDesignPreview
    ? Promise.resolve()
    : new Promise<void>((resolve) => window.setTimeout(resolve, 650));

export const customerCheckoutAdapter = {
  async startPayment(checkout: Checkout, selection: { app: string; upiId?: string }) {
    assertAvailable();
    if (!selection.app || (selection.app === "upi-id" && !selection.upiId))
      throw new Error("Choose a UPI method before continuing.");
    if (checkout.paymentStatus === "paid" || checkout.paymentStatus === "pending") {
      throw new Error("A payment already exists. Check its status before trying again.");
    }
    await pause();
    assertAvailable();
    return {
      paymentStatus: "pending" as const,
      paymentReference: `UPI-${checkout.id.slice(0, 8).toUpperCase()}`,
      paymentStartedAt: Date.now(),
    };
  },
  async checkPayment(checkout: Checkout) {
    if (customerDesignPreview) return { paymentStatus: "paid" as const };
    assertAvailable();
    await pause();
    assertAvailable();
    if (!checkout.paymentReference || !checkout.paymentStartedAt)
      throw new Error("We couldn’t find this payment. Please ask staff for help.");
    return {
      paymentStatus:
        Date.now() - checkout.paymentStartedAt >= 3500 ? ("paid" as const) : ("pending" as const),
    };
  },
  async createCounterToken(checkout: Checkout) {
    assertAvailable();
    await pause();
    assertAvailable();
    return {
      counterToken:
        checkout.counterToken ?? `A${checkout.id.replace(/\D/g, "").slice(0, 3).padEnd(3, "0")}`,
      paymentStatus: "pending" as const,
    };
  },
  async checkCounter() {
    if (customerDesignPreview) return { paymentStatus: "paid" as const };
    assertAvailable();
    await pause();
    assertAvailable();
    // Only a server/cashier response may return "paid". The guest cannot
    // confirm their own payment; the local preview intentionally stays pending.
    return { paymentStatus: "pending" as const };
  },
  async checkOrder(order: CustomerOrder): Promise<CustomerOrder> {
    if (customerDesignPreview)
      return {
        ...order,
        status:
          order.status === "awaiting-staff"
            ? "preparing"
            : order.status === "preparing"
              ? "served"
              : order.status,
      };
    assertAvailable();
    await pause();
    assertAvailable();
    // The preview never invents staff acceptance or preparation updates.
    return order;
  },
  async submitOrder(checkout: Checkout): Promise<CustomerOrder> {
    assertAvailable();
    if (checkout.method !== "later" && checkout.paymentStatus !== "paid")
      throw new Error("Payment must be confirmed before this order can be sent.");
    await pause();
    assertAvailable();
    return {
      ...checkout,
      orderId: `R-${checkout.id.slice(0, 6).toUpperCase()}`,
      submittedAt: Date.now(),
      // Counter fixtures mirror cashier acceptance; real orders still await staff.
      status:
        customerDesignPreview && checkout.method === "counter" ? "preparing" : "awaiting-staff",
    };
  },
};
