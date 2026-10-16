export type ActivityEvent = {
  /** Stable resource/event identity. Never use a list index or the current time. */
  id: string;
  /** Changes only when meaningful content or status changes, not elapsed time. */
  revision: string;
  groups: readonly string[];
};

export function activityToken(event: Pick<ActivityEvent, "id" | "revision">) {
  return JSON.stringify([event.id, event.revision]);
}

type ActivityStorage = Pick<Storage, "length" | "key" | "getItem" | "setItem">;
type Environment = {
  storage: () => ActivityStorage | null;
  subscribe: (listener: (key: string | null) => void) => () => void;
};

/** One key per acknowledgement prevents concurrent tabs overwriting each other's reads. */
export function createActivityReadStore(scope: string, environment: Environment) {
  if (!scope.trim()) throw new Error("Activity requires an explicit audience scope");
  const prefix = `activity-seen:v1:${encodeURIComponent(scope)}:`;
  let snapshot: ReadonlySet<string> | null = null;
  const listeners = new Set<() => void>();
  let disconnect: (() => void) | undefined;

  function emit(next: Set<string>) {
    if (snapshot && next.size === snapshot.size && [...next].every((key) => snapshot!.has(key)))
      return;
    snapshot = next;
    listeners.forEach((listener) => listener());
  }

  function refresh() {
    const next = new Set(snapshot ?? []);
    try {
      const storage = environment.storage();
      if (storage) {
        for (let index = 0; index < storage.length; index++) {
          const key = storage.key(index);
          if (key?.startsWith(prefix) && storage.getItem(key) === "1")
            next.add(key.slice(prefix.length));
        }
      }
    } catch {
      // Restricted storage still permits acknowledgement for this session.
    }
    emit(next);
  }

  return {
    getSnapshot: () => snapshot,
    getServerSnapshot: () => null,
    subscribe(listener: () => void) {
      listeners.add(listener);
      if (listeners.size === 1) {
        disconnect = environment.subscribe((key) => {
          if (key === null || key.startsWith(prefix)) refresh();
        });
        refresh();
      }
      return () => {
        listeners.delete(listener);
        if (!listeners.size) disconnect?.();
      };
    },
    markSeen(events: readonly ActivityEvent[]) {
      const next = new Set(snapshot ?? []);
      for (const event of events) {
        const token = activityToken(event);
        if (next.has(token)) continue;
        next.add(token);
        try {
          environment.storage()?.setItem(prefix + token, "1");
        } catch {
          // Do not block the staff workflow if storage is disabled or full.
        }
      }
      emit(next);
    },
  };
}
