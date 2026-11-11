# Admin records and billing setup

Admin screens 10–12 extend the existing shell and shared controls under
[PRODUCT.md](../PRODUCT.md) and [DESIGN.md](../DESIGN.md):

- `/admin/orders`: Orders & History; `?order=<key>` opens an order record.
- `/admin/payments`: Payments; `?receipt=<id>` opens a payment record.
- `/admin/settings/payments`: Payment & Bill Settings, also linked from Settings.

These are connected design previews for Spice Garden, Main Outlet. They use the
[shared restaurant preview](shared-restaurant-preview.md), with no backend,
authentication or payment-provider configuration. Admin inspects records and
saves shared preview billing settings; operational preparation, service, payment
and refund actions remain with their existing roles. The earlier review covered
all 18 Penpot Admin boards; the current tab is suspended. The later
[gap completion](admin-gaps.md) records integration changes and current limits.

## Orders and history

Orders combine shared service orders with saved Floor order history, deduplicated
by visit and order reference. Reused order references in different visits remain
separate. Details preserve saved checkout quantities, line prices, preparation
notes, subtotal, fee, taxes and rejection context. Bundled fixtures without unit
prices say so; Floor history does not invent line prices or payment evidence.

Preparation status and payment context remain separate. Accepted orders can be
due at settlement even after service. Historical records without payment evidence
show Not recorded. A rejected order needs Refund review only when that specific
order was prepaid; settling other orders on the table does not create a refund
obligation for an unpaid rejected order.

Date range, search, order status, source and payment-context filters compose.
Payments instead offer date, search, method, outcome and recorded-by filters.
Both lists use eight-record pages, preserve their filters during Admin
navigation, flag reversed date ranges and offer an all-dates reset for empty
results. Loading waits for shared journal replay; missing detail IDs provide a
return path. CSV exports include every filtered row across pages, quote cells and
neutralize spreadsheet formula prefixes. A failed download preserves the records
and filters.

## Payments

Payments uses the same `buildCashierHistory` source and `cashierCollectionTotals`
as Cashier. Completed amounts form gross collections, recorded refunds are
subtracted for net collections, and Pending/Failed attempts contribute nothing.
Summary totals and exports cover the complete filtered dataset. The separate
current-service handoff shows unpaid visits and bill requests independently of
historical filters.

The method mix uses all completed collections in the current filter, including
prepayments on open visits. The average uses only completed receipts whose
`visitSettled` evidence is true, divided by distinct settled visits in that filter.
Repeated receipts for one settled visit count once in the denominator. Open
prepayments do not increase that average or the Dashboard paid-visit count.
Pending/failed attempts and refunds do not enter the method mix or settled-visit
average; refunds remain in the separate collections summary. Settlement evidence
does not itself imply that the separate visit-closure action occurred.

Details retain outcome, method, amount, table, visit, reference, recorded-by
context, notes and saved preparation notes. Links open the Cashier receipt and,
when available, its bill or counter-token source. Pending outcomes direct Cashier
to resolve the existing attempt before collecting again. Admin has no record
payment, refund, serve or visit-closure action.

## Shared preview billing settings

The form saves guest checkout choices, manual payment methods, UPI/charge labels,
a flat or percentage charge, sample tax, round-off and receipt footer/note layout.
At least one supported guest choice and manual method must remain enabled. Online
UPI is unavailable without a verified provider. Flat charges accept 0–1,000 whole
rupees, percentage charges 0–100, labels 1–60 characters and sample tax 0–30 with
up to two decimal places. The footer is limited to 120 characters. Invalid fields
retain their values and focus the first error.

The calculator accepts a whole-rupee sample subtotal from 0–10,00,000, calculates
charges/tax to two decimal places and optionally rounds the total to a whole
rupee. Charges apply only to a nonzero subtotal. It is a preview, not a payment or
tax receipt. The revision-checked `adminBillingDraft` command now updates new
checkout pricing, enabled Cashier methods and receipt defaults. Active guest visits
retain their payment-choice snapshot; existing orders, payments and historical
totals remain unchanged.

Unfinished settings remain in the Admin provider across Admin navigation and
install a browser unload warning. They are memory-only until saved to the shared
browser journal. Save, discard and load-latest actions require confirmation. A
newer saved revision disables stale saving and preserves edits until the user
confirms loading the latest draft. Failed saves retain the form. Journal replay
and blocked-storage fallback follow the shared preview contract; production needs
authorized server commands, authoritative revisions and live updates.

## Shared implementation and unseen activity

`data/static/admin-records.ts` owns filter defaults, supported choices and the
billing seed. `lib/admin-records.ts` owns record derivation, filters, export,
validation and sample calculation. The three screen components reuse
`admin-record-controls.tsx`, shared surfaces, notices, skeletons, controls and
animated numbers with static screen-reader values. Filters and records stack;
the billing form and sample panel share a two-column layout at wide widths.
Global design files are preserved and no new raster assets were added.

The existing Admin activity audience uses stable order, receipt and billing IDs
with content or saved revisions. Explicit list/filter/page openings acknowledge
only the loaded page snapshot; detail openings acknowledge their record. Hidden
pages, filtered-out records and later arrivals remain unseen. Filtering, elapsed
time and rerenders do not create revisions. Saving acknowledges the previous
settings snapshot only after dispatch succeeds; the resulting revision remains
unseen until another explicit opening or click.

## Validation evidence and limits

The original records increment passed 147 tests: Admin (56, including 13 new
records checks), shared restaurant preview (31), activity (14), Floor orders (5),
Cashier (25) and Kitchen (16). Final web typecheck, scoped ESLint, Prettier and
`git diff --check` passed. Five route checks returned HTTP 200 with one `h1` and
no 500 payload. The detector ran once and returned `[]`; documentation did not
rerun it. Bounded source review marked both findings resolved: unpaid rejected
orders after table settlement and unsupported method keys satisfying the
enabled-choice requirement. No other findings remained in that bounded review.

Relevant gates include `pnpm test:admin`, `pnpm test:restaurant-preview`,
`pnpm test:activity`, `pnpm test:floor-orders`, `pnpm test:cashier` and
`pnpm --filter web typecheck`. Native TypeScript tests require Node 22.18 or newer.

See the [gap completion evidence](admin-gaps.md#evidence-and-remaining-limits) for
the later integration gates, and the [behavior alignment](admin-behavior.md#verification-boundary)
for the current 191 passing tests and the bounded review of three scored fixes.
The formal rendered disposition remains **recapture**. No current 1440px/390px or
other actual-viewport captures establish these screens; the browser host and
native pipe were unavailable. Full desktop/mobile visual and keyboard approval
remain outstanding. Source checks and successful routes do not establish
visual approval. The
[surface brief](../apps/web/.impeccable/surfaces/apps-web-components-admin-admin-orders-tsx.md)
records the completion evidence and this limit. This documentation pass changes
no application code and checks only its own formatting and whitespace.
