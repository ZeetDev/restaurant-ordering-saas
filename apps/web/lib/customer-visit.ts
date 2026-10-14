export type CustomerVisitStatus = "active" | "ordering-paused" | "ended" | "resetting" | "complete";

export type CustomerBillStatus = "idle" | "requested" | "settling" | "paid";

export type CustomerServiceRequest = {
  id: string;
  optionId: string;
  label: string;
  message: string;
  sentAt: number;
};

export type CustomerVisit = {
  status: CustomerVisitStatus;
  billStatus: CustomerBillStatus;
  billRequestedAt?: number;
  completedAt?: number;
  lastServiceRequest?: CustomerServiceRequest;
};

export const defaultCustomerVisit: CustomerVisit = {
  status: "active",
  billStatus: "idle",
};
