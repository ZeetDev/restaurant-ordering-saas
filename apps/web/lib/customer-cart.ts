"use client";

import { create } from "zustand";

type Cart = Record<string, number>;
const emptyCart: Cart = {};
type CustomerCartState = {
  carts: Record<string, Cart>;
  itemInstructions: Record<string, Record<string, string>>;
  setItemInstructions: (restaurantSlug: string, itemId: string, instructions: string) => void;
  setCart: (restaurantSlug: string, update: (cart: Cart) => Cart) => void;
};

const useCustomerCartStore = create<CustomerCartState>((set) => ({
  carts: {},
  itemInstructions: {},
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
  const itemInstructions = useCustomerCartStore((state) => state.itemInstructions[restaurantSlug] ?? emptyInstructions);
  const updateInstructions = useCustomerCartStore((state) => state.setItemInstructions);
  return {
    cart,
    itemInstructions,
    setItemInstructions: (itemId: string, instructions: string) => updateInstructions(restaurantSlug, itemId, instructions),
    setCart: (update: (cart: Cart) => Cart) => updateCart(restaurantSlug, update),
  };
}

const emptyInstructions: Record<string, string> = {};
