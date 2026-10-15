// Design fixtures only. Replace with restaurant/floor-scoped server data for live service.
export const floorStaffHeaderPreview = {
  title: "Floor Service",
  description: "Keep tables moving and guests looked after.",
  restaurantName: "Spice Garden",
  floorName: "Floor A",
  readyCount: 2,
  requestCount: 3,
} as const;

export const floorStaffNavigation = [
  {
    segment: "",
    label: "Floor Service",
    icon: "dashboard",
    description: floorStaffHeaderPreview.description,
  },
  {
    segment: "manual-order",
    label: "Manual Order",
    icon: "order",
    description: "Help guests place an order at their table.",
  },
  {
    segment: "history",
    label: "History",
    icon: "history",
    description: "Look up past orders and floor service activity.",
  },
] as const;
