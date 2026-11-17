# Kitchen Orders preview

The Kitchen workspace implements all six screens from Penpot's
`01 · Kitchen Orders` as clickable design previews: K1 queue (`/kitchen`),
K2 order detail (`/kitchen/orders/[orderId]`), K3 menu availability
(`/kitchen/availability`), K4 settings (`/kitchen/settings`), K5 connection lost
(`/kitchen/connection-lost`), and K6 empty queue (`/kitchen/empty`).
`/kitchen/design-states` links all six plus dedicated loading and error previews.
The workspace extends `PRODUCT.md`, `DESIGN.md`, and the shared staff shell,
controls, dialogs, status colors, and activity components.

## Delivered behavior

The working queue derives from the shared restaurant session, including guest,
floor manual and cashier-confirmed counter orders. All roles use the same order
IDs, tables and visit IDs. Attention uses the default 12-minute threshold
independently of each ticket's lane. Summary totals describe the
whole active queue; lane counts describe the selected view. Stage tabs, table filtering,
and oldest/newest/table sorting remain functional.

Preview actions follow `New → Accepted → Preparing → Ready`. Only New tickets can
be rejected, with a required reason; Other requires text. Rejected tickets retain
their context and reason in a separate expandable section and leave active
counts and accepted bill totals. Kitchen stops at Ready; floor staff own pickup and
serving. Their delivery updates remove tickets from the active board and remain
readable in details until the visit closes. Queue ticket
headings open the full order detail; Quick view retains the read-only dialog.

Order detail shows an order-specific summary, full quantities/variants/notes,
read-only shared payment and visit awareness, and Received/Accepted/Preparing/Ready
progress. It shares action buttons and reason-required rejection with the queue.
Rejected details retain the reason; unknown IDs show an Order not found state
with a queue return action. Kitchen never records payment or closes a visit.

Menu availability uses the same 18 sample dishes and five categories as customer
and floor ordering. Search, category tabs, and Sold out only compose together.
Labelled switches update individual items. Bulk actions require confirmation,
show the affected count, and apply to the whole selected category (or all
categories), explicitly including items hidden by search and filters. Recent
changes show the latest retained change per item. Availability changes preserve
existing tickets and their preparation instructions. Changes propagate to customer
menus/carts, floor manual orders and unpaid counter tokens; submission revalidates
the shared catalog.

Restore shared demo requires confirmation and restores all four roles' sample
visits, orders, requests, menu and payments. Station preferences remain local.
Reset sample menu restores only shared availability and menu filters. It preserves
resource revision history and the change sequence, so repeated actions remain unseen
until opened or acknowledged. Unchanged items do not receive new revisions.

Settings apply immediately across the workspace: shared new-order sound,
visible ready reminder, attention-warning styling, default queue sort, and an
8/12/15/20-minute attention threshold. The explicit Play test sound control plays
a short Web Audio tone on this device and reports playback errors; it never
generates an incoming-order alert. Ready-ticket cleanup remains a floor-confirmed
workflow, with no Kitchen pickup, removal, or serving action.

Pause/resume ordering and logout require confirmation. Pause models future food
submission controls across all four roles while existing tickets, service requests
and already-started payment recovery remain actionable. Lock and ended-session screens preserve data and offer an explicit
return without real authentication.

Connection loss is available from settings, the gallery, or its direct route.
Saved tickets remain readable, and ticket/menu/ordering mutations are blocked.
Retry preview increments a sample attempt counter and stays offline; no network
retry is sent. Restore connected preview explicitly returns to the working queue
without resetting data. The empty-queue screen is an independent zero-ticket
fixture; opening it never clears the working queue or marks tickets served.

Content-shaped loading and unexpected-error feedback have both gallery previews
and actual route boundaries (`loading.tsx` and `error.tsx`). The error boundary
uses the installed Next.js retry API. The error preview demonstrates feedback
without triggering a render failure.

The board stacks its lanes below a 56rem content width, and summary cards become
a two-column grid below 40rem. Existing shared control heights and semantic
tokens remain authoritative; this surface adds no global design tokens. Detail
and availability panels stack below 58rem of content width; below 42rem, menu
rows become labelled stacked records and summaries/progress use two columns.

## Implementation and state boundaries

- `apps/web/data/static/kitchen-queue.ts`: ticket types, fixed sample ages,
  attention threshold, ticket fixtures, and rejection reasons.
- `apps/web/lib/kitchen-queue.ts`: permitted transitions, lane mapping, filtering,
  sorting, and stable activity IDs/revisions.
- `apps/web/data/static/kitchen-menu.ts`: isolated catalog, recent-change fixtures,
  and fixed payment/visit/time context for order details.
- `apps/web/lib/kitchen-menu.ts`: immutable availability changes, composed menu
  filtering, and stable menu activity IDs/revisions.
- `apps/web/data/static/kitchen-settings.ts`: preference defaults/options,
  fixed connection times, and screen-gallery fixtures.
- `apps/web/lib/kitchen-preview.ts`: local station controls and isolated model-test fixtures.
- `apps/web/lib/restaurant-kitchen.ts`: shared menu, ticket and counter-token projections.
- `apps/web/lib/restaurant-preview-model.ts`: replayable operational commands and role handoffs.
- `apps/web/components/kitchen/kitchen-preview-provider.tsx`: combined ticket,
  menu, preference, connection, session, ordering, and activity state, mounted
  through `KitchenShell` in the Kitchen layout.
- `apps/web/components/kitchen/kitchen-queue.tsx` and `kitchen-queue.module.css`:
  queue, summaries, quick details, feedback, and board layout.
- `apps/web/components/kitchen/kitchen-order-detail.tsx`,
  `kitchen-availability.tsx`, and `kitchen-workspace.module.css`: full detail,
  availability controls, and responsive workspace layouts.
- `apps/web/components/kitchen/kitchen-ticket.tsx` and
  `kitchen-reject-dialog.tsx`: shared ticket presentation/actions and validated
  rejection confirmation.
- `apps/web/components/kitchen/kitchen-activity.tsx`: shared unseen markers used
  by ticket/menu records, summaries, tabs, and shell navigation.
- `apps/web/components/kitchen/kitchen-settings.tsx`, `kitchen-controls.tsx`,
  `kitchen-connection-lost.tsx`, and `kitchen-empty-queue.tsx`: station controls,
  device sound test, recovery, and independent empty fixture.
- `apps/web/components/kitchen/kitchen-design-states.tsx`, `kitchen-feedback.tsx`,
  and `kitchen-ordering-notice.tsx`: gallery, loading/error feedback, and shared
  ordering notice. Kitchen route `loading.tsx`/`error.tsx` reuse that feedback.

Tickets, menu changes and ordering pause use the connected customer/floor/cashier
restaurant journal and survive refresh and same-origin browser tabs. Preferences,
connection and station session are local to the Kitchen layout. Filters
and dialogs remain page-local and follow normal route lifecycles. Global offline
and session gates hide and make page bodies inert while retaining mounted work;
explicit restoration reopens the activity snapshot through `viewRevision`.
Hidden pages do not acknowledge activity. Dialogs and the navigation drawer
return focus to the relevant offline/session heading when needed. Sample ages
and change-time labels do not advance automatically. New orders arrive only from
explicit customer/staff preview actions. Availability updates the shared customer
menu while preserving existing orders. Preview connection labels do not establish
a server connection. Station locking/logout do not change a real
staff session.

Activity uses the isolated scope
`preview:spice-garden:demo-kitchen:kitchen:main-outlet:kitchen-a:queue-v1:<reset epoch>`.
Acknowledgements use the shared store's browser persistence independently of
preview state. Menu resets keep acknowledgements; shared resets use a fresh demo epoch.
Ticket IDs use `kitchen:` and menu IDs use `menu:`; menu events aggregate into
availability, category, and availability-status groups. Global navigation includes
both datasets and station changes; sidebar entries show their respective activity.
Meaningful pause/resume changes use `station:ordering` revisions grouped into
queue and settings. The gallery's K2 marker covers only its linked R-204 ticket.
Opening a page/view acknowledges its current displayed snapshot; hidden records and later revisions
remain unseen until explicitly opened or acknowledged. Actions acknowledge the
prior revision; their results create new unseen revisions. Sorting, filtering,
no-op updates, preference changes, retry attempts, and clocks do not create
revisions. Workflow counts and unseen counts remain separate.

## Checks and real-data handoff

On Node 22.18+, run from the repository root:

```sh
node --test apps/web/lib/kitchen-queue.test.mjs apps/web/lib/kitchen-menu.test.mjs apps/web/lib/kitchen-preview.test.mjs
pnpm test:restaurant-preview
pnpm test:activity
```

Queue tests cover lifecycle boundaries, reason-required rejection, accurate
views, fixture preservation, and activity revisions. Menu tests cover catalog
totals, composed filtering, immutable changes, ticket preservation, bulk scope,
no-ops, and resource revisions. Reducer tests cover offline retry/guards, recovery
without data loss, session restrictions, pause behavior, preference validation,
activity stability, independent resets, and reset-and-repeat acknowledgements.
The shared activity suite covers
persistence, audience isolation, view acknowledgement, and the floor adapter.
Rendered desktop/mobile, interaction, and actual audio verification remain
outstanding; source checks and HTTP responses do not establish those behaviors.

Before real operations, replace the isolated fixtures and client transitions
with authenticated restaurant/outlet/station-scoped server data and authorized,
duplicate-protected commands. Use authoritative status, ages, and event revisions;
deduplicate reconnects and preserve work through recoverable failures. Connect the
existing loading, action feedback, and connection-recovery screens to real state,
reconcile concurrent changes, and persist live read state per user/role/restaurant
across devices. Retain rejection
context and the Kitchen/floor ownership boundary. Authorize menu changes on the
server, validate availability for new orders, preserve accepted tickets, and
provide authoritative payment/visit awareness without granting Kitchen settlement
actions. Use server-authorized ordering pause, real staff authentication/session
controls, and verified floor pickup for ready-ticket cleanup. Wire incoming
alerts only to real events while honoring preferences and browser audio limits.
Preview resets, explicit connection restoration, reversible locking, fixed sample
context, and client-button outcomes must never become production authority.
