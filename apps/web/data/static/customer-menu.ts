import type { AdminBillingSettings } from "./admin-records";
import type { AdminOptionGroup } from "./admin-setup";
export type MenuCategory = {
  id: string;
  label: string;
  heading: string;
  description: string;
};

export type MenuItem = {
  baseItemId?: string;
  basePrice?: number;
  optionGroups?: AdminOptionGroup[];
  optionSelections?: Record<string, string[]>;
  selectedOptions?: { group: string; name: string; price: number }[];
  configurationInvalid?: boolean;
  id: string;
  name: string;
  description: string;
  price: number;
  image: string;
  imageAlt: string;
  images?: { src: string; alt: string }[];
  categoryIds: string[];
  tags: string[];
  dietaryLabel: "Vegetarian" | "Non-vegetarian";
  spiceLabel: "Mild" | "Medium" | "Hot";
  available: boolean;
  fullDescription?: string;
  customerLabel?: string;
  visible?: boolean;
  allowInstructions?: boolean;
  estimatedPrepTime?: string;
};

export const customerMenuItemDetails = {
  estimatedPrepTime: "10–15 min",
  instructionLimit: 180,
} as const;

export type CustomerMenuData = {
  billing?: AdminBillingSettings;
  restaurant: {
    name: string;
    descriptor: string;
    tableLabel: string;
    logo?: string;
    welcome?: string;
  };
  categories: MenuCategory[];
  items: MenuItem[];
};

export const customerMenu: CustomerMenuData = {
  restaurant: {
    name: "Spice Garden",
    descriptor: "Modern Indian kitchen · Made for sharing",
    tableLabel: "Table 07",
  },
  categories: [
    {
      id: "popular",
      label: "Popular",
      heading: "Guest favourites",
      description: "The dishes our tables return to.",
    },
    {
      id: "small-plates",
      label: "Small plates",
      heading: "Start at the table",
      description: "Bright, smoky plates made for sharing.",
    },
    {
      id: "mains",
      label: "Mains",
      heading: "Slow-cooked comfort",
      description: "Rich curries and familiar favourites.",
    },
    {
      id: "rice",
      label: "Rice",
      heading: "Fragrant rice",
      description: "Layered with spice and fresh herbs.",
    },
    {
      id: "drinks",
      label: "Drinks",
      heading: "Something refreshing",
      description: "Cooling pours for a generous meal.",
    },
    {
      id: "desserts",
      label: "Desserts",
      heading: "A sweet finish",
      description: "Warm, fragrant, and just indulgent enough.",
    },
  ],
  items: [
    {
      id: "paneer-tikka",
      name: "Charred paneer tikka",
      description: "Tandoor-charred paneer, peppers, red onion, mint chutney",
      price: 320,
      image: "/images/menu/illustrated/paneer-tikka.png",
      imageAlt: "Charred paneer tikka with peppers, onion, and mint chutney",
      categoryIds: ["popular", "small-plates"],
      tags: ["paneer", "tandoor", "mint", "starter"],
      dietaryLabel: "Vegetarian",
      spiceLabel: "Medium",
      available: true,
    },
    {
      id: "butter-chicken",
      name: "Old Delhi butter chicken",
      description: "Smoky chicken, tomato cream gravy, fenugreek, charred naan",
      price: 440,
      image: "/images/menu/illustrated/butter-chicken.png",
      imageAlt: "Butter chicken in a copper bowl with naan and coriander",
      categoryIds: ["popular", "mains"],
      tags: ["chicken", "tomato", "cream", "curry"],
      dietaryLabel: "Non-vegetarian",
      spiceLabel: "Mild",
      available: true,
    },
    {
      id: "dal-makhani",
      name: "Overnight dal makhani",
      description: "Black lentils cooked overnight, cultured butter, ginger",
      price: 340,
      image: "/images/menu/illustrated/dal-makhani.png",
      imageAlt: "Creamy black lentil dal makhani with ginger and coriander",
      categoryIds: ["popular", "mains"],
      tags: ["lentils", "dal", "butter", "vegetarian"],
      dietaryLabel: "Vegetarian",
      spiceLabel: "Mild",
      available: true,
    },
    {
      id: "vegetable-biryani",
      name: "Garden vegetable biryani",
      description: "Saffron basmati, seasonal vegetables, fried onion, cucumber raita",
      price: 360,
      image: "/images/menu/illustrated/vegetable-biryani.png",
      imageAlt: "Vegetable biryani with saffron rice, herbs, and cucumber raita",
      categoryIds: ["popular", "rice"],
      tags: ["rice", "saffron", "vegetables", "raita"],
      dietaryLabel: "Vegetarian",
      spiceLabel: "Medium",
      available: true,
    },
    {
      id: "masala-nimbu-soda",
      name: "Masala nimbu soda",
      description: "Fresh lime, mint, roasted cumin, black salt, sparkling water",
      price: 150,
      image: "/images/menu/illustrated/masala-nimbu-soda.png",
      imageAlt: "Chilled lime and mint masala soda with condensation",
      categoryIds: ["drinks"],
      tags: ["lime", "mint", "soda", "cumin"],
      dietaryLabel: "Vegetarian",
      spiceLabel: "Mild",
      available: true,
    },
    {
      id: "gulab-jamun",
      name: "Saffron gulab jamun",
      description: "Warm milk dumplings, saffron syrup, pistachio, rose petals",
      price: 220,
      image: "/images/menu/illustrated/gulab-jamun.png",
      imageAlt: "Three gulab jamun in saffron syrup with pistachio and rose petals",
      categoryIds: ["desserts"],
      tags: ["dessert", "saffron", "rose", "pistachio"],
      dietaryLabel: "Vegetarian",
      spiceLabel: "Mild",
      available: true,
    },
    {
      id: "achari-paneer-tikka",
      name: "Achari paneer tikka",
      description: "Paneer marinated in pickling spices, charred peppers, mint chutney",
      price: 340,
      image: "/images/menu/illustrated/achari-paneer-tikka.png",
      imageAlt: "Charred paneer cubes with peppers and mint chutney",
      categoryIds: ["popular", "small-plates"],
      tags: ["paneer", "pickle", "tandoor", "starter"],
      dietaryLabel: "Vegetarian",
      spiceLabel: "Hot",
      available: true,
    },
    {
      id: "paneer-tikka-sharing-platter",
      name: "Paneer tikka sharing platter",
      description: "A generous portion of smoky paneer, grilled vegetables, mint chutney",
      price: 520,
      image: "/images/menu/illustrated/paneer-tikka-sharing-platter.png",
      imageAlt: "Paneer tikka served with grilled peppers, onion, and chutney",
      categoryIds: ["small-plates"],
      tags: ["paneer", "platter", "sharing", "grilled"],
      dietaryLabel: "Vegetarian",
      spiceLabel: "Medium",
      available: true,
    },
    {
      id: "chicken-tikka-masala",
      name: "Chicken tikka masala",
      description: "Tandoor-roasted chicken in a spiced tomato gravy with coriander",
      price: 460,
      image: "/images/menu/illustrated/chicken-tikka-masala.png",
      imageAlt: "Chicken in a rich tomato gravy topped with coriander",
      categoryIds: ["popular", "mains"],
      tags: ["chicken", "tikka", "masala", "curry", "tomato"],
      dietaryLabel: "Non-vegetarian",
      spiceLabel: "Hot",
      available: true,
    },
    {
      id: "butter-chicken-sharing-bowl",
      name: "Butter chicken sharing bowl",
      description: "A generous bowl of smoky chicken in tomato cream gravy, served with naan",
      price: 690,
      image: "/images/menu/illustrated/butter-chicken-sharing-bowl.png",
      imageAlt: "Butter chicken in a copper bowl alongside naan",
      categoryIds: ["mains"],
      tags: ["chicken", "butter", "cream", "sharing", "naan"],
      dietaryLabel: "Non-vegetarian",
      spiceLabel: "Mild",
      available: true,
    },
    {
      id: "dhaba-style-dal",
      name: "Dhaba-style black dal",
      description: "Slow-cooked black lentils with a garlic, ginger, and chilli tempering",
      price: 310,
      image: "/images/menu/illustrated/dhaba-style-dal.png",
      imageAlt: "Black lentil dal garnished with ginger and coriander",
      categoryIds: ["mains"],
      tags: ["dal", "lentils", "garlic", "ginger", "chilli"],
      dietaryLabel: "Vegetarian",
      spiceLabel: "Hot",
      available: true,
    },
    {
      id: "dal-makhani-sharing-bowl",
      name: "Dal makhani sharing bowl",
      description: "Our overnight black lentils with cultured butter, made for two",
      price: 540,
      image: "/images/menu/illustrated/dal-makhani-sharing-bowl.png",
      imageAlt: "Creamy dal makhani topped with ginger and fresh herbs",
      categoryIds: ["mains"],
      tags: ["dal", "lentils", "butter", "sharing"],
      dietaryLabel: "Vegetarian",
      spiceLabel: "Mild",
      available: true,
    },
    {
      id: "hyderabadi-vegetable-biryani",
      name: "Hyderabadi vegetable biryani",
      description: "Dum-cooked basmati, vegetables, green chilli, mint, cucumber raita",
      price: 390,
      image: "/images/menu/illustrated/hyderabadi-vegetable-biryani.png",
      imageAlt: "Vegetable biryani with herbs, fried onions, and raita",
      categoryIds: ["popular", "rice"],
      tags: ["biryani", "rice", "dum", "mint", "vegetables"],
      dietaryLabel: "Vegetarian",
      spiceLabel: "Hot",
      available: true,
    },
    {
      id: "vegetable-biryani-sharing-pot",
      name: "Vegetable biryani sharing pot",
      description: "Saffron rice and seasonal vegetables for two, served with cooling raita",
      price: 580,
      image: "/images/menu/illustrated/vegetable-biryani-sharing-pot.png",
      imageAlt: "Saffron vegetable rice served with cucumber raita",
      categoryIds: ["rice"],
      tags: ["biryani", "rice", "saffron", "sharing", "raita"],
      dietaryLabel: "Vegetarian",
      spiceLabel: "Medium",
      available: true,
    },
    {
      id: "fresh-lime-soda",
      name: "Fresh lime soda",
      description: "Freshly squeezed lime, sparkling water, sugar syrup, mint",
      price: 130,
      image: "/images/menu/illustrated/fresh-lime-soda.png",
      imageAlt: "Chilled lime soda garnished with fresh mint",
      categoryIds: ["drinks"],
      tags: ["lime", "lemon", "soda", "mint", "refreshing"],
      dietaryLabel: "Vegetarian",
      spiceLabel: "Mild",
      available: true,
    },
    {
      id: "jaljeera-soda",
      name: "Mint jaljeera soda",
      description: "Lime and mint with roasted cumin, black salt, and sparkling water",
      price: 160,
      image: "/images/menu/illustrated/jaljeera-soda.png",
      imageAlt: "Mint and lime soda served chilled in a glass",
      categoryIds: ["drinks"],
      tags: ["jaljeera", "cumin", "mint", "lime", "soda"],
      dietaryLabel: "Vegetarian",
      spiceLabel: "Medium",
      available: true,
    },
    {
      id: "rose-gulab-jamun",
      name: "Rose gulab jamun",
      description: "Soft milk dumplings in rose-scented syrup with crushed pistachio",
      price: 210,
      image: "/images/menu/illustrated/rose-gulab-jamun.png",
      imageAlt: "Gulab jamun in syrup with rose petals and pistachio",
      categoryIds: ["desserts"],
      tags: ["dessert", "sweet", "rose", "pistachio", "gulab jamun"],
      dietaryLabel: "Vegetarian",
      spiceLabel: "Mild",
      available: true,
    },
    {
      id: "gulab-jamun-sharing-bowl",
      name: "Gulab jamun sharing bowl",
      description: "Six warm milk dumplings in saffron syrup, pistachio, and rose petals",
      price: 390,
      image: "/images/menu/illustrated/gulab-jamun-sharing-bowl.png",
      imageAlt: "Warm gulab jamun garnished with pistachio and rose petals",
      categoryIds: ["popular", "desserts"],
      tags: ["dessert", "sweet", "saffron", "sharing", "gulab jamun"],
      dietaryLabel: "Vegetarian",
      spiceLabel: "Mild",
      available: true,
    },
  ],
};
