# Customer checkout

The cart’s **Place order** button opens `/r/[restaurantSlug]/payment`.
It does not submit an order or clear the cart.

## Paths

- **Pay after your meal:** send the order, then show an awaiting-staff receipt and tracking.
- **UPI / online:** review the itemised total, select an app or UPI ID, wait for payment confirmation, then send the paid order. Pending payments cannot start another payment. Returning from an app alone must never establish success.
- **Pay at counter:** review the total, create a token, and wait for a cashier-confirmed payment. “I’m at the counter” changes the screen, not the payment state. Payment confirmation and staff acceptance remain separate.

Orders are listed at `/r/[restaurantSlug]/orders`; each receipt and tracking screen has its own `/orders/[orderId]` URL. Item notes, table instructions, cutlery, payment snapshots and order receipts survive refresh in the same tab. Browser storage is a preview convenience, not a source of authoritative payment or table-visit data.

## Design preview

In development, `/design-system/checkout` opens isolated sample scenarios for payment choices, UPI methods, pending/success/failure/cancellation, counter tokens, order acceptance/preparation/serving/rejection and refunds. Sample scenarios use the `checkout-preview` restaurant namespace. The gallery returns 404 in production.

Development order and UPI results are simulated and clearly labelled. The counter adapter intentionally remains pending: a guest cannot confirm a cashier payment. Counter success is available as a gallery fixture.

## Live integration required

`apps/web/lib/customer-checkout-adapter.ts` is the integration boundary. Its current production implementation rejects all submissions and payment actions. Do not enable its development simulator in production.

Before enabling live checkout, replace it with authenticated, visit-scoped server endpoints that:

1. Recheck availability and calculate all prices, fees, taxes and discounts on the server. Return changes for review before charging or submitting.
2. Use the checkout ID as a server-enforced order idempotency key. Persist payment attempts separately with provider idempotency and recovery identifiers.
3. Start supported provider checkout methods, then establish payment status from signed webhooks or authenticated server queries. Neither a URL parameter nor browser storage proves payment. Keep UPI IDs transient and never collect a UPI PIN.
4. Create counter tokens on the server and return payment confirmation only after an authorised cashier action.
5. Submit orders atomically after the required payment condition, and expose staff acceptance separately from payment. Only accepted orders enter a running table bill.
6. Return live order and refund states through polling or subscriptions, including rejection reasons and provider refund references.
7. Scope all reads and writes to an active table visit. Handle paused ordering, bill-settlement locks, closed visits, table resets and unavailable restaurant payment methods before submission. Do not expose a previous party’s data.

The local model supports payment recovery, saved order snapshots, rejection and refunds. Shared table bills, request-bill settlement and visit lifecycle enforcement require the server integration; they are not implemented as mock customer promises.
