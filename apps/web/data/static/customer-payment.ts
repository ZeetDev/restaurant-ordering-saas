export const customerPaymentMethods = [
  {
    id: "later",
    label: "Pay after your meal",
    description: "Settle your table bill when you’re ready to leave.",
    action: "Send order",
    note: "Nothing to pay now. Only accepted orders are added to your table bill.",
  },
  {
    id: "upi",
    label: "UPI / online",
    description: "Pay now with your preferred UPI app.",
    action: "Review & pay",
    note: "Payment is confirmed first. Staff still accepts your order before preparation.",
  },
  {
    id: "counter",
    label: "Pay at counter",
    description: "Show a token to the cashier and pay before your order is sent.",
    action: "Review counter payment",
    note: "Creating a token doesn’t send a kitchen order. The cashier confirms payment first.",
  },
] as const;

export const customerUpiApps = [
  {
    id: "google-pay",
    label: "Google Pay",
    initials: "G",
    description: "Approve the payment in Google Pay.",
  },
  {
    id: "phonepe",
    label: "PhonePe",
    initials: "P",
    description: "Approve the payment in PhonePe.",
  },
  { id: "paytm", label: "Paytm", initials: "P", description: "Approve the payment in Paytm." },
  { id: "bhim", label: "BHIM UPI", initials: "B", description: "Use your BHIM UPI account." },
] as const;

export const customerOrderStages = [
  {
    id: "awaiting-staff",
    label: "Staff acceptance",
    description: "Your team confirms the order and table.",
  },
  { id: "accepted", label: "Accepted", description: "Kitchen has accepted your order." },
  { id: "preparing", label: "In the kitchen", description: "Your food is freshly prepared." },
  { id: "ready", label: "Ready for pickup", description: "Your food is ready for the table team." },
  { id: "picked-up", label: "On the way", description: "Floor staff are bringing your food." },
  { id: "served", label: "At your table", description: "Enjoy your meal." },
] as const;
