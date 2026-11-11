---
version: 1
slug: "apps-web-components-admin-admin-orders-tsx"
primary_target: "apps/web/components/admin/admin-orders.tsx"
related_targets:
  [
    "apps/web/components/admin/admin-payments.tsx",
    "apps/web/components/admin/admin-billing-settings.tsx",
  ]
---

# Admin records and billing setup

Scope: Admin 10 Orders & History, 11 Payments, 12 Payment & Bill Settings. Operate mode, owner reviewing service and preparing settings between shifts. Penpot connection is currently unavailable; named boards were identified previously, exact contents remain unverified.

## Direction contract

THESIS: Make orders and confirmed collections traceable across the existing roles, with a reviewable billing setup draft that cannot rewrite service records.

OWN-WORLD: Extend the established Admin shell, DESIGN.md, semantic themes, shared controls, DM Sans and readable stacked records. No new identity or raster assets.

STORY: Filter and inspect orders; reconcile payment outcomes and export the selected dataset; review proposed payment methods and bill calculation before saving a configuration draft.

FIRST VIEWPORT: Orders and Payments show labeled date/search/status filters, a compact summary and paginated records with clear detail actions. Billing settings pairs editable draft sections with a calculation preview and explicit save. On mobile, fields and records stack and actions remain touch accessible.

FORM: Code-led extension of the user-pinned Admin flow, no seed key. Read-only records reuse the shared restaurant/Cashier sources. Distinguish historical events, attempted payments, collections and refunds. Billing settings are a saved review draft, with active Customer/Cashier operations preserved. Exact Penpot comparison awaits reconnection.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

Exit: three functional connected preview screens, shared revision/activity behavior, focused tests, typecheck/lint, source review and documentation. Disclose unavailable design and rendered evidence; preserve global design files.

## Completion evidence

Implemented Orders & History with query-linked details, Payments with receipt
details, Payment & Bill Settings and its Settings index link. Orders derive from
the shared service and deduplicated Floor history; saved checkout prices, notes
and rejection context remain intact. Payments uses the exact Cashier history and
collection totals. Filters persist within Admin, pagination limits loaded batches
and CSV exports cover every filtered row with quoted, formula-neutralized cells.
Missing records, journal loading, empty results and invalid date ranges have
explicit recovery states. Records expose oversight and handoff links without
operational payment, refund or preparation actions.

Billing saves a confirmed, revision-protected review draft only. The sample
calculator and receipt layout proposal do not change Customer pricing or payment
choices, Cashier preferences or methods, orders, visits or payments. Unsaved forms
survive Admin navigation, warn on unload and retain edits after errors or stale
saves. Loading latest/discarding requires confirmation. Stable content-based
activity revisions acknowledge only explicitly opened loaded batches; later or
hidden records stay unseen. Successful saves acknowledge the old snapshot after
dispatch, leaving the resulting revision unseen.

Final gates: 147 tests passed — Admin 56 (13 new records checks), shared preview
31, activity 14, Floor 5, Cashier 25 and Kitchen 16. Final web typecheck, scoped
ESLint, Prettier and whitespace checks passed. Five routes returned HTTP 200,
one `h1` each and no 500 payload. The detector ran once with `[]` and was not
rerun. Bounded source review marked P2 unpaid-rejection refund context and P3
supported payment-method validation **resolved**, with no other findings in that
review. [The records guide](../../../../docs/admin-records.md) documents the
scope, shared-state boundaries and evidence.

Formal rendered disposition: **RECAPTURE**. The browser host and native pipe were
unavailable; no current 1440px/390px or other actual-viewport captures establish
these screens. Full desktop/mobile visual and keyboard approval remain open.
Penpot had no connected instance, so exact boards 10–12 content and design
comparison remain unverified. This extends the incumbent design; it does not
claim Penpot matching or whole-screen visual approval. Global design files were
preserved and no new raster assets were added.
