---
version: 1
slug: "apps-web-components-admin-admin-setup-editors-tsx"
primary_target: "apps/web/components/admin/admin-setup-editors.tsx"
related_targets:
  [
    "apps/web/components/admin/admin-categories.tsx",
    "apps/web/components/admin/admin-settings-overview.tsx",
    "apps/web/components/admin/admin-launch-checklist.tsx",
  ]
---

# Remaining Admin setup screens

Scope: Category Setup (02A), Restaurant Profile (13), Ordering & Visit Rules (14), Notifications & Devices (15), Settings Overview (16), Go-live Checklist (17), and their existing setup navigation. Operate mode; extend the established Admin world. Exact Penpot contents cannot currently be checked because the plugin is disconnected.

## Direction contract

THESIS: Complete Admin configuration and wayfinding while making the boundary between a reviewed design proposal and live restaurant readiness unmistakable.

OWN-WORLD: Inherit DESIGN.md, shared controls/surfaces, semantic themes, DM Sans, pill fields and deliberate mobile stacking. Preserve the existing role workflows and restaurant identity.

STORY: Edit and review profile, category layout, visit policy and alert proposals; open the correct settings section; work through revision-aware preview checks and see the remaining live requirements.

FIRST VIEWPORT: Editors pair labeled fields and save controls with a concrete preview or workflow summary. Settings is a grouped link directory. The checklist is a readable sequence of review rows with direct setup links, followed by explicit live blockers. Mobile puts form actions and records in one column with 44px targets.

FORM: Code-led extension of the requested Admin flow; no seed key. Saved proposals are browser-local design drafts, not new operational policy. Category drafts do not rewrite the published catalog. Checklist checks bind to current content revisions; completion never enables live ordering. Missing Penpot and viewport evidence remains disclosed.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

Exit: all known remaining screens connected, draft/review persistence and recovery, focused tests, typecheck/lint, bounded source review and documentation; global design files unchanged.

## Completion evidence

Connected the six known remaining screens and setup hub at
`/admin/menu/categories`, `/admin/setup/profile`, `/admin/setup/ordering`,
`/admin/settings/notifications`, `/admin/settings`, `/admin/setup/checklist` and
`/admin/setup`. Exact current Penpot inventory and contents remain unverified
because the plugin is disconnected.

Configuration proposals use shared, revision-checked browser-journal commands;
unsaved forms survive Admin navigation and participate in unload protection.
Stale saves and action errors preserve work; loading the saved version requires
confirmation. Category proposals leave published categories and item assignments
unchanged. Profile and policy drafts do not change restaurant identity or active
role workflows. Alert samples require a click; Test sound uses local Web Audio.
Station links are previews, with no claimed hardware connection.

The seven-row checklist records manual review of saved content revisions. Relevant
changes reopen checks, unsaved forms block completion, and a confirmed unchanged
signature records an idempotent current completion result. Row New markers remain
separate from Reviewed; destination openings acknowledge only loaded content.
Completion never enables live ordering and retains the explicit server,
authorization, payment, recovery, privacy, QR, hardware and visual requirements.

Final recorded gates: 163 tests passed (Admin 72, including 16 configuration;
shared preview 31; activity 14; Floor 5; Cashier 25; Kitchen 16), plus web typecheck,
scoped lint, Prettier and `git diff --check`. All seven routes returned HTTP 200,
one `h1` and no server 500. The detector ran once and returned `[]`. The bounded
source review marked both findings resolved: checklist row activity/loaded-view
acknowledgement and category field errors/ARIA/focus recovery.

Rendered verdict: **recapture**. Browser host and native capture pipe were
unavailable; no current actual 390px/1440px capture matrix or rendered approval
exists for this increment. Desktop/mobile interaction, keyboard, theme, dialog
and error-state visual checks remain outstanding. No new raster assets shipped;
global `DESIGN.md` and `.impeccable/design.json` are unchanged. See
[Admin configuration preview completion](../../../../docs/admin-completion.md)
for the scope and production-readiness boundary.
