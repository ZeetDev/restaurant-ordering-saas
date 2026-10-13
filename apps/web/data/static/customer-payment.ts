export type CustomerPaymentMethod = "pay-at-end" | "counter";

export const customerPaymentOptions = [
  {
    id: "pay-at-end",
    title: "Pay at end",
    description: "Settle your table bill before you leave.",
    icon: "receipt",
    recommended: true,
    available: true,
  },
  {
    id: "online",
    title: "UPI / online",
    description: "Not available at this restaurant.",
    icon: "online",
    recommended: false,
    available: false,
  },
  {
    id: "counter",
    title: "Pay at counter",
    description: "Pay for this order with our team.",
    icon: "counter",
    recommended: false,
    available: true,
  },
] as const;

export const customerPaymentMessages = {
  "pay-at-end": {
    title: "No payment now. This order goes on your table bill.",
    footer: "Pay at end",
  },
  counter: {
    title: "Send your order, then pay at the counter.",
    footer: "Pay at counter",
  },
} as const;
