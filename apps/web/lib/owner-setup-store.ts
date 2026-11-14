import type { OwnerSetupCommand, OwnerSetupState } from "./owner-onboarding";
// @ts-expect-error Native Node tests load TypeScript source directly.
import * as ownerModel from "./owner-onboarding.ts";

const { applyOwnerSetup, createOwnerSetup, parseSavedOwnerSetup } = ownerModel;

type SetupStorage = Pick<Storage, "getItem" | "setItem">;
const storageKey = "preview:owner-onboarding:v1";

/** Isolated first-use UI data, never an auth session or operational authority. */
export function createOwnerSetupStore() {
  let snapshot: OwnerSetupState | null = null;
  let storage: SetupStorage | undefined;
  let ready = false;
  let storageIssue = "";
  const listeners = new Set<() => void>();
  function emit() {
    for (const listener of listeners) listener();
  }
  function read() {
    if (!storage) return;
    try {
      const raw = storage.getItem(storageKey);
      if (!raw) return;
      const parsed = parseSavedOwnerSetup(JSON.parse(raw));
      if (!parsed.success) {
        storageIssue =
          "Saved setup couldn’t be read. A new setup can be kept in this tab; the stored copy will remain unchanged.";
        storage = undefined;
        return;
      }
      if (!snapshot || parsed.data.revision > snapshot.revision) snapshot = parsed.data;
    } catch {
      storageIssue = "Browser storage is unavailable. Keep this tab open to preserve your setup.";
    }
  }
  function persist(next: OwnerSetupState) {
    try {
      storage?.setItem(storageKey, JSON.stringify(next));
    } catch {
      storageIssue =
        "Your setup is saved for this tab only. Browser storage is unavailable; keep this tab open.";
    }
    snapshot = next;
    emit();
  }
  return {
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    getSnapshot: () => snapshot,
    getServerSnapshot: () => null,
    getReady: () => ready,
    getServerReady: () => false,
    getStorageIssue: () => storageIssue,
    connect(nextStorage?: SetupStorage) {
      storage = nextStorage;
      if (!nextStorage)
        storageIssue =
          "Setup is kept in this tab only. Browser storage is unavailable; keep this tab open.";
      read();
      ready = true;
      emit();
    },
    refresh() {
      const previous = snapshot;
      read();
      if (previous !== snapshot) emit();
    },
    start(id: string, name: string, email: string, locale?: { country: string; currency: string }) {
      read();
      if (snapshot)
        throw new Error(
          "An owner setup is already saved in this browser. Resume it instead of creating a duplicate.",
        );
      persist(createOwnerSetup(id, name, email, locale));
    },
    dispatch(command: OwnerSetupCommand, expectedRevision?: number) {
      read();
      if (!snapshot) throw new Error("Start your owner account setup first.");
      if (expectedRevision !== undefined && snapshot.revision !== expectedRevision)
        throw new Error(
          "Your setup changed in another tab. Review the updated details and try again.",
        );
      persist(applyOwnerSetup(snapshot, command));
    },
    dispatchBatch(commands: OwnerSetupCommand[], expectedRevision: number) {
      read();
      if (!snapshot) throw new Error("Start your owner account setup first.");
      if (snapshot.revision !== expectedRevision)
        throw new Error(
          "Your setup changed in another tab. Review the latest saved setup before trying again.",
        );
      // Validate the whole user action before persisting any of its steps.
      const next = commands.reduce((state, command) => applyOwnerSetup(state, command), snapshot);
      persist(next);
    },
  };
}

export const ownerSetup = createOwnerSetupStore();
let connected = false;
export function connectOwnerSetup() {
  if (connected || typeof window === "undefined") return;
  connected = true;
  try {
    ownerSetup.connect(window.localStorage);
  } catch {
    ownerSetup.connect();
  }
  window.addEventListener("storage", (event) => {
    if (event.key === storageKey) ownerSetup.refresh();
  });
  window.addEventListener("pageshow", () => ownerSetup.refresh());
}
