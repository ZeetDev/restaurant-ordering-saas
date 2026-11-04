# Cashier Bill Requests

Primary target: apps/web/components/cashier/cashier-bill-requests.tsx
Mode: Operate. Extend the existing cashier workspace and theme; Penpot C2 supplies settlement functionality, with a dedicated request queue as required by docs/cashier-payments.md.

## Direction contract

THESIS: An oldest-first queue leads deliberately into review, verified payment, and a separate visit closure. Keep outstanding work distinct from unseen information.

OWN-WORLD: Inherit DESIGN.md, DM Sans, sage actions, theme-aware card surfaces, pill controls, shared status badges, 44px targets, and the cashier shell. No visual identity replacement.

STORY: Find a requested bill, inspect accepted orders and balance, verify receipt, record a labeled preview payment, then explicitly close/reset the preview visit.

SETTLEMENT DETAIL: Group table identity, status, lock context and compact workflow
steps in one header, with back navigation sharing the preview-context row. The
receipt lists local food cutouts, quantities, unit prices, order IDs,
and line totals, followed by charges and an emphasized remaining balance.
Payment sits alongside the bill on wide screens and stacks below it on mobile.
Reuse the generated Cash, UPI and Other PNGs in compact horizontal radio controls
with visible selection and keyboard focus. Place visit closure under payment and
use the shared shorter-column sticky behavior on desktop. Keep amount verification, receipt checks,
pending/failure recovery, and separate payment/closure confirmations intact.

FIRST VIEWPORT: Match Ready to Serve with tonal status tabs, compact search and filters, a slim queue context line, and column-aligned rows showing table, visit, requester, age, amount, status and an outlined review action. Rows stack on mobile. Preview tools sit below the active view. A selected request opens a full-width bill and payment view at its own query URL on every screen size, with a back link and no adjacent request queue.

FORM: Existing-world extension of Penpot's list-to-settlement workflow; no concept seed or generated comp required by the pinned implementation reference. Signature interaction: explicit bill review followed by protected payment and closure confirmations.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

## Settlement refinement

Use an outlined, padded back control. Receipt column labels are a quiet baseline
rather than a filled band. Compact food rows lead into a dashed totals separator
and a large, unboxed balance. Payment uses a subtle theme-aware sage amount surface,
48px fields, generous form grouping, and a ruled verification section. On phones,
the settlement steps use equal, stacked icon/label groups. Preserve validation,
preview-only payments, pending recovery, and separate visit closure.
