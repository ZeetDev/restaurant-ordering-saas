import type { ActivityEvent } from "@workspace/ui/lib/activity-store";

export const staffCardTables = [
  { number: "09", zone: "Window", capacity: 4, guests: 0, status: "free" },
  { number: "07", zone: "Dining room", capacity: 4, guests: 3, status: "occupied" },
  { number: "12", zone: "Booth", capacity: 6, guests: 4, status: "settling" },
  { number: "05", zone: "Terrace", capacity: 2, guests: 0, status: "resetting" },
] as const;

export const staffCardTicket = {
  reference: "K-024",
  table: "07",
  age: "8 min ago",
  items: [
    { name: "Charred paneer tikka", quantity: 2, options: "Sharing portion · Mint chutney" },
    { name: "Garden vegetable biryani", quantity: 1, options: "Mild · Raita on the side" },
  ],
  note: "Send the starters first.",
} as const;

export const staffCardHandoff = {
  reference: "K-021",
  pickup: "Cold pass",
  destination: "Table 07",
  items: [{ name: "Fresh lime soda", quantity: 2 }],
} as const;

export const staffCardRequest = {
  id: "request:card-gallery-water",
  table: "07",
  name: "Water refill",
  note: "One jug and two clean glasses.",
  age: "3 min ago",
} as const;

export const staffCardRequestEvents = {
  open: [{ id: staffCardRequest.id, revision: "opened", groups: ["cards:service-requests"] }],
  completed: [
    { id: staffCardRequest.id, revision: "completed", groups: ["cards:service-requests"] },
  ],
} satisfies Record<string, ActivityEvent[]>;

export const staffCardToken = {
  number: "18",
  prefix: "T",
  counter: "Front counter",
  amount: 480,
  items: [
    { name: "Garden vegetable biryani", quantity: 1 },
    { name: "Fresh lime soda", quantity: 1 },
  ],
} as const;

export const staffCardBill = {
  table: "12",
  visit: "V-012",
  due: 754,
  method: "Cash",
  receipt: { reference: "RC-0124", time: "7:18 PM" },
} as const;

export const staffCardPreviousReceipt = {
  table: "04",
  reference: "RC-0123",
  time: "7:06 PM",
  method: "Cash",
  amount: 492,
} as const;
