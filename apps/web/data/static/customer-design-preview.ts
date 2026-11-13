/** DESIGN PHASE ONLY. Disable before connecting real restaurant data.
 * All bypasses are visual fixtures, never payment/order/visit authority.
 * See AGENTS.md: Customer ordering design phase.
 */
import { previewMode } from "../../lib/deployment-mode";

export const customerDesignPreview = previewMode;

export const customerDesignCart = { "paneer-tikka": 1, "fresh-lime-soda": 1 };

/** Standalone feedback designs, independent of real business conditions. */
export const customerDesignFeedback = [
  {
    id: "welcome",
    label: "Welcome",
    title: "Good food, great moments.",
    description: "Browse, order and relax. We’ll take care of the rest — no sign-up needed.",
    message: "Order as you like. Pay once at the end.",
    action: "Explore menu",
    destination: "",
  },
  {
    id: "unavailable",
    label: "Item unavailable",
    title: "This dish is sold out",
    description: "It became unavailable before submission. Your other cart items are still saved.",
    message: "Your notes, quantities and remaining items are still in the cart.",
    action: "Review cart",
    destination: "/cart",
  },
  {
    id: "cart-review",
    label: "Cart needs review",
    title: "Cart changed before sending",
    description: "A price or availability changed. Review the update before you submit.",
    message: "Paneer tikka · Price updated. Fresh lime soda · Sold out. Nothing was submitted yet.",
    action: "Review updated cart",
    destination: "/cart",
  },
  {
    id: "counter-complete",
    label: "Counter flow complete",
    title: "You’re all set",
    description: "Your paid counter order has been sent to the kitchen.",
    message: "Order #R-PREVIEW · Paid at counter · Table 07",
    action: "Back to menu",
    destination: "",
  },
  {
    id: "connection-lost",
    label: "Connection lost",
    title: "Let’s reconnect",
    description: "You’re offline. Your cart is saved on this device.",
    message:
      "Reconnect to check prices and availability before sending your order. Retrying won’t create a duplicate order.",
    action: "Try again",
    destination: "",
  },
  {
    id: "request-confirmation",
    label: "Request bill confirmation",
    title: "Ready to wrap up?",
    description: "We’ll let your table team know you’re ready to pay.",
    message: "Food ordering will pause. You can still request service while settling your bill.",
    action: "View table bill",
    destination: "/bill",
  },
  {
    id: "unexpected-error",
    label: "Something went wrong",
    title: "We couldn’t load this page",
    description:
      "Your saved cart and submitted orders have not been removed. Try loading this screen again.",
    message: "If the problem continues, show this screen to a member of staff.",
    action: "Try again",
    destination: "",
  },
  {
    id: "no-results",
    label: "No search results",
    title: "Nothing on the menu yet",
    description: "No dishes match “Avocado toast”. Try a different dish or ingredient.",
    message: "Browse the full menu to find a favourite.",
    action: "Browse the full menu",
    destination: "",
  },
] as const;
