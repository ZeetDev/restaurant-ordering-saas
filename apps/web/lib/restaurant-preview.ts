import type { ServiceResponsibility } from "../data/static/admin-staff";
// @ts-expect-error Native Node tests load TypeScript source directly.
import { restaurantPreviewSeed } from "../data/static/restaurant-preview.ts";

import type { PreviewCommand, RestaurantPreviewState } from "./restaurant-preview-model";
// @ts-expect-error Native Node tests load TypeScript source directly.
import { applyPreviewCommand } from "./restaurant-preview-model.ts";
// @ts-expect-error Native Node tests load TypeScript source directly.
import { serviceAccess } from "./service-workspace.ts";

type PreviewEvent = { id: string; clock: number; command: PreviewCommand };
export type PreviewStorage = Pick<Storage, "length" | "key" | "getItem" | "setItem">;
export type ServiceActionAudience = { actorId: string; responsibility: ServiceResponsibility };
const namespace = "preview:spice-garden:restaurant-session:v1:";

/** Browser-local demo journal. Each action has its own key so tabs cannot overwrite
 * unrelated actions. Never use this store as live restaurant/payment authority. */
export function createRestaurantPreviewStore() {
  let snapshot = restaurantPreviewSeed();
  const serverSnapshot = snapshot;
  const listeners = new Set<() => void>();
  const events = new Map<string, PreviewEvent>();
  let storage: PreviewStorage | undefined;
  let saveRemote: ((command: PreviewCommand) => void) | undefined;
  let ready = false;
  let scope = "";
  function rebuild() {
    let next = restaurantPreviewSeed();
    for (const event of [...events.values()].sort(
      (a, b) => a.clock - b.clock || a.id.localeCompare(b.id),
    )) {
      try {
        next = applyPreviewCommand(next, event.command);
      } catch {
        /* A concurrent action may have locked or closed this visit. */
      }
    }
    snapshot = next;
    for (const listener of listeners) listener();
  }
  function refresh() {
    if (!storage) return;
    let changed = false;
    try {
      for (let index = 0; index < storage.length; index++) {
        const key = storage.key(index);
        if (!key?.startsWith(namespace)) continue;
        let value: PreviewEvent | null;
        try {
          value = JSON.parse(storage.getItem(key) ?? "null") as PreviewEvent | null;
        } catch {
          continue;
        }
        if (
          !value ||
          typeof value.id !== "string" ||
          !Number.isSafeInteger(value.clock) ||
          !value.command ||
          events.has(value.id)
        )
          continue;
        events.set(value.id, value);
        changed = true;
      }
    } catch {
      /* Blocked or full storage leaves the in-memory demo usable. */
    }
    if (changed) rebuild();
  }
  return {
    getSnapshot: () => snapshot,
    getServerSnapshot: () => serverSnapshot,
    getReady: () => ready,
    getScope: () => scope,
    getServerReady: () => false,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    connect(nextStorage?: PreviewStorage) {
      storage = nextStorage;
      refresh();
      if (!ready) {
        ready = true;
        for (const listener of listeners) listener();
      }
    },
    connectRemote(
      state: RestaurantPreviewState,
      save: (command: PreviewCommand) => void,
      nextScope: string,
    ) {
      saveRemote = save;
      ready = true;
      scope = nextScope;
      snapshot = state;
      for (const listener of listeners) listener();
    },
    refresh,
    dispatch(command: PreviewCommand, audience?: ServiceActionAudience) {
      refresh();
      if (audience) {
        const member = snapshot.staff.find((entry) => entry.id === audience.actorId);
        if (
          !["kitchen", "floor", "cashier"].includes(audience.responsibility) ||
          !serviceAccess(member)[audience.responsibility]
        )
          throw new Error(
            "Your service responsibilities changed. Review your assigned work before continuing.",
          );
      }
      const next = applyPreviewCommand(snapshot, command); // Validate before recording the explicit action.
      if (saveRemote) {
        saveRemote(command);
        snapshot = next;
        for (const listener of listeners) listener();
        return;
      }
      const event: PreviewEvent = {
        id: crypto.randomUUID(),
        clock: Math.max(0, ...[...events.values()].map((entry) => entry.clock)) + 1,
        command,
      };
      events.set(event.id, event);
      try {
        storage?.setItem(`${namespace}${event.id}`, JSON.stringify(event));
      } catch {
        /* Session-only fallback. */
      }
      snapshot = next;
      for (const listener of listeners) listener();
    },
    patchCashier(next: RestaurantPreviewState["cashier"], actorId?: string) {
      const previous = snapshot.cashier;
      const patch: Record<string, unknown> = {};
      for (const field of Object.keys(next) as (keyof typeof next)[]) {
        if (JSON.stringify(next[field]) === JSON.stringify(previous[field])) continue;
        if (
          [
            "settlements",
            "drafts",
            "tokenDrafts",
            "tokenResults",
            "receiptPrints",
            "revisions",
          ].includes(field)
        ) {
          const values = next[field] as Record<string, unknown>;
          const old = previous[field] as Record<string, unknown>;
          patch[field] = Object.fromEntries([
            ...Object.entries(values).filter(
              ([key, value]) => JSON.stringify(value) !== JSON.stringify(old[key]),
            ),
            ...Object.keys(old)
              .filter((key) => !(key in values))
              .map((key) => [key, null]),
          ]);
        } else patch[field] = next[field];
      }
      this.dispatch(
        {
          type: "cashier",
          patch,
          expectedSettlements: Object.fromEntries(
            Object.keys((patch.settlements ?? {}) as object).map((id) => [
              id,
              previous.settlements[id] ?? null,
            ]),
          ),
        },
        actorId === undefined ? undefined : { actorId, responsibility: "cashier" },
      );
    },
  };
}

export const restaurantPreview = createRestaurantPreviewStore();
let connected = false;
export function connectRestaurantPreview() {
  if (connected || typeof window === "undefined") return;
  connected = true;
  if (
    process.env.NODE_ENV === "development" &&
    (!process.env.NEXT_PUBLIC_APP_MODE || process.env.NEXT_PUBLIC_APP_MODE === "local")
  ) {
    void import("./local-workspace-client").then(({ connectLocalWorkspace }) =>
      connectLocalWorkspace(restaurantPreview, connectBrowserPreview),
    );
    return;
  }
  connectBrowserPreview();
}

function connectBrowserPreview() {
  try {
    restaurantPreview.connect(window.localStorage);
  } catch {
    restaurantPreview.connect();
  }
  window.addEventListener("storage", (event) => {
    if (!event.key || event.key.startsWith(namespace)) restaurantPreview.refresh();
  });
  window.addEventListener("pageshow", () => restaurantPreview.refresh());
}
