export type AdminOption = { id: string; name: string; price: number; default: boolean };
export type AdminOptionGroup = {
  id: string;
  name: string;
  instruction: string;
  min: number;
  max: number;
  options: AdminOption[];
};
export type AdminOptionsRecord = {
  revision: number;
  groups: AdminOptionGroup[];
  requiresSelection?: boolean;
};
export const adminOptionSeed: Record<string, AdminOptionsRecord> = {
  "paneer-tikka": {
    revision: 1,
    requiresSelection: true,
    groups: [
      {
        id: "size",
        name: "Size",
        instruction: "Choose one size",
        min: 1,
        max: 1,
        options: [
          { id: "regular", name: "Regular", price: 0, default: true },
          { id: "large", name: "Large", price: 60, default: false },
          { id: "sharing", name: "Sharing", price: 120, default: false },
        ],
      },
      {
        id: "spice",
        name: "Spice level",
        instruction: "Choose your spice level",
        min: 0,
        max: 1,
        options: [
          { id: "mild", name: "Mild", price: 0, default: false },
          { id: "hot", name: "Hot", price: 0, default: false },
        ],
      },
      {
        id: "extras",
        name: "Extras",
        instruction: "Add something extra",
        min: 0,
        max: 2,
        options: [
          { id: "chutney", name: "Extra mint chutney", price: 20, default: false },
          { id: "cheese", name: "Cheese", price: 30, default: false },
        ],
      },
    ],
  },
};
export const adminImportHeaders = [
  "category",
  "name",
  "price",
  "description",
  "food_type",
  "available",
  "image",
];
export const adminImportTemplate =
  "category,name,price,description,food_type,available,image\r\nsmall-plates,House paneer,320,Charred paneer with mint chutney,Vegetarian,true,\r\ndrinks,House lemonade,120,Fresh lime and mint,Vegetarian,true,\r\n";
export const adminTableAreas = ["Indoor", "Window", "Outdoor"];
export const adminImportLimit = 5 * 1024 * 1024;
