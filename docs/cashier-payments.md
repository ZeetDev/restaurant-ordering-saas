# Cashier & Payments design reference

Reviewed against all six live boards in Penpot's `03 · Cashier & Payments` on
2026-11-09. These boards supply the intended content
and workflow, rather than a pixel-copy contract. Use
`PRODUCT.md`, `DESIGN.md`, and `@workspace/ui` for implementation quality,
accessibility, and consistency with the existing staff modules.

Runtime visits, orders, requests and balances now come from the connected
[shared restaurant preview](shared-restaurant-preview.md). Customer, floor staff,
kitchen and cashier share one browser-local demo; the standalone design gallery stays
isolated. The original independent bill fixtures below remain reference/test data.

Bill actions refresh and compare their expected settlement before committing.
Pending payment details cannot be replaced by a stale tab. Unpaid Visits includes
unfinished guest checkouts: recover the saved payment/order, or explicitly verify
no payment was received before clearing an abandoned unpaid checkout. Confirmed
paid checkouts cannot be cleared. Waiting counter tokens revalidate shared Kitchen
availability before their first payment; already-pending outcomes remain locked.

The shared workspace shell is implemented at `/cashier`: sidebar, page-aware
header, footer, desktop collapse, and mobile navigation drawer. Navigation links
open dedicated Bill Requests, Counter Tokens, Unpaid Visits, Payment History,
and Settings previews. The dashboard includes bill review, counter-token and
unpaid-visit details, and a payment-method chart. Dashboard, header, and sidebar
workload counts derive from shared fixtures and the cashier preview provider.
Unseen markers use the shared activity store with an isolated cashier preview audience; reviewing
a record or explicitly dismissing a group's New badge acknowledges its current
revision without changing workload or payment status.

The workspace uses a fixed 18 October 2026, 12:24 PM sample snapshot. Wait times
do not imply live tracking. Its read-only detail dialogs do not record payments, send kitchen orders,
or close visits. Collections derive from ten completed sample receipts totaling
Rs 16,970; completed preview payments from Bill Requests and Counter Tokens join
the same history dataset and update the dashboard total and chart. Pending and
failed attempts do not count as collections. The `pnpm test:cashier` suite now
includes coverage for dashboard fixtures, protected bill/token transitions,
optional manual references with mandatory amount/receipt checks, history totals,
receipt deduplication, CSV escaping,
and idle timeout renewal, suspended tabs, and cleanup.

## Shared cashier preview state

`CashierPreviewProvider` is mounted in the cashier shell. Started settlements,
payment drafts and results, counter-token edits and results, saved station
preferences, and preview station/shift state survive navigation within the
workspace and browser refresh. Restore shared demo resets all three roles. Page-local filters and
unsaved settings drafts are not saved station preferences. Reusable sample data
lives under `apps/web/data/static/`; `apps/web/lib/cashier-history.ts` derives
history records and collection totals from those fixtures and preview outcomes.

Unpaid Visits and Bill Requests share visit IDs. Starting settlement moves an open
visit into the bill queue once; it does not create a payment or close the visit.
Paid visits leave the unpaid queue but remain bill workload until separately
closed. Payment history keeps one receipt when a pending payment is confirmed or
a paid visit is closed. Counter payment covers its final edited order only and
does not settle the whole table visit. Completed open-visit prepayments remain
collections and payment-method mix, while Admin's paid-visit count and average
require explicit `CashierReceipt.visitSettled` evidence. Multiple receipts for a
settled visit count once in that average's denominator; payment does not imply
that the separate visit-closure action occurred.

Unseen activity uses the shared provider with the separate
`preview:spice-garden:demo-amit:cashier:main-outlet:counter-1` audience. Open visits
and unpaid bill requests aggregate into Unpaid Visits navigation until paid or
closed; started settlements also appear in Bill Requests activity. History has
receipt events whose status changes create new revisions. Explicit list, tab,
page, or detail openings acknowledge the current visible batch; filtered records,
other pages, and later arrivals remain unseen. Activity acknowledgements retain
the activity store's browser persistence independently of workflow state.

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

Cash, UPI and Other use the shared form controls. Cash requires sufficient counted
cash in whole rupees and shows change. UPI and Other references are optional for
both bills and counter tokens; supplied references retain trimming and length
validation. Amount and receipt checks are mandatory. Recording payment uses a
confirmation, and visit closure/reset has
its own confirmation after Paid. Receipts can be viewed and downloaded as clearly
labeled preview text, without invoking a printer or device command.

Preview controls expose failed and uncertain outcomes and connection loss. An
uncertain outcome blocks another payment and visit closure until the existing
receipt is checked. Recoverable errors preserve entered details. The provider is
mounted in the cashier layout, so work and results survive navigation within the
workspace and browser refresh. Restore shared demo restarts the connected prototype.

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

Counter-token quantity edits now use the recalculated taxes and charges in both
the queue and detail totals. Guest preparation instructions seed the editable
kitchen note, and per-item notes survive payment/order creation and refresh.
Bill Requests status tabs include their own unseen activity markers, separate
from workload counts.

Unpaid tokens can be canceled after confirming a reason with the guest. The
Canceled tab retains the request and reason; cancellation creates no receipt or
kitchen order and removes the token from waiting workload and final-bill locks.
Paid or uncertain tokens cannot be canceled: first resolve an uncertain payment
as not received. Cancellations persist in the shared demo journal, update the
guest's saved checkout, and cannot be reused for payment. The guest keeps their
cart and can explicitly start a new request with a new identity.

Token edits, submission, and pending resolution refresh the shared browser state
first. Paid/canceled tokens reject draft changes, and an uncertain payment freezes
its quantities, notes, method, reference and amount. A stale tab cannot replace
these details through a second submission or a draft-only update. Checks run
before any part of the action is merged; rejected actions are not journaled.
Pending receipt confirmation retains the original details. A no-payment result
clears verification checks before editing/retry is allowed again. Exact repeated
completed commands remain idempotent. These are demo safeguards, not live payment
authority.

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

- `calendar` and `popover`, available for richer date/range selection.
- `checkbox` for explicit payment/item verification.
- `alert-dialog` for recording payment and closing/resetting a visit.
- `dropdown-menu` for receipt and record actions.
- `pagination` for payment history.
- `switch` for station preferences.
- `progress` for a labeled payment-method breakdown.

Keep the existing customized Button component. Calendar uses the shared 44px
minimum cell size and forwards its focus ref for keyboard day navigation.
Payment History currently uses labeled native date inputs. If a calendar picker
is needed, compose it from Calendar and Popover; shadcn does not provide a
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

## Reference pitfalls

These inconsistencies belong to the saved Penpot wireframes. Keep the shared
fixture IDs, actual visible/page counts, and collection rules authoritative when
extending the prototype.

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

Use the current Floor Staff theme-aware sidebar and warm sage interface. Collapse
staff navigation below 1024px; stack list/detail views on mobile and open the selected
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

The workspace is a static clickable prototype with reusable fixtures under
`apps/web/data/static/`. Label simulated payment, printer, connection, security,
and reset results. Preview actions must not send real payments, kitchen orders,
device commands, or visit closures.

For live operations, require restaurant/visit-scoped server authorization,
authoritative prices, availability, enabled methods, settlement locks, payment
confirmation, audit metadata, idempotency, and recovery after uncertain outcomes.
Replace preview state, seeded receipts, button-selected outcomes, and visual
session controls with authorized server state and commands. Persist station
preferences and cross-device activity acknowledgements in their proper live scope;
browser session state is not operational truth.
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
connection loss. Drafts/results survive cashier navigation and browser refresh.

## Unpaid Visits implementation

`/cashier/unpaid-visits` combines open visits with bill requests that are still
unpaid or have an uncertain payment. All unpaid, No bill requested, and Bill
requested tabs share table/visit search and Oldest first or Highest balance
sorting. The count and outstanding amount cover the current filtered view.
Sample wait times stay fixed. Records become stacked rows on narrow screens.

The overview shows no-bill-request, bill-requested, and all-unpaid counts and
balances across the full unpaid dataset. Selecting a summary opens that queue and
clears search. An oldest-visit notice links to its review independently of list
filters. Paid/closed visits leave both the overview and priority review; unseen
badges stay separate from workload and acknowledge only explicit openings.

`?visit=` opens the visit review, with accepted items, quantities, charges,
balance, and the next action. Existing bill requests link to their settlement.
For an open visit, Start bill settlement requires confirmation that all orders
are included; it then locks food ordering in the preview and opens the shared
Bill Requests settlement view. Payment and visit closure retain their own checks
and confirmations. Elapsed time never marks a visit paid or closes it.

Preview connection-loss controls block starting settlement until restored.
Missing, paid, or closed visits show a recovery notice with links back to the
queue or history. Empty and no-match views have explicit feedback and a filter
reset where applicable.

## Payment History implementation

`/cashier/payment-history` is a read-only receipt list with six records per page.
It defaults to the sample day, 18 October 2026. Search covers receipt ID, table,
visit, and reference; filters cover inclusive from/to dates, method, cashier,
and Completed, Pending, Failed, or Refunded status. Clear filters includes all
dates. An invalid date range shows an inline error and disables CSV export.
Summary totals, method amounts, and CSV export cover every filtered record,
including records beyond the visible page.

Gross receipts sum Completed rows. Refunds sum separate Refunded rows on their
refund dates, and net collections equal gross receipts minus refunds. Pending
and Failed rows contribute to neither. Gross receipts by method includes only
Completed rows; refunds remain a separate summary. The sample day reconciles
with the dashboard at Rs 16,970 gross and net. Across all sample dates, the
separate Rs 300 refund produces Rs 16,670 net; its original payment occurred
outside the supplied historical fixtures.

`?receipt=` opens details with status, amount, date/time, method, cashier,
reference, and visit context. Preview-generated receipts link to their source
bill or token. Pending details warn against collecting again until the existing
outcome is checked. Completed and Refunded details offer a preview text download
explicitly labeled as neither a payment nor tax receipt. Saved receipt footer
and note preferences apply to downloads. Preparation notes retain their order and
item context, including edited counter orders and online payments, across refresh.
The same note formatting is used by settlement and history downloads. Table/visit
notes are separate and are not substituted for preparation instructions. Disabling
item notes omits those instructions; payment context and refund audit reasons
remain included.
CSV exports quote cells and neutralize spreadsheet formula prefixes. Download
errors preserve the filters and records. Missing records and no-match searches
have recovery states. Corrections and refunds remain an authorized manager
workflow with an audit reason; this screen cannot issue either.

## Settings implementation

`/cashier/settings` provides editable station preferences for 58/80 mm receipt
paper, one/two copies, a footer of up to 120 characters, item notes, sound alerts,
and optional station alert banners. Save commits the draft to the shared preview
session; Discard restores the last saved values. Saved preferences survive
cashier navigation and browser refresh. Footer and note choices affect preview
receipt downloads; paper width and copy count appear in the simulated printer
test. The saved alert controls now govern optional banners and explicitly enabled
browser sound/notifications for later bill handoffs and counter-token changes.
They do not generate arrivals, acknowledge New markers or alter queues. Payment
verification and separate visit-closure confirmation always remain mandatory.

The form stores only explicit unsaved edits. Restored preferences and updates from
other tabs supply all untouched fields, so refresh does not stage default values
as unsaved changes. Save clears the edits after committing; Discard returns to the
latest saved values.

Station preferences also cover the last received payment method, five-minute
idle auto-lock, automatic receipt-print previews, duplicate-print visibility,
and separate bill-request, unpaid-visit, token, and correction alert categories.
New payment forms can remember the last confirmed method without carrying its
reference or verification checks; existing drafts retain their choices. Automatic
print feedback captures the saved paper/copy settings only when a payment is
confirmed, including resolution of an uncertain payment. It never prints a physical
receipt. Completed bill, token, and history records share duplicate-print previews.
The saved-alert sample describes enabled categories without creating arrivals,
New markers, notifications, or sounds.

`RestaurantRoleAlerts` consumes the saved Admin event flags, master sound/volume
and Cashier station sound/banner preferences. Enable browser alerts explicitly
requests browser notification permission and enables audio for future preview
changes. Hydration, remounts and repeated snapshots do not replay seeded work;
locked/offline stations suppress delivery. Dismissing a banner does not
acknowledge shared activity or record a payment. Physical sound and browser
delivery remain unverified; see the [behavior evidence](admin-behavior.md#verification-boundary).

Idle timeout tracks user activity across cashier routes and checks elapsed time
when a suspended tab resumes. Locking preserves mounted forms and provider state,
closes payment overlays, and blocks preview commands until unlocked. Disabling
idle auto-lock does not disable manual locking or mandatory payment checks. A
design control previews the five-minute lock without waiting.

Receipt-printer and cash-drawer tests show clearly labeled simulated success or
failure, with a preview failure control and retry. They send no device commands;
failed checks preserve payment and receipt records. The shift panel derives the
cashier's gross receipts for the sample day and outstanding bill/token counts
from shared state.

Lock preview station and End preview shift show dedicated workspace-level
screens. They preserve payments, outstanding work, and mounted page state; unlock
or resume returns to the workspace. Ending the shift requires explicit handover
confirmation and is blocked by uncertain payments. It never settles bills or
closes visits. These are visual session previews: no staff authentication,
logout, or real shift change occurs, and live unlock must require authentication.

The three routes have content-shaped loading skeletons and retain the cashier
route error boundary for unexpected failures. Their source implements responsive
lists, stacked detail/settings panels, labeled controls, and shared status and
activity primitives. Browser visual QA was unavailable for this update; desktop,
mobile, keyboard, and device-download behavior still need browser verification.
