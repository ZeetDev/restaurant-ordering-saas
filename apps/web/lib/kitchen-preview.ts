import type { KitchenMenuState } from "../data/static/kitchen-menu";
// @ts-expect-error Native Node tests load TypeScript source directly.
import { kitchenMenuPreview } from "../data/static/kitchen-menu.ts";
import type { KitchenStatus, KitchenTicket } from "../data/static/kitchen-queue";
// @ts-expect-error Native Node tests load TypeScript source directly.
import { kitchenQueuePreview } from "../data/static/kitchen-queue.ts";
import type { KitchenPreferences } from "../data/static/kitchen-settings";
// @ts-expect-error Native Node tests load TypeScript source directly.
import { kitchenPreferencesPreview } from "../data/static/kitchen-settings.ts";

// @ts-expect-error Native Node tests load TypeScript source directly.
import { changeKitchenAvailability } from "./kitchen-menu.ts";
// @ts-expect-error Native Node tests load TypeScript source directly.
import { transitionKitchenTicket } from "./kitchen-queue.ts";

export type KitchenSession = "active" | "locked" | "signed-out";
export type KitchenPreviewState = {
  tickets: KitchenTicket[];
  menu: KitchenMenuState;
  preferences: KitchenPreferences;
  session: KitchenSession;
  connected: boolean;
  orderingPaused: boolean;
  orderingRevision: number;
  viewRevision: number;
  retryAttempts: number;
};
export type KitchenPreviewCommand =
  | { type: "ticket"; id: string; status: KitchenStatus; reason?: string }
  | { type: "availability"; ids: readonly string[]; available: boolean }
  | { type: "reset-queue" }
  | { type: "reset-menu" }
  | { type: "preferences"; patch: Partial<KitchenPreferences> }
  | { type: "ordering"; paused: boolean }
  | { type: "session"; session: KitchenSession }
  | { type: "connection"; connected: boolean }
  | { type: "retry" };

export function initialKitchenPreview(connected = true): KitchenPreviewState {
  return {
    tickets: kitchenQueuePreview,
    menu: kitchenMenuPreview,
    preferences: { ...kitchenPreferencesPreview },
    session: "active",
    connected,
    orderingPaused: false,
    orderingRevision: 0,
    viewRevision: 0,
    retryAttempts: 0,
  };
}

export function canChangeKitchenData(state: KitchenPreviewState) {
  return state.connected && state.session === "active";
}

/** Local design commands only. Recovery and session changes never reset working data. */
export function kitchenPreviewReducer(
  state: KitchenPreviewState,
  command: KitchenPreviewCommand,
): KitchenPreviewState {
  if (command.type === "session") {
    if (command.session === state.session) return state;
    return {
      ...state,
      session: command.session,
      viewRevision: state.viewRevision + (command.session === "active" ? 1 : 0),
    };
  }
  if (command.type === "connection") {
    if (state.connected === command.connected) return state;
    return {
      ...state,
      connected: command.connected,
      retryAttempts: 0,
      viewRevision: state.viewRevision + (command.connected ? 1 : 0),
    };
  }
  if (state.session !== "active") return state;
  if (command.type === "retry")
    return state.connected ? state : { ...state, retryAttempts: state.retryAttempts + 1 };
  if (command.type === "preferences") {
    const preferences = { ...state.preferences, ...command.patch };
    if (
      ![8, 12, 15, 20].includes(preferences.attentionMinutes) ||
      !["oldest", "newest", "table"].includes(preferences.queueSort)
    )
      return state;
    return { ...state, preferences };
  }
  if (!canChangeKitchenData(state)) return state;
  if (command.type === "ticket") {
    const current = state.tickets.find((ticket) => ticket.id === command.id);
    if (!current) return state;
    const next = transitionKitchenTicket(current, command.status, command.reason);
    return next === current
      ? state
      : { ...state, tickets: state.tickets.map((ticket) => (ticket === current ? next : ticket)) };
  }
  if (command.type === "availability") {
    const menu = changeKitchenAvailability(state.menu, command.ids, command.available);
    return menu === state.menu ? state : { ...state, menu };
  }
  if (command.type === "reset-queue")
    return {
      ...state,
      tickets: kitchenQueuePreview.map((sample) => {
        const current = state.tickets.find((ticket) => ticket.id === sample.id);
        if (!current) return sample;
        const changed =
          current.status !== sample.status || current.rejectionReason !== sample.rejectionReason;
        return { ...sample, revision: current.revision + (changed ? 1 : 0) };
      }),
    };
  if (command.type === "reset-menu")
    return {
      ...state,
      menu: {
        ...kitchenMenuPreview,
        sequence: state.menu.sequence,
        items: kitchenMenuPreview.items.map((sample) => {
          const current = state.menu.items.find((item) => item.id === sample.id);
          if (!current) return sample;
          return {
            ...sample,
            revision: current.revision + (current.available !== sample.available ? 1 : 0),
          };
        }),
      },
    };
  if (command.type === "ordering")
    return command.paused === state.orderingPaused
      ? state
      : { ...state, orderingPaused: command.paused, orderingRevision: state.orderingRevision + 1 };
  return state;
}
