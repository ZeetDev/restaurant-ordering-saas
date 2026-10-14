<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Customer ordering UI

Before planning, designing, reviewing, or changing any customer ordering screen, read
`CUSTOMER_ORDERING_UI.md` in full. Treat it as the required design and implementation
contract for that surface. Re-read it at the start of every new customer ordering task,
even when the prompt does not mention the file.

This requirement applies to Codex, Cursor, Claude, and any other coding agent working in
this repository. `CLAUDE.md` imports this file, and Cursor and Codex load `AGENTS.md`
directly.

## Customer ordering design phase

The customer flow is currently a static, clickable design prototype. The temporary
`customerDesignPreview` flag in `apps/web/data/static/customer-design-preview.ts`
bypasses live connection, payment, checkout-validation, and visit restrictions.
Keep sample data under `apps/web/data/static/` and all feedback screens accessible
through `/design-system/checkout`; do not hide unfinished designs behind live guards.
Keep navigation, quantities, notes, selections, and preview transitions functional.
No preview action sends a real order, service request, bill request, or payment.

When real development starts, disable this flag and replace the preview adapters
and seeded sessions with restaurant/table/visit-scoped server data. Restore every
condition below and every screen in Penpot's `05 · Customer Ordering`, including
unavailable items, cart review, payment processing/pending/failed/canceled/success,
counter confirmation/completion, rejection/refunds, offline recovery, billing,
ordering paused, visit ended, table reset, and visit complete. Restore server price
and availability validation, restaurant-enabled payment methods, staff acceptance,
payment-provider/cashier confirmation, authoritative bill totals and paid balances,
idempotency, live updates, and visit privacy. Never carry preview URL overrides,
button-driven success, seeded orders, or simulated outcomes into real operations.
Keep the route error boundary for unexpected errors; fix render errors rather than
silencing them. Verify all real-state conditions before enabling customer ordering.

## Customer ordering feedback and visit states (real development)

The customer ordering flow already includes dedicated feedback and visit-state screens.
When the flow is connected to real data, preserve these screens and their conditions;
do not replace them with generic toasts, spinners, or page-local messages.

- **Table bill**: Show accepted, non-rejected orders and server-authoritative totals.
- **Request bill confirmation**: Ask for confirmation before creating a bill request.
- **Bill requested**: Show only after the server accepts the request.
- **Bill settlement locked**: Block new orders while the server reports that the bill is
  being settled and the total is fixed.
- **Visit complete**: Show only after authoritative payment settlement or visit closure.
- **Request sent**: Show only after the server accepts a service request, and retain the
  submitted request label/message.
- **Connection lost**: Use for offline or failed live-connection conditions while
  preserving the customer's cart and visit context for recovery.
- **Ordering paused**, **Table visit ended**, and **Table reset in progress**: Drive these
  from authoritative server visit state.
- **Something went wrong**: Reserve this for unexpected route/render failures and include
  a retry action. Keep expected action or validation errors inline with the action.

When making these states dynamic:

- Replace the preview-only methods in
  `apps/web/lib/customer-visit-adapter.ts` with visit-scoped, server-authorized commands
  and live state updates (SSE, WebSocket, or polling).
- Treat `apps/web/lib/customer-visit.ts` as the shared visit and bill status vocabulary.
  Update the types, store, server mapping, and screens together if that vocabulary changes.
- Let the server determine order, bill, payment, and visit success. Query parameters,
  redirects, and client-side timers must never be treated as proof of success.
- Use idempotency protection for service requests, bill requests, order submission, and
  payment actions so retries cannot create duplicates.
- Preserve the cart, accepted orders, and last service request across reconnects and other
  recoverable failures.
- Keep `apps/web/components/customer/customer-state-screen.tsx` as the shared visual
  pattern and `apps/web/components/customer/customer-visit-gate.tsx` as the global state
  mapper unless a deliberate replacement is made across the whole flow.
- The scenarios in `apps/web/data/static/customer-visit.ts` are development-only visual
  fixtures. They must not become production truth.

## Static UI data and shared implementation

- Store reusable static or mock application data under `apps/web/data/static/`. Keep it
  separate from route files and presentational components so it can be replaced by real
  data access without rewriting the UI.
- Reuse components, tokens, and general-purpose interaction logic from `@workspace/ui`
  before creating page-local primitives. Add shared behavior to the UI package when it is
  useful across multiple screens.
- Use `@workspace/ui/components/sliding-number` anywhere a visible numeric value changes
  dynamically. Preserve a screen-reader-readable static value alongside the animation.
- Customer-facing menu items with an image region must use a real local image asset. Never
  ship an empty image box, blank placeholder, or broken remote image as finished UI.
