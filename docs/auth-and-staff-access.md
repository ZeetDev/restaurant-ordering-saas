# Authentication and staff access

This flow is a clickable design preview for owners and restaurant staff. Actions update browser-local demo records. They create no real account, authentication session, route protection, access grant, email or SMS. Guests continue to order without an account.

## Routes

- `/`: public Table Service introduction; the original sample role directory is at `/demo`.
- `/sign-up`, `/verify-email`, `/onboarding` and `/workspace`: the separate first-time owner preview. See [Owner entry and onboarding](owner-entry-and-onboarding.md) for its routes, saved state and limitations.
- `/sign-in`: validated preview entry for saved owner-workspace accounts. The sample account chooser is explicit at `?preview=demo` and in sign-in error fixtures; sample accounts open their assigned demo workspace.
- `/forgot-password`: contact entry, generic recovery confirmation, resend guidance and a preview-only sample reset link.
- `/reset-password`: validates a matching new password against a current demo reset link.
- `/accept-invite`: shows the assigned restaurant, contact, role and workspace before password setup.
- `/session-expired` and `/access-denied`: dedicated feedback with a return to sign-in. These illustrate states; they do not enforce sessions or permissions.
- `/design-system/auth`: index of normal, loading, error and link-feedback scenarios, plus entry points into staff creation and access management.
- `/admin/staff/[staffId]/access`: saved identity, role guide, account status and personal demo-link management.

At `/sign-in?preview=demo`, use `aarav@example.com` with the public password `ServiceDemo2026!`, or choose another person in the sample account chooser. Saved owner-workspace accounts also use this public preview password; default sign-in does not fall through to sample staff. Inactive and unfinished accounts show actionable errors. A password entered during setup is validated and discarded.

## Admin-to-staff workflow

1. Save a person in `/admin/staff/new`. A new account starts with setup pending and opens its access page. Existing records have Manage access actions in the staff list and editor; unsaved edits must be saved first.
2. Review the saved contact, role and active status. Confirm generation of a setup or reset link. An inactive account cannot receive a link, and an unfinished account needs setup before reset.
3. Copy the link or open the staff preview. The link works only in the browser where its demo journal exists. Clipboard failure selects the full link for manual copying. No message is sent.
4. The staff member reads their assigned identity and role, validates a password and matching confirmation, and explicitly completes the step. They return to `/sign-in?preview=demo`, then open their assigned sample workspace. Staff cannot choose a different role during setup. Owner-created staff links instead retain their owner-workspace context and lead to that restaurant's empty assigned-role view.
5. The admin can confirm replacement or revocation. Replacement invalidates the earlier link; revocation preserves the saved account and any completed setup.

## Validation and recovery

Contacts accept an email or phone number. Staff editing also rejects duplicate normalized contacts. Setup and reset passwords require 12–128 characters with a letter and a number, plus exact confirmation. Password controls have explicit show/hide labels and pressed state; sign-in includes Caps Lock feedback.

Sign-in, recovery, password setup and staff editing use the shared `FormValidationSummary`. Invalid submission focuses the first field after its error description commits; repeated invalid submissions remount the atomic alert. Ordinary edits do not move focus. Field labels, linked error descriptions, summary links and action-error notices provide complementary feedback. These behaviors have source and harness evidence; actual browser and assistive-technology behavior remains unverified.

Expected validation and action failures preserve entered values for correction or retry. The sign-in connection-error fixture fails the first valid submission and succeeds on explicit retry with valid demo credentials. Loading uses content-shaped skeletons; unexpected route failures have a retry action.

Recovery confirmation uses the same generic account-matching wording for valid contacts. Only the preview exposes a sample link for a matching active, setup-complete account. Its one-minute resend delay is demonstration UI, not enforced server rate limiting.

`preview` query values select feedback fixtures, including expired, revoked, used, inactive, missing and invalid links. They cannot prove completion or grant access. Completion follows an explicit preview command against a current link.

## Preview state and lifecycle

Static fixtures live in `apps/web/data/static/auth.ts`; validation and lifecycle rules live in `apps/web/lib/auth-preview.ts`. The restaurant preview journal applies `authLinkGenerate`, `authLinkRevoke` and `authLinkComplete` in `restaurant-preview-model.ts`.

The owner-first-use preview has its own strict browser store. Its invitations include `workspace=<owner-setup-id>` and check the current link against that matching record; the query parameter alone grants nothing. It never borrows sample staff or operational records. Sample recovery and link feedback retain explicit demo sign-in/recovery routes.

Invitations last 24 hours; reset links last 30 minutes. Links expire at the boundary, have one purpose and can be completed once. Contact, role, outlet or active-status changes revoke existing links, including deactivate/reactivate cycles. Revision checks reject stale generate/revoke commands; completion rechecks current identity, status, purpose and expiry. The legacy `adminStaffSetup` command remains for journal compatibility.

Link changes survive reloads and synchronize through the browser journal. Storage refusal leaves the active preview usable in memory. Passwords and authentication sessions are never persisted. Staff link changes reuse the existing Admin activity system; inspecting a link or advancing its clock creates no unseen revision.

## Live integration boundary

Before real operations, replace demo credentials, browser journal and link commands with a provider/server-authorized identity flow. The server must own token generation, identity binding, expiry, single use, revocation, recovery delivery, abuse controls and rate limits. Use secure sessions, protected routes and restaurant/role authorization on every command. Preserve role boundaries, duplicate-action protection and recoverable work.

Remove demo bypasses, public credentials, sample-message links and fixture overrides from operational flows. A URL, redirect, client timer or button alone must never establish identity, permission or success.

## Verification and visual disposition

Authentication-preview baseline recorded on 2026-11-11, before the owner-entry extension. Current owner-entry checks and partial browser observations are recorded in [Owner entry and onboarding](owner-entry-and-onboarding.md).

- `pnpm test:auth`: 13 passing checks, including post-commit validation focus, repeated alerts and no focus theft on edits.
- Regression suites: `test:admin` 107, `test:restaurant-preview` 47 and `test:activity` 14 passing checks; 181 total with auth.
- Final production web build passed after the accessibility fix, generating 63 static pages and compiling the dynamic auth/access routes. Web and UI typechecks, scoped web/UI ESLint, modified-target Prettier and `git diff --check` passed.
- Fourteen normal/scenario routes returned HTTP 200 without detected Next framework errors. One design-detector pass returned no findings.
- Source review confirmed the validation-announcement finding resolved across all four forms. This is a source verdict, not assistive-technology certification.

Visual disposition for that baseline: **recapture**. No screenshots were captured. The 1440 px desktop and 390 px mobile layouts, rendered themes, real keyboard flow and assistive-technology announcements had no rendered signoff. The browser host was unavailable; native inspection stopped because its current URL could not be established. The later owner-entry inspection does not establish a complete auth-flow signoff. No raster assets were added.
