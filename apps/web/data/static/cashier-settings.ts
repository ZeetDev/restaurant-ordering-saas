export const cashierDefaultPreferences = {
  receiptCopies: "1",
  paperWidth: "80 mm",
  receiptFooter: "Thank you for dining with us!",
  showItemNotes: true,
  soundAlerts: false,
  desktopAlerts: true,
  rememberPaymentMethod: true,
  autoLockWhenIdle: true,
  printReceiptAfterPayment: true,
  showDuplicateReceipt: true,
  billRequestAlerts: true,
  unpaidVisitAlerts: true,
  counterTokenAlerts: true,
  correctionAlerts: true,
};
export type CashierPreferences = typeof cashierDefaultPreferences;

export const cashierIdleTimeoutMs = 5 * 60 * 1000;

export const cashierPreferenceGroups = {
  payment: [
    {
      key: "rememberPaymentMethod",
      label: "Remember last payment method",
      description:
        "Preselect the last received payment method on new payment forms. Existing drafts keep their selection.",
    },
  ],
  receipt: [
    {
      key: "printReceiptAfterPayment",
      label: "Print receipt after payment",
      description:
        "Prepare a simulated print after a payment is confirmed. No physical receipt is printed.",
    },
    {
      key: "showDuplicateReceipt",
      label: "Show duplicate copy option",
      description: "Offer a simulated duplicate print on completed payment records.",
    },
    {
      key: "showItemNotes",
      label: "Item notes on receipts",
      description: "Include preparation notes in the receipt layout.",
    },
  ],
  alerts: [
    {
      key: "soundAlerts",
      label: "Sound for bill requests",
      description:
        "Allow sounds for new bill requests after you enable browser alerts on this station.",
    },
    {
      key: "desktopAlerts",
      label: "Station alert banners",
      description: "Show optional banners alongside the persistent New markers.",
    },
    {
      key: "billRequestAlerts",
      label: "Bill request alerts",
      description: "Include new bill requests and floor-staff handoffs in station alerts.",
    },
    {
      key: "unpaidVisitAlerts",
      label: "Unpaid visit alerts",
      description: "Include visits awaiting settlement in station alerts.",
    },
    {
      key: "counterTokenAlerts",
      label: "Counter token alerts",
      description: "Include counter tokens awaiting payment verification in station alerts.",
    },
    {
      key: "correctionAlerts",
      label: "Refund / correction warnings",
      description: "Include an extra reminder that corrections require an authorized manager.",
    },
  ],
} as const;

export const cashierAlertSamples = [
  { key: "billRequestAlerts", label: "Bill request and handoff alerts" },
  { key: "unpaidVisitAlerts", label: "Unpaid visit alerts" },
  { key: "counterTokenAlerts", label: "Counter token alerts" },
  { key: "correctionAlerts", label: "Refund / correction warnings" },
] as const;

export const cashierDevices = [
  {
    id: "printer",
    name: "Receipt printer",
    detail: "Counter 1 · Thermal receipt printer",
    action: "Test receipt",
  },
  {
    id: "drawer",
    name: "Cash drawer",
    detail: "Counter 1 · Connected through printer",
    action: "Test connection",
  },
] as const;
