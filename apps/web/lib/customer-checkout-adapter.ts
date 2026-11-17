import { customerDesignPreview } from "@/data/static/customer-design-preview";

import { customerPreviewContext, isConnectedCustomerPreview } from "./customer-cart";
import type { Checkout, CustomerOrder } from "./customer-checkout";
import { restaurantPreview } from "./restaurant-preview";
import { customerVisitOrders } from "./restaurant-preview-model";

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
    if (isConnectedCustomerPreview(checkout.restaurantSlug)) {
      const context = customerPreviewContext(checkout.restaurantSlug);
      if (!checkout.visitId || checkout.visitId !== context.visitId)
        throw new Error("This checkout belongs to another visit.");
      restaurantPreview.dispatch({
        type: "checkoutPending",
        checkoutId: checkout.id,
        visitId: context.visitId,
        checkout: {
          ...checkout,
          paymentStatus: "pending",
          paymentReference: `UPI-${checkout.id.slice(0, 8).toUpperCase()}`,
          paymentStartedAt: Date.now(),
        },
      });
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
    if (isConnectedCustomerPreview(checkout.restaurantSlug)) {
      restaurantPreview.refresh();
      const existing = customerVisitOrders(
        restaurantPreview.getSnapshot(),
        checkout.visitId ?? "",
        checkout.restaurantSlug,
      ).find((order) => order.id === checkout.id);
      if (existing) return { paymentStatus: existing.paymentStatus };
      if (restaurantPreview.getSnapshot().canceledCheckouts[checkout.id])
        return { paymentStatus: "canceled" as const };
      restaurantPreview.dispatch({
        type: "checkoutPayment",
        checkoutId: checkout.id,
        visitId: checkout.visitId ?? "",
        paymentStatus: "paid",
      });
      return { paymentStatus: "paid" as const };
    }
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
    if (isConnectedCustomerPreview(checkout.restaurantSlug)) {
      const snapshot = restaurantPreview.getSnapshot();
      const existing = snapshot.tokens.find(
        (token) => (token as typeof token & { checkout?: Checkout }).checkout?.id === checkout.id,
      );
      if (existing && snapshot.cashier.tokenCancellations[existing.id])
        throw new Error(
          "This counter token was canceled. Review your items and create a new request.",
        );
      const tokenId = existing?.id ?? `A${checkout.id.replaceAll("-", "").toUpperCase()}`;
      restaurantPreview.dispatch({ type: "token", checkout, tokenId });
      return { counterToken: tokenId, paymentStatus: "pending" as const };
    }
    await pause();
    assertAvailable();
    return {
      counterToken:
        checkout.counterToken ?? `A${checkout.id.replace(/\D/g, "").slice(0, 3).padEnd(3, "0")}`,
      paymentStatus: "pending" as const,
    };
  },
  async checkCounter(checkout?: Checkout) {
    if (checkout && isConnectedCustomerPreview(checkout.restaurantSlug)) {
      if (restaurantPreview.getSnapshot().cashier.tokenCancellations[checkout.counterToken ?? ""])
        return { paymentStatus: "canceled" as const };
      const result =
        restaurantPreview.getSnapshot().cashier.tokenResults[checkout.counterToken ?? ""];
      return {
        paymentStatus: result?.status === "sent" ? ("paid" as const) : ("pending" as const),
      };
    }
    if (customerDesignPreview) return { paymentStatus: "paid" as const };
    assertAvailable();
    await pause();
    assertAvailable();
    // Only a server/cashier response may return "paid". The guest cannot
    // confirm their own payment; the local preview intentionally stays pending.
    return { paymentStatus: "pending" as const };
  },
  async checkOrder(order: CustomerOrder): Promise<CustomerOrder> {
    if (isConnectedCustomerPreview(order.restaurantSlug)) {
      return (
        customerVisitOrders(
          restaurantPreview.getSnapshot(),
          order.visitId ?? "",
          order.restaurantSlug,
        ).find((candidate) => candidate.orderId === order.orderId) ?? order
      );
    }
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
    if (isConnectedCustomerPreview(checkout.restaurantSlug)) {
      const context = customerPreviewContext(checkout.restaurantSlug);
      if (!checkout.visitId || checkout.visitId !== context.visitId)
        throw new Error("This checkout belongs to another visit. Review your current cart.");
      const existing = customerVisitOrders(
        restaurantPreview.getSnapshot(),
        context.visitId,
        checkout.restaurantSlug,
      ).find(
        (order) =>
          order.id === checkout.id ||
          (order.counterToken && order.counterToken === checkout.counterToken),
      );
      if (existing) return existing;
      if (checkout.method === "counter")
        throw new Error("Wait for cashier to confirm this token. Cashier creates the order once.");
      if (checkout.method !== "later" && checkout.paymentStatus !== "paid")
        throw new Error("Payment must be confirmed before this order can be sent.");
      const order: CustomerOrder = {
        ...checkout,
        orderId: `R-${checkout.id}`,
        submittedAt: Date.now(),
        status: "preparing",
      };
      restaurantPreview.dispatch({ type: "order", order });
      return customerVisitOrders(
        restaurantPreview.getSnapshot(),
        context.visitId,
        checkout.restaurantSlug,
      ).find((entry) => entry.id === checkout.id)!;
    }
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
