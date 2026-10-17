---
version: 1
slug: floor-staff-bill-handoff
primary_target: apps/web/components/floor-staff/floor-staff-bill-review.tsx
related_targets:
  - apps/web/components/floor-staff/floor-staff-bill-queue.module.css
---

# Bill handoff expanded review

Mode: Operate. Scope: only the content inside the original expandable bill row.
User direction: restore the original page and redesign only its dropdown content.

## Direction contract

THESIS: A readable order breakdown with a compact settlement summary inside the
existing expandable row.
OWN-WORLD: Inherit the staff theme, DM Sans, semantic statuses and shared controls.
STORY: Inspect orders and notes, check the visit total, confirm guest readiness and
send to cashier; outstanding orders block handoff and cashier owns settlement.
FIRST VIEWPORT: Original tabs, search and queue rows are restored. Within the open
row, a small review heading and readiness label precede grouped orders on the left
and a narrower tinted summary on the right. Mobile stacks the summary below orders.
FORM: Local content redesign only, code-led. The original row expands and collapses;
there is no separate review workspace or mobile navigation replacement.
FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

Preserve preview-only actions, shared activity acknowledgements, offline blocking,
guest confirmation, ordering lock, role boundaries and the original loading layout.
No new assets or global visual-system changes. Browser rendering remains unverified
because iab and Chrome connections were unavailable in this session.

Order breakdown density: user prefers the original compact treatment. Use plain
order headers with status and subtotal, 36px local thumbnails, shared compact item
rows and 16px separation between orders. Omit repeated column labels, tinted order
header bands and the oversized note surface. Keep the visit note behind a simple
divider. Keep visit open uses the shared link button variant. The right-hand
confirmation area retains its accepted layout. Rendered verification is unavailable.

## Verification

Original queue and loading files match HEAD; the source diff is limited to review
content and review styling. TypeScript, targeted lint, formatting and 12 activity
tests passed; the detector returned no findings. Independent finish review:
Ship at source-review scope, with no material source findings. Actual desktop and
mobile rendering remains unverified. PRODUCT.md and DESIGN.md were preserved.
