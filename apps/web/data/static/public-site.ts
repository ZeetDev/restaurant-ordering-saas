export const publicProduct = {
  name: "Table Service",
  description:
    "QR menus, orders, kitchen, table service and billing. One workspace for your food business.",
} as const;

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
    description:
      "Add your dishes, prices, photos and options in one place. Guests open a clear menu from the table, so they can browse what you serve without calling staff over for every question.",
  },
  {
    title: "Place a QR code\non each table",
    image: "/images/landing/flow/02-table-qr.png",
    imageAlt: "A QR code stand on a restaurant table",
    description:
      "Print a QR code for each table and place it where guests can see it. When they scan, they join that table’s visit — no app download and no mix-up with another table.",
  },
  {
    title: "Guests scan,\nchoose, and order",
    image: "/images/landing/flow/03-guest-order.png",
    imageAlt: "A guest choosing a meal and tapping the order button on a phone",
    description:
      "Guests browse on their phone, pick items, add notes if they need to, then send the order. They do not need an account, so ordering stays fast from the first visit.",
  },
  {
    title: "Your team\nreceives the order",
    image: "/images/landing/flow/04-team-receives-order.png",
    imageAlt: "A staff tablet receiving a food order with a notification bell",
    description:
      "The order shows up for your team as soon as it is sent. Kitchen and floor see the same table visit, so everyone knows what was ordered and what to do next.",
  },
  {
    title: "The kitchen\nprepares the food",
    image: "/images/landing/flow/05-kitchen-prepares.png",
    imageAlt: "A chef stirring a pan of food on a stove",
    description:
      "Kitchen works from clear tickets with item details and guest notes. When a dish is ready, they mark it so floor staff know it is time to pick up and serve.",
  },
  {
    title: "Staff serve it\nto the table",
    image: "/images/landing/flow/06-staff-serves.png",
    imageAlt: "A server carrying a freshly prepared meal on a tray",
    description:
      "Floor staff take ready dishes to the right table and mark them served. That keeps the handoff simple and helps the team see what is still waiting.",
  },
  {
    title: "All table orders,\none bill",
    image: "/images/landing/flow/07-table-bill.png",
    imageAlt: "A restaurant bill combining food and drinks into one total",
    description:
      "Every accepted order from that visit rolls into one table bill. Guests or staff can request it when they are ready, with one clear total instead of scattered tickets.",
  },
  {
    title: "Collect payment\nand close the visit",
    image: "/images/landing/flow/08-payment-complete.png",
    imageAlt: "A payment card touching a terminal with a confirmation checkmark",
    description:
      "Cashier takes payment with the methods you enable, confirms it, then closes the visit. The table is ready for the next guests without leftover open orders.",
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
