# Floor staff table visit

## Prototype behavior fixes · 18 Oct 2026

Accepted and Preparing sample orders now have a separately labeled design-preview
control to step through Kitchen's preparation and ready updates. This allows a
manual-order walkthrough to reach pickup, serving, and bill handoff without adding
live operations or changing floor-staff ownership. When the ready-preview control
disappears, keyboard focus returns to the order. Clearing or restoring a visit
note creates a fresh unseen update; clicking the active requests or bills tab
acknowledges only its currently filtered records. Existing shared controls,
semantic tokens, and wrapping layouts are preserved.

In-thread source review found no further blockers in these changes. All 19 activity
and manual-order tests, web TypeScript checks, scoped ESLint, formatting, and the
design detector passed. Browser access remains unavailable, so desktop/mobile
rendering and live keyboard/touch interaction are not visually verified. No backend,
payment integration, global design-system changes, or new raster assets were added.

Primary target: apps/web/components/floor-staff/floor-staff-table-visit.tsx
Related target: apps/web/components/floor-staff/floor-staff-table-visit.module.css
Mode: Operate. Staff scan a visit, deliver orders, complete service requests, retain notes, and hand the bill to cashier.

## Direction contract

THESIS: A compact service ledger puts the next delivery action alongside its food items; the visit and bill remain easy to identify.

OWN-WORLD: Inherit the existing floor staff theme, DM Sans, semantic colors, quiet bordered records, real food thumbnails, and shared pill controls. Support the active light or dark theme through existing tokens.

STORY: Identify the table and visit, see outstanding service, advance Ready → Picked up → Served, then confirm bill handoff. Requests and notes remain distinct.

FIRST VIEWPORT: A compact back link precedes a table heading and manual-order action. A single service summary leads into a wide tabbed order ledger with a narrower running bill alongside. Notes follow the bill. Mobile stacks the ledger, bill, and note with full-width actions.

FORM: User-pinned existing staff design system; no new visual-world seed. Shared tabs and sliding numbers supply the interaction grammar. Actions update the existing preview provider and unseen-activity store.

Control refinement: Visit tabs use the same shared tonal variant and leading icons as Bill Handoff. Pickup and mark-served actions use the shared outline pill button variant, matching Review bill. Preserve their labels, state transitions, focus treatment, and disabled behavior.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

## Verification

## UX refinements

Picked-up status uses the delivery truck consistently with Ready to Serve. Closing the shared request composer (Close or Escape) restores focus to its trigger. The same composer is accessible from Service Requests with an active-visit selector and preserved visit drafts; creating a request opens the unfiltered Open queue. Table links to the read-only outcome gallery retain a validated table number so its return action opens the originating visit. These refinements remain local preview interactions; no operational API or payment behavior was added.

### Refinement verification

TypeScript, scoped ESLint, formatting, and the design detector passed. Five route checks on a separate preview at localhost:3001 returned HTTP 200; the originating-table return and invalid-table fallback were checked in rendered HTML. Port 3000 was serving 404 responses for this project's routes. Browser interaction and visual verification remain unavailable.

Finish review verdict: ship at code-only scope; no material findings or required fixes. This is not visual approval.

Recorded implementation checks passed: web typecheck, changed-file ESLint, and Prettier. The Impeccable detector returned `[]` (no findings). `pnpm test:activity` passed all 12 tests. HTTP checks for active Table 1, bill-requested Table 4, and free Table 6 returned 200 with the expected content and no route error.

Source review confirms reuse of shared buttons, badges, tabs, inputs, dialogs, notices, activity records, and content-shaped skeletons. The surface uses existing semantic color and card/inset radius tokens; typography inherits DM Sans. Dynamic counts and totals use FloorCount and FloorMoney, which wrap shared SlidingNumber with static screen-reader values. Container queries stack the ledger and bill, then introduce the desktop bill column and full-width narrow-screen actions. These are implementation observations, not rendered-layout verification.

The existing DESIGN.md and design sidecar remain unchanged; this surface extends the established staff theme without introducing global design decisions. Existing documentation describes the light palette, while shared runtime tokens also provide dark and alternate themes; this preexisting documentation coverage gap is outside this surface change.

Browser CUA inventory returned `apps: []` and `browsers: []`. No live screenshots or interaction verification were possible. Desktop/mobile layout, theme rendering, keyboard interaction, and touch behavior remain unverified in a live browser.

Existing local food imagery is reused through shared FloorOrderItems; no new raster assets were introduced.

## Preview flow corrections

The shared visit page receives newly started free-table visits. Visit note and
service-request drafts live in the preview provider and survive navigation.
Guest requests has an inline composer using static request types and the shared
square TextareaField, with validation and recoverable draft feedback. Empty-visit
and failed bill handoffs are guarded, with confirmation retained on failure.
Pickup, serve, request completion/undo/creation, manual orders, visit starts,
note saves, and bill handoffs also populate the provider's session history.

A footer link opens `/floor-staff/design-states`, a read-only order-outcome
gallery for pending, rejected, and canceled examples. The gallery does not
mutate billing. These states and all visit actions remain local design previews;
cashier retains settlement and visit closure ownership.

For these corrections, the independent finish reviewer returned ship at code-only
scope with no material findings. Web typecheck, scoped ESLint, 13 activity tests,
and five manual-order tests passed; the detector returned `[]`. Nine checked
routes returned HTTP 200 without placeholders or route-error screens. CUA
inventory returned `apps: []` and `browsers: []`; no current screenshots or live
interaction checks were available. This does not confer visual certification.
DESIGN.md and its sidecar are preserved; no new raster assets were introduced.
