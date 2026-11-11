---
version: 1
slug: "apps-web-components-admin-admin-shell-tsx"
primary_target: "apps/web/components/admin/admin-shell.tsx"
related_targets:
  [
    "apps/web/app/(staff)/admin/layout.tsx",
    "apps/web/components/admin/admin-sidebar.tsx",
    "apps/web/components/admin/admin-header.tsx",
    "apps/web/components/admin/admin-footer.tsx",
  ]
---

# Admin shell

Scope: the shared `/admin` page shell only. Mode: Operate. Extend the existing staff visual system and Penpot's `04 · Restaurant Admin`. The user explicitly requested proceeding with sidebar, header and footer; dashboard operations remain a later task.

## Direction contract

THESIS: Restaurant owners can find each management section immediately, with consistent restaurant, outlet and role context. No invented operational statistics or alerts in this shell increment.

OWN-WORLD: Inherit DESIGN.md and @workspace/ui: DM Sans, dark sage sidebar, warm neutral content, pill controls, restrained borders and accessible labels. No new visual system or bitmap assets.

STORY: Identify Spice Garden and Main Outlet, choose a management section, keep orientation through the page heading and active navigation. Static section previews explain what belongs there.

FIRST VIEWPORT: A 17.5rem desktop sidebar contains brand, outlet context, eight navigation links and owner identity. A sticky light header contains the page title, description, outlet, Owner role and clock. A compact footer sits below the growing content area. Below 1024px a labeled trigger opens the shared navigation drawer.

FORM: Precisely scoped extension using the established staff shell and Penpot navigation. No concept seed required for this narrow, specified request. Desktop collapse and mobile drawer are the purposeful interactions.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

Exit: all navigation routes resolve, header/active states match, controls are keyboard accessible, type/lint/format checks pass. Browser capture depends on the available local browser host; report unavailable verification explicitly.

## Completion evidence · 2026-11-09

Implemented the shell and eight explicit section previews. The legacy reports
route redirects to Payments. This remains an established-world extension of
`StaffAppShell`, `StaffHeader`, `AppFooter`, shared navigation and theme tokens;
global `DESIGN.md` and `.impeccable/design.json` were preserved. No new tokens,
rasters, dashboard operations or backend/store mutations were introduced.

The finish code review returned **ship** after the shared clock was corrected to
use `SlidingNumber` with static accessible time and timezone-independent initial
markup. Final web typecheck, targeted Admin/shared-clock lint and format checks
passed after that correction, alongside route/landmark checks and detector `[]`. The independent
UI-package typecheck still reports existing errors in the unchanged
`amount-breakdown-chart.tsx`.

Browser fallback observed drawer open/Escape at 960px and desktop sidebar collapse
at 1920px. No captures were persisted. The full 390px mobile matrix and exact
light-theme screenshot were unavailable; full visual approval is not claimed.
Scope, inheritance and evidence limits are documented in
`docs/admin-shell.md` at the repository root.
