export type KitchenPreferences = {
  newOrderSound: boolean;
  readyReminder: boolean;
  attentionWarning: boolean;
  queueSort: "oldest" | "newest" | "table";
  attentionMinutes: number;
};

export const kitchenPreferencesPreview: KitchenPreferences = {
  newOrderSound: true,
  readyReminder: true,
  attentionWarning: true,
  queueSort: "oldest",
  attentionMinutes: 12,
};

export const kitchenAlertPreferences = [
  {
    key: "newOrderSound",
    label: "Station sound",
    description:
      "Master sound for enabled Kitchen alert types. Admin controls each event separately.",
  },
  {
    key: "readyReminder",
    label: "Ready reminder",
    description: "Keep a visible reminder on the queue while food waits for floor pickup.",
  },
  {
    key: "attentionWarning",
    label: "Attention warning",
    description: "Highlight tickets older than the selected attention threshold.",
  },
] as const;

export const kitchenSortOptions = [
  { value: "oldest", label: "Oldest first" },
  { value: "newest", label: "Newest first" },
  { value: "table", label: "Table number" },
] as const;

export const kitchenThresholdOptions = [
  { value: "8", label: "8 minutes" },
  { value: "12", label: "12 minutes" },
  { value: "15", label: "15 minutes" },
  { value: "20", label: "20 minutes" },
] as const;

export const kitchenConnectionPreview = {
  lastSync: "12:23:48 PM",
  lastReady: "4 min ago",
} as const;

export const kitchenScreenPreviews = [
  {
    code: "K1",
    title: "Kitchen Queue",
    href: "/kitchen",
    description: "Nine sample tickets, queue filters, preparation notes, and kitchen actions.",
    group: "queue",
  },
  {
    code: "K2",
    title: "Kitchen Order Detail",
    href: "/kitchen/orders/R-204",
    description: "One complete ticket with preparation instructions and its next action.",
    group: "queue",
  },
  {
    code: "K3",
    title: "Menu Availability",
    href: "/kitchen/availability",
    description: "Search the sample menu and update individual items or categories.",
    group: "availability",
  },
  {
    code: "K4",
    title: "Kitchen Settings",
    href: "/kitchen/settings",
    description: "Alert preferences, service behavior, ordering controls, and station access.",
    group: "settings",
  },
  {
    code: "K5",
    title: "Connection Lost",
    href: "/kitchen/connection-lost",
    description:
      "Saved tickets remain readable while changes are paused. Retry or restore the connected preview.",
    group: "queue",
  },
  {
    code: "K6",
    title: "Queue Empty",
    href: "/kitchen/empty",
    description: "A separate zero-ticket fixture with useful checks before the next rush.",
    group: "empty",
  },
] as const;
