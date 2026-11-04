# Cashier & Payments design reference

Reviewed against all six boards in Penpot's `03 · Cashier & Payments` on
2026-10-18. These boards supply the intended content and workflow. Use
`PRODUCT.md`, `DESIGN.md`, and `@workspace/ui` for implementation quality,
accessibility, and consistency with the existing staff modules.

The shared workspace shell is implemented at `/cashier`: sidebar, page-aware
header, footer, desktop collapse, and mobile navigation drawer. Navigation links
open scaffold pages for the other sections. The dashboard includes bill review,
counter-token and unpaid-visit details, and a payment-method chart. Header and
sidebar workload counts derive from the same dashboard fixtures. Unseen markers
use the shared activity store with an isolated cashier preview audience; reviewing
a record or explicitly dismissing a group's New badge acknowledges its current
revision without changing workload or payment status. Bill Requests now provides
a dedicated queue and clickable settlement preview at `/cashier/bill-requests`.
Counter Tokens now has a dedicated queue and review/payment preview. Unpaid Visits, Payment History, and Settings still have scaffold pages.

The dashboard uses a fixed 12:24 PM sample snapshot. Wait times do not imply live
tracking. Its read-only detail dialogs do not record payments, send kitchen orders,
or close visits. Collections derive from ten completed sample receipts totaling
Rs 16,970; preview payments recorded through Bill Requests are added to both the
collection total and chart. Check fixtures and protected payment transitions with
`pnpm test:cashier`.

## Bill Requests implementation

The queue supports table/visit/requester search, source filtering, oldest/newest
and balance sorting, and To settle / Paid / Completed views. Reviewing a row opens
its accepted-order bill, charges, recorded payments, and remaining balance.
The queue follows the Ready to Serve layout with tonal status tabs, a compact
search/filter toolbar, and a column-aligned request list that stacks on mobile.
Opening a request navigates to its `?bill=` URL and replaces the queue with a
full-width settlement view on every screen size, with an explicit back link.
The request queue is never shown beside the settlement panels. Preview controls
remain available below the active view.

Settlement details include local food thumbnails, quantities and unit prices,
with a separate emphasized balance. Illustrated Cash, UPI and Other selection
tiles reuse the payment icons from the dashboard. The progress strip follows
review, payment recording and visit closure; it does not bypass verification.

Cash, UPI and Other use the shared form controls. Cash requires counted cash in
whole rupees and shows change; UPI requires a reference. Amount and receipt checks
are mandatory. Recording payment uses a confirmation, and visit closure/reset has
its own confirmation after Paid. Receipts can be viewed and downloaded as clearly
labeled preview text, without invoking a printer or device command.

Preview controls expose failed and uncertain outcomes and connection loss. An
uncertain outcome blocks another payment and visit closure until the existing
receipt is checked. Recoverable errors preserve entered details. The provider is
mounted in the cashier layout, so work and results survive navigation within the
workspace and reset on refresh. Restore sample bills restarts the prototype.

Dashboard, header and sidebar derive open bill workload from that provider; paid
visits remain work until closed. New markers use distinct revisions for each
preview outcome. Queue openings acknowledge only the current visible batch;
later results and hidden tabs remain unseen until explicitly opened.

Cashier inherits the current Floor Staff implementation's theme-aware desktop
sidebar, shared vertical Tabs navigation pills, 44px header badges, tinted summary
buttons, shadcn Card surfaces, and shared spacing tokens. Bill activity uses info
styling, counter tokens use warning, and completed collections use success.
The mobile drawer retains the same sidebar theme as Floor Staff. Older screenshots
show a dark desktop sidebar; current source styling is the reference for alignment.

The dashboard uses one Tables & bills section with All tables, Bill requests (the default),
and Open visits tabs, each with workload counts and unseen activity markers.
All tabs share table/visit search and show all matching records without load-more
controls. Summary links select the corresponding tab. Cards use a two-column grid
on desktop and stack on mobile; bill cards link to settlement while open visit
cards open read-only details. Hidden tabs retain unseen activity until opened.
The shorter column stays sticky below the desktop header, matching Floor Service.
Both columns retain natural content height and use the page scroll; loading more
records recalculates which column sticks. Mobile columns remain in normal flow. Its token preview starts with the oldest token's items,
wait, total, and review action, then toggles between Show all tokens and Hide in a full-width footer. Food rows
use local cutout thumbnails, including the cashier sprite documented below. Hidden records
retain their unseen markers until explicitly opened or acknowledged.
The payment breakdown uses the shared stacked semicircular radial chart variant, with the collected
total in its center and a compact legend pairing each method icon, amount, and
percentage. UPI uses a phone, Cash a banknote, and Other a wallet-card icon.
Amounts and percentages remain readable without relying on chart colors. Hovering
the radial chart opens the shared tooltip with all method labels, colored markers,
and formatted receipt amounts; the tooltip is not clipped by the chart container.

## Screen coverage

- **C1 · Cashier Dashboard:** prioritize bill requests, then waiting counter
  tokens and unpaid visits. Show collected payments and a compact payment-method
  breakdown without displacing settlement work.
- **C2 · Bill Settlement:** show the table and visit, accepted billable orders,
  subtotal, charges, previous payments, and balance due. Verify receipt, record
  payment with its method and reference, then offer a separate visit closure and
  table reset confirmation. Keep food ordering locked during settlement.
- **C3 · Counter Tokens:** searchable waiting, paid/sent, and review queues with
  token details, editable items, quantities, availability checks, and final total.
  A token is not a kitchen order. Confirming payment and creating the final order
  must have clear feedback and duplicate-action protection.
- **C4 · Unpaid Visits:** search by table or visit, filter unpaid and bill-requested
  visits, and prioritize the oldest. Offer review and settlement entry points.
  Elapsed time alone must never mark a visit paid or close it.
- **C5 · Payment History:** read-only receipts with table, visit, time, method,
  amount, status, and cashier. Include date/method/cashier filters, receipt details,
  pagination, CSV export, and a clearly defined collections breakdown. Corrections
  and refunds require the authorized supervisor/admin workflow and an audit reason.
- **C6 · Cashier Settings:** station preferences, device health, receipts, alerts,
  and security/shift actions. Preferences apply to the station. Payment safeguards
  remain mandatory regardless of optional confirmation preferences.

The navigation also includes **Bill Requests**. Provide a dedicated queue and
settlement entry point even though Penpot has no separate board for that list.

## Shared component preparation

Already present: Chart with Recharts, Table, Tabs, Select, Dialog, Radio Group,
Input, Field, Textarea Field, Skeleton, Notice, Status Badge, staff header,
navigation drawer, activity primitives, and SlidingNumber.

Added from the official shadcn `base-maia` registry:

- `calendar` and `popover` for payment-history date/range selection.
- `checkbox` for explicit payment/item verification.
- `alert-dialog` for recording payment and closing/resetting a visit.
- `dropdown-menu` for receipt and record actions.
- `pagination` for payment history.
- `switch` for station preferences.
- `progress` for a labeled payment-method breakdown.

Keep the existing customized Button component. Calendar uses the shared 44px
minimum cell size and forwards its focus ref for keyboard day navigation.
Compose a date picker from Calendar and Popover; shadcn does not provide a
separate DatePicker root. Prefer the existing Table until real sorting,
selection, and pagination requirements justify a table engine.

## Charts and payment totals

Use charts for payment-method comparison and, when supported by actual data,
collections over a selected period. Show readable amounts and labels alongside
every chart; provide accessible descriptions and reduced-motion behavior.
Keep transaction lists available for inspecting the underlying records.

Define whether each total is gross receipts, refunds, or net collections. Derive
summary amounts, method shares, charts, and exports from the same fixture/data
set and filter scope. Do not treat failed, pending, canceled, or refunded payments
as successful collections. Never show a reconciliation-success notice unless
the underlying records support it.

## Reference issues to resolve in implementation

- The token queue says oldest first but lists 2, 4, then 7 minute waits. Sort by
  creation time consistently; the A104 item count is also 2 on the dashboard
  versus 3 in token detail, and its displayed age conflicts with the header time.
- Table 10 is V-2026-00127 on the dashboard but V-00124 in Unpaid Visits. Use
  stable visit IDs across screens and distinguish historical visits explicitly.
- C5's headline says 28 transactions and collected total is Rs 12,840, but only
  six records are shown and one is refunded. Clarify pagination and collection
  semantics rather than implying those visible records reconcile the total.
- Several wireframe labels and controls are too small, and settings content
  overlaps the device-test button. Preserve the workflow while fixing layout.
- A fully settled counter order must not be charged again when settling the
  table visit. Distinguish order totals, paid amounts, and outstanding balances.

## Interaction and responsive requirements

Use the established dark staff sidebar and warm sage interface. Collapse staff
navigation below 1024px; stack list/detail views on mobile and open the selected
record deliberately. Use readable text, visible focus, labeled fields, and 44px
minimum action targets. Checkbox and switch rows need associated clickable
labels with sufficient spacing and touch area. Verify desktop and mobile.

Design loading, empty, no-search-results, validation, submission, payment pending,
payment failure/uncertainty, already-settled, changed-total, unavailable-item,
connection recovery, receipt-print failure, payment-recorded, and visit-reset
states. Preserve selection and entered work on recoverable failures. Do not retry
an uncertain payment by creating a new payment blindly.

Use shared ActivityProvider/ActivityBadge and stable event revisions for unseen
bill requests, tokens, and changed payment outcomes. Workload counts remain
separate from unseen badges. Acknowledgement does not record a payment or change
workflow status. Scope preview activity separately from real users and roles.

## Design preview and live integration boundary

Build a static clickable prototype first, with reusable fixtures under
`apps/web/data/static/`. Label simulated payment, printer, connection, security,
and reset results. Preview actions must not send real payments, kitchen orders,
device commands, or visit closures.

For live operations, require restaurant/visit-scoped server authorization,
authoritative prices, availability, enabled methods, settlement locks, payment
confirmation, audit metadata, idempotency, and recovery after uncertain outcomes.
Counter payment/order creation must avoid a paid token without its order or a
duplicate order. Close/reset only after authoritative settlement, preserving
visit privacy and preventing stale clients from altering the next visit.

Cashier owns payment recording and settlement/closure. Kitchen owns preparation;
floor staff own service and bill handoff. Cashier must not change kitchen status.

Official component reference: https://ui.shadcn.com/docs/components/base/date-picker

## Cashier token food imagery

Existing floor-delivery and menu cutouts are reused where the food matches.
`apps/web/public/images/cashier-token-foods.png` is a transparent 2 × 2 sprite,
generated with the built-in image generation tool for the missing food thumbnails.
The image mapping and quadrant positions live in `cashierTokenFoodImages`.

Generation prompt: Create a single square transparent PNG sprite sheet for a
restaurant staff dashboard, exactly 2 columns by 2 rows of equally sized square
cells. Four separate appetizing realistic food cutouts, no text, no grid lines,
no props beyond each food's simple container, all isolated with transparent
background and generous margin within its own cell. TOP LEFT cell: golden French
fries in a small red paper carton. TOP RIGHT cell: a vegetable burger with sesame
bun lettuce tomato and veggie patty. BOTTOM LEFT cell: a paneer wrap cut diagonally
showing paneer and vegetables, white paper around lower half. BOTTOM RIGHT cell:
a clear glass of dark cola with ice and a straw. All items centered exactly in
their own quadrant, no overlap, equal visual scale, overhead three-quarter food
photography with soft natural light, crisp silhouettes that stay clear at 36px,
matching small restaurant menu cutouts. Save PNG with actual transparency.

### Standalone drink and fries correction

Cold drink and French fries now use standalone transparent PNGs through Next Image
with object-contain, replacing cropped CSS sprite tiles. Both cashier and floor
food mappings use `/images/floor-delivery/cold-drink.png` and
`/images/floor-delivery/french-fries.png`. Other drink types retain their own images.
Both assets were generated using the built-in image-generation tool.

Cold-drink prompt: Create one standalone transparent PNG cutout thumbnail for a
restaurant dashboard: a clear glass of dark cola, ice cubes, short red-and-white
striped straw. Entire glass and entire straw fully visible, centered with at least
18 percent transparent padding on ALL four sides. Crisp appetizing food photography
in three-quarter view, no text, no border, no backdrop, no checkerboard painted
into image, no detached decorative objects. Output one image containing only this
single drink. Real alpha transparency, especially outside the glass. Match realistic
small restaurant food cutouts. The icon must read clearly at 36 pixels.

Fries prompt: Extract only the French fries from the TOP LEFT quadrant of the
reference sheet into a new standalone square transparent PNG image. Preserve the
realistic golden fries in red paper carton, exclude the burger, wrap and cola
completely. Center the entire fries carton and all fries with 18 percent transparent
margin on all four sides. All food must be fully visible with no clipping. No text,
no background, no checkerboard painted in image. Real alpha transparency. One single
fries portion only. This will be used as a 36 pixel restaurant dashboard thumbnail.

## Counter Tokens implementation

`/cashier/counter-tokens` provides searchable oldest-first Waiting, Paid / sent and
Needs review queues. `?token=A106` opens a full-width review with local thumbnails,
quantity edits/removal, unavailable-item blocking (A105), kitchen notes, revised totals,
Cash/UPI/Other verification and protected payment/order confirmation. Only preview
state changes; no payment or kitchen operation is sent. A completed token is paid once
and leaves waiting workloads across dashboard/navigation. Its payment joins preview
collections. The table visit remains open. Uncertain outcomes lock editing and retry
until explicitly resolved; failures preserve work. Preview controls expose both and
connection loss. Drafts/results survive cashier navigation and reset on refresh.
