# Customer checkout

The cart’s **Place order** button opens `/r/[restaurantSlug]/checkout`.
It does not submit an order or clear the cart.

## Paths

- **Pay after your meal:** send one New preview order to the shared visit, wait for Kitchen acceptance, then track that same order.
- **UPI / online:** review the itemised total, select an app or UPI ID, wait for payment confirmation, then send the paid order. Pending payments cannot start another payment. Returning from an app alone must never establish success.
- **Pay at counter:** review the total, create a token, and wait for cashier. “I’m at the counter” changes the screen, not the payment state. Cashier confirms payment and creates the final Accepted order once; the customer follows that same order rather than sending another.

Orders are listed at `/r/[restaurantSlug]/orders`; each receipt and tracking screen has its own `/orders/[orderId]` URL. Item notes, table instructions, cutlery, payment snapshots and order receipts survive refresh in the same tab. Browser storage is a preview convenience, not a source of authoritative payment or table-visit data.
Unfinished UPI checkouts also survive loss of the guest tab through the shared,
visit-scoped preview journal. Cashier can clear an abandoned unpaid checkout only
after explicit verification; confirmed paid checkouts must be resumed and sent.
Kitchen availability and pause state apply to guest and staff submissions alike.

## Design preview

In development, `/design-system/checkout` opens isolated sample scenarios for payment choices, UPI methods, pending/success/failure/cancellation, counter tokens, order acceptance/preparation/serving/rejection and refunds. Sample scenarios use the `checkout-preview` restaurant namespace. The gallery returns 404 in production.

Order and UPI results are simulated and clearly labelled. On normal preview routes,
counter payment remains pending until cashier confirms it in the shared session.
Customer order/bill status checks only read that session. The isolated gallery
retains button-driven feedback fixtures. See [Shared restaurant preview](shared-restaurant-preview.md)
for scope, lifecycle, persistence and verification.

## Live integration required

`apps/web/lib/customer-checkout-adapter.ts` is the integration boundary. The temporary
`customerDesignPreview` flag currently enables the static prototype, including in
production builds. Disabling it restores the production rejection guard; that alone
does not implement live checkout. Never use the browser preview journal as payment
or restaurant authority.

Before enabling live checkout, replace it with authenticated, visit-scoped server endpoints that:

1. Recheck availability and calculate all prices, fees, taxes and discounts on the server. Return changes for review before charging or submitting.
2. Use the checkout ID as a server-enforced order idempotency key. Persist payment attempts separately with provider idempotency and recovery identifiers.
3. Start supported provider checkout methods, then establish payment status from signed webhooks or authenticated server queries. Neither a URL parameter nor browser storage proves payment. Keep UPI IDs transient and never collect a UPI PIN.
4. Create counter tokens on the server and return payment confirmation only after an authorised cashier action.
5. Submit orders atomically after the required payment condition, and expose staff acceptance separately from payment. Only accepted orders enter a running table bill.
6. Return live order and refund states through polling or subscriptions, including rejection reasons and provider refund references.
7. Scope all reads and writes to an active table visit. Handle paused ordering, bill-settlement locks, closed visits, table resets and unavailable restaurant payment methods before submission. Do not expose a previous party’s data.

The local prototype now shares table bills, paid balances, service requests and visit
closure with floor staff and cashier. Rejection/refund feedback remains available
through isolated gallery fixtures. Real operations still require the server work above.
