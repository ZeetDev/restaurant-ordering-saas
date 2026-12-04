"use client";

import { useCallback, useEffect, useMemo, useSyncExternalStore } from "react";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import { customerDesignCart, customerDesignPreview } from "@/data/static/customer-design-preview";
import type { CustomerMenuData } from "@/data/static/customer-menu";

import type { Checkout, CheckoutDetails, CustomerOrder } from "./customer-checkout";
import { customerPreviewTableNumber } from "./customer-table-preview";
import {
  type CustomerVisit,
  type CustomerVisitStatus,
  defaultCustomerVisit,
} from "./customer-visit";
import { localDemoMode } from "./deployment-mode";
import { resolveMenuItem } from "./menu-options";
import { previewCustomerMenu } from "./restaurant-kitchen";
import { connectRestaurantPreview, restaurantPreview } from "./restaurant-preview";
import {
  customerVisitOrders,
  previewCustomerRequest,
  previewPendingCheckout,
} from "./restaurant-preview-model";
import { useRestaurantPreview, useRestaurantPreviewReady } from "./use-restaurant-preview";

type Cart = Record<string, number>;
const emptyCart: Cart = {};
const emptyOrders: CustomerOrder[] = [];
const defaultDetails: CheckoutDetails = { instructions: "", needsCutlery: false };
type CustomerCartState = {
  bindings: Record<string, { visitId: string; epoch: number }>;
  carts: Record<string, Cart>;
  itemInstructions: Record<string, Record<string, string>>;
  checkoutDetails: Record<string, CheckoutDetails>;
  checkouts: Record<string, Checkout>;
  orders: Record<string, CustomerOrder[]>;
  visits: Record<string, CustomerVisit>;
  setCheckoutDetails: (slug: string, update: Partial<CheckoutDetails>) => void;
  saveCheckout: (checkout: Checkout, key?: string) => void;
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
      bindings: {},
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
      saveCheckout: (checkout, key = checkout.restaurantSlug) =>
        set((state) => ({
          checkouts: { ...state.checkouts, [key]: checkout },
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
      version: 2,
    },
  ),
);

/** Temporary sample session for direct links during design review. */
function customerBindingKey(slug: string) {
  const scope = restaurantPreview.getScope();
  return scope && slug !== "checkout-preview" ? `${scope}:${slug}` : slug;
}

export function initializeCustomerDesignPreview(slug: string) {
  if (!customerDesignPreview || slug === "checkout-preview") return;
  connectRestaurantPreview();
  if (localDemoMode && !restaurantPreview.getReady()) return;
  const state = useCustomerCartStore.getState();
  const shared = restaurantPreview.getSnapshot();
  const bindingKey = customerBindingKey(slug);
  if (state.bindings[bindingKey]?.epoch === shared.epoch && state.bindings[bindingKey]?.visitId)
    return;
  const visitId =
    shared.tables.find((table) => table.number === customerPreviewTableNumber(slug))?.visitId ?? "";
  const key = `${bindingKey}:${shared.epoch}:${visitId}`;
  useCustomerCartStore.setState({
    bindings: { ...state.bindings, [bindingKey]: { visitId, epoch: shared.epoch } },
    carts: {
      ...state.carts,
      [key]: slug.startsWith("table-preview-") ? {} : { ...customerDesignCart },
    },
  });
}

export function isConnectedCustomerPreview(slug: string) {
  return customerDesignPreview && slug !== "checkout-preview";
}

export function customerPreviewContext(slug: string) {
  connectRestaurantPreview();
  const shared = restaurantPreview.getSnapshot();
  const bindingKey = customerBindingKey(slug);
  const binding = useCustomerCartStore.getState().bindings[bindingKey];
  const tableNumber = customerPreviewTableNumber(slug);
  const visitId =
    binding?.epoch === shared.epoch && binding.visitId
      ? binding.visitId
      : (shared.tables.find((table) => table.number === tableNumber)?.visitId ?? "");
  return {
    visitId,
    tableNumber,
    epoch: shared.epoch,
    key: isConnectedCustomerPreview(slug) ? `${bindingKey}:${shared.epoch}:${visitId}` : slug,
  };
}

export function finishCustomerPreview(slug: string) {
  const shared = restaurantPreview.getSnapshot();
  const context = customerPreviewContext(slug);
  if (!shared.closedVisits[context.visitId])
    throw new Error("Cashier must close this visit before starting another.");
  let visitId = shared.tables.find((table) => table.number === context.tableNumber)?.visitId;
  if (!visitId && !slug.startsWith("table-preview-")) {
    visitId = `PREVIEW-${context.tableNumber}-${crypto.randomUUID()}`;
    restaurantPreview.dispatch({
      type: "startVisit",
      table: context.tableNumber,
      guests: 1,
      visitId,
    });
  }
  const bindingKey = customerBindingKey(slug);
  useCustomerCartStore.setState((state) => ({
    bindings: { ...state.bindings, [bindingKey]: { visitId: visitId ?? "", epoch: shared.epoch } },
    carts: { ...state.carts, [`${bindingKey}:${shared.epoch}:${visitId ?? ""}`]: {} },
    visits: {
      ...state.visits,
      [`${bindingKey}:${shared.epoch}:${visitId ?? ""}`]: { ...defaultCustomerVisit },
    },
  }));
}

function useCustomerScope(slug: string) {
  const shared = useRestaurantPreview();
  const sessionReady = useCustomerSessionReady();
  const restaurantReady = useRestaurantPreviewReady();
  const connected = isConnectedCustomerPreview(slug);
  const ready = sessionReady && (!connected || restaurantReady);
  const bindingKey = customerBindingKey(slug);
  const binding = useCustomerCartStore((state) => state.bindings[bindingKey]);
  const tableNumber = customerPreviewTableNumber(slug);
  const activeVisitId = shared.tables.find((table) => table.number === tableNumber)?.visitId;
  const visitId =
    binding?.epoch === shared.epoch && binding.visitId ? binding.visitId : (activeVisitId ?? "");
  useEffect(() => {
    if (
      ready &&
      connected &&
      activeVisitId &&
      (!binding?.visitId || binding.epoch !== shared.epoch)
    )
      initializeCustomerDesignPreview(slug);
  }, [ready, connected, activeVisitId, binding?.visitId, binding?.epoch, shared.epoch, slug]);
  return {
    ready,
    shared,
    connected,
    visitId,
    tableNumber,
    key: connected ? `${bindingKey}:${shared.epoch}:${visitId}` : slug,
  };
}

export function useCustomerSessionKey(slug: string) {
  return useCustomerScope(slug).key;
}

export function clearCustomerDesignCart(slug: string) {
  if (!customerDesignPreview) return;
  useCustomerCartStore.getState().setCart(customerPreviewContext(slug).key, () => ({}));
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
  const { key } = useCustomerScope(restaurantSlug);
  const cart = useCustomerCartStore((state) => state.carts[key] ?? emptyCart);
  const updateCart = useCustomerCartStore((state) => state.setCart);
  const itemInstructions = useCustomerCartStore(
    (state) => state.itemInstructions[key] ?? emptyInstructions,
  );
  const updateInstructions = useCustomerCartStore((state) => state.setItemInstructions);
  const checkoutDetails = useCustomerCartStore(
    (state) => state.checkoutDetails[key] ?? defaultDetails,
  );
  const updateDetails = useCustomerCartStore((state) => state.setCheckoutDetails);
  useCustomerSessionReady();
  return {
    cart,
    itemInstructions,
    checkoutDetails,
    setCheckoutDetails: (update: Partial<CheckoutDetails>) => updateDetails(key, update),
    setItemInstructions: (itemId: string, instructions: string) =>
      updateInstructions(key, itemId, instructions),
    setCart: (update: (cart: Cart) => Cart) => updateCart(key, update),
  };
}

const emptyInstructions: Record<string, string> = {};

export function useCustomerMenu(data: CustomerMenuData, restaurantSlug: string) {
  const shared = useRestaurantPreview();
  const { key, visitId, tableNumber } = useCustomerScope(restaurantSlug);
  const cart = useCustomerCartStore((state) => state.carts[key] ?? emptyCart);
  return useMemo(() => {
    const menu = isConnectedCustomerPreview(restaurantSlug)
      ? previewCustomerMenu(shared, data)
      : data;
    return {
      ...menu,
      restaurant: {
        ...menu.restaurant,
        tableLabel: isConnectedCustomerPreview(restaurantSlug)
          ? shared.tables.find((table) => table.number === tableNumber)?.name ||
            `Table ${tableNumber}`
          : menu.restaurant.tableLabel,
      },
      billing: menu.billing
        ? {
            ...menu.billing,
            guestMethods: shared.visitPaymentMethods[visitId] ?? menu.billing.guestMethods,
          }
        : undefined,
      items: [
        ...menu.items.map((item) =>
          cart[item.id] ? (resolveMenuItem(menu, item.id) ?? item) : item,
        ),
        ...Object.keys(cart)
          .filter((id) => id.includes("~"))
          .flatMap((id) => {
            const item = resolveMenuItem(menu, id);
            return item ? [{ ...item, visible: false }] : [];
          }),
      ],
    };
  }, [shared, data, restaurantSlug, cart, visitId, tableNumber]);
}

export function useCustomerCheckout(restaurantSlug: string) {
  const { shared, connected, visitId, tableNumber, key, ready } = useCustomerScope(restaurantSlug);
  const savedCheckout = useCustomerCartStore((state) => state.checkouts[key]);
  const pendingCheckout = connected ? previewPendingCheckout(shared, visitId) : undefined;
  const localOrders = useCustomerCartStore((state) => state.orders[key] ?? emptyOrders);
  const orders = useMemo(
    () => (connected ? customerVisitOrders(shared, visitId, restaurantSlug) : localOrders),
    [connected, shared, visitId, restaurantSlug, localOrders],
  );
  const completedOrder = savedCheckout?.counterToken
    ? orders.find((order) => order.counterToken === savedCheckout.counterToken)
    : savedCheckout
      ? orders.find((order) => order.id === savedCheckout.id)
      : undefined;
  const counterCancellation =
    connected && savedCheckout?.counterToken
      ? shared.cashier.tokenCancellations[savedCheckout.counterToken]
      : connected && savedCheckout && shared.canceledCheckouts[savedCheckout.id]
        ? { reason: "Cashier verified that no payment was received and cleared this checkout." }
        : undefined;
  const checkout =
    completedOrder ??
    (counterCancellation && savedCheckout
      ? { ...savedCheckout, paymentStatus: "canceled" as const }
      : (pendingCheckout ?? savedCheckout));
  const save = useCustomerCartStore((state) => state.saveCheckout);
  const saveCheckout = (next: Checkout) =>
    save(connected ? { ...next, visitId, tableNumber } : next, key);
  const updateCheckout = useCustomerCartStore((state) => state.updateCheckout);
  const completeCheckout = useCustomerCartStore((state) => state.completeCheckout);
  const updateOrder = useCustomerCartStore((state) => state.updateOrder);
  const update = useCallback(
    (patch: Partial<Checkout>) => updateCheckout(key, patch),
    [key, updateCheckout],
  );
  const complete = useCallback(
    (order: CustomerOrder) => completeCheckout(key, order),
    [key, completeCheckout],
  );
  const refreshOrder = useCallback(
    (order: CustomerOrder) => updateOrder(key, order),
    [key, updateOrder],
  );
  useEffect(() => {
    if (connected && completedOrder) completeCheckout(key, completedOrder);
  }, [connected, completedOrder, completeCheckout, key]);
  return {
    ready,
    checkout,
    counterCancellation,
    orders,
    saveCheckout,
    updateCheckout: update,
    completeCheckout: complete,
    updateOrder: refreshOrder,
  };
}

export function useCustomerVisit(restaurantSlug: string) {
  const { shared, connected, visitId, key, ready } = useCustomerScope(restaurantSlug);
  const localVisit = useCustomerCartStore((state) => state.visits[key] ?? defaultCustomerVisit);
  const table = shared.tables.find((entry) => entry.visitId && entry.visitId === visitId);
  const settlement = shared.cashier.settlements[`bill:${visitId}`];
  const lastServiceRequest = previewCustomerRequest(shared, localVisit.lastServiceRequest);
  const visit: CustomerVisit = connected
    ? {
        ...localVisit,
        visitId,
        lastServiceRequest,
        billRevision: table?.billRevision ?? shared.closedVisits[visitId]?.billRevision ?? 0,
        status: shared.closedVisits[visitId]
          ? "complete"
          : table
            ? shared.orderingPaused || !shared.adminSetupDrafts.rules.value.customerOrdering
              ? "ordering-paused"
              : "active"
            : "resetting",
        billStatus:
          settlement?.status === "paid" || settlement?.status === "closed"
            ? "paid"
            : table?.bill === "settling"
              ? "settling"
              : table?.bill === "requested"
                ? "requested"
                : "idle",
      }
    : localVisit;
  const updateVisit = useCustomerCartStore((state) => state.updateVisit);
  const update = useCallback(
    (patch: Partial<CustomerVisit>) => updateVisit(key, patch),
    [key, updateVisit],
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
