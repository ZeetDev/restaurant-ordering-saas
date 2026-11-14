export const businessSetupSteps = [
  {
    id: "restaurant",
    label: "Business",
    title: "Make it your food business",
    description:
      "A café, a street-food stall or a restaurant. Start with the details that make it yours.",
  },
  {
    id: "menu",
    label: "Menu",
    title: "Build a menu worth ordering from",
    description: "Add your items, photos and prices. Set up choices and extras as you go.",
  },
  {
    id: "tables",
    label: "Tables",
    title: "Give every table its own place",
    description: "Use your actual table numbers and set the capacity of each one.",
  },
  {
    id: "review",
    label: "Review",
    title: "A good start for your first service",
    description: "Check the details, then open your workspace. You can keep building from there.",
  },
] as const;
export type BusinessSetupStep = (typeof businessSetupSteps)[number]["id"];

export const emptyBusinessProfile = {
  country: "",
  currency: "",
  businessType: "",
  name: "",
  outlet: "",
  ownerName: "",
  email: "",
  phone: "",
  address: "",
};
export const emptyBusinessMenuDetails = {
  shortDescription: "",
  fullDescription: "",
  image: "",
  dietaryLabel: "Vegetarian" as const,
  spiceLabel: "Mild" as const,
  customerLabel: "",
  available: true,
  visible: true,
  allowInstructions: true,
  optionGroups: [],
};
export const emptyBusinessMenuDraft = {
  name: "",
  category: "",
  price: "",
  details: emptyBusinessMenuDetails,
};
