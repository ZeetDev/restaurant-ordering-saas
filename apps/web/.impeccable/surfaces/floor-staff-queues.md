---
version: 1
slug: floor-staff-queues
primary_target: apps/web/components/floor-staff/floor-staff-queues.tsx
related_targets:
  [
    apps/web/app/(staff)/floor-staff/ready-to-serve/page.tsx,
    apps/web/app/(staff)/floor-staff/service-requests/page.tsx,
    apps/web/app/(staff)/floor-staff/bill-handoff/page.tsx,
    apps/web/components/floor-staff/floor-staff-service-shared.tsx,
    apps/web/components/floor-staff/floor-staff-preview-provider.tsx,
  ]
---

# Floor staff queues

Scope: Ready to Serve, Service Requests, and Bill Handoff route pages. Mode: Operate.
These extend the accepted staff shell; the dashboard brief does not govern these routes.

## Direction contract

THESIS: Give floor staff a dedicated place to find and finish the oldest actionable
work in each queue, with the next valid transition clear on every record.
OWN-WORLD: Inherit the DM Sans and warm neutral staff shell, semantic status badges,
quiet bordered cards, pill tabs and fields, and shared `@workspace/ui` controls.
STORY: Search or filter a high-volume queue, inspect table and visit context, then
pick up and serve food, complete a guest request, or confirm bill handoff. Kitchen
owns preparation; cashier owns settlement and visit closure.
FIRST VIEWPORT: Preview feedback and a concise queue heading lead into a count,
status tabs, and search. Oldest work appears first in readable cards or rows; the
relevant action sits on each record. On mobile, controls wrap and records stack.
FORM: Direct three-route extension of the established shell; code-led, no seed
required. Signature interaction: a task changes its status, count, queue placement,
and shared shell feedback together.
FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

Constraints: Static preview state only. Ready moves to Picked up, then Served;
requests move from Open to Completed without assignment or an In Progress state.
Bill handoff shows request age, requires confirmation, and locks new food ordering;
outstanding orders block it. Search, status filtering, empty and offline states
remain usable at desktop and mobile widths. Controls meet 44 px touch targets,
and status meaning uses labels as well as color. No new visual-system decision is
required, so PRODUCT.md and DESIGN.md retain their authority.
