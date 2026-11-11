// Kitchen design fixtures only. No live connection, order, or authentication state.
export const kitchenStationPreview = {
  restaurantName: "Spice Garden",
  outletName: "Main Outlet",
  stationName: "Kitchen A",
  initials: "KA",
  soundEnabled: true,
} as const;

export const kitchenNavigation = [
  {
    href: "/kitchen",
    label: "Order Queue",
    title: "Kitchen Queue",
    description: "Sample orders arranged by what the kitchen needs to do next.",
    icon: "queue",
  },
  {
    href: "/kitchen/orders/R-204",
    label: "Order Detail",
    title: "Kitchen Order Detail",
    description: "Review quantities, preparation notes, and the next kitchen action.",
    icon: "order",
  },
  {
    href: "/kitchen/availability",
    label: "Menu Availability",
    title: "Menu Availability",
    description: "Manage what customers can order during service.",
    icon: "availability",
  },
  {
    href: "/kitchen/settings",
    label: "Kitchen Settings",
    title: "Kitchen Settings",
    description: "Station preferences, service safeguards, and device health.",
    icon: "settings",
  },
] as const;

export function getKitchenPage(pathname: string) {
  if (pathname.startsWith("/kitchen/design-states"))
    return {
      href: "/kitchen/design-states",
      label: "Preview screens",
      title: "Kitchen preview screens",
      description: "Explore each screen and feedback state with sample data.",
      icon: "preview",
    } as const;
  if (pathname.startsWith("/kitchen/orders/")) return kitchenNavigation[1];
  return kitchenNavigation.find((page) => page.href === pathname) ?? kitchenNavigation[0];
}
