export type KitchenStatus =
  "new" | "accepted" | "preparing" | "ready" | "rejected" | "picked-up" | "served";
export type KitchenLane = "new" | "preparing" | "ready";

export type KitchenTicket = {
  id: string;
  table: number;
  status: KitchenStatus;
  minutes: number;
  source: "Customer QR" | "Floor staff" | "Cashier";
  visitId?: string;
  payment?: string;
  visit?: string;
  items: { name: string; quantity: number; variant?: string; note?: string }[];
  note?: string;
  revision: number;
  rejectionReason?: string;
};

export const kitchenAttentionMinutes = 12;

// Fixed visual snapshot, separate from the shared restaurant operations demo.
// Changes here never send orders, change menu availability, or notify staff.
export const kitchenQueuePreview: KitchenTicket[] = [
  {
    id: "R-204",
    table: 7,
    status: "new",
    minutes: 2,
    source: "Customer QR",
    revision: 1,
    items: [
      {
        name: "Manchow Soup",
        quantity: 2,
        variant: "Regular · Veg",
        note: "No garlic · extra spicy",
      },
      { name: "Veg Hakka Noodles", quantity: 1, variant: "Full plate · Medium spicy" },
    ],
  },
  {
    id: "R-205",
    table: 12,
    status: "new",
    minutes: 5,
    source: "Customer QR",
    revision: 1,
    items: [
      { name: "Veg Pizza", quantity: 1 },
      { name: "Cold Drink", quantity: 2, variant: "Thums Up · 750 ml" },
    ],
  },
  {
    id: "R-203",
    table: 5,
    status: "new",
    minutes: 7,
    source: "Customer QR",
    revision: 1,
    items: [
      { name: "Paneer Tikka", quantity: 1, note: "Less spicy" },
      { name: "Butter Naan", quantity: 2 },
    ],
  },
  {
    id: "R-199",
    table: 3,
    status: "preparing",
    minutes: 6,
    source: "Customer QR",
    revision: 1,
    items: [
      { name: "Masala Dosa", quantity: 1 },
      { name: "Sweet Lassi", quantity: 1 },
    ],
  },
  {
    id: "R-194",
    table: 2,
    status: "preparing",
    minutes: 14,
    source: "Customer QR",
    revision: 1,
    items: [
      { name: "Paneer Pizza", quantity: 2 },
      { name: "Garlic Bread", quantity: 1 },
    ],
  },
  {
    id: "R-198",
    table: 9,
    status: "preparing",
    minutes: 9,
    source: "Floor staff",
    revision: 1,
    items: [
      { name: "Veg Fried Rice", quantity: 2 },
      { name: "Chilli Paneer", quantity: 1 },
    ],
    note: "Bring both dishes together.",
  },
  {
    id: "R-202",
    table: 4,
    status: "accepted",
    minutes: 4,
    source: "Floor staff",
    revision: 1,
    items: [
      { name: "Tomato Soup", quantity: 2 },
      { name: "Grilled Sandwich", quantity: 1 },
    ],
  },
  {
    id: "R-188",
    table: 1,
    status: "ready",
    minutes: 18,
    source: "Customer QR",
    revision: 1,
    items: [
      { name: "Club Sandwich", quantity: 1 },
      { name: "Cold Coffee", quantity: 1 },
    ],
  },
  {
    id: "R-191",
    table: 10,
    status: "ready",
    minutes: 15,
    source: "Customer QR",
    revision: 1,
    items: [{ name: "Veg Frankie", quantity: 2 }],
  },
];

export const kitchenRejectionReasons = [
  { value: "unavailable", label: "Item unavailable" },
  { value: "capacity", label: "Kitchen at capacity" },
  { value: "instructions", label: "Cannot meet preparation request" },
  { value: "other", label: "Other reason" },
] as const;
