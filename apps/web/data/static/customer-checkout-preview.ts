/** Isolated design-gallery routes; never bind these links to the shared table visit. */
export const customerCheckoutPreviewSlug = "checkout-preview";
export const customerCheckoutPreviewBase = `/r/${customerCheckoutPreviewSlug}`;
export const customerCheckoutOrderingScreens = [
  { label: "Menu", href: customerCheckoutPreviewBase },
  { label: "Dish details", href: `${customerCheckoutPreviewBase}/items/paneer-tikka` },
  { label: "Your cart", href: `${customerCheckoutPreviewBase}/cart` },
  { label: "Request service", href: `${customerCheckoutPreviewBase}/request-service` },
] as const;

/** Design review scenarios; available while the design-preview flag is enabled. */
export const customerCheckoutScenarios = [
  { id: "options", label: "Payment choices", group: "Choose payment" },
  { id: "restricted", label: "Payment · Pay at end only", group: "Choose payment" },
  { id: "summary", label: "UPI order review", group: "Choose payment" },
  { id: "upi", label: "Choose UPI app", group: "Choose payment" },
  { id: "more", label: "More UPI methods", group: "Choose payment" },
  { id: "upi-id", label: "Enter UPI ID", group: "Choose payment" },
  { id: "pending", label: "Payment pending", group: "Payment states" },
  { id: "processing", label: "Payment processing", group: "Payment states" },
  { id: "paid", label: "UPI payment confirmed", group: "Payment states" },
  { id: "failed", label: "Payment failed", group: "Payment states" },
  { id: "canceled", label: "Payment canceled", group: "Payment states" },
  { id: "counter", label: "Counter order review", group: "Counter payment" },
  { id: "token", label: "Counter token", group: "Counter payment" },
  { id: "waiting", label: "Waiting for cashier", group: "Counter payment" },
  { id: "counter-paid", label: "Counter payment confirmed", group: "Counter payment" },
  { id: "sent", label: "Pay after: order sent", group: "Order states" },
  { id: "paid-sent", label: "UPI: paid order sent", group: "Order states" },
  { id: "awaiting-staff", label: "Awaiting staff acceptance", group: "Order states" },
  { id: "preparing", label: "Kitchen preparing", group: "Order states" },
  { id: "served", label: "Order served", group: "Order states" },
  { id: "rejected", label: "Order rejected", group: "Order states" },
  { id: "refund-pending", label: "Refund pending", group: "Order states" },
  { id: "refunded", label: "Refund complete", group: "Order states" },
] as const;
