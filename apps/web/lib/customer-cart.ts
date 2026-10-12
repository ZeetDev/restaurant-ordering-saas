"use client";

import { create } from "zustand";

type Cart = Record<string, number>;
const emptyCart: Cart = {};
type CustomerCartState = {
  carts: Record<string, Cart>;
  setCart: (restaurantSlug: string, update: (cart: Cart) => Cart) => void;
};

const useCustomerCartStore = create<CustomerCartState>((set) => ({
  carts: {},
  setCart: (restaurantSlug, update) =>
    set((state) => ({
      carts: { ...state.carts, [restaurantSlug]: update(state.carts[restaurantSlug] ?? emptyCart) },
    })),
}));

/** Keep a restaurant's cart available while guests navigate between screens. */
export function useCustomerCart(restaurantSlug: string) {
  const cart = useCustomerCartStore((state) => state.carts[restaurantSlug] ?? emptyCart);
  const updateCart = useCustomerCartStore((state) => state.setCart);
  return { cart, setCart: (update: (cart: Cart) => Cart) => updateCart(restaurantSlug, update) };
}
