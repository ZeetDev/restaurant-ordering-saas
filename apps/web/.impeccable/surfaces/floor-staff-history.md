---
version: 2
slug: floor-staff-history
primary_target: apps/web/components/floor-staff/floor-staff-history.tsx
related_targets:
  [
    apps/web/data/static/floor-staff-history.ts,
    apps/web/components/floor-staff/floor-staff-history.module.css,
    apps/web/app/(staff)/floor-staff/history/page.tsx,
  ]
---

# Floor staff history

Scope: F6 floor history lookup and service-handoff context. Mode: Operate.
The floor-staff contract, DESIGN.md, and incumbent shell are the visual authority.
The open toolbar in `floor-staff-queues.tsx` and restrained grouping in
`floor-staff-bill-queue.module.css` inform this surface's composition.

## Direction contract

THESIS: Give floor staff one trustworthy chronological service ledger where any past
order, request, bill handoff, or table visit can be found without turning history into
an analytics dashboard.

OWN-WORLD: Inherit DESIGN.md, DM Sans, warm neutral surfaces, semantic status colors,
shared shadcn/Base UI controls, pill fields, 20 px panels, and the responsive floor shell.

STORY: Search or narrow the record by date, activity, outcome, team member, table, and
sort order; scan the result; open only the record whose audit and handoff context matters;
export the same filtered truth when a shift handoff needs it.

FIRST VIEWPORT: Present the service-history heading and export action, tonal activity
category tabs with preview-ledger counts, an open search/date/sort toolbar, and the start of
one date-grouped ledger. Reveal outcome, team member, and table filters progressively.
Keep the selected sort visible in its field and above the records. Mobile stacks the
toolbar and record content while preserving the same ledger and 44 px action targets.

FORM: Established-world F6 redesign matching the other floor-staff pages; code-led.
Signature interaction: progressive filters with explicit removable state and read-only
inline service/audit expansion. Use shared controls and existing warm neutral/sage tokens
rather than introducing a new visual identity.

FINISH: Require desktop and mobile captures and interaction checks for filters, custom
dates, pagination, audit expansion, and CSV export before visual sign-off. Support the
implementation with the design detector, typecheck, scoped lint, and source review.
No new motion or image assets are introduced.

Constraints: history is read-only. Preview data stays under `apps/web/data/static/` and
never claims to be production truth. Floor staff do not settle payment or close visits;
the ledger may show authoritative completed outcomes without providing those commands.

## Documentation outcome

Implemented as an established-world, code-led Operate-mode redesign: a single responsive,
date-grouped service ledger with tonal category tabs, an open toolbar, progressive
secondary filters, removable filter chips, and inline audit/handoff details. Pagination
shows seven records per page; category counts describe the complete preview ledger while the
record range reflects the current filters. Visible changing counts use SlidingNumber
with static screen-reader values.

Search covers record content and audit context. Custom dates expose labeled inputs,
constraints, and a shared accessible error when the start is after the end; invalid ranges
yield no results and prevent export. Empty results offer filter recovery. CSV exports all
filtered records in the selected order, including records beyond the visible page, and
provides download-started or error feedback with a date-preset/range-aware filename.
Canceled records show “No charge”; expanded details label their amount as canceled value,
not charged. History offers no operational mutation or payment/visit-closure command.

The implementation reuses the floor shell, shared UI controls, warm neutral/sage palette,
and DM Sans. The original fixture under `apps/web/data/static/` remains unchanged. No
global product guidance, design tokens, configuration, motion, or image assets changed.

## Verification outcome

Disposition: recapture. Source review supports the redesign and found no material blockers;
the minor outcome-chip wording issue was corrected to use `resultLabels[result]`.
Visual sign-off remains pending desktop and mobile capture and browser interaction checks.

For this revision, web TypeScript checking and targeted ESLint passed, Prettier was applied,
and the design detector returned `[]` (zero findings). A local GET of
`/floor-staff/history` returned HTTP 200 with the expected redesigned content. These checks
support source correctness and route rendering; they do not establish visual fit or
interactive behavior in a browser.

The browser inventory exposed no apps or browsers, and the in-app browser reported
“Browser is not available.” No current screenshots or Playwright interaction validation
were obtained. Earlier claims of desktop/mobile captures and interaction verification do
not apply to this revision.

## Preview flow corrections

History now consumes the shared provider's session ledger alongside the unchanged
static fixtures. Pickup, serve, request completion/undo/creation, manual orders,
visit starts, note saves, and bill handoffs appear as local preview history;
refresh resets the session. History remains read-only.

Shared activity records and badges distinguish unseen entries from workload.
Explicit page, tab, or loaded-batch openings acknowledge their current
snapshot; later arrivals remain unseen until another explicit opening or click.
Filtered and unloaded records retain their badges. The route loading screen
matches the ledger's structure.

The independent finish reviewer returned ship at code-only scope with no material
findings. Web typecheck, scoped ESLint, 13 activity tests, and five manual-order
tests passed; the detector returned `[]`. Nine checked routes returned HTTP 200
without placeholders or route-error screens. CUA inventory exposed no apps or
browsers, so visual sign-off and live interaction validation remain pending.
DESIGN.md, its sidecar, and existing imagery remain unchanged.
