<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Temporary local demo data and authentication

Use local demo mode for development until the database integration is ready.
Run `pnpm --filter web dev` and keep
`NEXT_PUBLIC_APP_MODE=local` in `apps/web/.env.local`.

- Define initial mock records under `apps/web/data/static/`. Use the existing
  restaurant preview model and the server-side local demo store for account,
  onboarding, and restaurant changes. The app creates
  `apps/web/.local-demo/data.json` from the web app working directory on first
  signup. Keep the directory out of Git and use synthetic account details.
- Each owner signup starts a separate restaurant workspace. Staff receive
  generated usernames and passwords through private owner sharing or single-use
  email activation links. Earlier setup codes and invitation links remain compatible.
  Resolve identity from the local session on the server. Never use a
  `staff` query parameter as identity in local mode.
- Send new local owners through onboarding. Save restaurant details and setup
  drafts with their workspace so they can resume incomplete setup and reuse the
  saved data when the database integration is ready.
- The local mode is for loopback development. It uses owner email/password
  accounts and staff usernames with generated passwords. Optional staff
  invitation delivery uses Resend when server credentials are configured.
  Google, owner email verification, and self-service recovery require the connected auth provider. Guest ordering and all payments
  remain simulated. Signed-in tabs preview their saved workspace; anonymous guest
  tabs use the standalone fixture.
- Keep `NEXT_PUBLIC_APP_MODE=preview` for the standalone design deployment and
  `NEXT_PUBLIC_APP_MODE=live` for database integration. Replace the local auth
  and storage adapters during integration. Demo sessions, fixtures, and simulated
  operational results must stay out of live data.

## UI direction (all surfaces)

Before planning, designing, reviewing, or changing any UI, read `PRODUCT.md` and
`DESIGN.md` in full. Re-read `DESIGN.md` at the start of every new UI task, including
in a new chat. Customer ordering tasks must also read `CUSTOMER_ORDERING_UI.md`.

The user-selected visual direction is **Google Material 3 Expressive**, inspired by
Pixel phones, Pixel Watch, and current Google app interfaces. Apply it consistently
to the public landing page, authentication, customer food ordering, and every owner,
admin, manager, kitchen, floor staff, and cashier panel. Use purposeful tonal color,
expressive type hierarchy, rounded native shapes, clear grouping, prominent primary
actions, and responsive Material interaction feedback. A screen assembled from
default components still needs deliberate composition and hierarchy.

**Keep UI copy minimal and purposeful.** Use short, specific text that helps
users understand the screen, make a decision, take action, or recover from an
error. Remove filler, decorative labels, redundant headings, and paragraphs
that repeat what the interface already shows. Preserve accessible labels,
essential instructions, and meaningful feedback.

`DESIGN.md` owns the visual direction and official reference links. Older surface
briefs, screenshots, or generated design metadata must not restore a conflicting
visual system. Preserve their product content and workflows. Match the expression
to the task: richer imagery and composition on marketing, food-first customer
ordering, and calm, quickly scannable operational panels.

Keep native M3E control defaults and direct imports from
`@workspace/ui/components/m3e/*`. Express the direction through native variants,
semantic tokens, and page composition; do not add another control library, custom
sizing wrappers, or route-specific control restyling. Pixel Watch is a reference
for glanceability and feedback, not a request for a watch app or round web layouts.

## Generated images: individual PNG stickers

Whenever creating an image asset, including in a new chat, follow the sticker
image contract in `DESIGN.md` unless the user explicitly requests another style.
Generate one standalone sticker per PNG: one coherent subject, playful flat
illustration, a thick white border following its silhouette, and a genuinely
transparent background. Match the user's illustrated sticker reference, not its
multi-sticker sheet layout. Do not deliver a collage, collection, JPG, or an image
with a baked-in rectangular background. Preserve the full white edge and enough
transparent padding. Interface icons still use native Material Symbols.

## Shared typography (all app surfaces)

Use `Typography` for app-owned headings, descriptions, paragraphs, captions,
inline text, and text links whenever building or updating UI. Import it directly
from `@workspace/ui/components/m3e/typography`. Choose the visual role with
`variant` (such as `H1`, `S2`, `S3`, or `B1`) and the semantic HTML element
with `as` (such as `h1`, `h2`, `p`, or `span`). Follow the page’s heading
hierarchy. See `DESIGN.md` for the available roles and their intended uses.

For text links, use `as={Link}` with Next.js `Link`, a real `href`, and
`tone="link"` for internal navigation. Use `as="a"` with a real `href` for
external links and same-page anchors. Keep native M3E controls’ built-in
typography and accessible labels, and use the shared font stacks with their
natural letter and word spacing.

## M3E component selection before building

**Check the design system first on every UI task, including every new prompt and
new chat.** Before creating or changing a page, card, widget, form, or interaction,
review the relevant examples under
`apps/web/app/(public)/design-system/` and their rendered `/design-system` pages.
Use this gallery as the project's component and composition reference alongside
`DESIGN.md`.

- Start with `/design-system` and inspect the sections relevant to the task.
  For cards, check `/design-system/card`, including Foundations, Guest ordering,
  Staff operations, Owner & admin, and States. For other UI, check the relevant
  native M3E, typography, buttons, badges, search/filter, record-action, bulk-action,
  and feedback examples already present in the gallery.
- Follow each example to its implementation in
  `apps/web/components/design-system/` and the shared component source in
  `packages/ui/src/components/m3e/`. Reuse the existing components, supported
  variants, compositions, and shared behavior that fit the requested workflow.
  Keep native controls imported directly from `@workspace/ui/components/m3e/*`.
- Carry the relevant focus, pressed, selected, disabled, loading, empty,
  unavailable, pending, confirmed, and retry states into the implementation.
  Check compact and wide layouts and light and dark themes where applicable.
- When a reusable pattern is missing, extend the shared design system and add
  a gallery example as part of the feature. Keep sample records and simulated
  results in the design preview, and connect app compositions to their authorized
  data and actions.

If the rendered gallery is unavailable, inspect its route, showcase, and shared
component source, continue the implementation, and report the rendered checks
that remain unverified.

For every UI implementation task, including in a new chat, inspect the available
components in `packages/ui/src/components/m3e/` before choosing the screen's
controls. Think through the user's task, content, hierarchy, device sizes, and
interaction states, then select the Material 3 Expressive components that best
fit the design. Read the relevant source APIs and compare suitable candidates;
use `/design-system/m3e` to inspect their rendered options when needed.

Choose modern supported variants and composition deliberately. Consider native
search, chips, tabs, button groups, navigation, sheets, dialogs, and other relevant
components instead of reaching automatically for the same few controls. Make
routine component choices independently using design judgment. Use only options
the installed source actually supports, preserve native defaults, and import
directly from `@workspace/ui/components/m3e/*`. Follow the selection workflow in
`DESIGN.md`; do not invent substitute primitives or add a second UI library.

When you use a tooltip on any app surface, include a relevant Material Symbols
Rounded icon alongside its text inside `TooltipContent` using the native M3E `Icon`.

Whenever you create a text input, number input, textarea, select, combobox, or
similar data-entry field on any app surface, add a concise, field-specific
placeholder for the empty state and a relevant leading (left-side) Material
Symbols Rounded icon using the native M3E `Icon`. Keep the field's accessible label.

Whenever you build a price input on any app surface, import `Input` directly from
`@workspace/ui/components/m3e/input` and use `<Input variant="price" />`.

Whenever you use a date picker on any app surface, use the shared M3E component in
[date-picker.tsx](packages/ui/src/components/m3e/date-picker.tsx). Import `DatePicker`
or `DatePickerModal` directly from `@workspace/ui/components/m3e/date-picker`.

Use 12-hour time with AM/PM for user-facing clock times on all app surfaces.
For time selection, import `TimePicker` or `TimePickerModal` directly from
`@workspace/ui/components/m3e/time-picker` and use its default 12-hour mode.

Whenever you use the native M3E `Switch` on any app surface, pass the `icons` prop
(`<Switch icons />`) to show icons on the thumb in both checked and unchecked states.

## Haptics (all interactive UI)

Production-ready haptic feedback is a standing requirement for this app. At the
start of every UI implementation task, including in a new chat, read the haptics
contract in `DESIGN.md` and identify the appropriate interactions before building.
Implement subtle, consistent haptics as part of the feature, not a later polish
TODO. Apply this across customer ordering, authentication, landing-page actions,
and all role panels where tactile feedback helps the task.

Reuse one shared behavior adapter under `@workspace/ui/behavior/*`, preserve native
M3E controls, provide a persisted Haptics on/off preference, and keep unsupported
devices working silently. Verify current Android and iPhone Safari support before
adopting a package; `@haptics/react` is the current candidate, not a guarantee of
Safari support. Never compromise accessibility, navigation, forms, or payment
behavior to force vibration. Keep visible and accessible feedback, distinguish a
tap from confirmed success, and test on real supported phones before claiming
production readiness. Follow the complete contract in `DESIGN.md`.

## Restaurant contacts and staff panel access

- Use `RestaurantPhoneField` for phone entry across the app, including restaurant,
  WhatsApp, extra contacts, and staff contact forms. Use the restaurant's selected
  country or territory. Show its calling code as a fixed prefix and accept the
  national number in the editable field. Use shared country-specific validation
  and save valid numbers in international E.164 format. Opt these fields out of
  identity autofill where supported.
- Request device location only after the user activates the address action. Fill
  the editable address with the reverse-geocoded result when it matches the
  selected country. Keep manual entry available during permission or lookup errors.
- Store onboarding details and team panel selections in the server-backed local
  workspace. Offer Manager, Kitchen, Floor staff, and Cashier as independent
  selections. A team member can receive one, several, or all four panels. Keep
  Owner access separate and check each panel and its commands against the local
  authenticated staff record. Legacy single-role records retain their role access.
- Create local staff access from a name, selected panels, and optional email.
  With no email, generate a unique username and strong password on the server
  and show the current password to the owner for private sharing. With email, use
  Resend to send a single-use 24-hour activation link. At `/staff-activate`,
  explicit activation generates the password, shows credentials once, creates
  the staff session, and offers Go to dashboard. GET/page loads must never
  activate an account. Keep activation tokens in URL fragments and persist only
  their hashes. Sign-in uses password hashes. At the user's explicit request,
  local staff also have an encrypted current-password record for owner viewing.
  Keep its AES-GCM key in the ignored `.local-demo/staff-credentials.key` file,
  bind ciphertext to the account and current password hash, and update it on every
  staff password creation/change. Never persist plaintext passwords or return
  credential records from workspace reads. Retrieve passwords through the
  same-origin, owner-only staff-access action; staff, managers, and other restaurants
  must never retrieve them. Refresh owner views after a staff password change.
  Older hash-only accounts need a password change/reset before viewing is available.
  The owner can reset access, replace or
  revoke invitations, and use manual sharing when email is unavailable. Resetting
  access closes existing sessions. Staff can change passwords under Your account.
  Owner email accounts remain independent of staff usernames and optional email.
  Keep local adapters isolated from preview and live authentication.
- Staff email uses server-only `RESEND_API_KEY` and `STAFF_EMAIL_FROM` plus the
  trusted `NEXT_PUBLIC_APP_URL` origin. Keep email credentials out of client
  bundles and Git. Use the shared invitation template and Resend idempotency keys.
  Show sending confirmation only after provider acceptance and preserve errors
  and a manual-sharing path when credentials or delivery are unavailable.
  Disable open/click tracking on the transactional sender domain. Localhost
  activation links work on the same development PC. A hosted rollout requires
  database-backed authentication and a reachable HTTPS origin.

## Customer ordering UI

Before planning, designing, reviewing, or changing any customer ordering screen, read
`CUSTOMER_ORDERING_UI.md` in full. Treat it as the required design and implementation
contract for that surface. Re-read it at the start of every new customer ordering task,
even when the prompt does not mention the file.

This requirement applies to Codex, Cursor, Claude, and any other coding agent working in
this repository. `CLAUDE.md` imports this file, and Cursor and Codex load `AGENTS.md`
directly.

- When a screen uses `FilterPanel` (for example Find your dish), keep **Clear all**
  only inside that panel footer. Do not add a second Clear all on the page toolbar,
  beside filter chips, or next to sort/group/view controls. Guests remove individual
  applied chips with each chip’s dismiss control; bulk clear stays in the filter sheet.

## Customer ordering design phase

The customer flow is currently a static, clickable design prototype. The temporary
`customerDesignPreview` flag in `apps/web/data/static/customer-design-preview.ts`
bypasses live connection, payment, checkout-validation, and visit restrictions.
Keep sample data under `apps/web/data/static/` and all feedback screens accessible
through `/design-system/checkout`; do not hide unfinished designs behind live guards.
Keep navigation, quantities, notes, selections, and preview transitions functional.
No preview action sends a real order, service request, bill request, or payment.

When real development starts, disable this flag and replace the preview adapters
and seeded sessions with restaurant/table/visit-scoped server data. Restore every
condition below and every screen in Penpot's `05 · Customer Ordering`, including
unavailable items, cart review, payment processing/pending/failed/canceled/success,
counter confirmation/completion, rejection/refunds, offline recovery, billing,
ordering paused, visit ended, table reset, and visit complete. Restore server price
and availability validation, restaurant-enabled payment methods, staff acceptance,
payment-provider/cashier confirmation, authoritative bill totals and paid balances,
idempotency, live updates, and visit privacy. Never carry preview URL overrides,
button-driven success, seeded orders, or simulated outcomes into real operations.
Keep the route error boundary for unexpected errors; fix render errors rather than
silencing them. Verify all real-state conditions before enabling customer ordering.

## Customer ordering feedback and visit states (real development)

The customer ordering flow already includes dedicated feedback and visit-state screens.
When the flow is connected to real data, preserve these screens and their conditions;
do not replace them with generic toasts, spinners, or page-local messages.

- **Table bill**: Show accepted, non-rejected orders and server-authoritative totals.
- **Request bill confirmation**: Ask for confirmation before creating a bill request.
- **Bill requested**: Show only after the server accepts the request.
- **Bill settlement locked**: Block new orders while the server reports that the bill is
  being settled and the total is fixed.
- **Visit complete**: Show only after authoritative payment settlement or visit closure.
- **Request sent**: Show only after the server accepts a service request, and retain the
  submitted request label/message.
- **Connection lost**: Use for offline or failed live-connection conditions while
  preserving the customer's cart and visit context for recovery.
- **Ordering paused**, **Table visit ended**, and **Table reset in progress**: Drive these
  from authoritative server visit state.
- **Something went wrong**: Reserve this for unexpected route/render failures and include
  a retry action. Keep expected action or validation errors inline with the action.

When making these states dynamic:

- Replace the preview-only methods in
  `apps/web/lib/customer-visit-adapter.ts` with visit-scoped, server-authorized commands
  and live state updates (SSE, WebSocket, or polling).
- Treat `apps/web/lib/customer-visit.ts` as the shared visit and bill status vocabulary.
  Update the types, store, server mapping, and screens together if that vocabulary changes.
- Let the server determine order, bill, payment, and visit success. Query parameters,
  redirects, and client-side timers must never be treated as proof of success.
- Use idempotency protection for service requests, bill requests, order submission, and
  payment actions so retries cannot create duplicates.
- Preserve the cart, accepted orders, and last service request across reconnects and other
  recoverable failures.
- Keep `apps/web/components/customer/customer-state-screen.tsx` as the shared visual
  pattern and `apps/web/components/customer/customer-visit-gate.tsx` as the global state
  mapper unless a deliberate replacement is made across the whole flow.
- The scenarios in `apps/web/data/static/customer-visit.ts` are development-only visual
  fixtures. They must not become production truth.

## Floor staff & service UI

Penpot's `02 · Floor Staff & Service` has been reviewed as the content and workflow
reference for this flow. Its six desktop wireframes cover:

- F1 · Floor Dashboard
- F2 · Table Visit Detail
- F3 · Ready to Serve
- F4 · Service Requests
- F5 · Manual Order
- F6 · Floor History

Treat these designs as product knowledge, not production-ready layouts or a pixel-copy
contract. During implementation, preserve the intended content and workflow while
creating production-ready UI using `PRODUCT.md`, `DESIGN.md`, and `@workspace/ui`.
Resolve wireframe overlaps, small text and controls, inconsistent sample counts and
statuses, and missing interaction states rather than reproducing them.

Every screen must work well on both desktop and mobile. Design mobile layouts deliberately:
collapse desktop navigation, stack dense records and panels, keep primary actions easy
to reach, and preserve readable text and touch targets of at least 44 by 44 pixels.
Verify the complete flow at both desktop and mobile widths.

Preserve the role boundaries and workflow:

- Floor staff manage tables and visits, guest service requests, staff-assisted orders,
  visit notes, and bill handoff to cashier.
- Kitchen owns preparation. Floor staff see kitchen status and handle
  `Ready → Picked up → Served`; provide the actions and feedback for each transition.
- Service requests remain separate from food orders and kitchen tickets, with a simple
  open/new-to-completed flow. Do not add an assignment maze or an In Progress status.
- Manual orders join an active table visit. Free tables without a visit and visits locked
  for bill settlement cannot receive food orders. Preserve sold-out handling, quantities,
  item editing/removal, notes, review, and submission feedback. The reference workflow
  sends staff-created orders to Kitchen as Accepted.
- Bill handoff needs clear confirmation and feedback, with ordering locked when handoff
  starts. Cashier owns payment settlement and visit closure; floor staff never record
  payment or mark a visit Paid.
- Floor History is read-only and supports order/table lookup and service handoff context.

Design the missing detail views, confirmations, loading, empty, validation, action-error,
and connection-recovery states as part of implementation. Keep counts and status labels
consistent across the shell and screens. Use static fixtures for design previews; when
connecting real operations, use server-authorized state and commands for transitions,
locks, and success, with duplicate-action protection and recovery that preserves work.

## Unseen activity badges (all pages and roles)

Use the shared red activity badge convention whenever new or changed information needs a
user's attention. Apply it consistently as pages and roles are implemented. A red badge
means **unseen information**, independently of workflow status or outstanding work.
Checking an item clears its badge, not its Ready/Open/Completed status or workload count.

- Reuse `ActivityProvider`, `ActivityBadge`, `ActivityRecord`, `useActivity`, and
  `useActivityAcknowledgement` and `useActivityOpened` from `@workspace/ui/behavior/activity`, with event types and
  persistence from `@workspace/ui/lib/activity-store`. Do not create page-local unread
  flags or separate badge storage systems.
- Supply stable event/resource IDs and meaningful revisions. New orders, requests,
  status/content updates, completion results, and bill handoffs can create unseen
  activity. Prefer authoritative event IDs or server revision numbers in real
  operations. Elapsed time, sorting, filtering, polling, and ordinary rerenders must
  never create a new revision. Deduplicate reconnects and repeated events.
- Aggregate unseen items into the relevant desktop/mobile navigation, tabs, dashboard
  summaries, and table/group markers. Mark the corresponding record too. Existing
  operational counts remain separate; never use outstanding totals as unread counts.
- Acknowledge only on an explicit click/tap (including keyboard activation) of the
  badge/item, or when the user opens its page, details, tab, or loaded batch. Never clear
  badges on hover, focus alone, scrolling, viewport visibility, elapsed time, or merely
  receiving an update while the page is open. `useActivityOpened` acknowledges only the
  current snapshot for an explicit opening key; later arrivals stay unread until another
  click or opening. Keep hidden tabs, filtered records, unloaded batches, and drag
  overlays unread. Actions can acknowledge their previous revision with
  `useActivity().acknowledge`; new resulting revisions need a click or explicit opening.
- Keep acknowledgements across navigation, refreshes, and browser tabs. Every provider
  scope must identify environment (preview/live), restaurant, authenticated user, role,
  and any required floor/visit boundary. Never share one live user's read state with
  another user, restaurant, or role. The floor preview uses an explicitly separate demo
  scope. Blocked/full storage must not break the workflow; session-only reads may be
  used as a fallback. Cross-device reads require server persistence when live data is
  implemented; localStorage is only browser persistence, never operational truth.
- Use a red dot plus the visible `New` label on ordinary markers and readable
  screen-reader text. A compact dot is permitted on constrained icon controls with an
  accessible label. Never convey unread state by color alone. Numeric unseen badges
  use `SlidingNumber` with a static screen-reader value. Standalone dismissible badges
  use `ActivityBadge.onAcknowledge` (or `FloorActivityBadge interactive`) with a keyboard
  accessible 44-pixel target. Inside existing links/buttons, keep the badge a span and
  let the parent open/acknowledge the item; never nest buttons. Avoid blinking/pulsing alerts.
- Keep preview events derived from fixtures under `apps/web/data/static/` and preview
  actions. Do not invent live arrivals, simulate server success, send real operations,
  or mistake seeing an activity for accepting/completing an order, request, or payment.

The floor staff adapter is `apps/web/lib/floor-staff-activity.ts`; its group/record
markers are in `apps/web/components/floor-staff/floor-staff-activity.tsx`. Use this
pattern when wiring other roles to their own authorized data and audience scope.
Run `pnpm test:activity` on Node 22.18+ to check persistence, audience isolation,
view acknowledgement, and the floor event adapter.

## Static UI data and shared implementation

- Store reusable static or mock application data under `apps/web/data/static/`. Keep it
  separate from route files and presentational components so it can be replaced by real
  data access without rewriting the UI.
- Reuse components, tokens, and general-purpose interaction logic from `@workspace/ui`
  before creating page-local primitives. Add shared behavior to the UI package when it is
  useful across multiple screens.
- Use `@workspace/ui/behavior/sliding-number` anywhere a visible numeric value changes
  dynamically. Preserve a screen-reader-readable static value alongside the animation.
- Customer-facing menu items with an image region must use a real local image asset. Never
  ship an empty image box, blank placeholder, or broken remote image as finished UI.

## Horizontal scroll edge fades (all surfaces)

Whenever a horizontal carousel, chip rail, or scroll strip can clip slides at the
left or right edge, use the shared edge-fade system. Do not invent page-local
fade overlays or one-off edge divs.

- For M3E `Carousel`, pass `edgeFade` (`true` or props such as `color` / `width`).
  Import `Carousel` from `@workspace/ui/components/m3e/carousel`. Customer
  place-order rails must set `edgeFade` on every horizontal carousel (menu
  category chips, home favourites, categories, services, and any later guest rail).
- For non-carousel horizontal overflow, wrap with `ScrollEdgeFade` from
  `@workspace/ui/components/m3e/scroll-edge-fade`. The shared component fades
  with same-hue relative-color alpha stops. Do not paint bare `transparent`
  color stops in app code — they mix through black and read as a hard grey band.
- `color` is optional: omit / `"auto"` samples the nearest opaque parent
  background. Pass a token (`background`, `surface-container`, …) or any CSS
  color to override. Put **full** page-gutter bleed on the carousel /
  `ScrollEdgeFade` wrapper (e.g. `-mx-4 px-4` matching the section `px-4`) so
  the veil starts at the screen edge — never only `-mx-1` on an inset rail.
- Tune `width`, `height`, `opacity`, `easing`, `side`, and `zIndex` through props.
  Prefer ~44–52px with `easing="ease"`. Carousel `edgeFade` follows Embla
  overflow with a small scroll-progress gate so a false start edge never paints.
- Fades are decorative (`aria-hidden`, `pointer-events-none`) and must not block
  taps on chips, cards, or carousel drag.

## Shared page container (non-admin pages)

Whenever creating a non-admin page, use `PageContainer` from
`@/components/layout/page-container` for its content, header, and footer alignment.
It provides the common container class, centered width, responsive horizontal gutters,
and CSS variables in `page-container.module.css`. Omit `size` to use `default`;
choose `sm`, `md`, or `lg` only when the content needs a different measure. Use the
`as` prop to preserve semantic landmarks. Keep vertical spacing and page composition
at the call site; do not duplicate container widths or horizontal gutters per route.
This is a page layout component, not a wrapper for sizing native M3E controls.

Current adoption covers landing, authentication (including feedback/loading/error
screens through `AuthShell`), and onboarding (preview and live). Do not add it to
admin panels. Other existing surfaces are not migrated by this change; when working
on customer ordering, preserve its required 820 px shell and safe-area behavior.

## Native M3E reset

The user explicitly requested native M3E defaults and removal of custom control sizing,
spacing, padding, typography, and compatibility wrappers. This supersedes earlier
product-specific control size rules. Common controls live only in
`packages/ui/src/components/m3e/`; import them directly. Preserve the shared business
behavior in `@workspace/ui/behavior/*` and application route compositions without
recreating a second visual component system. See `DESIGN.md`.

Use `Select`, `SelectTrigger`, `SelectValue`, `SelectContent`, and `SelectItem`
directly from `@workspace/ui/components/m3e/select` for fixed-option dropdowns on
every app surface. Do not use `NativeSelect` or a raw HTML `<select>` in app UI.
Keep the searchable M3E combobox for fields that need filtering or custom entry.

In the onboarding menu item editor, put drag handles directly on the choice-group
rows. Keep the keyboard and up/down controls available and preserve the order
when the item is saved. Keep dependent groups after the group they follow.

<!-- BEGIN:turborepo-agent-rules -->

# This is NOT the Turborepo you know

Turborepo configuration, task behavior, and CLI commands can vary between installed versions and may differ from your training data. Resolve the `turbo` package from this file's directory or relevant workspace; in monorepos, it may not be visible from the repository root. For example, run `node -p "require.resolve('turbo/package.json')"` from a workspace that depends on `turbo`.

Read `docs/README.md` inside that installed package first, then read the relevant pages from its `docs/` directory before changing Turborepo configuration or commands. Heed deprecation notices. These bundled docs match the installed package version and are available without network access.

This block is written and re-added by `turbo` before repository-scoped commands when an AI agent is detected. In the Turborepo source repository, its template is defined in `crates/turborepo-cli/src/cli/agent_guidance.rs`. Removing the managed block while updates are enabled means a later qualifying invocation will add it again. Set `"agentGuidance": false` in the root `turbo.json` or `turbo.jsonc` to opt out; this does not remove an existing block. Keep the block committed with your work to avoid an uncommitted change on the next agent invocation.
<!-- END:turborepo-agent-rules -->
