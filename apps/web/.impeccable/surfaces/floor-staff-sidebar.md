---
version: 1
slug: "floor-staff-sidebar"
primary_target: "apps/web/components/floor-staff/floor-staff-sidebar.tsx"
related_targets:
  [
    "apps/web/components/floor-staff/floor-staff-shell.tsx",
    "packages/ui/src/components/navigation-drawer.tsx",
  ]
---

# Floor staff sidebar

Scope: navigation for `/floor-staff`. Mode: Operate. Sidebar increment only.

Header toggle refinement: sidebar expands/collapses between 280 px and zero on
desktop with the transitions-dev width-resize recipe and shared 250 ms/ease-out
tokens. Content fills the freed width; fixed-width sidebar contents avoid text
compression. Collapsed navigation is inert and hidden from assistive technology.
The header button exposes aria-expanded/aria-controls; mobile retains its drawer.
Repeated restaurant/floor/Preview context has been removed from the header.
Browser verification passed animation, reopen, accessibility state, reduced motion,
mobile drawer, preserved header counts/time, and no overflow/runtime errors.

## Direction contract

THESIS: Staff can reach all six service destinations and identify the current page.

OWN-WORLD: Preserve the existing dark staff sidebar, DM Sans, sage/status accents,
pill navigation, shared control heights, and accepted header.

STORY: Identify restaurant and floor, navigate guest-facing service work, and see
ready/request counts. Sample data is marked Preview; payment remains with cashier.

FIRST VIEWPORT: A persistent 280 px sidebar on desktop contains restaurant identity,
floor context, six labeled navigation links, and staff identity at the bottom.
Below 1024 px, a header menu opens the same navigation in an accessible modal drawer.

FORM: Direct extension of the established shell. Code-led; no seed required.
Use shared Base UI dialog behavior and transitions-dev modal open/close timing with
reduced-motion support. Shell counts share one fixture source. Unbuilt destinations
have explicit preview placeholders rather than broken links or simulated work.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

Constraints: footer and actual page contents remain later work. Verify desktop/mobile,
drawer dismissal/focus restoration/trapping, route selection, resize recovery, text
zoom, dark theme, reduced motion, and no horizontal overflow.

## Verification outcome

Finish review: **ship**, with no material findings across seven captures in
`apps/web/.impeccable/review/floor-staff-sidebar` (desktop, mobile, mobile-open,
tablet-desktop, narrow-open, dark-open, and zoom-open). These PNGs are review
evidence, not shipped assets. The detector ran once and returned `[]`.

The implementation matches the incumbent system: dark staff navigation, DM Sans,
pill selections, shared control heights, status counts from one static fixture,
and the accepted header. `DESIGN.md` remains the system authority; this extension
introduces no system change or drift repair. Footer and actual screen contents
remain future increments.

Browser verification passed all six routes and their active navigation/header
updates; modal focus trapping, Escape focus restoration, outside/close-click and
navigation dismissal; desktop resize dismissal and scroll release; and the pinned
close control when enlarged text requires scrolling. Reduced motion computed a
zero-second transition. No horizontal overflow or runtime errors were found.
The transitions skill guided the 250 ms opening / 150 ms closing modal motion and
reduced-motion guard.

Refinement: desktop width is now 280 px. Navigation reuses the shared vertical
Tabs components and measured sliding indicator, preserving link roles, route-driven
selection, and reduced-motion behavior. Mobile drawer width remains responsive.

Refinement validation: **ship**, with no material findings in
`refined-desktop.png` and `refined-mobile.png`. Shared vertical
Tabs/TabsList/TabsTrigger render real Next links with link roles, `aria-current`,
and a route-controlled value. The indicator retains the established 250 ms Tabs
motion and computes zero seconds with reduced motion. Browser checks passed the
280 px desktop width, route selection and pill geometry, mobile layout,
ArrowDown/Enter navigation, and drawer dismissal, with no overflow or runtime
errors. Lint and web type checks passed; the detector returned `[]`.
`DESIGN.md` remains unchanged.

Web and UI lint/type checks, formatting, and diff checks passed. The temporary
verification script was removed.
