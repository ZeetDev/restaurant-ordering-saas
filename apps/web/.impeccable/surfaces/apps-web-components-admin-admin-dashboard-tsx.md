---
version: 1
slug: "apps-web-components-admin-admin-dashboard-tsx"
primary_target: "apps/web/components/admin/admin-dashboard.tsx"
related_targets:
  [
    "apps/web/components/admin/admin-menu-management.tsx",
    "apps/web/components/admin/admin-menu-editor.tsx",
  ]
---

# Admin foundation screens

Scope: Penpot `04 · Restaurant Admin`, screens 01 Dashboard, 02 Menu Management and 03 Create / Edit Menu Item. Operate mode. Extend the existing Admin shell and staff component system. The owner reviews service, maintains the sample menu and publishes preview changes. Import, category setup and option groups remain future screens.

## Direction contract

THESIS: Put the restaurant's next useful task before analytics. Use one shared preview catalog and service snapshot across roles, preserving accepted order snapshots.

OWN-WORLD: Inherit DESIGN.md, DM Sans, theme tokens, dark staff sidebar, pill controls, flat 20px panels and shared feedback/dialog patterns. Respect the user's theme.

STORY: The owner scans service attention and totals, pauses ordering with confirmation, filters menu records, edits a dish, saves an incomplete draft or publishes a validated preview item. Drafts never alter the customer menu.

FIRST VIEWPORT: Four compact overview metrics lead Dashboard, above a wide operations list and narrower controls. Menu places search and status filters above a category rail and readable records. The editor pairs basic fields and customer preview with image selection and ordering rules, with clear save actions. Mobile stacks these in task order with 44px targets.

FORM: User-pinned Penpot compositions, code-led extension; seed key: not applicable to this precisely specified extension. Improve wireframe overlap and text sizes. Use the existing catalog rather than inconsistent wireframe totals.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

Exit: three functional preview screens, honest future links, role-scoped activity, safe persistence, web typecheck/lint, meaningful catalog regression tests and desktop/mobile browser evidence where available. Preserve global design files.

## Completion evidence

Implemented `/admin`, `/admin/menu`, `/admin/menu/new` and `/admin/menu/[itemId]`
inside the shared Admin shell. The browser-local restaurant catalog serves Admin,
Customer, Floor Staff and Kitchen. Saved drafts stay unpublished; publishing,
availability and stale-draft recovery enforce revisions. Accepted orders preserve
their snapshots, and already-started payments retain saved checkout details.
Import, category setup, file uploads and options/add-ons remain explicit future
work. No backend, authentication or live operation was added.

The screens inherit DM Sans, semantic themes, the staff sidebar, shared controls,
flat panels and shared notices/dialogs. Mobile stacks fields, records and save
actions; the Menu category rail is contained by a zero-minimum grid track. Red
activity uses the shared role-scoped provider and loaded-snapshot openings.
Photo selection reuses the existing local customer catalog; no new raster asset
was added. Global `DESIGN.md` and `.impeccable/design.json` remain unchanged.

Recorded automated evidence: Admin 15, shared restaurant preview 31, activity 14,
Cashier 25, Floor orders 5 and Kitchen menu/preview/queue 16 passing checks (106
total). Admin and shared-preview checks were rerun after the latest model fixes;
other role gates passed before those narrow fixes. The final recheck passed web
typecheck, lint across touched Admin/shared/Customer/Floor files, scoped Prettier
and `git diff --check`, including the final Menu containment patch. The detector
ran once and returned `[]`.

Browser fallback observed 960px and approximately 1920px Dashboard, 960px Menu,
and actual 390px editor and inline-validation states. The 390px Menu was reloaded
and its content fit after the overflow correction. Valid full-page evidence is
[mobile-editor.png](../../../../.impeccable/review/admin/mobile-editor.png) and
[mobile-editor-validation.png](../../../../.impeccable/review/admin/mobile-editor-validation.png),
both 780px wide (390 CSS pixels at DPR 2). Menu and attempted desktop captures
included an off-viewport Speechify extension region and are excluded from QA.

The finish reviewer confirmed all three source findings resolved and requested no
further source fixes. The strict rendered disposition remains **recapture**.
The complete desktop/mobile matrix, full keyboard pass, exact light theme and
rendered visual approval remain outstanding. The browser host was unavailable and
native controls/captures were inconsistent; partial observations do not establish
full visual signoff.

Behavior, implementation boundaries, recovery details and evidence limits are
documented in [Admin foundation](../../../../docs/admin-foundation.md). The
[shell document](../../../../docs/admin-shell.md) now distinguishes implemented
screens from future section previews.
