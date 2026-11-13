# Combined service and dedicated panels

The combined Service workspace is an additional view of the connected restaurant
design preview. It shares the existing orders, table visits, service requests,
counter tokens and bill settlements with Floor Staff, Kitchen and Cashier.
It creates no separate service dataset and sends no real restaurant or payment
command.

## Entry and workspace preference

- `/service` opens the sample Owner's combined workspace. A `staff` query parameter
  explicitly selects a saved sample persona, for example
  `/service?staff=riya-floor`. It is a preview selector, never an authenticated
  identity or permission grant.
- `/demo` includes Combined service alongside the existing dedicated panels.
- Each dedicated sidebar has a Combined service entry for its sample persona.
  An explicit `staff` selector is retained through sidebar navigation and the
  return to combined service, so an Owner using a Kitchen panel remains that
  same Owner. Invalid, unfinished, inactive and ambiguous selectors never fall
  back to a more privileged sample persona.
- When a dedicated route includes an explicit `staff` selector, the workspace
  boundary waits for the saved preview journal and checks that person's current
  responsibilities. Unauthorized panels remain unavailable; the operational
  providers also receive that actor ID for dispatch-time checks. Unbound station
  demos keep their existing behavior.
- The combined workspace and sample sign-in use the same preference audience:
  preview environment, `spice-garden` restaurant, saved staff ID, primary role and
  outlet. An explicitly saved Combined service preference makes the next sample
  sign-in open that person's combined workspace. Existing sample sign-in defaults
  remain dedicated until the person chooses otherwise.
- Owner onboarding asks for the preferred view. Owners and staff can update their
  own choice from the saved owner workspace. Its audience uses the owner setup ID
  and current person, separately from all sample preferences.

Workspace choice controls presentation only. Combined and dedicated panels can
be open simultaneously; changing the choice does not migrate, reset or complete
any restaurant work. Storage refusal keeps the active tab usable and explains
that its choice cannot be saved across reloads.

## Responsibilities and workflows

A staff member's responsibilities determine the actions available to them.
Primary roles supply defaults, with Owner covering all service responsibilities.
The onboarding Team step and Admin staff editor both expose the same responsibility
picker. Additional assigned responsibilities let one person handle multiple duties while
another person keeps a dedicated Kitchen or Floor panel. A saved view preference
cannot add Kitchen, Floor, Cashier or administration access.

The combined workspace preserves preparation, delivery and settlement transitions.
Reading activity does not accept food, complete a request, confirm payment or
close a visit. Uncertain payment outcomes, unsettled work and outstanding service
requests retain the existing protections and recovery paths.

## First-time owner boundary

The owner-created workspace keeps its own identity, setup, staff and preference.
It remains empty until restaurant operations are connected. Clearly labelled
sample links can demonstrate combined or dedicated workspaces without presenting
Spice Garden's sample orders or staff as the owner's own restaurant.

Before live operation, replace preview persona selection and browser-local
responsibility checks with authenticated, restaurant-scoped server authorization.
The server must enforce each command and preserve idempotency, authoritative
prices, availability, payment evidence, visit privacy and activity isolation.

Explicit preview people are checked at each dedicated panel boundary as well as
in the combined workspace. Operational provider commands re-check current saved
responsibilities when dispatched; a stale tab cannot keep using a revoked duty.
Changing a layout does not grant a duty. These are design-preview checks rather
than authentication. Previously accepted actions remain replayable after an
assignment changes, so changing access cannot erase service history.

The reused note and uncertain-payment controls also validate the visit/payment
snapshot that was actually reviewed. A previous visit's note cannot be saved to
its replacement, and confirming an old payment attempt cannot resolve a newer one.

Run `pnpm test:service-workspace`, `pnpm test:activity`, `pnpm check` and
`pnpm build` for focused and workspace verification. The component harnesses
exercise actual callbacks and private real preview stores; they do not replace
desktop/mobile browser or assistive-technology checks.

Run `node scripts/test-preview.mjs apps/web/lib/service-navigation.test.mjs` for preview-person
continuity, invalid-selector handling, and safe navigation before hydration.
Run `node scripts/test-preview.mjs apps/web/lib/service-boundary.test.mjs`
for dedicated panel access, saved responsibility changes and actor propagation.
