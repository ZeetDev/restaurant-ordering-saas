# Admin behavior alignment

This increment fixes the remaining behavior differences identified by the live
comparison of all 18 boards in Penpot’s `04 · Restaurant Admin`. It extends the
browser-local shared preview; it does not enable production operations.

## Ordering and visit boundaries

The Dashboard derives Open, Paused or Disabled from both the restaurant’s QR
ordering switch and the emergency food-order pause. Resuming the emergency pause
does not enable a disabled QR switch. Visit activation remains owned by staff,
matching the Penpot lifecycle. The unsupported scan-to-start choice has been
removed; older saved proposals normalize to staff activation.

Requesting the final bill immediately blocks new guest food orders, staff manual
orders, counter tokens and payment starts for new orders. Existing preparation,
pickup, serving and service requests remain available. Floor Staff can still hand
the final bill to Cashier after outstanding food is served. Drafts and carts are
preserved, and Cashier still owns payment and visit closure.

## Readiness and configuration feedback

Modifier records retain whether an item needs a required choice. Removing its
groups does not remove that requirement. Incomplete required setup blocks new
ordering for the item and fails the options readiness check. Admin can restore a
required group or explicitly change the item’s requirement. The requirement
control is disabled while any group has a minimum above zero, with an instruction
to make those groups optional first; it cannot silently snap back after a click.
Settings derives its status from the same evidence as the checklist and reports
missing setup/tests; saving a notification form alone does not prove device
readiness. Menu readiness requires at least one published item in a visible
category, so an empty guest menu cannot pass review.

Category controls now describe their effect on the published shared preview,
including when unsaved category removal takes effect.

## Alerts

`apps/web/lib/restaurant-alerts.ts` derives the six operational event kinds from
existing preview records: accepted Kitchen orders, Kitchen attention, Floor ready
food, Floor service requests, Cashier bill handoffs and Cashier counter tokens.
The new-order event means an Accepted order arriving in Kitchen, rather than a
guest order awaiting acceptance. Kitchen attention has its own switch and sound
eligibility; turning off new-order alerts does not mute attention alerts. The
Floor ready reminder uses the saved interval, while Kitchen attention uses its
station threshold.

`apps/web/components/restaurant-role-alerts.tsx` renders optional in-app feedback
in the Kitchen, Floor and Cashier shells. Saved event flags, the master sound
switch, volume and station preferences control eligible delivery.
Browser notifications and sound require an explicit enable click on that browser;
permission denial and audio failures leave the queue usable. Initial hydration,
navigation/remount, repeated snapshots and replay do not alert on seeded records.
Only later changes are candidates; disabled-event snapshots are consumed so
enabling a switch does not replay old arrivals. Resolved records disappear from
the optional banner list. Dismissal never changes the queue or acknowledges the
shared New badges. Locked/offline station views suppress alert delivery.

## Payment semantics

UPI and Other manual payment references are optional, including counter tokens.
The amount and receipt-verification checks remain mandatory; cash still requires
a sufficient counted amount. Supplied references retain length validation and
trimming, and uncertain outcomes retain their existing retry protection.

Receipts separately record whether their visit is fully settled. The Dashboard
paid-visit count and Payments average include only settled visits. Counter/online
prepayments on open visits still count as actual collections and in the payment
method mix, but cannot increase the paid-visit count. Multiple receipts for one
settled visit count once in the denominator. Fixed historical paid fixtures carry
explicit settlement evidence.

## Verification boundary

Regression coverage is in `apps/web/lib/admin-behavior.test.mjs` alongside the
existing Admin, restaurant preview, Cashier, Floor, Kitchen and activity suites.
The final run passed all 191 tests, including 12 new behavior cases. TypeScript,
scoped ESLint, Prettier and `git diff --check` passed. All 12 affected route probes
returned HTTP 200 without the route error boundary; three correction routes were
rechecked. The static detector ran once and returned `[]` in
`apps/web/.impeccable/review/admin-behavior-detector.json`; it was not rerun.

The fresh review found three material issues: readiness could pass with no
published item in a visible category, Kitchen attention sound could be muted by
the new-order flag, and the required-choice control could snap back. The correction
batch added regression coverage and resolved all three. The bounded reviewer
returned **ship** for those three scored code/static fixes only. No code changed
after that correction batch. This disposition does not establish whole-surface
rendered approval.

Computer Use initially listed native surfaces, but policy stopped selection of
local Chrome because active-URL confidence failed. No browser input or permission
action was performed, and the computer-use completion summary was sent. Current
desktop/mobile captures, interaction and keyboard approval, and physical sound or
browser notification delivery remain unverified. The prior production build was
blocked by Google Fonts network downloads and was not rerun for this increment.
Live authentication, deployed synchronization, verified online payments and public
QR deployment remain separate dependencies. `customerDesignPreview` remains true.

The existing DM Sans, sage/semantic colors, pill controls, flat surfaces and
responsive shells remain the visual authority. The pre-existing legacy
`DESIGN.md` format and missing design sidecar remain outside this behavior task;
neither was repaired.
