# Admin menu setup and tables

Penpot Admin screens 04–06 extend the existing [Admin foundation](admin-foundation.md):

- `/admin/menu/options?item=paneer-tikka`: Options & Add-ons for a published item.
- `/admin/menu/import`: CSV Menu Import.
- `/admin/tables`: Tables & QR Setup.
- `/admin/tables/print?table=7`: one table's print preview; omit `table` for the full sheet.
- `/qr-preview/spice-garden/7`: isolated public QR preview landing page.

The follow-on [table setup and staff access guide](admin-access.md) covers Admin
screens 07–09, including dedicated table editors, PNG/SVG downloads, selected QR
printing, protected table removal/restoration and individual staff accounts.

The [configuration completion guide](admin-completion.md) covers Category Setup
(02A), screens 13–17 and the setup hub. The later
[gap completion](admin-gaps.md) connects those saved settings across roles and
records current verification limits.

These are functional design previews using the shared browser-local Spice Garden
restaurant session. No action contacts a backend, creates a real order or visit,
records a payment, or produces a production table code. [PRODUCT.md](../PRODUCT.md),
[DESIGN.md](../DESIGN.md) and `@workspace/ui` remain the product and visual authority.

## Options & Add-ons

Choose a published dish, then add, edit or delete its groups. Each group has a
name, customer instruction, minimum and maximum choices. Options have a name,
whole-rupee extra price, default-choice flag and explicit move-up/down controls.
The selection preview tests required and optional limits, default choices and the
base price plus selected extras without creating an order.

The item also retains explicit required-choice intent. Removing all groups does
not turn a required variant into an optional item: missing or incomplete required
setup blocks new guest/manual/token ordering and the options readiness check.
Restore a valid required group or explicitly turn off the item's requirement.
That control is disabled while any group still has a minimum above zero, with
an instruction to make every group optional first.

Saving validates unique group/option names and IDs, up to eight groups per item,
1–12 options per group, valid choice limits, and extra prices from ₹0 to
₹1,00,000. Defaults cannot exceed the maximum choices. Deleting a group requests
confirmation and changes the unfinished form until Save groups is used.

Unfinished groups remain in the Admin provider while navigating within Admin.
Saved groups replay from the shared browser journal. A stale group revision
blocks saving and preserves unfinished edits; Load latest groups requests
confirmation before replacing them. A browser unload warning covers unfinished
groups, but their unsaved form is not persistent storage.

Saved groups now drive guest and staff modifier selection, validation and priced
cart configurations. Distinct choices, including explicit deselection of defaults,
remain separate lines through Cashier tokens and bills. Extras are charged once;
published base prices and accepted-order snapshots remain unchanged. See the
[gap completion](admin-gaps.md) for this cross-role increment.

## CSV Menu Import

Download the template, choose or drop a `.csv` file, or try the sample. Files are
limited to 5 MB and 200 item rows. Required columns are `category`, `name`,
`price`, `description`, `food_type`, `available` and `image`; description and image
values may be empty. The parser supports a BOM, quoted commas, escaped quotes and
multiline quoted fields. Optional PNG/JPG/WebP uploads up to 5 MB each can match
CSV image filenames; missing photos do not block publishing. Uploaded images are
stored as bounded rasters in the browser journal. Workbook files remain deferred.

Rows show whether they create an item or update a case-insensitive matching name.
Reviewers can correct the name, category, price, description, food type,
availability and local-library photo, or exclude the row. Missing photos can be
removed for an intentional text-only item. Every selected row must pass menu
validation. Changing a row or its inclusion clears the overall review checkbox.

Publishing requires the explicit selected-items review checkbox and a separate
confirmation. The batch applies atomically to the shared catalog: any invalid
row, duplicate target, saved draft or stale revision rejects the whole batch.
Accepted orders, bills and payments retain their saved snapshots. A completed
review cannot be submitted again.

On a stale row, Edit shows the current published item's name, price, availability
and description beside the corrected fields. Confirm update against this version
keeps the corrections and records that version for re-review. Another change
still rejects publishing. Existing saved drafts must be resolved in Menu before
an import can update their item.

The file review and saved row corrections stay in memory while navigating Admin;
only published catalog changes enter the journal. Replacing an unfinished review
requires confirmation, and an unreadable replacement preserves the previous
review. The browser unload warning also covers an unfinished import.

## Tables & QR Setup

Search by table number, name, internal label or area, filter by visit/setup status
and area, and select a
table to inspect its QR. Summary counts derive from the same tables and visits as
Floor Staff and Cashier. Empty results offer Clear filters.

Add table opens the dedicated editor and creates a free table. Editing changes
name, internal label, seating, area and enabled status while retaining the
permanent table number. Validation requires a unique integer number from
1–999, 1–30 seats, an area of 1–40 characters, and no fewer seats than guests in
an active visit. The preview supports up to 100 tables. Setup revisions reject
stale saves while retaining the open form. These commands preserve visits,
guests, notes, orders, bill handoff and payment state; Admin setup does not reset
or close visits or settle payments.

QR images are real PNGs encoded at runtime with `qrcode`, using the current
browser origin and `/qr-preview/spice-garden/{table}`. They contain no active visit
identifier, guest data or payment state. The landing page is separate from the
ordering flow, explicitly offers no ordering, and cannot start or change a visit.
It checks the current browser's preview tables, so it is not a public restaurant
deployment. The preview route is gated by `customerDesignPreview`.

Download PNG saves the generated PNG; the editor also offers SVG and URL copy.
Print this QR, Print all QRs and Print selected
open a dedicated preview, with a browser-print action, retry for generation
failure and a missing-table state. Print styles hide the staff shell, controls
and unrelated Admin save feedback. Generated sheets retain the preview-only
label. No new static raster assets were added; QR provenance is the local
`qrcode` encoder and the displayed URL, rather than an AI image source.

## Shared state and activity

`apps/web/data/static/admin-setup.ts` owns group fixtures, the CSV template and
setup constants. `apps/web/lib/admin-setup.ts` owns parsing, validation, selection
totals and QR paths. The shared restaurant preview model owns replayable options,
import and table commands with revision checks. Browser storage limitations and
live replacement requirements remain as documented in the
[shared preview](shared-restaurant-preview.md) and [foundation](admin-foundation.md).

The new screens reuse the Admin activity audience and shared activity components.
Stable group and table setup revisions create red New markers; import publishing
uses menu-item revisions. Opening Options acknowledges its loaded item snapshot.
Opening Tables acknowledges its displayed filtered batch, and explicitly opening
or editing a table acknowledges that table's current setup revision. A new save
result remains unseen until another opening or click. Filtering, rerendering and
elapsed time create no new revision, and hidden records remain unread.

Layouts inherit the staff navigation breakpoint at 1024px. Multi-panel screens
stack below 1280px; table records and form fields use narrower stacked layouts.
Controls reuse the shared touch-target, focus, semantic-theme and animated-number
patterns, including static screen-reader values. Global `DESIGN.md` and
`.impeccable/design.json` are preserved; composition and completion evidence live
in the [surface brief](../apps/web/.impeccable/surfaces/apps-web-components-admin-admin-options-tsx.md).

## Validation evidence and limits

This section records the screens 04–06 increment. See the access guide for its
[134-test result](admin-access.md#validation-evidence-and-limits) and the configuration
guide for its [163-test result](admin-completion.md#implementation-and-validation),
the gap guide for its [integration result](admin-gaps.md#evidence-and-remaining-limits),
and the behavior guide for the [current 191-test result and remaining visual verification](admin-behavior.md#verification-boundary).

Focused checks cover options validation and selection totals, revision conflicts,
quoted CSV parsing, row limits and corrections, atomic import and accepted-order
preservation, table setup validation and visit preservation, QR identity/encoding,
and journal replay. Run `pnpm test:admin`, `pnpm test:restaurant-preview`,
`pnpm test:activity`, `pnpm test:floor-orders`, `pnpm test:cashier` and
`pnpm --filter web typecheck` when changing this boundary. Native TypeScript tests
require Node 22.18 or newer.

The final regression gates passed 119 checks: Admin (28, including 13 setup
checks), shared restaurant preview (31), activity (14), Floor orders (5), Cashier
(25) and Kitchen (16). Web typecheck, scoped ESLint, Prettier and
`git diff --check` passed. All five new routes returned HTTP 200 with one `h1`.
The Impeccable detector returned `[]`. The finish review confirmed that all three
source findings—stale import recovery, unrelated feedback in print, and explicit
table-opening acknowledgement—were resolved.

The strict rendered disposition remains **recapture**, without whole-surface
approval. The browser host was unavailable and native capture controls were
unreliable. Native fallback observed Options, the Import empty state, and Tables
at 960px in the user's dark theme; their route headers and contained top layouts
were visible. No valid current screenshot files establish the full 390px/1440px
matrix. Modal and print visual checks, exact light-theme checks, a full keyboard
pass and rendered visual approval remain outstanding.
