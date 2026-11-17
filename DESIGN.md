# Restaurant Ordering Design System

## Direction

Warm, food-first product UI. Use a restrained sage palette, softly tinted neutrals, clear operational statuses, and DM Sans throughout. Customer surfaces are comfortable and mobile-first. Staff surfaces are denser but must remain readable at a glance.

## Color

- Brand sage: `#6F7D5B`, used for identity and selected surfaces.
- Interactive sage: `#5C694C`, used behind white normal-sized text to meet WCAG AA.
- Action ink: `#202020`.
- Background: `#FCFAF8`.
- Surface: `#FFFDFB`.
- Text: `#202020`.
- Secondary text: `#6B6763`; the lighter warm neutral `#7A756F` is reserved for non-text decoration or large text.
- Border: `#E8E3DE`.
- Soft sage: `#E9EEE4`.
- Success: `#3E8A57`, ink `#2E7044`, soft `#E8F3EA`.
- Warning: `#D9A126`, ink `#855F12`, soft `#FBF3DD`.
- Error: `#C95349`, ink `#983C35`, soft `#FAE9E7`.
- Info: `#62786A`, with a pale blue-green surface.

## Typography

Use DM Sans as the single interface family.

- Display: 32/38, 700.
- Title: 24/30, 700.
- Heading: 18/24, 700.
- Body: 14/21, 400.
- Label: 14/19, 600.
- Caption: 12/18, 400 or 600.

Avoid interface text below 12 pixels. Use tabular numerals for totals, times, tokens, and order identifiers.

## Spacing and Shape

Use an 8 pixel spacing rhythm with 20 pixel mobile page gutters. Controls are at least 44 pixels tall. Default app buttons are 48 pixels tall; checkout and primary submit actions may be 56 pixels. Use fully rounded pill radii for buttons, single-line fields, category controls, quantity controls, and navigation selections across the app. Multiline textareas use square corners (0 radius), including labeled textarea fields. The shared control radius is 9999 pixels. Keep 20 pixel card radii and 14 pixel radii for photography and non-interactive inset surfaces.

## Components

Shared height tokens apply to buttons, tabs, inputs, and future single-line controls:
`--height-xs` (40 px), `--height-sm` (44 px), `--height-md` (48 px),
`--height-lg` (52 px), and `--height-xl` (56 px). Values use rem units to scale with text.
Use `h-(--height-md)` for height or `min-h-(--height-md)` when content may grow.
Tabs default to `size="md"` on `TabsList`; triggers inherit that size and can override it individually.

The same global scale defines `--font-size-xs/sm/md/lg/xl` (12/13/14/15/16 px)
and `--font-weight-xs/sm/md/lg/xl` (600 for every size, semibold). Buttons and tabs choose
matching typography by size; inputs default to medium. Future fields and select
controls should reuse these variables. Use `text-(length:--font-size-sm)` and
`font-(weight:--font-weight-sm)` in Tailwind, or reference the variables in CSS.

- Buttons: primary sage, ink, tonal, outline, ghost, and destructive variants. Include hover, focus, active, disabled, and loading states.
- Tabs: fully rounded 48 px controls in a soft pill group or an open underlined list. Filled tabs use the primary theme color; underlined tabs pair a bold label with a primary indicator. Include visible keyboard focus, readable disabled labels, horizontal scrolling, and vertical orientation support.
- Tab motion: the measured pill or underline slides in 250 ms with `--tabs-ease`. Design-system panels use Motion for a 150 ms fade with 4 px of travel. Initial content appears immediately; reduced motion disables sliding and panel travel. Active tabs retain their appearance on hover; inactive tabs change text color only.
- Fields: labels remain visible outside controls; descriptions and errors use semantic text and `aria-describedby`.
- Status badges: color, icon, and label are always paired.
- Notices: use a full tinted surface with a leading icon, never a decorative side stripe.
- Customer shell: compact top bar, generous content gutter, and a touch-friendly bottom navigation.
- Staff shell: dark stationary sidebar, light content area, and a clear top bar with live operational context.
- Loading: use content-shaped skeletons rather than blocking spinners.

## Motion

Use 150 to 250 millisecond state transitions with ease-out curves. Respect reduced motion. Motion explains feedback or state changes only.

## Responsive Behavior

Customer screens are designed from 390 pixels upward. Staff screens use a persistent sidebar at desktop widths and collapse navigation below 1024 pixels. Tables should become stacked records or horizontally scroll within a labeled region, never shrink text below the minimum type scale.
