# Customer Ordering UI Contract

This file is the source of truth for every guest-facing ordering screen in this
repository. Read it in full before planning, designing, reviewing, or writing code for
the customer ordering experience.

It applies to menu discovery, search and filtering, item details, modifiers, cart,
checkout, order confirmation, order tracking, table help, and customer-facing error,
empty, loading, and offline states. It does not define staff or administration layouts.

## Required working order

1. Read `PRODUCT.md`, `DESIGN.md`, and this file.
2. Inspect the existing customer ordering routes, components, tokens, and patterns before
   proposing new ones.
3. Before writing Next.js code, read the relevant guide in
   `node_modules/next/dist/docs/`. Do not rely on remembered Next.js conventions.
4. Design from the mobile viewport outward, then validate tablet behavior.
5. Check every state and viewport in the validation matrix below before calling the work
   complete.

When existing code conflicts with this contract, preserve working product behavior but
bring the touched UI toward this contract. Do not silently create a second visual system.

The user-authorized visual direction is Google Material 3 Expressive, inspired by
Pixel phones, Pixel Watch, and Google apps, implemented with the installed shadcn M3E
system. Follow the standing UI brief and official references in `DESIGN.md`. Its
shared tokens, components, typography, color roles, shapes, and motion
replace the former visual theme. Keep native M3E defaults without custom control
sizing, padding, typography, radius, or spacing wrappers. This supersedes the former
product-specific control dimensions. The customer sequence, semantics, ordering,
and preview-safety contracts below continue to apply.

## Product posture

Approach every customer ordering task as a mobile product designer, not as a desktop SaaS
designer. The guest may be standing near a table, holding a phone with one hand, scanning
quickly, and ordering without an account. The interface must feel warm, confident,
food-first, and immediately understandable. Material expression comes from tonal
grouping, purposeful type contrast, rounded native actions, and responsive feedback.
Use the supplied references' sense of clarity and personality while keeping menu
decisions and checkout calm. A plain stack of default cards is not a finished design.

Prioritize, in order:

1. The next useful customer action.
2. Menu content, item information, and prices.
3. Clear cart and order feedback.
4. Restaurant identity and restrained visual character.
5. Decoration only when it improves comprehension or delight without slowing the task.

Do not turn the customer flow into a desktop dashboard. Do not add a desktop sidebar,
wide multi-column application shell, dense toolbar, hover-dependent control, or stretched
full-screen content merely because a large viewport is available.

## Viewports and layout

- Start layout decisions at a 390 px wide mobile viewport.
- Verify the result at 360 x 800, 390 x 844, 430 x 932, 768 x 1024, and 820 x 1180.
- At widths greater than 820 px, keep the customer experience inside a centered tablet
  shell with `width: 100%` and `max-width: 820px`. The surrounding desktop area is only a
  quiet preview background, not a reason to redesign the interface for desktop.
- Below 820 px, the shell fills the viewport without a decorative outer frame or shadow.
- Use a single primary content column on phones. Tablet may use two columns only when it
  improves scanning, such as a menu grid or a cart summary beside checkout details. The
  ordering sequence and hierarchy must remain the same.
- Prevent horizontal page scrolling at every supported width. Intentional horizontal
  controls, such as category chips, must be clearly scrollable and keyboard accessible.
- Respect `env(safe-area-inset-top)` and `env(safe-area-inset-bottom)` for sticky headers,
  bottom navigation, sheets, and cart actions.
- Use `100dvh` where viewport height matters. Do not rely only on `100vh` on mobile.
- Sticky controls must not cover the final content. Reserve enough scroll padding and
  bottom space for them.

## Spacing and shape

- Use the native M3E component spacing and padding without a product token layer.
- Default page gutters are 20 px on mobile and 24 px on tablet. At very narrow widths,
  16 px is acceptable when needed to protect content.
- Use tighter spacing within a related group and more space between unrelated sections.
  Do not apply the same padding to every element.
- Use native M3E control dimensions and variants. Do not restore the former 44/48/56 px
  product size overrides. Validate touch usability when rebuilding each screen.
- Use shared M3E component shapes: round or square buttons with their pressed-state
  treatment, medium card corners, extra-small outlined field corners, and small chip
  corners. Textareas follow the shared field variant. Use the shared shape tokens for
  photo/inset surfaces and navigation selections instead of feature-specific radii.
  Use cards only when their boundary communicates a useful grouping. Never place cards
  inside cards.
- Align text, imagery, prices, and actions to a consistent grid. Avoid isolated offsets
  that make the screen feel assembled from unrelated parts.

## Typography

- Use the shared font roles in `DESIGN.md`. Use Fraunces for page and section headings
  and for digits in sans-serif UI text. Use 16/24 for dish names, primary prices, and
  instructions, and 14/20 for short descriptions. Use native M3E label roles for controls.
- Use the shared `Typography` component for app-owned text and choose semantic
  elements explicitly. Use the native M3E control typography for control content.
- Prefer title or heading sizes for mobile page hierarchy. Reserve display size for rare,
  short moments such as order confirmation, not routine section headings.
- Never use interface text below 12 px. Do not reduce text size to make a layout fit.
- Use sentence case for headings, labels, tabs, and buttons.
- Align comparable prices, quantities, times, and totals using their layout.
- Keep prose near 65 characters per line where possible. Let item names wrap naturally;
  do not truncate information required to make an ordering decision.
- Prices and primary labels need clear contrast. Secondary information may be quieter,
  but it must still meet WCAG 2.2 AA contrast requirements.

## Color and visual hierarchy

- Follow the live M3 color roles in `DESIGN.md`: primary/on-primary for filled actions,
  secondary-container/on-secondary-container for tonal selection, on-surface for
  high-emphasis text, and the surface-container family for structure. The default is
  the M3 Expressive purple baseline; light/dark mode and saved color choices use the
  same role system.
- Food photography and menu information are the visual focus. Brand color supports the
  task and must not compete with every item image or action.
- Give the current primary action a decisive filled treatment and keep supporting
  actions quieter through native variants. Use stronger expressive shapes or type
  for a featured dish or meaningful confirmation; preserve consistent image crops
  and readable lists for routine browsing. Use the shared `Shape` component when an
  expressive crop is useful instead of inventing local masks or control styles.
- Use each surface's matching on-color, including the baseline's white on-primary where
  defined. Do not replace semantic pairs with hardcoded foreground or background colors.
- Never communicate availability, selection, validation, or order status by color alone.
  Pair color with clear text and, when useful, an icon.
- Avoid decorative gradients, gradient text, glass effects, large ambient glows, and
  excessive shadows.
- Avoid generic repeated icon-heading-description card grids. Choose structures that fit
  the actual menu content and customer decision.

## Customer interaction rules

- Include the production haptics contract in `DESIGN.md` when implementing customer
  interactions. Plan it before building, reuse the shared behavior adapter, honor
  the persisted on/off preference, and keep unsupported browsers fully functional.
  A tap response must never imply an order or payment has already succeeded.
- Make the whole intended row or card action target tappable when this does not conflict
  with nested controls.
- Keep quantity controls, modifier choices, remove actions, cart access, and primary calls
  to action reachable with one hand and separated enough to prevent accidental taps.
- Never make essential information or actions available only on hover.
- Provide an immediate, calm response when an item is added, updated, unavailable, or
  fails to update. Preserve the customer's selections after recoverable errors.
- Prevent duplicate submissions and payments. Disable or lock the triggering action while
  it is processing, retain its width, and show a clear loading label or indicator.
- Prefer inline disclosure, dedicated pages, and mobile bottom sheets over centered
  desktop modals. Use a dialog only when focus containment is genuinely required.
- Back actions must preserve the customer's place in the menu whenever possible,
  including category, scroll position, filters, and unfinished selections.
- Destructive actions, such as clearing the cart, require explicit wording and an easy
  way to cancel.

## Component states

Every interactive component must define and implement all relevant states:

- Default: the control's purpose and affordance are immediately clear.
- Hover: apply only inside `@media (hover: hover) and (pointer: fine)`. Hover is an
  enhancement for mouse users, never the only feedback.
- Focus visible: use a high-contrast ring with enough offset to remain visible against
  both the control and its surroundings. Do not remove the browser focus indicator unless
  a stronger replacement is present.
- Active or pressed: provide immediate tactile feedback through color, elevation, or a
  subtle transform. Do not cause layout shift.
- Selected: distinguish it from hover and pair color with another cue such as a check,
  filled control, or explicit label.
- Disabled: make the state clear without making the label unreadable. Prevent interaction
  and explain the reason nearby when it is not obvious.
- Loading: preserve layout, prevent duplicate actions, and use content-shaped skeletons
  for page content rather than a blocking spinner.
- Error: place a useful message near the source, explain how to recover, and move focus or
  announce the message when appropriate.

Use the shared M3E spatial and effects motion tokens and component state treatments.
The expressive defaults are 360/440/600 ms for fast/default/slow spatial motion and
150/240/330 ms for effects. Prefer opacity and transform for content transitions;
reuse deliberate M3 shape and indicator transitions where the shared component provides
them. Preserve layout during action processing. Respect `prefers-reduced-motion` and
avoid decorative page-load choreography or independent bouncing effects.

## Ordering flow expectations

- Keep restaurant context, current table context, cart access, and ordering availability
  easy to find without allowing them to dominate the menu.
- Category navigation should reveal the current category and remain usable with touch,
  keyboard, zoom, and long translated labels.
- Menu item summaries should expose the information needed for a first decision: item
  name, price, concise description when useful, availability, dietary information, and a
  clear action or affordance.
- Item detail and modifier flows must show required versus optional choices, selection
  limits, price effects, validation, and the resulting item total before submission.
- The cart must make quantities, modifiers, item subtotals, fees, taxes, discounts, and
  final total understandable. Do not hide material costs until the last action.
- Checkout must use persistent visible labels, appropriate input modes and autocomplete,
  inline validation, and a clearly named final action that communicates payment intent.
- Confirmation and tracking must state what happened, what happens next, and how the guest
  can get help. Never leave the customer guessing whether an order or payment succeeded.

## Preview safety and authoritative outcomes

- The customer flow remains a static, clickable design prototype while
  `customerDesignPreview` is enabled. Keep sample data under `apps/web/data/static/`
  and every feedback screen accessible through `/design-system/checkout`.
- Preserve functional navigation, quantities, notes, selections, and preview transitions.
  A preview action must never send a real order, service request, bill request, or payment.
- Preserve the dedicated shared state-screen and visit-gate patterns. The theme change
  does not remove billing, request confirmation/sent, connection recovery, ordering paused,
  settlement locked, visit ended/reset/complete, payment outcomes, or unexpected-error
  screens and their recovery actions.
- Real operations must restore all conditions in `AGENTS.md` and replace preview adapters
  with visit-scoped server-authorized commands and live state. The server determines
  price, availability, acceptance, bill totals, payment settlement, locks, and success.
  URL parameters, redirects, timers, and button-driven previews are never proof of success.
- Keep idempotency and duplicate-action protection, visit privacy, and recovery that
  preserves the cart, accepted orders, and last request. Expected action errors stay inline;
  the route error boundary remains available for unexpected failures.
- Preserve role boundaries: kitchen owns preparation, floor staff manage service and bill
  handoff, and cashier owns settlement and visit closure. A visual component must never
  grant a guest or staff role a command it is not authorized to perform.

## Unseen activity

- Reuse the shared activity provider, records, badge components, and acknowledgement hooks
  from `@workspace/ui/behavior/activity`. Red activity markers mean unseen information,
  independently of cart quantities, workflow status, or outstanding workload.
- Use a red dot plus visible `New` text on ordinary markers. Compact icon controls need an
  accessible label. Numeric unseen counts use `SlidingNumber` with a static screen-reader
  value. Keep dynamically changing visible quantities on the same shared numeric pattern.
- Acknowledge only when the user explicitly activates or opens the relevant item, page,
  detail, tab, or loaded batch. An opening acknowledges its current snapshot; later
  arrivals stay unseen. Never clear on hover, focus alone, scrolling, elapsed time,
  viewport visibility, or an ordinary rerender.
- Keep stable event/resource IDs and revisions, deduplicate repeated/reconnected events,
  and isolate persisted reads by preview/live environment, restaurant, user, role, and
  visit where required. Keep hidden, filtered, or unloaded records unseen. Follow the
  complete storage, audience, and acknowledgement contract in `AGENTS.md`.

## Accessibility and mobile input

- Target WCAG 2.2 AA.
- Use semantic landmarks, headings in order, native controls where possible, and clear
  accessible names.
- Support keyboard navigation and screen readers even though the primary experience is
  touch-first.
- Do not trap focus in sheets or dialogs, and return focus to the triggering element when
  they close.
- Announce cart count changes, form errors, async success, and order status updates through
  an appropriate live region without producing repeated announcements.
- Support text zoom to 200 percent without loss of content or function.
- Use mobile-friendly input types, `inputmode`, `autocomplete`, and sufficiently large
  fields. Never disable paste in customer inputs.
- Provide useful alt text for informative food images and empty alt text for decorative
  imagery.
- Design for long item names, long prices, translations, missing images, sold-out items,
  slow networks, offline transitions, and one-handed use.

## Performance and implementation

- Reuse established tokens and shared components before creating a new primitive.
- Use semantic HTML and progressive enhancement. Core menu and cart information must not
  depend on animation or hover.
- Optimize menu images with stable dimensions and appropriate responsive sizes to prevent
  layout shift. Do not eagerly load the full menu's imagery.
- Menu items with an image region must use a real local asset. Missing-image validation is
  still required, but an empty box or broken remote image is not finished customer UI.
- Keep client-side JavaScript focused. Do not move a component to the client only to add a
  visual effect that CSS can provide.
- Preserve server and URL state where it improves recovery, sharing, or back navigation.
- Do not hardcode duplicate colors, spacing, type sizes, or radii when a project token
  exists.
- Do not introduce a new dependency for a small interaction that the existing stack can
  implement clearly.

## Validation matrix

Before completing a customer ordering UI task, verify:

- 360 x 800 mobile, including the on-screen keyboard where forms are involved.
- 390 x 844 primary mobile.
- 430 x 932 large mobile.
- 768 x 1024 tablet portrait.
- 820 x 1180 tablet portrait.
- A desktop viewport such as 1440 x 900, confirming that the centered 820 px tablet shell
  remains the product and no desktop layout appears.
- Touch, keyboard, visible focus, screen-reader naming, reduced motion, and 200 percent text
  zoom.
- Default, hover where supported, focus-visible, active, selected, disabled, loading,
  empty, error, offline or retry, success, and sold-out or unavailable states when relevant.
- Long content, missing imagery, slow loading, and repeated taps on primary actions.

## Definition of done

A customer ordering screen is complete only when it feels intentionally designed for a
phone, remains comfortable on a tablet, and appears on desktop as a centered tablet-sized
experience. Typography, spacing, touch behavior, focus, hover, active feedback, loading,
errors, accessibility, safe areas, and edge cases are part of the feature, not a later
polish pass.
