// Staff-created service requests are local design-preview fixtures only.
export const floorStaffRequestTypes = [
  { id: "staff", label: "Call staff", image: "/images/service/staff.png" },
  { id: "clean", label: "Clean table", image: "/images/service/clean.png" },
  { id: "cutlery", label: "Extra cutlery", image: "/images/service/cutlery.png" },
  { id: "other", label: "Other help", image: "/images/service/staff.png" },
] as const;

export type FloorRequestDraft = { typeId: string; message: string };
export const floorRequestMessageLimit = 300;
