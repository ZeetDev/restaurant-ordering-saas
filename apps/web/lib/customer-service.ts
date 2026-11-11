"use client";

import { useEffect } from "react";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import type { CustomerServiceId } from "@/data/static/customer-service";

import { useCustomerSessionKey } from "./customer-cart";

type ServiceDraft = { selected: CustomerServiceId; message: string };
type ServiceDraftStore = {
  drafts: Record<string, ServiceDraft>;
  update: (key: string, draft: Partial<ServiceDraft>, initial: ServiceDraft) => void;
};
const defaults: Record<CustomerServiceId, ServiceDraft> = {
  staff: { selected: "staff", message: "" },
  water: { selected: "water", message: "" },
  plate: { selected: "plate", message: "" },
  cutlery: { selected: "cutlery", message: "" },
  tissues: { selected: "tissues", message: "" },
  clean: { selected: "clean", message: "" },
};
const useServiceDraftStore = create<ServiceDraftStore>()(
  persist(
    (set) => ({
      drafts: {},
      update: (key, draft, initial) =>
        set((state) => ({
          drafts: { ...state.drafts, [key]: { ...(state.drafts[key] ?? initial), ...draft } },
        })),
    }),
    {
      name: "customer-service-drafts",
      storage: createJSONStorage(() => sessionStorage),
      partialize: (state) => ({ drafts: state.drafts }),
      skipHydration: true,
    },
  ),
);

/** Keep notes when moving between the menu, cart, and this service entry point. */
export function useCustomerServiceDraft(restaurantSlug: string, initialRequest: CustomerServiceId) {
  useEffect(() => {
    void useServiceDraftStore.persist.rehydrate();
    const restore = () => {
      void useServiceDraftStore.persist.rehydrate();
    };
    window.addEventListener("pageshow", restore);
    return () => window.removeEventListener("pageshow", restore);
  }, []);
  const key = useCustomerSessionKey(restaurantSlug);
  const initial = defaults[initialRequest];
  const draft = useServiceDraftStore((state) => state.drafts[key] ?? initial);
  const update = useServiceDraftStore((state) => state.update);
  return { draft, updateDraft: (next: Partial<ServiceDraft>) => update(key, next, initial) };
}
