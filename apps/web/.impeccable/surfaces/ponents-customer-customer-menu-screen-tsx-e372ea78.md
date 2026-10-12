---
version: 1
slug: "ponents-customer-customer-menu-screen-tsx-e372ea78"
primary_target: "apps/web/components/customer/customer-menu-screen.tsx"
related_targets: ["packages/ui/src/components/app-shell.tsx", "packages/ui/src/styles/globals.css"]
---

# Customer menu

Scope: `/r/[restaurantSlug]` menu discovery. Mode: Operate.

## Direction contract

THESIS: Give dishes room to breathe through a consistent text, photograph, and action grid.

OWN-WORLD: Preserve DM Sans, theme selection, warm neutrals, sage defaults, 20 px cards, and fully rounded controls. Borders define cards; a single shallow shadow separates the bottom navigation.

STORY: Guests identify their table, search or select a category, read a dish, and add it. Quantity and cart feedback remain immediate.

FIRST VIEWPORT: Compact identity header; 24 px introduction; 48 px search; horizontally scrollable categories; section heading; cards with text on the left and 96 px photographs on the right. Dietary information and a separate price/action row span each card. Tablet cards use larger photographs above content. Flat bottom navigation anchors the flow.

FORM: Targeted refinement of the established menu, directly specified by the user's spacing and shadow request; no visual-world seed required. The signature interaction is Add becoming a quantity control, with calm 200 ms feedback and reduced-motion support.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

## Refinement documentation — 2026-10-12

This is an extension of the established customer system, not a replacement world. `PRODUCT.md`, `DESIGN.md`, and `CUSTOMER_ORDERING_UI.md` were compared with the menu screen, shared customer shell, shared Button, global CSS, and menu data.

- Palette: warm tinted neutrals and sage remain the customer default; explicit color selections and light/dark modes use the same semantic roles. The dark mobile capture demonstrates an amber selection, not a new default.
- Type: DM Sans and the existing 32/38, 24/30, 18/24, 14/21, 14/19, and 12/18 ramp remain intact. Routine menu hierarchy uses title and heading roles; prices and quantities use tabular numerals.
- Layout: phone cards use a 16 px inset and gap, a 96 px photograph, and a full-width metadata/action group. Tablet cards place photography above content with a 20 px content inset. The shell remains capped at 820 px on desktop.
- Shape: cards remain 20 px; buttons, category controls, search fields, quantity controls, and navigation selections use the shared fully rounded style. The 14 px inset token is reserved for photography and non-interactive inset surfaces. The temporary Button shape override was removed following the user's global theme correction.
- Depth and feedback: borders define flat menu cards; only bottom navigation uses the shallow customer shadow. Add becomes quantity controls, with existing 200 ms feedback, visible focus, and reduced-motion handling.

Evidence: `.impeccable/review/validation.json` records light/dark viewport checks at 360, 390, 430, 528, 768, 820, and 1440 px, with no horizontal document overflow, broken food images, or undersized measured targets. The light mobile, dark mobile, light tablet, and light desktop captures confirm the composition and restrained hierarchy. Final 200 percent zoom recaptures show complete names and descriptions above separate photographs; post-capture checks record `overlap: false` and `uncovered: true` in both themes, confirming no text/photo overlap and final-card clearance. Populated empty-result recaptures show one search-clear control, and focus captures show the visible ring in both themes.

Finish: the independent reviewer returned **ship** for the two scored corrections (text/photo overlap at 200 percent and duplicate search-clear affordance), with no observed fix-induced regressions. All final build, lint, type, and format checks passed after the corrections. Review evidence is retained separately; this report records system continuity rather than replacing the global design documentation.

Not canonized or repaired: incumbent `DESIGN.md` omits machine-readable frontmatter and the existing optional theme/dark-mode vocabulary; no root design sidecar is present. Six reused local food PNGs have no origin metadata. These pre-existing documentation/provenance gaps remain outside this refinement, and the FINISH sentence above must not be read as evidence that provenance has been supplied. `DESIGN.md` and any design sidecar were not rewritten because this task preserves the established visual system.
