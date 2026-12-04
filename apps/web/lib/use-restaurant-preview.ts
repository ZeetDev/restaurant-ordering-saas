"use client";

import { useEffect, useSyncExternalStore } from "react";

import type { ServiceActionAudience } from "./restaurant-preview";
import { connectRestaurantPreview, restaurantPreview } from "./restaurant-preview";
import type { RestaurantPreviewState } from "./restaurant-preview-model";

export function useRestaurantPreviewReady() {
  const ready = useSyncExternalStore(
    restaurantPreview.subscribe,
    restaurantPreview.getReady,
    restaurantPreview.getServerReady,
  );
  useEffect(connectRestaurantPreview, []);
  return ready;
}

export function useRestaurantPreviewScope() {
  return useSyncExternalStore(restaurantPreview.subscribe, restaurantPreview.getScope, () => "");
}

export function usePreviewActivityScope() {
  const scope = useRestaurantPreviewScope();
  return scope ? `local:${scope}:` : "";
}

export function useRestaurantPreview() {
  const state = useSyncExternalStore(
    restaurantPreview.subscribe,
    restaurantPreview.getSnapshot,
    restaurantPreview.getServerSnapshot,
  );
  useEffect(connectRestaurantPreview, []);
  return state;
}

export function useFloorPreviewRows<K extends "tables" | "orders" | "requests" | "history">(
  field: K,
  audience?: ServiceActionAudience,
) {
  const state = useRestaurantPreview();
  const set = (
    update:
      | RestaurantPreviewState[K]
      | ((previous: RestaurantPreviewState[K]) => RestaurantPreviewState[K]),
  ) => {
    const previous = restaurantPreview.getSnapshot()[field];
    const next = typeof update === "function" ? update(previous) : update;
    const key = (row: object) => ("number" in row ? row.number : (row as { id: string }).id);
    const rows = next.flatMap((row) => {
      const old = previous.find((entry) => key(entry) === key(row));
      const changes = Object.fromEntries(
        Object.entries(row).filter(
          ([name, value]) =>
            !old || JSON.stringify(value) !== JSON.stringify(old[name as keyof typeof old]),
        ),
      );
      return Object.keys(changes).length ? [{ key: key(row) as string | number, changes }] : [];
    });
    if (rows.length) restaurantPreview.dispatch({ type: "rows", field, rows }, audience);
  };
  return [state[field], set] as const;
}

export function useFloorPreviewDraft<K extends keyof RestaurantPreviewState["floorDrafts"]>(
  field: K,
  audience?: ServiceActionAudience,
) {
  const state = useRestaurantPreview();
  const set = (
    update:
      | RestaurantPreviewState["floorDrafts"][K]
      | ((
          previous: RestaurantPreviewState["floorDrafts"][K],
        ) => RestaurantPreviewState["floorDrafts"][K]),
  ) => {
    const previous = restaurantPreview.getSnapshot().floorDrafts[field];
    restaurantPreview.dispatch(
      {
        type: "floorDrafts",
        patch: { [field]: typeof update === "function" ? update(previous) : update },
      },
      audience,
    );
  };
  return [state.floorDrafts[field], set] as const;
}
