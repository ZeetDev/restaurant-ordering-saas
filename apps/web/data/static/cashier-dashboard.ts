import type { Checkout } from "../../lib/customer-checkout";
// One fixed design snapshot. No live arrivals, changing revisions, or payment commands.
export const cashierSnapshotLabel = "12:24 PM";

export type CashierPreviewRecord = {
  checkout?: Checkout;
  unavailableItemIds?: readonly string[];
  pricing?: "catalog";
  previousPaid?: number;
  billRequested?: boolean;
  id: string;
  revision: string;
  kind: "bill" | "token" | "unpaid";
  table: number;
  visit: string;
  orders: number;
  minutes: number;
  visitMinutes?: number;
  note: string;
  preparationNotes?: readonly string[];
  items: readonly {
    lineId?: string;
    selectedOptions?: Checkout["lines"][number]["selectedOptions"];
    name: string;
    quantity: number;
    amount: number;
    instructions?: string;
  }[];
  charges: number;
};

export const cashierBillRequests: readonly CashierPreviewRecord[] = [
  {
    id: "bill:V-2026-00121",
    revision: "1",
    kind: "bill",
    table: 4,
    visit: "V-2026-00121",
    orders: 4,
    minutes: 5,
    note: "Guest requested the final bill. New food ordering is locked for settlement.",
    items: [
      { name: "Manchow soup", quantity: 2, amount: 320 },
      { name: "Veg pizza", quantity: 1, amount: 280 },
      { name: "Hakka noodles", quantity: 2, amount: 360 },
      { name: "Cold drink", quantity: 2, amount: 160 },
    ],
    charges: 120,
  },
  {
    id: "bill:V-2026-00127",
    revision: "1",
    kind: "bill",
    table: 10,
    visit: "V-2026-00127",
    orders: 3,
    minutes: 2,
    note: "Floor staff handed over the bill. Verify the amount before collecting payment.",
    items: [
      { name: "Manchow soup", quantity: 2, amount: 320 },
      { name: "Veg pizza", quantity: 1, amount: 280 },
      { name: "Paneer wrap", quantity: 2, amount: 280 },
    ],
    charges: 100,
  },
  {
    id: "bill:V-2026-00131",
    revision: "1",
    kind: "bill",
    table: 1,
    visit: "V-2026-00131",
    orders: 3,
    minutes: 1,
    note: "Floor staff handed over the final bill. New food ordering is locked for settlement.",
    items: [
      { name: "Paneer butter masala", quantity: 1, amount: 280 },
      { name: "Butter naan", quantity: 4, amount: 200 },
      { name: "Sweet lassi", quantity: 2, amount: 180 },
    ],
    charges: 60,
  },
  {
    id: "bill:V-2026-00132",
    revision: "1",
    kind: "bill",
    table: 2,
    visit: "V-2026-00132",
    orders: 2,
    minutes: 1,
    note: "Floor staff handed over the final bill. New food ordering is locked for settlement.",
    items: [
      { name: "Veg biryani", quantity: 2, amount: 480 },
      { name: "Raita", quantity: 1, amount: 60 },
    ],
    charges: 40,
  },
  {
    id: "bill:V-2026-00133",
    revision: "1",
    kind: "bill",
    table: 5,
    visit: "V-2026-00133",
    orders: 2,
    minutes: 0,
    note: "Floor staff handed over the final bill. New food ordering is locked for settlement.",
    items: [
      { name: "Masala dosa", quantity: 2, amount: 280 },
      { name: "Filter coffee", quantity: 2, amount: 120 },
    ],
    charges: 20,
  },
  {
    id: "bill:V-2026-00134",
    revision: "1",
    kind: "bill",
    table: 9,
    visit: "V-2026-00134",
    orders: 3,
    minutes: 0,
    note: "Floor staff handed over the final bill. New food ordering is locked for settlement.",
    items: [
      { name: "Dal tadka", quantity: 1, amount: 220 },
      { name: "Jeera rice", quantity: 2, amount: 320 },
      { name: "Gulab jamun", quantity: 2, amount: 160 },
    ],
    charges: 50,
  },
];

export const cashierCounterTokens: readonly CashierPreviewRecord[] = [
  {
    id: "A106",
    revision: "1",
    kind: "token",
    table: 12,
    visit: "V-2026-00130",
    orders: 0,
    minutes: 7,
    note: "Confirm the guest, items, final amount, and payment before sending to kitchen.",
    items: [
      { name: "Manchow soup", quantity: 1, amount: 160 },
      { name: "French fries", quantity: 1, amount: 100 },
      { name: "Cold drink", quantity: 1, amount: 80 },
    ],
    charges: 0,
  },
  {
    id: "A105",
    revision: "1",
    kind: "token",
    table: 3,
    visit: "V-2026-00129",
    orders: 0,
    minutes: 4,
    note: "Guest will pay at the counter. This token has not created a kitchen order.",
    items: [
      { name: "Veg pizza", quantity: 1, amount: 280 },
      { name: "Paneer tikka", quantity: 1, amount: 240 },
      { name: "Cold drink", quantity: 2, amount: 160 },
    ],
    charges: 0,
  },
  {
    id: "A104",
    revision: "1",
    kind: "token",
    table: 7,
    visit: "V-2026-00128",
    orders: 0,
    minutes: 2,
    note: "Guest will pay at the counter. This token has not created a kitchen order.",
    items: [
      { name: "Manchow soup", quantity: 1, amount: 160 },
      { name: "Personal veg pizza", quantity: 1, amount: 180 },
      { name: "Cold drink", quantity: 1, amount: 80 },
    ],
    charges: 0,
  },
  {
    id: "A107",
    revision: "1",
    kind: "token",
    table: 11,
    visit: "V-2026-00151",
    orders: 0,
    minutes: 1,
    note: "Verify the guest and payment before creating a kitchen order.",
    items: [
      { name: "Paneer wrap", quantity: 2, amount: 280 },
      { name: "Lime soda", quantity: 2, amount: 160 },
    ],
    charges: 0,
  },
  {
    id: "A108",
    revision: "1",
    kind: "token",
    table: 13,
    visit: "V-2026-00153",
    orders: 0,
    minutes: 1,
    note: "Verify the guest and payment before creating a kitchen order.",
    items: [
      { name: "Veg burger", quantity: 2, amount: 300 },
      { name: "French fries", quantity: 1, amount: 100 },
    ],
    charges: 0,
  },
  {
    id: "A109",
    revision: "1",
    kind: "token",
    table: 14,
    visit: "V-2026-00154",
    orders: 0,
    minutes: 0,
    note: "Verify the guest and payment before creating a kitchen order.",
    items: [
      { name: "Hakka noodles", quantity: 1, amount: 180 },
      { name: "Cold drink", quantity: 1, amount: 80 },
    ],
    charges: 0,
  },
];

export const cashierUnpaidVisits: readonly CashierPreviewRecord[] = [
  {
    id: "visit:V-2026-00118",
    revision: "1",
    kind: "unpaid",
    table: 8,
    visit: "V-2026-00118",
    orders: 2,
    minutes: 74,
    note: "Guest is still seated. Confirm the table's status with floor staff; no bill has been requested.",
    items: [
      { name: "Manchow soup", quantity: 2, amount: 320 },
      { name: "Veg fried rice", quantity: 1, amount: 220 },
    ],
    charges: 0,
  },
  {
    id: "visit:V-2026-00122",
    revision: "1",
    kind: "unpaid",
    table: 6,
    visit: "V-2026-00122",
    orders: 1,
    minutes: 42,
    note: "No bill request yet. Keep the visit open while confirming with floor staff.",
    items: [{ name: "Manchow soup", quantity: 2, amount: 320 }],
    charges: 0,
  },
  {
    id: "visit:V-2026-00135",
    revision: "1",
    kind: "unpaid",
    table: 15,
    visit: "V-2026-00135",
    orders: 2,
    minutes: 35,
    note: "Guest is still seated. No bill requested; confirm with floor staff before settlement.",
    items: [
      { name: "Paneer tikka", quantity: 2, amount: 480 },
      { name: "Butter naan", quantity: 2, amount: 100 },
    ],
    charges: 30,
  },
  {
    id: "visit:V-2026-00136",
    revision: "1",
    kind: "unpaid",
    table: 16,
    visit: "V-2026-00136",
    orders: 2,
    minutes: 28,
    note: "Guest is still seated. No bill requested; confirm with floor staff before settlement.",
    items: [
      { name: "Veg fried rice", quantity: 2, amount: 440 },
      { name: "Manchow soup", quantity: 2, amount: 320 },
    ],
    charges: 40,
  },
  {
    id: "visit:V-2026-00137",
    revision: "1",
    kind: "unpaid",
    table: 17,
    visit: "V-2026-00137",
    orders: 2,
    minutes: 16,
    note: "Guest is still seated. No bill requested; confirm with floor staff before settlement.",
    items: [
      { name: "Veg pizza", quantity: 2, amount: 560 },
      { name: "Cold drink", quantity: 3, amount: 240 },
    ],
    charges: 40,
  },
];

// Completed sample receipts only. Method shares and collected total derive from these rows.
export const cashierReceipts = [
  { id: "RC-3021", method: "UPI", amount: 1240 },
  { id: "RC-3020", method: "Cash", amount: 980 },
  { id: "RC-3019", method: "UPI", amount: 6740 },
  { id: "RC-3018", method: "Cash", amount: 3340 },
  { id: "RC-3017", method: "Other", amount: 540 },
  { id: "RC-3016", method: "UPI", amount: 860 },
  { id: "RC-3015", method: "Cash", amount: 620 },
  { id: "RC-3014", method: "UPI", amount: 1480 },
  { id: "RC-3013", method: "Other", amount: 720 },
  { id: "RC-3012", method: "Cash", amount: 450 },
] as const;

export const cashierCollected = cashierReceipts.reduce((sum, row) => sum + row.amount, 0);
export const cashierPaymentMix = ["UPI", "Cash", "Other"].map((method) => ({
  label: method,
  amount: cashierReceipts
    .filter((row) => row.method === method)
    .reduce((sum, row) => sum + row.amount, 0),
}));
export const cashierCounts = {
  billRequests: cashierBillRequests.length,
  counterTokens: cashierCounterTokens.length,
};
export const cashierDashboardRecords = [
  ...cashierBillRequests,
  ...cashierCounterTokens,
  ...cashierUnpaidVisits,
];
export const cashierPreviewActivity = cashierDashboardRecords.map((record) => ({
  id: record.id,
  revision: record.revision,
  groups: [
    "dashboard",
    record.kind === "bill"
      ? "bill-requests"
      : record.kind === "token"
        ? "counter-tokens"
        : "unpaid-visits",
  ],
}));

export function cashierRecordTotal(record: CashierPreviewRecord) {
  return record.items.reduce((sum, item) => sum + item.amount, record.charges);
}

export { formatMoney as cashierMoney } from "@workspace/ui/lib/currency";

// Local cutouts for the cashier token preview. Drinks and fries use standalone
// transparent PNGs; the sprite is retained only for burger and wrap thumbnails.
export const cashierTokenFoodImages: Record<string, { src: string; position?: string }> = {
  "Manchow soup": { src: "/images/floor-delivery/manchow-soup.png" },
  "French fries": { src: "/images/floor-delivery/french-fries.png" },
  "Cold drink": { src: "/images/floor-delivery/cold-drink.png" },
  "Veg pizza": { src: "/images/floor-delivery/veg-pizza.png" },
  "Personal veg pizza": { src: "/images/floor-delivery/veg-pizza.png" },
  "Paneer tikka": { src: "/images/menu/illustrated/paneer-tikka.png" },
  "Paneer wrap": { src: "/images/cashier-token-foods.png", position: "0% 100%" },
  "Lime soda": { src: "/images/floor-delivery/lime-soda.png" },
  "Veg burger": { src: "/images/cashier-token-foods.png", position: "100% 0%" },
  "Hakka noodles": { src: "/images/floor-delivery/veg-noodles.png" },
};
