export type AdminStaffRole = "kitchen" | "floor" | "cashier" | "manager" | "owner";
export type ServiceResponsibility = "kitchen" | "floor" | "cashier";
export const staffPanels = ["manager", "kitchen", "floor", "cashier"] as const;
export type StaffPanel = (typeof staffPanels)[number];

export const staffServiceResponsibilities: {
  value: ServiceResponsibility;
  label: string;
  description: string;
}[] = [
  {
    value: "kitchen",
    label: "Kitchen",
    description: "Accept and prepare orders; update availability.",
  },
  {
    value: "floor",
    label: "Floor service",
    description: "Manage visits, guest requests, manual orders and serving.",
  },
  {
    value: "cashier",
    label: "Cashier",
    description: "Review bills, verify payments and close visits.",
  },
];
export type AdminStaffDraft = {
  id: string;
  name: string;
  contact: string;
  username?: string;
  accessEmail?: string;
  activationDelivery?: "sending" | "sent" | "failed";
  activationExpiresAt?: number;
  /** Invalidates owner credential views when a staff password changes. */
  passwordRevision?: number;
  role: AdminStaffRole;
  outlet: string;
  active: boolean;
  /** Service duties are independent of explicit panel grants. */
  responsibilities?: ServiceResponsibility[];
  panels?: StaffPanel[];
};
export type AdminStaffMember = AdminStaffDraft & {
  /** Browser-local setup progress only; never an authorization claim. */
  accessReady?: boolean;
  revision: number;
  setupRequests: number;
  lastActive: string;
};

export const adminCurrentStaffId = "aarav-owner";
export const adminStaffOutlet = "main-outlet";
export const adminStaffRoles = [
  {
    value: "kitchen",
    label: "Kitchen",
    dashboard: "Kitchen",
    href: "/kitchen",
    description: "Preparation and menu availability",
    allowed: [
      "Kitchen queue and order details",
      "Accept, prepare, ready or reject tickets",
      "Menu availability",
    ],
    restricted: [
      "Payment settlement",
      "Staff accounts and restaurant settings",
      "Menu creation and pricing",
    ],
  },
  {
    value: "floor",
    label: "Floor staff",
    dashboard: "Floor",
    href: "/floor-staff",
    description: "Tables, guest service and assisted ordering",
    allowed: [
      "Tables and active visits",
      "Ready → picked up → served handoff",
      "Service requests and manual orders",
      "Bill handoff to Cashier",
    ],
    restricted: [
      "Recording payments or marking a visit paid",
      "Kitchen preparation actions",
      "Staff accounts and menu pricing",
    ],
  },
  {
    value: "cashier",
    label: "Cashier",
    dashboard: "Cashier",
    href: "/cashier",
    description: "Payment settlement and counter orders",
    allowed: [
      "Cashier dashboard and bill requests",
      "Verified payments and visit closure",
      "Counter tokens and unpaid visits",
      "Read-only payment history",
    ],
    restricted: [
      "Kitchen preparation actions",
      "Menu creation and pricing",
      "Staff accounts and owner settings",
    ],
  },
  {
    value: "manager",
    label: "Manager",
    dashboard: "Admin",
    href: "/admin",
    description: "Day-to-day restaurant operations",
    allowed: [
      "Admin dashboard and service oversight",
      "Menu, tables and service oversight",
      "Order and payment history",
    ],
    restricted: ["Owner account management", "Owner-only restaurant configuration"],
  },
  {
    value: "owner",
    label: "Owner",
    dashboard: "Admin",
    href: "/admin",
    description: "Restaurant configuration and team access",
    allowed: [
      "All operational dashboards",
      "Menu, tables and restaurant configuration",
      "Staff account management and role changes",
    ],
    restricted: ["Viewing or recovering anyone’s password"],
  },
] as const;

// Individual, synthetic accounts. These fixtures never create authentication access.
export const adminStaffSeed: AdminStaffMember[] = [
  {
    id: adminCurrentStaffId,
    name: "Aarav Patel",
    contact: "aarav@example.com",
    role: "owner",
    outlet: adminStaffOutlet,
    active: true,
    revision: 1,
    setupRequests: 0,
    lastActive: "Current preview account",
  },
  {
    id: "amit-manager",
    name: "Amit Sharma",
    contact: "amit@example.com",
    role: "manager",
    outlet: adminStaffOutlet,
    active: true,
    revision: 1,
    setupRequests: 0,
    lastActive: "Sample · 2 min ago",
  },
  {
    id: "riya-floor",
    name: "Riya Mehta",
    contact: "riya@example.com",
    role: "floor",
    outlet: adminStaffOutlet,
    active: true,
    revision: 1,
    setupRequests: 0,
    lastActive: "Sample · 5 min ago",
  },
  {
    id: "kiran-kitchen",
    name: "Kiran Rao",
    contact: "kiran@example.com",
    role: "kitchen",
    outlet: adminStaffOutlet,
    active: true,
    revision: 1,
    setupRequests: 0,
    lastActive: "Sample · today",
  },
  {
    id: "nikhil-cashier",
    name: "Nikhil Shah",
    contact: "nikhil@example.com",
    role: "cashier",
    outlet: adminStaffOutlet,
    active: true,
    revision: 1,
    setupRequests: 0,
    lastActive: "Sample · 8 min ago",
  },
  {
    id: "dev-floor",
    name: "Dev Joshi",
    contact: "dev@example.com",
    role: "floor",
    outlet: adminStaffOutlet,
    active: false,
    revision: 1,
    setupRequests: 0,
    lastActive: "Sample · 12 days ago",
  },
];

export const emptyAdminStaffDraft: AdminStaffDraft = {
  id: "",
  name: "",
  contact: "",
  role: "floor",
  outlet: adminStaffOutlet,
  active: true,
};
