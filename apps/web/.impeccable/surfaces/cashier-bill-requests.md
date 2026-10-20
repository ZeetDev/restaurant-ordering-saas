# Cashier Bill Requests

Primary target: apps/web/components/cashier/cashier-bill-requests.tsx
Mode: Operate. Extend the existing cashier workspace and theme; Penpot C2 supplies settlement functionality, with a dedicated request queue as required by docs/cashier-payments.md.

## Direction contract

THESIS: An oldest-first queue leads deliberately into review, verified payment, and a separate visit closure. Keep outstanding work distinct from unseen information.

OWN-WORLD: Inherit DESIGN.md, DM Sans, sage actions, theme-aware card surfaces, pill controls, shared status badges, 44px targets, and the cashier shell. No visual identity replacement.

STORY: Find a requested bill, inspect accepted orders and balance, verify receipt, record a labeled preview payment, then explicitly close/reset the preview visit.

FIRST VIEWPORT: Preview context and tools above the request queue; generous rows show table, visit, requester, age, amount, status and a review action. A selected request reveals bill and payment panels; mobile opens details deliberately and stacks them.

FORM: Existing-world extension of Penpot's list-to-settlement workflow; no concept seed or generated comp required by the pinned implementation reference. Signature interaction: explicit bill review followed by protected payment and closure confirmations.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
