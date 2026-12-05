# Admin configuration preview completion

This increment connects the known remaining Admin setup screens after 01–12 to
the existing [Admin foundation](admin-foundation.md), [menu and table setup](admin-setup.md),
[staff access](admin-access.md) and [records and billing](admin-records.md) previews.
The earlier Penpot review covered all 18 boards in `04 · Restaurant Admin`.
The [integration gap completion](admin-gaps.md) connects the controls left as
proposals in this original increment and records current verification limits.

| Screen                       | Route                           | Preview behavior                                                        |
| ---------------------------- | ------------------------------- | ----------------------------------------------------------------------- |
| 02A · Category Setup         | `/admin/menu/categories`        | Save category definitions and visible order across role previews.       |
| 13 · Restaurant Profile      | `/admin/setup/profile`          | Save preview identity, optional logo, welcome text and contact details. |
| 14 · Ordering & Visit Rules  | `/admin/setup/ordering`         | Apply preview ordering controls and review visit safeguards.            |
| 15 · Notifications & Devices | `/admin/settings/notifications` | Save role alerts, register browsers and run local device checks.        |
| 16 · Settings Overview       | `/admin/settings`               | Open grouped configuration, team and operational destinations.          |
| 17 · Go-live Checklist       | `/admin/setup`                  | Review nine current versions with QR and local device evidence.         |
| Setup navigation hub         | `/admin/setup`                  | Open the same grouped setup destinations.                               |

These remain functional design previews for the browser-local Spice Garden
restaurant session. Configuration saves now affect the shared role previews;
they do not enable public ordering, establish live station connections or
configure real payments. [PRODUCT.md](../PRODUCT.md), [DESIGN.md](../DESIGN.md) and
`@workspace/ui` remain the product and visual authority.

## Configuration and recovery

The shared editor distinguishes sample settings, unsaved changes and saved preview
settings. Saving validates the form and asks for confirmation. Invalid text fields
retain their values, show associated inline errors and receive focus at the first
invalid field. Category errors use stable row IDs, including both fields in a
duplicate-name error; list-wide errors have a focusable list target.

Saved drafts replay through the existing shared browser journal. Saving compares
the expected draft revision, so a newer save in another tab cannot be overwritten
by a stale form. The stale form remains available with a Load latest saved draft
action; replacing or discarding it requires confirmation. Action errors preserve
the form. Storage restrictions retain the existing session-only fallback and do
not establish durable or cross-device recovery.

Unsaved configuration forms remain in the Admin provider during Admin navigation
and participate in the browser unload warning. They are memory-only until saved.
Settings and setup links retain their sample, saved or unsaved draft state.
Configuration readiness is separate: it uses the checklist evidence and reports
Needs setup or testing, Ready to review or Reviewed. A saved form alone cannot
prove device, menu or QR readiness.

## Screen boundaries

Category Setup supports adding, renaming, describing, hiding and explicitly
moving categories up or down. Only empty categories can be removed, with
confirmation. Validation requires 1–30 categories, unique names of 1–60
characters, descriptions of at most 140 characters and at least one visible
category. Saved definitions feed Customer, Floor and Kitchen previews; hiding a
category removes its dishes from new ordering. Unfinished removal changes only
the draft until it is saved; the editor copy describes the published shared
preview rather than implying that every category change is draft-only. Item
assignments and accepted order snapshots remain unchanged. The Menu category
setup entry opens this editor.

Restaurant Profile saves name, outlet, initials badge, optional logo, welcome text,
address, email and phone. The guest menu uses the name, logo and welcome text;
the Admin shell uses the name, outlet and initials. Currency and time zone remain
INR and Asia/Kolkata in the single outlet preview. Printed QR paths retain their
sample restaurant identity; public identity deployment remains outstanding.

Ordering & Visit Rules shows staff activation as the sole supported visit-start
model, along with the guest-count default,
customer ordering, staff acceptance, item instructions, staff-assisted ordering,
service requests, bill requests and a help message. Saved ordering switches are
enforced by the shared preview. The
screen retains the Kitchen, Floor Staff and Cashier role boundaries, settlement
lock, QR privacy and recovery safeguards. Its ordering-pause link opens the
existing Dashboard control. The unsupported scan-to-start proposal is no longer
offered; legacy saved proposals normalize to staff activation. This does not
deploy public QR visit creation.

Notifications & Devices saves six role alert preferences, volume, reminder interval
and station labels. The Kitchen, Floor and Cashier shells consume those settings
for optional banners and browser sound/notifications on later preview changes.
Browser delivery requires an explicit enable click; baseline snapshots and repeated
events do not replay alerts. New-order alerts mean accepted Kitchen arrivals, and
Kitchen attention remains independently configurable. Floor ready reminders use
the saved interval. Browser registration, actual notification permission, local
notification/sound tests and storage/journal reconnect checks record local evidence
without claiming server or hardware health. Station links open the existing role
previews. Persistent red New markers and queue actions remain independent of
these optional alerts. The [gap guide](admin-gaps.md) describes evidence and
invalidation; [behavior alignment](admin-behavior.md) records the alert contract.

Settings Overview and the setup hub group restaurant, menu/billing and team/device
destinations, with links to Orders & History, Payments and Dashboard. Route headers
use the specific new screen titles.

## Revision-aware preview review

The checklist has nine separate rows: profile, menu/categories, options, tables,
printed QR review, staff, billing, devices and ordering rules. Eligibility includes
valid saved settings, current per-table printed QR evidence and local permission,
sound and reconnect evidence for Kitchen, Floor and Cashier. Menu readiness needs
at least one published item in a visible category; required-choice intent with
missing or incomplete groups blocks options readiness. Unfinished Admin forms
disable review controls and completion until saved or explicitly discarded.

Each check records the current saved content revision. Relevant saves reopen the
corresponding check; menu item order reopens menu review, while option changes
reopen the separate options review.
Elapsed time does not change a review revision. Completion requires every current
row to be reviewed, a separate confirmation and an unchanged aggregate signature.
Repeating the same completed command is idempotent. Undoing and rechecking requires
new completion and creates a new completion-result revision.

Checklist rows show shared red New markers for their source records separately
from Reviewed/To review. Opening the checklist acknowledges only its loaded
completion result. Row markers can be explicitly dismissed; opening Review setup
leaves acknowledgement to the destination's loaded content. Hidden or unloaded
source activity remains unseen. Events use the existing isolated Admin demo
audience and shared activity persistence.

Preview completion never activates service. Enable live ordering stays disabled.
The screen lists the remaining requirements: authenticated restaurant-scoped
authorization; authoritative prices, availability, visits and bills; idempotent
commands; provider or Cashier payment outcomes; live updates and recovery; visit
privacy and cross-device unread persistence; and verified QR deployment, assets,
hardware and desktop/mobile sign-off.

## Implementation and validation

`apps/web/data/static/admin-configuration.ts` owns proposal fixtures, links,
headers and live requirements. `apps/web/lib/admin-configuration.ts` owns
validation and review signatures. The shared preview model owns revision-checked
draft, check and completion commands. The new configuration editor, setup editors,
categories, settings overview and launch checklist reuse Admin and `@workspace/ui`
controls, notices, surfaces, dialogs, loading patterns and animated numbers with
static screen-reader values. Editors use paired form/preview panels on wide
screens and stack at narrower widths; navigation retains the shared staff shell.

The original configuration increment passed 163 checks: Admin (72, including 16 configuration
checks), shared restaurant preview (31), activity (14), Floor orders (5), Cashier
(25) and Kitchen (16). Web typecheck, scoped lint, Prettier and `git diff --check`
passed. All seven routes above returned HTTP 200 with one `h1` and no server 500.
The Impeccable detector ran once and returned `[]`.

The bounded source review marked both findings resolved: independent checklist
row activity markers with destination-aware acknowledgement, and category inline
validation with stable ARIA associations and focus recovery. The tests cover
validation, draft isolation and stale saves, revision-aware review invalidation,
completion guards/idempotency, activity mapping and journal replay. Run
`pnpm test:admin`, `pnpm test:restaurant-preview`, `pnpm test:activity`,
`pnpm test:floor-orders`, `pnpm test:cashier` and `pnpm --filter web typecheck`
when changing this boundary; native TypeScript tests need Node 22.18 or newer.

The later [gap completion evidence](admin-gaps.md#evidence-and-remaining-limits)
supersedes these original counts. The [behavior alignment evidence](admin-behavior.md#verification-boundary)
records the current 191 passing tests and ship disposition for its three scored
code/static corrections only.
The strict rendered disposition remains **recapture**. The browser host and native
capture pipe were unavailable, so this increment has no current actual-viewport
390px or 1440px captures. Complete desktop/mobile interaction and keyboard passes,
light/dark visual checks, dialog/error-state captures and rendered visual approval
remain outstanding. Earlier Admin observations do not verify these new screens.
No new raster assets or global design changes were introduced; `DESIGN.md` and
`.impeccable/design.json` are preserved. The
[surface brief](../apps/web/.impeccable/surfaces/apps-web-components-admin-admin-setup-editors-tsx.md)
records this preview completion and its verification limits.
