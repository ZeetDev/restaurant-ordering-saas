---
name: Restaurant Ordering SaaS
description: Material 3 Expressive for calm guest ordering and clear restaurant operations.
colors:
  primary: "#6750a4"
  on-primary: "#ffffff"
  primary-container: "#eaddff"
  on-primary-container: "#4f378b"
  secondary: "#625b71"
  secondary-container: "#e8def8"
  on-secondary-container: "#4a4458"
  tertiary: "#7d5260"
  tertiary-container: "#ffd8e4"
  on-tertiary-container: "#633b48"
  surface: "#fef7ff"
  surface-container-lowest: "#ffffff"
  surface-container-low: "#f7f2fa"
  surface-container: "#f3edf7"
  surface-container-high: "#ece6f0"
  surface-container-highest: "#e6e0e9"
  on-surface: "#1d1b20"
  on-surface-variant: "#49454f"
  outline: "#79747e"
  outline-variant: "#cac4d0"
  inverse-surface: "#322f35"
  inverse-on-surface: "#f5eff7"
  error: "#b3261e"
  on-error: "#ffffff"
  error-container: "#f9dedc"
  on-error-container: "#8c1d18"
  success: "#146c2e"
  success-ink: "#0a531f"
  success-soft: "#d5f5d6"
  warning: "#795900"
  warning-ink: "#604600"
  warning-soft: "#ffdfa0"
  dark-primary: "#d0bcff"
  dark-on-primary: "#381e72"
  dark-primary-container: "#4f378b"
  dark-on-primary-container: "#eaddff"
  dark-secondary: "#ccc2dc"
  dark-secondary-container: "#4a4458"
  dark-on-secondary-container: "#e8def8"
  dark-tertiary: "#efb8c8"
  dark-tertiary-container: "#633b48"
  dark-on-tertiary-container: "#ffd8e4"
  dark-surface: "#141218"
  dark-surface-container-lowest: "#0f0d13"
  dark-surface-container-low: "#1d1b20"
  dark-surface-container: "#211f26"
  dark-surface-container-high: "#2b2930"
  dark-surface-container-highest: "#36343b"
  dark-on-surface: "#e6e0e9"
  dark-on-surface-variant: "#cac4d0"
  dark-outline: "#938f99"
  dark-outline-variant: "#49454f"
  dark-error: "#f2b8b5"
  dark-on-error: "#601410"
  dark-error-container: "#8c1d18"
  dark-on-error-container: "#f9dedc"
  dark-success: "#90d99b"
  dark-success-ink: "#b7f1bd"
  dark-success-soft: "#0a3d1a"
  dark-warning: "#f5c45b"
  dark-warning-ink: "#ffdfa0"
  dark-warning-soft: "#493500"
typography:
  display:
    fontFamily: '"Roboto Flex Variable", Roboto, "Noto Sans JP", system-ui, sans-serif'
    fontSize: "3.5625rem"
    fontWeight: 400
    lineHeight: "4rem"
    letterSpacing: "-0.0125rem"
  headline:
    fontFamily: '"Roboto Flex Variable", Roboto, "Noto Sans JP", system-ui, sans-serif'
    fontSize: "2rem"
    fontWeight: 400
    lineHeight: "2.5rem"
    letterSpacing: "0rem"
  title:
    fontFamily: '"Roboto Flex Variable", Roboto, "Noto Sans JP", system-ui, sans-serif'
    fontSize: "1.375rem"
    fontWeight: 400
    lineHeight: "1.75rem"
    letterSpacing: "0rem"
  body:
    fontFamily: '"Roboto Flex Variable", Roboto, "Noto Sans JP", system-ui, sans-serif'
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: "1.25rem"
    letterSpacing: "0.0125rem"
  label:
    fontFamily: '"Roboto Flex Variable", Roboto, "Noto Sans JP", system-ui, sans-serif'
    fontSize: "0.875rem"
    fontWeight: 500
    lineHeight: "1.25rem"
    letterSpacing: "0.00625rem"
  caption:
    fontFamily: '"Roboto Flex Variable", Roboto, "Noto Sans JP", system-ui, sans-serif'
    fontSize: "0.75rem"
    fontWeight: 400
    lineHeight: "1rem"
    letterSpacing: "0.025rem"
  mono:
    fontFamily: '"JetBrains Mono Variable", ui-monospace, "Cascadia Code", monospace'
rounded:
  none: "0px"
  xs: "calc(4px * var(--md-sys-shape-scale))"
  sm: "calc(8px * var(--md-sys-shape-scale))"
  md: "calc(12px * var(--md-sys-shape-scale))"
  lg: "calc(16px * var(--md-sys-shape-scale))"
  xl: "calc(20px * var(--md-sys-shape-scale))"
  2xl: "calc(28px * var(--md-sys-shape-scale))"
  3xl: "calc(32px * var(--md-sys-shape-scale))"
  4xl: "calc(48px * var(--md-sys-shape-scale))"
  full: "9999px"
spacing:
  xs: "0.25rem"
  sm: "0.5rem"
  md: "0.75rem"
  lg: "1rem"
  xl: "1.5rem"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.label}"
    height: "3rem"
    padding: "0 1.5rem"
  button-secondary:
    backgroundColor: "{colors.secondary-container}"
    textColor: "{colors.on-secondary-container}"
    typography: "{typography.label}"
    height: "3rem"
    padding: "0 1.5rem"
  button-outline:
    backgroundColor: "transparent"
    textColor: "{colors.on-surface-variant}"
    typography: "{typography.label}"
    height: "3rem"
    padding: "0 1.5rem"
  input-outlined:
    backgroundColor: "transparent"
    textColor: "{colors.on-surface}"
    rounded: "{rounded.xs}"
    height: "3.5rem"
    padding: "0.5rem 1rem"
  card-filled:
    backgroundColor: "{colors.surface-container-highest}"
    textColor: "{colors.on-surface}"
    rounded: "{rounded.md}"
    padding: "1rem"
  chip-selected:
    backgroundColor: "{colors.secondary-container}"
    textColor: "{colors.on-secondary-container}"
    typography: "{typography.label}"
    rounded: "{rounded.sm}"
    height: "2rem"
    padding: "0 1rem"
  navigation-bar:
    backgroundColor: "{colors.surface-container}"
    textColor: "{colors.on-surface}"
    height: "4rem"
---

# Design System: Restaurant Ordering SaaS

## Overview

**Creative North Star: "Material 3 Expressive"**

The interface uses shadcn M3E as its shared visual system: tonal surfaces, clear color roles, Roboto Flex typography, shaped controls, state layers, and purposeful spring motion. Guest ordering stays calm and food-first; staff screens use the same vocabulary with enough density for busy service.

This is the user-authorized replacement of the previous theme across the application. New surfaces extend the shared M3E implementation in `@workspace/ui`. Product behavior, accessibility, preview safety, and role boundaries remain governed by `AGENTS.md`, `PRODUCT.md`, and `CUSTOMER_ORDERING_UI.md`.

**Key Characteristics:**

- One semantic color system for light, dark, and selectable seed colors.
- Rounded forms with deliberate differences between buttons, cards, fields, and chips.
- Readable hierarchy, visible focus, and comfortable product touch targets.
- Motion that explains interaction and respects reduced-motion preferences.

Extracted from source on 2026-11-14. This document records implementation tokens and contracts; it does not claim that every route, viewport, or component has passed visual or accessibility verification. Source files remain authoritative when runtime theme values change.

## Colors

The default is the official M3 Expressive purple baseline. The frontmatter records its light values and explicit dark counterparts, plus the product's operational success and warning colors. Use live semantic CSS variables in application code rather than copying snapshot hex values.

### Primary

Primary purple carries filled actions, selected emphasis, and focus within fields. Primary-container and on-primary-container form a paired tonal treatment. The shadcn primary roles and restaurant compatibility aliases resolve to the same M3 roles.

### Secondary

Secondary and its container support tonal actions, selection indicators, and focus outlines. Use on-secondary-container text on the secondary-container surface. Selection remains identifiable through a check, indicator, filled control, or explicit label.

Secondary itself remains the native Material role, paired with on-secondary. A soft selected surface uses secondary-container/on-secondary-container; do not reinterpret secondary as a muted container color.

### Tertiary

Tertiary and its container provide a complementary accent when a component needs it. They belong to the generated scheme; do not restore a separate fixed accent palette for a feature.

### Neutral

Surface is the page background. Surface-container-low is the shared card semantic background; the M3 filled card variant explicitly uses surface-container-highest. Popovers use surface-container. On-surface is primary text, on-surface-variant is supporting text, outline is a field edge, and outline-variant is a softer divider or container edge. Inverse roles support inverse surfaces and the product ink button variant.

Error uses Material's paired error/on-error and error-container/on-error-container roles. Success and warning use supplemental restaurant roles in `globals.css`, with distinct light and dark values. Informational restaurant aliases follow primary and primary-container.

**The Paired Roles Rule.** Choose a surface and its matching on-color together. Status and unseen activity always include readable text or an accessible label; color alone never carries meaning.

Appearance mode is owned by `next-themes` under `restaurant-color-mode`, with system mode as the default. The existing `restaurant-color-theme` selection drives `M3ThemeProvider` with `persist={false}`. The legacy stored ID `achromatic` now selects the purple baseline; other supported color IDs generate tonal-spot schemes. This preserves stored preferences without a second M3 persistence store. Shape scale is 1 and motion is expressive in the app's color mapping.

## Typography

**Display and Body Font:** Roboto Flex Variable, followed by Roboto, Noto Sans JP, system-ui, and sans-serif.

**Mono Font:** JetBrains Mono Variable, followed by ui-monospace, Cascadia Code, and monospace. Both variable font packages are imported locally through `globals.css`.

Use the M3 type role that matches the content. The frontmatter records display-large, headline-large, title-large, body-medium, label-large, and body-small as representative roles. `m3e.css` supplies the complete large/medium/small scale and emphasized variants. Use emphasis to establish hierarchy instead of a blanket semibold treatment.

Product compatibility names resolve as follows: display to headline-large, title to headline-small, heading to title-large, body to body-medium, label to label-large, and caption to body-small. These aliases preserve existing call sites; they do not redefine the M3 roles. New components may use M3 names directly.

Keep body content at 14 px or larger and captions at 12 px or larger. The upstream 11 px label-small token exists but is below the product's interface minimum. Use sentence case and tabular numerals for prices, counts, times, and identifiers. Keep long prose near 65 characters per line where practical, and let decision-critical item names wrap.

Use the shared SlidingNumber component for any changing visible numeric value, with a static screen-reader-readable value alongside the animation.

## Layout

Use a 4 px base rhythm, combining related controls with 8, 12, 16, and 24 px gaps as appropriate. Guest page gutters remain 20 px on phones and 24 px on tablets, with 16 px permitted at narrow widths. These are product layout constraints, independent of the theme change.

Guest screens start at 390 px and use a single primary column on phones. Above 820 px, retain the centered `width: 100%; max-width: 820px` tablet shell. Wider screens show a quiet surrounding preview area. Respect safe-area insets, use dynamic viewport height where needed, and reserve space for sticky controls. See the complete guest viewport matrix in `CUSTOMER_ORDERING_UI.md`.

Staff desktop navigation can remain persistent and collapses below 1024 px. Dense tables become stacked records or scroll inside a labeled region; never shrink essential text to fit. Navigation surfaces follow M3 sidebar/surface roles in the current mode rather than a fixed dark-sidebar identity.

**The Product Target Rule.** Interactive product targets are at least 44 by 44 px. An upstream component's compact visual size does not waive this requirement; enlarge its hit area or choose a larger size before use in the product.

The product height scale remains 40/44/48/52/56 px, implemented in rem as `--height-xs/sm/md/lg/xl`. Product buttons default to 48 px, with 56 px available for checkout and primary submission. The 40 px option requires an adequate surrounding hit area when used interactively. Upstream M3E sizes remain available through explicit M3E component imports and are not the product wrapper size scale.

## Elevation & Depth

Use tonal surface steps to establish ordinary grouping and the M3 elevation scale when a component floats or responds to interaction. Filled cards start flat; elevated cards start at elevation 1. Filled and tonal buttons rise to elevation 1 on hover; elevated buttons move from elevation 1 to 2. Popovers, dialogs, sheets, and navigation use their shared component treatments. Avoid arbitrary ambient glows or decorative depth.

Exact elevation-0 through elevation-5 shadow values are in `m3e.css` and `.impeccable/design.json`. The customer navigation shadow aliases elevation 2. Focus is separate from elevation: shared M3 focus rings use a secondary outline (3 px) with an outside offset (2 px), or an inset variant for clipped controls. Fields use their primary focus stroke without layout shift.

## Shapes

The M3 corner scale is 0/4/8/12/16/20/28/32/48 px at shape scale 1, plus a full radius. The frontmatter retains source scale expressions so shape scaling is explicit. The compatibility control radius maps to full, card and inset map to medium, and hero maps to extra-large.

Component shapes have distinct roles: M3 cards use medium corners, outlined inputs use extra-small corners, filled inputs use extra-small top corners, and chips use small corners. Textareas reuse the input variant shape. Round and square buttons, pressed-state corner changes, and expressive component shapes come from the shared library. Do not impose one radius on every component.

## Components

### Buttons

Use `@workspace/ui/components/button` for existing product actions. It wraps the M3 button while preserving product sizes, variant names, and processing behavior. Primary/default maps to filled; secondary maps to the secondary tonal container; outline, ghost, destructive, and link retain M3 state treatments. The ink variant uses inverse roles. Explicit M3E imports expose additional filled, tonal, elevated, tertiary, and shape options when needed.

Buttons include state layers, press ripple, shape transitions, visible focus, and disabled states. During processing the product wrapper disables interaction, sets `aria-busy`, preserves the original content's width, and shows loading text or an accessible icon-button label. These safeguards remain required for submissions and payment actions.

### Inputs / Fields

The shared input is the M3 outlined field by default: a 56 px height, extra-small corners, an outline edge, and a primary inset focus stroke. A filled variant uses surface-container-highest and an active underline. The compact 40 px input is available but must satisfy the product target rule where interactive. Textareas share field styling, grow with content, and start at 96 px minimum height.

Labels remain visible and associated with controls. Existing external labels are supported; M3 TextField also provides floating labels that remain present when focused or populated. Associate supporting and error text through `aria-describedby`, use `aria-invalid` for validation, and preserve entered values after recoverable errors.

### Chips

M3 chips use an outline or a low elevated surface, small corners, and label-large text. Filter chips use secondary-container when selected and display a check. The upstream 32/40/56 px visual sizes are available; customer interactions still need a 44 px target. Do not convert an operational count into an unseen count.

### Cards / Containers

Cards offer filled, elevated, and outlined variants with medium corners. Their default internal rhythm is 16 px, with 12 px small and 24 px large options. Interactive cards use shared state layers, focus rings, and ripples. Use a boundary when it communicates a useful group; keep food images as real local assets with stable dimensions.

### Navigation and Tabs

The library supplies M3 navigation bars and rails with secondary-container indicators and explicit active state. Keep native link semantics for route navigation. The product's guest bottom navigation remains inside its mobile/tablet shell; staff navigation retains role-specific destinations and drawer behavior.

The product tabs wrapper defaults to segmented tabs and supports primary, secondary, and line variants. Base UI manages keyboard behavior and the measured indicator; M3 spatial motion moves the indicator. Preserve horizontal scrolling and readable labels for long tab sets.

Tab triggers inherit the list size and may override it individually. The product minimums are 44 px for xs/sm, 48 px for the default md, 52 px for lg, and 56 px for xl.

### Motion and Feedback

M3 separates spatial motion from effects. In the default expressive scheme, fast/default/slow spatial durations are 360/440/600 ms and effects durations are 150/240/330 ms. Use shared spring utilities and component implementations, including deliberate shape transitions; do not replace them with a second blanket timing scale. Effects and pressed shape feedback avoid decorative bouncing. Reduced-motion preferences are respected by shared CSS and the app's Motion configuration.

Sidebar expansion uses the default spatial spring. Existing duration-fast, duration-quick, and ease-smooth-out compatibility names resolve to M3 default effects, fast effects, and emphasized-decelerate easing respectively.

Page loading uses content-shaped skeletons. Local action progress can use the shared loading treatment. Expected validation and action errors stay near their source; dedicated guest feedback and visit screens remain dedicated screens. Rendering a success appearance does not authorize or prove an operational success.

### Unseen Activity

Use the existing `ActivityProvider`, `ActivityBadge`, `ActivityRecord`, `useActivity`, `useActivityAcknowledgement`, and `useActivityOpened` system. The red dot plus visible New label means unseen information, independently of Ready/Open/Completed status or workload. Numeric unseen values use `SlidingNumber` with a static screen-reader value.

Opening or explicitly activating the relevant item acknowledges its current snapshot. Hover, focus alone, scrolling, elapsed time, rerenders, or later arrivals on an open page must not clear it. Keep stable event/revision IDs, audience isolation, persistence, and preview/live separation as specified in `AGENTS.md`; the M3 notification primitive does not replace this activity store or acknowledgement contract.

## Do's and Don'ts

### Do:

- **Do** use live M3 semantic roles and shared components for every new surface.
- **Do** preserve the 820 px guest shell, safe areas, readable type, and 44 px interaction targets.
- **Do** pair status colors with labels or icons and retain visible keyboard focus.
- **Do** preserve processing locks, recovery, dedicated feedback screens, and unseen-activity acknowledgement.
- **Do** keep static fixtures under `apps/web/data/static/` and verify previews without sending real operations.

### Don't:

- **Don't** reintroduce a separate feature palette, font system, radius scale, or motion scale.
- **Don't** assume upstream compact component sizes satisfy the product's accessibility requirements.
- **Don't** treat a theme choice, animation, client timer, or URL override as proof of order, bill, visit, or payment success.
- **Don't** equate viewing activity with accepting an order, completing a request, or settling a bill.
- **Don't** claim route, viewport, contrast, or accessibility verification from token extraction alone.
