---
version: 1
slug: "apps-web-components-admin-admin-table-editor-tsx"
primary_target: "apps/web/components/admin/admin-table-editor.tsx"
related_targets:
  ["apps/web/components/admin/admin-staff.tsx", "apps/web/components/admin/admin-staff-editor.tsx"]
---

# Admin table setup and staff access

Scope: Penpot Admin 07 Table Setup & QR Print, 08 Staff & Access, 09 Add / Edit Staff. Operate mode; owner configuring the restaurant between services. Extend the established Admin shell and semantic light/dark themes.

## Direction contract

THESIS: Review physical table configuration and individual staff responsibilities before saving to the shared design preview. Preserve every active visit and payment.

OWN-WORLD: Inherit DESIGN.md and shared Admin controls, DM Sans, pill inputs, flat surfaces and readable statuses. No new identity or static imagery.

STORY: Open a table, edit its display details and enabled state without changing QR identity, select codes to print; search staff, inspect role boundaries, add or edit an individual preview account.

FIRST VIEWPORT: Table setup pairs a labeled form with QR download/print controls. Staff pairs a searchable directory with a compact role guide. The staff editor pairs account fields and primary save with the selected role's access summary. Mobile stacks these in task order with 44px targets.

FORM: User-pinned Penpot compositions, code-led extension; no seed key because the scope and established design are specified. Confirm destructive configuration changes, retain unfinished forms, reject stale saves and expose recovery. Setup/reset actions explicitly preview requests and send no messages or credentials.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

Exit: three connected screens, focused state/replay tests, typecheck, lint, bounded rendered checks, finish review and documentation. Preserve global design files and disclose unavailable visual evidence.

## Completion evidence

Implemented the connected table editor, selected A4 QR printing, Staff & Access
directory and staff editor. Permanent QR identity survives rename, disable,
removal and restoration. Removal guards operational work; restoration respects
capacity and preserves unfinished edits. Six synthetic individual accounts have
primary-role guidance, contact uniqueness, current/last Owner protection and
preview-only setup requests. No authentication, credentials or messages are
created. Saved commands replay through the shared restaurant preview; stale
actions preserve work and cannot acknowledge newer activity.

Final implementation gates: 134 passing tests (Admin 43, restaurant preview 31,
activity 14, Floor orders 5, Cashier 25, Kitchen 16), web typecheck, scoped ESLint,
Prettier and `git diff --check`. Seven checked routes returned HTTP 200 with one
`h1`. The detector ran once and returned `[]`. Independent source review marked
all three findings RESOLVED: restore capacity, restored form loss and failed stale
actions acknowledging new activity. This documentation pass does not rerun the
detector or application gates.

Rendered verdict: **RECAPTURE**, without whole-surface approval. No valid
1440px/390px or actual-viewport captures establish these screens. The browser host
was unavailable and native CUA state/geometry controls failed; the continuation's
inventory retry found both the browser host and native pipe unavailable. Full visual,
keyboard and print signoff remain outstanding.

Documentation: [Admin table setup and staff access](../../../../docs/admin-access.md),
with links from the setup and foundation guides. Global `DESIGN.md` and
`.impeccable/design.json` remain unchanged. No new static raster assets; QR asset
provenance is the runtime `qrcode` encoder and displayed preview URL.
