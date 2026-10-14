"use client";

import { useCallback, useEffect, useSyncExternalStore } from "react";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import { customerDesignCart, customerDesignPreview } from "@/data/static/customer-design-preview";
import { customerMenu } from "@/data/static/customer-menu";

import type { Checkout, CheckoutDetails, CustomerOrder } from "./customer-checkout";
import { createCheckout } from "./customer-checkout";
import {
  type CustomerVisit,
  type CustomerVisitStatus,
  defaultCustomerVisit,
} from "./customer-visit";

type Cart = Record<string, number>;
const emptyCart: Cart = {};
const emptyOrders: CustomerOrder[] = [];
const defaultDetails: CheckoutDetails = { instructions: "", needsCutlery: false };
type CustomerCartState = {
  carts: Record<string, Cart>;
  itemInstructions: Record<string, Record<string, string>>;
  checkoutDetails: Record<string, CheckoutDetails>;
  checkouts: Record<string, Checkout>;
  orders: Record<string, CustomerOrder[]>;
  visits: Record<string, CustomerVisit>;
  setCheckoutDetails: (slug: string, update: Partial<CheckoutDetails>) => void;
  saveCheckout: (checkout: Checkout) => void;
  updateCheckout: (slug: string, update: Partial<Checkout>) => void;
  completeCheckout: (slug: string, order: CustomerOrder) => void;
  updateOrder: (slug: string, order: CustomerOrder) => void;
  updateVisit: (slug: string, update: Partial<CustomerVisit>) => void;
  setItemInstructions: (restaurantSlug: string, itemId: string, instructions: string) => void;
  setCart: (restaurantSlug: string, update: (cart: Cart) => Cart) => void;
};

const useCustomerCartStore = create<CustomerCartState>()(
  persist(
    (set) => ({
      carts: {},
      itemInstructions: {},
      checkoutDetails: {},
      checkouts: {},
      orders: {},
      visits: {},
      updateVisit: (slug, update) =>
        set((state) => ({
          visits: {
            ...state.visits,
            [slug]: { ...defaultCustomerVisit, ...state.visits[slug], ...update },
          },
        })),
      updateOrder: (slug, order) =>
        set((state) => ({
          orders: {
            ...state.orders,
            [slug]: (state.orders[slug] ?? emptyOrders).map((existing) =>
              existing.id === order.id ? order : existing,
            ),
          },
        })),
      setCheckoutDetails: (slug, update) =>
        set((state) => ({
          checkoutDetails: {
            ...state.checkoutDetails,
            [slug]: { ...defaultDetails, ...state.checkoutDetails[slug], ...update },
          },
        })),
      saveCheckout: (checkout) =>
        set((state) => ({
          checkouts: { ...state.checkouts, [checkout.restaurantSlug]: checkout },
        })),
      updateCheckout: (slug, update) =>
        set((state) => {
          const checkout = state.checkouts[slug];
          return checkout
            ? { checkouts: { ...state.checkouts, [slug]: { ...checkout, ...update } } }
            : state;
        }),
      completeCheckout: (slug, order) =>
        set((state) => {
          const existingOrders = state.orders[slug] ?? emptyOrders;
          if (existingOrders.some((existing) => existing.id === order.id)) return state;
          // Remove only submitted quantities. New additions remain in the cart.
          const cart = { ...state.carts[slug] };
          for (const line of order.lines) {
            const remaining = Math.max(0, (cart[line.id] ?? 0) - line.quantity);
            if (remaining) cart[line.id] = remaining;
            else delete cart[line.id];
          }
          return {
            orders: { ...state.orders, [slug]: [order, ...existingOrders] },
            checkouts: { ...state.checkouts, [slug]: { ...order, orderId: order.orderId } },
            carts: { ...state.carts, [slug]: cart },
            itemInstructions: {
              ...state.itemInstructions,
              [slug]: Object.fromEntries(
                Object.entries(state.itemInstructions[slug] ?? {}).filter(([id]) => cart[id]),
              ),
            },
            checkoutDetails: { ...state.checkoutDetails, [slug]: defaultDetails },
          };
        }),
      setItemInstructions: (restaurantSlug, itemId, instructions) =>
        set((state) => ({
          itemInstructions: {
            ...state.itemInstructions,
            [restaurantSlug]: { ...state.itemInstructions[restaurantSlug], [itemId]: instructions },
          },
        })),
      setCart: (restaurantSlug, update) =>
        set((state) => {
          const cart = update(state.carts[restaurantSlug] ?? emptyCart);
          return {
            carts: { ...state.carts, [restaurantSlug]: cart },
            itemInstructions: {
              ...state.itemInstructions,
              [restaurantSlug]: Object.fromEntries(
                Object.entries(state.itemInstructions[restaurantSlug] ?? {}).filter(
                  ([id]) => cart[id],
                ),
              ),
            },
          };
        }),
    }),
    {
      name: customerDesignPreview
        ? "customer-ordering-design-session"
        : "customer-ordering-session",
      storage: createJSONStorage(() => ({
        getItem: (name) => {
          try {
            return sessionStorage.getItem(name);
          } catch {
            return null;
          }
        },
        setItem: (name, value) => {
          try {
            sessionStorage.setItem(name, value);
          } catch {
            /* Keep the active in-memory session usable when storage is blocked. */
          }
        },
        removeItem: (name) => {
          try {
            sessionStorage.removeItem(name);
          } catch {
            /* Storage may be blocked by the browser. */
          }
        },
      })),
      skipHydration: true,
      version: 1,
    },
  ),
);

/** Temporary sample session for direct links during design review. */
export function initializeCustomerDesignPreview(slug: string) {
  if (!customerDesignPreview || slug === "checkout-preview") return;
  const state = useCustomerCartStore.getState();
  if (state.checkouts[slug]) return;
  const checkout = createCheckout(customerMenu, slug, customerDesignCart, {}, defaultDetails);
  const order: CustomerOrder = {
    ...checkout,
    id: "design-accepted-order",
    orderId: "R-DESIGN",
    submittedAt: Date.now(),
    status: "preparing",
  };
  useCustomerCartStore.setState({
    carts: { ...state.carts, [slug]: { ...customerDesignCart } },
    checkouts: { ...state.checkouts, [slug]: checkout },
    orders: { ...state.orders, [slug]: [order] },
    visits: { ...state.visits, [slug]: { ...defaultCustomerVisit } },
  });
}

export function clearCustomerDesignCart(slug: string) {
  if (!customerDesignPreview) return;
  useCustomerCartStore.getState().setCart(slug, () => ({}));
}

function subscribeHydration(onChange: () => void) {
  return useCustomerCartStore.persist.onFinishHydration(onChange);
}
function isHydrated() {
  return useCustomerCartStore.persist.hasHydrated();
}
function serverHydrated() {
  return false;
}

export function useCustomerSessionReady() {
  const ready = useSyncExternalStore(subscribeHydration, isHydrated, serverHydrated);
  useEffect(() => {
    if (!isHydrated()) void useCustomerCartStore.persist.rehydrate();
  }, []);
  return ready;
}

/** Keep a restaurant's cart available while guests navigate between screens. */
export function useCustomerCart(restaurantSlug: string) {
  const cart = useCustomerCartStore((state) => state.carts[restaurantSlug] ?? emptyCart);
  const updateCart = useCustomerCartStore((state) => state.setCart);
  const itemInstructions = useCustomerCartStore(
    (state) => state.itemInstructions[restaurantSlug] ?? emptyInstructions,
  );
  const updateInstructions = useCustomerCartStore((state) => state.setItemInstructions);
  const checkoutDetails = useCustomerCartStore(
    (state) => state.checkoutDetails[restaurantSlug] ?? defaultDetails,
  );
  const updateDetails = useCustomerCartStore((state) => state.setCheckoutDetails);
  useCustomerSessionReady();
  return {
    cart,
    itemInstructions,
    checkoutDetails,
    setCheckoutDetails: (update: Partial<CheckoutDetails>) => updateDetails(restaurantSlug, update),
    setItemInstructions: (itemId: string, instructions: string) =>
      updateInstructions(restaurantSlug, itemId, instructions),
    setCart: (update: (cart: Cart) => Cart) => updateCart(restaurantSlug, update),
  };
}

const emptyInstructions: Record<string, string> = {};

export function useCustomerCheckout(restaurantSlug: string) {
  const ready = useCustomerSessionReady();
  const checkout = useCustomerCartStore((state) => state.checkouts[restaurantSlug]);
  const orders = useCustomerCartStore((state) => state.orders[restaurantSlug] ?? emptyOrders);
  const saveCheckout = useCustomerCartStore((state) => state.saveCheckout);
  const updateCheckout = useCustomerCartStore((state) => state.updateCheckout);
  const completeCheckout = useCustomerCartStore((state) => state.completeCheckout);
  const updateOrder = useCustomerCartStore((state) => state.updateOrder);
  const update = useCallback(
    (patch: Partial<Checkout>) => updateCheckout(restaurantSlug, patch),
    [restaurantSlug, updateCheckout],
  );
  const complete = useCallback(
    (order: CustomerOrder) => completeCheckout(restaurantSlug, order),
    [restaurantSlug, completeCheckout],
  );
  const refreshOrder = useCallback(
    (order: CustomerOrder) => updateOrder(restaurantSlug, order),
    [restaurantSlug, updateOrder],
  );
  return {
    ready,
    checkout,
    orders,
    saveCheckout,
    updateCheckout: update,
    completeCheckout: complete,
    updateOrder: refreshOrder,
  };
}

export function useCustomerVisit(restaurantSlug: string) {
  const ready = useCustomerSessionReady();
  const visit = useCustomerCartStore(
    (state) => state.visits[restaurantSlug] ?? defaultCustomerVisit,
  );
  const updateVisit = useCustomerCartStore((state) => state.updateVisit);
  const update = useCallback(
    (patch: Partial<CustomerVisit>) => updateVisit(restaurantSlug, patch),
    [restaurantSlug, updateVisit],
  );
  return { ready, visit, updateVisit: update };
}

/** Isolated fixture data for the local design gallery, never the guest's cart. */
export function restoreCheckoutPreview(checkout: Checkout, order?: CustomerOrder) {
  if (
    (!customerDesignPreview && process.env.NODE_ENV === "production") ||
    checkout.restaurantSlug !== "checkout-preview"
  )
    return;
  const slug = checkout.restaurantSlug;
  useCustomerCartStore.setState((state) => ({
    carts: {
      ...state.carts,
      [slug]: Object.fromEntries(checkout.lines.map((line) => [line.id, line.quantity])),
    },
    itemInstructions: {
      ...state.itemInstructions,
      [slug]: Object.fromEntries(checkout.lines.map((line) => [line.id, line.instructions])),
    },
    checkoutDetails: {
      ...state.checkoutDetails,
      [slug]: { instructions: checkout.instructions, needsCutlery: checkout.needsCutlery },
    },
    checkouts: { ...state.checkouts, [slug]: order ?? checkout },
    orders: { ...state.orders, [slug]: order ? [order] : [] },
  }));
}

/** Isolated visit fixtures for the local design gallery. */
export function restoreVisitPreview(
  restaurantSlug: string,
  update: Partial<CustomerVisit> & { status?: CustomerVisitStatus },
) {
  if (
    (!customerDesignPreview && process.env.NODE_ENV === "production") ||
    restaurantSlug !== "checkout-preview"
  )
    return;
  useCustomerCartStore.setState((state) => ({
    visits: {
      ...state.visits,
      [restaurantSlug]: { ...defaultCustomerVisit, ...update },
    },
  }));
}
