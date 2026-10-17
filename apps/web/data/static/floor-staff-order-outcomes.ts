// Read-only visual scenarios. Never mix these sample outcomes into active visits or bills.
export const floorOrderOutcomePreviews = [
  {
    id: "PREVIEW-PENDING",
    status: "Pending acceptance",
    tone: "warning",
    items: "1 × Club Sandwich · 1 × Cold Coffee",
    amount: 320,
    message:
      "Waiting for Kitchen to accept this order. It is not ready for pickup and is not included in the accepted-order bill.",
    note: "No onion",
    billLabel: "Not added to bill",
  },
  {
    id: "PREVIEW-REJECTED",
    status: "Rejected",
    tone: "error",
    items: "2 × Lassi",
    amount: 240,
    message:
      "Kitchen could not accept this order because the item is unavailable. Help the guest choose an alternative; no charge is added to the bill.",
    note: "Reason: Lassi is unavailable",
    billLabel: "Excluded from bill",
  },
  {
    id: "PREVIEW-CANCELED",
    status: "Canceled",
    tone: "neutral",
    items: "1 × Club Sandwich",
    amount: 120,
    message:
      "This order was canceled before preparation with manager approval. It has no pickup or serving action. Cashier handles any payment adjustment if needed.",
    note: "Reason: Guest changed the order",
    billLabel: "Excluded from bill",
  },
] as const;
