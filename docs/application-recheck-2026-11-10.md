# Application recheck — 10 November 2026

**Fix follow-up:** The two defects and three usability improvements below have now been addressed. See the [fix verification](reviews/2026-11-10-recheck-fixes/README.md). The findings below record the reviewed pre-fix state; prototype/live-operation limitations still apply.

The main non-login application works as a connected, browser-local design prototype. Customer, Kitchen, Floor Staff, Cashier and Admin use shared state, and the tested transitions reached their intended roles. This is not a production-readiness or “every interaction is perfect” sign-off.

Login/sign-in screens were excluded. No application source was edited. Existing working-tree changes were preserved. Browser actions used isolated Chromium contexts and local preview commands; no real restaurant operations or payments were sent.

## Current verification

- Production build passed, including fresh TypeScript compilation.
- All **212 automated tests passed**: restaurant synchronization 41, Admin 107, Cashier/idle timeout 29, activity 14, manual orders 5, Kitchen 16. No skipped or canceled tests.
- Workspace lint, typecheck, formatting and Knip passed. Web lint/typecheck ran afresh; shared UI checks used Turbo cache.
- **314 distinct non-login URLs at desktop and mobile sizes: 628 navigations.** There were 626 successful responses and two expected 404s for the intentionally production-disabled customer error-preview route. No uncaught page exceptions, broken loaded images, missing document titles on successful pages, or document-width overflow occurred. This includes detail/query/feedback variants and deliberate guards; it does not mean 314 distinct designs or 628 completed workflows. The URL inventory was reused from the earlier audit; results were collected again against a fresh production build.
- **48 customer geometry checks:** eight routes at 360×800, 390×844, 430×932, 768×1024, 820×1180 and 1440×900; no document overflow. These were route geometry checks, including checkout empty states where no checkout had been prepared.
- Six representative pages remained within 390px at 200% root-font enlargement. This simulates text enlargement, not native browser zoom or a virtual keyboard.
- Representative desktop and five mobile workspace screenshots were inspected. Sample keyboard activation showed a visible focus ring. Reduced-motion checks and a normal-motion menu render were exercised. The mechanical Impeccable scan of all five role component directories returned no findings.

Evidence: [route results](reviews/2026-11-10-recheck/route-checks.json), [customer viewports](reviews/2026-11-10-recheck/customer-viewports.json), [text enlargement](reviews/2026-11-10-recheck/text-enlargement.json), [keyboard sample](reviews/2026-11-10-recheck/keyboard-sample.json).

## Role behavior checked

1. **Customer → Kitchen:** submitted the two-item cart for ₹502.50 with “Review check: no onion, please”. Kitchen received the same order identity, dishes, modifier, amount and note. Explicit acceptance, preparation and readiness updated the already-open customer tab.
2. **Kitchen → Floor → Customer:** Floor picked up and served that order; the customer saw “On the way to your table” and Served. Existing sample orders on that table were also served through Floor controls.
3. **Service request → Floor → Customer:** a water request retained “Review check: two glasses please”. Floor completion changed the guest screen to Request completed. Service work remained independent of food preparation.
4. **Counter → Cashier → Kitchen:** created a ₹166.50 soda token. Missing payment checks produced inline validation. Cashier counted ₹167 and the form correctly showed ₹0.50 change. Explicit confirmation created a paid Accepted order, and the guest automatically followed its identity. Cashier's recorded collection became ₹17,136.50. That counter order was then prepared and served.
5. **Floor manual order → Kitchen:** free and billing-locked tables were listed as unavailable. An order for active Table 7 retained its ₹166.50 total and “Review manual order: less ice” note, and arrived in Kitchen as Accepted. Its subsequent preparation/serving was not completed in this recheck.
6. **Cashier settlement → Floor/history:** in a fresh isolated session, settled the already-handed-off ₹1,480 Table 4 bill. It remained Paid · Visit open until a separate closure confirmation. Closure survived reload, made Table 4 free, and created its completed-visit event in Floor History. [Closure evidence](reviews/2026-11-10-recheck/closure-check.json).
7. **Admin → Customer:** confirmed Pause food submissions. The already-open guest tab showed Ordering paused and explained that saved work remained intact. Resumed ordering afterward. [Pause evidence](reviews/2026-11-10-recheck/admin-pause-check.json).

These are separate scenarios, not a newly completed uninterrupted Table 7 order-to-closure journey. The browser runtime and server restarted after the user's continuation message. Bill-request/handoff safeguards, rejected-order accounting, multi-tab replay, stale-payment protection, visit privacy, checkout recovery and availability propagation additionally passed their existing automated tests. Earlier full journey evidence remains in the previous review; it is not counted as a new walkthrough here.

## Findings and recommended improvements

### P2 — Payment-chart precision differs from the main total

**Browser-verified.** After the ₹166.50 counter payment, the dashboard collection correctly read ₹17,136.50. The chart's visible animated total read ₹17,136.5, while its static screen-reader value was ₹17,137. Cash had the same discrepancy: ₹5,556.5 versus ₹5,557. Tooltip/bar formatting also uses whole rupees.

The actual recorded payment and main dashboard total retained the correct amount. This is a display/accessibility consistency problem, not evidence of money being lost or misrecorded.

**Location:** [shared chart formatter](../packages/ui/src/components/amount-breakdown-chart.tsx:24), [total](../packages/ui/src/components/amount-breakdown-chart.tsx:119), [method values](../packages/ui/src/components/amount-breakdown-chart.tsx:152).

**Recommendation:** use the shared currency formatter and matching two-decimal animated/static values throughout the chart. If whole-rupee summaries are intentional, label them as rounded and keep equivalent accessible values. Suggested follow-up: Impeccable harden, then polish.

Evidence: [dashboard text](reviews/2026-11-10-recheck/cashier-summary-precision.txt), [dashboard screenshot](reviews/2026-11-10-recheck/cashier-dashboard-full.png).

### P2 — Customer and Cashier error recovery only clears the boundary

**Source-verified; not fault-injected in this browser run.** Both route error screens connect “Try again” to `reset`. In this installed Next.js 16.3.6, `reset` clears the error state without re-fetching the failed server contents; `retry` also refreshes the router. A transient server failure can therefore immediately return to the same error instead of fetching again. This does not establish a failure of retries for every client-only render error.

**Location:** [Customer error action](<../apps/web/app/(public)/r/[restaurantSlug]/error.tsx:30>), [Cashier error action](<../apps/web/app/(staff)/cashier/error.tsx:17>).

**Recommendation:** use the documented `retry` callback for page-loading recovery, matching the Floor and Kitchen error boundaries, and verify recovery from a transient server/render failure. Installed documentation: `apps/web/node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/error.md`; installed implementation: `apps/web/node_modules/next/dist/client/components/error-boundary.js`. Suggested follow-up: Impeccable harden, then polish.

### Usability improvements

- **Short display references:** the created counter token had 33 characters and generated guest order IDs were similarly long. Keep unique internal identities but show a short, searchable reference for guest/staff communication. [Token generation](../apps/web/lib/customer-checkout-adapter.ts:102).
- **Clarify dashboard count definitions:** Admin's initial 9 “Open unpaid visits” and Cashier's 11 “Open unpaid” use different populations/stages. These numbers are not proof of failed synchronization. Labels that distinguish visits with a balance, visits awaiting Floor handoff and visits awaiting Cashier settlement would prevent confusion.
- **Reduce mobile overhead:** Floor and Cashier's status summaries, alerts and preview notices consume much of the first screen. Compact the summaries and consolidate preview guidance so staff reach tables/tickets sooner. Floor metric text is especially narrow in its two-column cards. This is a usability recommendation; the measured pages did not overflow.

## Deliberate prototype limits

- Synchronization is browser-local, across tabs on the same origin/profile. Separate phones, browsers and staff devices do not share authoritative live state. Server-backed synchronization, authorization, persistence and recovery remain future development.
- The connected customer demo represents Table 7. Generated QR previews identify the table and explain that live ordering is unavailable; scanning a real table into the correct live ordering visit is not connected.
- Online UPI has no verified provider. Feedback-gallery successes, manual sample receipts, printer/cash-drawer previews and button-driven outcomes do not prove real payment or hardware integration.
- A route loading successfully does not establish every hidden tab, filter, validation branch or device interaction is correct. Real-device keyboards, exhaustive keyboard/screen-reader/contrast checks, every theme, live offline/network recovery, payment/refund callbacks, load testing and hardware remain unverified.

The appropriate sign-off is: **the tested core preview workflows and shared panels work; two smaller consistency/recovery changes are recommended, and live restaurant operation is not ready yet.**
