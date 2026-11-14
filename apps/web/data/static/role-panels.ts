export const rolePanels = [
  { permission: "manage", href: "/admin", label: "Restaurant admin" },
  { permission: "kitchen", href: "/kitchen", label: "Kitchen" },
  { permission: "floor", href: "/floor-staff", label: "Floor service" },
  { permission: "cashier", href: "/cashier", label: "Cashier" },
] as const;
