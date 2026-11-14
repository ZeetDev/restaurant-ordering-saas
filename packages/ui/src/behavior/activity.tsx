"use client";

import {
  createContext,
  type ReactNode,
  type RefObject,
  useContext,
  useEffect,
  useEffectEvent,
  useMemo,
  useRef,
  useSyncExternalStore,
} from "react";

import { SlidingNumber } from "@workspace/ui/behavior/sliding-number";
import { Badge, NotificationBadge } from "@workspace/ui/components/m3e/badge";
import { Button } from "@workspace/ui/components/m3e/button";
import {
  type ActivityEvent,
  activityToken,
  createActivityReadStore,
} from "@workspace/ui/lib/activity-store";
import { observeActivityActivation } from "@workspace/ui/lib/activity-view";

const stores = new Map<string, ReturnType<typeof createActivityReadStore>>();
function getStore(scope: string) {
  let store = stores.get(scope);
  if (!store) {
    store = createActivityReadStore(scope, {
      storage: () => window.localStorage,
      subscribe(listener) {
        const update = (event: StorageEvent) => {
          // Ignore sessionStorage and synthetic events from unrelated storage areas.
          try {
            if (event.storageArea === window.localStorage) listener(event.key);
          } catch {
            // Storage may be unavailable in private or restricted browser contexts.
          }
        };
        window.addEventListener("storage", update);
        return () => window.removeEventListener("storage", update);
      },
    });
    stores.set(scope, store);
  }
  return store;
}

type ActivityContextValue = {
  unseen: readonly ActivityEvent[];
  isUnseen: (id: string) => boolean;
  markSeen: (events: readonly ActivityEvent[]) => void;
  events: readonly ActivityEvent[];
  acknowledge: (ids: readonly string[]) => void;
};
const ActivityContext = createContext<ActivityContextValue | null>(null);

/** Scope must include restaurant, authenticated user, role, and preview/live environment. */
export function ActivityProvider({
  scope,
  events,
  children,
}: {
  scope: string;
  events: readonly ActivityEvent[];
  children: ReactNode;
}) {
  const store = useMemo(() => getStore(scope), [scope]);
  const seen = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getServerSnapshot);
  const unseen = useMemo(
    () => (seen ? events.filter((event) => !seen.has(activityToken(event))) : []),
    [events, seen],
  );
  const value = useMemo(
    () => ({
      events,
      unseen,
      isUnseen: (id: string) => unseen.some((event) => event.id === id),
      markSeen: store.markSeen,
      acknowledge: (ids: readonly string[]) =>
        store.markSeen(events.filter((event) => ids.includes(event.id))),
    }),
    [events, unseen, store],
  );
  return <ActivityContext.Provider value={value}>{children}</ActivityContext.Provider>;
}

export function useActivity() {
  const context = useContext(ActivityContext);
  if (!context) throw new Error("Activity requires ActivityProvider");
  return context;
}

/** Only clicks acknowledge a list record. Hover, focus, scrolling and time do nothing. */
export function useActivityAcknowledgement<T extends HTMLElement>(
  ref: RefObject<T | null>,
  ids: readonly string[],
) {
  const { events, unseen, markSeen } = useActivity();
  // Capture exact revisions so a click cannot acknowledge a subsequent update.
  const tokens = JSON.stringify(
    events.filter((event) => ids.includes(event.id) && unseen.includes(event)),
  );
  useEffect(() => {
    const element = ref.current;
    const pending = JSON.parse(tokens) as ActivityEvent[];
    if (!element || !pending.length) return;
    return observeActivityActivation(element, () => markSeen(pending));
  }, [ref, tokens, markSeen]);
}

/** Call at a page/tab boundary. Only a new explicit opening key acknowledges its snapshot. */
export function useActivityOpened(ids: readonly string[], openingKey: string) {
  const { events, markSeen } = useActivity();
  const onOpen = useEffectEvent(() => {
    markSeen(events.filter((event) => ids.includes(event.id)));
  });
  useEffect(() => {
    onOpen();
  }, [openingKey]);
}

/** Inline marker with a readable label. Counts represent unseen items, not task totals. */
export function ActivityBadge({
  count = 1,
  label = "New activity",
  showCount = false,
  compact = false,
  onAcknowledge,
}: {
  count?: number;
  label?: string;
  showCount?: boolean;
  compact?: boolean;
  onAcknowledge?: () => void;
}) {
  if (count <= 0) return null;
  const accessibleLabel = `${showCount ? `${count} ` : ""}${label}`;
  const title = `${label}${showCount ? ` (${count})` : ""}`;
  const badge = compact ? (
    <NotificationBadge
      data-slot="activity-badge"
      title={title}
      aria-label={accessibleLabel}
    ></NotificationBadge>
  ) : (
    <Badge variant="outline" data-slot="activity-badge" title={title}>
      <NotificationBadge aria-hidden="true"></NotificationBadge>
      {showCount ? (
        <span aria-hidden="true">
          <SlidingNumber value={count} />
        </span>
      ) : null}
      <span aria-hidden="true">New</span>
      <span className="sr-only">{accessibleLabel}</span>
    </Badge>
  );
  return onAcknowledge ? (
    <Button type="button" onClick={onAcknowledge} aria-label={`Mark ${label} as seen`}>
      {badge}
    </Button>
  ) : (
    badge
  );
}

/** Convenient detail wrapper; the original article/list semantics remain intact. */
export function ActivityRecord({ ids, children }: { ids: readonly string[]; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useActivityAcknowledgement(ref, ids);
  return <div ref={ref}>{children}</div>;
}
