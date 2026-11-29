import type { BusinessFollowUpRule, BusinessOptionGroup } from "../../lib/business-menu-options";
import type { BusinessMenuDraft } from "../../lib/business-setup";

import { emptyBusinessMenuDetails } from "./business-setup";

const sizes: BusinessOptionGroup = {
  id: "size",
  name: "Select a size",
  required: true,
  multiple: false,
  priceMode: "replace",
  defaultChoiceId: "regular",
  choices: [
    { id: "regular", label: "Regular", description: "Serves 1 · 17.7 cm", price: "155" },
    { id: "medium", label: "Medium", description: "Serves 2 · 24.5 cm", price: "375" },
    { id: "large", label: "Large", description: "Serves 4 · 33 cm", price: "495" },
    { id: "giant", label: "The Giant", description: "Serves 8 · 45.7 cm", price: "825" },
    { id: "monster", label: "The Monster", description: "Serves 12 · 61 cm", price: "1350" },
  ],
};

const baseUpgrades: BusinessOptionGroup = {
  id: "base-upgrades",
  name: "Upgrade your base",
  required: false,
  multiple: false,
  choices: [
    { id: "thin", label: "Ultra thin crust", price: "20" },
    { id: "burst", label: "Double Burst", price: "99" },
  ],
  follows: {
    groupId: sizes.id,
    rules: [
      { choiceId: "regular", enabled: true, overrides: [] },
      {
        choiceId: "medium",
        enabled: true,
        overrides: [
          { choiceId: "thin", price: "30" },
          { choiceId: "burst", price: "129" },
        ],
      },
      {
        choiceId: "large",
        enabled: true,
        overrides: [
          { choiceId: "thin", price: "40" },
          { choiceId: "burst", price: null },
        ],
      },
    ],
  },
};

const toppings = [
  { id: "tomatoes", label: "Fresh Tomatoes", price: "40" },
  { id: "mushrooms", label: "Mushroom", price: "40" },
  { id: "corn", label: "Sweet Corns", price: "40" },
  { id: "pineapple", label: "Pineapples", price: "40" },
];
const toppingPrices = (choiceId: string, price: string): BusinessFollowUpRule => ({
  choiceId,
  enabled: true,
  overrides: toppings.map(({ id }) => ({ choiceId: id, price })),
});

export const margheritaMenuExample: BusinessMenuDraft = {
  name: "Margherita Pizza",
  category: "Pizza",
  price: "155",
  details: {
    ...emptyBusinessMenuDetails,
    categories: ["Pizza"],
    dietaryLabel: "Vegetarian",
    shortDescription: "Classic cheesy Margherita.",
    optionGroups: [
      sizes,
      baseUpgrades,
      {
        id: "veg-toppings",
        name: "Veg toppings",
        required: false,
        multiple: true,
        max: 10,
        choices: toppings,
        follows: {
          groupId: sizes.id,
          rules: [
            { choiceId: "regular", enabled: true, overrides: [] },
            toppingPrices("medium", "60"),
            toppingPrices("large", "80"),
          ],
        },
      },
    ],
  },
};
