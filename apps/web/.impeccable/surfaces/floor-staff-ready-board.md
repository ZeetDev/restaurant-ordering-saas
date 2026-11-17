---
version: 1
slug: floor-staff-ready-board
primary_target: apps/web/components/floor-staff/floor-staff-ready-board.tsx
related_targets:
  [
    apps/web/app/(staff)/floor-staff/ready-to-serve/page.tsx,
    apps/web/components/floor-staff/floor-staff-ready-board.module.css,
    apps/web/components/floor-staff/floor-staff-ready-board-loading.tsx,
    apps/web/components/floor-staff/floor-staff-service-shared.tsx,
    apps/web/data/static/floor-staff-ready.ts,
    apps/web/app/(staff)/floor-staff/ready-to-serve/loading.tsx,
  ]
---

# Ready to serve board

Mode: Operate. Floor staff repeatedly collect and deliver orders during service.
The user requested a Kanban-video-inspired layout and smooth dragging, adapted to
the existing restaurant theme, colors, and platform workflow. Static preview commands only.

## Direction contract

THESIS: Make the delivery handoff visible in three stages, Ready → Picked up → Served.
Kitchen owns preparation; floor staff can advance an order only to its next delivery stage.
OWN-WORLD: Inherit DM Sans, sage actions, warm neutral surfaces, semantic status
colors, pill controls, shared card shapes, and the established staff shell. This is
an ordinary extension within the current visual system, with no new identity.
STORY: Find the oldest ready ticket, check its table, items, amount, and kitchen note,
pick it up, then confirm delivery. Drag handles and explicit buttons use the same
preview command. Preserve age-based priority rather than manual reordering.
FIRST VIEWPORT: One Delivery board toolbar contains search and the oldest-first note.
The toolbar has an 18 px title with the sorting note beneath it, a wider search
field aligned right on desktop, and a quiet bottom divider. On narrow screens,
search stacks beneath the title and uses the full width. Loading follows this layout.
Each of the three lane sections, including its header, reuses the Tables & visits
panel's card background, border, 24 px padding, and 20 px corner radius. The outer
board wrapper is unboxed. Loading uses the same lane containers.
Each lane pairs its title with an adjacent count and short stage description. Compact,
natural-height tickets lead with the table. The card background is the drag surface;
links and action buttons retain their normal activation. Delivery status aligns
beside the table title, with the order ID below. Item names align left and readable
quantity pills align right, using the card width instead of stacking everything on
the left. Kitchen notes follow a light dashed divider. A divided footer pairs a
labeled total with a link-variant advance button. Tickets use a subtle mix of existing
background/card tokens for distinction from the lane. Lane bodies share their section's background. On desktop, lane
bodies grow to fit their tickets and use the page's main scroll; mobile exposes one selected stage.
FORM: Lift a ticket, retain a source ghost, highlight only its eligible next lane,
preview its sorted destination slot, and settle the overlay onto the live destination.
After advancing, select the next stage and move focus to the visible ticket or stage
control. Respect reduced motion. Offline, canceled, backward, and skipped-stage drops
must leave delivery state unchanged.
FINISH: Source review and checks establish source-level readiness only. Rendered
desktop/mobile layout and interaction acceptance require browser verification.

## Implementation evidence

- At a content-container width of 52 rem, three lanes appear. The
  board grows to its full content height, with no fixed height or nested lane scrollbars.
  Each lane grows independently with its content and keeps a 28 rem minimum height,
  instead of stretching to match the longest queue. Below that width, stage controls
  expose a single full-width queue; advance actions select the destination stage.
- Search matches table, order, and item text. Lane counts show matching/total values
  during search. `FloorCount` uses SlidingNumber alongside a static screen-reader value.
  Shared Button, Input, Skeleton, and Notice primitives retain established states;
  controls and table links retain at least 44 px touch targets.
- Each stage initially renders six orders. A full-width link footer with a divider,
  downward arrow, and animated remaining count reveals six more per click, disappearing
  once all matching orders are shown. Counts continue to represent the full queue.
  A moved order's destination batch is automatically revealed for focus and drop settling.
- Tickets use existing card, border, text, radius, and typography tokens. Lane ground
  and drag feedback derive from existing semantic tokens; there are no new colors,
  fonts or visual-system rules. Food thumbnails are documented below. Loading follows the board structure.
- `@dnd-kit/react` allows only Ready → Picked up → Served. The source remains as a
  faded ghost. Only the eligible next lane is highlighted; hovering it inserts a
  placeholder at the oldest-first sorted position with the measured ticket height
  as its exact minimum height.
- The overlay tilts during drag. A custom 250 ms settle resolves the live, remounted
  destination ticket and measures its destination
  rectangle. Translation, size, and rotation effects are canceled during cleanup,
  and destination visibility is restored. Ticket position reflow uses Motion with
  natural-height lane bodies, without shared cross-lane layout projection.
- Reduced motion disables position travel and the custom drop animation. Move
  announcements and focus restoration are implemented; pointer, keyboard, and mobile
  results have not been observed in a rendered browser during this task.
- Success feedback appears below the board so it does not shift the board before
  the drop settles. Offline feedback stays above it through
  `FloorPreviewNotice showFeedback={false}`. The additive prop defaults to `true`,
  preserving other callers' feedback behavior.
- Fixtures remain under `data/static`, commands remain preview-only, and existing
  online, cancellation, and valid-next-stage guards remain in place. This does not
  connect real operations or change kitchen, cashier, or visit ownership.

## System consistency

No durable visual-system modifications are warranted. `PRODUCT.md` and `DESIGN.md`
remain the governing product and visual contracts; this task changes neither and
does not generate or change a `.impeccable/design.json` sidecar. Surface composition
and drag behavior stay in this brief rather than becoming global design rules.
Item names have 36 px local transparent PNG thumbnails using next/image, with empty
alt text beside the visible item name and native image dragging disabled. The static
image mapping lives in data/static/floor-staff-ready.ts. Thirteen matching food/drink
cutouts were generated with built-in image_gen, including a transparent lime soda
replacement for the previous rectangular menu photo. Generation prompts and original paths are recorded in
.impeccable/imagegen/floor-delivery-prompts.json at the repository root.

## Finish and verification evidence

Final independent reviewer verdict: **SHIP at source-only scope**. All three findings
from the preceding source review were resolved, including animation-effect cleanup;
no blockers remain within the reviewed source scope.

Reported validation on the final implementation passed: web `tsc --noEmit`, targeted
ESLint for the board, loading component, and shared service component with zero
warnings, and Prettier for all four implementation files. The ready-to-serve route
returned HTTP 200 and contained Delivery board and fixture order R-188.
The mechanical design detector returned `[]` once on the original three board target
files before the final review fixes. It was not rerun after those fixes and does
not cover the later shared-notice edit.

Browser inventory was empty and in-app browser creation was unavailable. Rendered
desktop/mobile layout, pointer/touch dragging, keyboard interaction, focus behavior,
contrast, scroll behavior, and reduced-motion appearance remain unverified in a
browser. Source review and route availability do not establish visual acceptance.
