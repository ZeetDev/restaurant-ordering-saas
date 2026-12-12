export const publicProduct = {
  name: "Table Service",
  description:
    "QR menus, orders, kitchen, table service and billing. One workspace for your food business.",
} as const;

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
