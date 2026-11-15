export const publicProduct = {
  name: "Table Service",
  description:
    "QR menus, orders, kitchen, table service and billing. One workspace for your food business.",
} as const;

export const publicServiceSteps = [
  {
    title: "A good meal starts with your menu.",
    description:
      "Guests scan the table QR, choose their favourites and send an order. No app. No guest account.",
    image: "/images/landing/table-ordering.png",
    details: [
      "Photos, options & add-ons",
      "Cart review & preparation notes",
      "Order tracking & requests",
    ],
  },
  {
    title: "The next step is clear to your team.",
    description:
      "Kitchen sees what to prepare. Floor staff know what’s ready, who needs help and which table to serve.",
    image: "/images/landing/kitchen-preparation.png",
    details: [
      "Kitchen tickets & availability",
      "Ready → Picked up → Served",
      "Staff-assisted orders & visit notes",
    ],
  },
  {
    title: "Finish with everything accounted for.",
    description:
      "Bring the table’s orders into one bill. Cashier confirms payment and closes the visit with a clear handoff.",
    image: "/images/landing/bill-settlement.png",
    details: [
      "Bill requests & counter tokens",
      "Charges, taxes & paid balances",
      "Receipts & payment history",
    ],
  },
] as const;

export const publicCapabilities = [
  {
    id: "menu",
    title: "A menu that feels like yours.",
    description: "Your food, clearly presented. Easy to browse and easy to keep up to date.",
    features: [
      "Photos, categories & dietary labels",
      "Prices, variants & paid add-ons",
      "CSV import & sold-out controls",
    ],
  },
  {
    id: "tables",
    title: "Every table, connected.",
    description: "Give each visit its own place in the flow.",
    features: [
      "Table numbers, capacities & printable QR codes",
      "Guest service requests & bill requests",
      "Visit notes, ordering pauses & bill-settlement locks",
      "Order tracking, connection recovery & saved carts",
    ],
  },
  {
    id: "team",
    title: "The right tools for each role.",
    description:
      "Owner, manager, kitchen, floor staff and cashier each have a clear responsibility.",
    features: [
      "Individual staff accounts, invitations & access controls",
      "Kitchen acceptance, preparation & serving handoffs",
      "Staff-assisted orders & searchable floor history",
    ],
  },
  {
    id: "billing",
    title: "A clear bill. A proper handoff.",
    description: "Keep ordering, payment and visit closure connected.",
    features: [
      "Pay after the meal & counter payment workflows",
      "Cash, counter UPI & other enabled payment methods",
      "Taxes, charges, rounding & refund-status context",
      "Counter tokens, receipts & payment-status recovery",
    ],
  },
  {
    id: "oversight",
    title: "Know how the day is going.",
    description: "Find the details behind service, without losing the bigger picture.",
    features: [
      "Order & payment records",
      "Reports, search, filters & CSV exports",
      "New-activity markers & notification preferences",
    ],
  },
  {
    id: "setup",
    title: "Your business. Your settings.",
    description: "Start small and build your workspace at your own pace.",
    features: [
      "Business branding, outlet, country & currency",
      "Saved setup progress & readiness checklists",
      "Checkout preferences, themes & optional haptics",
    ],
  },
] as const;

export const publicSetupSteps = [
  { title: "Make it yours", description: "Add your business details, menu and prices." },
  { title: "Set the floor", description: "Add your tables and prepare their QR codes." },
  {
    title: "Bring the team together",
    description: "Configure roles and review your service setup.",
  },
] as const;

export const publicFaqs = [
  {
    question: "Do my guests need an app or account?",
    answer:
      "No. They scan the table QR and open the menu in their phone’s browser. They can browse, customise an order and follow their visit without signing up.",
  },
  {
    question: "Will it work for my kind of food business?",
    answer:
      "Table Service is designed for cafés, restaurants, street-food stalls, food trucks, bakeries and quick-service counters. Set up your menu, tables and team around the way you serve.",
  },
  {
    question: "Can staff take an order for a guest?",
    answer:
      "Yes. The floor workflow includes staff-assisted orders for an active table visit, with item choices, quantities and preparation notes. Those orders join the same kitchen and billing flow.",
  },
  {
    question: "What’s available now?",
    answer:
      "Business accounts and saved restaurant setup are implemented. You can explore the ordering, kitchen, floor and cashier tools in the design preview. Live orders, staff invitations, payment collection and cross-device operational updates still need service integration and activation. Online UPI also requires a verified payment provider.",
  },
] as const;

export const publicFlowSteps = [
  {
    title: "Set up\nyour menu",
    image: "/images/landing/flow/01-menu-setup.png",
    imageAlt: "An open food menu with a pencil for editing",
  },
  {
    title: "Place a QR code\non each table",
    image: "/images/landing/flow/02-table-qr.png",
    imageAlt: "A QR code stand on a restaurant table",
  },
  {
    title: "Guests scan,\nchoose, and order",
    image: "/images/landing/flow/03-guest-order.png",
    imageAlt: "A guest choosing a meal and tapping the order button on a phone",
  },
  {
    title: "Your team\nreceives the order",
    image: "/images/landing/flow/04-team-receives-order.png",
    imageAlt: "A staff tablet receiving a food order with a notification bell",
  },
  {
    title: "The kitchen\nprepares the food",
    image: "/images/landing/flow/05-kitchen-prepares.png",
    imageAlt: "A chef stirring a pan of food on a stove",
  },
  {
    title: "Staff serve it\nto the table",
    image: "/images/landing/flow/06-staff-serves.png",
    imageAlt: "A server carrying a freshly prepared meal on a tray",
  },
  {
    title: "All table orders,\none bill",
    image: "/images/landing/flow/07-table-bill.png",
    imageAlt: "A restaurant bill combining food and drinks into one total",
  },
  {
    title: "Collect payment\nand close the visit",
    image: "/images/landing/flow/08-payment-complete.png",
    imageAlt: "A payment card touching a terminal with a confirmation checkmark",
  },
] as const;

export const serviceExample = {
  restaurant: "Spice Garden",
  table: "Table 7",
  visit: "Dining room · 2 guests",
  items: [
    { name: "Paneer tikka", quantity: 2, price: 220 },
    { name: "Fresh lime soda", quantity: 1, price: 80 },
  ],
  subtotal: 520,
  menuPhoto: "/images/menu/paneer-tikka.png",
  menuPhotos: [
    { src: "/images/menu/paneer-tikka.png", name: "Paneer tikka" },
    { src: "/images/menu/butter-chicken.png", name: "Butter chicken" },
    { src: "/images/menu/fresh-lime-soda.png", name: "Fresh lime soda" },
  ],
} as const;
