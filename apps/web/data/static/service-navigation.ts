export const serviceSections = [
  { id: "orders", label: "Orders", responsibility: null, group: "orders" },
  { id: "tables", label: "Tables", responsibility: "floor", group: "dashboard" },
  { id: "requests", label: "Guest requests", responsibility: "floor", group: "service-requests" },
  { id: "manual", label: "Take an order", responsibility: "floor", group: "manual" },
  { id: "bills", label: "Bills & payments", responsibility: "cashier", group: "bill-requests" },
  { id: "unpaid", label: "Open visits", responsibility: "cashier", group: "unpaid-visits" },
  { id: "counter", label: "Counter tokens", responsibility: "cashier", group: "counter-tokens" },
  { id: "history", label: "Payment history", responsibility: "cashier", group: "payment-history" },
  {
    id: "availability",
    label: "Menu availability",
    responsibility: "kitchen",
    group: "availability",
  },
  { id: "preferences", label: "Workspace preference", responsibility: null, group: "preferences" },
] as const;
