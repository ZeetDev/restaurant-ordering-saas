// @ts-expect-error Native Node tests load TypeScript source directly.
import { adminMenuCategories } from "./admin-menu.ts";

export type AdminProfileDraft = {
  name: string;
  outlet: string;
  initials: string;
  email: string;
  phone: string;
  address: string;
  logo: string;
  welcome: string;
};
export type AdminRulesDraft = {
  customerOrdering: boolean;
  requireAcceptance: boolean;
  itemInstructions: boolean;
  assistedOrders: boolean;
  serviceRequests: boolean;
  billRequests: boolean;
  visitStart: "staff";
  guestCount: "ask" | "table-seats";
  message: string;
};
export type AdminNotificationDraft = {
  kitchenAttention: boolean;
  counterTokens: boolean;
  newOrders: boolean;
  readyOrders: boolean;
  serviceRequests: boolean;
  billHandoffs: boolean;
  sound: boolean;
  volume: string;
  reminderMinutes: string;
  kitchenLabel: string;
  floorLabel: string;
  cashierLabel: string;
};
export type AdminCategoryDraft = {
  id: string;
  name: string;
  description: string;
  visible: boolean;
};
export type AdminSetupValues = {
  profile: AdminProfileDraft;
  rules: AdminRulesDraft;
  notifications: AdminNotificationDraft;
  categories: AdminCategoryDraft[];
};
export type AdminSetupKind = keyof AdminSetupValues;
export type AdminSetupDrafts = {
  [K in AdminSetupKind]: { revision: number; value: AdminSetupValues[K] };
};
export type AdminSetupCommand = {
  [K in AdminSetupKind]: {
    type: "adminSetupDraft";
    kind: K;
    value: AdminSetupValues[K];
    expectedRevision: number;
  };
}[AdminSetupKind];
export function adminConfigurationSeed(): AdminSetupDrafts {
  return {
    profile: {
      revision: 0,
      value: {
        name: "Spice Garden",
        outlet: "Main Outlet",
        initials: "SG",
        email: "hello@example.com",
        phone: "+91 98765 43210",
        address: "Sample address · Add the restaurant’s real address before live setup.",
        logo: "",
        welcome: "Welcome! Order at your own pace and enjoy your meal.",
      },
    },
    rules: {
      revision: 0,
      value: {
        customerOrdering: true,
        requireAcceptance: true,
        itemInstructions: true,
        assistedOrders: true,
        serviceRequests: true,
        billRequests: true,
        visitStart: "staff",
        guestCount: "ask",
        message: "Please ask your table team if you need help with an order.",
      },
    },
    notifications: {
      revision: 0,
      value: {
        newOrders: true,
        kitchenAttention: true,
        counterTokens: true,
        readyOrders: true,
        serviceRequests: true,
        billHandoffs: true,
        sound: false,
        volume: "40",
        reminderMinutes: "5",
        kitchenLabel: "Kitchen station",
        floorLabel: "Floor tablet",
        cashierLabel: "Cashier counter",
      },
    },
    categories: {
      revision: 0,
      value: adminMenuCategories.map((category: { id: string; label: string }) => ({
        id: category.id,
        name: category.label,
        description: "",
        visible: true,
      })),
    },
  };
}
export const adminConfigurationLinks = [
  {
    kind: "profile",
    title: "Restaurant profile",
    href: "/admin/setup/profile",
    description: "Restaurant identity, outlet, logo and welcome text.",
    group: "Restaurant setup",
  },
  {
    kind: "categories",
    title: "Category setup",
    href: "/admin/menu/categories",
    description: "Review menu sections, visibility and ordering.",
    group: "Menu & billing",
  },
  {
    kind: "billing",
    title: "Payment & bill settings",
    href: "/admin/settings/payments",
    description: "Payment choices and a sample bill calculation.",
    group: "Menu & billing",
  },
  {
    kind: "rules",
    title: "Ordering & visit rules",
    href: "/admin/setup/ordering",
    description: "Review how guests and staff use a table visit.",
    group: "Restaurant setup",
  },
  {
    kind: "notifications",
    title: "Notifications & devices",
    href: "/admin/settings/notifications",
    description: "Role alerts, registered browsers and device checks.",
    group: "Team & devices",
  },
  {
    kind: "staff",
    title: "Staff & access",
    href: "/admin/staff",
    description: "Individual accounts and primary role responsibilities.",
    group: "Team & devices",
  },
  {
    kind: "tables",
    title: "Tables & QR",
    href: "/admin/tables",
    description: "Physical tables, permanent identities and QR previews.",
    group: "Restaurant setup",
  },
  {
    kind: "checklist",
    title: "Go-live checklist",
    href: "/admin/setup/checklist",
    description: "Record preview reviews and see live-service requirements.",
    group: "Restaurant setup",
  },
] as const;
export const adminVisitSafeguards = [
  "Kitchen owns preparation; Floor Staff handles ready, picked up and served transitions.",
  "Bill handoff locks new food orders. Cashier owns settlement and visit closure.",
  "A printed QR identifies only the restaurant and table, never a guest visit.",
  "Reconnects must preserve work and prevent duplicate requests, orders and payments.",
] as const;
export const adminLiveRequirements = [
  "Authenticated, restaurant-scoped roles and server-authorized commands.",
  "Server-authoritative prices, availability, visits and bills with idempotent retries.",
  "Verified payment-provider or Cashier outcomes and authoritative visit closure.",
  "Live updates, reconnect recovery, guest visit privacy and cross-device unread persistence.",
  "Verified public QR domain, deployed assets, tested hardware and desktop/mobile sign-off.",
] as const;

export const adminConfigurationHeaders: Record<string, { title: string; description: string }> = {
  "/admin/menu/categories": {
    title: "Category setup",
    description: "Manage customer menu sections, visibility and display order.",
  },
  "/admin/setup/profile": {
    title: "Restaurant profile",
    description: "Review restaurant identity, outlet and contact details.",
  },
  "/admin/setup/ordering": {
    title: "Ordering & visit rules",
    description: "Manage guest and staff ordering controls with required visit safeguards.",
  },
  "/admin/settings/notifications": {
    title: "Notifications & devices",
    description: "Manage role alerts, browser registration and device tests.",
  },
  "/admin/settings": {
    title: "Settings overview",
    description: "Find restaurant, menu, payment, team and device settings.",
  },
  "/admin/setup/checklist": {
    title: "Go-live checklist",
    description: "Review saved design versions and see the remaining live-service requirements.",
  },
};
