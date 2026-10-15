// Illustrative design data only; never use these fixtures as production state.
export type FloorTable = {
  number: number;
  seats: number;
  guests: number;
  minutes: number;
  visitId: string | null;
  bill: "open" | "requested" | "settling";
  billRequestedMinutes?: number;
  note: string;
};

export type FloorOrder = {
  id: string;
  table: number;
  items: string;
  total: number;
  status: "Preparing" | "Ready" | "Picked up" | "Served";
  readyMinutes: number;
  note?: string;
};

export type FloorRequest = {
  id: string;
  table: number;
  label: string;
  message: string;
  minutes: number;
  completed: boolean;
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
];

export const floorDashboardRequests: FloorRequest[] = [
  {
    id: "S-31",
    table: 12,
    label: "2 extra spoons",
    message: "Guest requested cutlery",
    minutes: 4,
    completed: false,
  },
  {
    id: "S-32",
    table: 3,
    label: "Call staff",
    message: "Need help with a menu question",
    minutes: 3,
    completed: false,
  },
  {
    id: "S-33",
    table: 7,
    label: "Clean table",
    message: "Please clean before dessert",
    minutes: 2,
    completed: false,
  },
];
