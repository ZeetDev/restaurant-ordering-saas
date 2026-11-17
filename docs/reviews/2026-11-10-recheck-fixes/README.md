# Application recheck fixes

Implemented the two defects and three usability improvements from the [application recheck](../../application-recheck-2026-11-10.md). Login/sign-in screens and the current design-preview operating mode remain unchanged. Existing unrelated working-tree changes were retained.

## Changes

1. **Currency consistency:** the shared payment chart now uses the shared currency formatter for static labels/tooltips and two-decimal animated values. A browser counter payment for ₹502.50 produced a collection of ₹17,472.50 and Cash of ₹5,892.50. Visible and screen-reader chart values matched exactly. Actual payment amounts and calculations were retained.
2. **Error recovery:** Customer and Cashier route fallbacks now invoke Next.js 16.3.6's `retry` callback, matching Floor and Kitchen. Two focused tests load the actual route components and invoke their retry buttons through the installed Next error boundary; each requests a router refresh and clears the failed boundary. These are shallow event-wiring/framework tests, not a new browser fault-injection claim.
3. **Readable references:** generated counter/order references use short display labels consistently in Customer, Cashier, Kitchen, Floor and Admin order views. Canonical IDs remain in URLs, commands, state, payment identities, activity records and keys. Full references remain available via title attributes, plus explicit disclosures on guest order/token and Cashier token/Admin order details. Cashier token, Floor delivery and Admin order searches match both the short label and full ID. Short labels are presentation aids, not unique operational keys.
4. **Clear count definitions:** Admin says “Visits with a balance” and explains that this includes bills in settlement. Cashier says “Before settlement” and explicitly includes visits with no orders. Counts retain their original correct populations; they no longer suggest these are identical metrics.
5. **Compact mobile summaries:** Floor/Cashier summary cards use their full text width on phones, with smaller gaps and mobile-only icon removal. Desktop icons/layout remain available. Station alert configuration uses a keyboard-accessible disclosure; incoming alert banners and action feedback remain visible outside it. Operational counts and New badge acknowledgement behavior were preserved.

## Verification

- **218 tests passed:** shared restaurant/reference/retry 45, Admin 107, Cashier/currency 31, activity 14, manual orders 5, Kitchen 16. No skipped or canceled tests.
- Production build, workspace TypeScript, lint, Knip and formatting checks passed. The final lint executed both web and shared UI checks without cache. Impeccable's mechanical detector returned no findings on affected surfaces.
- Repeated **628 route navigations** from the earlier 314-URL inventory at 1440×900 and 390×844. There were 626 successful responses and the same two expected 404s for the production-disabled error-preview route. No unexpected status, page exception, broken loaded image, empty successful-page title or document-width overflow was found. These are navigation checks, not 628 complete workflows.
- **24 customer route geometry checks** at the six supported mobile/tablet/desktop viewports and **four 390px text-enlargement checks** at 200% passed without document overflow. Reduced motion was used for this regression sweep.
- A fresh Chromium context created a counter token, found it in Cashier by its short label, retained its canonical detail URL, confirmed the exact payment and followed the original order identity on the customer screen. [Payment/reference evidence](payment-reference.json).
- Mobile Floor/Cashier screenshots were inspected. Their summary regions measured 276px and 280px high respectively. Alert controls started collapsed and became available after opening the disclosure. [Geometry/interaction evidence](mobile-layout.json).

Evidence: [route checks](route-checks.json), [customer/text geometry](viewport-checks.json), [payment chart screenshot](chart-precision.png), [guest token](counter-reference-mobile.png), [Floor mobile](floor-mobile.png), [Cashier mobile](cashier-mobile.png).

No real order, service request, bill, payment or hardware command was sent. Cross-device server integration, live QR binding, payment providers and hardware remain outside this preview fix. This pass does not certify exhaustive real-device accessibility, every theme or live network/provider recovery.
