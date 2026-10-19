// One fixed design snapshot. No live arrivals, changing revisions, or payment commands.
export const cashierSnapshotLabel = "12:24 PM";

export type CashierPreviewRecord = {
  id: string;
  revision: string;
  kind: "bill" | "token" | "unpaid";
  table: number;
  visit: string;
  orders: number;
  minutes: number;
  note: string;
  items: readonly { name: string; quantity: number; amount: number }[];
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
];

// Completed sample receipts only. Method shares and collected total derive from these rows.
export const cashierReceipts = [
  { id: "RC-3021", method: "UPI", amount: 1240 },
  { id: "RC-3020", method: "Cash", amount: 980 },
  { id: "RC-3019", method: "UPI", amount: 6740 },
  { id: "RC-3018", method: "Cash", amount: 3340 },
  { id: "RC-3017", method: "Other", amount: 540 },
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

export function cashierMoney(amount: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}
