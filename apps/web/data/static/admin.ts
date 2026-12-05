// Design preview context and navigation from Penpot's Restaurant Admin flow.
export const adminWorkspacePreview = {
  restaurantName: "Spice Garden",
  restaurantInitials: "SG",
  outletName: "Main Outlet",
  ownerName: "Aarav Patel",
  ownerInitials: "AP",
  role: "Owner",
} as const;

export const adminNavigation = [
  {
    href: "/admin",
    label: "Dashboard",
    title: "Admin dashboard",
    icon: "dashboard",
    description: "Your restaurant’s daily operations, together in one place.",
    preview:
      "A clear overview of orders, active tables, payments and the work that needs attention.",
  },
  {
    href: "/admin/menu",
    label: "Menu",
    title: "Menu management",
    icon: "menu",
    description: "Organize the dishes your restaurant serves.",
    preview: "Categories, dishes, pricing, options and availability will live here.",
  },
  {
    href: "/admin/tables",
    label: "Tables & QR",
    title: "Tables & QR",
    icon: "tables",
    description: "Keep every table connected to the right visit.",
    preview: "Table setup, seating and customer ordering QR codes will live here.",
  },
  {
    href: "/admin/staff",
    label: "Staff & access",
    title: "Staff & access",
    icon: "staff",
    description: "Give your team the access they need.",
    preview: "Staff accounts, invitations and restaurant roles will live here.",
  },
  {
    href: "/admin/orders",
    label: "Orders & history",
    title: "Orders & history",
    icon: "orders",
    description: "Follow orders and look back at table visits.",
    preview: "Order lookup, visit history and service context will live here.",
  },
  {
    href: "/admin/payments",
    label: "Payments",
    title: "Payments & daily totals",
    icon: "payments",
    description: "Review recorded payments and the day’s totals.",
    preview: "Cash, UPI, other recorded payments and daily totals will live here.",
  },
  {
    href: "/admin/setup",
    label: "Restaurant setup",
    title: "Go-live checklist",
    icon: "setup",
    description: "Review saved design versions and see the remaining live-service requirements.",
    preview: "Record a review of your restaurant setup before launch.",
  },
  {
    href: "/admin/settings",
    label: "Settings",
    title: "Admin settings",
    icon: "settings",
    description: "Manage restaurant preferences and devices.",
    preview: "Payment preferences, bill settings, notifications and devices will live here.",
  },
] as const;

export type AdminPage = (typeof adminNavigation)[number];

export function getAdminPage(pathname: string) {
  return adminNavigation.find(
    (page) =>
      pathname === page.href || (page.href !== "/admin" && pathname.startsWith(`${page.href}/`)),
  );
}
