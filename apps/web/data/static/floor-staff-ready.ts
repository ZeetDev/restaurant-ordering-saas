import type { FloorOrder } from "./floor-staff-dashboard";

export type DeliveryStatus = Extract<FloorOrder["status"], "Ready" | "Picked up" | "Served">;

export const floorDeliveryPageSize = 6;

// Local transparent PNGs for the illustrative staff delivery orders.
export const floorDeliveryItemImages: Record<string, string> = {
  "Cold Drink": "/images/floor-delivery/cold-drink.png",
  "Cold drink": "/images/floor-delivery/cold-drink.png",
  "French Fries": "/images/floor-delivery/french-fries.png",
  "French fries": "/images/floor-delivery/french-fries.png",
  "Club Sandwich": "/images/floor-delivery/club-sandwich.png",
  "Cold Coffee": "/images/floor-delivery/cold-coffee.png",
  "Veg Frankie": "/images/floor-delivery/veg-frankie.png",
  "Paneer Pizza": "/images/floor-delivery/paneer-pizza.png",
  "Lime Soda": "/images/floor-delivery/lime-soda.png",
  "Masala Dosa": "/images/floor-delivery/masala-dosa.png",
  "Filter Coffee": "/images/floor-delivery/filter-coffee.png",
  Lassi: "/images/floor-delivery/lassi.png",
  "Garlic Bread": "/images/floor-delivery/garlic-bread.png",
  "Tomato Soup": "/images/floor-delivery/tomato-soup.png",
  "Veg Pizza": "/images/floor-delivery/veg-pizza.png",
  "Manchow Soup": "/images/floor-delivery/manchow-soup.png",
  "Veg Noodles": "/images/floor-delivery/veg-noodles.png",
};

export const floorDeliveryLanes = [
  {
    status: "Ready",
    description: "Collect from the kitchen",
    accepts: null,
    next: "Picked up",
    emptyTitle: "All caught up",
    emptyDescription: "Orders appear here when the kitchen marks them ready.",
  },
  {
    status: "Picked up",
    description: "On the way to the table",
    accepts: "Ready",
    next: "Served",
    emptyTitle: "Nothing on the way",
    emptyDescription: "Pick up a ready order to start its delivery.",
  },
  {
    status: "Served",
    description: "Delivered to the guest",
    accepts: "Picked up",
    next: null,
    emptyTitle: "Ready for the first delivery",
    emptyDescription: "Mark an order served once it reaches the table.",
  },
] as const satisfies ReadonlyArray<{
  status: DeliveryStatus;
  description: string;
  accepts: DeliveryStatus | null;
  next: DeliveryStatus | null;
  emptyTitle: string;
  emptyDescription: string;
}>;
