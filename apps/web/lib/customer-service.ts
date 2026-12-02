"use client";

import { useEffect } from "react";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import { useCustomerSessionKey } from "./customer-cart";
import type { ServiceRequestDrafts } from "./guest-services";

type DraftState = { drafts: Record<string, ServiceRequestDrafts> };
type ServiceDraftStore = DraftState & {
  update: (key: string, change: (drafts: ServiceRequestDrafts) => ServiceRequestDrafts) => void;
};
type OlderDraft = {
  selected?: string;
  message?: string;
  catalog?: Record<string, { note?: string }>;
};
const emptyDrafts: ServiceRequestDrafts = {};

const useServiceDraftStore = create<ServiceDraftStore>()(
  persist<ServiceDraftStore, [], [], DraftState>(
    (set) => ({
      drafts: {},
      update: (key, change) =>
        set((state) => ({
          drafts: { ...state.drafts, [key]: change(state.drafts[key] ?? emptyDrafts) },
        })),
    }),
    {
      name: "customer-service-drafts",
      version: 1,
      storage: createJSONStorage(() => sessionStorage),
      partialize: (state) => ({ drafts: state.drafts }),
      skipHydration: true,
      migrate: (state) => {
        const { drafts } = state as { drafts?: Record<string, OlderDraft> };
        return {
          drafts: Object.fromEntries(
            Object.entries(drafts ?? {}).map(([key, { selected, message, catalog }]) => [
              key,
              {
                ...(selected && message ? { [selected]: message } : {}),
                ...Object.fromEntries(
                  Object.entries(catalog ?? {})
                    .filter(([, entry]) => !!entry.note)
                    .map(([id, entry]) => [id, entry.note!]),
                ),
              },
            ]),
          ),
        };
      },
    },
  ),
);

/** Keep unfinished request details in this table visit when the guest leaves and returns. */
export function useCustomerServiceDraft(restaurantSlug: string) {
  useEffect(() => {
    const restore = () => {
      void useServiceDraftStore.persist?.rehydrate();
    };
    restore();
    window.addEventListener("pageshow", restore);
    return () => window.removeEventListener("pageshow", restore);
  }, []);
  const key = useCustomerSessionKey(restaurantSlug);
  const drafts = useServiceDraftStore((state) => state.drafts[key] ?? emptyDrafts);
  const update = useServiceDraftStore((state) => state.update);
  return {
    drafts,
    updateDrafts: (change: (drafts: ServiceRequestDrafts) => ServiceRequestDrafts) =>
      update(key, change),
  };
}
