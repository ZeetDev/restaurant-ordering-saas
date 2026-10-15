// Design fixtures only. Replace with restaurant/floor-scoped server data for live service.
export const floorBillHandoffImage = "/images/service/bill-handoff.png";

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
    segment: "ready-to-serve",
    label: "Ready to Serve",
    icon: "ready",
    description: "Pick up ready orders and deliver them to the right table.",
    count: "readyCount",
  },
  {
    segment: "service-requests",
    label: "Service Requests",
    icon: "requests",
    description: "See what guests need and complete their requests.",
    count: "requestCount",
  },
  {
    segment: "bill-handoff",
    label: "Bill Handoff",
    icon: "bills",
    description: "Review requested bills and hand them to cashier.",
    count: "billCount",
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
