import { cashierBillRequests } from "./cashier-dashboard";

// Design fixtures only. These are the same visits and amounts as the dashboard.
export const cashierRequestedBills = cashierBillRequests.map((bill, index) => ({
  ...bill,
  source: index % 2 === 0 ? "Guest" : "Floor staff",
  requestedAt: `12:${String(24 - bill.minutes).padStart(2, "0")} PM`,
  requestedBy: index % 2 === 0 ? `Guest at Table ${bill.table}` : "Priya · Floor staff",
  orderIds: bill.items.map((_, itemIndex) => `R-${180 + index * 10 + itemIndex}`),
  previousPaid: 0,
}));

export type CashierRequestedBill = (typeof cashierRequestedBills)[number];
export const cashierPaymentMethods = ["Cash", "UPI", "Other"] as const;
export type CashierPaymentMethod = (typeof cashierPaymentMethods)[number];
export const cashierBillPreviewOutcomes = [
  { value: "recorded", label: "Payment recorded" },
  { value: "pending", label: "Verification pending" },
  { value: "failed", label: "Recording failed" },
] as const;
