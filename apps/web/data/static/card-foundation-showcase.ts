export const cardFoundationSurfaces = [
  { variant: "filled", label: "Filled" },
  { variant: "elevated", label: "Elevated" },
  { variant: "outlined", label: "Outlined" },
] as const;

export const cardFoundationVisit = {
  table: "07",
  seats: 4,
  location: "Window side",
  image: "/images/home/paneer-tikka-illustrated.png",
  ticket: "K-024",
  note: "Serve the chutney on the side.",
  items: [
    { name: "Paneer tikka", quantity: 2, unitPrice: 240 },
    { name: "Fresh lime soda", quantity: 2, unitPrice: 85 },
  ],
  tax: 32.5,
} as const;

export const cardFoundationPanels = [
  { id: "kitchen", name: "Kitchen", description: "Prepare orders", icon: "skillet" },
  { id: "floor", name: "Floor staff", description: "Serve tables", icon: "room_service" },
] as const;
