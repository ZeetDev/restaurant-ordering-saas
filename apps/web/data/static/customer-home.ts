/** Demo promotional content. Cart discounts require separate pricing integration. */
export const customerHomeBanners = [
  {
    id: "fresh-from-the-kitchen",
    menuItemId: "paneer-tikka",
    title: "Fresh off",
    highlight: "the grill.",
    dishLabel: "Charred paneer tikka",
    buttonLabel: "Order now",
    discountPercent: 5,
    tone: "mint",
    image: "/images/home/paneer-tikka-cutout.png",
    imageAlt: "Charred paneer tikka on a platter with mint chutney",
  },
  {
    id: "made-for-sharing",
    menuItemId: "butter-chicken",
    title: "Comfort",
    highlight: "served hot.",
    dishLabel: "Butter chicken",
    buttonLabel: "Try it now",
    discountPercent: 10,
    tone: "apricot",
    image: "/images/home/butter-chicken-cutout.png",
    imageAlt: "Butter chicken in a copper serving bowl with cream and coriander",
  },
  {
    id: "a-sweet-finish",
    menuItemId: "gulab-jamun",
    title: "End on a",
    highlight: "sweet note.",
    dishLabel: "Saffron gulab jamun",
    buttonLabel: "Order dessert",
    discountPercent: 15,
    tone: "lilac",
    image: "/images/home/gulab-jamun-cutout.png",
    imageAlt: "Gulab jamun in a bowl with saffron syrup, pistachios, and rose petals",
  },
] as const;

export const customerHomeSteps = [
  { id: "choose", title: "Choose your dishes", description: "Find your favourites in the menu." },
  { id: "review", title: "Review your cart", description: "Check your choices before ordering." },
  { id: "follow", title: "Follow your order", description: "See what happens next in Orders." },
] as const;

export const customerServiceOptions = [
  { id: "staff", label: "Call staff" },
  { id: "clean", label: "Clean table" },
  { id: "water", label: "Water" },
  { id: "plate", label: "Extra plate" },
  { id: "cutlery", label: "Spoon / fork" },
  { id: "tissues", label: "Tissues" },
] as const;
