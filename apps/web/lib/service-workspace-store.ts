import type { WorkspaceView } from "./service-workspace";

type PreferenceStorage = Pick<Storage, "getItem" | "setItem">;
type WorkspacePreference = {
  view: WorkspaceView;
  ready: boolean;
  storageIssue: string;
};

function storageKey(scope: string) {
  return `workspace-view:preview-v1:${encodeURIComponent(scope)}`;
}

/** Presentation preference only. This store never grants a responsibility or changes service data. */
export function createServiceWorkspaceStore(scope: string, fallback: WorkspaceView = "combined") {
  if (!scope.trim()) throw new Error("Workspace preferences require an audience scope.");
  const serverSnapshot: WorkspacePreference = { view: fallback, ready: false, storageIssue: "" };
  let snapshot = serverSnapshot;
  let storage: PreferenceStorage | undefined;
  let connected = false;
  const listeners = new Set<() => void>();
  function update(next: WorkspacePreference) {
    if (
      snapshot.view === next.view &&
      snapshot.ready === next.ready &&
      snapshot.storageIssue === next.storageIssue
    )
      return;
    snapshot = next;
    for (const listener of listeners) listener();
  }
  function refresh() {
    if (!storage) return;
    let raw: string | null;
    try {
      raw = storage.getItem(storageKey(scope));
    } catch {
      storage = undefined;
      update({
        ...snapshot,
        storageIssue:
          "Your workspace choice is kept in this tab while browser storage is unavailable.",
      });
      return;
    }
    if (!raw) {
      update({ ...snapshot, view: fallback, storageIssue: "" });
      return;
    }
    try {
      const saved: unknown = JSON.parse(raw);
      if (
        saved &&
        typeof saved === "object" &&
        "view" in saved &&
        (saved.view === "combined" || saved.view === "dedicated")
      )
        update({ ...snapshot, view: saved.view, storageIssue: "" });
      else
        update({
          ...snapshot,
          storageIssue: "Your saved workspace choice could not be read. Choose a view again.",
        });
    } catch {
      update({
        ...snapshot,
        storageIssue: "Your saved workspace choice could not be read. Choose a view again.",
      });
    }
  }
  return {
    getSnapshot: () => snapshot,
    getServerSnapshot: () => serverSnapshot,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    connect(nextStorage?: PreferenceStorage) {
      if (connected) return;
      connected = true;
      storage = nextStorage;
      refresh();
      update({
        ...snapshot,
        ready: true,
        storageIssue:
          snapshot.storageIssue ||
          (storage
            ? ""
            : "Your workspace choice is kept in this tab while browser storage is unavailable."),
      });
    },
    refresh,
    setView(view: WorkspaceView) {
      if (view !== "combined" && view !== "dedicated")
        throw new Error("Choose Combined service or Separate role panels.");
      let storageIssue = snapshot.storageIssue;
      try {
        if (storage) {
          storage.setItem(storageKey(scope), JSON.stringify({ view }));
          storageIssue = "";
        }
      } catch {
        storage = undefined;
        storageIssue =
          "Your workspace choice is kept in this tab while browser storage is unavailable.";
      }
      update({ view, ready: true, storageIssue });
    },
  };
}

const stores = new Map<string, ReturnType<typeof createServiceWorkspaceStore>>();
const connectedScopes = new Set<string>();

export function serviceWorkspacePreferences(scope: string, fallback: WorkspaceView = "combined") {
  let store = stores.get(scope);
  if (!store) {
    store = createServiceWorkspaceStore(scope, fallback);
    stores.set(scope, store);
  }
  return store;
}

export function connectServiceWorkspace(scope: string, fallback: WorkspaceView = "combined") {
  const store = serviceWorkspacePreferences(scope, fallback);
  if (typeof window === "undefined" || connectedScopes.has(scope)) return store;
  connectedScopes.add(scope);
  try {
    store.connect(window.localStorage);
  } catch {
    store.connect();
  }
  window.addEventListener("storage", (event) => {
    try {
      if (
        event.storageArea === window.localStorage &&
        (event.key === null || event.key === storageKey(scope))
      )
        store.refresh();
    } catch {
      // A blocked storage area leaves this tab's presentation preference usable.
    }
  });
  window.addEventListener("pageshow", store.refresh);
  return store;
}
