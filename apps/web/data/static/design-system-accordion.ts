export const accordionExamples = [
  {
    id: "ordering",
    title: "How does table ordering work?",
    content:
      "Browse the menu, add your favourites, and review the cart. Choose a payment method before sending the order to your table team.",
  },
  {
    id: "payment",
    title: "When do I pay for my order?",
    content:
      "Choose to settle after your meal, pay online with UPI, or take a payment token to the counter. Available methods depend on the restaurant.",
  },
  {
    id: "allergies",
    title: "Can I request a change to a dish?",
    content:
      "Add a special instruction before sending your order. For allergies or dietary concerns, speak directly with the restaurant team.",
  },
] as const;

export const accordionVariants = [
  {
    variant: "default",
    title: "Divided",
    description: "Quiet separators for FAQs and content that already has a clear home.",
  },
  {
    variant: "outline",
    title: "Outlined",
    description: "One boundary groups related questions without giving every row a separate card.",
  },
  {
    variant: "separated",
    title: "Separated",
    description: "Individual surfaces give independent sections a little more space.",
  },
  {
    variant: "soft",
    title: "Soft",
    description: "Tinted surfaces and a selected background create a gentle emphasis.",
  },
] as const;

export const accordionSizes = [
  { size: "sm", label: "Small", height: 48 },
  { size: "md", label: "Medium", height: 56 },
  { size: "lg", label: "Large", height: 64 },
] as const;
