"use client";

import { useEffect, useSyncExternalStore } from "react";

import type { WorkspaceView } from "./service-workspace";
import { connectServiceWorkspace, serviceWorkspacePreferences } from "./service-workspace-store";

export function useServiceWorkspace(scope: string, fallback: WorkspaceView = "combined") {
  const store = serviceWorkspacePreferences(scope, fallback);
  const snapshot = useSyncExternalStore(
    store.subscribe,
    store.getSnapshot,
    store.getServerSnapshot,
  );
  useEffect(() => {
    connectServiceWorkspace(scope, fallback);
  }, [scope, fallback]);
  return { ...snapshot, setView: store.setView };
}
