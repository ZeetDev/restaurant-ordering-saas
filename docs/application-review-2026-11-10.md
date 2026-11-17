# Application review — 10 November 2026

**Fix follow-up:** All four defects below have now been fixed. The 208 automated tests (including four new regressions), production build, TypeScript, lint and Knip pass. Customer payment labels preserve rejection/refund/prepayment evidence; open service requests block paid closure with inline Cashier guidance; gallery links stay isolated; and normal closure creates an idempotent Floor History event. [Post-fix evidence](reviews/2026-11-10/sync-fix-results.json).

Browser visual verification remains incomplete and the prototype's deliberate live-operation limits remain unchanged. Login screens were excluded. Existing unrelated uncommitted work was preserved.

The original audit below records the **pre-fix state**: four defects were reproduced in an otherwise substantially connected design prototype. The original results remain available for comparison.

## Scope and evidence

Reviewed customer ordering, Floor Staff, Kitchen, Cashier, Restaurant Admin, table QR previews, and feedback/design-system routes. Login/sign-in screens were excluded as requested. This reviews the current working tree, including existing uncommitted changes.

- **204 existing automated tests passed:** shared restaurant (35), Admin (107), Cashier (27), activity (14), manual orders (5), and Kitchen menu/queue/preview (16).
- **Production build passed**, including its TypeScript compilation and static page generation.
- **Lint, workspace typecheck, and Knip passed.** Lint and standalone typecheck reported Turbo cache hits; the build ran TypeScript afresh.
- **253 HTTP URL checks:** 252 returned 200; one returned the expected 404 for the production-disabled customer error-preview route. No 500 response was found. Checks covered route families, fixture detail IDs, internal links exposed in server HTML, and two font resources. They are server-response checks, not 253 completed browser interactions.
- **322 source files scanned for literal local image/font references:** no missing referenced files found. This is an existence check, not a browser image-decoding or visual-quality check.
- The Impeccable mechanical detector returned no findings for the supplied component targets. This does not establish accessibility or visual correctness.
- Four additional, isolated Node reproductions exercised the actual preview model/adapters and confirmed the findings below. They did not alter the user's browser demo or send real operations.

## Original confirmed findings — now fixed

### 1. P1 — Rejected unpaid orders can appear paid to the customer

**Affected screens:** Customer Orders/order details versus Admin Orders and Cashier's bill.

**Reproduction:** In one visit, submit two pay-after-meal orders. Kitchen rejects one and accepts the other. Prepare and serve the accepted order, hand the bill to Cashier, and record its payment. Only the accepted order is charged: the reproduction billed ₹366. The customer projection nevertheless marks the rejected order `paymentStatus: "paid"`, with `settlementMethod: "Cash"`. Admin correctly labels it **Not charged**.

**Cause:** `apps/web/lib/restaurant-preview-model.ts:1501` applies visit settlement to every order. `apps/web/components/customer/customer-orders-screen.tsx:61` renders that projection as a payment badge. Admin already treats unpaid rejection separately in `apps/web/lib/admin-records.ts:40`.

**Recommendation:** Derive payment presentation per order. Preserve **Not charged** for unpaid rejected orders, prepaid/refund evidence for paid rejected orders, and the original method for prepayments. Use the same payment interpretation across Customer, Admin and Cashier. Add a regression for a visit containing both rejected and settled orders.

### 2. P1 — Closing a paid visit silently hides unfinished service requests

**Affected screens:** Cashier Close Visit, Floor Service Requests/dashboard counts, Admin active requests, and customer service feedback.

**Reproduction:** Add a guest water request to a visit with served food. Leave the request open. Request the bill, hand it off, record payment, and close the visit. Closure succeeds. The request remains stored with `completed: false`, but disappears from Floor's visible queue because its visit is no longer active. No history event explains its removal in the reproduction.

**Cause:** The paid-visit closure branch in `apps/web/lib/restaurant-preview-model.ts:1410` frees the table without resolving or protecting its open service work. `apps/web/components/floor-staff/floor-staff-preview-provider.tsx:82` filters requests to active visits. Admin also filters requests to active visits.

**Recommendation:** Either block closure with a clear list/link to outstanding requests, or provide an explicit cancellation/disposition flow that preserves the request, records a history event and communicates the outcome. Never silently hide it or automatically claim it was completed. The unused-visit closure path already protects outstanding work; align the paid-visit path deliberately.

### 3. P2 — Some design-gallery links modify the connected Table 7 session

**Affected screens:** `/design-system/checkout` ordering links and standalone feedback actions.

**Reproduction:** Open Request Service through the gallery's ordering links and send a request. Those links use `/r/design-preview/...`. The actual service adapter treats `design-preview` as connected: the shared request count increased from 3 to 4 for Table 7, visit `V-00127`, in the isolated reproduction.

**Cause:** `apps/web/components/customer/customer-checkout-preview-screen.tsx:185` and `:216` link to `design-preview`, while `apps/web/lib/customer-cart.ts:190` isolates only `checkout-preview`. The gallery promises separate preview scenarios, but these links rejoin the shared restaurant.

**Recommendation:** Keep every isolated gallery destination in `checkout-preview`, seed the required isolated cart/menu state, and test the gallery's actual link destinations as well as its adapter namespace. After a full gallery walkthrough, shared visits, orders, service requests, bills and payments should remain unchanged.

### 4. P2 — Cashier's normal visit closure does not reach Floor History

**Affected screens:** Cashier Bill Requests/Completed versus Floor History.

**Reproduction:** Settle and close a normal food visit. Cashier records a closed settlement and the table becomes available, but the shared history length stays unchanged (18 before and after in the reproduction). No visit-closure event is added. Floor History reads that shared history directly.

**Cause:** `apps/web/lib/restaurant-preview-model.ts:1410` updates `closedVisits` and tables without appending history; `apps/web/components/cashier/cashier-preview-provider.tsx:362` only commits the settlement. The separate `closeEmptyVisit` branch already creates an explicit closure history record.

**Recommendation:** Create one idempotent visit-closure history event in the shared transition, including visit/table identity and closure context. It should remain searchable after table reuse and refresh. Floor may read the closure outcome; Cashier retains ownership of payment and closure actions.

## What is working in the tested paths

- Customer orders reach the shared visit and Kitchen; acceptance, preparation, ready, pickup and served transitions share order identity.
- Floor manual orders and cashier-confirmed counter tokens create accepted orders without duplicates in the existing tests.
- Catalog availability, modifiers, notes and pricing propagate through the tested Customer/Floor/Kitchen/Cashier paths. Existing orders retain their charged snapshot.
- Bill requests lock new food submissions; handoff waits for unfinished food and payment work. Pending payment recovery and duplicate-payment protection have passing coverage.
- Recorded prepayments reduce remaining balances, and payment recording remains separate from visit closure.
- Same-browser multi-tab replay, refresh recovery, audience-scoped activity acknowledgements, stale cashier protection, and service Complete/Undo revisions have passing tests.
- Admin menu, category, profile, ordering-rule and billing changes have integration coverage. Cashier/Admin collection totals reconcile in those tests.
- Staff navigation contains dedicated role surfaces and the shared UI has mobile layout, touch-target and safe-area provisions in source.

## Deliberate prototype limitations

These are current design boundaries, not newly discovered regressions:

- Sync uses a browser-local journal. Separate phones, staff devices and browser profiles do not share it. Server-authorized commands, persistence, live updates and cross-device tests are still needed for real restaurant use.
- Online UPI has no verified provider and is unavailable in connected ordering. Payment feedback previews are not real payment evidence.
- Customer ordering is bound to sample Table 7. Admin-generated QR codes currently open an identification/help screen that explicitly says ordering is unavailable. The printed-QR-to-correct-table ordering journey is not complete.
- Expected error, offline, paused, ended, reset and payment states have preview surfaces. This review does not prove their real server/network integrations.

## Visual and browser validation still required

**I did not complete a rendered browser walkthrough.** Browser-host automation was unavailable. The native Windows fallback later stopped because it could not verify the current browser URL with sufficient confidence for policy enforcement. No successful application screenshot walkthrough was obtained, so no claim is made that every screen or click works.

Still required before UI sign-off:

- Customer widths: 360×800, 390×844, 430×932, 768×1024, 820×1180, plus a desktop viewport checking the centered 820px shell.
- Desktop and mobile walkthroughs of every staff/Admin screen, details, confirmations and feedback states.
- Full click-through from customer order to Kitchen, Floor serving, bill handoff, Cashier settlement/closure, and Admin/Floor history.
- Keyboard/focus, 200% text zoom, reduced motion, touch targets, contrast, form keyboard behavior, overflow and sticky-control clearance.
- Real browser multi-tab activity, reload, back navigation, slow/offline recovery, repeated taps, and any browser-only runtime/hydration errors.

Accessibility, responsive behavior and visual performance therefore remain **unverified**, rather than receiving an invented overall health score.

## Recommended order

1. Correct per-order payment status and protect service work at closure.
2. Isolate all gallery links and record normal closure in shared history.
3. Run the reproduction scenarios as regression tests and repeat the existing checks.
4. Finish the complete desktop/mobile browser review. Use Impeccable harden/adapt guidance for functional/responsive repairs, then polish after verification.
5. When moving beyond design preview, complete QR/table binding and server/cross-device integration before enabling real operations.

Evidence: [URL results](reviews/2026-11-10/route-results.json), [reproduction results](reviews/2026-11-10/sync-results.json), [reproduction script](reviews/2026-11-10/sync-reproductions.mjs).

Run the isolated reproduction from the repository root on the current Node version:

```powershell
node --import ./apps/web/lib/test-support/register-web-aliases.mjs docs/reviews/2026-11-10/sync-reproductions.mjs
```

The script now asserts the corrected behavior. `sync-results.json` preserves the original failing-state evidence; `sync-fix-results.json` records the successful follow-up.
