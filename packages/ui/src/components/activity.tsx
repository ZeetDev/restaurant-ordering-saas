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

import { SlidingNumber } from "@workspace/ui/components/sliding-number";
import {
  type ActivityEvent,
  activityToken,
  createActivityReadStore,
} from "@workspace/ui/lib/activity-store";
import { observeActivityActivation } from "@workspace/ui/lib/activity-view";
import { cn } from "@workspace/ui/lib/m3e/cn";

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
  className,
  compact = false,
  onAcknowledge,
}: {
  count?: number;
  label?: string;
  showCount?: boolean;
  className?: string;
  compact?: boolean;
  onAcknowledge?: () => void;
}) {
  if (count <= 0) return null;
  const badge = (
    <span
      data-slot="activity-badge"
      title={`${label}${showCount ? ` (${count})` : ""}`}
      className={cn(
        "inline-flex shrink-0 items-center gap-1 rounded-full bg-restaurant-error-soft px-2 py-1 text-xs leading-none font-semibold text-restaurant-error-ink",
        compact && "size-2.5 bg-restaurant-error p-0",
        className,
      )}
    >
      {!compact && (
        <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-restaurant-error" />
      )}
      <span aria-hidden="true" className={compact ? "sr-only" : "inline-flex items-center gap-1"}>
        {showCount ? <SlidingNumber value={count} /> : null} New
      </span>
      <span className="sr-only">
        {showCount ? `${count} ` : ""}
        {label}
      </span>
    </span>
  );
  return onAcknowledge ? (
    <button
      type="button"
      onClick={onAcknowledge}
      aria-label={`Mark ${label} as seen`}
      className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      {badge}
    </button>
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
