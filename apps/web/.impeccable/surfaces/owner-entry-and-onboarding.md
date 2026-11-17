# Owner entry and first use

The user requested removal of the public workspace directory and a complete first-time restaurant-owner flow. This extends the existing visual system; the sample restaurant is behind an explicit demo route. No configured auth/database exists. Live authentication scope was asked asynchronously without an answer, so the implementation remains in the established UI-preview phase. It is not production authentication or operational readiness.

Mode: Persuade on the public introduction; Operate for signup, setup and the owner workspace.

## Direction contract

THESIS: A new owner sees the product, creates an owner account, sets up their own restaurant and reaches an empty workspace with useful next actions.

OWN-WORLD: Inherit the sage, warm neutrals, DM Sans, pill controls and semantic feedback of the product. Use a descriptive product identity before a restaurant identity exists.

STORY: Home → owner signup → email verification UI → restaurant → menu → tables → optional team → review → workspace. Returning users sign in or resume saved setup. Staff join by invitation; guests keep their QR entry.

FIRST VIEWPORT: Public product header, clear value and primary setup action, secondary sign-in, a compact sample service demonstration. Setup screens have visible progress, one main task, back/continue, and clear validation. The owner's workspace shows only the owner's saved setup and empty operational states.

FORM: Direct extension of the established product with a precisely requested first-use journey. New-owner data is isolated from sample operational fixtures. Optional setup steps can be deferred without claiming readiness.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

## Acceptance

- Root no longer exposes a list of roles or design-system links. Demo workspaces remain explicitly accessible at `/demo`.
- Owner-only public signup, verification feedback, resumable validated setup, safe back/deep-link recovery, empty workspace, and returning-owner entry.
- No fake orders, sample restaurant identity or staff fixture accounts in a new owner's workspace. No invented pricing, trial, legal or commercial claims.
- Passwords never enter local storage. UI preview transitions never claim real email verification, auth, authorization or live activation.
- Reuse shared forms and controls. Focused flow/validation/isolation tests, build/types/lint and bounded review.

## Implementation

- `/` introduces Table Service with setup, sign-in and an illustrative Guest/Kitchen/Bill tab group. `/demo` retains the original role directory; default sign-in has no sample account chooser. Explicit `?preview=demo` and sign-in error fixtures expose it.
- Owner signup leads to `/verify-email`, where the sample verification message explicitly says no email was sent. Its continuation records only `preview-confirmed`, then opens restaurant setup.
- `/onboarding` supports restaurant, menu, tables, team and review steps. Restaurant identity/contact/address are required; menu, tables and team can be deferred with drafts retained. Back links, progress navigation, Save & exit and returning entry use the saved state.
- `/workspace` shows the saved restaurant and a setup checklist with no sample operations. `/workspace/team` manages personal browser-local staff links. Owner-created staff reach an assigned empty role view, with an explicit sample-workspace link.
- `owner-onboarding.ts`, `owner-setup-store.ts` and `use-owner-setup.ts` keep a strict, separate browser record, tab-only storage recovery, revision checks and migration of earlier records without `previewActorId`. The persona guards preview commands only. Passwords are discarded; sample sign-in uses the public demo password.
- Owner links select the matching store with `workspace=<id>` and still validate the current token's identity, purpose, expiry and lifecycle. They grant no live access.
- Shared activity primitives scope reads by preview environment, restaurant, persona, role and outlet. Staff revisions create unseen activity; drafts and clocks do not. Navigation, checklist and records share the same event IDs and explicit-opening acknowledgement.

## Design comparison

The chosen direction is preserved: product identity precedes restaurant identity; first use moves from introduction through one focused setup task at a time to useful empty states. The former public role directory moves to `/demo`. The introductory service example remains illustrative and is never imported into the owner's operational state.

The new surfaces retain DESIGN.md's sage actions, warm neutrals, DM Sans, pill controls, shared notices and focus patterns. The public headline expands the established type scale for an introduction; setup returns to operational headings and constrained forms. Progress moves from a desktop side rail to a scrollable horizontal list, and workspace panels stack on small screens. Global DESIGN.md, tokens and the sidecar are unchanged. No raster assets or commercial claims were added.

## Evidence and finish disposition

Recorded on 2026-11-11:

- Auth: 15 passing checks. Owner flow: 12 passing checks covering isolation, field boundaries, deep-link recovery, optional drafts, assigned staff entry, persistence, stale tabs, storage refusal/corruption, activity and earlier-record migration.
- Admin 107, restaurant-preview 47 and activity 14 regression checks passed again: 195 checks overall. Auth includes actual-component regressions for the two source findings.
- Final production build passed after review fixes: compilation, TypeScript, generation of 69 static pages and route optimization. Scoped ESLint, modified-target Prettier including these docs, Knip and `git diff --check` passed.
- Source review marked both findings resolved: unique link-control IDs via `useId` and preserved demo return context via shared `authEntryRoutes(demo)`. This verdict concerns source, not rendered output.
- One design-detector pass returned no findings. Thirteen normal/scenario HTTP routes returned 200 without detected framework errors. Root had no direct role links; `/demo` retained four direct staff-role links.
- Native browser observations cover the home page at 1920 px and 390 px, signup at 390 px, missing-account recovery and empty-signup validation. No screenshot files were captured; repository screenshots predate this implementation.

Visual disposition: **recapture**. The complete 1440 px/390 px flow, theme variants, keyboard journey and assistive-technology announcements remain without captured signoff. Source and model checks do not establish rendered approval, real email verification, authentication or live readiness.

Detailed behavior and the live integration boundary are in `docs/owner-entry-and-onboarding.md`.
