export type DemoMenuCategory = { id: string; label: string };
export type DemoMenuRecord = {
  id: string;
  name: string;
  category: string;
  available: boolean;
  archived?: boolean;
};

export const demoMenuCategories: readonly DemoMenuCategory[] = [
  { id: "starters", label: "Starters" },
  { id: "mains", label: "Mains" },
  { id: "desserts", label: "Desserts" },
];

export const demoMenuRecords: readonly DemoMenuRecord[] = [
  { id: "paneer", name: "Paneer tikka", category: "starters", available: true },
  { id: "pepper", name: "Pepper chicken", category: "starters", available: true },
  { id: "dosa", name: "Masala dosa", category: "mains", available: true },
  { id: "biryani", name: "Chicken biryani", category: "mains", available: true },
  { id: "kulfi", name: "Mango kulfi", category: "desserts", available: false },
];

export const demoBulkSelectedIds = ["paneer", "kulfi"];
