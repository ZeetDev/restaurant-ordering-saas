export const customerMenuSortOptions = [
  { value: "menu", label: "Menu order" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
  { value: "name", label: "Name A–Z" },
] as const;

export const customerMenuGroupOptions = [
  { value: "category", label: "Category" },
  { value: "dietary", label: "Dietary preference" },
  { value: "none", label: "No grouping" },
] as const;

export const customerMenuDietaryOptions = [
  { value: "all", label: "All dishes" },
  { value: "Vegetarian", label: "Vegetarian" },
  { value: "Non-vegetarian", label: "Non-vegetarian" },
] as const;

export const customerMenuSpiceOptions = [
  { value: "Mild", label: "Mild" },
  { value: "Medium", label: "Medium" },
  { value: "Hot", label: "Hot" },
] as const;

export const customerMenuViews = [
  { value: "photos", label: "Photo view", icon: "grid_view" },
  { value: "compact", label: "Compact list", icon: "list" },
] as const;

export const customerMenuBatchSize = 24;
