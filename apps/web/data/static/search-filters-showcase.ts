import { subDays } from "date-fns";

export const menuCategoryFilters = [
  { value: "all", label: "All categories" },
  { value: "starters", label: "Starters" },
  { value: "mains", label: "Mains" },
  { value: "desserts", label: "Desserts" },
] as const;

export type MenuCategoryFilter = (typeof menuCategoryFilters)[number]["value"];

// @icons eco check_circle
export const menuQuickFilters = [
  { value: "vegetarian", label: "Vegetarian", icon: "eco" },
  { value: "available", label: "In stock", icon: "check_circle" },
] as const;

export type MenuQuickFilter = (typeof menuQuickFilters)[number]["value"];

export const searchFiltersMenu = [
  { name: "Paneer tikka", category: "starters", vegetarian: true, available: true },
  { name: "Pepper chicken", category: "starters", vegetarian: false, available: true },
  { name: "Masala dosa", category: "mains", vegetarian: true, available: true },
  { name: "Chicken biryani", category: "mains", vegetarian: false, available: true },
  { name: "Mango kulfi", category: "desserts", vegetarian: true, available: false },
  { name: "Gulab jamun", category: "desserts", vegetarian: true, available: true },
] satisfies readonly {
  name: string;
  category: Exclude<MenuCategoryFilter, "all">;
  vegetarian: boolean;
  available: boolean;
}[];

export const paymentStatusFilters = [
  { value: "paid", label: "Paid" },
  { value: "pending", label: "Pending" },
  { value: "refunded", label: "Refunded" },
] as const;

export type PaymentStatusFilter = (typeof paymentStatusFilters)[number]["value"];

export const paymentSortOptions = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "highest", label: "Highest total" },
  { value: "lowest", label: "Lowest total" },
] as const;

export type PaymentSort = (typeof paymentSortOptions)[number]["value"];

export const paymentGroups = [
  { value: "none", label: "None" },
  { value: "status", label: "Payment status" },
  { value: "date", label: "Payment date" },
] as const;

export type PaymentGroup = (typeof paymentGroups)[number]["value"];

export const paymentViews = [
  { value: "table", label: "Table view", icon: "table_chart" },
  { value: "list", label: "List view", icon: "view_list" },
] as const;

export type PaymentView = (typeof paymentViews)[number]["value"];

export const paymentPreviewDate = new Date(2026, 11, 6);

export const paymentDatePresets = [
  { label: "All dates", value: null },
  { label: "Today", value: { from: paymentPreviewDate, to: paymentPreviewDate } },
  { label: "Last 7 days", value: { from: subDays(paymentPreviewDate, 6), to: paymentPreviewDate } },
] as const;

export const paymentAmountBounds = [0, 2000] as const;

const paymentSamples = [
  { order: "1046", daysAgo: 0, total: 850, status: "paid" },
  { order: "1045", daysAgo: 0, total: 450, status: "pending" },
  { order: "1042", daysAgo: 1, total: 1250, status: "paid" },
  { order: "1039", daysAgo: 3, total: 650, status: "refunded" },
  { order: "1036", daysAgo: 6, total: 1500, status: "paid" },
  { order: "1031", daysAgo: 9, total: 300, status: "refunded" },
] satisfies readonly {
  order: string;
  daysAgo: number;
  total: number;
  status: PaymentStatusFilter;
}[];

export const searchFiltersPayments = paymentSamples.map(({ daysAgo, ...payment }) => ({
  ...payment,
  date: subDays(paymentPreviewDate, daysAgo),
}));
