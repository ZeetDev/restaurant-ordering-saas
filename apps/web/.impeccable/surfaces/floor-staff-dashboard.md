---
version: 1
slug: floor-staff-dashboard
primary_target: apps/web/components/floor-staff/floor-staff-dashboard.tsx
related_targets:
  [
    apps/web/data/static/floor-staff-dashboard.ts,
    apps/web/components/floor-staff/floor-staff-preview-provider.tsx,
  ]
---

# Floor dashboard

Scope: F1 dashboard content and its visit/task interactions. Mode: Operate.
Penpot is the content reference; inherit the accepted shell and DESIGN.md.

## Direction contract

THESIS: Make the next guest-facing action immediately visible beside table context.
OWN-WORLD: Existing DM Sans, semantic status colors, shared shadcn/Base UI controls,
20 px panels, pill fields and controls. Honor the current theme.
STORY: Scan floor demand, find a table, pick up and serve food, complete a guest
request, or confirm bill handoff to cashier. Fixture data is visibly labeled.
FIRST VIEWPORT: Four compact linked summaries above a two-column workspace: a
searchable table grid on the left and oldest-first food/service queues on the right.
On mobile the priority queue precedes tables. Opening a table protects focus in an
accessible visit dialog with orders, notes and confirmed bill handoff.
FORM: Direct F1 extension of the established shell; code-led, no seed required.
Signature interaction: shared task state updates table labels, queues and shell counts.
FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

Constraints: preview only; floor staff do not prepare food, settle payments or
close paid visits. Prevent duplicate transitions and preserve state offline.
Other floor routes remain outside this dashboard increment. No analytics chart.

## Documentation outcome

F1 extends the accepted shell and incumbent visual system: inherited DM Sans,
warm neutral and existing dark theme tokens, semantic status labels and colors,
and shared shadcn/Base UI Button, Card, Tabs, Input, Textarea, and Dialog. Standard
controls retain pill shapes and at least 44 px touch targets; panels use the
existing 20 px radius. Mobile stacks priority queues before tables, and the
shared dialog preserves focus and scrolls within the viewport. Changing summary
and queue counts use SlidingNumber with static screen-reader values. Loading
uses shared content-shaped skeletons; route errors use Notice and a retry action.
No new shipping raster assets or material visual-system drift were found in
this extension; DESIGN.md and the design sidecar retain their incumbent authority.

The finish reviewer returned ship for the scoped static preview after the
Table 1/Table 10 feedback collision was fixed with structured, exact table
identity. Desktop, 390 px, 320 px, dark-theme, and interaction checks passed;
final web/UI TypeScript, scoped ESLint, detector, and diff whitespace checks
passed. This records the reviewer's disposition, not a production-operations
verdict: fixtures and simulated transitions remain explicitly preview-only.

## Dark-mode correction

Floor status labels and shell counters now use the common Badge component's
success, warning, info and neutral variants. Shared semantic tokens provide dark
success/warning/error/info surfaces for task panels and notices, including dialogs
rendered through portals. Table filters use the common tonal Tabs variant, and
pickup controls use the shared outline Button. The accepted layout is retained.
Browser checks cover both themes and existing interactions; dark badges and ready
panels meet at least 4.5:1 text contrast without light status backgrounds.
