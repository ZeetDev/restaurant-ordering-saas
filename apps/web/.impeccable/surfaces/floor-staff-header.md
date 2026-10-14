---
version: 1
slug: "floor-staff-header"
primary_target: "apps/web/components/floor-staff/floor-staff-header.tsx"
related_targets:
  [
    "packages/ui/src/components/staff-header.tsx",
    "apps/web/app/(staff)/floor-staff/layout.tsx",
    "apps/web/data/static/floor-staff.ts",
  ]
---

# Floor staff header

Scope: the header of `/floor-staff`. Mode: Operate. Header only in this increment.

## Direction contract

THESIS: Staff can identify the current page and see service demand at a glance.

OWN-WORLD: Inherit DESIGN.md, semantic sage/status colors, DM Sans, pill badges,
and shared typography. A quiet surface serves busy staff under restaurant lighting.

STORY: Identify the page and restaurant/floor context, then read ready-order and
service-request counts. Sample data is visibly marked Preview.

FIRST VIEWPORT: A sticky light header has a navigation toggle, 24 px title, and
short description on the left. Restaurant/floor/preview context lives in the sidebar.
Labeled status counts and a local clock sit
on the right at desktop widths and wrap below the title on phones. No dead navigation
controls; sidebar, footer, and page content are future increments.

The desktop toggle hides/shows the sidebar and expands the content area. The mobile
toggle opens the existing navigation drawer. Desktop resize motion uses the
transitions-dev recipe at 250 ms; reduced motion disables the transition. Hidden
navigation is inert and the toggle exposes its expanded state and controlled region.

FORM: Direct narrow extension of the established design system; no seed required.
Code-led. Dynamic counts reuse SlidingNumber with static accessible equivalents.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

Constraints: no live service claims or commands; preserve role boundaries. Verify
mobile and desktop, dark/light themes, text zoom, hydration, and reduced motion.

## Verification outcome

Disposition: ship the header; finish review found no material findings. The
implementation extends the incumbent DM Sans typography, semantic status colors,
pill badges, shared control heights, and mobile gutters. No material visual-system
drift was introduced; DESIGN.md is preserved for this ordinary extension.

Five review captures cover desktop, 320 px and 390 px mobile, dark theme, and
200% text zoom. They show no horizontal overflow or runtime errors and one h1.
The design detector returned no findings. UI and web ESLint and typechecks,
formatting, and diff checks passed. Dynamic counts retain static accessible text;
the clock starts after hydration. Screenshots are review evidence only; no shipping
raster assets were created.
