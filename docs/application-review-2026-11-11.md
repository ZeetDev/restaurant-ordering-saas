# Application review — 11 November 2026

**Fix follow-up:** The three findings below have been addressed. See the [implementation and verification](reviews/2026-11-11-fixes/README.md). The findings describe the pre-fix state; browser-local preview and live-integration limits still apply.

The tested Customer, Kitchen, Floor Staff, Cashier and Admin flows work together as a connected **browser-local design preview**. A fresh Table 6 journey completed from staff activation and QR entry through ordering, preparation, serving, bill handoff, payment and visit closure. Three UI improvements remain below. This is not an “everything is perfect” or production-readiness sign-off.

Login/sign-in screens were excluded. No application source was changed. Existing working-tree changes were preserved. Browser work used isolated Chromium contexts, sample data and preview commands; no real order, service request or payment was sent.

## Coverage and results

- **220 existing automated tests passed**, with no failures, skips or cancellations, on Node 24.11.1. All test files in `apps/web/lib` and `packages/ui/src/lib` ran through Node's test runner with the repository's web-alias loader. These cover shared restaurant transitions, Admin, Kitchen, Floor manual orders, Cashier, currency, idle locking and activity persistence/audience boundaries. [Test output](reviews/2026-11-11-audit/tests.tap).
- **Fresh production build passed**, forced through Turbo without the build cache. It compiled the application and checked TypeScript. [Build log](reviews/2026-11-11-audit/build.log).
- **`pnpm check` passed**: formatting, lint, Knip and TypeScript. Lint and standalone TypeScript results were matching Turbo cache hits; production compilation was fresh. [Check log](reviews/2026-11-11-audit/check.log).
- **324 distinct non-login URLs, 648 desktop/mobile navigations** at 1440×900 and 390×844: 646 HTTP 200 responses and two expected HTTP 404 responses for `/r/spice-garden/error-preview`, which intentionally disables itself in production. The inventory covers every one of the 70 concrete non-login route templates in the current build, excluding framework internals and section catch-all fallbacks. URLs include details, query variants, QR pages, design-system pages and feedback states; they are not 324 different designs or 648 completed workflows. No unexpected navigation failures, uncaught page exceptions, broken loaded images, blank successful-page titles or document-width overflow occurred in this sweep. [Route evidence](reviews/2026-11-11-audit/routes.json), [summary](reviews/2026-11-11-audit/summary.json).
- **54 customer layout checks**: nine routes at 360×800, 390×844, 430×932, 768×1024, 820×1180 and 1440×900. Each tab prepared a checkout first, so payment checks included an actual reviewed sample checkout. No document overflow occurred; desktop customer main content remained about 818px wide inside the 820px shell. [Customer viewport evidence](reviews/2026-11-11-audit/customer-viewports.json).
- Captured **32 representative staff screen screenshots**, covering dashboards, menu management, tables, staff, setup, settings, delivery, requests, manual orders and settlement lists at desktop and mobile widths. Ordinary visible buttons in this sample met the 44px minimum. Raw measurements for other controls, including inline links and small checkboxes, require their surrounding label/target to be considered. [Control measurements](reviews/2026-11-11-audit/screen-controls.json).
- Sampled keyboard focus, Enter/Escape operation of all four staff navigation drawers, and return of focus to the trigger. Default system dark mode loaded in all five role roots. Reduced motion was used for the route/layout sweeps. **Large-text checks found the reflow issue below.** [Accessibility samples](reviews/2026-11-11-audit/accessibility-samples.json), [theme samples](reviews/2026-11-11-audit/theme-samples.json).
- Impeccable's mechanical detector returned no findings across the five role component directories. That result does not cover the functional/display gaps below. [Detector result](reviews/2026-11-11-audit/detector.json).

## Role synchronization verified in the browser

1. **Floor activation → table QR.** A free Table 6 QR showed that staff must open a visit and offered no ordering action. Starting a two-guest visit in Floor made that same QR offer its Table 6 preview. The table-specific namespace retained the correct table through item, cart, checkout, orders, service and bill routes.
2. **Customer → Kitchen.** Submitted one paneer tikka with Regular size, Cheese, an item instruction and an order instruction. Item subtotal ₹350, service charge ₹30 and tax ₹17.50 produced **₹397.50**. Kitchen received the same order identity, options and both instructions as New. Explicit acceptance and preparation changed the already-open guest panel.
3. **Kitchen → Floor → Customer.** Marking the order Ready updated Floor. Floor pickup and serving updated the guest to delivery/served states. Floor retained the order identity, amount and notes, but omitted the options in its item display: finding 1.
4. **Customer service → Floor.** A Water refill request retained “Audit 11 Nov: two glasses of water” and the Table 6 visit. It remained separate from Kitchen work. Floor completed it through the request action.
5. **Customer bill → Floor → Cashier.** The guest reviewed ₹397.50 and explicitly confirmed the bill request. Floor received the lock/request and required a separate handoff confirmation. Cashier received the same visit and amount. Kitchen and Floor controls remained responsible for their own transitions.
6. **Payment → closure → history.** Empty payment confirmation produced validation. Cashier entered ₹400, verified the ₹397.50 amount and counted cash, then confirmed the preview payment. The visit remained open. Its outstanding water request kept closure disabled; completing it in Floor enabled Cashier's separate closure confirmation. Closure freed Table 6, showed guest completion and produced one completed-visit entry in searchable Floor History. Closed state survived reload across the role tabs.
7. **Next-visit privacy.** Staff opened Table 6's next visit while the previous guest remained on completion. Only the guest's explicit Finish visit action bound the new visit. Its Orders screen contained no previous guest orders.
8. **Counter → Cashier → Kitchen.** A separate Table 7 checkout created a **₹502.50 token**, without a Kitchen order. Cashier found it by its short display reference, retained the canonical detail identity, added a Kitchen note, verified ₹503 cash and confirmed payment. The customer followed the resulting order automatically; Kitchen showed that same order as Accepted/Paid with the note. Reload retained the result. This scenario was not advanced through preparation/serving in this review.
9. **Floor manual order → Kitchen.** The selector distinguished active visits, billing-locked tables and a table without a visit. A fresh Table 6 manual soda order retained its **₹166.50** total and “Audit manual: no ice” note and arrived in Kitchen as Accepted. It was not advanced through preparation/serving in this review.
10. **Admin and availability controls.** Confirmed Admin pause changed an already-open guest menu to Ordering paused while existing Kitchen preparation remained actionable; resuming restored ordering. Kitchen marking paneer sold out updated the guest's open cart, Floor menu and Admin catalog. Checkout was disabled. Restoring availability retained the customer's saved quantity and enabled checkout again.

The uninterrupted full visit above used order `R-137e9765-0b3d-4255-a873-6ad9b9ef57c0`. Counter and manual ordering were additional scenarios. [Browser workflow records](reviews/2026-11-11-audit/workflows.json).

## Findings and recommended changes

### P2 — Floor delivery views omit saved size and add-ons

**Browser- and source-verified.** The customer and Kitchen displayed “Size: Regular · Extras: Cheese” for the ₹397.50 order. Floor's Table Visit Detail displayed only the dish name and quantity, plus the separately entered notes. The Ready to Serve board uses the same flattened item display.

The selected options remain in the structured order snapshot; they are not lost from pricing or Kitchen. The problem is that staff cannot distinguish customized portions/add-ons from those delivery views, especially when one order contains different versions of the same dish.

Locations: [Floor detail renderer](../apps/web/components/floor-staff/floor-staff-table-visit.tsx:85), [delivery board](../apps/web/components/floor-staff/floor-staff-ready-board.tsx:354), [shared item renderer](../apps/web/components/floor-staff/floor-staff-service-shared.tsx:26), [flattened summary creation](../apps/web/lib/restaurant-preview-model.ts:337).

**Recommendation:** render structured accepted order lines, including their saved options and line notes, in both Floor views. Preserve the string-summary fallback for historical sample rows. Do not rebuild accepted options from today's menu. Suggested follow-up: Impeccable harden, then polish.

Evidence: [Floor screenshot](reviews/2026-11-11-audit/floor-modifier-detail.png) and the Ready/pickup entries in [workflow records](reviews/2026-11-11-audit/workflows.json).

### P2 — Large-text Admin and Cashier layouts exceed the phone width

**Browser-verified reflow simulation.** At a 390px viewport with the root font enlarged from 16px to 32px, Admin's document became **687px** wide and Cashier's **458px** wide. Admin's dashboard grid/content expanded beyond the viewport; Cashier's bill-request header badge extended off-screen. Normal 390px layouts passed.

This increases side-scrolling and makes operational controls/content harder to use with larger text. The measurement used CSS root-font enlargement; it is not a native-browser-zoom or real-device accessibility certification. The raw Floor measurement was 419px and includes a horizontally scrollable tab group, so that measurement alone is not treated as a separate confirmed defect here.

Locations to investigate: [Admin dashboard grid](../apps/web/components/admin/admin-dashboard.tsx:147), [Cashier header badges](../apps/web/components/cashier/cashier-header.tsx:31), [shared header action layout](../packages/ui/src/components/staff-header.tsx:45).

**Recommendation:** constrain grid children and intrinsic widths, allow long action/badge labels to reflow, and keep intentional tab scrolling inside its container. Verify enlarged text on a phone after the change. Suggested follow-up: Impeccable adapt, then polish.

Evidence: [measurements and overflowing elements](reviews/2026-11-11-audit/text-enlargement-details.json), [visual comparison](reviews/2026-11-11-audit/text-enlargement-contact.png).

### P2 — Completion copy promises references without an obvious way to open them

**Browser- and source-verified.** After Cashier closed the visit, the customer's completion page said to keep it open to show an order/payment reference, but displayed no such reference and offered only **Finish visit**. Existing order routes remain readable if the guest returns through browser history or an already-saved URL; the order data has not been deleted.

Location: [completion actions and copy](../apps/web/components/customer/customer-visit-gate.tsx:177).

**Recommendation:** provide View your orders or a safe visit receipt/reference summary before Finish visit. Keep it bound to the completed visit and retain the existing explicit finish/privacy boundary. Suggested follow-up: Impeccable clarify/harden, then polish.

Evidence: [completion screenshot](reviews/2026-11-11-audit/customer-visit-complete.png) and the closed-visit entries in [workflow records](reviews/2026-11-11-audit/workflows.json).

## Technical review assessment

Implementation integrity passes for a coherent connected preview. There are no confirmed P0/P1 preview workflow blockers in this review; the three P2 findings should be addressed. The recurring risks are flattened operational summaries and long controls that depend on normal text size.

The Impeccable technical score is a **provisional 14/20** for the reviewed samples: accessibility 2/4, performance 3/4, responsive layout 3/4, theming 3/4 and implementation integrity 3/4. The lower accessibility score reflects the large-text gap. Performance is a source/render review of the preview, not measured production load capacity or a Core Web Vitals benchmark. Theming and accessibility scores do not establish that every palette, contrast pair or assistive-technology interaction has been verified.

Good patterns to retain: explicit role transitions, separate payment/closure confirmations, bill locks, consistent currency calculations, structured order snapshots, preserved carts, distinct service work, visit privacy and separate persistent New activity badges.

## Limits before real restaurant operation

- The shared journal is stored in one browser profile on one origin. Multiple tabs synchronize; different phones, browsers and staff devices do not share server-authoritative live state.
- Table-specific QR previews now retain table/visit identity in this browser. Opening that QR on another device does not connect it to staff operations. Preview URL namespaces must not become live authorization.
- The design-preview flag remains enabled. Server-authorized commands, live state/recovery, authoritative availability/totals, authentication/role enforcement and durable cross-device persistence still need real integration.
- Online UPI requires a verified provider. Gallery payment/refund outcomes and the Cashier's manual sample confirmations do not verify payment processing, webhooks or hardware. No physical printer/cash drawer or real payment/refund was tested.
- This review does not certify every hidden interaction, screen-reader behavior, contrast combination, real-device virtual keyboard, native 200% zoom, slow/offline recovery, concurrent-device load or payment-provider failure. Login screens and authentication flows were deliberately not reviewed.

Recommended order: restore Floor option visibility, repair large-text reflow, add completion reference navigation, then run Impeccable polish on those changes. These can be handled together or separately in a subsequent implementation task.
