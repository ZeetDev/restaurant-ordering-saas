# Authentication and staff access

Operate surface for owners and restaurant staff. Extend the existing product identity and shared form controls. The user approved sign-in, password recovery, account setup, session/access feedback, and admin-generated staff access with validation. This is the application's existing clickable design phase; no live accounts, messages, credentials or access grants are created.

## Direction contract

THESIS: One clear entrance to an assigned restaurant workspace; an administrator chooses access and a staff member completes their own setup.

OWN-WORLD: Inherit DM Sans, sage, warm neutrals, pill fields and actions, semantic notices, and the existing Admin shell. Restrained light/dark surfaces remain usable in a bright restaurant or at an evening service station.

STORY: Sign in, recover access, or open a personal invitation. Read the restaurant and assigned role, validate a password, then return to sign-in. Admin can generate, copy, replace and revoke a browser-local demo link.

FIRST VIEWPORT: A quiet sage introduction on desktop, a readable form column with a prominent submit action, and compact preview guidance. On mobile the introduction becomes a small brand header; form and recovery actions retain generous touch targets.

FORM: Direct extension of established application UI, a precisely scoped task with approved purpose and states; no concept seed or identity replacement. Password visibility and field-level feedback are the signature interaction; existing control transitions supply motion.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

## Acceptance

- Shared sign-in, forgot/reset password, invite setup, expired session and access denied routes; a discoverable auth preview index.
- Accessible labels, field errors, focus recovery, password visibility, confirmation matching, input preservation, and loading/action errors.
- Admin staff creation leads to an access page. Demo links expire, reject reuse, become invalid after account access changes, and can be replaced/revoked. No passwords are persisted.
- Focused validation/lifecycle tests and desktop/mobile inspection. Preserve unrelated workspace changes and the global design system.

## Implementation and design-system comparison

The implementation extends the incumbent visual system. `components/auth/auth-shell.tsx` uses inherited semantic background, surface, sage, text and border roles, the existing display/body/label scale and shared control radii. The desktop introduction yields to a compact brand header below the existing large breakpoint; the form retains 20 px narrow-screen gutters and a constrained reading width. These are source observations, pending rendered verification.

`@workspace/ui` supplies Button, Input, Badge, Notice, Skeleton and Surface. Fields retain the shared 48 px height; primary form submits use the existing 56 px size. The shared `PasswordInput` wraps Input with a 44 px show/hide button, an accessible label and pressed state. `FormValidationSummary` reuses Notice for linked errors, post-commit first-field focus and a fresh atomic alert on each invalid submission. The shared controls retain existing focus rings, semantic error styling and motion behavior.

Admin access stays inside the existing Admin shell with its role guide, confirmation pattern and activity audience. It introduces no new palette, font, global token or visual identity. `DESIGN.md` and `.impeccable/design.json` are preserved. No raster assets were introduced, so no new raster provenance is required.

The route/workflow, recovery, lifecycle and live-integration contract is documented in `docs/auth-and-staff-access.md`. Demo-link generation, replacement, revocation and completion are explicit browser-local commands; query fixtures only select feedback. No real authentication, sessions, messages, route protection or permissions are supplied.

## Finish evidence · 2026-11-11

- `pnpm test:auth`: 13 passes. `test:admin`: 107; `test:restaurant-preview`: 47; `test:activity`: 14. Total: 181.
- Final production web build passed after the accessibility fix: 63 static pages generated and dynamic auth/access routes compiled. Web and UI typechecks, scoped web/UI ESLint, modified-target Prettier and `git diff --check` passed.
- Fourteen normal/scenario HTTP route checks returned 200 without detected Next framework errors. One design-detector pass returned `[]`.
- Reviewer source verdict: validation-announcement finding resolved. All four forms use the shared post-commit focus and remounted atomic alerts; ordinary edits do not move focus. Actual assistive-technology/browser behavior is unverified.

## Visual verdict

**recapture** — no screenshots or rendered signoff. The required 1440 px desktop and 390 px mobile inspection, theme comparison, real keyboard interaction and assistive-technology announcements remain unverified. The browser host was unavailable; native inspection stopped because the current URL could not be established. Source comparison and HTTP/build/test results do not substitute for those captures. Desktop/mobile inspection remains an open acceptance condition.
