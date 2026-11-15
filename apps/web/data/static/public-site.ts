export const publicProduct = {
  name: "Table Service",
  description:
    "QR menus, orders, kitchen, table service and billing. One workspace for your food business.",
} as const;

/** Product screens. Guests use Customer. Owner and manager both use Admin. */
export const publicPanels = [
  {
    id: "customer",
    label: "Customer",
    image: "/images/landing/features/customer.png",
    summary:
      "The guest screen. They scan the table QR and order in the browser, with no app and no account.",
    features: [
      {
        title: "Menu",
        description: "Photos, prices, categories and dietary labels, opened from the table QR.",
        span: 7,
      },
      {
        title: "Dish choices",
        description: "Options, paid add-ons, a note and the item total before it’s added.",
        span: 5,
      },
      {
        title: "Cart",
        description: "Quantities, choices and the total, then send the order.",
        span: 6,
      },
      {
        title: "Orders",
        description: "The orders sent from that table, kept together for the visit.",
        span: 6,
      },
      {
        title: "Service request",
        description: "A request to the floor, kept separate from the food order.",
        span: 6,
      },
      {
        title: "Bill",
        description: "Accepted orders as one table bill, then payment with the methods you enable.",
        span: 6,
      },
    ],
  },
  {
    id: "admin",
    label: "Admin",
    image: "/images/landing/features/admin.png",
    summary: "Owners and managers set up the menu, the floor and the team from this panel.",
    features: [
      {
        title: "Menu",
        description: "Dishes, photos, categories, prices, variants and sold-out controls.",
        span: 7,
      },
      {
        title: "Tables & QR",
        description: "Table numbers, capacities and a QR code for each table.",
        span: 5,
      },
      {
        title: "Staff & access",
        description: "Accounts, invitations and which panel each person can open.",
        span: 4,
      },
      {
        title: "Orders",
        description: "Find an order and the table visit it belongs to.",
        span: 4,
      },
      {
        title: "Payments",
        description: "Recorded payments and the day’s totals.",
        span: 4,
      },
      {
        title: "Restaurant setup",
        description: "Business profile, ordering rules and the go-live checklist.",
        span: 6,
      },
      {
        title: "Settings",
        description: "Payment preferences, notifications and devices.",
        span: 6,
      },
    ],
  },
  {
    id: "kitchen",
    label: "Kitchen",
    image: "/images/landing/features/kitchen.png",
    summary: "Cooks work from tickets and keep the menu available during service.",
    features: [
      {
        title: "Order queue",
        description: "Tickets as they come in, in the order the kitchen should cook them.",
        span: 7,
      },
      {
        title: "Ticket actions",
        description: "Accept a ticket, mark it preparing, ready, or rejected.",
        span: 5,
      },
      {
        title: "Order detail",
        description: "Quantities, guest notes and the next step on that ticket.",
        span: 6,
      },
      {
        title: "Menu availability",
        description: "Mark a dish sold out while service is still running.",
        span: 6,
      },
    ],
  },
  {
    id: "floor",
    label: "Floor staff",
    image: "/images/landing/features/floor.png",
    summary: "Floor staff keep tables moving, from a ready dish to a guest request.",
    features: [
      {
        title: "Tables and visits",
        description: "Active visits, table status and notes for the floor.",
        span: 7,
      },
      {
        title: "Ready to serve",
        description: "Pick up a ready dish and mark it served at the right table.",
        span: 5,
      },
      {
        title: "Service requests",
        description: "Guest requests, from the moment they come in until they are done.",
        span: 4,
      },
      {
        title: "Manual order",
        description: "Place an order for guests seated at an active table.",
        span: 4,
      },
      {
        title: "Bill handoff",
        description: "Send the table’s bill to the cashier when the meal is finished.",
        span: 4,
      },
      {
        title: "History",
        description: "Look up past orders and how they were served.",
        span: 12,
      },
    ],
  },
  {
    id: "cashier",
    label: "Cashier",
    image: "/images/landing/features/cashier.png",
    summary: "The counter settles each bill and closes the visit.",
    features: [
      {
        title: "Bill requests",
        description: "Bills the floor or a guest has asked to settle.",
        span: 7,
      },
      {
        title: "Take payment",
        description: "Confirm a payment with the methods you enable, then close the visit.",
        span: 5,
      },
      {
        title: "Counter tokens",
        description: "Check pay-at-counter orders before they reach the kitchen.",
        span: 4,
      },
      {
        title: "Unpaid visits",
        description: "Open balances that still need a payment.",
        span: 4,
      },
      {
        title: "Payment history",
        description: "Receipts and settlements from this counter.",
        span: 4,
      },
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
