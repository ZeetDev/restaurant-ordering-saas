"use client";

import { useEffect, useSyncExternalStore } from "react";

import { connectOwnerSetup, ownerSetup } from "./owner-setup-store";

export function useOwnerSetup() {
  const state = useSyncExternalStore(
    ownerSetup.subscribe,
    ownerSetup.getSnapshot,
    ownerSetup.getServerSnapshot,
  );
  const ready = useSyncExternalStore(
    ownerSetup.subscribe,
    ownerSetup.getReady,
    ownerSetup.getServerReady,
  );
  useEffect(connectOwnerSetup, []);
  return { state, ready, storageIssue: ownerSetup.getStorageIssue() };
}
