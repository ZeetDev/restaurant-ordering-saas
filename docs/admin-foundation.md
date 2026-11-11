# Admin foundation

Penpot's `04 · Restaurant Admin` supplies the content and workflow for the first
three Admin screens. The implementation extends the existing staff shell and
shared components, with [PRODUCT.md](../PRODUCT.md) and [DESIGN.md](../DESIGN.md)
remaining the product and visual authority.

- `/admin`: Dashboard.
- `/admin/menu`: Menu Management.
- `/admin/menu/new`: Create Menu Item.
- `/admin/menu/[itemId]`: Edit a published item or a saved draft.

These are functional design previews for Spice Garden, Main Outlet. Admin uses
the same browser-local restaurant session as Customer, Floor Staff, Kitchen and
Cashier. No action contacts a backend, changes authenticated access, sends a real
order or records a real payment. See [the shell](admin-shell.md) for navigation
and [the shared restaurant preview](shared-restaurant-preview.md) for the wider
visit and payment flow.

## Dashboard

The Dashboard shows orders in the sample service, confirmed sales recorded on the
sample day, active tables and open unpaid visits. The service date is a fixture,
not the device's current date. Recorded sales, paid visits and the Cash/UPI/Other
breakdown derive from the same completed receipts as Cashier; pending and failed
payments are excluded.

The operations list links to requested bills in Cashier, an open unpaid visit in
Floor Staff, Kitchen acceptance work and guest service requests. Admin does not
take over those roles' transitions or payment settlement. The setup checklist
records manual review of saved design versions and lists the requirements still
needed for live service.

Pausing or resuming customer ordering requires confirmation. The shared pause
blocks new Customer and Floor Staff orders while preserving selections. Existing
tickets, service requests and already-started payment resolution remain usable.
The Dashboard and Kitchen use the same ordering state.

## Menu management

The overview counts published items, visible available items, sold-out items and
saved drafts separately. Search matches published names and short descriptions;
category and status filters narrow the displayed records. Statuses include All,
Available, Sold out, Hidden and Drafts. A published item with an unpublished update
keeps its published record and shows a saved-draft marker; the Drafts filter also
provides access to those updates. Empty results offer a clear-filters action.

Reordering is available within one category when All status is selected and
search is empty. Explicit move-up and move-down controls work without dragging.
Reordering changes catalog order without creating a new content revision or
unseen activity. A command rejects a category whose membership has changed.

Availability switches open a confirmation before applying a shared change. The
command compares the item's recorded revision, so a stale confirmation cannot
replace a newer Kitchen or Admin update. A hidden item remains hidden when made
available. Existing orders retain their original content.

Options & Add-ons, CSV Menu Import and Tables & QR Setup are now connected
functional previews. See [Admin menu setup and tables](admin-setup.md) for their
validation, shared-state boundaries, QR restrictions and verification status.
Category Setup is now a connected layout-proposal editor. See
[Admin configuration preview completion](admin-completion.md) for it, the remaining
known setup screens, and their preview-only boundaries.

Table editors, selected QR printing and Staff & Access are also connected
previews. See [Admin table setup and staff access](admin-access.md) for permanent
table identity, removal/restoration guards, individual account roles and the
preview-only sign-in setup boundary.

Orders & History, Payments and Payment & Bill Settings are connected previews.
See [Admin records and billing setup](admin-records.md) for read-only record
sources, filtered exports and the revision-protected billing review draft.

## Create and edit

The editor contains name, category, whole-rupee base price, short and full
descriptions, food type, spice level, customer label and optional photo. Its
customer preview reflects the current form. Ordering rules control availability,
customer visibility and whether the item accepts special instructions.

Save as draft accepts incomplete fields while enforcing text-length limits. It
does not change the published catalog. Publishing requires a name of 1–80
characters, a known category and a whole-rupee price from ₹1 to ₹1,00,000. Short
descriptions are limited to 90 characters and full descriptions to 240. Publishing
also validates the supported food type, spice level, label and photo, and rejects
a duplicate published item name. Invalid fields retain their values, display
inline errors and move focus to the first invalid field.

Photos come from the existing local customer-menu image library, with its alt
text. File upload is explicitly deferred. Removing a photo produces an intentional
text-only customer layout; it does not leave an empty image region. No new raster
asset was added for these screens.

The editor distinguishes an unfinished form, a saved draft and a published item.
Unsaved form edits and menu filters remain in the Admin provider while navigating
within Admin. Back to menu and Cancel request confirmation before discarding an
unfinished form. A browser unload warning is installed while unfinished forms
exist. Those forms are in memory; Save as draft is the persistent recovery path.
Loading an existing item waits for browser journal replay and presents a skeleton.
Unknown item IDs provide a recovery link to Menu.

## Shared catalog and conflict recovery

`apps/web/lib/restaurant-preview-model.ts` owns the replayable commands.
`apps/web/lib/restaurant-preview.ts` refreshes the journal before dispatching,
validates each action and stores it under the demo-only
`preview:spice-garden:restaurant-session:v1:` browser-storage scope. Refresh and
same-origin tabs replay the same catalog and saved drafts. Blocked or full storage
keeps the current session usable in memory; it cannot promise durable recovery or
cross-tab persistence in that fallback.

A saved draft records both its own revision and the published item's
`baseRevision`. Saving or publishing compares both expected revisions and rejects
a draft whose base has changed. This protection applies when reopening a saved
draft after a later Kitchen availability change, as well as when another Admin
tab saves a newer draft. The editor preserves the form, explains the conflict and
disables saving until it is resolved.

Load latest item requires confirmation because it discards the unfinished form
and any saved draft for that item. Discarding a saved draft compares its exact
revision; a draft changed elsewhere remains intact and produces a recoverable
error. Loading latest does not alter the published menu. Canceling the
confirmation retains the work.

Publishing updates the one catalog used by Customer, Floor Staff and Kitchen.
Hidden items remain in the catalog for cart recovery but cannot be newly ordered.
Disabling special instructions removes the customer's item-note input and strips
old item instructions from newly created checkout lines. New submissions recheck
current visibility, availability and price. Accepted orders and kitchen tickets
retain their saved dishes, prices and notes.

Unpaid counter tokens with newly hidden, sold-out or repriced dishes cannot be
confirmed against the old catalog. Already-started payments resolve using their
saved snapshot, even if Admin changes the catalog or pauses ordering while the
payment is unresolved. Reset sample menu restores shared availability while
preserving published edits and newly created items; restoring the whole shared
demo resets the restaurant session.

## Unseen activity

Admin reuses the shared `ActivityProvider`, `ActivityRecord`, `ActivityBadge` and
`useActivityOpened` behavior. Its explicit demo audience is
`preview:spice-garden:main-outlet:admin:aarav-demo`, separate from other roles.
Stable menu IDs and content revisions drive catalog updates. Order, request, bill
and ordering-state events drive the relevant Dashboard and navigation markers.
Elapsed time, filtering, sorting and ordinary renders do not create revisions.

Red New markers describe unseen information independently of availability,
workflow status or workload counts. Explicit openings acknowledge only the loaded
snapshot: Menu acknowledges its displayed filtered items, the editor acknowledges
its loaded item, and Dashboard acknowledges its displayed attention records.
Later arrivals remain unseen until another explicit opening or click. Hidden or
filtered records remain unread. Standalone dismiss actions use the shared
keyboard-accessible activity control; markers inside links remain spans.

## Implementation boundaries

- `apps/web/components/admin/` owns the three screens, shared Admin details and
  provider. It reuses `@workspace/ui` controls, notices, surfaces, dialogs,
  skeletons and animated numbers with static screen-reader values.
- `apps/web/data/static/admin.ts` owns sample workspace/navigation metadata;
  `admin-menu.ts` owns editor fixtures, categories, photo choices and limits.
- `apps/web/lib/admin-menu.ts`, `admin-dashboard.ts` and `admin-activity.ts` own
  validation, derived totals and event mapping. The shared preview model owns
  catalog transitions and their revision checks.
- The layout retains the staff navigation breakpoint at 1024px. Menu categories
  become a horizontal rail below 1280px, menu rows become stacked records below
  1440px, and the editor stacks its panels on narrower screens. Phone save actions
  use full-width controls. The narrow menu grid uses a zero minimum track size to
  contain its category rail.

Global `DESIGN.md` and `.impeccable/design.json` are preserved. The Admin
[surface brief](../apps/web/.impeccable/surfaces/apps-web-components-admin-admin-dashboard-tsx.md)
records the selected composition and completion evidence. Live development must
replace demo identity, fixtures and the browser journal with authorized
restaurant-scoped commands, server revisions and live updates; client-side
catalog state is not operational truth.

## Validation evidence

This section records the first foundation increment. The follow-on access guide
records its [134-test result](admin-access.md#validation-evidence-and-limits);
the records guide records its
[147-test result](admin-records.md#validation-evidence-and-limits). The configuration
guide records the [current 163-test result and remaining visual verification](admin-completion.md#implementation-and-validation).

The implementation recorded 106 passing regression checks: Admin (15), shared
restaurant preview (31), activity (14), Cashier (25), Floor orders (5) and Kitchen
menu/preview/queue (16). Admin and shared restaurant preview were rerun after the
latest model corrections. The other role gates passed before those narrow fixes.
The final recheck passed web typecheck, lint across touched Admin, shared,
Customer and Floor files, scoped Prettier, and `git diff --check`. This includes
the final narrow Menu containment change. The Impeccable detector ran once and
returned `[]`.

The Admin suite covers draft isolation, publish validation, optional photos,
visibility and instructions, accepted-order snapshots, stale saves and draft
discard, counter-token/payment recovery, readiness after journal replay,
availability reset, reorder revisions, persistence and shared receipt totals.
Run `pnpm test:admin`, `pnpm test:restaurant-preview`, `pnpm test:activity`,
`pnpm test:cashier`, `pnpm test:floor-orders` and `pnpm --filter web typecheck`
when changing this boundary. Native TypeScript tests require Node 22.18 or newer.

Browser fallback inspection observed Dashboard at 960px and approximately 1920px,
Menu at 960px, and the editor plus inline validation at an actual 390px viewport.
The corrected 390px Menu was reloaded and its content fit after the overflow fix.
Reliable persisted full-page evidence is limited to the
[mobile editor](../.impeccable/review/admin/mobile-editor.png) and
[inline validation](../.impeccable/review/admin/mobile-editor-validation.png), both
780px wide at device-pixel ratio 2. Menu and attempted desktop captures were
affected by an off-viewport Speechify extension region and are excluded from QA
evidence.

The finish review confirmed all three source findings resolved, with no further
source fix required. Its strict rendered disposition remains **recapture**.
The browser host was unavailable and native controls/captures were inconsistent.
The complete desktop/mobile matrix, exact light-theme check, full keyboard pass
and rendered visual approval remain outstanding. The partial observations above
also do not establish the customer viewport matrix in `CUSTOMER_ORDERING_UI.md`.
