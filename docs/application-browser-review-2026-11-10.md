# Application browser review — 10 November 2026

**Fix follow-up:** All nine confirmed defects below have been fixed. Verification passed: 212 automated tests (four new regressions), production build, lint, TypeScript, Knip, 628 desktop/mobile route navigations, 41 feedback entries and 48 customer viewport checks. Currency confirmation/change/history now preserve paise; bill links and blockers identify the correct role; mobile overflow, touch targets, page titles, hydration and counter-preview copy were corrected. See the [fix verification record](reviews/2026-11-10-fixes/README.md). Login screens were excluded, and the live-operation limitations remain. The original review below records the **pre-fix state**.

The main restaurant prototype works across Customer, Kitchen, Floor Staff, Cashier and Admin in separate tabs of the same browser. The complete order-to-closure walkthrough succeeded. It should **not yet receive an “everything works perfectly” sign-off**: this review confirmed one significant payment-presentation defect and several smaller responsive, accessibility and workflow-feedback defects.

Login/sign-in screens were excluded. Application source was left unchanged. Testing used isolated Chromium browser contexts, so it did not alter the user's existing browser demo or send real restaurant operations. This report supplements the earlier [model/HTTP review](application-review-2026-11-10.md); its four repaired defects were rechecked successfully.

## Evidence and scope

- Production build passed, including fresh TypeScript compilation and page generation. Standalone workspace typecheck also passed, with the web check executed afresh. Lint passed through Turbo's existing cache; formatting and Knip passed at the initial source baseline.
- **208 automated tests passed:** shared restaurant 39, Admin 107, Cashier/idle timeout 27, activity 14, manual orders 5, Kitchen 16. The earlier four isolated defect reproductions also passed with their corrected expectations.
- **314 distinct non-login URLs were rendered at both 1440×900 and 390×844:** 628 navigations, 626 HTTP 200 responses and two expected 404 responses for the production-disabled customer `error-preview` route. These include query variants, detail IDs and guarded/missing-record views; they are not 314 different designs or 628 completed workflows. No HTTP 500 was encountered. The Colors page emitted a React hydration error at both widths; the operational walkthrough emitted no page errors.
- **41 checkout/feedback gallery entries were clicked:** payment choices, processing, pending, paid, failed, canceled, counter, acceptance, preparation, served, rejected, refunds, bill requests, settlement lock, visit completion, paused/ended/reset, service and error designs. All rendered a relevant heading without horizontal page overflow or an uncaught page exception. The two error entry points are included separately in that count.
- **48 customer geometry checks:** eight main routes at 360×800, 390×844, 430×932, 768×1024, 820×1180 and 1440×900. No document overflow appeared. The desktop customer shell measured 820px, centered with 310px margins. Direct payment routes without a prepared checkout correctly rendered their empty state; the actual payment states were exercised through checkout and the gallery.
- Representative desktop/mobile screenshots were inspected for the five workspaces, their main screen families, customer menu/cart/item/bill/service screens and the feedback gallery. Browser DOM checks found no broken loaded images or missing image `alt` attributes in the route sweep.
- Sample keyboard navigation showed visible focus. Reduced-motion rendering was exercised. A 200% root-font enlargement check on six principal pages exposed additional Kitchen overflow. These are bounded checks, **not** a full screen-reader, contrast, performance, real-device or WCAG certification.

Environment: Node 24.11.1, pnpm 11.25.0, Next.js 16.3.6, Chromium 151.0.7922.34. Browser checks used the production build at `http://localhost:3100`.

## Role synchronization that worked

1. **Customer → Kitchen:** submitted the seeded two-item cart for ₹502.50 with an order note. Kitchen received the same dishes, options, note and order identity. Acceptance and preparation updated the customer's already-open tab. Reading status did not advance preparation.
2. **Kitchen → Floor → Customer:** marked the order Ready, picked it up in Floor Staff and marked it Served. The customer saw those changes. Existing unfinished sample food also had to be served before bill handoff.
3. **Customer service → Floor → Customer:** requested water with “Audit water: two glasses please”. Floor received the original label/message. Completing it updated the guest's dedicated completed-request screen. Service stayed separate from kitchen tickets.
4. **Floor manual order → Kitchen:** selected active Table 7, added a soda and an order note, reviewed and submitted it. Kitchen received an Accepted order with the same ₹166.50 amount and note. Free tables and billing-locked visits appeared unavailable in the table selector.
5. **Customer counter token → Cashier → Kitchen:** the ₹166.50 soda token created no food order before payment. Missing receipt/item checks produced inline validation. Explicit cashier payment confirmation created one Accepted order, automatically advanced the guest to the same paid order and preserved preparation notes. The remaining defect is how some amounts are presented, described below.
6. **Bill → Floor → Cashier:** an unresolved seeded token correctly prevented final billing. After explicitly canceling that unpaid token with a reason, the guest requested the bill, Floor confirmed handoff and ordering locked. The bill retained seven accepted orders, total ₹2,895.50, earlier counter payment ₹166.50 and remaining balance ₹2,729.00.
7. **Settlement → closure → histories:** Cashier recorded the remaining ₹2,729 and separately confirmed closure. The customer saw Visit complete, Floor saw a free table, and Floor History gained the completed-visit event. Cashier's closed record survived reload. Admin showed 11 active tables and ₹19,865.50 collected in the sample day.
8. **New-visit privacy:** after Floor started the next visit, the previous guest stayed on the completion screen. Explicitly finishing the old guest visit bound the new visit; its order list was empty.
9. **Admin availability → other roles:** marking Charred paneer tikka sold out updated Kitchen to 17 available/1 sold out and disabled guest submission for that item. Re-enabling it restored availability. Accepted order snapshots remained in the completed visit.

The automated suites additionally cover journal replay, stale actions, duplicate prevention, pending-payment recovery, immutable pricing, role/audience-separated activity acknowledgements and storage fallback. The tested UI actions remained within their role's workflow: Kitchen prepared food, Floor served and handed off, and Cashier recorded payment and closed visits.

## Confirmed findings

### 1. P1 — Cashier confirmation and accessible amounts silently round away paise

**Where:** [cashierMoney](../apps/web/data/static/cashier-dashboard.ts:348), [CashierValue](../apps/web/components/cashier/cashier-value.tsx:7), [token confirmation](../apps/web/components/cashier/cashier-counter-tokens.tsx:829), [bill payment help](../apps/web/components/cashier/cashier-bill-settlement.tsx:516), and [Floor History currency](../apps/web/components/floor-staff/floor-staff-history.tsx:84).

**Observed:** the guest's soda checkout and stored payment were ₹166.50. Cashier's animated visible amount showed ₹166.5, but its verification checkbox and confirmation dialog said ₹167, and the accessible payment amount was ₹167. Entering ₹167 cash produced an accessible change amount of ₹1 although the actual change was ₹0.50. Floor History also formatted that order as ₹167. The Cashier input uses `step="1"`/numeric input and the bill form asks for whole rupees even though bills can contain paise.

**Impact:** the same payment is represented differently across roles, within one screen and between sighted and screen-reader users. Confirmation and change guidance can lead staff to collect or return the wrong amount. This does not establish that the model charged ₹167; the stored amount remained correct.

**Recommendation:** use one currency interpretation for visible text, accessible text, confirmations, exports and change. Preserve two-decimal precision where present; allow decimal cash amounts, or apply an explicitly configured shared rounding adjustment before review. Do not independently round labels. Cover the rendered ₹166.50/₹167 cash-change example with a browser regression.

Evidence: [counter amount snapshots](reviews/2026-11-10-browser/counter-amount-evidence.json), [full workflow snapshots](reviews/2026-11-10-browser/workflow-evidence.json).

### 2. P2 — Admin Menu creates unwanted horizontal page scrolling on mobile

**Where:** [category controls](../apps/web/components/admin/admin-menu-management.tsx:246), [AdminValue accessible text](../apps/web/components/admin/admin-ui.tsx:22), [category styles](../apps/web/components/admin/admin-workspace.module.css:8).

**Observed:** on a 390px viewport, document width measured 853px in the sweep and 788px in a stable follow-up. The visible menu panels themselves fit the page. Absolutely positioned `sr-only` numbers in horizontally scrolling category buttons escape the scroll container's positioning boundary and extend the document. Applying `position: relative` to those buttons temporarily in the test browser reduced document width to 390px; removing that transient style restored 788px. No source fix was applied.

**Impact:** sideways page movement exposes blank space and can move the workspace offscreen. This is distinct from the intentional category-chip scrolling, which should remain available.

**Recommendation:** contain the hidden accessible values within a positioned local wrapper/control, preserving their screen-reader text. Recheck both reduced-motion and animated-number rendering and text enlargement. Do not hide document overflow globally to mask the cause.

Evidence: [geometry and isolated CSS experiment](reviews/2026-11-10-browser/mobile-overflow-evidence.json).

### 3. P2 — Admin routes a bill awaiting Floor handoff to a Cashier queue that cannot show it

**Where:** [Admin attention links](../apps/web/components/admin/admin-dashboard.tsx:52), [Cashier selected-bill lookup](../apps/web/components/cashier/cashier-bill-requests.tsx:82).

**Reproduction:** in the untouched sample, Table 8 has requested its bill but still awaits Floor handoff. Admin's “Review in Cashier” opens `/cashier/bill-requests?bill=bill%3AV-00128`. Cashier's requested-bill queue contains only handed-off Table 4. There is no selected Table 8 detail and no explanation of the missing handoff.

**Impact:** the Admin action leads to the wrong stage and appears to lose the selected table. The payment guard correctly prevents prematurely settling that bill.

**Recommendation:** link requested-but-unhanded bills to their Floor review; link handed-off bills to Cashier. Show a useful unavailable/not-yet-handed-off message for stale direct links.

Evidence: [actual navigation and destination](reviews/2026-11-10-browser/admin-handoff-evidence.json).

### 4. P2 — Floor handoff hides the actionable reason for a blocked bill

**Where:** [table-visit error](../apps/web/components/floor-staff/floor-staff-table-visit.tsx:780), [bill-review error](../apps/web/components/floor-staff/floor-staff-bill-review.tsx:240).

**Observed:** every food order was Served, but seeded counter token A104 still awaited payment. Floor allowed handoff review, then showed “The bill could not be handed off. Check the connection and outstanding orders, then try again.” The underlying shared command correctly rejected the unresolved token. The customer bill screen provided the more accurate waiting-token explanation.

**Impact:** staff are told to investigate connection/orders although the required action is in Cashier's counter-token queue. Repeated retries cannot resolve that condition.

**Recommendation:** expose the validated blocking reason, token/checkout identity and a link to the responsible role. Show the blocker before confirmation where possible, while retaining command-side checks for concurrent changes.

### 5. P2 — Non-login pages have empty browser document titles

**Where:** [root layout](../apps/web/app/layout.tsx:1) and role/route metadata.

**Observed:** every successful page in the desktop/mobile route sweep had an empty `document.title`, despite visible page headings. No page metadata export or `generateMetadata` implementation was found in the app routes.

**Impact:** multiple role tabs are hard to identify and assistive technology lacks useful page titles. This conflicts with WCAG 2.4.2 Page Titled.

**Recommendation:** provide a restaurant/product title template and descriptive role/page titles, such as “Bill requests · Cashier · Spice Garden”, including useful detail titles.

### 6. P2 — Some customer controls miss the project's 44px touch-target requirement

**Where:** [menu actions](../apps/web/components/customer/customer-menu-screen.tsx:122), [cart remove](../apps/web/components/customer/customer-cart-screen.tsx:159).

**Observed:** “Add Achari paneer tikka” measured 40×40px with no `::before`/`::after` hit-area extension. Menu “Choose options” and cart Remove actions were 40px high. The shared compact quantity buttons are **not** included in this finding: although their visible circles measure 36px, [QuantityControl](../packages/ui/src/components/quantity-control.tsx:45) intentionally extends their hit areas to 44px.

**Impact:** the smaller unextended controls are harder to operate accurately on phones. This is a failure of this repository's explicit 44px contract; a 40px target alone is not asserted to violate WCAG's 24px AA minimum.

**Recommendation:** use the existing 44px size or a non-overlapping 44px hit area while retaining the compact visual treatment if desired.

### 7. P2 — Kitchen Queue overflows with 200% text enlargement

**Where:** [Kitchen Queue](../apps/web/components/kitchen/kitchen-queue.tsx), [queue layout](../apps/web/components/kitchen/kitchen-queue.module.css).

**Observed:** at 390px with the root font enlarged to 200%, document width reached about 414px. The Preparing and Attention summary controls extended to x≈414; the ready action and ticket buttons also exceeded the available content width. This was a text-enlargement simulation, not a native mobile-browser zoom or keyboard test.

**Impact:** enlarged-text users get horizontal page scrolling and cramped actions.

**Recommendation:** permit the metric grid to collapse to one column and let operational controls wrap or grow without intrinsic-width overflow. Preserve intentional scrolling inside tab lists.

Evidence: [text-enlargement checks](reviews/2026-11-10-browser/text-zoom.json), [Kitchen geometry](reviews/2026-11-10-browser/kitchen-text-zoom-evidence.json).

### 8. P3 — Colors page emits a hydration error

**Where:** [theme mode label](../apps/web/components/theme/theme-customizer.tsx:16).

**Observed:** `/design-system/colors` emitted React error 418 in both desktop and mobile production-browser passes. The server-rendered status said “Default · System”; the hydrated status said “Default · System (light)”. The label uses browser-resolved theme state without a stable initial hydration representation. The rest of the page remained usable.

**Recommendation:** hydrate a stable label first, then display the resolved mode after mounting, or use a consistent external-store server snapshot. Keep the error visible during development rather than suppressing it.

Evidence: [server/client label and error](reviews/2026-11-10-browser/theme-evidence.json).

### 9. P3 — Counter waiting copy understates the connected preview

**Where:** [counter waiting description](../apps/web/components/customer/customer-payment-screen.tsx:592).

**Observed:** the connected guest token screen says “This preview keeps the token pending until a cashier integration is connected.” The tested Cashier preview already confirms that token and advances the guest automatically.

**Recommendation:** distinguish the connected browser demo from isolated feedback fixtures. Explain that a cashier action in the shared preview is required, and reserve the unconnected wording for the isolated gallery scenario.

## Additional improvements

- Use a short human-readable display token for counter handoff while retaining a separate unique internal identity. The actual guest token in this run had 33 characters, whereas fixture tokens such as A104 are much easier to find and communicate.
- Clarify dashboard count meanings. Admin's “Open unpaid visits” excludes zero-balance visits and includes requested bills; Cashier's “Open unpaid” counts visits not yet in settlement, including unused visits. The initial 9 versus 11 is a difference in definitions, not proof of failed synchronization. Labels such as “Open visits with a balance”, “Awaiting Floor handoff” and “Awaiting Cashier settlement” would make those stages clearer.
- Reduce repeated preview explanatory notices on mobile and keep their full explanation available on demand. Several staff/Admin screens spend much of the first viewport on setup and preview guidance before showing operational work. Retain one clear preview indicator.

## Deliberate prototype limits

These are unfinished live-operation capabilities, not newly discovered preview regressions:

- Shared state is a journal in browser storage. Different phones, browser profiles and staff devices do not synchronize. Live server state, authorization, cross-device persistence and recovery still need implementation and verification.
- The connected guest preview uses sample Table 7. Generated QR codes open a restaurant/table identification/help screen that explicitly says ordering is unavailable. The QR-to-correct-table ordering journey is not connected.
- Online UPI has no verified provider in connected ordering; gallery payment outcomes are visual fixtures. No real settlement, provider callback, printer or cash drawer was tested.
- Live offline/SSE/WebSocket conditions, real payment/refund processing, native virtual keyboards, exhaustive keyboard traversal, real assistive technology, contrast across every theme, load/performance budgets and every possible click/state combination remain unverified. A route returning 200 can still show a deliberate guard or missing-record state.
- Authentication and login screens were outside this review.

## Recommended sequence

1. Correct currency presentation and cash-input precision across the payment flow.
2. Repair Admin bill-stage navigation and show specific Floor handoff blockers.
3. Fix the Admin hidden-text overflow and Kitchen enlarged-text layout; then align remaining customer touch targets and document titles.
4. Stabilize theme hydration, update preview copy and apply visual polish after the behavior fixes.
5. Before enabling real operations, implement and verify server-authorized, cross-device table/visit/payment integration and the QR binding described in `AGENTS.md`.

The review found a functioning connected prototype with specific defects. Passing checks do not establish that all screens, integrations or live restaurant roles work perfectly.
