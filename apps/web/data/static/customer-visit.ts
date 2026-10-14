export const customerVisitPreviewScenarios = [
  { id: "table-bill", label: "Table bill", group: "Table bill" },
  { id: "bill-requested", label: "Bill requested", group: "Table bill" },
  { id: "bill-settling", label: "Bill settlement locked", group: "Table bill" },
  { id: "visit-complete", label: "Visit complete", group: "Visit states" },
  { id: "ordering-paused", label: "Ordering paused", group: "Visit states" },
  { id: "visit-ended", label: "Table visit ended", group: "Visit states" },
  { id: "table-resetting", label: "Table reset in progress", group: "Visit states" },
  { id: "request-sent", label: "Service request sent", group: "Service" },
  { id: "something-wrong", label: "Something went wrong", group: "Reliability" },
] as const;
