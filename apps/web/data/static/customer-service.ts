export const customerServiceOptions = [
  {
    id: "staff",
    label: "Call our team",
    description: "Questions or a little help",
    image: "/images/service/staff.png",
    placeholder: "What would you like a hand with?",
    layout: "wide",
  },
  {
    id: "water",
    label: "Water refill",
    description: "For your table",
    image: "/images/service/water.png",
    placeholder: "For example, two glasses of water",
    layout: "tile",
  },
  {
    id: "plate",
    label: "Extra plates",
    description: "Made for sharing",
    image: "/images/service/plate.png",
    placeholder: "For example, two extra plates",
    layout: "tile",
  },
  {
    id: "cutlery",
    label: "Cutlery",
    description: "Spoons and forks",
    image: "/images/service/cutlery.png",
    placeholder: "For example, a spoon and a fork",
    layout: "tile",
  },
  {
    id: "tissues",
    label: "Tissues",
    description: "A few more, please",
    image: "/images/service/tissues.png",
    placeholder: "Anything else we should know?",
    layout: "tile",
  },
  {
    id: "clean",
    label: "Clean the table",
    description: "A quick tidy-up",
    image: "/images/service/clean.png",
    placeholder: "For example, please clear the empty plates",
    layout: "wide",
  },
] as const;

export type CustomerServiceId = (typeof customerServiceOptions)[number]["id"];
export const customerServiceSettings = { messageLimit: 180 } as const;
