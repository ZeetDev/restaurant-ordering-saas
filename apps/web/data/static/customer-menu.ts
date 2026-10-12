export type MenuCategory = {
  id: string;
  label: string;
  heading: string;
  description: string;
};

export type MenuItem = {
  id: string;
  name: string;
  description: string;
  price: number;
  image: string;
  imageAlt: string;
  categoryIds: string[];
  tags: string[];
  dietaryLabel: "Vegetarian" | "Non-vegetarian";
  spiceLabel: "Mild" | "Medium" | "Hot";
  available: boolean;
};

export type CustomerMenuData = {
  restaurant: {
    name: string;
    descriptor: string;
    tableLabel: string;
  };
  categories: MenuCategory[];
  items: MenuItem[];
};

export const customerMenu: CustomerMenuData = {
  restaurant: {
    name: "Aangan",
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
      image: "/images/menu/paneer-tikka.png",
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
      image: "/images/menu/butter-chicken.png",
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
      image: "/images/menu/dal-makhani.png",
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
      image: "/images/menu/vegetable-biryani.png",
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
      image: "/images/menu/masala-nimbu-soda.png",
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
      image: "/images/menu/gulab-jamun.png",
      imageAlt: "Three gulab jamun in saffron syrup with pistachio and rose petals",
      categoryIds: ["desserts"],
      tags: ["dessert", "saffron", "rose", "pistachio"],
      dietaryLabel: "Vegetarian",
      spiceLabel: "Mild",
      available: true,
    },
  ],
};
