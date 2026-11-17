export type AdminRecordFilters = {
  query: string;
  from: string;
  to: string;
  status: string;
  source: string;
  payment: string;
  method: string;
  actor: string;
  page: number;
};
export const adminRecordFilterSeed: AdminRecordFilters = {
  query: "",
  from: "2026-10-18",
  to: "2026-10-18",
  status: "all",
  source: "all",
  payment: "all",
  method: "all",
  actor: "all",
  page: 1,
};
export const adminOrderStatuses = [
  "New",
  "Accepted",
  "Preparing",
  "Ready",
  "Picked up",
  "Served",
  "Rejected",
  "Canceled",
  "Recorded",
] as const;
export const adminOrderPayments = [
  "Paid",
  "Due at settlement",
  "Not charged",
  "Refund review",
  "Refunded",
  "Not recorded",
] as const;
export const adminPaymentStatuses = ["Completed", "Pending", "Failed", "Refunded"] as const;
export const adminRecordPageSize = 8;

export type AdminBillingSettings = {
  guestMethods: { later: boolean; counter: boolean; upi: boolean };
  cashierMethods: { Cash: boolean; UPI: boolean; Other: boolean };
  serviceFee: string;
  taxPercent: string;
  receiptFooter: string;
  showItemNotes: boolean;
  upiLabel: string;
  chargeLabel: string;
  chargeMode: "flat" | "percent";
  roundOff: boolean;
};
// A proposed setup only. Operational checkout and recorded bills retain their existing rules.
export const adminBillingSeed: AdminBillingSettings = {
  guestMethods: { later: true, counter: true, upi: false },
  cashierMethods: { Cash: true, UPI: true, Other: true },
  serviceFee: "30",
  taxPercent: "5",
  receiptFooter: "Thank you for dining with us!",
  showItemNotes: true,
  upiLabel: "UPI at counter",
  chargeLabel: "Service charge",
  chargeMode: "flat",
  roundOff: false,
};
export const adminGuestMethodLabels = {
  later: "Pay after the meal",
  counter: "Pay at counter",
  upi: "UPI / online preview",
} as const;
export const adminBillSafetyRules = [
  "Only accepted, non-rejected orders enter the table bill.",
  "Cashier verifies manual payments; an online provider must confirm online payments.",
  "New orders are locked while the final bill is being settled.",
  "A visit closes only after payment settlement. Kitchen preparation and payment remain separate.",
] as const;
