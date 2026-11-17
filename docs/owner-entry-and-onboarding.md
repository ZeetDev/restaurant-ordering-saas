# Owner entry and onboarding

The public entry now introduces Table Service and guides a first-time owner into their own restaurant setup. The original role directory is at `/demo`.

This is a browser-local, clickable UI preview. **It is not production authentication or operational readiness.** No authentication provider or database is configured for this flow. It creates no real account, email, authenticated session, access grant, order or payment. Completing setup saves the preview; it never activates live service.

## Entry and routes

- `/`: public product introduction, setup and sign-in actions, and an illustrative Guest → Kitchen → Bill example. It has no role directory or design-system index.
- `/demo`: explicit entry to the existing sample restaurant and role workspaces.
- `/sign-up`: owner-only signup with name, email, password and confirmation. Staff join through a personal invitation; guests retain their table QR entry.
- `/verify-email`: saved email, clearly labelled sample verification message and explicit continuation of the preview. No email is sent or verified.
- `/onboarding?step=restaurant|menu|tables|team|review`: resumable setup with progress, back/continue actions and Save & exit.
- `/workspace`: the saved restaurant identity, setup checklist and empty orders state.
- `/workspace/team`: saved team members and personal preview-link management.
- `/sign-in`: returning entry for accounts saved in the owner preview. `/sign-in?preview=demo` exposes the sample account chooser; explicit sign-in failure scenarios also use sample credentials.

Signup detects an existing setup and offers to resume it instead of creating a duplicate. Missing setup or an incomplete email-preview step leads to a dedicated recovery action. A setup deep link cannot skip required restaurant details. After those details are valid, owners can revisit steps and edit their saved setup.

## Setup behavior

Restaurant name, outlet name, restaurant phone and address are required. Menu, tables and team may be deferred without losing their drafts.

- Menu: add a name, category and price; remove saved items; reject duplicate names. An unfinished item must be added or explicitly deferred before continuing.
- Tables: save a count and seats per table, generating sequential table numbers. This creates setup records, not active QR codes or visits.
- Team: add individual staff with contact and an assigned Manager, Kitchen, Floor staff or Cashier role. Duplicate normalized contacts and a second Owner are rejected. The original Owner cannot be removed.
- Review: inspect the saved details, return to individual steps, then open the workspace. A saved setup and saved records do not imply live readiness.

New workspaces contain only the owner-created identity, menu, tables and team. They do not load Spice Garden identity, sample staff, orders, visits or payments. Owner-created staff reach an empty view for their assigned role; an explicitly labelled link can open the separate sample workspace.

## Validation and feedback

Signup uses the shared password rule: 12–128 characters, including a letter and a number, with exact confirmation. Passwords are validated and discarded. Preview sign-in uses the public sample password `ServiceDemo2026!`; a submitted signup password is never saved or used as a credential.

Restaurant phone validation requires 8–15 digits. Names, categories and address have bounded lengths. Menu prices must be positive, at most ₹100,000 and have up to two decimal places. Table count is 1–100; seats per table is 1–30. Validation and expected action errors preserve work for correction.

Forms reuse `FormValidationSummary`, labelled fields, linked descriptions, `PasswordInput` and action notices. Setup step headings receive focus on a step change. Loading uses shared skeletons, and unexpected route errors retain a retry action. These are implementation behaviors; the complete keyboard and assistive-technology journey still needs rendered verification.

## Saved state and preview identity

`apps/web/lib/owner-onboarding.ts` owns the strict state schema, validation, destinations and commands. `owner-setup-store.ts` and `use-owner-setup.ts` supply one separate owner-setup record for the current browser, under `preview:owner-onboarding:v1`. Reusable step copy and empty drafts live in `apps/web/data/static/owner-onboarding.ts`; public copy and illustration data live in `public-site.ts`.

Changes persist across refreshes and synchronize between tabs. Revision checks reject stale actions so another tab cannot silently overwrite newer work. Blocked or full storage leaves the active tab usable with visible preservation guidance. Invalid saved data is retained untouched while a new tab-only setup remains possible. Earlier preview records missing `previewActorId` resume without dropping their identity, drafts or progress.

`previewActorId` selects a UI persona. Owner setup and team commands check that persona, and signing out clears it while retaining the draft. These checks are not secure sessions, protected routes or server authorization. Browser storage is neither an authentication boundary nor a source of operational truth.

## Staff invitation preview and unseen activity

Team access reuses the existing authentication-preview lifecycle: confirm link generation, copy/open a personal link, replace or revoke it, and complete password setup. Owner links include `workspace=<owner-setup-id>` to select the matching owner store. The query parameter alone grants nothing: the current saved link still checks identity, status, purpose, expiry, revocation and single use. It works only where that browser-local record exists. No message is sent.

Owner staff links remain separate from the sample restaurant journal. Successful preview setup retains the assigned role and leads through sign-in to the owner's empty role view. Sample link failures and recovery retain their explicit demo return context. See [Authentication and staff access](auth-and-staff-access.md) for the shared link rules.

The workspace uses the shared `ActivityProvider`, records, badges and explicit-opening acknowledgement. Its audience includes preview environment, owner restaurant ID, current persona ID, role and outlet. Only saved staff revisions create team activity; draft edits, clocks and ordinary inspection do not. Navigation, checklist and team records share the same markers, separately from workload counts. Opening Team acknowledges the current snapshot; later revisions remain unseen until another explicit opening or acknowledgement.

## Design comparison

This extends the existing system in [DESIGN.md](../DESIGN.md). Sage actions, warm neutral surfaces, DM Sans, pill controls, semantic notices, shared focus treatment and dynamic-number components continue into the new flow. Global tokens and the design sidecar are preserved.

The root changes from a role selector into a product introduction with one primary setup action, secondary sign-in and a compact service illustration. The public headline is larger than operational headings. Setup narrows the content to one task with persistent progress, while the empty workspace emphasizes saved setup and next actions rather than fabricated activity. Progress becomes horizontally scrollable on small screens and a side rail on desktop; workspace panels stack on small screens. No new raster assets, pricing, trial or legal claims were introduced.

## Evidence and disposition

Recorded on 2026-11-11:

- `pnpm test:auth`: 15 passing checks. `pnpm test:owner-flow`: 12 passing checks, covering isolation, validation, deep-link recovery, deferral, the complete model flow, assigned staff entry, stale tabs, storage fallback, activity revisions and earlier-record migration.
- Regression reruns passed: `test:admin` 107, `test:restaurant-preview` 47 and `test:activity` 14, for 195 checks with auth and owner flow. The auth suite includes actual-component regressions for distinct link-control IDs and retained demo recovery context.
- The final production web build passed after the review fixes, including compilation, TypeScript, generation of 69 static pages and route optimization. Scoped ESLint, modified-target Prettier including these docs, Knip and `git diff --check` passed.
- Source review marked both findings resolved: link controls use `useId`, and shared `authEntryRoutes(demo)` preserves demo sign-in/recovery context. This is a source verdict, not rendered or assistive-technology approval.
- One design-detector pass returned no findings. Thirteen normal/scenario routes returned HTTP 200 without detected framework errors. The root had no direct role links; `/demo` retained four direct staff-role links.
- Native browser inspection observed the home page at 1920 px and 390 px, signup at 390 px, the missing-account setup guard and empty-signup validation. No screenshots were saved. Existing repository screenshots predate this surface.

Visual disposition: **recapture**. Partial live inspection supports only the observations above. The full 1440 px desktop and 390 px mobile journey, theme variants, complete keyboard flow and assistive-technology announcements have no captured signoff. No rendered approval or real email-verification claim is made.

## Live integration boundary

Before real use, connect provider-confirmed signup, email verification, recovery and secure sessions; protect routes and authorize every restaurant/outlet/role command on the server. Replace browser records and public credentials with restaurant-scoped database data, server-owned invitation tokens, delivery, expiry, single use, revocation and abuse controls. Preserve drafts, safe retries, duplicate-action protection and audience isolation during that replacement.

Server-confirmed provisioning and readiness must precede QR activation, live orders, payment settlement and visit closure. Restore the operational conditions and customer states required by `AGENTS.md` and `CUSTOMER_ORDERING_UI.md`. Remove sample-message transitions, demo credentials, fixture overrides and browser persona authority from live entry. A URL, local flag or completed preview button must never prove identity, access or operational success.
