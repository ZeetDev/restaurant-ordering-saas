export const quickAddMenuExample = {
  items: [
    {
      name: "Falafel wrap",
      category: "Wraps",
      price: "8",
      details: {
        shortDescription: "Crispy falafel, hummus and fresh salad",
        dietaryLabel: "Vegan",
        optionGroups: [
          {
            id: "extras",
            name: "Extras",
            required: false,
            multiple: true,
            choices: [{ id: "extra-hummus", label: "Extra hummus", price: "1" }],
          },
        ],
      },
    },
    { name: "Mint lemonade", category: "Drinks", price: "4" },
  ],
};

export const manualSetupSteps = [
  {
    id: "menu",
    label: "Menu",
    icon: "restaurant",
    title: "Build your menu",
    description: "Add the food and drinks your guests can order.",
  },
  {
    id: "tables",
    label: "Tables & QR",
    icon: "table_restaurant",
    title: "Tables & QR codes",
    description: "Use your real table numbers, then preview their QR codes.",
  },
  {
    id: "service",
    label: "Service",
    icon: "schedule",
    title: "Set your service hours",
    description: "Choose when guests can order and how they can ask for help.",
  },
  {
    id: "billing",
    label: "Payments & billing",
    icon: "receipt_long",
    title: "Payments & billing",
    description: "Choose payment options and check how prices appear on the bill.",
  },
  {
    id: "team",
    label: "Team",
    icon: "group",
    title: "Your team",
    description:
      "Add people and choose their roles. Invitations come later. This step is optional.",
  },
  {
    id: "test",
    label: "Test your setup",
    icon: "touch_app",
    title: "Try your first order",
    description: "Walk through a test order using your own menu. No order or payment is sent.",
  },
  {
    id: "review",
    label: "Review",
    icon: "fact_check",
    title: "Review your setup",
    description: "Review your setup and see what still needs attention.",
  },
] as const;
export type ManualSetupStep = (typeof manualSetupSteps)[number]["id"];
export const ownerOnboardingSteps = [
  {
    id: "restaurant",
    label: "Restaurant",
    title: "Restaurant details",
    description: "Choose your country and currency, then add your restaurant details.",
  },
  {
    id: "contact",
    label: "Contact",
    title: "Contact details",
    description: "Add your restaurant phone, WhatsApp and any additional contacts.",
  },
  ...manualSetupSteps,
] as const;
export type OwnerOnboardingStep = (typeof ownerOnboardingSteps)[number]["id"];
export const manualWorkspaceSections = [
  { id: "overview", label: "Overview", icon: "dashboard" },
  { id: "menu", label: "Menu", icon: "restaurant" },
  { id: "tables", label: "Tables", icon: "table_restaurant" },
  { id: "team", label: "Team", icon: "group" },
  { id: "business", label: "Business", icon: "storefront" },
] as const;
export const serviceDays = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];
export const requestChoices = [
  { id: "water", label: "Drinking water" },
  { id: "cutlery", label: "Cutlery & napkins" },
  { id: "help", label: "Staff assistance" },
];
export const setupTeamRoles = [
  { value: "manager", label: "Manager", description: "Oversee restaurant operations." },
  { value: "kitchen", label: "Kitchen", description: "Accept and prepare food orders." },
  { value: "floor", label: "Floor staff", description: "Serve orders and handle guest requests." },
  { value: "cashier", label: "Cashier", description: "Settle bills and close visits." },
] as const;
export const walkthroughStages = [
  {
    title: "Guest menu",
    description: "Your guest chooses an item and reviews the price.",
    action: "Review test order",
  },
  {
    title: "Order review",
    description: "The guest checks their item and submits the order.",
    action: "Send test order",
  },
  {
    title: "Kitchen",
    description: "Kitchen staff accept and prepare the order.",
    action: "Mark test order ready",
  },
  {
    title: "Floor service",
    description: "Floor staff pick up the ready order and serve the guest.",
    action: "Mark test order served",
  },
  {
    title: "Cashier",
    description: "The cashier checks the final bill and confirms settlement.",
    action: "Complete test walkthrough",
  },
] as const;
export const emptyManualSetup = {
  onboardingCompleted: false,
  tableService: true,
  menu: [],
  tables: [],
  menuDraft: { name: "", category: "", price: "" },
  editingId: null,
  service: {
    timezone: "",
    days: serviceDays.map((day) => ({ day, open: day !== "Sunday", from: "09:00", to: "22:00" })),
    requests: ["water", "cutlery", "help"],
  },
  billing: {
    counter: true,
    online: false,
    taxMode: "",
    taxName: "Tax",
    taxRate: "",
    serviceCharge: "",
  },
  team: [],
  reviewed: [],
  testSignature: "",
  step: "setup",
};
