// @ts-expect-error Native Node TypeScript tests require the source extension.
import { cashierReceipts } from "./cashier-dashboard.ts";

export const cashierSnapshotDate = "2026-10-18";
export type CashierReceipt = {
  visitSettled?: boolean;
  id: string;
  resourceId?: string;
  date: string;
  time: string;
  table: number;
  visit: string;
  method: string;
  amount: number;
  status: "Completed" | "Refunded" | "Failed" | "Pending";
  cashier: string;
  reference: string;
  note: string;
  preparationNotes?: readonly string[];
};

// Fixed historical visits are distinct from active visits, even on the same table.
export const cashierHistoryFixtures: CashierReceipt[] = [
  ...cashierReceipts.map((receipt, index) => ({
    ...receipt,
    date: cashierSnapshotDate,
    time: `${String(12 - Math.floor(index / 3)).padStart(2, "0")}:${String(20 - (index % 3) * 8).padStart(2, "0")}`,
    table: index + 1,
    visit: `V-2026-${String(100 - index).padStart(5, "0")}`,
    status: "Completed" as const,
    visitSettled: true,
    cashier: index < 7 ? "Amit Sharma" : "Neha Patel",
    reference: receipt.method === "UPI" ? `DEMO-UPI-${receipt.id}` : "",
    note: "Completed sample payment for a previous table visit.",
  })),
  {
    id: "RC-3009",
    date: "2026-10-17",
    time: "18:20",
    table: 4,
    visit: "V-2026-00084",
    method: "UPI",
    amount: 300,
    status: "Refunded",
    cashier: "Neha Patel",
    reference: "DEMO-REFUND-3009",
    note: "Full refund approved by the sample manager: duplicate collection. Original collection was on October 16. This row represents the refund only.",
  },
  {
    id: "RC-3010",
    date: "2026-10-17",
    time: "18:40",
    table: 6,
    visit: "V-2026-00085",
    method: "UPI",
    amount: 240,
    status: "Failed",
    cashier: "Neha Patel",
    reference: "DEMO-FAILED-3010",
    note: "Provider reported failure. No money collected; excluded from collections.",
  },
];
