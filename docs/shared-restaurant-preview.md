# Shared restaurant preview

Customer, floor staff, kitchen and cashier share one restaurant preview. In local
development, signed-in tabs use the restaurant saved on disk for that account.
Anonymous guest tabs and the standalone design deployment use browser-local fixtures.
This is a connected design prototype: no command sends an order, service request,
bill request, payment, printer command or visit change to a real restaurant.

## Scope and sources

- Open `/r/spice-garden`, `/floor-staff`, `/kitchen` and `/cashier` on the same origin. They can
  be separate tabs in the same browser. Other normal customer slugs are aliases
  for this single sample restaurant; they are not separate live tenants.
- The direct customer demo represents Table 7. Admin QR previews now open
  `/r/table-preview-N` for their own active table, preserving the table identity
  in all menu, cart, order, service and bill links. Each binding includes the visit
  ID and demo reset epoch. QR carts start empty. Free tables require Floor Staff
  to start a visit; a QR never starts one. Floor staff can operate all sample tables.
- `apps/web/data/static/restaurant-preview.ts` builds the canonical sample snapshot.
  Table 4 has already been handed to cashier: every role uses visit `V-00124` and
  the same Rs 1,480 bill. Table 8 still awaits floor review.
- Legacy cashier bill fixtures remain isolated unit-test/reference inputs. Runtime
  bills derive from the shared floor orders and their actual visit IDs.
- `/design-system/checkout` and the `checkout-preview` namespace remain isolated.
  Their button-driven feedback scenarios cannot change the connected session.

## Transitions

Guest orders enter as New and await Kitchen acceptance or reason-required rejection
when Admin's staff-acceptance rule is enabled; disabling it accepts new guest
orders automatically in this preview.
Floor manual orders and cashier-confirmed counter orders enter as Accepted.
The customer sees acceptance, preparation, ready, pickup and served status for the same order.
Only the explicit Kitchen controls advance acceptance/preparation work;
checking customer order status reads state and never advances it.

All ordering surfaces use the same catalog IDs, prices and availability. Kitchen
sold-out changes reach the guest menu/cart, floor manual orders and unpaid counter
tokens. New submissions revalidate current availability and ordering pause state.
Already-started payments retain their original details and can be resolved while
ordering is paused; existing tickets and service requests remain actionable.
Picked-up/served tickets leave Kitchen's active queue while their detail remains
readable until the visit closes. Unaccepted and rejected orders are excluded from bills.

Saved Admin categories and profile identity now reach the role previews. Customer
ordering, item instructions, staff-assisted ordering, guest service requests and
bill-request switches affect shared commands and controls. Modifier choices use
distinct cart keys, validate required limits and preserve priced choices/notes in
accepted snapshots, Kitchen tickets, Cashier tokens and bills. See the
[Admin gap completion](admin-gaps.md) for these controls and their evidence.

Guest service requests enter the shared floor queue with their original labels,
messages and visit IDs. Floor completion updates the customer's request feedback.
Service work stays separate from kitchen orders.

A guest bill request immediately locks new guest and manual food orders, counter
tokens and payment starts for new food while entering the floor review queue.
Existing preparation, pickup, serving and service requests remain available, and
carts/drafts are preserved. Handoff requires all food orders to be served and all
existing counter tokens and prepaid checkouts to be resolved. Floor can still
complete that handoff, placing the visit in Cashier's bill queue. Customer
bill-status checks read the shared state; they cannot settle a bill.

Floor Staff can explicitly cancel a requested bill before handoff; Cashier can cancel
an unpaid settlement. Both confirmations reopen ordering for the existing visit and
preserve orders and notes. Pending or recorded payments block reopening, and bill
revision checks reject stale confirmations from an earlier request cycle. Repeated
request/cancel cycles create fresh unseen bill activity without changing read status.

Cashier's Unpaid Visits queue includes active visits with no food orders. Cashier can
confirm that guests have left and close an unused visit without recording payment.
Open service requests, unfinished checkouts, counter tokens and payment evidence
block this action. Closure archives the old visit, frees the table, and creates a
visit history entry without manufacturing a payment receipt. Floor Staff link to
this Cashier action; they cannot close or mark a visit paid.

Cashier records only the remaining balance. Uncertain outcomes still block another
payment. A paid visit remains open and ordering stays locked until the separate
closure confirmation. Open service requests block closure and remain visible until Floor Staff
completes them; Cashier shows the outstanding requests and a link to review them.
Closure frees the floor table, shows customer completion and records one visit event in Floor
History. Refreshes and repeated closure commands do not duplicate that event.
Bill commands refresh before acting and compare the recorded settlement snapshot.
A stale tab cannot replace a pending payment's identity, method, reference or amount.

For pay-at-counter, the guest creates a token, not an order. Cashier can revise
quantities and notes before confirming payment. That confirmation creates exactly
one Accepted order with the final amount. The guest automatically follows that
same order ID; submitting or checking again cannot create a second order.

## Pricing and balances

`apps/web/lib/order-pricing.ts` supplies one calculation for guest checkout, cart
review, manual orders and edited catalog counter tokens. Admin's saved billing
settings supply new checkout charges, tax and optional round-off. The default is a
Rs 30 service fee per nonempty order and 5% tax on the item subtotal.
One Rs 320 paneer-tikka order therefore totals Rs 366 in every creation path.
Existing historical seed order totals are retained as supplied.

Saved charge changes do not reprice accepted orders. Each active guest visit keeps
its guest payment-choice snapshot; Cashier follows the currently enabled manual
methods and saved receipt defaults. Online UPI remains unavailable without a
verified provider; isolated payment feedback previews are not payment evidence.

Table bills show total, payments recorded and remaining balance. Online and counter
prepayments reduce the balance and appear once in cashier history. A fully prepaid
visit can proceed to closure without creating a zero-value or duplicate payment.
Customer order payment labels keep unpaid rejections uncharged, preserve completed refunds
and retain each prepayment's original method when the final bill uses a different method.
Manual UPI and Other references are optional; entered references retain length
validation and trimming. Amount and receipt-verification checks remain mandatory,
and counted cash must cover the balance.

Completed prepayments on open visits contribute to collections and payment-method
mix. Admin's paid-visit count and average require explicit settled-visit evidence
on receipts; they cannot infer settlement from any payment alone. See the
[behavior alignment](admin-behavior.md) for these boundaries and current evidence.

## Optional station alerts

`restaurant-alerts.ts` and `RestaurantRoleAlerts` derive optional feedback from
existing preview changes in the Kitchen, Floor and Cashier shells. Six saved event
switches cover accepted Kitchen arrivals, independent Kitchen attention, Floor
ready food and service requests, and Cashier bill handoffs and counter tokens.
The Floor ready reminder uses the saved interval. Sound also respects the master
switch, volume and station preferences; browser sound/notifications require an
explicit enable click on that browser.

Initial hydrated snapshots, remounts and repeated revisions do not replay old
events. Disabled-event snapshots are consumed, and inactive/locked/offline station
views suppress delivery. Optional banners can be dismissed without changing a
queue or acknowledging shared New badges. Permission or audio failure leaves
operational work available. These local alerts do not establish server push,
cross-device delivery or hardware readiness.

## Persistence, recovery and privacy

In local development, `local-demo-store.ts` saves account-scoped restaurant
changes in the ignored `apps/web/.local-demo/data.json` file. Invited staff
share their owner's restaurant. A signed-in guest preview uses that same workspace.
See [local auth and staff access](auth-and-staff-access.md#local-development).

`restaurant-preview-model.ts` owns replayable transitions and visit/settlement
checks. `restaurant-preview.ts` keeps a demo-only action journal under the explicit
`preview:spice-garden:restaurant-session:v1:` browser-storage scope. Each action has
its own key; storage events merge actions between tabs. Refresh replays the session
without duplicating orders or receipts. Blocked/full storage falls back to memory.

Saved cashier preferences and role drafts survive role navigation. Customer carts,
instructions, checkout details and service drafts additionally include the bound
visit and reset epoch in their session-storage keys. A new guest does not inherit
the previous visit's work. The previous guest stays bound to their completed visit
until explicitly finishing it. That action clears the visible guest work and binds
a fresh visit, or the next visit already opened by staff.

Unfinished UPI checkouts additionally retain their lines, notes and payment snapshot
in the shared visit journal. A fresh guest tab can resume the same checkout without
recreating payment. Cashier's Unpaid Visits panel lists unfinished checkouts, including
older entries with no saved body. Clearing an unpaid checkout requires an explicit
no-payment verification and confirmation. Confirmed paid checkouts must be resumed
and sent; they cannot be cleared as unpaid. Canceled IDs cannot be submitted by a stale tab.
Customer service activity carries the floor request's revision, so Complete → Undo →
Complete produces new unseen updates each time.

**Restore shared demo** in Bill Requests or Kitchen resets all four roles. Kitchen
requires confirmation because this restores visits, orders, payments and availability.
**Reset sample menu** only restores shared availability and keeps resource revisions
increasing. Ordinary refresh
does not reset the demo. Activity acknowledgement is separate: shared New badges
keep role/guest audience isolation and never change workflow status or counts.

This journal is not cross-device sync, authenticated storage, payment evidence or
operational truth. Live development must replace it with restaurant/table/visit-
scoped server commands, authorization, authoritative totals, provider/cashier
confirmation, idempotency and live updates before customer ordering is enabled.
Table-specific QR previews use the same browser-local journal; opening a QR on
another device does not connect it to staff. Table-preview URL namespaces are
disabled when `customerDesignPreview` is disabled and must never authorize a live
visit. After closure, the previous guest remains bound to the completed visit
until explicitly finishing it. Finishing a QR visit leaves the table free unless
staff have opened its next visit; the next guest cannot see prior orders or notes.

## Verification

Run `pnpm test:restaurant-preview` for the cross-role transitions, actual guest
adapters, pricing, prepayments, duplicate protection, visit isolation, gallery
isolation, refresh, multi-tab replay, stale cashier protection, checkout recovery,
service badges, Kitchen lifecycle, availability and ordering pause. Also run
`pnpm test:cashier`, `pnpm test:floor-orders`, `pnpm test:activity` and
`pnpm --filter web typecheck`. Browser testing still needs the customer viewport
matrix in `CUSTOMER_ORDERING_UI.md`, plus desktop/mobile staff layouts and keyboard
navigation.
