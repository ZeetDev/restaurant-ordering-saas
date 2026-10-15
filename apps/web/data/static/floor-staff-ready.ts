import type { FloorOrder } from "./floor-staff-dashboard";

export type DeliveryStatus = Exclude<FloorOrder["status"], "Preparing">;

export const floorDeliveryPageSize = 6;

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
