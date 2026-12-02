import type { CustomerOrder } from "../../lib/customer-checkout";

// Illustrative design data only; never use these fixtures as production state.
export type FloorTable = {
  name?: string;
  internalLabel?: string;
  enabled?: boolean;
  area?: string;
  setupRevision?: number;
  number: number;
  seats: number;
  guests: number;
  minutes: number;
  visitId: string | null;
  bill: "open" | "requested" | "settling";
  billRevision?: number;
  billRequestedMinutes?: number;
  billHandedOffAt?: number;
  note: string;
  noteRevision?: number;
};

export type FloorOrder = {
  source?: "Customer QR" | "Floor staff" | "Cashier";
  revision?: number;
  rejectionReason?: string;
  minutes?: number;
  visitId?: string;
  customerOrder?: CustomerOrder;
  id: string;
  table: number;
  items: string;
  total: number;
  status: "New" | "Accepted" | "Preparing" | "Ready" | "Picked up" | "Served" | "Rejected";
  readyMinutes: number;
  pickedUpAt?: number;
  servedAt?: number;
  note?: string;
};

export type FloorRequest = {
  source?: "Customer QR" | "Floor staff";
  optionId?: string;
  sentAt?: number;
  visitId?: string;
  id: string;
  table: number;
  label: string;
  image: string;
  message: string;
  minutes: number;
  completed: boolean;
  completedAt?: number;
  revision?: number;
};

export const floorDashboardTables: FloorTable[] = [
  { number: 1, seats: 2, guests: 2, minutes: 26, visitId: "V-00121", bill: "open", note: "" },
  { number: 2, seats: 4, guests: 3, minutes: 36, visitId: "V-00122", bill: "open", note: "" },
  { number: 3, seats: 4, guests: 2, minutes: 28, visitId: "V-00123", bill: "open", note: "" },
  {
    number: 4,
    seats: 4,
    guests: 4,
    minutes: 64,
    visitId: "V-00124",
    bill: "requested",
    billRequestedMinutes: 7,
    note: "Guest asked for the bill.",
  },
  { number: 5, seats: 2, guests: 2, minutes: 18, visitId: "V-00125", bill: "open", note: "" },
  { number: 6, seats: 4, guests: 0, minutes: 0, visitId: null, bill: "open", note: "" },
  {
    number: 7,
    seats: 4,
    guests: 3,
    minutes: 52,
    visitId: "V-00127",
    bill: "open",
    note: "Less spicy food. One extra plate requested.",
  },
  {
    number: 8,
    seats: 2,
    guests: 2,
    minutes: 74,
    visitId: "V-00128",
    bill: "requested",
    billRequestedMinutes: 3,
    note: "",
  },
  { number: 9, seats: 4, guests: 0, minutes: 0, visitId: null, bill: "open", note: "" },
  { number: 10, seats: 4, guests: 2, minutes: 41, visitId: "V-00130", bill: "open", note: "" },
  { number: 11, seats: 6, guests: 0, minutes: 0, visitId: null, bill: "open", note: "" },
  { number: 12, seats: 4, guests: 4, minutes: 34, visitId: "V-00132", bill: "open", note: "" },
];

export const floorDashboardOrders: FloorOrder[] = [
  {
    id: "R-188",
    table: 1,
    items: "1 × Club Sandwich · 1 × Cold Coffee",
    total: 320,
    status: "Ready",
    readyMinutes: 6,
    note: "No onion",
  },
  {
    id: "R-191",
    table: 10,
    items: "2 × Veg Frankie",
    total: 280,
    status: "Ready",
    readyMinutes: 3,
  },
  {
    id: "R-179",
    table: 10,
    items: "2 × Paneer Pizza · 2 × Lime Soda",
    total: 700,
    status: "Served",
    readyMinutes: 0,
  },
  {
    id: "R-181",
    table: 2,
    items: "2 × Masala Dosa · 2 × Lassi",
    total: 860,
    status: "Served",
    readyMinutes: 0,
  },
  {
    id: "R-185",
    table: 3,
    items: "1 × Masala Dosa · 1 × Lassi",
    total: 420,
    status: "Preparing",
    readyMinutes: 0,
  },
  {
    id: "R-170",
    table: 4,
    items: "2 × Paneer Pizza · 2 × Garlic Bread",
    total: 840,
    status: "Served",
    readyMinutes: 0,
  },
  {
    id: "R-174",
    table: 4,
    items: "2 × Cold Coffee",
    total: 400,
    status: "Served",
    readyMinutes: 0,
  },
  {
    id: "R-200",
    table: 5,
    items: "1 × Tomato Soup · 1 × Veg Pizza",
    total: 320,
    status: "Preparing",
    readyMinutes: 0,
  },
  {
    id: "R-176",
    table: 7,
    items: "2 × Paneer Pizza · 2 × Garlic Bread",
    total: 840,
    status: "Served",
    readyMinutes: 0,
  },
  {
    id: "R-189",
    table: 7,
    items: "2 × Cold Coffee",
    total: 400,
    status: "Served",
    readyMinutes: 0,
  },
  {
    id: "R-166",
    table: 8,
    items: "2 × Veg Pizza · 2 × Lime Soda",
    total: 540,
    status: "Served",
    readyMinutes: 0,
  },
  {
    id: "R-192",
    table: 12,
    items: "2 × Manchow Soup · 2 × Veg Noodles",
    total: 760,
    status: "Preparing",
    readyMinutes: 0,
  },
  {
    id: "R-201",
    table: 2,
    items: "2 × Masala Dosa · 1 × Filter Coffee",
    total: 480,
    status: "Ready",
    readyMinutes: 12,
    note: "Chutney on the side",
  },
  {
    id: "R-202",
    table: 7,
    items: "1 × Paneer Pizza · 1 × Garlic Bread · 2 × Lime Soda",
    total: 580,
    status: "Ready",
    readyMinutes: 10,
    note: "Less spicy",
  },
  {
    id: "R-203",
    table: 12,
    items: "2 × Manchow Soup · 2 × Veg Noodles",
    total: 760,
    status: "Ready",
    readyMinutes: 9,
  },
  {
    id: "R-204",
    table: 3,
    items: "1 × Club Sandwich · 1 × Cold Coffee",
    total: 320,
    status: "Ready",
    readyMinutes: 7,
    note: "Sandwich cut into four pieces",
  },
  {
    id: "R-205",
    table: 5,
    items: "1 × Tomato Soup · 1 × Veg Pizza",
    total: 320,
    status: "Ready",
    readyMinutes: 4,
  },
  {
    id: "R-206",
    table: 1,
    items: "2 × Lassi",
    total: 240,
    status: "Ready",
    readyMinutes: 1,
    note: "No added sugar",
  },
  {
    id: "R-207",
    table: 10,
    items: "2 × Veg Frankie · 2 × Lime Soda",
    total: 460,
    status: "Picked up",
    readyMinutes: 15,
  },
  {
    id: "R-208",
    table: 12,
    items: "2 × Paneer Pizza · 2 × Garlic Bread · 2 × Cold Coffee",
    total: 1240,
    status: "Picked up",
    readyMinutes: 13,
    note: "Serve the drinks with the food",
  },
  {
    id: "R-209",
    table: 3,
    items: "1 × Masala Dosa · 1 × Lassi",
    total: 420,
    status: "Picked up",
    readyMinutes: 11,
  },
  {
    id: "R-210",
    table: 7,
    items: "2 × Tomato Soup",
    total: 240,
    status: "Picked up",
    readyMinutes: 8,
    note: "Croutons separately",
  },
  {
    id: "R-211",
    table: 2,
    items: "1 × Veg Pizza · 2 × Lime Soda",
    total: 380,
    status: "Picked up",
    readyMinutes: 6,
  },
  {
    id: "R-212",
    table: 5,
    items: "2 × Cold Coffee",
    total: 400,
    status: "Picked up",
    readyMinutes: 5,
    note: "One without ice",
  },
  {
    id: "R-213",
    table: 1,
    items: "1 × Club Sandwich",
    total: 120,
    status: "Picked up",
    readyMinutes: 3,
    note: "No onion",
  },
  {
    id: "R-214",
    table: 10,
    items: "1 × Manchow Soup · 1 × Veg Noodles",
    total: 380,
    status: "Picked up",
    readyMinutes: 2,
  },
  {
    id: "R-215",
    table: 4,
    items: "2 × Lassi",
    total: 240,
    status: "Served",
    readyMinutes: 0,
  },
  {
    id: "R-216",
    table: 8,
    items: "1 × Garlic Bread · 2 × Cold Coffee",
    total: 560,
    status: "Served",
    readyMinutes: 0,
    note: "Coffee without sugar",
  },
];

export const floorDashboardRequests: FloorRequest[] = [
  {
    id: "S-31",
    table: 12,
    label: "2 extra spoons",
    image: "/images/service/cutlery.png",
    message: "Guest requested cutlery",
    minutes: 4,
    completed: false,
  },
  {
    id: "S-32",
    table: 3,
    label: "Call staff",
    image: "/images/service/staff.png",
    message: "Need help with a menu question",
    minutes: 3,
    completed: false,
  },
  {
    id: "S-33",
    table: 7,
    label: "Clean table",
    image: "/images/service/clean.png",
    message: "Please clean before dessert",
    minutes: 2,
    completed: false,
  },
];
