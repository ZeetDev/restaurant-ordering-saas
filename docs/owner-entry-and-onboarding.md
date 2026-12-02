# Owner entry and onboarding

## Manual setup design preview

The current preview starts with two focused steps: Restaurant info (country,
currency, name, business type and address) and Contact info (restaurant phone,
WhatsApp, optional email and up to two named additional contacts). Registration
collects account details only. In the design preview, submitting valid account
fields opens `/onboarding?step=restaurant`, without claiming a real account or
verified email. Restaurant info advances to `/onboarding?step=contact`; the contact
form’s **Continue** action opens Menu as step 3, inside the same wizard layout.

All onboarding screens use `OwnerOnboardingShell` with the same centered `md`
PageContainer for the header, form and footer. A shared numbered sequence and native
progress indicator show **Step 1 of 9** through **Step 9 of 9**: Restaurant, Contact,
Menu, Tables & QR, Service, Payments & billing, Team, Test your setup, and Review.
Every step uses Back and Continue; only the final action finishes setup and opens
the panel. There is no task-switching dropdown or separate setup-overview layout.
Back retains drafts, and a step change restores focus while keeping the progress
header visible at the top. The Menu editor and saved items are stacked within the
same form width. Existing `step=setup` preview links open the numbered Menu step.

The steps retain their existing functionality:

- `menu`: create/edit/remove items with the existing menu editor, images, choices,
  availability and currency validation. Unfinished item details remain drafts;
  changing tasks never adds an item automatically. A discard confirmation clears
  unsaved item content. Currency stays locked while saved menu prices exist.
- `tables`: bulk-create or edit actual table numbers and capacities. Explicitly
  disable table service for a counter/stall setup. Table QR previews download as
  PNGs and open the test screen for the selected table. These are test links,
  not guest QR activation; drafts are not shared with another device.
- `service`: choose a timezone, weekly ordering hours (including overnight service)
  and supported guest service requests. Kitchen, floor and cashier responsibilities
  retain their existing boundaries.
- `billing`: choose counter payment or plan online payment with Razorpay, explicitly select tax handling,
  and optionally add a fixed service charge. A sample bill uses an available menu
  item and currency precision. The preview calculation taxes the menu subtotal
  and adds the fixed charge separately; it is not regional tax determination.
  Planning Razorpay reveals blank, locked Key ID and Key secret fields. The draft
  stores the payment choice and owners can continue without provider credentials.
- `team`: save names, email addresses and roles as a team plan, or continue alone.
  No invitation is sent and no access is granted.
- `test`: a clearly labeled, button-driven local walkthrough of guest selection,
  order review, kitchen preparation, floor handoff and cashier bill review. No
  real command is called. Configuration changes invalidate prior test completion.
- `review`: show restaurant details and task readiness. **Finish setup & open panel**
  becomes available when required setup and the test walkthrough are complete.
  Completing onboarding saves a preview-only completion flag and opens the actual
  owner panel. Customer ordering activation remains disabled.

`/workspace?setup=manual` is the owner panel, with Overview, Menu, Tables, Team
and Business navigation populated from the entered restaurant data. Unfinished
onboarding redirects to the first incomplete step; Save & exit preserves drafts
and returns home rather than entering the panel. The completed panel has an empty
orders view, not a repeated onboarding checklist. Planned online payments can be
saved during onboarding while provider connection remains pending. This panel
remains separate from legacy account-backed preview workspaces and the existing
protected live workspace. These new screens are available only in an explicit preview deployment;
this change does not provision a live restaurant, staff, QR code or payment provider.

`manual-setup-preview.ts` owns schema, validation, readiness, bill calculations and
browser draft recovery. Shared existing menu/table validators and editors are reused.
Session drafts live under `preview:onboarding:manual-setup:v1`; the earlier
`preview:onboarding:business-details:v1` key is retained. Changes persist across
navigation and refresh in the same tab. Blocked/full storage retains the latest
in-memory work with recovery guidance; corrupt stored drafts are not overwritten.
No draft is authentication or authoritative operational state.

Native M3E controls, PageContainer, the shared haptics adapter, saved preferences,
validation focus and SlidingNumber behavior are preserved. Focused model and
actual-component checks cover persistence, navigation, optional fields, readiness,
validation, currency precision and the preview/live boundary. Desktop Chrome
inspection observed the shared numbered Menu and Service layouts, with no task
selector. Earlier checks also covered bulk table creation. Full mobile,
light/dark, keyboard, screen-reader and real-phone haptics verification remains
outstanding; the native mobile capture was obscured by an undocked DevTools window.

## Quick add menu JSON

In step 3 of the onboarding preview, open **Quick add**, paste a JSON object with
an `items` array, and choose **Add items**. A batch appends to the saved menu after every item
passes validation. Names must be unique within the batch and the existing menu,
ignoring case and surrounding spaces. The menu can hold up to 200 items.

```json
{
  "items": [
    {
      "name": "Falafel wrap",
      "category": "Wraps",
      "price": "8.50",
      "details": {
        "dietaryLabel": "Vegan",
        "tags": ["House favourite"]
      }
    },
    { "name": "Mint lemonade", "category": "Drinks", "price": "4" }
  ]
}
```

- Each item needs a `name`, a primary `category`, and a positive `price` in the
  restaurant’s currency. Use a decimal string or JSON number with the currency’s
  allowed precision. Omit `price` when a choice group supplies the item price.
- Optional `details` fields include `shortDescription`, `fullDescription`,
  `customerLabel`, `dietaryLabel`, `spiceLabel`, `categories` and `tags`. Dietary
  labels are `Vegetarian`, `Vegan`, `Non-vegetarian`, and `Not specified`. Spice
  labels are `Mild`, `Medium`, `Hot`, and `Not specified`.
- `available`, `visible`, and `allowInstructions` are booleans that default to
  `true`. `image` is the main photo, and `galleryImages` holds up to three more.
  Photos use existing `/images/` paths or inline PNG, JPEG, or WebP data URLs.
- Each `optionGroups` entry needs `id`, `name`, `required`, `multiple`, and
  `choices`. Each choice needs `id`, `label`, and a decimal-string `price`.
  Use `"0"` for a free add-on. A group with `"priceMode": "replace"` supplies
  the item price and requires one choice. Groups can also use `min`, `max`,
  `defaultChoiceId`, `visibility`, `choiceRules`, and `follows`. Use group and
  choice IDs for references, and place dependencies before the groups that use
  them. The [choice schema](../apps/web/lib/business-menu-options.ts) defines
  the accepted fields for those rules.

## Retained earlier owner-flow implementation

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
