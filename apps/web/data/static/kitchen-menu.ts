import type { MenuItem } from "./customer-menu";

export type KitchenMenuCategory = string;
export type KitchenMenuItem = {
  id: string;
  name: string;
  category: KitchenMenuCategory;
  price: number;
  available: boolean;
  revision: number;
  detail?: MenuItem;
};
export type KitchenMenuChange = {
  id: string;
  itemId: string;
  name: string;
  available: boolean;
  when: string;
};
export type KitchenMenuState = {
  items: KitchenMenuItem[];
  changes: KitchenMenuChange[];
  sequence: number;
};

// Independent kitchen design catalog; prices are read-only sample values.
const catalog: [string, string, KitchenMenuCategory, number, boolean?][] = [
  ["manchow-soup", "Manchow Soup", "soups", 160],
  ["tomato-soup", "Tomato Soup", "soups", 140],
  ["sweet-corn-soup", "Sweet Corn Soup", "soups", 150, false],
  ["hot-sour-soup", "Hot & Sour Soup", "soups", 160],
  ["vegetable-clear-soup", "Vegetable Clear Soup", "soups", 130],
  ["mushroom-soup", "Cream of Mushroom Soup", "soups", 170],
  ["veg-pizza", "Veg Pizza", "pizza", 180],
  ["paneer-pizza", "Paneer Pizza", "pizza", 260, false],
  ["margherita", "Margherita Pizza", "pizza", 190],
  ["farmhouse-pizza", "Farmhouse Pizza", "pizza", 280],
  ["corn-cheese-pizza", "Corn & Cheese Pizza", "pizza", 240],
  ["mushroom-pizza", "Mushroom Pizza", "pizza", 250],
  ["garlic-bread", "Garlic Bread", "pizza", 120],
  ["hakka-noodles", "Veg Hakka Noodles", "chinese", 180],
  ["schezwan-noodles", "Schezwan Noodles", "chinese", 190],
  ["veg-fried-rice", "Veg Fried Rice", "chinese", 180],
  ["schezwan-rice", "Schezwan Fried Rice", "chinese", 190],
  ["chilli-paneer", "Chilli Paneer", "chinese", 240],
  ["veg-manchurian", "Veg Manchurian", "chinese", 210],
  ["spring-rolls", "Vegetable Spring Rolls", "chinese", 170],
  ["masala-chaas", "Masala Chaas", "drinks", 60, false],
  ["cold-coffee", "Cold Coffee", "drinks", 120],
  ["sweet-lassi", "Sweet Lassi", "drinks", 100],
  ["fresh-lime", "Fresh Lime Soda", "drinks", 90],
  ["cold-drink", "Cold Drink", "drinks", 80],
  ["iced-tea", "Lemon Iced Tea", "drinks", 110],
  ["bottled-water", "Bottled Water", "drinks", 30],
];

export const kitchenMenuPreview: KitchenMenuState = {
  items: catalog.map(([id, name, category, price, available = true]) => ({
    id,
    name,
    category,
    price,
    available,
    revision: 1,
  })),
  changes: [
    {
      id: "seed:corn",
      itemId: "sweet-corn-soup",
      name: "Sweet Corn Soup",
      available: false,
      when: "2 min ago",
    },
    {
      id: "seed:paneer",
      itemId: "paneer-pizza",
      name: "Paneer Pizza",
      available: false,
      when: "6 min ago",
    },
    {
      id: "seed:coffee",
      itemId: "cold-coffee",
      name: "Cold Coffee",
      available: true,
      when: "9 min ago",
    },
    {
      id: "seed:chaas",
      itemId: "masala-chaas",
      name: "Masala Chaas",
      available: false,
      when: "12 min ago",
    },
  ],
  sequence: 0,
};

export const kitchenOrderContextPreview = {
  payment: "Unpaid · Pay at end",
  visit: "Active",
  snapshotMinutes: 12 * 60 + 24,
} as const;
