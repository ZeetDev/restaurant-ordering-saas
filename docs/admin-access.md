# Admin table setup and staff access

Penpot Admin screens 07–09 extend the [Admin foundation](admin-foundation.md) and
[menu setup and table directory](admin-setup.md):

- `/admin/tables/new` and `/admin/tables/[table]`: add or edit table setup.
- `/admin/tables/print?tables=7,12`: print selected table QR codes.
- `/admin/staff`: Staff & Access directory and role guide.
- `/admin/staff/new` and `/admin/staff/[staffId]`: add or edit an individual account.

These are functional design previews in the shared browser-local restaurant
session. They create no real orders, visits, authentication accounts or access
grants. [PRODUCT.md](../PRODUCT.md), [DESIGN.md](../DESIGN.md) and `@workspace/ui`
remain the product and visual authority. Global design files are unchanged.

## Table identity, service and removal

Choose a permanent table number from 1–999 when adding a table; editing cannot
change its number or QR identity. Editable fields are the display name (1–60
characters), optional internal label (up to 60), area (1–40), seats (1–30) and
enabled status. Seats cannot fall below the active visit's guest count. Creation
and restoration enforce the 100-table limit.

Changing enabled status requires confirmation. A disabled table cannot start a
new Floor Staff preview visit. Existing visits retain service, orders, guests,
notes, bill handoff and Cashier settlement. Admin setup does not close visits or
record payments.

Deletion requires confirmation and rejects an active visit, unsettled bill,
remaining guests, outstanding orders, open service requests or unresolved counter
tokens. The removed table's identity remains reserved in Removed tables. Restore
original table restores that identity disabled, ready for review before enabling.
Restoring does not overwrite an unfinished form; its earlier revision remains
stale until the user explicitly discards it and loads the latest setup.

## QR tools and selected printing

The table editor generates PNG and SVG downloads and offers Copy QR URL with a
manual-copy fallback. QR codes encode the current browser origin plus
`/qr-preview/spice-garden/{table}`; they contain no visit, guest or payment data.
The isolated landing page cannot start a visit or order and remains gated by
`customerDesignPreview`. It is not a deployed restaurant ordering URL.

Select individual or displayed tables in the directory; filtering retains hidden
selections, and Print selected includes all selected tables. The print route also
supports `?table=7` for one table or no selection parameter for all tables.
Malformed selections or selected tables no longer present produce recovery
feedback instead of silently printing everything. The A4 stylesheet uses two columns and hides the staff shell
and controls; each code retains its preview-only label. QR generation provides
loading, retry and missing-table states. The runtime `qrcode` encoder and encoded
URL establish asset provenance; no static raster assets were added.

## Individual staff accounts

The directory starts with six synthetic individual accounts. Search by name or
contact and filter by primary role or active status. Counts derive from the same
records. The editor combines name, email or phone, primary role, Main Outlet and
active status with the selected role's responsibilities and dashboard link.

Names require 1–80 characters. Contact validation accepts an email or an 8–15
digit phone number, up to 120 characters overall. Email uniqueness ignores case;
phone uniqueness ignores formatting. Staff saves reject stale revisions and
duplicate contacts, with a limit of 100 accounts. Invalid fields retain values
and focus the first invalid field. Role or status changes require confirmation.
The current Owner stays active with the Owner role, and the model protects the
last active Owner.

Kitchen owns preparation and availability; Floor staff own visits, service and
bill handoff; Cashier owns settlement and visit closure. Manager describes daily
operations with Admin and Cashier access; Owner describes restaurant and team
configuration. These are intended permissions, not implemented authentication or
authorization. Dashboard links open the corresponding previews.

Sign-in setup/reset now continues through `/admin/staff/[staffId]/access`.
Creating a staff member opens this page next. Admin can generate, copy, open,
replace or revoke a personal browser-local demo link. A staff member reviews the
assigned restaurant and role, validates their password and completes the setup
preview. Links expire, cannot be reused, and are revoked by access-detail changes.
No passwords, authentication accounts, emails, SMS or live sessions are created.
The earlier `adminStaffSetup` command remains replay-compatible for older journals.
See [Authentication and staff access](auth-and-staff-access.md) for the current flow.

## Recovery, shared state and unseen activity

Unfinished table and staff forms remain in the Admin provider across Admin
navigation, with a browser unload warning. They are memory-only forms, distinct
from saved commands in the shared browser journal. Stale saves preserve edits;
Load latest requires confirmation before replacing the form. Storage fallback
and live replacement requirements follow the
[shared preview contract](shared-restaurant-preview.md).

`data/static/admin-staff.ts` owns fixtures and role descriptions;
`lib/admin-access.ts` owns contact validation, table removal rules and print
selection parsing. The shared preview model owns replayable table save, removal,
restoration, staff save and setup-request commands with revision checks.

Admin uses the existing activity audience and shared badge components. Stable
`table-setup:{number}` and `staff:{id}` records use saved revisions. Explicit
openings acknowledge the loaded batch or record; hidden records and later
updates remain unseen. Successful actions acknowledge their previous snapshot
after dispatch succeeds, leaving the resulting revision unseen. Rejected stale
actions acknowledge nothing. Filtering and rerendering create no revisions.

The screens inherit semantic light/dark themes, DM Sans, pill controls, flat
surfaces and shared animated numbers with static screen-reader values. Panels
stack below 1280px; staff navigation collapses below 1024px. These implementation
choices do not constitute rendered approval.

## Validation evidence and limits

The implementation's final regression gates passed 134 tests: Admin (43,
including 15 access checks), restaurant preview (31), activity (14), Floor orders
(5), Cashier (25) and Kitchen (16). Web typecheck, scoped ESLint, Prettier and
`git diff --check` passed. Seven checked routes returned HTTP 200 with one `h1`.
The detector ran once and returned `[]`; it was not rerun for documentation.
Independent source review marked all three findings resolved: restoration at
capacity, preserving unfinished edits on restoration, and failed stale actions
acknowledging newer activity.

Relevant regression commands are `pnpm test:admin`,
`pnpm test:restaurant-preview`, `pnpm test:activity`, `pnpm test:floor-orders`,
`pnpm test:cashier` and `pnpm --filter web typecheck`. Native TypeScript tests
require Node 22.18 or newer.

The rendered disposition remains **recapture**. No valid 1440px/390px or other
actual-viewport captures establish these screens. The browser host was
unavailable; native CUA state and geometry controls were unreliable, and the
continuation's inventory retry found both the browser host and native pipe
unavailable. Full visual, keyboard and print signoff remain outstanding. The
[surface brief](../apps/web/.impeccable/surfaces/apps-web-components-admin-admin-table-editor-tsx.md)
records this boundary. This documentation pass changes no application code and
checks only formatting and whitespace.
