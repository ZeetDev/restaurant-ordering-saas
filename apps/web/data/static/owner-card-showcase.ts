export const ownerCardSetup = {
  restaurant: "Spice Garden",
  completedCount: 2,
  tasks: [
    {
      name: "Restaurant profile",
      description: "Check the name and contact details guests will see.",
      checks: ["Restaurant name matches the menu", "Guest contact details are up to date"],
    },
    {
      name: "Menu and prices",
      description: "Review the published menu and item prices.",
      checks: ["Each published dish has a price", "Sold-out dishes are marked"],
    },
    {
      name: "Tables and QR codes",
      description: "Review the table numbers and their menu links.",
      checks: ["Table 07 is assigned to the dining room", "Each table has its own menu link"],
    },
    {
      name: "Service notifications",
      description: "Decide which service alerts staff should receive.",
      checks: ["Kitchen receives new orders", "Cashier receives bill requests"],
    },
  ],
} as const;

export const ownerCardRecords = [
  {
    id: "menu",
    kind: "Menu item",
    name: "Charred paneer tikka",
    detail: "₹320 · Small plates",
    icon: "restaurant",
    active: "Published",
    inactive: "Draft",
    enable: "Publish item",
    disable: "Move to draft",
  },
  {
    id: "category",
    kind: "Category",
    name: "Small plates",
    detail: "6 menu items",
    icon: "category",
    active: "Visible",
    inactive: "Hidden",
    enable: "Show category",
    disable: "Hide category",
  },
  {
    id: "table",
    kind: "Table",
    name: "Table 09",
    detail: "4 seats · Window",
    icon: "table_restaurant",
    active: "Available",
    inactive: "Disabled",
    enable: "Enable table",
    disable: "Disable table",
  },
] as const;

export const ownerCardTeam = {
  name: "Mira Shah",
  initials: "MS",
  email: "mira@example.com",
  invitation: "Invitation pending",
  availablePanels: ["Kitchen", "Floor staff", "Cashier"] as const,
  assignedPanels: ["Kitchen", "Floor staff"] as const,
} as const;

export const ownerCardNotifications = [
  { id: "orders", name: "New orders", detail: "Alert the kitchen", enabled: true },
  { id: "pickup", name: "Ready for pickup", detail: "Alert floor staff", enabled: true },
  { id: "bills", name: "Bill requests", detail: "Alert the cashier", enabled: false },
] as const;

export const ownerCardQueue = [
  { id: "R-108", table: "07", minutes: 6 },
  { id: "R-109", table: "04", minutes: 4 },
  { id: "R-110", table: "12", minutes: 3 },
  { id: "R-111", table: "02", minutes: 1 },
] as const;

export const ownerCardPaymentPeriods = [
  {
    id: "today",
    label: "Today",
    amounts: [
      { label: "UPI", value: 4860, icon: "contactless" },
      { label: "Cash", value: 2140, icon: "payments" },
      { label: "Card", value: 1500, icon: "credit_card" },
    ],
  },
  {
    id: "yesterday",
    label: "Yesterday",
    amounts: [
      { label: "UPI", value: 4120, icon: "contactless" },
      { label: "Cash", value: 1960, icon: "payments" },
      { label: "Card", value: 1620, icon: "credit_card" },
    ],
  },
] as const;

export const ownerCardStory = {
  title: "Dinner starts with a scan",
  description:
    "At Table 07, guests scan the QR stand to browse the menu and add dishes. The order carries the table number through to the kitchen.",
  image: "/images/landing/flow/02-table-qr.png",
  alt: "Illustrated QR stand on a restaurant table",
} as const;
