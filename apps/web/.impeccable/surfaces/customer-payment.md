---
version: 1
slug: "customer-payment"
primary_target: "apps/web/components/customer/customer-payment-screen.tsx"
related_targets:
  [
    "apps/web/components/customer/customer-cart-screen.tsx",
    "packages/ui/src/components/radio-group.tsx",
  ]
---

# Customer payment

Scope: payment choice after cart review at `/r/[restaurantSlug]/place-order`. Mode: Operate.

## Direction contract

THESIS: Make payment quick to scan: one concise explanation per option and one clear themed send action.

OWN-WORLD: Inherit DM Sans, semantic theme colors in both modes, pill controls, and the shared 820 px customer shell. Use Tabler outline icons like neighboring customer screens.

STORY: Review the total, choose Pay at end or Pay at counter, understand that nothing is charged now, and send once. UPI is visibly unavailable in the supplied demo configuration.

FIRST VIEWPORT: Compact header with table context; 24 px “Choose how to pay” title; three compact outlined payment rows matching the cart's cutlery control; a short tinted reassurance; an expandable shared Order summary surface; a fixed primary-themed send action. Phone and tablet retain the same single-column sequence.

FORM: Direct extension of the established ordering flow, specified by the user's screenshot; no concept seed required. Selection updates the payment explanation and button context with restrained 200 ms feedback. Numeric totals use SlidingNumber with static accessible values.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

Constraints: preserve cart notes and cutlery across navigation; use shared shadcn Base UI radios; prevent repeated submit; show offline recovery and unavailable-item guidance. The current application is a demo: clearly disclose that no real order or payment is sent.

## Implemented extension — 2026-10-14

The route is `apps/web/app/(public)/r/[restaurantSlug]/place-order/page.tsx`.
Cart review now leads into this payment screen using the same pricing calculation,
restaurant-scoped cart, notes, item instructions, and cutlery choices. Payment choices
and copy live in `apps/web/data/static/customer-payment.ts`.

### Continuity

The screen extends the incumbent customer system: DM Sans and shared type tokens,
20 px phone / 24 px tablet gutters, a centered 820 px shell, softly tinted semantic
surfaces, theme-driven selection, and a primary theme submit action. The payment content remains one
column inside a narrower reading measure. Choices use 20 px card corners, the payment
explanation uses the 14 px inset radius, and actions retain pill shapes. The submit
action has a 56 px minimum height and grows when text wraps. Shared `CustomerBackBar`,
`BottomActionBar`, Base UI `RadioGroup`, `Notice`, and `CustomerMoney` preserve the
established interaction vocabulary. Totals and item counts use `SlidingNumber` beside
static screen-reader values. Selection and disclosure feedback use 200 ms ease-out
transitions; the existing reduced-motion rule suppresses travel and timing.

No raster assets were added. The original colored SVGs were replaced by Tabler outline icons in the refinement below.

### States and demo boundary

Pay at end is recommended and initially selected; Pay at counter updates the
explanation and action context. UPI / online remains disabled with explicit unavailable
copy and a lock. Whole available rows activate the radio, keyboard navigation skips
the unavailable choice, and visible focus and pointer-only hover accompany selection.
The total disclosure exposes subtotal, service fee, and tax.

An empty cart offers menu recovery. Offline and unavailable-item notices explain why
submission is disabled. A synchronous submission lock, loading button, disabled choices,
and disabled back action prevent repeated submits. Connection loss during preparation
produces an alert and allows retry while retaining choices. Successful preparation
focuses a demo confirmation with the payment choice, total, next-step explanation,
menu and service links; it clears the completed cart after saving the demo receipt.

Preparation is a simulated 900 ms delay. No restaurant or payment API is called; both
the submit screen and confirmation explicitly disclose that no real order or payment
is sent. State survives client navigation within the session, not a full reload.

### Finish evidence

`.impeccable/review/payment/validation.json` records passing empty, cart-to-payment,
keyboard, notes/cutlery preservation, connection-loss/retry, submission-lock/success,
and post-success cart-clear checks, with no recorded errors. At 360, 390, 430, 768,
820, and 1440 px, recorded scroll widths equal viewport widths; the desktop shell
measures 820 px. Captures cover light, dark, counter selection, focus, loading, offline,
error, success, and 200 percent zoom. The zoom captures show wrapping controls and
reachable final content with the measured action-bar spacer.

The independent finish review inspected all 16 captures and source and found no
material issues. Production build, web/UI typechecks, changed-file ESLint and Prettier
passed; the design detector returned `[]`. Full web lint retains unrelated existing
design-system import-order and set-state-in-effect errors. The supplied reference and
QUALITY BAR were not available as disk artifacts, so pixel fidelity was not scored.

### Existing source-of-truth drift

Root `DESIGN.md` describes the incumbent system using legacy section names and hex
color examples; it has no normative YAML token frontmatter. Runtime customer colors
in `packages/ui/src/styles/globals.css` use canonical OKLCH and theme-derived
`color-mix()` ramps, including dark mode. No `.impeccable/design.json` sidecar was
found. This extension reuses runtime tokens and records the gap here; it does not
refresh the global design document, generate a sidecar, or change that existing drift.

## Clarity and theme refinement — 2026-10-14

At the user's request, the payment choices now form one compact three-row group.
IconReceipt, IconDeviceMobile, and IconBuildingStore from Tabler match the adjacent customer flows.
The Iconify dependency and bundled payment logos were removed. Each choice has one
short description; a single inline selection message replaces the large repeated
notice. Fees and taxes remain available through the bill disclosure, while the
duplicate fee sentence and footer payment/table caption were removed.

The send action uses the shared Button's default primary theme variant, matching
selection across light and dark themes, rather than the previous ink variant.
The existing order-state, cart preservation, submission locking, offline retry,
and accessible radio behavior remain in place. No global design tokens changed.

Validation: responsive screenshots and browser checks cover 360, 390, 430, 528,
768, 820, and 1440 px, text zoom, keyboard, loading, error/retry, and confirmation.
Theme checks compare the button and selected radio colors in sage, rose, amber,
and emerald, in light and dark modes. Evidence remains in
`.impeccable/review/payment/`. This is a bounded in-thread refinement review;
the independent review in the earlier section refers to the initial implementation.

## Cart component alignment — 2026-10-14

The user's cart reference now governs the payment details: separate outlined
14 px option rows, 36 px secondary-colored circles with primary Tabler icons,
and a compact tinted reassurance strip. The bill disclosure uses the shared flat
Surface with the cart's ChefHat icon treatment and Order summary heading. Short
copy, bill disclosure, radio behavior, and the primary theme action are preserved.
The seven viewport, eight theme, text-zoom, keyboard, offline/retry, and demo-order
checks pass again, alongside TypeScript and changed-file ESLint.

### Payment wrapper

The heading, payment rows, and reassurance now sit together in the shared flat
Surface, matching the cart Order summary wrapper's border, background, 20 px
corners, and responsive padding. The bill summary remains a separate sibling.
The row reflow threshold accounts for the narrower space inside the wrapper.
