export const publicProduct = {
  name: "Table Service",
  description: "Restaurant ordering, from the first scan to the final bill.",
} as const;

export const publicServiceSteps = [
  {
    title: "Guests scan and order",
    description:
      "Your menu, at their table. Guests choose their food and send an order without creating an account.",
  },
  {
    title: "Your team keeps it moving",
    description:
      "Kitchen prepares, floor staff serves, and requests stay connected to the right table visit.",
  },
  {
    title: "Cashier brings it together",
    description: "Review the table bill, confirm payment and close the visit with a clear handoff.",
  },
] as const;

export const publicFaqs = [
  {
    question: "Do my guests need an account?",
    answer:
      "No. Guests enter through the QR code at their table. Owner and staff accounts are separate from the guest experience.",
  },
  {
    question: "How does my team get access?",
    answer:
      "You add each person and choose their role. Kitchen, floor staff, cashiers and managers get the workspace that matches their responsibilities.",
  },
  {
    question: "Do I need to finish everything at once?",
    answer:
      "Start with your restaurant details. Add your menu, tables and team at your own pace. Your setup can be saved and resumed before you are ready to take orders.",
  },
] as const;

export const serviceExample = {
  table: "Table 7",
  visit: "Dining room · 2 guests",
  items: [
    { name: "Paneer tikka", quantity: 2, price: 220 },
    { name: "Fresh lime soda", quantity: 1, price: 80 },
  ],
  subtotal: 520,
} as const;
