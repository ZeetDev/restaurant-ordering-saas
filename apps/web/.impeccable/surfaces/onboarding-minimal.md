# Focused owner onboarding

Recorded on 2026-11-28. This is a route-composition record, not a new visual system.
Root `DESIGN.md` and `PRODUCT.md` remain authoritative. Existing modifications to
`DESIGN.md` and `.impeccable/design.json` were preserved.

## Direction and scope

THESIS: Give the owner one setup task at a time, with compact progress and an obvious
next action.

OWN-WORLD: Inherit Google Material 3 Expressive, Maple Mono, semantic light/dark
roles, native controls and shared feedback. No new palette, token scale or control
identity is established.

STORY: Restaurant → Contact → Menu → Tables & QR → Service → Payments & billing →
Team → Test your setup → Review. The nine-step vocabulary comes from
`apps/web/data/static/manual-setup.ts`.

FIRST VIEWPORT: Product header with Save & exit, compact setup identity and All
steps action, completion progress, current step number, headline and focused task.
Previous/Next actions follow the task in normal document flow. Shared appearance
and haptics preferences sit quietly below it.

FORM: Flat, single-column onboarding content in the shared `PageContainer`
`size="md"` (48rem). The preference footer uses the same measure. The header uses
the default shared container. Existing responsive gutters and safe-area handling
remain owned by the shared layout; controls retain native sizing and variants.

## Implemented composition

- `owner-onboarding-shell.tsx` owns the shared header, main content, navigation and
  preferences footer. It focuses the step heading and returns to the top when a
  step changes.
- The native flat `Progress` reflects completed steps. The separately labelled
  current step uses `SetupValue`; progress does not imply server completion.
- All steps opens a native left `Sheet` containing `SidebarMenu` controls. The
  current step has `aria-current="step"`; previous or completed steps can be
  revisited while unreached steps remain disabled.
- The inline action row uses a native text Previous button and a native filled
  `size="md"` next action. Form submission, validation and action locking stay with
  their existing owners. Save & exit remains in the header.
- `AuthPreferences` reuses shared theme and haptics behavior and their persisted
  preferences. No route-specific preference store or substitute controls are added.
- `ManualTeamSettings` uses a compact, unboxed optional empty state with a Material
  group icon, direct copy and outlined Add person action. Added people retain
  editable fields, role selection, removal, limits, errors and focus behavior.
- `manual-setup-onboarding.tsx` retains drafts, preview transitions, test-order
  boundaries and validation. This composition change does not establish live
  account, invitation, ordering, payment or restaurant readiness.

## Evidence and finish disposition

Implementation verification supplied by the implementation pass: 41 owner tests
passed; TypeScript, scoped lint and Prettier passed; the design detector returned
`[]`. This documentation comparison did not rerun those checks.

Dark desktop and mobile output was observed during implementation. The final mobile
screenshot predates the last compact team empty-state change. Light-theme and real
phone checks remain unverified, including real tactile feedback. Visual disposition:
**recapture**, not a rendered pass. Source checks and observations do not establish
the complete theme, viewport, keyboard or assistive-technology matrix.

## Historical drift

`owner-entry-and-onboarding.md` records a 2026-11-11 surface with sage actions, warm
neutrals, DM Sans and an earlier setup sequence. These are historical claims, not
current visual authority. Its stale identity and sequence are reported without
rewriting that file or promoting them into the current system.
