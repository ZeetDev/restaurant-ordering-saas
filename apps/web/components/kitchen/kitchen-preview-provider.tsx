"use client";

import {
  createContext,
  type ReactNode,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useState,
} from "react";
import { usePathname } from "next/navigation";

import { ActivityProvider } from "@workspace/ui/behavior/activity";

import { kitchenMenuActivity } from "@/lib/kitchen-menu";
import {
  initialKitchenPreview,
  kitchenPreviewReducer,
  type KitchenPreviewState,
  type KitchenSession,
} from "@/lib/kitchen-preview";
import { kitchenLane, kitchenQueueActivity } from "@/lib/kitchen-queue";
import { previewKitchenTickets } from "@/lib/restaurant-kitchen";
import { restaurantPreview } from "@/lib/restaurant-preview";
import { type PreviewCommand } from "@/lib/restaurant-preview-model";
import { usePreviewActivityScope, useRestaurantPreview } from "@/lib/use-restaurant-preview";

import { type KitchenStatus } from "@/data/static/kitchen-queue";
import { type KitchenPreferences } from "@/data/static/kitchen-settings";

type KitchenPreview = KitchenPreviewState & {
  workspaceActive: boolean;
  disconnected: boolean;
  actionError: string | null;
  updateTicket: (id: string, status: KitchenStatus, reason?: string) => string | null;
  resetQueue: () => string | null;
  setAvailability: (ids: readonly string[], available: boolean) => string | null;
  resetMenu: () => string | null;
  setPreferences: (patch: Partial<KitchenPreferences>) => void;
  setOrderingPaused: (paused: boolean) => string | null;
  setSession: (session: KitchenSession) => void;
  setConnected: (connected: boolean) => void;
  retryConnection: () => void;
};
const KitchenPreviewContext = createContext<KitchenPreview | null>(null);

export function KitchenPreviewProvider({
  children,
  actorId,
}: {
  children: ReactNode;
  actorId?: string;
}) {
  const pathname = usePathname();
  const shared = useRestaurantPreview();
  const activityPrefix = usePreviewActivityScope();
  const tickets = useMemo(() => previewKitchenTickets(shared), [shared]);
  const [actionError, setActionError] = useState<string | null>(null);
  const [state, dispatch] = useReducer(
    kitchenPreviewReducer,
    pathname !== "/kitchen/connection-lost",
    initialKitchenPreview,
  );
  const alertConfig = shared.adminSetupDrafts.notifications;
  useEffect(() => {
    if (alertConfig.revision > 0)
      dispatch({
        type: "preferences",
        patch: {
          newOrderSound: alertConfig.value.sound,
          attentionWarning: alertConfig.value.kitchenAttention,
        },
      });
  }, [
    alertConfig.revision,
    alertConfig.value.sound,
    alertConfig.value.newOrders,
    alertConfig.value.kitchenAttention,
  ]);
  const disconnected = !state.connected || pathname === "/kitchen/connection-lost";
  const workspaceActive = state.session === "active" && !disconnected;
  function run(command: PreviewCommand) {
    try {
      if (!workspaceActive)
        throw new Error("Reconnect or unlock the preview station before changing kitchen data.");
      restaurantPreview.dispatch(
        command,
        actorId ? { actorId, responsibility: "kitchen" } : undefined,
      );
      setActionError(null);
      return null;
    } catch (cause) {
      const message =
        cause instanceof Error ? cause.message : "Unable to save this preview action. Try again.";
      setActionError(message);
      return message;
    }
  }
  return (
    <KitchenPreviewContext.Provider
      value={{
        ...state,
        tickets,
        menu: shared.menu,
        orderingPaused: shared.orderingPaused,
        orderingRevision: shared.orderingRevision,
        disconnected,
        workspaceActive,
        actionError,
        updateTicket: (id, status, reason) => run({ type: "kitchenTicket", id, status, reason }),
        resetQueue: () => run({ type: "reset" }),
        setAvailability: (ids, available) => run({ type: "availability", ids, available }),
        resetMenu: () => run({ type: "resetMenu" }),
        setPreferences: (patch) => dispatch({ type: "preferences", patch }),
        setOrderingPaused: (paused) => run({ type: "ordering", paused }),
        setSession: (session) => dispatch({ type: "session", session }),
        setConnected: (connected) => dispatch({ type: "connection", connected }),
        retryConnection: () => {
          if (disconnected && state.connected) dispatch({ type: "connection", connected: false });
          dispatch({ type: "retry" });
        },
      }}
    >
      <ActivityProvider
        scope={`${activityPrefix}preview:spice-garden:${actorId ?? "demo-kitchen"}:kitchen:main-outlet:kitchen-a:queue-v1:${shared.epoch}`}
        events={[
          ...kitchenQueueActivity(
            tickets.filter(
              (ticket) => kitchenLane(ticket) !== null || ticket.status === "rejected",
            ),
            state.preferences.attentionMinutes,
          ),
          ...kitchenMenuActivity(shared.menu.items),
          ...(shared.orderingRevision
            ? [
                {
                  id: "station:ordering",
                  revision: String(shared.orderingRevision),
                  groups: ["queue", "settings"],
                },
              ]
            : []),
        ]}
      >
        {children}
      </ActivityProvider>
    </KitchenPreviewContext.Provider>
  );
}

export function useKitchenPreview() {
  const context = useContext(KitchenPreviewContext);
  if (!context) throw new Error("Kitchen preview requires KitchenPreviewProvider");
  return context;
}
