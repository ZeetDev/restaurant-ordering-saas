import { toast } from "@workspace/ui/components/m3e/sonner";

import type { createRestaurantPreviewStore } from "./restaurant-preview";
import type { PreviewCommand, RestaurantPreviewState } from "./restaurant-preview-model";
import { applyPreviewCommand } from "./restaurant-preview-model";

type Workspace = { scope: string; revision: number; state: RestaurantPreviewState };
type Change = { id: string; command: PreviewCommand };

let scope = "";
let flush: (() => Promise<boolean>) | undefined;
export async function flushLocalWorkspace() {
  return (await flush?.()) ?? true;
}

export function connectLocalWorkspace(
  store: ReturnType<typeof createRestaurantPreviewStore>,
  connectBrowser: () => void,
) {
  let saved: Workspace | undefined;
  let pending: Change[] = [];
  let syncing: Promise<boolean> | undefined;
  const endpoint = "/api/local-workspace";
  const notice = "local-workspace-save";

  function report(message: string) {
    toast.error(message, { id: notice });
  }

  function publish() {
    if (!saved) return;
    let state = saved.state;
    for (const { command } of pending) {
      try {
        state = applyPreviewCommand(state, command);
      } catch {
        // The server will confirm or decline this change against its saved state.
      }
    }
    store.connectRemote(state, enqueue, scope);
  }

  function enqueue(command: PreviewCommand) {
    pending.push({ id: crypto.randomUUID(), command });
    void sync();
  }

  async function run() {
    try {
      if (!saved || !pending.length) {
        const response = await fetch(endpoint, { cache: "no-store" });
        if (!saved && (response.status === 401 || response.status === 404)) {
          connectBrowser();
          return true;
        }
        if (response.status === 401) {
          window.location.reload();
          return false;
        }
        if (!response.ok) throw new Error();
        const next = (await response.json()) as Workspace;
        if (scope && scope !== next.scope) {
          window.location.reload();
          return false;
        }
        scope = next.scope;
        if (next.revision !== saved?.revision) {
          saved = next;
          publish();
        }
      }
      let accepted = true;
      while (pending.length) {
        const change = pending[0]!;
        const response = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...change, scope }),
        });
        if (response.status === 401) {
          report("Your local account changed. Your last change couldn’t be saved.");
          return false;
        }
        if (response.status === 409) {
          accepted = false;
          const { message } = (await response.json()) as { message?: string };
          report(message || "Your change couldn’t be saved.");
        } else {
          if (!response.ok) throw new Error();
          saved = (await response.json()) as Workspace;
        }
        pending = pending.slice(1);
        publish();
      }
      return accepted;
    } catch {
      report(
        saved
          ? "Couldn’t save to your PC. Retrying…"
          : "Couldn’t open the local workspace. Retrying…",
      );
      return false;
    }
  }

  function sync() {
    return (syncing ??= run().finally(() => {
      syncing = undefined;
    }));
  }

  flush = sync;
  void sync().then(() => {
    if (!saved && store.getReady()) return;
    window.addEventListener("focus", () => void sync());
    window.addEventListener("online", () => void sync());
    window.addEventListener("beforeunload", (event) => {
      if (pending.length) event.preventDefault();
    });
    window.setInterval(() => {
      if (!document.hidden || pending.length) void sync();
    }, 2500);
  });
}
