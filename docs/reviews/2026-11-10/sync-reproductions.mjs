import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
import path from "node:path";
import { writeFileSync } from "node:fs";
const mod = (rel) => import(pathToFileURL(path.join(process.cwd(), "apps/web", rel)));
const { restaurantPreviewSeed } = await mod("data/static/restaurant-preview.ts");
const { customerMenu } = await mod("data/static/customer-menu.ts");
const { createCheckout, customerOrderPaymentLabel } = await mod("lib/customer-checkout.ts");
const {
  applyPreviewCommand: apply,
  customerVisitOrders,
  previewBills,
} = await mod("lib/restaurant-preview-model.ts");
const { buildAdminOrders } = await mod("lib/admin-records.ts");
const { cashierBalance, emptyCashierPaymentDraft, settleCashierPreview } =
  await mod("lib/cashier-bills.ts");
const { restaurantPreview } = await mod("lib/restaurant-preview.ts");
const { isConnectedCustomerPreview } = await mod("lib/customer-cart.ts");
const { customerCheckoutOrderingScreens, customerCheckoutPreviewBase } = await mod(
  "data/static/customer-checkout-preview.ts",
);
const { customerDesignFeedback } = await mod("data/static/customer-design-preview.ts");
const { customerVisitAdapter } = await mod("lib/customer-visit-adapter.ts");
const results = [];
let s = apply(restaurantPreviewSeed(), {
  type: "startVisit",
  table: 6,
  guests: 2,
  visitId: "AUDIT-VISIT",
});
const guest = (id) => ({
  ...createCheckout(
    customerMenu,
    "spice-garden",
    { "paneer-tikka": 1 },
    {},
    { instructions: "", needsCutlery: false },
  ),
  id,
  orderId: id,
  visitId: "AUDIT-VISIT",
  tableNumber: 6,
  tableLabel: "Table 6",
  method: "later",
  paymentStatus: "idle",
  status: "awaiting-staff",
  submittedAt: 1,
});
s = apply(s, { type: "order", order: guest("AUDIT-REJECT") });
s = apply(s, { type: "order", order: guest("AUDIT-ACCEPT") });
s = apply(s, { type: "kitchenTicket", id: "AUDIT-REJECT", status: "rejected", reason: "Sold out" });
for (const status of ["accepted", "preparing", "ready"])
  s = apply(s, { type: "kitchenTicket", id: "AUDIT-ACCEPT", status });
s = apply(s, { type: "delivery", id: "AUDIT-ACCEPT", from: "Ready", at: 1 });
s = apply(s, { type: "delivery", id: "AUDIT-ACCEPT", from: "Picked up", at: 2 });
s = apply(s, {
  type: "request",
  request: {
    id: "AUDIT-WATER",
    visitId: "AUDIT-VISIT",
    table: 6,
    label: "Water",
    message: "Two glasses",
    image: "/images/service/water.png",
    minutes: 0,
    completed: false,
    source: "Customer QR",
  },
});
s = apply(s, { type: "requestBill", visitId: "AUDIT-VISIT" });
s = apply(s, { type: "handoff", visitId: "AUDIT-VISIT" });
const bill = previewBills(s).find((x) => x.visit === "AUDIT-VISIT");
const settlement = settleCashierPreview(
  bill,
  { status: "unpaid" },
  {
    ...emptyCashierPaymentDraft,
    cashReceived: "1000",
    amountVerified: true,
    receiptVerified: true,
  },
  "recorded",
  cashierBalance(bill),
).settlement;
s = apply(s, { type: "cashier", patch: { settlements: { [bill.id]: settlement } } });
const customer = customerVisitOrders(s, "AUDIT-VISIT", "spice-garden").find(
  (x) => x.orderId === "AUDIT-REJECT",
);
const admin = buildAdminOrders(s).find((x) => x.id === "AUDIT-REJECT");
assert.equal(customer.paymentStatus, "idle");
assert.equal(customer.settlementMethod, undefined);
assert.equal(customerOrderPaymentLabel(customer), "Not charged");
assert.equal(admin.payment, "Not charged");
assert.equal(bill.orders, 1);
results.push({
  id: "payment-projection",
  fixed: true,
  billBalance: cashierBalance(bill),
  includedOrders: bill.orderIds,
  excludedOrder: "AUDIT-REJECT",
  customer: {
    status: customer.status,
    paymentStatus: customer.paymentStatus,
    settlementMethod: customer.settlementMethod,
  },
  admin: { payment: admin.payment },
  result: "The rejected order remains uncharged in both Customer and Admin after settlement.",
});
const beforeCount = s.history.length;
const close = {
  type: "cashier",
  patch: { settlements: { [bill.id]: { ...settlement, status: "closed" } } },
};
assert.throws(() => apply(s, close), /service requests/i);
const request = s.requests.find((r) => r.id === "AUDIT-WATER");
const visibleRequests = s.requests.filter((r) =>
  s.tables.some((t) => t.visitId && t.visitId === r.visitId),
);
assert.equal(request.completed, false);
assert.equal(
  visibleRequests.some((r) => r.id === "AUDIT-WATER"),
  true,
);
results.push({
  id: "service-on-close",
  fixed: true,
  visitClosed: !!s.closedVisits["AUDIT-VISIT"],
  requestStillOpen: !request.completed,
  requestVisibleInFloorQueue: visibleRequests.some((r) => r.id === "AUDIT-WATER"),
  historyForRequest: s.history.filter((r) => r.referenceId === "AUDIT-WATER").length,
  result:
    "Closure is blocked while service work remains open; payment and the visible request are preserved.",
});
s = apply(s, {
  type: "rows",
  field: "requests",
  rows: [{ key: "AUDIT-WATER", changes: { completed: true, revision: 1 } }],
});
s = apply(s, close);
assert.equal(s.history.length, beforeCount + 1);
assert.equal(s.history.filter((row) => row.id === "visit:AUDIT-VISIT:closed").length, 1);
s = apply(s, close);
assert.equal(s.history.length, beforeCount + 1);
results.push({
  id: "closure-history",
  fixed: true,
  historyLengthBefore: beforeCount,
  historyLengthAfter: s.history.length,
  closureEvents: s.history.filter((r) => r.visitId === "AUDIT-VISIT" && r.type === "visit").length,
  result:
    "Closure succeeds after service completion and creates exactly one Floor History entry, including on retry.",
});
const galleryBefore = restaurantPreview.getSnapshot().requests.length;
const destinations = [
  ...customerCheckoutOrderingScreens.map((screen) => screen.href),
  ...customerDesignFeedback.map((screen) => `${customerCheckoutPreviewBase}${screen.destination}`),
];
for (const href of destinations) {
  const slug = href.split("/")[2];
  assert.equal(slug, "checkout-preview");
  assert.equal(isConnectedCustomerPreview(slug), false);
  await customerVisitAdapter.sendServiceRequest({
    restaurantSlug: slug,
    optionId: "water",
    label: "Water",
    message: "AUDIT gallery request",
  });
}
const galleryAfter = restaurantPreview.getSnapshot().requests.length;
assert.equal(galleryAfter, galleryBefore);
results.push({
  id: "gallery-isolation",
  fixed: true,
  destinationsChecked: destinations.length,
  checkoutPreviewConnected: isConnectedCustomerPreview("checkout-preview"),
  beforeRequests: galleryBefore,
  afterRequests: galleryAfter,
  result:
    "All gallery ordering/feedback destinations are isolated; requests leave the shared restaurant unchanged.",
});
writeFileSync(
  path.join(process.env.TEMP, "restaurant-sync-fix-results.json"),
  JSON.stringify(results, null, 2),
);
console.log(JSON.stringify(results, null, 2));
