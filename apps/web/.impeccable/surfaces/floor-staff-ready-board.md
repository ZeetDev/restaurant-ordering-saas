---
version: 1
slug: floor-staff-ready-board
primary_target: apps/web/components/floor-staff/floor-staff-ready-board.tsx
related_targets:
  [
    apps/web/app/(staff)/floor-staff/ready-to-serve/page.tsx,
    apps/web/components/floor-staff/floor-staff-ready-board.module.css,
    apps/web/components/floor-staff/floor-staff-ready-board-loading.tsx,
    apps/web/data/static/floor-staff-ready.ts,
    apps/web/app/(staff)/floor-staff/ready-to-serve/loading.tsx,
  ]
---

# Ready to serve board

Mode: Operate. Floor staff repeatedly collect and deliver orders during service.
The user approved a draggable Kanban with natural-height tickets, oldest ready
orders first, and a mobile single-column queue. Static preview commands only.

## Direction contract

THESIS: Make the delivery handoff visible in three lanes, Ready → Picked up → Served.
Preserve kitchen ownership and allow only the next delivery transition.
OWN-WORLD: Inherit DM Sans, sage actions, warm neutral surfaces, semantic status
colors, pill controls, and the established staff shell. Bright restaurant lighting
calls for the existing light work area and crisp, readable order tickets.
STORY: Find the oldest ready ticket, check table, items and notes, pick it up, then
confirm delivery. Drag handles and explicit buttons perform the same preview command.
FIRST VIEWPORT: A compact heading and search precede three open, unboxed lanes
with simple ruled headers. Table numbers lead natural-height tickets, item quantities
align separately, and notes remain visible as inline text. Match Floor Service table
cards: one card boundary, 16/20 px padding, and a full-bleed footer rule separating
the order total from a quiet next-action link. Lane highlighting appears during drag only.
Below the board's comfortable width, status filters reveal one full-width queue.
FORM: User-selected Kanban extension, code-led; no concept seed required. Signature
interaction: lift a ticket, illuminate only its next lane, and settle it there while
counts and shared feedback update. Respect reduced motion and preserve oldest-first
priority rather than manual reordering. Offline, canceled, and invalid drops change nothing.
FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

Verification limitation: browser tools currently expose no available browser. Code,
route rendering, dependency compatibility, and mechanical design checks can be verified;
visual and pointer/touch behavior require a browser-enabled follow-up if unavailable.

## Implementation evidence

Implemented as an extension of the incumbent staff UI, with no durable visual-system
change. `DESIGN.md` and `.impeccable/design.json` remain unchanged. No raster assets
were introduced.

- Natural-height tickets use shared card radii, semantic card/border/text tokens,
  existing title/heading/body/caption sizes, and tabular numerals. Lanes have no
  enclosing border or surface; status icons and drag-only feedback retain semantic
  colors. Notes use inline text rather than inset boxes.
- Shared Button, Input, Badge, Skeleton, and FloorPreviewNotice components retain their
  established states. Search uses a 48 px control; quiet link actions, drag handles,
  and mobile filters use 44 px controls. FloorCount uses SlidingNumber with a static
  screen-reader value.
- At a content-container width of 52 rem, three lanes and drag handles appear. Below
  that width, status filters expose one full-width queue and explicit advance actions.
  Search supports table, order, and item lookup, with matching/total lane counts.
  Desktop lanes stretch to the tallest queue so a low ticket can move horizontally
  into an empty neighboring lane; individual ticket heights remain natural.
- `@dnd-kit/react` permits only Ready → Picked up → Served. Drag and button actions
  share the preview command, preserve oldest-ready-first ordering, announce the move,
  and restore focus. Offline, canceled, backward, and skipped-stage drops do not advance.
  Lift/drop feedback and position motion respect reduced motion.
- Static lane descriptions and empty states live under `data/static`; content-shaped
  loading reuses the same responsive board structure. Kitchen preparation remains
  outside floor-staff delivery ownership; all mutations remain preview-only.

Preexisting component drift: shared Badge uses Tailwind emerald/amber/sky ramps for
success/warning/info rather than the restaurant semantic ramps described in DESIGN.md.
This surface reuses those incumbent variants; it does not redefine or repair them.

## Finish and verification evidence

Independent finish review: **SHIP at source-only scope**; no material code findings,
with the installed dnd-kit API checked against usage. Reported validation passed:
TypeScript typecheck, targeted lint and formatting, mechanical design detector (`[]`),
and HTTP 200 responses for the route and its generated CSS.
Focused follow-up review identified short empty-lane drop areas beside long queues;
the board now uses `align-items: stretch`. Formatting passed again and HTTP 200 compiled
CSS confirmed that rule. The independent reviewer scored this fix **resolved at source
scope** and returned **SHIP at source-level scope**.

Browser surfaces were unavailable during this session. Rendered desktop/mobile layout,
pointer/touch dragging, keyboard interaction, focus behavior, contrast, and reduced-motion
appearance remain unverified in a browser. The source review and HTTP checks do not
establish those interaction or visual results.

## Screenshot-directed refinement

The user verified the working delivery flow and supplied dark-theme screenshots
identifying the nested lane/card boxes as the remaining design problem. Floor Service
table cards and its Ready to serve queue are the visual references for this refinement.
Removed permanent lane boundaries and fills, icon backplates, inset note surfaces,
item-list divider rules, and solid action buttons. Tickets retain one outline and
use the reference card's full-width footer divider, total hierarchy, and quiet action.
The loading layout follows the same open-column structure. Drag behavior, stretched
drop areas, responsive selection, counts, and guards are preserved.

Repeat TypeScript, targeted lint, formatting, route HTTP 200, and mechanical detector
checks passed (`[]`). The supplied screenshots establish the before/reference views;
an updated browser capture was unavailable in this session.
Fresh independent review returned **SHIP at source-only scope**, with no material
findings. Visual acceptance remains subject to the updated rendered view.
