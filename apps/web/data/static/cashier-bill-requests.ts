import { cashierBillRequests, cashierTokenFoodImages } from "./cashier-dashboard";

// Design fixtures only. These are the same visits and amounts as the dashboard.
export const cashierRequestedBills = cashierBillRequests.map((bill, index) => ({
  ...bill,
  // Sample visit duration is separate from the time since the bill request.
  visitMinutes: bill.minutes + 30,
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

// Local food imagery for every accepted item in the settlement preview.
export const cashierBillFoodImages: Record<string, string> = {
  ...Object.fromEntries(
    Object.entries(cashierTokenFoodImages).map(([name, image]) => [name, image.src]),
  ),
  "Paneer wrap": "/images/floor-delivery/veg-frankie.png",
  "Paneer butter masala": "/images/bill-food/paneer-butter-masala.png",
  "Butter naan": "/images/bill-food/butter-naan.png",
  "Sweet lassi": "/images/floor-delivery/lassi.png",
  "Veg biryani": "/images/menu/illustrated/vegetable-biryani.png",
  Raita: "/images/bill-food/raita.png",
  "Masala dosa": "/images/floor-delivery/masala-dosa.png",
  "Filter coffee": "/images/floor-delivery/filter-coffee.png",
  "Dal tadka": "/images/menu/illustrated/dhaba-style-dal.png",
  "Jeera rice": "/images/bill-food/jeera-rice.png",
  "Gulab jamun": "/images/menu/illustrated/gulab-jamun.png",
};
