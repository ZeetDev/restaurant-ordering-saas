"use client";

import { create } from "zustand";

import type { CustomerPaymentMethod } from "@/data/static/customer-payment";

type Cart = Record<string, number>;
const emptyCart: Cart = {};
type CheckoutDetails = {
  instructions: string;
  needsCutlery: boolean;
  paymentMethod: CustomerPaymentMethod;
};
export type CustomerDemoOrder = CheckoutDetails & {
  itemCount: number;
  orderNumber: string;
  total: number;
  items: { id: string; name: string; quantity: number; instructions?: string }[];
};
const emptyCheckout: CheckoutDetails = {
  instructions: "",
  needsCutlery: false,
  paymentMethod: "pay-at-end",
};
type CustomerCartState = {
  carts: Record<string, Cart>;
  itemInstructions: Record<string, Record<string, string>>;
  checkoutDetails: Record<string, CheckoutDetails>;
  demoOrders: Record<string, CustomerDemoOrder>;
  updateCheckout: (restaurantSlug: string, details: Partial<CheckoutDetails>) => void;
  completeDemoOrder: (restaurantSlug: string, order: CustomerDemoOrder) => void;
  setItemInstructions: (restaurantSlug: string, itemId: string, instructions: string) => void;
  setCart: (restaurantSlug: string, update: (cart: Cart) => Cart) => void;
};

const useCustomerCartStore = create<CustomerCartState>((set) => ({
  carts: {},
  itemInstructions: {},
  checkoutDetails: {},
  demoOrders: {},
  updateCheckout: (restaurantSlug, details) =>
    set((state) => ({
      checkoutDetails: {
        ...state.checkoutDetails,
        [restaurantSlug]: {
          ...(state.checkoutDetails[restaurantSlug] ?? emptyCheckout),
          ...details,
        },
      },
    })),
  completeDemoOrder: (restaurantSlug, order) =>
    set((state) => ({
      demoOrders: { ...state.demoOrders, [restaurantSlug]: order },
      carts: { ...state.carts, [restaurantSlug]: {} },
      itemInstructions: { ...state.itemInstructions, [restaurantSlug]: {} },
      checkoutDetails: { ...state.checkoutDetails, [restaurantSlug]: emptyCheckout },
    })),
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
            Object.entries(state.itemInstructions[restaurantSlug] ?? {}).filter(([id]) => cart[id]),
          ),
        },
      };
    }),
}));

/** Keep a restaurant's cart available while guests navigate between screens. */
export function useCustomerCart(restaurantSlug: string) {
  const cart = useCustomerCartStore((state) => state.carts[restaurantSlug] ?? emptyCart);
  const updateCart = useCustomerCartStore((state) => state.setCart);
  const itemInstructions = useCustomerCartStore(
    (state) => state.itemInstructions[restaurantSlug] ?? emptyInstructions,
  );
  const updateInstructions = useCustomerCartStore((state) => state.setItemInstructions);
  return {
    cart,
    itemInstructions,
    setItemInstructions: (itemId: string, instructions: string) =>
      updateInstructions(restaurantSlug, itemId, instructions),
    setCart: (update: (cart: Cart) => Cart) => updateCart(restaurantSlug, update),
  };
}

const emptyInstructions: Record<string, string> = {};

/** Preserve final-order choices and the demo receipt during customer navigation. */
export function useCustomerCheckout(restaurantSlug: string) {
  const details = useCustomerCartStore(
    (state) => state.checkoutDetails[restaurantSlug] ?? emptyCheckout,
  );
  const order = useCustomerCartStore((state) => state.demoOrders[restaurantSlug]);
  const update = useCustomerCartStore((state) => state.updateCheckout);
  const complete = useCustomerCartStore((state) => state.completeDemoOrder);
  return {
    details,
    order,
    updateDetails: (next: Partial<CheckoutDetails>) => update(restaurantSlug, next),
    completeDemoOrder: (next: CustomerDemoOrder) => complete(restaurantSlug, next),
  };
}
