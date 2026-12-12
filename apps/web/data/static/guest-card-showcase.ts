import { cardFoundationVisit } from "./card-foundation-showcase";

export type GuestCardChoice = { value: string; label: string; extra: number };

type GuestCardProduct = {
  name: string;
  price: number;
  choiceLabel?: string;
  choices?: GuestCardChoice[];
};

export const guestCardProducts = {
  paneer: {
    name: "Charred paneer tikka",
    price: 320,
    choiceLabel: "Portion",
    choices: [
      { value: "regular", label: "Regular", extra: 0 },
      { value: "sharing", label: "Sharing portion", extra: 160 },
    ],
  },
  biryani: { name: "Garden vegetable biryani", price: 360 },
  lime: { name: "Fresh lime soda", price: 120 },
  meal: {
    name: "Tandoor lunch",
    price: 590,
    choiceLabel: "Drink",
    choices: [
      { value: "lime", label: "Fresh lime soda", extra: 0 },
      { value: "masala", label: "Masala nimbu soda", extra: 30 },
    ],
  },
} satisfies Record<string, GuestCardProduct>;

export type GuestCardProductId = keyof typeof guestCardProducts;
export type GuestCardLine = {
  id: number;
  product: GuestCardProductId;
  choice?: string;
  quantity: number;
};

export const guestCardInitialCart: GuestCardLine[] = [
  { id: 1, product: "paneer", choice: "regular", quantity: 1 },
  { id: 2, product: "lime", quantity: 1 },
];

export type GuestCardDish = {
  name: string;
  description: string;
  price: number;
  image: string;
  alt: string;
  dietary: string;
  product?: GuestCardProductId;
};

export const guestCardFeatured = {
  description: "Tandoor-charred paneer, roasted peppers and mint chutney.",
  image: "/images/menu/paneer-tikka.png",
  alt: "Charred paneer and roasted peppers with a bowl of mint chutney",
};

export const guestCardMenu = {
  tile: {
    ...guestCardProducts.biryani,
    description: "Saffron basmati, seasonal vegetables and cucumber raita.",
    image: "/images/menu/vegetable-biryani.png",
    alt: "Vegetable biryani with saffron rice and cucumber raita",
    dietary: "Vegetarian",
    product: "biryani",
  },
  compact: [
    {
      ...guestCardProducts.lime,
      description: "Lime, mint and sparkling water.",
      image: "/images/menu/fresh-lime-soda.png",
      alt: "A chilled glass of fresh lime soda",
      dietary: "Vegetarian",
      product: "lime",
    },
    {
      name: "Saffron gulab jamun",
      description: "Warm milk dumplings in saffron syrup.",
      price: 220,
      image: "/images/menu/gulab-jamun.png",
      alt: "Gulab jamun in saffron syrup with pistachios",
      dietary: "Vegetarian",
    },
  ],
} satisfies { tile: GuestCardDish; compact: GuestCardDish[] };

export const guestCardMealDishes = [
  "Paneer tikka",
  "Vegetable biryani",
  "Choice of drink",
] as const;

export const guestCardVisit = {
  table: cardFoundationVisit.table,
  order: "R-104",
  items: [
    { ...guestCardProducts.paneer, quantity: 2 },
    { ...guestCardProducts.lime, quantity: 2 },
  ],
  paid: 200,
} as const;
