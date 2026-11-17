# Admin integration gap completion

This increment connects the remaining controls identified during the earlier
review of all 18 boards in Penpot's `04 · Restaurant Admin`. This integration pass
used that recorded review and the repository source. A later live comparison of
all 18 boards led to the [behavior alignment](admin-behavior.md), which supersedes
the affected contracts and verification counts below.
It extends the existing screens and preserves `PRODUCT.md`, `DESIGN.md`
and `@workspace/ui` as the product and visual authority.

## Saved configuration across roles

- Category names, descriptions, order and visibility feed the Customer, Floor
  and Kitchen menu previews. A removed or hidden selected category recovers to a
  current visible category after journal hydration. Accepted orders retain their
  saved item and price snapshots.
- Restaurant name, logo and welcome text reach the guest preview; the Admin shell
  also uses the saved name, outlet and initials. Contact fields remain setup
  information. Permanent QR paths retain their sample restaurant identity.
- Customer ordering, staff acceptance, item instructions, staff-assisted ordering,
  guest service requests and bill requests now affect the shared preview flow.
  Settlement locks and role boundaries remain enforced.
- Item images accept PNG, JPG or WebP up to 5 MB. Optional logos also accept SVG,
  which is rasterized. Images become bounded raster data in the browser journal,
  rather than temporary blob URLs. CSV imports match optional images by filename;
  missing photos permit a text-only item. Workbook import remains deferred.

Guest and staff modifier choices enforce required/minimum/maximum selections and
carry a distinct cart identity for each configuration, including explicit removal
of default choices. Extras enter the unit price once. Accepted snapshots preserve
choices and notes through Kitchen tickets, Cashier tokens and table bills. Cashier
shows the choices even when variants have the same price, with stable line IDs
when quantities or lines change.

## Billing, devices and readiness

Payment & Bill Settings now saves the UPI and charge labels, flat or percentage
charge, tax, round-off, guest/manual payment choices and receipt defaults into the
shared preview. New checkout calculations use the saved charges; active guest
visits retain their payment-choice snapshot. Existing orders and recorded totals
remain unchanged. Cashier follows enabled manual methods and saved receipt
defaults. Online UPI stays unavailable without a verified provider.

Notifications has six role alert settings and browser registration/removal for
Kitchen, Floor and Cashier. The later behavior increment connects those settings
to optional in-app banners and explicitly enabled browser sound/notifications
in each role shell, with baseline and replay protection. Accepted Kitchen arrivals
and Kitchen attention have independent switches; Floor ready reminders use the
saved interval. Alerts neither acknowledge shared New markers nor mutate queues.
Permission checks read/request actual browser
notification permission. A test requests a local browser notification; sound
evidence requires the user to confirm hearing the tone. The reconnect test checks
browser online state, storage round-trip and journal reload. These checks do not
verify a server, push delivery or hardware. Fresh permission/browser observations
replace saved observations and invalidate incompatible sound/reconnect evidence.

The checklist now has nine separate revision-bound steps: profile, menu/categories,
options, tables, printed QR review, staff, billing, devices and ordering rules.
Printed QR evidence belongs to each enabled table's current setup revision.
Device readiness needs granted permission, confirmed sound and local reconnect
evidence for all three station roles. Menu readiness requires a published item
in a visible category, and missing required-choice groups block options readiness.
Relevant changes reopen review. Dashboard progress and Settings readiness use
the same evidence; a saved form alone does not prove readiness. Completion never
enables live ordering.

Payments adds the method mix of completed collections in the current filter,
including prepayments on open visits. The later behavior increment restricts the
average and Dashboard paid-visit count to explicit `visitSettled` receipt evidence.
The average sums those completed receipts and counts each settled visit once in
the denominator. Open prepayments remain collections and method mix only.
Pending/failed attempts and refunds do not enter this mix or average; refunds
remain in the separate collections summary. Settlement and closure remain
separate actions.

## Evidence and remaining limits

The source comparison covered `admin-configuration.ts`, `admin-records.ts`,
`admin-image.ts`, `admin-devices.ts`, `menu-options.ts`,
`restaurant-preview-model.ts`, `restaurant-kitchen.ts` and their role consumers.
The integration suite includes 16 new cases for cross-role settings, images,
configured prices/snapshots, QR/device evidence and payment summaries.

Recorded gates for this integration increment: all 179 native tests, web typecheck, scoped ESLint,
Prettier and `git diff --check` passed. Sixteen affected routes returned HTTP 200
without the route error boundary; five correction routes were rechecked. The
Impeccable detector ran once and returned `[]` in
`apps/web/.impeccable/review/admin-gap-detector.json`.

The bounded correction review returned **ship** for its three scored fixes:
category selection recovery, distinct Cashier variants and fresh device evidence.
It found no correction-induced regressions in that code/static pass. This is not
a whole-surface rendered approval. Browser/native capture was unavailable, so
current desktop/mobile captures and interaction/keyboard verification remain
outstanding. The production build was blocked while fetching the existing Google
DM Sans/Geist fonts over unavailable network; that build did not prove compilation.

The later [behavior evidence](admin-behavior.md#verification-boundary) records
191 passing tests, 12 affected route checks and three correction-route rechecks,
plus a ship disposition limited to its three scored code/static fixes. It also
records the current Chrome selection policy limit. No current desktop/mobile
captures or physical sound/browser-delivery checks establish rendered approval;
the earlier production build was not rerun.

Shared sage tokens, DM Sans,
the established type ramp, pill controls, 20 px cards and responsive staff/customer
shells remain in use. No global design rules were changed. The pre-existing legacy
`DESIGN.md` format and missing design sidecar were left outside this feature task.

`customerDesignPreview` remains enabled and live ordering remains disabled.
Production authentication/reset delivery, server persistence/live transport,
verified online payments and public QR deployment are absent. Existing isolated
role and checkout galleries remain previews. See the
[surface brief](../apps/web/.impeccable/surfaces/admin-gap-integration.md) and
[shared preview contract](shared-restaurant-preview.md) for scope and recovery.
