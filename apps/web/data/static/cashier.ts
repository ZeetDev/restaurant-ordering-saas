import { cashierCounts } from "./cashier-dashboard";

// Design fixtures only; no live connection, shift, or payment state.
export const cashierStationPreview = {
  restaurantName: "Spice Garden",
  outletName: "Main Outlet",
  counterName: "Counter 1",
  cashierName: "Amit Sharma",
  initials: "AS",
  shiftStarted: "9:00 AM",
  ...cashierCounts,
} as const;

export const cashierNavigation = [
  {
    segment: "",
    label: "Cashier Dashboard",
    icon: "dashboard",
    description: "Settle bills, review counter tokens, and keep payments moving.",
  },
  {
    segment: "bill-requests",
    label: "Bill Requests",
    icon: "bills",
    description: "Review requested bills before recording payment.",
    count: "billRequests",
  },
  {
    segment: "counter-tokens",
    label: "Counter Tokens",
    icon: "tokens",
    description: "Verify pay-at-counter requests before sending orders to kitchen.",
    count: "counterTokens",
  },
  {
    segment: "unpaid-visits",
    label: "Unpaid Visits",
    icon: "unpaid",
    description: "Review open balances and follow up on unsettled visits.",
  },
  {
    segment: "payment-history",
    label: "Payment History",
    icon: "history",
    description: "Look up receipts and completed cashier settlements.",
  },
  {
    segment: "settings",
    label: "Cashier Settings",
    icon: "settings",
    description: "Manage station preferences, receipts, and device settings.",
  },
] as const;

export function cashierHref(segment: string) {
  return `/cashier${segment ? `/${segment}` : ""}`;
}

export function getCashierPage(pathname: string) {
  return cashierNavigation.find((item) => {
    const href = cashierHref(item.segment);
    return pathname === href || (item.segment !== "" && pathname.startsWith(`${href}/`));
  });
}
