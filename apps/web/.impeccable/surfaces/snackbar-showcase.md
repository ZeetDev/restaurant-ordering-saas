# Snackbar showcase

Target: `apps/web/components/design-system/snackbar-showcase.tsx`
Route: `/design-system/snackbar`
Mode: Operate. A preview-only catalogue for reviewing feedback; no real restaurant commands.

## Direction contract

THESIS: Try every feedback family in one place, using the existing snackbar rather than another toast library. Group concise examples in readable lists, with no wall of identical cards.

OWN-WORLD: Inherit DESIGN.md, Maple Mono, semantic Material surfaces, native controls, inverse-surface snackbars, and saved appearance/haptics preferences. Status icons use the user's explicit Fluent Color exception; native control icons remain Material Symbols.

STORY: See the available statuses, trigger an example, then explicitly resolve a pending example or try an action. All restaurant content is sample data.

FIRST VIEWPORT: Left-aligned headline and purpose, design-system navigation, a tonal playground with the primary success preview and dismiss control, then core feedback rows. Desktop uses a quiet side column for preferences and progress outcomes; mobile stacks everything.

FORM: A precisely requested extension of the existing design-system gallery; no new visual world or concept seed. Signature interaction: loading changes into success, error, or cancellation in the same snackbar, only on explicit user input. Native snackbar transitions and reduced-motion behavior stay intact.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

## Implementation record

The page uses the installed M3E `toast` API. A single `SnackbarHost` in
`apps/web/app/layout.tsx` mounts the native `Toaster` for all routes; the showcase
and authentication no longer mount separate hosts. Its 22 static
examples live in `apps/web/data/static/snackbar-examples.ts`, grouped into everyday
feedback, work in progress, notifications/reminders, and recovery/next steps. They
cover all six native API types: default, success, info, warning, error, and loading.
The additional labels are example scenarios, not new shared component variants.

The user explicitly selected [Fluent Color status icons](https://icon-sets.iconify.design/fluent-color/?icon-filter=CHECK),
overriding the Material Symbols status-icon default for this catalogue. Eighteen
local 24px SVGs live under `apps/web/public/icons/fluent-color/`, with Microsoft MIT
licensing in `LICENSE.txt` and source provenance in `README.md`. Shared `SnackbarIcon` renders
them through `next/image` at 24 by 24 pixels with empty alternative text; the
adjacent message supplies their meaning. Native control icons still use Material
Symbols. Loading previews retain the installed `LoadingIndicator` or `Spinner`.
The host's supported icon option leaves its default and global icon policy intact.

The playground includes the host's one-at-a-time queue, dismissal, sample actions,
and explicit loading completion, failure, or cancellation using the same snackbar
ID. Completing, failing, or canceling returns focus to that example's Show button
before removing its outcome controls. Theme controls reuse saved light/dark/system preferences; haptics reuse the
shared adapter and persisted preference. Native host timing, inverse surface colors,
motion, and reduced-motion behavior are retained. The user subsequently approved
the shared layout refinement recorded below. No dependency, global token, business
flow, or generated raster asset is introduced.

### Shared host refinement

The root host explicitly uses top-center placement, also the native `Toaster`
default, with a top safe-area inset. The API supports top/bottom left, center, and
right positions. The shared snackbar grid has an even 8 px inset. Dismiss occupies
the top-right column and aligns to the top for rendered text longer than two lines or centers
vertically for one or two lines. Rendered text measurement updates on revisions and size
changes through `ResizeObserver` and a resize listener, both cleaned up on unmount.
Actions use a footer below 600 px and sit inline on wider screens unless explicitly given
a new line; action placement does not depend on measured multiline state.

## Verification record

Source inspection confirms direct native imports, fixture separation, semantic
headings/navigation, explicit outcome controls, focus restoration, decorative SVG
semantics, and use of the supported host options. The original implementation run
reported passing TypeScript and Material icon checks and no detector findings.
After the Fluent Color update, the implementation run reports passing web
TypeScript, focused ESLint, and `git diff --check`, plus an HTTP 200 page containing
all 22 example controls and HTTP 200 responses for all 18 SVGs.
A fresh reviewer accepted shipment within the scope of source review after the
focus-restoration fix. Source and HTTP checks do not establish interactive
accessibility or complete rendered compliance.

A native desktop browser render was inspected. Broad viewport checks were not
completed while the user was actively using Chrome. Real iPhone/Android haptics,
full keyboard/screen-reader use, light/dark contrast, text zoom, and narrow-screen
snackbar placement still need device or browser verification. Do not describe this
catalogue as production-device validated on the strength of these checks.

For the shared refinement, the implementation run reports passing web/shared UI
TypeScript, focused ESLint, Prettier, and diff checks, plus an accepting source
review. A desktop Chrome screenshot showed the permission-required snackbar at
top center with padded top-right Dismiss, two text lines, and an action footer.
Broader mobile and single-line browser checks were not completed due concurrent
user input. These remain verification limits, alongside the device checks above.

This is an ordinary extension of the established Material design system. It does
not require a new visual identity, a rewrite of `DESIGN.md`, or regenerated global
design metadata. The later shared placement and spacing preference is recorded
narrowly in `DESIGN.md` and its existing-schema sidecar. The Fluent Color choice is an explicit surface-local user
exception, not an accidental change to the global Material icon policy.
