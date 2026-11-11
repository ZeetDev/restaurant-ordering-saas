# Admin shell

The `/admin` workspace provides the shared sidebar, header and footer for the
Restaurant Admin flow. Dashboard, Menu Management and Create / Edit Menu Item are
functional browser-local design previews; the remaining Admin destinations retain
explicit section previews. See [Admin foundation](admin-foundation.md) for those
screens, catalog behavior, recovery and current validation evidence.

Penpot's `04 · Restaurant Admin` supplies the navigation and context, while
[PRODUCT.md](../PRODUCT.md) and [DESIGN.md](../DESIGN.md) remain the product and
visual authority.

## Design inheritance

The shell extends the existing staff interface without introducing a visual world,
tokens or raster assets. Global `DESIGN.md` and `.impeccable/design.json` are
unchanged by this extension.

- `StaffAppShell` supplies the stationary sidebar, sticky header, growing main
  content and footer layout. The 17.5rem sidebar width and 1024px navigation
  breakpoint match the existing Floor Staff shell.
- The sidebar uses the shared semantic sidebar colors, pill selections, DM Sans,
  card radii and control heights from `@workspace/ui`. Its dark sidebar treatment
  follows `DESIGN.md`; header, content and footer follow the selected theme.
- `StaffHeader`, `AppFooter`, `Button`, `Badge`, `Surface` and `NavigationDrawer`
  provide the established component behavior. Admin does not create parallel
  primitives. Sidebar resizing and drawer motion remain shared behavior.
- Active destinations use semantic links with `aria-current="page"`, a filled
  selection, heavier label and checkmark. The checkmark indicates the current
  page. Separate red New markers aggregate shared unseen activity for Dashboard,
  Menu, Orders and Payments. They do not replace workload or workflow statuses.

## Implemented behavior

Reusable sample context and page metadata live in
`apps/web/data/static/admin.ts`: Spice Garden, Main Outlet, and Aarav Patel
with the Owner role. The owner identity links to Admin settings.

The eight navigation destinations are Dashboard (`/admin`), Menu (`/admin/menu`),
Tables & QR (`/admin/tables`), Staff & access (`/admin/staff`), Orders & history
(`/admin/orders`), Payments (`/admin/payments`), Restaurant setup (`/admin/setup`)
and Settings (`/admin/settings`). The legacy `/admin/reports` route redirects to
Payments. Unknown section routes use the route's not-found behavior.

The header title and description follow the current section. Outlet and role
remain visible alongside `StaffClock`. That shared clock shows browser-local
time, animates hour and minute changes through `SlidingNumber`, and provides a
static screen-reader value. Its initial placeholder is independent of the server
timezone. The footer identifies the restaurant and outlet and states
“Design preview · No live operations”.

At desktop widths (1024px and above), a labeled control hides or restores the
sidebar and exposes its expanded state. Below 1024px, the navigation trigger opens
the shared dialog drawer. Choosing a destination closes it; moving to desktop
also closes an open drawer. The sidebar accounts for device safe areas and can
scroll independently. Content gutters begin at 20px and grow at wider breakpoints.

The shell includes a skip link, a main content target, a labeled navigation region,
visible keyboard focus and one page-level heading from the shared header.
Navigation rows use the shared 48px control minimum; icon controls use shared
touch-friendly buttons. Drawer dialog behavior comes from the shared Base UI
implementation.

The Dashboard and Menu routes render their implemented screens, and item routes
use Create/Edit titles while keeping Menu selected. `AdminPreviewProvider` keeps
unfinished editor forms and filters across navigation within Admin and supplies
the role-scoped activity audience. Saved drafts and published catalog changes use
the [shared restaurant preview](shared-restaurant-preview.md).

The remaining section bodies explain their future purpose and provide navigation
back to Dashboard. Their accounts, orders, settings and payments are not presented
as loaded management operations. No backend commands or live authentication are
introduced.

## Files

`apps/web/components/admin/` owns `AdminShell`, `AdminSidebar`, `AdminHeader`,
`AdminFooter`, `AdminSectionPreview` and `AdminPreviewProvider`, alongside the
implemented foundation screens. The layout and pages under
`apps/web/app/(staff)/admin/` compose those components. Later section designs should
replace their preview body while preserving the shared shell and route metadata.

## Validation evidence

The original shell increment passed web typecheck, targeted Admin and
shared-clock lint, and format checks after the clock correction. Its route checks
resolved all eight destinations and the legacy reports redirect; rendered pages
had one page heading, navigation region and footer. The shell finish review's
code verdict was **ship** after the shared clock's numeric animation and initial
markup were fixed. The [foundation evidence](admin-foundation.md#validation-evidence)
records the newer screen and catalog checks; this earlier shell verdict does not
approve the newer screens.

The shell baseline observed the drawer opening and closing with Escape at 960px
and sidebar collapse at 1920px. No screenshots were persisted for that increment.
It did not establish complete viewport, keyboard, theme or visual approval. Newer
screen captures and their limits are recorded in the foundation document.

The shell baseline's separate UI-package typecheck was blocked by existing
relative-import and implicit-any errors in `amount-breakdown-chart.tsx`. The
foundation evidence above covers the web check and scoped lint; it does not claim
a passing repository-wide gate.
