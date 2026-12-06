---
name: Restaurant Ordering — native Material 3 Expressive
description: Google and Pixel-inspired Material 3 Expressive across marketing, food ordering, and role panels, using native shadcn M3E controls.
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
    fontFamily: "Fraunces"
    fontSize: "32px"
    lineHeight: "40px"
    fontWeight: 400
  title-large:
    fontFamily: "Fraunces"
    fontSize: "22px"
    lineHeight: "28px"
    fontWeight: 400
  body-large:
    fontFamily: "DM Sans"
    fontSize: "16px"
    lineHeight: "24px"
    fontWeight: 400
  label-large:
    fontFamily: "DM Sans"
    fontSize: "14px"
    lineHeight: "20px"
    fontWeight: 500
rounded:
  extra-small: "4px"
  medium: "12px"
  extra-large: "28px"
---

# Design System: Native Material 3 Expressive

## Standing UI brief

Design a clean, modern restaurant product in **Google Material 3 Expressive**, with
the approachable, tactile character of Pixel phones, Pixel Watch, and Google apps.
Use tonal surfaces, confident typography, rounded shapes, deliberate containment,
and a clearly emphasized next action. Make the food inviting, the landing page
distinctive, and each operational panel immediately understandable during service.
Every surface belongs to the same Material family, with expression adjusted to its
purpose. Apply this brief to new work and redesigns across the whole application.

Read this file in full before every new UI task. `PRODUCT.md` owns product purpose
and role needs; this file owns visual decisions; `CUSTOMER_ORDERING_UI.md` adds the
required guest flow, viewport, interaction, and state contract. Older surface briefs
and generated metadata cannot override this direction. Preserve functional and
business requirements while updating visual guidance.

## Reference intent

The user supplied these visual references on 2026-11-15. Their durable intent is:

- Material/Pixel app collages: coordinated light and dark tonal palettes, bold
  focal typography, rounded action groups, clear selected states, and playful
  shapes used at moments of emphasis.
- Yellow and green travel screens: decisive hierarchy, generous food/photo space,
  interesting image crops, and an unmistakable primary action.
- Dark fitness screens with a bright accent: strong foreground contrast, concise
  task copy, legible progress, and an easy-to-reach action.

Translate these qualities to restaurant work. The screenshots do not prescribe
purple, yellow, or neon on every screen, uppercase body text, phone hardware frames,
or identical layouts. Pixel Watch contributes glanceable information and responsive
feedback; web screens retain their rectangular, responsive layouts. Use official
Google guidance below for Material behavior and the installed M3E source for web
implementation. M3E here names the design language and installed shadcn M3E system;
it does not request a migration to MUI (`@mui/material`).

## Overview

The user explicitly selected the installed shadcn M3E components and their native defaults as the foundation for rebuilding the application. The old product component wrappers, custom size scale, typography aliases, spacing/radius aliases, and theme overrides are removed. Do not recreate them or copy their styles into new wrappers.

The source of truth is `packages/ui/src/components/m3e/` and `packages/ui/src/lib/m3e/m3e.css`, including its generated tokens. The complete installed library remains available. User-approved changes to native component dimensions and spacing supersede earlier product-specific size requirements.

Native defaults are the foundation, not the complete screen design. Establish
hierarchy through layout, content, surface roles, and supported component variants.
Keep the native reset: no second visual component system, page-specific control scale,
or page-local replacement for a shared control. This document records the target
direction; it does not claim every existing screen has already been redesigned.

## Expression by surface

- **Public landing page:** use a strong Material display headline, real food and
  product imagery, generous space, and a clear primary call to action. Vary section
  composition around the actual product story rather than repeating feature cards.
  Show credible product examples; do not invent testimonials or commercial claims.
- **Customer ordering:** design from a phone outward. Food, names, prices, category
  selection, cart access, and the next action lead. Use expressive emphasis for
  featured food and meaningful confirmation, with quieter menu and checkout content.
  Preserve the full guest contract and centered tablet shell.
- **Owner, admin, and manager panels:** use adaptive navigation, clear section
  hierarchy, grouped settings, and readable records. Summaries support decisions;
  avoid decorative analytics that displace the task.
- **Kitchen, floor staff, and cashier panels:** prioritize orders, tables, requests,
  times, totals, and the next authorized action. Use restrained tonal grouping and
  stable layouts. Operational status and unseen activity remain separate signals.
- **Authentication and onboarding:** keep each step focused, with visible labels,
  useful progress where needed, clear validation, and a prominent next action.
  Keep copy limited to instructions needed for the current step. Omit promotional
  taglines, generic team-invitation footers, development explanations, and repeated
  guidance panels. Preserve password requirements, field errors, recovery actions,
  and accurate provider/action feedback.

## Colors

Use M3 semantic pairs directly: primary/on-primary, secondary-container/on-secondary-container, error-container/on-error-container, and the surface/on-surface roles. The frontmatter describes the default light baseline. The generated stylesheet and theme provider own the full light/dark schemes and color presets. No restaurant-specific palette or color-token aliases remain.

Build hierarchy with the surface-container family and selected tonal containers.
Reserve the strongest filled treatment for the primary action in the current task;
supporting actions use native tonal, outlined, or text variants as appropriate.
Use vibrant accents deliberately and leave enough quiet space for food and records.
Dark mode needs its own semantic surface contrast, not inverted light colors or
arbitrary black boxes. Keep light/dark/system mode and saved theme choices intact.

Operational statuses retain explicit text and icons. Unseen activity uses native Material notification badges and the existing audience-scoped read store; its meaning is independent of workflow status.

All interface icons use the bundled Material Symbols Rounded through the native M3E `Icon` component. Icons are outlined by default and use their filled glyph when their control is active, selected, pressed, or checked. Keep route and selection semantics (`aria-current`, `aria-selected`, `aria-pressed`, or `aria-checked`) on the actual control. Glyphs are bundled locally; no icon font or runtime icon request is required.

## Typography

Use the shared `Typography` component for app-owned headings, prose, and inline
text. Import it directly from `@workspace/ui/components/m3e/typography`. Its
variants compose native M3 type utilities. Keep the built-in typography and labels
of native controls.
Live specimens are available at `/design-system/typography`. The measurements below
are font size and line height in CSS pixels at the default browser text size.

- **Marketing hero:** Fraunces using emphasized display small (36/44), display
  medium from 40rem (45/52), and display large from 64rem (57/64).
- **Major page heading:** Fraunces using headline medium (28/36), rising to headline
  large (32/40) from 64rem. Use headline small (24/32) for routine page titles.
- **Section heading:** title large (22/28). Use Fraunces for public sections and
  DM Sans for repeated staff sections.
- **Dish names and primary prices:** title medium (16/24). Use emphasized headline
  small (24/32) for the final checkout or settlement total.
- **Reading text and form values:** DM Sans using body large (16/24) at every width.
  Use body medium (14/20) for short descriptions and compact staff rows. Use native
  control variants for labels. Keep errors, allergen information, and payment states
  at 14/20 or larger.
- **Secondary metadata:** body small (12/16). Use JetBrains Mono for code and technical
  identifiers at body medium (14/20).

Fraunces renders digits 0–9 in the shared sans stack, including in mixed text and
native controls. DM Sans renders the surrounding text. Code uses JetBrains Mono.
Fraunces digits are proportional. Align comparable values with the layout.
Use natural letter and word spacing, native M3E weights and line heights, and sentence
case. Aim for 4–8 px between
related text blocks, 8–12 px between a heading and its copy, and 24–32 px between content
groups. Keep longer desktop prose near 55–65 characters per line. Let content wrap and
verify reflow, 200% text resize, and user-adjusted spacing without losing content or actions.

Choose the semantic element with `as` and the appearance with `variant`.
The default is a paragraph with the body-large (`B1`) style. Use `H1` for a major
page-heading style, `H2` for routine page headings, `S1` for section headings,
`S2` for item titles, and `S3` for standalone labels. The remaining options are
`Display`, `B2`, `Caption`, `Total`, and `Code`. Use `tone` for muted or error
text and `tabular` to request equal-width digits from fonts that support them. For
internal navigation, use `as={Link}`
with a real `href` and `tone="link"`. Use `as="a"` with an `href` for external
links and same-page anchors.

```tsx
import Link from "next/link";
import { Typography } from "@workspace/ui/components/m3e/typography";

<Typography as="h1" variant="H1">Your restaurant</Typography>
<Typography as="h2" variant="S2">Menu items</Typography>
<Typography>Choose a dish to see its available options.</Typography>
<Typography as="span" variant="S3" tone="muted">Sold out</Typography>
<Typography as={Link} href="/design-system/m3e" variant="B2" tone="link">
  Browse Material components
</Typography>
<Typography as="a" href="#menu" variant="B2">View the menu</Typography>
```

## Layout

Non-admin pages use the shared `PageContainer` in
`apps/web/components/layout/page-container.tsx` for centered content and responsive
horizontal gutters. Its CSS module owns the common class and width variables:
`sm` (32rem), `md` (48rem), `default` (80rem), and `lg` (96rem). The default size is
used when no size is supplied. Gutters are 1.25rem on mobile and 2rem from 40rem.
Use semantic `as` tags and compose vertical spacing at the page level. Landing,
authentication, and onboarding adopt this now; admin panels are excluded. This
layout component does not change native M3E control sizing or styling. Preserve
the customer ordering shell contract when applying it to future guest pages.

Compose screens with native components. Component padding, dimensions, shape, and typography come from their native implementation. No className or inline style overrides should be used to recreate the previous control design. Page-level layout and responsive placement belong in application screens, not a global component styling layer.

The guest route keeps its mobile/tablet sequence and centered 820 px shell, safe-area placement, and recovery behavior. Staff role navigation remains responsive. These are application compositions under `apps/web/components/layout`, not alternative UI primitives.

The landing page and staff panels adapt to desktop as well as mobile; the guest
820 px limit does not apply to them. Use the existing native navigation bar, rail,
or drawer as appropriate to the route and available width. Stack dense records
and detail panels deliberately on phones. Keep primary actions reachable, preserve
safe areas, support long labels and text zoom, and prevent sticky UI covering content.
Space related content together and separate unrelated groups. Do not put every
heading in a card or stack redundant card borders inside other cards.

## Elevation & Depth

Use the native M3 surface and elevation roles already used by the installed components. No additional product shadow scale or global CSS overrides are installed.

## Shapes

The native shape scale and component variants own control geometry. Button round/square variants, card medium corners, field extra-small corners, and chip small corners are defined by M3E. Do not impose one custom radius across all components.

Use the installed `Shape` component for occasional expressive imagery or decorative
accents when it strengthens a hero or confirmation. Keep food recognizable and
informative images accessible. Routine menu images and operational records need
consistent crops and scanning rhythm. Do not clip text, controls, or focus rings
into decorative shapes or add ornamental shapes to every record.

## Generated image assets: individual stickers

The default for every newly generated image asset is the user's sticker style,
approved on 2026-11-15. The reference shows a strawberry, a dark teal cat, plants,
and other illustrated stickers on a beige sheet. Its visual treatment is the
reference; each delivered asset must contain only one standalone sticker.

- Use playful, flat, vector-like illustration with rounded organic silhouettes,
  simple hand-drawn details, solid matte colors, and minimal shading. The reference
  palette includes coral red, mint green, mustard yellow, dark teal, and lavender;
  select a small harmonious subset appropriate to the subject and interface.
- Build a thick, smooth white die-cut border into the image itself, following the
  entire subject's silhouette. A very subtle short neutral shadow may add depth,
  but the white border must remain crisp. Keep the subject centered and complete,
  with transparent padding around the border and shadow so neither is clipped.
- Export one PNG with real alpha transparency per requested subject. Request
  transparent-background generation. Do not bake in the sample's beige sheet,
  a white rectangle, a checkerboard, a scene background, or a device mockup.
- One coherent subject or composition forms one sticker. Do not generate sheets,
  grids, collages, collections of separate stickers, extra copies, or JPG output.
  Add lettering only when requested. Food subjects must remain recognizable and
  appetizing, with their item identity clear at the intended display size.
- Verify the alpha channel, complete white outline, clean edges, and legibility
  against both light and dark surfaces before using the asset. Keep it local and
  size it appropriately for its placement. Existing photography and native
  Material interface icons are separate asset types; do not convert them merely
  to satisfy a new image-generation task. A later explicit user brief can override
  this default.

Generation prompt starter: "One standalone sticker of [subject], playful flat
hand-drawn vector-like illustration, solid matte colors, rounded organic shapes,
thick smooth white die-cut outline following the silhouette, centered complete
subject with generous transparent padding, transparent PNG background, no text,
no sheet, no collage, no extra stickers."

## Motion and feedback

Use the installed M3E motion system, state layers, ripples, and pressed/selected
shape treatments. Spatial tokens move, resize, or reveal; effects tokens handle
opacity and color. Reuse the supplied spring curves and named utilities rather
than scattering hand-tuned durations or importing a competing motion system.

Allow a little expression in customer and marketing transitions; keep repeated
staff actions quick and visually stable. Motion should explain selection, continuity,
progress, or a real result. Do not add perpetual bounce, badge pulses, or page-load
choreography that delays use. Respect `prefers-reduced-motion`, keep content visible
without animation, and preserve screen-reader values for animated numbers through
`@workspace/ui/behavior/sliding-number`. Animation must never establish business
success or trigger an operational action.

## Haptics contract

Production-ready haptics are part of every interactive UI implementation task.
Before building, choose the meaningful interactions and their feedback; implement
them with the feature rather than leaving a follow-up TODO. Use restrained tactile
feedback that fits Material 3 Expressive across the food app and role panels, and
on meaningful authentication or landing-page actions. Do not vibrate every link,
keystroke, scroll, hover, rerender, or background update.

- **Interaction mapping:** use a subtle tick for deliberate selection, quantity
  changes, and appropriate primary-action taps. Reserve success/error feedback
  for confirmed outcomes. Pressing Submit or Pay acknowledges a tap; it never
  proves the order or payment succeeded. If the browser cannot provide feedback
  after an asynchronous result, retain the visible and accessible result instead
  of firing success early. Never rely on distinct vibration patterns for meaning.
- **Shared implementation:** use one client-safe adapter and semantic feedback
  vocabulary under `@workspace/ui/behavior/*`. Reuse the existing adapter if one
  exists. Keep device detection, preference handling, deduplication, and the
  selected package behind it. Compose native M3E controls without new visual
  wrappers. Haptics must not delay an action, block rendering, access browser APIs
  during server rendering, or break the workflow when unavailable or failing.
- **User control:** provide a discoverable, persisted Haptics on/off preference
  shared across routes. Turning it off suppresses every app haptic. Honor device
  settings and the app's reduced-motion policy; never force vibration or enable
  an audible fallback. Keep normal visual states and screen-reader feedback.
- **Browser support:** `@haptics/react` is the current package candidate. Review
  its current maintenance, API, and actual browser behavior before adopting it.
  Safari workarounds are best-effort and may be limited to a direct-tap tick;
  do not promise programmable patterns or feedback after server responses on
  iPhone. Unsupported browsers and desktop devices continue without vibration.
  Reject any workaround that damages control semantics, focus, trusted user
  activation, form submission, or link navigation.
- **Production validation:** test real iPhone Safari and supported Android
  browsers, haptics enabled/disabled, unavailable hardware/API, rapid taps,
  keyboard operation, and VoiceOver/TalkBack. Check forms, links, disabled
  controls, and duplicate-action protection when integrating a switch-overlay
  workaround. Emit at most one intended response per interaction, clean up
  listeners/resources, and keep repeated staff actions unobtrusive. Report device
  tests that could not be performed; desktop emulation cannot prove a tactile result.

Implementation references: [candidate package and limitations](https://github.com/howdoiusekeyboard/haptics),
[browser Vibration API](https://developer.mozilla.org/en-US/docs/Web/API/Vibration_API).

## Components

Before building a screen or interaction, select its components deliberately:

1. Identify the user's task, content structure, action hierarchy, responsive needs,
   and required states. Use these to decide which interaction pattern fits.
2. Search `packages/ui/src/components/m3e/` and read the relevant candidates'
   source, exports, props, variants, composition requirements, and accessibility
   behavior. Compare plausible alternatives; do not infer APIs from filenames or
   remembered Material/MUI conventions. Inspect `/design-system/m3e` when the
   rendered variants would help the choice. Read relevant files, not the entire
   library for every task.
3. Choose the best-fitting native component and its supported modern options.
   For example, distinguish filtering chips from destination tabs, a searchable
   choice from free-text search, and a mobile sheet from a confirmation dialog.
   Consider expressive carousels, grouped actions, or adaptive navigation when
   their behavior helps the actual task. A component earns its place through
   usefulness, rather than novelty or a desire to use every library feature.
4. Compose it using native variants, semantic tokens, and page layout. Make routine
   choices independently and briefly explain non-obvious tradeoffs. If no suitable
   component exists, first look for a composition of existing M3E primitives and
   explain any remaining gap; do not silently replace it with bespoke controls.

Import every common control directly from `@workspace/ui/components/m3e/*`. Buttons, badges, accordion, tabs, cards, fields, carousel, navigation, sheets, dialogs, and tables no longer have root compatibility wrappers. Use native variant and size APIs only. Shared controls use `xs` 32 px, `sm` 40 px, `md` 48 px, and `lg` 56 px. `default` is an alias of `md` (48 px). The canonical Tailwind tokens are `--spacing-control-xs/sm/md/lg` in `m3e.css`, with shared native variant settings in `control-sizes.ts`. Existing `xl` and `icon-xl` button callers resolve to `lg` for compatibility. Single-line controls share these heights, padding, typography, and icon sizes. Content rows and multiline fields can grow. Textarea has one content-driven height with 8 px vertical padding, vertical resizing, and no size variants. Selection glyphs, badges, and page containers retain their purpose-specific geometry; switch targets use the shared heights around native tracks. Tab and menu containers include their control height plus their surrounding inset.

Use the M3E `Select` from `@workspace/ui/components/m3e/select` for fixed-option
dropdowns throughout the app. Use the searchable M3E `Combobox` for country and
currency choices and other fields that need filtering or custom entry. Preserve
the components' keyboard navigation and native defaults. Country selection suggests the menu currency, with a secondary
“Change currency” action for exceptions. Do not overwrite saved currencies on mount
or change a currency locked by existing menu prices.

Loading and submission locks are explicit at action call sites: native `disabled`, `aria-busy`, and meaningful processing text. No isLoading/loadingText compatibility button exists. Preserve duplicate-action protection and authoritative success semantics.

### Shared snackbars

The user approved top-center placement for all app snackbars, with spacing from
the top safe area. Reuse the single root `SnackbarHost` and the shared native M3E
implementation. Keep an even control inset (8 px); align Dismiss at the top right
for rendered text longer than two lines and vertically center it for one or two lines. Actions
use a footer below 600 px and sit inline on wider screens unless explicitly placed
on a new line. These approved shared defaults belong in the native component,
not route-specific overrides. Preserve its queue, focus/hover pause, live feedback,
inverse semantic colors, and reduced-motion behavior.

Authentication screens in the standalone design deployment are UI-only and must not read browser-stored accounts,
resume saved setup, expose seeded account pickers or sample token messages, or create
local account/session/link records. Registration validates account fields in memory, then opens the owner workspace. Country and currency belong to restaurant
setup. No local transition proves account creation or email verification. Theme, haptics, and operational preview
persistence are separate from authentication data. Keep backend integration errors
accurate; a local screen transition is not verified authentication or email delivery.
Field errors replace helper text, including the accessible description; do not show
both underneath a field.

Local development uses the server-backed demo accounts in `AGENTS.md`. Reuse
the authentication forms and show an outcome only after the account or session
has been saved. A locally created account signs in immediately.

Authentication forms use the existing button `size="md"` (48 px) to match default
inputs and password fields. Apply it to form actions and Google entry buttons;
retain native sizes for inline text actions and password visibility controls.
Use the existing size variants and their variables; add no custom height scale.
Authentication text buttons use text-only labels, except “Continue with Google”,
which retains its Google logo, and back actions, which use a leading Material back arrow. Keep functional password visibility and combobox
controls intact.
The location and currency change actions use native ghost `size="icon"` pen
buttons with explicit accessible labels and hover titles.
Editable fields use concise example placeholders, such as “Alex Morgan” or
“alex@example.com”, alongside their visible labels. Do not repeat the label or
use an entry instruction as the placeholder. Examples are never prefilled values.

Only behavior without a separate design system is shared under `@workspace/ui/behavior/*`: activity acknowledgements, animated numeric values, password visibility, quantity updates, character counters, form-validation focus, local time, and payment-data presentation. These compose native M3E controls. They must not add alternative control sizes, padding scales, colors, or typography systems.

The native gallery is `/design-system/m3e`, and typography specimens are at
`/design-system/typography`. `/design-system/checkout` remains the functional
feedback-state preview. The static prototype flag, sample-data boundaries, staff
roles, visit privacy, and feedback/recovery screens remain required.

## Review standard

Before calling an implemented UI complete, inspect the actual rendered result on
mobile and desktop; customer ordering uses its full viewport/state matrix. Check
both light and dark themes when the surface supports them. Verify the next action
is obvious, type hierarchy and tonal grouping are intentional, imagery is real and
loaded, and the screen feels like a composed Material product rather than a
component catalogue. Verify applicable empty, loading, selected, disabled, error,
offline/retry, and success states, keyboard focus, contrast, reduced motion, text
zoom, and long content. State any checks that could not be performed. Documentation
updates alone do not require UI screenshots or establish rendered compliance.

## Official references

Use these primary references for relevant design decisions. Check current guidance
when a task depends on a new Material capability; do not treat "latest" as permission
to replace dependencies or use an API absent from the installed library. Google
design examples can precede web implementation availability. Inspect the local
M3E API and choose a supported equivalent when needed; explain material gaps.

- [Material 3 and M3 Expressive overview](https://m3.material.io/get-started)
- [Google Design: expressive design research and visual examples](https://design.google/library/expressive-material-design-google-research)
- [Google: Material 3 Expressive on Android and Wear OS](https://blog.google/products-and-platforms/platforms/android/material-3-expressive-android-wearos-launch/)
- [Material typography](https://m3.material.io/styles/typography/applying-type)
- [Material motion physics](https://m3.material.io/styles/motion)

## Do's and Don'ts

- Do use native M3E components, roles, sizes, and defaults.
- Do preserve accessible names, keyboard behavior, reduced motion, submission locks, and explicit status labels.
- Do keep activity state isolated by audience and acknowledge only on explicit activation/opening.
- Do keep restaurant fixtures under `apps/web/data/static/` and never send real operations from previews.
- Don't reintroduce generic Button/Badge/Tabs/Surface wrappers or page-specific control size scales.
- Don't confuse business behavior and responsive route composition with another component library.
- Don't claim viewport or rendered accessibility verification from passing source checks alone.
