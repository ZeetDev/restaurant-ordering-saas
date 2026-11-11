import type { ActivityEvent } from "@workspace/ui/lib/activity-store";

import type { KitchenMenuItem, KitchenMenuState } from "../data/static/kitchen-menu";

/** Local preview only. No mutation of accepted tickets or shared restaurant data. */
export function changeKitchenAvailability(
  state: KitchenMenuState,
  ids: readonly string[],
  available: boolean,
): KitchenMenuState {
  const changed = state.items.filter(
    (item) => ids.includes(item.id) && item.available !== available,
  );
  if (!changed.length) return state;
  const sequence = state.sequence + 1;
  return {
    sequence,
    items: state.items.map((item) =>
      changed.includes(item) ? { ...item, available, revision: item.revision + 1 } : item,
    ),
    changes: [
      ...changed.map((item) => ({
        id: `change:${sequence}:${item.id}`,
        itemId: item.id,
        name: item.name,
        available,
        when: "Just now",
      })),
      ...state.changes,
    ].slice(0, 12),
  };
}

export function filterKitchenMenu(
  items: readonly KitchenMenuItem[],
  category: string,
  query: string,
  soldOutOnly: boolean,
) {
  const search = query.trim().toLocaleLowerCase("en-IN");
  return items.filter(
    (item) =>
      (category === "all" || item.category === category) &&
      (!soldOutOnly || !item.available) &&
      item.name.toLocaleLowerCase("en-IN").includes(search),
  );
}

export function kitchenMenuActivity(items: readonly KitchenMenuItem[]): ActivityEvent[] {
  return items.map((item) => ({
    id: `menu:${item.id}`,
    revision: String(item.revision),
    groups: [
      "availability",
      `category:${item.category}`,
      item.available ? "availability:available" : "availability:sold-out",
    ],
  }));
}
