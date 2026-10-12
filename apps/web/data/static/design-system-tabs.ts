export const tabSizeExamples = [
  { size: "xs", label: "Small", height: 40, token: "--height-xs" },
  { size: "sm", label: "Compact", height: 44, token: "--height-sm" },
  { size: "md", label: "Medium", height: 48, token: "--height-md" },
  { size: "lg", label: "Comfortable", height: 52, token: "--height-lg" },
  { size: "xl", label: "Large", height: 56, token: "--height-xl" },
] as const;

export const orderTabExamples = [
  {
    value: "new",
    label: "New",
    heading: "Ready for a first look",
    description: "Review each table's items before sending them to the kitchen.",
    rows: [
      {
        table: "Table 07",
        detail: "2 items · Paneer tikka, masala soda",
        status: "Awaiting review",
      },
      {
        table: "Table 12",
        detail: "3 items · Butter chicken, rice, dal",
        status: "Awaiting review",
      },
    ],
  },
  {
    value: "preparing",
    label: "Preparing",
    heading: "In the kitchen",
    description: "Keep preparation visible while the team gets each plate ready.",
    rows: [
      { table: "Table 03", detail: "2 items · Vegetable biryani, dal", status: "Cooking" },
      { table: "Table 09", detail: "1 item · Charred paneer tikka", status: "Cooking" },
    ],
  },
  {
    value: "served",
    label: "Served",
    heading: "At the table",
    description: "A quiet record of the plates that have reached their guests.",
    rows: [
      { table: "Table 04", detail: "2 items · Butter chicken, rice", status: "Served" },
      { table: "Table 11", detail: "2 items · Gulab jamun, masala soda", status: "Served" },
    ],
  },
] as const;
