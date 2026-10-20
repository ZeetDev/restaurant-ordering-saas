import { cashierBillRequests } from "./cashier-dashboard";

// Design fixtures only. These are the same visits and amounts as the dashboard.
export const cashierRequestedBills = cashierBillRequests.map((bill, index) => ({
  ...bill,
  source: index === 0 ? "Guest" : "Floor staff",
  requestedAt: index === 0 ? "12:19 PM" : "12:22 PM",
  requestedBy: index === 0 ? "Guest at Table 4" : "Priya · Floor staff",
  orderIds: index === 0 ? ["R-180", "R-183", "R-187", "R-190"] : ["R-192", "R-194", "R-196"],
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
