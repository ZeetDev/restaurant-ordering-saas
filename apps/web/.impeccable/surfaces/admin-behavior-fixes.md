# Admin behavior alignment

Mode: Operate. Narrow code-led corrections within the existing Admin and role UI.

Keep the existing DM Sans, semantic colors, pill controls, flat surfaces and responsive shells. First viewport feedback must reflect operational state rather than saved-form state. Alerts belong beside the role's work; they never acknowledge unseen activity or mutate a queue.

Acceptance: role alert switches control real preview-change banners and optional browser sound/notifications without replaying fixtures on hydration; required modifier intent survives removal of its groups; dashboard and settings reflect actual readiness; bill requests immediately lock food while preserving service, preparation and recovery; manual payment references are optional; settled-visit counts exclude partial/open visits; staff activation is the sole offered visit-start rule; category copy describes published preview behavior.

Regression proof covers the reported reproductions, replay, cross-role prices and payment safeguards. Live operations stay disabled. Desktop/mobile capture is required for rendered approval; unavailable capture tools must be disclosed.

## Implemented behavior

- `restaurant-alerts.ts` derives accepted Kitchen arrivals, independent Kitchen attention, Floor ready food/service requests and Cashier bill handoffs/tokens. `RestaurantRoleAlerts` is mounted in the three role shells. Event flags, master sound/volume and station preferences govern delivery; browser sound/notifications require an explicit enable click. Floor ready reminders use the saved interval. Baseline/dedup protection consumes disabled events too. Optional banners never acknowledge shared New activity or mutate queues.
- Required-choice intent survives removal of groups and blocks item ordering and options readiness when incomplete. The intent control is disabled, with a recovery instruction, while any group has a minimum above zero.
- Dashboard ordering status respects both the QR switch and emergency pause. Settings readiness uses checklist evidence; menu readiness requires a published item in a visible category. Saving a form alone does not establish readiness.
- Staff activation is the sole supported visit model; legacy scan-confirm proposals normalize safely. A final bill request immediately locks new guest/manual/token food and new-order payment starts while existing preparation, service, delivery and Floor handoff remain possible.
- Manual UPI/Other references are optional; amount, receipt and cash-sufficiency checks remain mandatory. `CashierReceipt.visitSettled` governs the paid-visit count and average; open prepayments remain collections/method mix only. Category copy distinguishes unfinished edits from saved published behavior.

## Completion evidence and limits

All 191 tests passed, including 12 new behavior cases. Web TypeScript, scoped ESLint, Prettier and `git diff --check` passed. All 12 affected routes returned HTTP 200 without the route error boundary, and three correction routes were rechecked. The detector ran once and returned `[]` in `apps/web/.impeccable/review/admin-behavior-detector.json`; it was not rerun.

The fresh reviewer identified empty-visible-menu readiness, Kitchen attention cross-muted by the new-order flag, and a snapping required-intent control. All three were corrected with regression coverage. The final disposition is **ship for these three scored code/static fixes only**. No code changed after the correction batch. Whole-surface rendered approval remains unavailable.

Computer Use initially inventoried native surfaces, but policy stopped local Chrome selection because active-URL confidence failed. No browser input or permission action was performed; its completion summary was sent. No current desktop/mobile captures establish interaction, keyboard or visual approval. Physical sound and browser notification delivery remain unverified. The earlier production build was blocked by Google Fonts network access and was not rerun.

`customerDesignPreview` remains true. Live authentication, synchronization, payment-provider verification and public QR deployment remain separate dependencies. The incumbent global design system is preserved; its pre-existing legacy `DESIGN.md` format and missing sidecar remain out of scope. See `docs/admin-behavior.md` for the durable behavior contract.
