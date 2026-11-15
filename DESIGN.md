---
name: Restaurant Ordering — native Material 3 Expressive
description: The installed shadcn M3E system without a second product sizing or styling layer.
colors:
  primary: "#6750a4"
  on-primary: "#ffffff"
  primary-container: "#eaddff"
  on-primary-container: "#4f378b"
  secondary-container: "#e8def8"
  on-secondary-container: "#4a4458"
  surface: "#fef7ff"
  on-surface: "#1d1b20"
  on-surface-variant: "#49454f"
  error: "#b3261e"
typography:
  headline-large:
    fontFamily: "Roboto Flex Variable"
    fontSize: "32px"
    lineHeight: "40px"
    fontWeight: 400
  title-large:
    fontFamily: "Roboto Flex Variable"
    fontSize: "22px"
    lineHeight: "28px"
    fontWeight: 400
  body-large:
    fontFamily: "Roboto Flex Variable"
    fontSize: "16px"
    lineHeight: "24px"
    fontWeight: 400
  label-large:
    fontFamily: "Roboto Flex Variable"
    fontSize: "14px"
    lineHeight: "20px"
    fontWeight: 500
rounded:
  extra-small: "4px"
  medium: "12px"
  extra-large: "28px"
---

# Design System: Native Material 3 Expressive

## Overview

The user explicitly selected the installed shadcn M3E components and their native defaults as the foundation for rebuilding the application. The old product component wrappers, custom size scale, typography aliases, spacing/radius aliases, and theme overrides are removed. Do not recreate them or copy their styles into new wrappers.

The source of truth is `packages/ui/src/components/m3e/` and `packages/ui/src/lib/m3e/m3e.css`, including its generated tokens. The complete installed library remains available. User-approved changes to native component dimensions and spacing supersede earlier product-specific size requirements.

## Colors

Use M3 semantic pairs directly: primary/on-primary, secondary-container/on-secondary-container, error-container/on-error-container, and the surface/on-surface roles. The frontmatter describes the default light baseline. The generated stylesheet and theme provider own the full light/dark schemes and color presets. No restaurant-specific palette or color-token aliases remain.

Operational statuses retain explicit text and icons. Unseen activity uses native Material notification badges and the existing audience-scoped read store; its meaning is independent of workflow status.

All interface icons use the bundled Material Symbols Rounded through the native M3E `Icon` component. Icons are outlined by default and use their filled glyph when their control is active, selected, pressed, or checked. Keep route and selection semantics (`aria-current`, `aria-selected`, `aria-pressed`, or `aria-checked`) on the actual control. Glyphs are bundled locally; no icon font or runtime icon request is required.

## Typography

Use the native M3 type utilities (`text-headline-small`, `text-title-large`, `text-body-medium`, `text-label-large`, and related roles). Roboto Flex is the interface family; JetBrains Mono is the mono family. Do not add a product font-size/weight scale or restore the removed Text/Description components. Semantic HTML headings and labels remain required.

## Layout

Compose screens with native components. Component padding, dimensions, shape, and typography come from their native implementation. No className or inline style overrides should be used to recreate the previous control design. Page-level layout and responsive placement belong in application screens, not a global component styling layer.

The guest route keeps its mobile/tablet sequence and centered 820 px shell, safe-area placement, and recovery behavior. Staff role navigation remains responsive. These are application compositions under `apps/web/components/layout`, not alternative UI primitives.

## Elevation & Depth

Use the native M3 surface and elevation roles already used by the installed components. No additional product shadow scale or global CSS overrides are installed.

## Shapes

The native shape scale and component variants own control geometry. Button round/square variants, card medium corners, field extra-small corners, and chip small corners are defined by M3E. Do not impose one custom radius across all components.

## Components

Import every common control directly from `@workspace/ui/components/m3e/*`. Buttons, badges, accordion, tabs, cards, fields, carousel, navigation, sheets, dialogs, and tables no longer have root compatibility wrappers. Use native variant and size APIs only. Native buttons default to 40 px, inputs to 56 px, and tabs use their native 48 px list and 40 px trigger dimensions. There is no product 40/44/48/52/56 scale or inherited tab-size adapter.

Loading and submission locks are explicit at action call sites: native `disabled`, `aria-busy`, and meaningful processing text. No isLoading/loadingText compatibility button exists. Preserve duplicate-action protection and authoritative success semantics.

Only behavior without a separate design system is shared under `@workspace/ui/behavior/*`: activity acknowledgements, animated numeric values, password visibility, quantity updates, character counters, form-validation focus, local time, and payment-data presentation. These compose native M3E controls. They must not add alternative control sizes, padding scales, colors, or typography systems.

The native gallery is `/design-system/m3e`; the previous product-style component galleries redirect there. `/design-system/checkout` remains the functional feedback-state preview. The static prototype flag, sample-data boundaries, staff roles, visit privacy, and feedback/recovery screens remain required.

## Do's and Don'ts

- Do use native M3E components, roles, sizes, and defaults.
- Do preserve accessible names, keyboard behavior, reduced motion, submission locks, and explicit status labels.
- Do keep activity state isolated by audience and acknowledge only on explicit activation/opening.
- Do keep restaurant fixtures under `apps/web/data/static/` and never send real operations from previews.
- Don't reintroduce generic Button/Badge/Tabs/Text/Surface wrappers or custom product spacing and size tokens.
- Don't confuse business behavior and responsive route composition with another component library.
- Don't claim viewport or rendered accessibility verification from passing source checks alone.
